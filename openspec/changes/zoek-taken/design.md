# Design

## Context

De vastgestelde keuzes staan in proposal.md en de vier delta’s. De bestaande lijst groepeert taken per rubriek in renderTasks in app/app.js en bouwt de rijen opnieuw op. takenbeheer vereist normaal zichtbaarheid en focus na verplaatsen. rubrieken vereist ook lege rubrieken en Niet ingedeeld. Die regels botsen met het verbergen van niet-passende taken en rubrieken. De gewijzigde eisen beperken de uitzonderingen tot de gefilterde lijst.

De huidige opslagpaden voor toevoegen en verplaatsen zetten de doelrubriek expliciet open. Alleen de weergave aanpassen zou die stand na een geslaagde schrijfactie blijvend veranderen. Ook kan de huidige terugval voor focus op een plusknop ontbreken bij nul resultaten.

## Goals / Non-Goals

De zoekweergave moet steeds uit de actuele volledige lijst afleidbaar zijn. Er komt geen zoekindex op schijf, netwerkverzoek, wijziging van het gegevensformaat of nieuwe bibliotheek.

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

## Goedgekeurde besluiten

- Eén taak mag woorden in haar omschrijving en andere woorden in haar rubrieknaam bevatten. Bereken beide koptellingen uitsluitend over de treffers. Zonder filter telt de volledige rubriek weer mee.
- Geef het veld direct binnen de activering van het vergrootglas focus, zodat de mobiele browser het schermtoetsenbord kan openen. Toets dit op een echte telefoon zonder beperking tot een model.
- Laat toevoegen in zichtbare rubrieken toe. Bevestig na geslaagde opslag van een niet-passende taak dat deze buiten de zoekresultaten valt. Vergrendel de zoekbediening bij een open taak- of rubriekformulier tot opslaan of annuleren, ook bij fouten en conflicten.
- Toon in beheer alle rubrieken. Houd de opdracht in het geheugen en bereken bij terugkeer de resultaten opnieuw met de actuele namen en indeling.
