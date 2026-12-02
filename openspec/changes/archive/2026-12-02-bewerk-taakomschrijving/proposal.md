# Proposal

## Why

Een gebruiker moet een omschrijving kunnen corrigeren zonder de taak opnieuw aan te maken en daarbij haar status of plaats in de lijst te verliezen.

## What Changes

- Voeg voor open en voltooide taken naast de prullenbak een potloodknop met toegankelijke naam ‘Taak bewerken’ toe.
- Open in dezelfde regel een ingevuld veld met Opslaan en Annuleren. Valideer lege invoer en invoer met alleen witruimte.
- Bewaar een geslaagde wijziging lokaal met behoud van taakidentiteit, status en positie in beide weergaven. Sluit opslagfouten aan op de bestaande afhandeling.
- Verifieer toetsenbordbediening en bediening op een Samsung in staande stand. Rubrieken vallen buiten deze wijziging.

## Capabilities

### New Capabilities

### Modified Capabilities

- `takenbeheer` — Bewerken, annuleren, invoercontrole en bediening in de taakregel.
- `lokale-taakopslag` — Herstel van gewijzigde omschrijvingen en gedrag bij een mislukte schrijfactie.

## Impact

De taakregels in de browser, de verwerking van taakmutaties en de browsertests worden geraakt. Het bestaande opslagformaat bevat al de taakomschrijving.
