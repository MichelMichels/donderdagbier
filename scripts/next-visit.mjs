#!/usr/bin/env node
/**
 * Volgende halte instellen via een GitHub-issue.
 *
 *   node scripts/next-visit.mjs template
 *     Schrijft het issueformulier (.github/ISSUE_TEMPLATE/volgende-halte.yml)
 *     opnieuw, met de cafés uit cafes.json in de keuzelijst.
 *
 *   ISSUE_BODY="..." node scripts/next-visit.mjs apply
 *     Leest de keuze uit de tekst van een ingevuld issueformulier en past
 *     nextVisit aan in cafes.json. Schrijft het resultaat als JSON naar stdout:
 *     { status: "changed" | "unchanged", cafe, message }
 *     Bij een fout: exitcode 1 en een foutmelding op stdout.
 *
 * cafes.json wordt tekstueel aangepast, zodat de opmaak behouden blijft.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CAFES_FILE = path.join(ROOT, "cafes.json");
const TEMPLATE_FILE = path.join(ROOT, ".github", "ISSUE_TEMPLATE", "volgende-halte.yml");
const NONE_OPTION = "Geen volgende halte (bezoek afgelast)";
const FIELD_LABEL = "Café";

const readCafes = () => JSON.parse(readFileSync(CAFES_FILE, "utf8"));

/** Tekst in de keuzelijst, bv. "De Knok (Waregem)" */
const optionLabel = (cafe) => `${cafe.name} (${cafe.location})`;

/** Cafés die je als volgende halte kunt kiezen: nog niet bezocht, alfabetisch */
function selectableCafes(cafes) {
  return cafes
    .filter((cafe) => !cafe.rated && cafe.nvt !== true)
    .sort((a, b) => a.name.localeCompare(b.name, "nl", { sensitivity: "base", ignorePunctuation: true }));
}

const yamlString = (text) => JSON.stringify(text); // JSON-string is geldige YAML

function buildTemplate() {
  const options = [NONE_OPTION, ...selectableCafes(readCafes()).map(optionLabel)];
  return `# Dit bestand wordt gegenereerd door scripts/next-visit.mjs. Pas het niet met de hand aan.
name: Volgende halte
description: Duid het café aan waar we volgende donderdag naartoe gaan.
title: "Volgende halte"
labels: ["volgende-halte"]
body:
  - type: markdown
    attributes:
      value: |
        Kies het café en klik op **Submit new issue**. De site, de banner en de RSS-feed worden binnen enkele minuten bijgewerkt. Je krijgt een reactie in dit issue zodra het gebeurd is.

        Gaat het bezoek niet door? Kies dan "${NONE_OPTION}".
  - type: dropdown
    id: cafe
    attributes:
      label: ${FIELD_LABEL}
      description: Enkel cafés die we nog niet bezocht hebben.
      options:
${options.map((option) => `        - ${yamlString(option)}`).join("\n")}
    validations:
      required: true
`;
}

/** Haalt het antwoord onder "### Café" uit de tekst van een issueformulier */
function parseChoice(body) {
  const lines = String(body || "").replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.trim() === `### ${FIELD_LABEL}`);
  if (start === -1) return null;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("### ")) break;
    if (line.trim()) return line.trim();
  }
  return null;
}

/** Zet "nextVisit" binnen het blok van één café op de gegeven waarde */
function setNextVisitInText(text, cafeName, value) {
  const nameLine = `"name": ${JSON.stringify(cafeName)}`;
  const start = text.indexOf(nameLine);
  if (start === -1) throw new Error(`Café "${cafeName}" niet gevonden in cafes.json.`);
  const end = text.indexOf("\n  }", start);
  const block = text.slice(start, end);
  const updated = block.replace(/"nextVisit":\s*(true|false)/, `"nextVisit": ${value}`);
  if (updated === block && !/"nextVisit":\s*(true|false)/.test(block)) {
    throw new Error(`Geen nextVisit-veld gevonden bij "${cafeName}".`);
  }
  return text.slice(0, start) + updated + text.slice(end);
}

function apply() {
  const choice = parseChoice(process.env.ISSUE_BODY);
  if (!choice) throw new Error(`Ik vond geen keuze onder "${FIELD_LABEL}" in het issue.`);

  const cafes = readCafes();
  const current = cafes.find((cafe) => cafe.nextVisit === true) || null;
  let target = null;
  if (choice !== NONE_OPTION) {
    target = cafes.find((cafe) => optionLabel(cafe) === choice);
    if (!target) throw new Error(`"${choice}" staat niet (meer) in de cafélijst.`);
  }

  if ((current?.name ?? null) === (target?.name ?? null)) {
    return {
      status: "unchanged",
      cafe: target?.name ?? null,
      message: target
        ? `${target.name} staat al als volgende halte.`
        : "Er stond al geen volgende halte.",
    };
  }

  let text = readFileSync(CAFES_FILE, "utf8");
  for (const cafe of cafes.filter((c) => c.nextVisit === true)) {
    text = setNextVisitInText(text, cafe.name, false);
  }
  if (target) text = setNextVisitInText(text, target.name, true);
  JSON.parse(text); // controle: nog steeds geldige JSON
  writeFileSync(CAFES_FILE, text);

  return {
    status: "changed",
    cafe: target?.name ?? null,
    message: target
      ? `De volgende halte is nu ${target.name}${current ? ` (was ${current.name})` : ""}.`
      : `De volgende halte${current ? ` (${current.name})` : ""} is geschrapt.`,
  };
}

const command = process.argv[2];
try {
  if (command === "template") {
    writeFileSync(TEMPLATE_FILE, buildTemplate());
    console.log("Issueformulier bijgewerkt.");
  } else if (command === "apply") {
    console.log(JSON.stringify(apply()));
  } else {
    throw new Error("Gebruik: next-visit.mjs template | apply");
  }
} catch (error) {
  console.log(JSON.stringify({ status: "error", message: error.message }));
  process.exit(1);
}
