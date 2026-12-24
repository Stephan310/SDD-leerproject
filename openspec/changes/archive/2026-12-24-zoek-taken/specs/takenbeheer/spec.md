# Spec Delta

## MODIFIED Requirements

### Requirement: Verplaatste taak zichtbaar maken en focus herstellen
Na geslaagd verplaatsen zonder actieve zoekopdracht SHALL de webapp een ingeklapte doelrubriek uitklappen, de verplaatste taak tonen en de toetsenbordfocus terugzetten op het potlood van die taak.

Tijdens zoeken SHALL de app alleen een nog passende taak tonen en haar potlood focussen. Valt de taak weg, dan blijft de zoekopdracht bruikbaar. De opgeslagen inklapstand blijft in beide gevallen intact.

#### Scenario: Omschrijving en rubriek samen wijzigen en herstellen
- **GIVEN** er is geen actieve zoekopdracht, Werk bevat de voltooide taak ‘Offerte’ en de ingeklapte rubriek Kantoor bevat in eigen volgorde A (voltooid), B (open) en C (voltooid), met Open taken eerst geselecteerd
- **WHEN** de gebruiker in één bewerking de omschrijving wijzigt in ‘Offerte versturen’, Kantoor kiest en opslaat
- **THEN** klapt Kantoor open en toont die B, A, C, ‘Offerte versturen’. De verplaatste taak verschijnt uitsluitend daar, blijft voltooid, behoudt haar identiteit en haar potlood krijgt toetsenbordfocus
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app in hetzelfde profiel op dezelfde origin heropent met beschikbare en niet gewiste opslag
- **THEN** staat ‘Offerte versturen’ nog steeds voltooid achteraan in haar statusgroep in de uitgeklapte rubriek Kantoor, met zichtbare volgorde B, A, C, ‘Offerte versturen’
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont Kantoor A, B, C, ‘Offerte versturen’, met behoud van alle statussen

#### Scenario: Doelrubriek was verborgen
- **GIVEN** Werk bevat ‘Bel klant’ en Thuis is leeg en ingeklapt
- **WHEN** de gebruiker zoekt op ‘bel’ en via het bewerkformulier Thuis kiest en opslaat
- **THEN** verschijnt de taak met focus op het potlood in tijdelijk geopend Thuis en verdwijnt Werk
- **WHEN** de gebruiker wist
- **THEN** is Thuis ingeklapt met één taak

#### Scenario: Alleen de bronrubriek paste
- **GIVEN** ‘Bel klant’ in Werk is de enige treffer voor ‘werk’
- **WHEN** de gebruiker de taak naar Thuis verplaatst
- **THEN** verschijnen nul resultaten zonder focus op een verborgen taak en is na wissen de taak uitsluitend in Thuis terug te vinden

### Requirement: Ordeningsstand openen en afsluiten
De webapp SHALL in de kop één knop Volgorde wijzigen tonen. Bij openen en herladen zijn de sleepgrepen en stapknoppen verborgen en onbereikbaar met Tab. Tijdens een actieve zoekopdracht SHALL de ordeningsstand gesloten en ontoegankelijk zijn. Zonder actieve zoekopdracht verschijnen na activeren de grepen en stapknoppen bij de taken en heet de knop Klaar. Klaar verbergt de ordeningsbediening opnieuw en laat de focus bij de knop in de kop.

#### Scenario: Ordenen op een smal scherm en daarna afsluiten
- **GIVEN** Werk toont in Eigen volgorde A, B, C bij 320 CSS-pixels en de app toont alleen Volgorde wijzigen als ingang voor ordenen
- **WHEN** de gebruiker Volgorde wijzigen activeert, C boven A sleept en dan B met ↑ boven A zet
- **THEN** toont Werk C, B, A, zijn de ordeningsknoppen bedienbaar zonder horizontaal scrollen en toont de kop Klaar
- **WHEN** de gebruiker Klaar kiest en daarna herlaadt
- **THEN** toont Werk nog steeds C, B, A, zijn de grepen en stapknoppen verborgen en toont de kop Volgorde wijzigen

#### Scenario: Zoeken vanuit de ordeningsstand
- **GIVEN** Volgorde wijzigen is geactiveerd
- **WHEN** een zoekopdracht actief wordt
- **THEN** kunnen sleepgreep, stapknoppen en toetsenbord geen taak herschikken en blijft verplaatsen via bewerken mogelijk
- **WHEN** de gebruiker wist
- **THEN** kan de gebruiker Volgorde wijzigen opnieuw activeren en de volledige rubriek ordenen
