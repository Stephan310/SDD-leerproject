# Spec Delta

## ADDED Requirements

### Requirement: Taakomschrijving in dezelfde regel bewerken
De webapp SHALL voor elke open en voltooide taak naast de prullenbak een potloodknop met de toegankelijke naam ‘Taak bewerken’ tonen. Na activeren verschijnt in dezelfde taakregel een invoerveld met de huidige omschrijving en de knoppen Opslaan en Annuleren.

#### Scenario: Een open en een voltooide taak openen voor bewerking
- **GIVEN** de lijst bevat een open en een voltooide taak
- **WHEN** de gebruiker voor elk van beide taken afzonderlijk Taak bewerken activeert
- **THEN** verschijnt in de gekozen regel een ingevuld invoerveld met Opslaan en Annuleren

### Requirement: Eén taak tegelijk bewerken
De webapp SHALL maximaal één taak tegelijk laten bewerken. Tijdens de bewerking blijven de potloodknoppen van andere taken uitgeschakeld en blijft de concepttekst bij de actieve taak. Bij een invoer- of opslagfout blijft de bewerking actief. Na Annuleren of geslaagd Opslaan zijn de andere potloodknoppen weer beschikbaar.

#### Scenario: Taak B blijft geblokkeerd tijdens het bewerken van A
- **GIVEN** de lijst bevat taak A en taak B
- **WHEN** de gebruiker taak A opent voor bewerking en concepttekst invoert
- **THEN** is de potloodknop van B uitgeschakeld en blijft de ingevoerde tekst in het veld van A staan
- **WHEN** de gebruiker in afzonderlijke proeven een invoerfout of opslagfout krijgt bij Opslaan
- **THEN** blijft A met de ingevoerde tekst open voor bewerking en blijft de potloodknop van B uitgeschakeld
- **WHEN** de gebruiker de bewerking van A annuleert of in een afzonderlijke proef geldig en met succes opslaat
- **THEN** kan de gebruiker taak B weer openen voor bewerking

### Requirement: Alleen de gekozen taakomschrijving wijzigen
Bij Opslaan met geldige invoer en geslaagde lokale opslag SHALL de webapp terugkeren naar de gewone weergave en alleen de omschrijving van de gekozen taak wijzigen. De taak behoudt haar status en positie in zowel Invoegvolgorde als Open taken eerst.

#### Scenario: Gelijknamige taken afzonderlijk bewerken
- **GIVEN** de gebruiker heeft achtereenvolgens twee taken ‘Lezen’ en een taak ‘Wandelen’ toegevoegd en de eerste taak ‘Lezen’ voltooid
- **WHEN** de gebruiker in Open taken eerst de voltooide taak ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’ en opslaat
- **THEN** toont de app ‘Lezen’, ‘Wandelen’, ‘Hoofdstuk lezen’ en blijft alleen de laatste taak voltooid
- **WHEN** de gebruiker Invoegvolgorde kiest
- **THEN** toont de app ‘Hoofdstuk lezen’, ‘Lezen’, ‘Wandelen’ en is alleen de eerste taak voltooid

### Requirement: Bewerking annuleren
Bij Annuleren SHALL de webapp de oorspronkelijke omschrijving en gewone taakweergave herstellen zonder de taak te wijzigen of de concepttekst op te slaan.

#### Scenario: Concepttekst verwerpen
- **GIVEN** de gebruiker heeft de omschrijving ‘Lezen’ geopend en ‘Wandelen’ ingevoerd
- **WHEN** de gebruiker Annuleren activeert
- **THEN** sluit het invoerveld en toont de taak weer ‘Lezen’

### Requirement: Ongeldige bewerkinvoer weigeren
Bij Opslaan met lege invoer of uitsluitend witruimte SHALL de webapp het invoerveld open houden, zichtbaar ‘Vul een taakomschrijving in.’ tonen en de oorspronkelijke taak ongewijzigd bewaren.

#### Scenario: Lege of alleen uit witruimte bestaande omschrijving
- **GIVEN** de gebruiker bewerkt ‘Lezen’
- **WHEN** de gebruiker probeert op te slaan met een leeg veld of een veld met alleen witruimte, elk afzonderlijk getest
- **THEN** blijft het invoerveld open, verschijnt ‘Vul een taakomschrijving in.’ en blijft de opgeslagen taak ‘Lezen’ ongewijzigd

### Requirement: Bewerken met toetsenbord en aanraking
De webapp SHALL Taak bewerken, het invoerveld, Opslaan en Annuleren met het toetsenbord bereikbaar maken en op een Samsung in staande stand zonder horizontaal scrollen toegankelijk en met aanraking bedienbaar maken.

#### Scenario: Bewerken zonder muis
- **WHEN** de gebruiker Taak bewerken via het toetsenbord activeert
- **THEN** krijgt het invoerveld focus en kan de gebruiker Opslaan en Annuleren met het toetsenbord bereiken en activeren
- **WHEN** de gebruiker succesvol opslaat of annuleert
- **THEN** gaat de focus terug naar Taak bewerken van dezelfde taak

#### Scenario: Bewerken op een echte Samsung in staande stand
- **GIVEN** de gebruiker opent een taak voor bewerking op een echte Samsung in staande stand
- **WHEN** het schermtoetsenbord verschijnt en de gebruiker de omschrijving wijzigt
- **THEN** blijven het veld en beide gelabelde knoppen bereikbaar zonder horizontaal scrollen
