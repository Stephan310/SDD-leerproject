# Proposal

## Why

Op de Samsung wil de gebruiker open taken snel bovenaan kunnen zien en ook kunnen terugkeren naar de oorspronkelijke invoegvolgorde. De app moet de gekozen weergave bij een volgend bezoek herstellen.

## What Changes

- Voeg de weergaven **Invoegvolgorde** en **Open taken eerst** toe. Binnen open en voltooide taken blijft de oorspronkelijke invoegvolgorde gelden.
- Gebruik Invoegvolgorde als beginstand zolang er geen voorkeur is opgeslagen en herstel een opgeslagen keuze na herladen en opnieuw openen.
- Pas beide weergaven ook toe op reeds opgeslagen taken. Een statuswijziging werkt direct door in de zichtbare volgorde.

## Capabilities

### New Capabilities

### Modified Capabilities

- `takenbeheer` — Keuze van taakvolgorde en directe bijwerking op Samsung.
- `lokale-taakopslag` — Bewaren en herstellen van de volgordevoorkeur en compatibiliteit met bestaande taakrecords.

## Impact

De wijziging raakt de browserinterface, de weergave van de takenlijst, lokale opslag en browsertests. De acceptatie omvat een praktijktest op een echte Samsung. Synchronisatie van de voorkeur tussen apparaten of browserprofielen valt buiten scope.
