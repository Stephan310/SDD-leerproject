# T26 – Deadlines en waarschuwingen

## Why

Een gebruiker wil in de takenlijst zien wat te laat is en wat vandaag of morgen aandacht vraagt, ook als een rubriek dicht staat.

## What Changes

- Voeg bij een taak desgewenst een datum en eventueel een tijd toe. Beide blijven wijzigbaar en verwijderbaar.
- Toon per open taak de termijn in woorden en kleur. Toon boven de lijst drie aantallen die vanzelf veranderen.
- Bewaar de gekozen lokale waarden bij heropenen en overdracht. Bescherm de lijst tegen oudere schrijvers.
- Houd taken bruikbaar bij een onleesbare voorkeur. Beoordeel de tijdelijke invloed van een oud tabblad zolang de voorkeur nog uit de oude opslag moet komen.

## Capabilities

### Modified Capabilities

- takenbeheer omvat invoer, weergave en telling.
- lokale-taakopslag omvat migratie en bescherming tegen conflicten.
- backup-en-herstel omvat twee bestandsversies en veilig vervangen.

## Impact

Rubrieken en taakzoeken behouden hun eisen. De samenvatting staat los van de zoekresultaten en rubriektellers. Geen centraal overzicht, nieuwe sortering, externe of pushmeldingen, agenda, plandatum, herhaling, accounts of synchronisatie.

Alleen een voorstel. De keuzes in design.md vragen onafhankelijke beoordeling en Stephans akkoord op de volledige voorstelcommit vóór de bouw.
