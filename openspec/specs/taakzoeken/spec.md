# taakzoeken Specification

## Purpose

Laat gebruikers taken terugvinden en direct behandelen zonder de indeling van hun lijst kwijt te raken.

## Requirements

### Requirement: Zoeken openen en wissen
De webapp SHALL het zoekveld standaard verbergen, via een toegankelijk benoemd vergrootglas openen en direct focussen en bij elke invoer direct filteren. De gebruiker kan de zoekopdracht duidelijk wissen en het zoeken beëindigen.

#### Scenario: Zoeken zonder muis op de laptop
- **WHEN** de gebruiker met Tab en Enter het vergrootglas activeert en ‘mel’ typt
- **THEN** krijgt het gelabelde veld zichtbare focus en verschijnen treffers zonder bevestiging of focusverlies
- **WHEN** de gebruiker met het toetsenbord Wissen kiest
- **THEN** blijft het veld open en leeg, blijft een eventuele deadlinekeuze gelden en keert zonder die keuze de ongefilterde lijst zonder resultaatmelding terug

### Requirement: Taken op alle woorden vinden
De webapp SHALL per open of voltooide taak de omschrijving en rubrieknaam doorzoeken. Elk zoekwoord moet hoofdletterongevoelig als deeltekst voorkomen, in willekeurige volgorde en eventueel verdeeld over beide velden. Bij een deadlinekeuze tellen alleen passende open taken uit die categorie als treffers. De app telt elke gevonden taak eenmaal en meldt het totaal zichtbaar en voor hulptechnologie, met een duidelijke melding bij nul.

#### Scenario: Omgekeerde volgorde en gelijke omschrijvingen
- **GIVEN** Werk bevat ‘Melk kopen’ open en voltooid, en ‘Melk halen’ open
- **WHEN** de gebruiker ‘KOP mel’ invoert
- **THEN** verschijnen beide taken ‘Melk kopen’ afzonderlijk met totaal 2
- **WHEN** de gebruiker ‘werk’ invoert
- **THEN** verschijnen alle drie de taken met totaal 3

#### Scenario: Geen combinatie tussen verschillende taken
- **GIVEN** Thuis bevat alleen ‘Melk halen’ en ‘Brood kopen’
- **WHEN** de gebruiker ‘melk brood’ invoert
- **THEN** meldt de app 0 gevonden taken, blijft wissen beschikbaar en verschijnt geen suggestie dat de hele lijst leeg is

### Requirement: Resultaten direct bijwerken
De webapp SHALL binnen de resultaten voor zover de status dit toelaat afvinken, terugzetten, bewerken, verwijderen en verplaatsen toestaan. Na elke geslaagde wijziging toont de app direct de actuele treffers en hun aantal in de gekozen taakvolgorde. Concepten en mislukte wijzigingen veranderen de selectie van treffers niet.

#### Scenario: Status wisselen zonder verborgen taken te verschuiven
- **GIVEN** de eigen volgorde is ‘Bel A’ voltooid, ‘Lezen’ open, ‘Bel B’ open
- **WHEN** de gebruiker in Open taken eerst zoekt op ‘bel’
- **THEN** verschijnen B en A in die volgorde
- **WHEN** de gebruiker B afvinkt en daarna weer openzet
- **THEN** is de volgorde eerst A, B en daarna B, A met steeds twee treffers en dezelfde weergavekeuze
- **WHEN** de gebruiker wist en Eigen volgorde kiest
- **THEN** is de oorspronkelijke volgorde inclusief ‘Lezen’ intact

#### Scenario: Bewerken en verwijderen van gelijknamige taken
- **GIVEN** twee taken ‘Bel A’ zijn de enige treffers voor ‘bel’
- **WHEN** de gebruiker de eerste wijzigt in ‘Mail A’ en annuleert
- **THEN** blijven beide treffers staan
- **WHEN** dezelfde wijziging slaagt
- **THEN** resteert alleen de tweede taak met totaal 1
- **WHEN** de gebruiker deze verwijdert
- **THEN** verschijnt de nulmelding en na wissen resteert ‘Mail A’

### Requirement: Mobiel zoeken en handelen
De webapp SHALL zoeken en alle resultaatacties met aanraking in de bestaande visuele stijl aanbieden, zonder horizontaal scrollen of afgedekte bediening.

#### Scenario: Schermtoetsenbord en lange tekst
- **GIVEN** een mobiele browser op een echte telefoon in staande stand met een lange rubrieknaam en taakomschrijving
- **WHEN** de gebruiker het vergrootglas aantikt, een lang woord typt, verticaal scrolt en wist
- **THEN** krijgt het veld direct focus, opent het schermtoetsenbord voor zover de browser dit ondersteunt, blijven zoekveld, telling en wissen bereikbaar, loopt de tekst binnen het scherm en keert de lijst volgens de resterende deadlinekeuze terug

#### Scenario: Werken op 320 CSS-pixels
- **WHEN** de gebruiker met aanraking een gevonden taak afvinkt, terugzet, via het potlood naar een andere rubriek verplaatst met behoud van het zoekwoord in de omschrijving en vervolgens verwijdert
- **THEN** volgt de status elke tik, verschijnt de taak eenmaal in het doel en daalt de telling pas bij verwijderen met één, zonder onbedoelde sleepactie

#### Scenario: Zoeken over twee velden en sluiten
- **GIVEN** Werk en Thuis bevatten elk ‘Melk halen’
- **WHEN** de gebruiker ‘werk melk’ invoert
- **THEN** verschijnt uitsluitend de taak uit Werk met totaal 1
- **WHEN** de gebruiker Sluiten kiest
- **THEN** verdwijnt het veld, krijgt het vergrootglas focus en keren zonder deadlinekeuze beide taken in hun oorspronkelijke rubrieken terug

### Requirement: Toevoegen en concepten beschermen
De webapp SHALL toevoegen in zichtbare rubrieken toestaan en bij een opgeslagen toevoeging buiten de resultaten dit expliciet melden. Tijdens elk open taak- of rubriekformulier SHALL wijzigen, wissen en sluiten van de zoekopdracht en wijzigen van de deadlinekeuze geblokkeerd zijn tot afronden of annuleren.

#### Scenario: Toevoegen met filter
- **GIVEN** ‘mel’ vindt alleen ‘Melk’ in Werk
- **WHEN** de gebruiker via de plus ‘Brood’ toevoegt
- **THEN** bevestigt de app dat de taak opgeslagen is en buiten de zoekresultaten valt, met nog één treffer
- **WHEN** de gebruiker ‘Meloen’ toevoegt
- **THEN** zijn er twee treffers en na wissen staan alle drie taken in Werk

#### Scenario: Concept en fout behouden
- **WHEN** de gebruiker tijdens toevoegen, bewerken of rubriek aanmaken met concepttekst het filter probeert te wijzigen, wissen of sluiten, ook na een schrijffout
- **THEN** blijven concept, eventuele fout en zoektekst intact en is zoeken pas na annuleren of geslaagd opslaan weer bedienbaar

### Requirement: T28a Zoektekst combineren met één categorie
De app SHALL bij zoekwoorden en/of een deadlinekeuze één zichtbaar en toegankelijk resultaattotaal voor de doorsnede geven, ook nul. Lege zoektekst of alleen witruimte stelt geen tekstvoorwaarde. Wissen en Sluiten verwijderen uitsluitend de tekstvoorwaarde, de actieve categorie opnieuw kiezen uitsluitend de deadlinevoorwaarde. Alleen ‘Alle taken’ heft beide tegelijk op.

#### Scenario: T28c Gelijke namen en herstel
- **GIVEN** Werk bevat twee open taken ‘Bel’ voor vandaag, ‘Mail’ voor vandaag en ‘Bel’ voor morgen
- **WHEN** de gebruiker ‘werk bel’ zoekt en Vandaag kiest
- **THEN** zijn er twee treffers en staan Vandaag en Morgen op 3 en 1
- **WHEN** de gebruiker één ‘Bel’ verwijdert en binnen de termijn herstelt
- **THEN** gaan de treffers van 2 via 1 terug naar 2 en Vandaag van 3 via 2 terug naar 3 zonder tekstverlies
- **WHEN** de gebruiker Vandaag uitzet, weer aanzet en zoeken sluit
- **THEN** zijn er achtereenvolgens 3, 2 en 3 treffers, met als laatste alleen Vandaag actief
- **WHEN** de gebruiker opnieuw zoekt op ‘bel’ en Alle taken kiest
- **THEN** verdwijnen beide voorwaarden en de resultaatmelding, zijn alle vier taken zichtbaar en krijgt het vergrootglas focus
