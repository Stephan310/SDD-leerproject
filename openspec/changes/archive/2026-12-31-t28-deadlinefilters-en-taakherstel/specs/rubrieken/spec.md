## MODIFIED Requirements

### Requirement: Vaste en lege rubrieken tonen
De webapp SHALL buiten de gefilterde lijst altijd de vaste rubriek Niet ingedeeld tonen. Deze staat bij afwezigheid van een opgeslagen rubriekvolgorde bovenaan en kan worden verplaatst. De rubriek begint met een grijs kleuraccent dat de gebruiker kan wijzigen. De webapp SHALL hernoemen en verwijderen van deze rubriek verhinderen en buiten de gefilterde lijst lege rubrieken blijven tonen. Bij zoeken of een deadlinefilter SHALL de lijst uitsluitend rubrieken met treffers tonen.

#### Scenario: Vaste rubriek zonder taken
- **GIVEN** er zijn geen taken en geen bewaarde rubriekvolgorde
- **WHEN** de gebruiker de app opent en Rubrieken beheren bekijkt
- **THEN** staat Niet ingedeeld bovenaan met standaard een grijs accent en biedt beheer voor die rubriek verplaatsen en kleur wijzigen, terwijl hernoemen en verwijderen niet beschikbaar zijn

#### Scenario: Lege rubriek blijft in de dagelijkse weergave
- **GIVEN** er is geen zoek- of deadlinefilter en de zelfgemaakte rubriek Werk bevat één taak
- **WHEN** de gebruiker die taak verwijdert
- **THEN** blijft de rubriek Werk zichtbaar met beide aantallen op nul

#### Scenario: Ook de vaste rubriek kan tijdelijk verdwijnen
- **GIVEN** Niet ingedeeld bevat ‘Lezen’, Werk bevat ‘Mailen’ en Mail is leeg
- **WHEN** de gebruiker ‘mail’ zoekt
- **THEN** verschijnt alleen Werk, ook al past de naam van de lege rubriek
- **WHEN** de gebruiker wist
- **THEN** verschijnen alle drie de rubrieken weer in hun bestaande volgorde

### Requirement: Rubrieken onafhankelijk inklappen
De webapp SHALL zonder zoek- of deadlinefilter elke rubriek onafhankelijk laten in- en uitklappen en de bewaarde toestand per rubriek herstellen na herladen en heropenen onder de geldende voorwaarden voor lokale opslag. Bij inklappen blijven de kop en beide aantallen zichtbaar. Bij zoeken of een deadlinefilter SHALL de app rubrieken met treffers tijdelijk openen en na afloop hun oorspronkelijke stand herstellen.

#### Scenario: Inklaptoestand blijft per rubriek bewaard
- **GIVEN** Werk en Thuis zijn uitgeklapt en bevatten taken
- **WHEN** de gebruiker Werk inklapt en de app herlaadt en vervolgens volledig sluit en heropent
- **THEN** blijft Werk ingeklapt met zichtbare kop en aantallen, en blijft Thuis uitgeklapt
- **WHEN** de gebruiker Werk weer uitklapt
- **THEN** zijn de taken van Werk weer zichtbaar en blijft Thuis uitgeklapt

#### Scenario: Meerdere zoektermen na elkaar
- **GIVEN** Werk is ingeklapt met ‘Mailen’ en Thuis uitgeklapt met ‘Lezen’
- **WHEN** de gebruiker achtereenvolgens ‘mail’, ‘lezen’ en ‘xyz’ zoekt
- **THEN** ziet de gebruiker eerst Werk open, daarna alleen Thuis open en ten slotte geen rubriek
- **WHEN** de gebruiker het zoeken beëindigt
- **THEN** is Werk weer ingeklapt en Thuis uitgeklapt

### Requirement: Kleuraccent en afzonderlijke taakaantallen
Elke rubriekkop SHALL een subtiel verticaal kleuraccent tonen. Achter de naam staan altijd een open aantal met ○ in donkere vette tekst en een voltooid aantal met ✓ in grijze tekst. Beide aantallen blijven zichtbaar in lege en ingeklapte rubrieken en worden direct bijgewerkt bij toevoegen, verwijderen, statuswissels, verplaatsen en terugplaatsen na het verwijderen van een rubriek. Bij zoeken of een deadlinefilter SHALL beide aantallen alleen treffers tellen.

#### Scenario: Aantallen vóór en na taakhandelingen
- **GIVEN** Werk bevat één open en één voltooide taak en Thuis is leeg
- **WHEN** de gebruiker Thuis inklapt, vervolgens een open taak vanuit Werk naar Thuis verplaatst, de resterende taak in Werk terugzet naar open, daar een taak toevoegt en een open taak verwijdert
- **THEN** toont Werk achtereenvolgens ○ 0 / ✓ 1, ○ 1 / ✓ 0, ○ 2 / ✓ 0 en ○ 1 / ✓ 0, en toont Thuis vanaf de verplaatsing ○ 1 / ✓ 0

#### Scenario: Tellingen per status
- **GIVEN** Werk bevat twee open taken en één voltooide taak ‘Mail’
- **WHEN** alleen ‘Mail’ past
- **THEN** toont Werk ○ 0 / ✓ 1 en na wissen ○ 2 / ✓ 1

### Requirement: Beheer buiten het filter houden
Rubrieken beheren SHALL alle rubrieken tonen en bij terugkeer de tijdelijke zoektekst en deadlinekeuze toepassen op de actuele lijst.

#### Scenario: Hernoemen en verwijderen
- **GIVEN** ‘werk’ vindt ‘Bellen’ en ‘Werkplan’ in Werk
- **WHEN** de gebruiker in beheer ook alle verborgen rubrieken ziet, Werk hernoemt naar Kantoor en terugkeert
- **THEN** blijft alleen ‘Werkplan’ zichtbaar voor ‘werk’
- **WHEN** de gebruiker Kantoor via beheer bevestigd verwijdert en terugkeert
- **THEN** verschijnt ‘Werkplan’ in Niet ingedeeld en blijft ‘Bellen’ verborgen

#### Scenario: T28a Alleen treffers tijdelijk openen
- **GIVEN** Werk is ingeklapt met één open en één voltooide taak voor vandaag, Thuis is leeg
- **WHEN** de gebruiker Vandaag kiest
- **THEN** verschijnt alleen Werk tijdelijk open met 1 open en 0 voltooid en is inklappen geblokkeerd
- **WHEN** de gebruiker Werk in beheer hernoemt naar Kantoor en terugkeert
- **THEN** toont Vandaag Kantoor met dezelfde treffer
- **WHEN** de gebruiker Alle taken kiest
- **THEN** is Kantoor ingeklapt met 1 open en 1 voltooid en zijn ook Thuis en Niet ingedeeld zichtbaar
