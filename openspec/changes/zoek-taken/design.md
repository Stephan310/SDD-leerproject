# Design

## Context

De vastgestelde keuzes staan in proposal.md en de vier delta’s. De bestaande lijst groepeert taken per rubriek in renderTasks in app/app.js en bouwt de rijen opnieuw op. takenbeheer vereist normaal zichtbaarheid en focus na verplaatsen. rubrieken vereist ook lege rubrieken en Niet ingedeeld. Die regels botsen met het verbergen van niet-passende taken en rubrieken. De gewijzigde eisen beperken de uitzonderingen tot de gefilterde lijst.

De huidige opslagpaden voor toevoegen en verplaatsen zetten de doelrubriek expliciet open. Alleen de weergave aanpassen zou die stand na een geslaagde schrijfactie blijvend veranderen. Ook kan de huidige terugval voor focus op een plusknop ontbreken bij nul resultaten.

## Goals / Non-Goals

De zoekweergave moet steeds uit de actuele volledige lijst afleidbaar zijn. Er komt geen zoekindex op schijf, netwerkverzoek, wijziging van het gegevensformaat of nieuwe bibliotheek. De volgende ontwerpkeuzes zijn voorstellen voor de latere uitvoering.

## Decisions

### Invoer en resultaten

Plaats vergrootglas, gelabeld zoekveld, Wissen, Sluiten en een rustige live-status buiten de opnieuw opgebouwde lijst. Gebruik de bestaande kopstijl, focusrand en tikvlakken van minimaal 44 × 44 CSS-pixels. Laat de bediening op smalle schermen over meerdere regels lopen. Wissen houdt het lege veld beschikbaar. Sluiten en Escape in het veld wissen de opdracht en geven focus terug aan het vergrootglas. Een open zoekveld is een filterbediening en telt niet als taak- of rubriekformulier.

Behandel lege invoer en alleen witruimte als inactief. Splits op reeksen witruimte, vergelijk letterlijk in kleine letters en behoud accenten en leestekens. Zo vindt ‘  MEL   kop ’ ook ‘Melk kopen’, telt ‘mel mel’ dezelfde taak eenmaal en vindt ‘.’ alleen een echte punt. Zoek per taak in de eigen omschrijving en rubrieknaam. Gebruik geen reguliere expressie uit gebruikersinvoer. Bereken bij iedere invoer de treffers opnieuw. Een afzonderlijke index zou bij hernoemen en verplaatsen extra synchronisatie vragen.

Gebruik de bestaande rubriekvolgorde en tasksInDisplayOrder. Filter de geordende rijen zonder de broncollectie te wijzigen. Houd het resultaatbericht gescheiden van de melding voor een lege lijst en van opslagfouten. Bij nul blijven Wissen en Sluiten bereikbaar, ook bij een werkelijk lege lijst. Na wissen kan de gebruiker daar de eerste taak toevoegen.

### Tijdelijke weergave en blijvende wijzigingen

Leid de zichtbare open stand af uit het filter. Laat de bewaarde collapsed-waarde ongemoeid, ook bij toevoegen en verplaatsen tijdens zoeken. Een kopie van de hele lijst terugzetten zou intussen opgeslagen handelingen verliezen. Bestaande rubrieken behouden zo hun stand per identiteit, nieuwe beginnen open en verwijderde keren niet terug. Houd tijdens zoeken de zichtbare koppen open met correcte uitgebreide status en leg uit waarom inklappen tijdelijk niet beschikbaar is.

Annuleer bij de eerste actieve invoer een lopende sleepactie, verlaat de ordeningsstand en blokkeer ook de achterliggende stap- en sleepacties. Een late pointer-up mag geen wijziging uitvoeren. Laat de gewone weergavekeuze beschikbaar. Bij wissen blijft de ordeningsstand gesloten. De blokkade betreft taakposities, los van rubriekbeheer en de doelkeuze bij bewerken.

Gebruik bij bewerken alle rubrieken als bestemming en bij opslaan de volledige actuele doelvolgorde inclusief verborgen taken. Pas na geslaagde opslag via saveState de selectie opnieuw toe. Houd de invoer tijdens een lopende opslag stabiel. Herstel focus bij dezelfde taak waar mogelijk, bij verwijderen op een volgende zichtbare actie en anders op het zoekveld. Meld wanneer een opgeslagen taak buiten de selectie valt.

## Risks / Trade-offs

- Hertekenen kan een concept of conflictkeuze verwijderen. Behoud bij validatie- en schrijffouten de invoer en de filtercontext. Bij een conflict tussen tabbladen blijft de bestaande expliciete keuze gelden. Na keuze voor de opgeslagen versie of geslaagd overschrijven bepaalt de overgenomen tekst de treffers.
- Bij laadfouten krijgt de bestaande blokkade voorrang. Zet zoeken uit tot de lijst weer leesbaar is. Initialiseer het veld bij herladen expliciet leeg om automatisch formulierherstel door de browser op te vangen.
- Veel rijen kunnen typen vertragen. Controleer snel typen, plakken en terugwissen bij een lange lijst. Het laatste resultaat moet bij de actuele invoer horen en de cursor mag niet verspringen.

## Migration Plan

Er is geen conversie nodig. Controleer bestaande en eerder gemigreerde lijsten met beide weergaven. Bij terugkeer naar de vorige versie blijven gewone mutaties via hetzelfde opslagformaat leesbaar.

## Open Questions

De onderstaande uitkomsten zijn **voorstellen ter beoordeling**, geen vastgestelde eisen. Bevestig of wijzig ze vóór implementatie en verwerk de keuze in de betreffende scenario’s.

| Beslispunt | Voorgestelde keuze en acceptatieproef |
| --- | --- |
| Mogen woorden over beide velden verdeeld zijn? | Ja. Bij ‘werk melk’ past ‘Melk halen’ in Werk en dezelfde taak in Thuis valt af. Bij de strengere variant moeten alle woorden binnen één veld staan. |
| Wat tellen de rubriekkoppen? | Behoud de volledige aantallen met een label dat dit verduidelijkt. Bij twee open taken en één voltooide met alleen de voltooide als treffer blijft de kop 2 open en 1 voltooid, de zoekstatus meldt 1. De andere optie is 0 en 1 in de kop. |
| Hoe werken toevoegen en open formulieren tijdens zoeken? | Bied de plus bij zichtbare rubrieken. Bij ‘mel’ voegt de gebruiker ‘Brood’ toe naast ‘Melk’. De telling blijft 1, een melding bevestigt toevoegen en na wissen staan beide taken er. Blokkeer wijzigen en wissen van de zoektekst tijdens elk open formulier tot afronden of annuleren, zodat een concept nooit verdwijnt. Alternatief is zoeken eerst beëindigen voor toevoegen en een aparte bevestiging bij filterwijziging met concept. |
| Blijft de opdracht actief bij rubriekbeheer? | Toon in beheer alle rubrieken en bewaar de opdracht tot terugkeer. Bij ‘werk’ verdwijnt na hernoemen van Werk naar Kantoor de taak ‘Bellen’ uit de resultaten. Na bevestigde verwijdering van Werk wordt ‘Werkplan’ gevonden in Niet ingedeeld. Een nieuw aangemaakte lege rubriek verschijnt pas na wissen in de lijst. Alternatief is de opdracht bij openen van beheer wissen. |
