# T28 – Deadlinefilters en taakherstel

## Why

De deadlineaantallen laten zien hoeveel aandacht nodig is, maar de gebruiker moet de taken zelf opzoeken. Wie bij het behandelen van die selectie per ongeluk een taak verwijdert, mist een veilige weg terug.

## What Changes

**Vaste grenzen** — Gebruik de bestaande lokale deadlineberekening en taakvolgorde. Bescherm concepten, andere taken en latere wijzigingen. Alleen de laatste geslaagde individuele verwijdering komt tijdelijk in aanmerking. Geen prullenbak, rubriekherstel of herstelactie na herladen.

**Advies aan Stephan** — Beoordeel de volgende keuzes als één geheel na onafhankelijke beoordeling door ChatGPT.

- **T28a** — Kies één deadlinecategorie tegelijk, eventueel samen met zoeken. De actieve knop wist alleen de categorie. ‘Alle taken’ wist beide selecties. Toon globale deadlineaantallen en lokale treffers afzonderlijk.
- **T28b** — Bied ‘Ongedaan maken’ standaard 10 seconden aan, met vooraf instelbare verlenging en pauze bij gerichte bediening. Voeg één taak terug in de actuele lijst. Weiger bij twijfel over identiteit, bron of rubriek.
- **T28c** — Pas de actuele selectie en klok ook na herstel toe. Meld expliciet wanneer een opgeslagen taak buiten beeld valt.

## Capabilities

### New Capabilities

Geen. De bestaande functies omvatten het tonen, verwijderen en bewaren van taken.

### Modified Capabilities

- `takenbeheer` — Deadlinekeuze, acties, volgorde, focus, herstelbediening en gezamenlijke scenario’s.
- `taakzoeken` — Doorsnede, telling en afzonderlijk wissen.
- `rubrieken` — Tijdelijke zichtbaarheid, aantallen en beheer bij elke selectie.
- `lokale-taakopslag` — Tijdelijke toestand en veilige invoeging met conflictcontrole.
- `backup-en-herstel` — Scheiding tussen tijdelijk taakherstel en volledige vervanging.

## Impact

T28a is niveau 2 wegens gewijzigde bediening met omkeerbare selectie. T28b en de schrijfscenario’s van T28c zijn niveau 3 wegens mogelijk gegevensverlies door duplicatie of overschrijven. Pas de extra controles op de hele combinatie toe.

Later raken de wijzigingen app/app.js, index.html, style.css, tests/browser.mjs en README.md. Geen migratie, nieuw bestandsformaat, netwerkverkeer of afhankelijkheid. Deze fase levert uitsluitend het voorstel. Stephan beslist over de exacte voorstelcommit, inclusief termijn en veilige weigeringen. Praktijkacceptatie en vrijgave volgen afzonderlijk.
