#!/usr/bin/env node
/**
 * Bouwt feed.xml (RSS 2.0) op uit de git-geschiedenis van cafes.json.
 *
 * Er zijn twee soorten berichten:
 *  - "Volgende halte": een café krijgt nextVisit: true
 *  - "Nieuwe score":   een café wordt rated: true
 *
 * De datum van een bericht is de datum van de commit waarin die wijziging
 * gebeurde. Zo hoeft er in cafes.json niets extra bijgehouden te worden.
 * Scores en verslagen komen uit de huidige cafes.json, zodat latere
 * correcties ook in de feed terechtkomen.
 *
 * Gebruik: node scripts/build-feed.mjs   (vereist de volledige git-geschiedenis)
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_URL = "https://donderdagbier.be/";
const FEED_URL = `${SITE_URL}feed.xml`;
const CATEGORY_MAX = 12;
const CATEGORY_COUNT = 6;
const MAX_ITEMS = 50;

const git = (...args) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

// Zelfde slug-logica als getCafeSlug() in app.js
const slugify = (name) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const escapeXml = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const formatNumber = (value, digits) => value.toFixed(digits).replace(".", ",");

function scorePercent(cafe) {
  if (cafe.nvt === true) return null;
  const judges = (cafe.judges || []).filter(
    (j) => Array.isArray(j.scores) && j.scores.length === CATEGORY_COUNT,
  );
  if (!judges.length) return null;
  const total = judges.reduce((sum, j) => sum + j.scores.reduce((a, b) => a + b, 0), 0);
  return (total / (judges.length * CATEGORY_COUNT * CATEGORY_MAX)) * 100;
}

const displayName = (cafe) => cafe.displayName || cafe.name;
const place = (cafe) => cafe.address || cafe.location || "";

// ---------- Geschiedenis overlopen ----------

const commits = git("log", "--reverse", "--format=%H %cI", "--", "cafes.json")
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [hash, date] = line.split(" ");
    return { hash, date: new Date(date) };
  });

const current = JSON.parse(readFileSync(path.join(ROOT, "cafes.json"), "utf8"));
const currentByName = new Map(current.map((c) => [c.name, c]));

const events = [];
let previous = null;

// "dd/mm/jjjj" als avond van het bezoek (lokale tijd), voor cafés die al een
// score hadden voor cafes.json bestond.
function parseVisitDate(text) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text || "");
  return match ? new Date(`${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}T22:00:00+01:00`) : null;
}

for (const commit of commits) {
  let list;
  try {
    list = JSON.parse(git("show", `${commit.hash}:cafes.json`));
  } catch {
    continue; // ongeldige of ontbrekende tussenversie overslaan
  }
  const before = new Map((previous || []).map((c) => [c.name, c]));

  for (const cafe of list) {
    const old = before.get(cafe.name);
    if (cafe.nextVisit === true && !(old && old.nextVisit === true)) {
      events.push({ type: "next", name: cafe.name, snapshot: cafe, date: commit.date });
    }
    // In de eerste versie stonden al cafés met een score; die krijgen de
    // datum van hun bezoek.
    if (cafe.rated === true && !(old && old.rated === true)) {
      const date = (previous === null && parseVisitDate(cafe.visitDate)) || commit.date;
      events.push({ type: "score", name: cafe.name, snapshot: cafe, date });
    }
  }
  previous = list;
}

// ---------- Berichten opbouwen ----------

function buildItem(event) {
  const cafe = currentByName.get(event.name) || event.snapshot;
  const name = displayName(cafe);
  const where = place(cafe);
  const stamp = event.date.toISOString().slice(0, 10);

  if (event.type === "next") {
    return {
      title: `Volgende halte: ${name}`,
      link: SITE_URL,
      guid: `${SITE_URL}#volgende-halte-${slugify(cafe.name)}-${stamp}`,
      date: event.date,
      category: "Volgende halte",
      description: `<p>Ons volgende donderdagbier drinken we in <strong>${escapeXml(name)}</strong>${
        where ? ` (${escapeXml(where)})` : ""
      }.</p>`,
    };
  }

  // Een café dat niet meer in de lijst staat, heeft geen detailpagina meer.
  if (!currentByName.has(event.name)) return null;

  const link = `${SITE_URL}#detail-${slugify(cafe.name)}`;
  const percent = scorePercent(cafe);
  const visited = cafe.visitDate ? ` Bezocht op ${escapeXml(cafe.visitDate)}.` : "";
  const scoreLine =
    percent === null
      ? `<p><strong>${escapeXml(name)}</strong> kreeg geen score (NVT).${visited}</p>`
      : `<p><strong>${escapeXml(name)}</strong> scoort <strong>${formatNumber(percent, 2)}%</strong>.${visited}</p>`;
  const report = cafe.report ? `<p>${escapeXml(cafe.report)}</p>` : "";

  return {
    title:
      percent === null
        ? `Bezocht zonder score: ${name}`
        : `Nieuwe score: ${name} – ${formatNumber(percent, 2)}%`,
    link,
    guid: `${link}-score`,
    date: event.date,
    category: "Nieuwe score",
    description: `${scoreLine}${report}<p><a href="${escapeXml(link)}">Lees het volledige rapport</a></p>`,
  };
}

const items = events
  .map(buildItem)
  .filter(Boolean)
  .sort((a, b) => b.date - a.date)
  .slice(0, MAX_ITEMS);

const lastBuild = items.length ? items[0].date : new Date();

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>donderdagbier.be</title>
    <link>${SITE_URL}</link>
    <atom:link href="${FEED_URL}" rel="self" type="application/rss+xml" />
    <description>Waar we volgende donderdag pintjes drinken en hoe de Groot-Waregemse cafés scoren.</description>
    <language>nl-BE</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
    <ttl>360</ttl>
    <image>
      <url>${SITE_URL}favicon.ico</url>
      <title>donderdagbier.be</title>
      <link>${SITE_URL}</link>
    </image>
${items
  .map(
    (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>
      <pubDate>${item.date.toUTCString()}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${escapeXml(item.description)}</description>
    </item>`,
  )
  .join("\n")}
  </channel>
</rss>
`;

writeFileSync(path.join(ROOT, "feed.xml"), xml);
console.log(`feed.xml geschreven met ${items.length} berichten.`);
