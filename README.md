# donderdagbier.be

Elke donderdag trekken we met een vaste groep vrienden naar een ander café in Groot-Waregem. Ter plaatse geeft elk jurylid punten in zes categorieën: pils, picon, bediening, gezelligheid, muziek en aanbod. [donderdagbier.be](https://donderdagbier.be) houdt bij waar we al geweest zijn, hoe elk café scoorde en waar we de volgende keer naartoe gaan.

## Gemaakt met AI, gevuld door ons

De website is volledig met behulp van AI geprogrammeerd. Elke regel code, van de kaart en de rapporten tot de RSS-feed en de GitHub Actions, is geschreven door AI-assistenten (GitHub Copilot en Claude), op basis van onze vragen en feedback.

Het idee en de cijfers zijn wel van ons. De donderdagtraditie, de cafélijst, de juryscores en de prijzen komen uit onze eigen bezoeken en zijn niet door AI verzonnen. De verslagen schrijven we op basis van onze eigen indrukken, al heeft AI sommige wat mooier verwoord.

## Zo werkt de site

De site is statisch en draait op GitHub Pages. Alle gegevens staan in [`cafes.json`](cafes.json): per café de locatie, de bezoekdatum, de prijzen, het verslag en de punten van elk jurylid.

- De eindscore wordt altijd berekend uit de jurypunten. Per categorie zijn er maximaal 12 punten, dus 72 in totaal.
- Heeft een café geen picon, dan valt de categorie niet weg. Ze krijgt dan 0 punten.
- Cafés met `"nvt": true` zijn bezocht, maar kregen geen score, bijvoorbeeld omdat het café dicht was of geen echt café bleek. Ze tellen niet mee in de ranking en de rapporten.

| Bestand | Inhoud |
| --- | --- |
| `index.html` | Overzicht, ranking, lijst en kaart, detailpagina's per café |
| `rapporten.html` | Seizoensrapport met grafieken en statistieken |
| `huisregels.html` | De huisregels en de berekening van de score |
| `faq.html` | Veelgestelde vragen |
| `rss.html` | Uitleg over de RSS-feed |
| `changelog.html` | Alle wijzigingen per versie |
| `app.js`, `styles.css` | De logica en de opmaak van de site |
| `menu.js` | Het hoofdmenu op gsm |
| `scripts/` | Scripts voor de RSS-feed en de volgende halte |
| `.github/` | Workflows en het issueformulier |

## Volgende halte instellen

Je hoeft de code niet aan te passen. Open een [nieuw issue](https://github.com/MichelMichels/donderdagbier/issues/new/choose), kies "Volgende halte" en selecteer het café. Een GitHub Action past `cafes.json` aan, publiceert de site en sluit het issue met een bevestiging. Gaat een bezoek niet door, kies dan "Geen volgende halte".

Alleen wie schrijfrechten heeft op deze repository kan de halte aanpassen.

## Scores toevoegen

Na een bezoek zet je in `cafes.json` bij het café `"rated": true`, en vul je de bezoekdatum, de prijzen, het verslag en de punten van de jury in. Push naar `main` en de site wordt automatisch bijgewerkt.

## RSS-feed

Op [donderdagbier.be/feed.xml](https://donderdagbier.be/feed.xml) verschijnt een bericht bij elke nieuwe volgende halte en elke nieuwe score. De feed wordt bij elke publicatie opgebouwd uit de git-geschiedenis van `cafes.json`. Je hoeft er dus niets extra voor bij te houden. Meer uitleg voor bezoekers staat op [donderdagbier.be/rss.html](https://donderdagbier.be/rss.html).

## Lokaal bekijken

De site laadt `cafes.json` met `fetch`, dus rechtstreeks openen vanaf je schijf werkt niet. Start een eenvoudige webserver in de map van de repository, bijvoorbeeld:

```bash
npx serve .
```

De feed maak je lokaal met `node scripts/build-feed.mjs`.

## Licentie

MIT, zie [LICENSE](LICENSE).

Drink met mate. Schol!
