# Design

## Context

`app/app.js` bewaart taken in een Map in invoegvolgorde. De app schrijft die waarden in dezelfde volgorde naar `takenlijst:v1` en leest de opgeslagen array in die volgorde terug. Een statuswijziging vervangt een taak op haar bestaande positie. Na een mislukte schrijfactie blijft de vorige lijsttoestand gelden.

## Goals / Non-Goals

**Goals:** Behoud één bron voor de invoegvolgorde. Bewaar de keuze lokaal en houd bestaande taken bruikbaar.

**Non-Goals:** Handmatig herschikken, opslagmigratie en synchronisatie tussen apparaten vallen buiten dit ontwerp.

## Decisions

- Leid de zichtbare lijst af uit de Map. Doorloop voor Open taken eerst eerst de onvoltooide en daarna de voltooide taken, telkens in Map-volgorde. De weergave opnieuw berekenen na een geslaagde mutatie houdt ook nieuw toegevoegde en teruggezette taken op de juiste positie. Het opslaan van de gegroepeerde volgorde zou de oorspronkelijke volgorde verloren laten gaan.
- Bewaar de voorkeur onder een aparte lokale sleutel. Zo blijft het bestaande taakformaat leesbaar en schrijft een weergavewissel alleen de voorkeur. Ontbrekende, ongeldige of onleesbare voorkeuren vallen terug op Invoegvolgorde. Als alleen het lezen van de voorkeur mislukt, blijft de taakbediening beschikbaar en verschijnt voor de terugval geen aparte foutmelding. Is het laden van taken mislukt, schakel dan ook de volgordekeuze uit zodat de app geen opslagmutaties uitvoert. Als het bewaren van de keuze faalt, laat de vorige selectie en volgorde staan en gebruik een afzonderlijke zichtbare melding.
- Gebruik als uitgangspunt een gelabeld, native keuzeveld boven de lijst. Dat biedt aanraak- en toetsenbordbediening met zichtbare selectie. Een radiogroep kan dezelfde keuzes permanent zichtbaar maken, maar gebruikt meer ruimte. Herstel na hertekenen de focus op het statusvakje van dezelfde taak op basis van taak-ID.

## Risks / Trade-offs

- Een taak kan direct na afvinken van plaats veranderen. Behoud de focus en koppel bediening aan taak-ID, ook bij gelijke omschrijvingen.
- Een mislukte statuswijziging mag de zichtbare sorteervolgorde niet veranderen. Werk de weergave pas bij nadat de taakmutatie succesvol is bewaard.

## Migration Plan

Lees bestaande taakarrays in de opgeslagen volgorde. Een upgrade vereist geen herschrijving. Bij terugkeer naar de eerdere versie blijft de bestaande taakopslag leesbaar. Die versie gebruikt de afzonderlijke voorkeurssleutel niet.

## Open Questions

De precieze uitlijning en ruimte rond het voorgestelde keuzeveld kunnen bij visuele beoordeling op de Samsung worden bepaald.
