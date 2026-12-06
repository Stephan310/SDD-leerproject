# Proposal

## Why

Met zelfgemaakte, inklapbare rubrieken kan de gebruiker een langere takenlijst overzichtelijk houden en vanuit de juiste rubriek nieuwe taken toevoegen.

## What Changes

- Toon taken in rubrieken met een kleuraccent en afzonderlijke aantallen voor open en voltooide taken. Lege rubrieken blijven zichtbaar. De vaste rubriek **Niet ingedeeld** vangt bestaande en teruggeplaatste taken op.
- Voeg **Rubrieken beheren** toe voor aanmaken, hernoemen, verwijderen na bevestiging, kleur kiezen en volgorde aanpassen. Aanmaken kan ook vanuit de dagelijkse weergave.
- Vervang het algemene invoerveld door toevoegen per rubriek. Breid het bestaande bewerkformulier uit met een rubriekkeuze en pas de bestaande taakvolgorde binnen iedere rubriek toe.
- Bewaar rubrieken, volgorde en inklapstatus lokaal. Behoud eerdere taken en de bestaande foutafhandeling. Het ontwerp beschrijft de voorgestelde opslaggrens en de keuzes voor beoordeling.

## Capabilities

### New Capabilities

- `rubrieken` — Rubrieken beheren, tonen, in- en uitklappen en toegankelijk herschikken.

### Modified Capabilities

- `takenbeheer` — Toevoegen per rubriek, rubriek wijzigen via taakbewerking en sorteren binnen rubrieken.
- `lokale-taakopslag` — Bestaande taken behouden en wijzigingen aan rubrieken en taakindeling als geheel bewaren.

## Impact

Raakt de statische HTML, CSS en JavaScript, lokale browseropslag en de Edge-browsertests. De integratie eindigt met een praktijktest op de Samsung Galaxy A52s via Cloudflare-previewbranch `test`.
