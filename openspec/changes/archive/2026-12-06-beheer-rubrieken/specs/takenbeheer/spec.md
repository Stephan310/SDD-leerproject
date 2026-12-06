# Spec Delta

## ADDED Requirements

### Requirement: Taak toevoegen vanuit een rubriek
De webapp SHALL het algemene invoerveld vervangen door een toegankelijke plusknop per rubriek. Activeren opent die rubriek zo nodig en toont daar een invoerveld met Toevoegen en Annuleren. Een geslaagde toevoeging plaatst de nieuwe open taak in die rubriek. Annuleren sluit het formulier, herstelt de inklaptoestand van vóór het openen en laat de taken ongewijzigd.

#### Scenario: Toevoegen in een ingeklapte rubriek
- **GIVEN** Werk is ingeklapt en Thuis is een andere rubriek
- **WHEN** de gebruiker de plus bij Werk activeert
- **THEN** klapt Werk open en toont Werk een invoerveld met Toevoegen en Annuleren
- **WHEN** de gebruiker ‘Bellen’ toevoegt
- **THEN** staat ‘Bellen’ als open taak uitsluitend in Werk

#### Scenario: Toevoegen annuleren herstelt de inklaptoestand
- **GIVEN** de gebruiker heeft via de plusknop in Werk een conceptomschrijving getypt, waarbij Werk vóór activeren in afzonderlijke proeven ingeklapt of uitgeklapt was
- **WHEN** de gebruiker Annuleren activeert
- **THEN** verdwijnt het formulier en wordt Werk weer ingeklapt als de plusknop die had geopend, of blijft Werk uitgeklapt als Werk al open was. Alle taken blijven ongewijzigd

### Requirement: Rubriek wijzigen via taakbewerking
De webapp SHALL taken aan maximaal één zelfgemaakte rubriek tegelijk koppelen. Het bestaande bewerkformulier biedt een keuze uit de huidige rubriek, andere rubrieken en Niet ingedeeld. Geslaagd opslaan van een andere keuze verplaatst alleen de gekozen taak, achteraan in de invoegvolgorde van de doelrubriek, met behoud van identiteit en voltooidstatus. Bij Open taken eerst staat de taak achteraan in haar statusgroep. Annuleren behoudt indeling en omschrijving.

#### Scenario: Een van twee gelijknamige taken verplaatsen
- **GIVEN** Werk bevat twee taken ‘Lezen’, waarvan één voltooid is
- **WHEN** de gebruiker alleen bij de voltooide taak Thuis kiest en opslaat
- **THEN** blijft de open taak ‘Lezen’ in Werk en staat de voltooide taak ‘Lezen’ met dezelfde identiteit uitsluitend in Thuis
- **WHEN** de gebruiker die taak opnieuw bewerkt, Niet ingedeeld kiest en annuleert
- **THEN** blijft de taak in Thuis
- **WHEN** de gebruiker Niet ingedeeld opnieuw kiest en opslaat
- **THEN** staat de voltooide taak uitsluitend in Niet ingedeeld

### Requirement: Verplaatste taak zichtbaar maken en focus herstellen
Na geslaagd verplaatsen SHALL de webapp een ingeklapte doelrubriek uitklappen, de verplaatste taak tonen en de toetsenbordfocus terugzetten op het potlood van die taak.

#### Scenario: Omschrijving en rubriek samen wijzigen en herstellen
- **GIVEN** Werk bevat de voltooide taak ‘Offerte’ en de ingeklapte rubriek Kantoor bevat in invoegvolgorde A (voltooid), B (open) en C (voltooid), met Open taken eerst geselecteerd
- **WHEN** de gebruiker in één bewerking de omschrijving wijzigt in ‘Offerte versturen’, Kantoor kiest en opslaat
- **THEN** klapt Kantoor open en toont die B, A, C, ‘Offerte versturen’. De verplaatste taak verschijnt uitsluitend daar, blijft voltooid, behoudt haar identiteit en haar potlood krijgt toetsenbordfocus
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app in hetzelfde profiel op dezelfde origin heropent met beschikbare en niet gewiste opslag
- **THEN** staat ‘Offerte versturen’ nog steeds voltooid achteraan in haar statusgroep in de uitgeklapte rubriek Kantoor, met zichtbare volgorde B, A, C, ‘Offerte versturen’
- **WHEN** de gebruiker Invoegvolgorde kiest
- **THEN** toont Kantoor A, B, C, ‘Offerte versturen’, met behoud van alle statussen

## MODIFIED Requirements

### Requirement: Taakvolgorde kiezen
De webapp SHALL de actieve weergave zichtbaar maken en de gebruiker op een Samsung-telefoon met aanraking laten wisselen tussen Invoegvolgorde en Open taken eerst. Binnen elke rubriek toont Invoegvolgorde de taken in invoegvolgorde. Open taken eerst toont daar onvoltooide vóór voltooide taken en behoudt de invoegvolgorde binnen beide groepen. Na een geslaagde statuswijziging past de zichtbare volgorde zich direct aan. Wisselen van weergave verandert geen taakgegevens.

#### Scenario: Taakvolgorde wisselen en herstellen op een echte Samsung
- **GIVEN** de webapp is geopend op een echte Samsung-telefoon met een lege rubriek Niet ingedeeld en zonder opgeslagen volgordevoorkeur
- **WHEN** de gebruiker A, B en C in die volgorde aan Niet ingedeeld toevoegt en B afvinkt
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

#### Scenario: Taakvolgorde wordt in iedere rubriek afzonderlijk toegepast
- **GIVEN** Werk bevat A en B in die invoegvolgorde met A voltooid, en Thuis bevat C en D met C voltooid
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** toont Werk B, A en Thuis D, C, met behoud van de rubriekvolgorde
- **WHEN** de gebruiker Invoegvolgorde kiest
- **THEN** toont Werk A, B en Thuis C, D

### Requirement: Taakomschrijving in dezelfde regel bewerken
De webapp SHALL voor elke open en voltooide taak naast de prullenbak een potloodknop met de toegankelijke naam ‘Taak bewerken’ tonen. Na activeren verschijnt in dezelfde taakregel een invoerveld met de huidige omschrijving, een keuzemenu met de huidige rubriek en de knoppen Opslaan en Annuleren.

#### Scenario: Een open en een voltooide taak openen voor bewerking
- **GIVEN** de lijst bevat een open en een voltooide taak
- **WHEN** de gebruiker voor elk van beide taken afzonderlijk Taak bewerken activeert
- **THEN** verschijnt in de gekozen regel een ingevuld invoerveld met de huidige rubriek geselecteerd en met Opslaan en Annuleren

### Requirement: Alleen de gekozen taakomschrijving wijzigen
Bij Opslaan van alleen een gewijzigde omschrijving met geldige invoer en geslaagde lokale opslag SHALL de webapp terugkeren naar de gewone weergave en alleen de omschrijving van de gekozen taak wijzigen. De taak behoudt haar status en positie in zowel Invoegvolgorde als Open taken eerst.

#### Scenario: Gelijknamige taken afzonderlijk bewerken
- **GIVEN** de gebruiker heeft achtereenvolgens twee taken ‘Lezen’ en een taak ‘Wandelen’ toegevoegd en de eerste taak ‘Lezen’ voltooid
- **WHEN** de gebruiker in Open taken eerst de voltooide taak ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’ en opslaat
- **THEN** toont de app ‘Lezen’, ‘Wandelen’, ‘Hoofdstuk lezen’ en blijft alleen de laatste taak voltooid
- **WHEN** de gebruiker Invoegvolgorde kiest
- **THEN** toont de app ‘Hoofdstuk lezen’, ‘Lezen’, ‘Wandelen’ en is alleen de eerste taak voltooid
