# takenbeheer Specification

## Purpose

Laat de gebruiker een eenvoudige takenlijst in de browser beheren, inclusief toevoegen, status wijzigen en verwijderen op een Samsung-telefoon.

## Requirements

### Requirement: Taak toevoegen
De webapp SHALL een taak met de ingevoerde omschrijving en status onvoltooid toevoegen wanneer de invoer niet leeg is en niet uitsluitend uit witruimte bestaat.

#### Scenario: Geldige omschrijving
- **GIVEN** de lijst is leeg
- **WHEN** de gebruiker `Boodschappen doen` invoert en toevoegen activeert
- **THEN** bevat de lijst precies een taak met omschrijving `Boodschappen doen` en status onvoltooid

#### Scenario: Toevoegen aan bestaande lijst
- **GIVEN** een taak `Lezen` bestaat en is voltooid
- **WHEN** de gebruiker `Wandelen` toevoegt
- **THEN** blijft `Lezen` voltooid aanwezig en staat ook `Wandelen` als onvoltooid in de lijst

### Requirement: Gelijke omschrijvingen toestaan
De webapp SHALL taken met dezelfde omschrijving afzonderlijk toevoegen, tonen, voltooien, terugzetten naar onvoltooid en verwijderen.

#### Scenario: Twee taken met dezelfde omschrijving afzonderlijk beheren
- **GIVEN** de lijst is leeg en lokale opslag is beschikbaar
- **WHEN** de gebruiker twee keer `Boodschappen doen` toevoegt en één exemplaar afvinkt
- **THEN** staan beide taken met de omschrijving `Boodschappen doen` in de lijst, één voltooid en één onvoltooid
- **WHEN** de gebruiker het voltooide exemplaar verwijdert en de pagina herlaadt
- **THEN** staat precies één onvoltooide taak met de omschrijving `Boodschappen doen` in de lijst

### Requirement: Ongeldige invoer weigeren
De webapp SHALL lege invoer en invoer die uitsluitend uit witruimte bestaat weigeren zonder de bestaande taken te wijzigen.

#### Scenario: Leeg veld
- **GIVEN** de lijst bevat `Lezen` en het invoerveld is leeg
- **WHEN** de gebruiker toevoegen activeert
- **THEN** wordt geen taak toegevoegd en blijft `Lezen` ongewijzigd

#### Scenario: Alleen spaties
- **GIVEN** het invoerveld bevat drie spaties
- **WHEN** de gebruiker toevoegen activeert
- **THEN** wordt geen taak toegevoegd en blijft de lijst ongewijzigd

### Requirement: Voltooidstatus wisselen
De webapp SHALL de gebruiker elke taak afzonderlijk als voltooid laten markeren en weer naar onvoltooid laten terugzetten, zonder de omschrijving of andere taken te wijzigen.

#### Scenario: Voltooien
- **GIVEN** `Lezen` en `Wandelen` zijn onvoltooid
- **WHEN** de gebruiker `Lezen` als voltooid markeert
- **THEN** is `Lezen` herkenbaar voltooid, blijft de omschrijving gelijk en blijft `Wandelen` onvoltooid

#### Scenario: Terugzetten
- **GIVEN** `Lezen` is voltooid
- **WHEN** de gebruiker `Lezen` terugzet naar onvoltooid
- **THEN** is `Lezen` herkenbaar onvoltooid met dezelfde omschrijving

### Requirement: Taak verwijderen
De webapp SHALL de geselecteerde taak laten verwijderen zonder andere taken te wijzigen.

#### Scenario: Een van meerdere taken verwijderen
- **GIVEN** `Lezen` is voltooid en `Wandelen` is onvoltooid
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** ontbreekt `Lezen` en blijft `Wandelen` onvoltooid aanwezig

#### Scenario: Laatste taak verwijderen
- **GIVEN** de lijst bevat alleen `Lezen`
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** bevat de lijst geen taken en blijft toevoegen beschikbaar

### Requirement: Lege lijst bedienen
De webapp SHALL een lijst zonder taken kunnen tonen met een beschikbare mogelijkheid om de eerste taak toe te voegen.

#### Scenario: Eerste bezoek
- **GIVEN** er zijn geen eerder bewaarde taken
- **WHEN** de gebruiker de webapp opent
- **THEN** bevat de lijst nul taken en kan de gebruiker een taak toevoegen

### Requirement: Bediening op Samsung-telefoon
De webapp SHALL op een Samsung-telefoon in de browser leesbaar en met aanraking bedienbaar zijn voor toevoegen, statuswissels en verwijderen.

#### Scenario: Volledige bediening op echte telefoon
- **GIVEN** de webapp is geopend op een echte Samsung-telefoon in staande stand
- **WHEN** de gebruiker met het schermtoetsenbord `Boodschappen doen` toevoegt, voltooit, terugzet en verwijdert
- **THEN** zijn alle bedieningselementen bereikbaar zonder horizontaal scrollen en levert elke handeling de hierboven beschreven uitkomst op

### Requirement: Taakvolgorde kiezen
De webapp SHALL de actieve weergave zichtbaar maken en de gebruiker op een Samsung-telefoon met aanraking laten wisselen tussen Invoegvolgorde en Open taken eerst. Invoegvolgorde toont alle taken in oorspronkelijke invoegvolgorde. Open taken eerst toont onvoltooide taken boven voltooide taken en behoudt binnen beide groepen de oorspronkelijke invoegvolgorde. Na een geslaagde statuswijziging past de zichtbare volgorde zich direct aan. Wisselen van weergave verandert geen taakgegevens.

#### Scenario: Taakvolgorde wisselen en herstellen op een echte Samsung
- **GIVEN** de webapp is geopend op een echte Samsung-telefoon met een lege takenlijst en zonder opgeslagen volgordevoorkeur
- **WHEN** de gebruiker A, B en C in die volgorde toevoegt en B afvinkt
- **THEN** is Invoegvolgorde geselecteerd en ziet de gebruiker A, B, C
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** ziet de gebruiker A, C, B
- **WHEN** de gebruiker de browser sluit en de app opnieuw opent op hetzelfde apparaat, in dezelfde browser en hetzelfde profiel, op dezelfde origin en met beschikbare en niet gewiste lokale opslag
- **THEN** is Open taken eerst nog geselecteerd en ziet de gebruiker A, C, B
- **WHEN** de gebruiker B terugzet naar onvoltooid
- **THEN** ziet de gebruiker direct A, B, C
- **WHEN** de gebruiker A afvinkt
- **THEN** ziet de gebruiker direct B, C, A
- **WHEN** de gebruiker weer Invoegvolgorde kiest
- **THEN** ziet de gebruiker A, B, C, met A nog steeds afgevinkt

#### Scenario: Oorspronkelijke volgorde binnen beide groepen
- **GIVEN** A, B, C en D zijn in die volgorde toegevoegd en Open taken eerst is geselecteerd
- **WHEN** de gebruiker C afvinkt en daarna A afvinkt
- **THEN** ziet de gebruiker B, D, A, C, met A en C afgevinkt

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
