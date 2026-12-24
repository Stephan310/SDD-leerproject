# Spec Delta

## Purpose

Laat gebruikers taken terugvinden en direct behandelen zonder de indeling van hun lijst kwijt te raken.

## ADDED Requirements

### Requirement: Zoeken openen en wissen
De webapp SHALL het zoekveld standaard verbergen, via een toegankelijk benoemd vergrootglas openen en bij elke invoer direct filteren. De gebruiker kan de zoekopdracht duidelijk wissen en het zoeken beëindigen.

#### Scenario: Zoeken zonder muis op de laptop
- **WHEN** de gebruiker met Tab en Enter het vergrootglas activeert en ‘mel’ typt
- **THEN** krijgt het gelabelde veld zichtbare focus en verschijnen treffers zonder bevestiging of focusverlies
- **WHEN** de gebruiker met het toetsenbord Wissen kiest
- **THEN** keert de ongefilterde lijst terug en verdwijnt de resultaatmelding

### Requirement: Taken op alle woorden vinden
De webapp SHALL per open of voltooide taak de omschrijving en rubrieknaam doorzoeken. Elk zoekwoord moet hoofdletterongevoelig als deeltekst voorkomen, in willekeurige volgorde. De app telt elke gevonden taak eenmaal en meldt het totaal zichtbaar en voor hulptechnologie, met een duidelijke melding bij nul.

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
De webapp SHALL binnen de resultaten afvinken, terugzetten, bewerken, verwijderen en verplaatsen toestaan. Na elke geslaagde wijziging toont de app direct de actuele treffers en hun aantal in de gekozen taakvolgorde. Concepten en mislukte wijzigingen veranderen de selectie van treffers niet.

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
- **GIVEN** Chrome op een Samsung Galaxy A52s 5G in staande stand met een lange rubrieknaam en taakomschrijving
- **WHEN** de gebruiker het vergrootglas aantikt, een lang woord typt, verticaal scrolt en wist
- **THEN** blijven zoekveld, telling en wissen bereikbaar, loopt de tekst binnen het scherm en keert de oorspronkelijke lijst terug

#### Scenario: Werken op 320 CSS-pixels
- **WHEN** de gebruiker met aanraking een gevonden taak afvinkt, terugzet, via het potlood naar een andere rubriek verplaatst met behoud van het zoekwoord in de omschrijving en vervolgens verwijdert
- **THEN** volgt de status elke tik, verschijnt de taak eenmaal in het doel en daalt de telling pas bij verwijderen met één, zonder onbedoelde sleepactie
