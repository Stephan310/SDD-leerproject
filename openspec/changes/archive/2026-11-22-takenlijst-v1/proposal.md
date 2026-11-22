# Proposal

## Why

Dit SDD-leerproject gebruikt een eenvoudige takenlijst om eerst toetsbare specificaties en plannen te beoordelen en pas daarna implementatie toe te staan. De gebruiker moet dagelijkse taken op een Samsung-telefoon kunnen beheren en lokaal behouden.

## What Changes

Goedgekeurde eisen voor versie 1:
- Browserwebapp met een omschrijving en voltooidstatus per taak.
- Taken toevoegen; lege invoer en uitsluitend spaties weigeren.
- Taken met gelijke omschrijvingen afzonderlijk toevoegen, afvinken, terugzetten en verwijderen.
- Voltooid markeren, terugzetten naar onvoltooid en verwijderen.
- Omschrijvingen, statuswijzigingen en verwijderingen automatisch lokaal bewaren en de lijst na herladen herstellen. Bij heropenen geldt herstel op hetzelfde apparaat, in dezelfde browser en hetzelfde browserprofiel, op dezelfde origin en in een normale browsersessie met beschikbare en niet gewiste lokale opslag.
- Bij een mislukte schrijfactie tijdens toevoegen, afvinken, terugzetten of verwijderen de vorige lijsttoestand behouden en duidelijk melden dat lokaal bewaren is mislukt. Dit geldt ook bij geweigerde schrijftoegang. Bij mislukt toevoegen blijft de omschrijving in het invoerveld staan.
- Bedienbaar op een Samsung-telefoon.

Buiten scope: accounts, synchronisatie, omschrijvingen bewerken, deadlines, prioriteiten, categorieën, PWA-installatie en offline openen. Behoud na wissen van browsergegevens wordt niet gegarandeerd.

## Capabilities

### New Capabilities
- `takenbeheer`: taken toevoegen, status wisselen, verwijderen, lege en ongeldige invoer afhandelen en mobiel bedienen.
- `lokale-taakopslag`: de actuele takenlijst automatisch lokaal behouden en herstellen binnen dezelfde browser en hetzelfde apparaat.

### Modified Capabilities

Geen; de bestaande specificatie-inventaris is leeg.

## Impact

Geobserveerd: het project bevat alleen `.agents` en `openspec`; er zijn geen applicatiecode, tests of bestaande specificaties aanwezig. Dit voorstel wijzigt uitsluitend de nieuwe wijzigingsmap. Een latere, afzonderlijk goedgekeurde implementatie zal de browserinterface en lokale opslag toevoegen.

Technische oplossingen in design.md zijn ontwerpvoorstellen ter beoordeling. Implementatie vereist een afzonderlijke opdracht.
