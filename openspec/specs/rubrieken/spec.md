# rubrieken Specification

## Purpose

Laat de gebruiker taken organiseren in herkenbare, inklapbare rubrieken en de rubrieken beheren in een afzonderlijke beheerstand.

## Requirements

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

### Requirement: Rubrieken aanmaken en hernoemen
De webapp SHALL in Rubrieken beheren rubrieken laten aanmaken en zelfgemaakte rubrieken laten hernoemen. Vanuit de dagelijkse weergave SHALL aanmaken ook beschikbaar zijn. Een nieuwe rubriek verschijnt onderaan en begint uitgeklapt. Hernoemen behoudt taakindeling en positie.

#### Scenario: Aanmaken vanuit beide weergaven
- **GIVEN** Niet ingedeeld is de enige rubriek
- **WHEN** de gebruiker dagelijks Werk aanmaakt, daarna in Rubrieken beheren Thuis aanmaakt en Werk hernoemt naar Kantoor
- **THEN** is de volgorde Niet ingedeeld, Kantoor, Thuis, staan Kantoor en Thuis uitgeklapt zolang de gebruiker ze niet inklapt en blijven eventueel aan Kantoor gekoppelde taken in die rubriek

### Requirement: Ongeldige en dubbele rubrieknamen weigeren
De webapp SHALL lege namen, namen met alleen witruimte en namen die na het weglaten van witruimte aan begin en einde en zonder onderscheid naar hoofdletters gelijk zijn aan de naam van een andere rubriek weigeren. De app toont begrijpelijke invoerfeedback en behoudt de bestaande rubrieken.

#### Scenario: Naamvalidatie bij aanmaken en hernoemen
- **GIVEN** Werk, Thuis en Niet ingedeeld bestaan
- **WHEN** de gebruiker leeg, alleen witruimte, ‘ werk ’ of ‘ NIET INGEDEELD ’ opgeeft bij aanmaken of bij hernoemen van Thuis, elk afzonderlijk getest
- **THEN** verschijnt een melding die aangeeft dat een naam nodig is of al bestaat, en blijven namen, posities en taakindeling ongewijzigd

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

### Requirement: Rubriekkleur en volgorde beheren
De webapp SHALL in Rubrieken beheren kleurkeuze uit een palet van acht kleuren en verslepen aanbieden. Een toegankelijk, met toetsenbord bedienbaar alternatief SHALL dezelfde volgordewijziging mogelijk maken, inclusief het verplaatsen van Niet ingedeeld. De gekozen kleur en volgorde worden lokaal bewaard.

#### Scenario: Kleur en volgorde wijzigen
- **GIVEN** Niet ingedeeld, Werk en Thuis staan in die volgorde
- **WHEN** de gebruiker in beheer Werk en Niet ingedeeld elk een andere kleur geeft, Thuis naar boven versleept en Niet ingedeeld met het toetsenbordalternatief onder Werk verplaatst
- **THEN** toont de dagelijkse weergave Thuis, Werk, Niet ingedeeld, met de gekozen accenten bij Werk en Niet ingedeeld
- **WHEN** de gebruiker herlaadt en daarna dezelfde app volledig heropent
- **THEN** blijven volgorde en kleur behouden

### Requirement: Rubriek verwijderen na bevestiging
De webapp SHALL voor het verwijderen van een zelfgemaakte rubriek bevestiging vragen. Bij bevestiging verdwijnt de rubriek en komen haar taken in hun actuele eigen volgorde achter de bestaande taken van Niet ingedeeld. Elke taak behoudt haar identiteit, omschrijving en status. Bij annuleren blijven rubrieken, taken en instellingen ongewijzigd.

#### Scenario: Eerst annuleren en daarna verwijderen
- **GIVEN** Werk heeft na handmatig ordenen B (voltooid) en C (open) in die eigen volgorde en Niet ingedeeld bevat A (open)
- **WHEN** de gebruiker het verwijderen van Werk aanvraagt en annuleert
- **THEN** blijft Werk met beide taken ongewijzigd aanwezig
- **WHEN** de gebruiker het verwijderen opnieuw aanvraagt en bevestigt
- **THEN** verdwijnt Werk, toont Niet ingedeeld in Eigen volgorde A, B, C met alleen B voltooid, en toont de kop daar ○ 2 en ✓ 1
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** toont Niet ingedeeld A, C, B met alleen B voltooid

### Requirement: Eén formulier tegelijk gebruiken
De webapp SHALL maximaal één interactief taak- of rubriekformulier tegelijk openhouden. Zolang een formulier open is, moet de gebruiker het afronden of annuleren voordat een ander formulier of Rubrieken beheren opent. Een poging om de rubriek van een open taakformulier in te klappen laat de rubriek en het formulier open en behoudt de concepttekst.

#### Scenario: Concept behouden tijdens andere acties
- **GIVEN** de gebruiker heeft in Werk een taakformulier geopend en concepttekst ingevoerd
- **WHEN** de gebruiker probeert elders een formulier te openen, Rubrieken beheren te openen of Werk in te klappen, elk afzonderlijk getest
- **THEN** opent geen ander formulier of beheerstand, blijft Werk uitgeklapt en blijft de volledige concepttekst in het open formulier staan
- **WHEN** de gebruiker het formulier afrondt of annuleert
- **THEN** zijn de andere formulieren, Rubrieken beheren en inklappen weer beschikbaar

#### Scenario: Conceptnaam behouden bij een tweede formulier in beheer
- **GIVEN** de gebruiker bewerkt een rubrieknaam in Rubrieken beheren
- **WHEN** de gebruiker probeert een tweede beheerformulier te openen
- **THEN** blijft alleen het eerste formulier open met de ingevoerde naam

### Requirement: Rubriekbediening op smalle schermen
De webapp SHALL de dagelijkse bediening en Rubrieken beheren op een smal scherm zonder horizontaal scrollen bereikbaar maken. Lange namen en omschrijvingen houden bediening en aantallen bereikbaar. Bedieningsfuncties zijn via toetsenbord beschikbaar en de aantallen zijn begrijpelijk zonder kleur of symbool te hoeven onderscheiden.

#### Scenario: Lange tekst met aanraak- en toetsenbordbediening
- **GIVEN** een rubrieknaam en taakomschrijving bevatten beide een lang aaneengesloten woord
- **WHEN** de gebruiker de rubriek bedient op een Samsung Galaxy A52s in Chrome in staande stand en de bediening ook via het toetsenbord doorloopt
- **THEN** blijven beide aantallen, toevoegen, in- en uitklappen en alle beheeracties bereikbaar zonder horizontaal scrollen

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
