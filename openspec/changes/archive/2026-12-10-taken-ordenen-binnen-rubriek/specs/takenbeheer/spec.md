# Spec Delta

## ADDED Requirements

### Requirement: Ordeningsstand openen en afsluiten
De webapp SHALL in de kop één knop Volgorde wijzigen tonen. Bij openen en herladen zijn de sleepgrepen en stapknoppen verborgen en onbereikbaar met Tab. Na activeren verschijnen ze bij de taken en heet de knop Klaar. Klaar verbergt de ordeningsbediening opnieuw en laat de focus bij de knop in de kop.

#### Scenario: Ordenen op een smal scherm en daarna afsluiten
- **GIVEN** Werk toont in Eigen volgorde A, B, C bij 320 CSS-pixels en de app toont alleen Volgorde wijzigen als ingang voor ordenen
- **WHEN** de gebruiker Volgorde wijzigen activeert, C boven A sleept en dan B met ↑ boven A zet
- **THEN** toont Werk C, B, A, zijn de ordeningsknoppen bedienbaar zonder horizontaal scrollen en toont de kop Klaar
- **WHEN** de gebruiker Klaar kiest en daarna herlaadt
- **THEN** toont Werk nog steeds C, B, A, zijn de grepen en stapknoppen verborgen en toont de kop Volgorde wijzigen

### Requirement: Taken binnen een rubriek ordenen
De webapp SHALL in de ordeningsstand taken binnen hun rubriek laten verslepen op de pc en op de Samsung Galaxy A52s 5G in Chrome. Stapknoppen SHALL dezelfde verplaatsing per stap bieden en met het toetsenbord bedienbaar zijn. In Eigen volgorde telt elke taak mee als mogelijke bestemming. In Open taken eerst zijn alleen posities binnen dezelfde statusgroep geldig.

#### Scenario: Slepen en knoppen geven dezelfde volgorde
- **GIVEN** Werk toont in Eigen volgorde A (open), B (voltooid), C (open) en Thuis toont D, E
- **WHEN** de gebruiker C boven A sleept, en vanuit dezelfde startsituatie in een aparte proef C tweemaal Omhoog brengt
- **THEN** toont Werk in beide proeven C, A, B en blijft Thuis D, E, met dezelfde statussen en rubriekvolgorde
- **WHEN** de gebruiker C daarna met Omlaag één stap verplaatst
- **THEN** toont Werk A, C, B

#### Scenario: Grenzen van rubriek en statusgroep
- **GIVEN** Open taken eerst is actief en Werk toont A en C als open taken en B als enige voltooide taak, naast een andere rubriek Thuis
- **WHEN** de gebruiker B boven A of C naar Thuis probeert te slepen
- **THEN** blijven volgorde, status en rubriek van alle taken gelijk
- **WHEN** de gebruiker de knoppen bij de grenzen van de groep bekijkt
- **THEN** is Omhoog bij A uitgeschakeld, is Omlaag bij C uitgeschakeld en zijn beide knoppen bij B uitgeschakeld

#### Scenario: Eén van twee gelijknamige taken ordenen
- **GIVEN** Werk toont in Eigen volgorde Lezen (taak 11), Wandelen (taak 12) en Lezen (taak 13), alle drie open
- **WHEN** de gebruiker de onderste Lezen boven de eerste Lezen zet
- **THEN** is de volgorde van de taakidentiteiten 13, 11, 12
- **WHEN** de gebruiker de nu eerste Lezen afvinkt en herlaadt
- **THEN** blijft de volgorde 13, 11, 12 en is alleen taak 13 voltooid

### Requirement: Eigen volgorde bij ordenen per statusgroep
De webapp SHALL bij ordenen in Open taken eerst alleen de taken van de gekozen statusgroep herschikken op de plaatsen die die groep al inneemt in Eigen volgorde. Taken van de andere groep houden hun plaatsen. Een statuswissel SHALL de eigen volgorde van geen enkele taak veranderen.

#### Scenario: Open taken herschikken tussen vaste plaatsen
- **GIVEN** Eigen volgorde is Melk, Brood (voltooid), Appels
- **WHEN** de gebruiker Open taken eerst kiest en Appels boven Melk zet
- **THEN** toont Open taken eerst Appels, Melk, Brood en Eigen volgorde toont na terugschakelen Appels, Brood, Melk met alleen Brood voltooid
- **WHEN** de gebruiker de browser volledig sluit en heropent op hetzelfde adres in hetzelfde profiel
- **THEN** toont Eigen volgorde nog steeds Appels, Brood, Melk en toont Open taken eerst na het omschakelen Appels, Melk, Brood

#### Scenario: Voltooide taken herschikken tussen vaste plaatsen
- **GIVEN** Eigen volgorde is Thee (voltooid), Melk (open), Koffie (voltooid), Fruit (open), Brood (voltooid)
- **WHEN** de gebruiker in Open taken eerst Brood boven Thee zet
- **THEN** toont Open taken eerst Melk, Fruit, Brood, Thee, Koffie en toont Eigen volgorde na terugschakelen Brood, Melk, Thee, Fruit, Koffie
- **WHEN** de gebruiker de browser volledig sluit en heropent op hetzelfde adres in hetzelfde profiel
- **THEN** blijft die eigen volgorde behouden en zijn uitsluitend Brood, Thee en Koffie voltooid

#### Scenario: Afvinken en terugzetten behouden de eigen positie
- **GIVEN** Eigen volgorde is Appels, Brood (voltooid), Melk en Open taken eerst is actief
- **WHEN** de gebruiker Appels afvinkt
- **THEN** toont die weergave Melk, Appels, Brood, met Appels en Brood voltooid
- **WHEN** de gebruiker Appels terugzet naar open
- **THEN** toont die weergave Appels, Melk, Brood en toont Eigen volgorde na omschakelen nog steeds Appels, Brood, Melk

### Requirement: Taakordening met aanraking en toetsenbord
De webapp SHALL een taak alleen via haar afzonderlijke sleepgreep laten slepen. Buiten de greep blijft normaal verticaal scrollen beschikbaar. Tijdens slepen blijft een bestemming buiten beeld bereikbaar. Stapknoppen tonen ↑ en ↓ en hebben een toegankelijke naam met taakomschrijving en richting. Elk tikvlak is minstens 44 bij 44 CSS-pixels. Na geslaagd ordenen blijft de toetsenbordfocus bij de verplaatste taak en meldt de app haar nieuwe positie.

#### Scenario: Pijlknoppen gebruiken met toetsenbord en hulptechnologie
- **GIVEN** de ordeningsstand is actief en de taak Melk kan omhoog en omlaag
- **WHEN** de gebruiker de stapknoppen van Melk met Tab bereikt
- **THEN** tonen de knoppen ↑ en ↓ en zijn hun toegankelijke namen ‘Melk omhoog verplaatsen’ en ‘Melk omlaag verplaatsen’
- **WHEN** de gebruiker daarna Klaar activeert en verder tabt
- **THEN** ontvangt geen stapknop of sleepgreep focus

#### Scenario: Op de telefoon scrollen, slepen en afbreken
- **GIVEN** Chrome toont op een Samsung Galaxy A52s 5G in staande stand een lange rubriek met taken buiten beeld
- **WHEN** de gebruiker over taaktekst veegt
- **THEN** scrollt de lijst zonder taakverplaatsing
- **WHEN** de gebruiker de sleepgreep van een taak gebruikt en naar een geldige positie buiten het oorspronkelijke schermbereik sleept
- **THEN** kan de gebruiker die positie bereiken en staat de taak daar na loslaten
- **WHEN** een volgende sleepactie wordt onderbroken of buiten een geldige bestemming eindigt
- **THEN** blijft de laatst bewaarde volgorde gelden

#### Scenario: Toetsenbordfocus bij de verplaatste taak
- **GIVEN** toetsenbordfocus staat op Omhoog bij de tweede taak
- **WHEN** de gebruiker Omhoog activeert
- **THEN** staat de taak bovenaan, blijft focus bij een bruikbaar bedieningselement van die taak en wordt haar nieuwe positie aangekondigd

#### Scenario: Ordenen tijdens een open formulier
- **GIVEN** een taak- of rubriekformulier staat open met concepttekst
- **WHEN** de gebruiker probeert een taak te ordenen
- **THEN** blijft de taakvolgorde gelijk en behoudt het open formulier zijn concepttekst
- **WHEN** de gebruiker het formulier afrondt of annuleert
- **THEN** is ordenen weer beschikbaar

## MODIFIED Requirements

### Requirement: Taak toevoegen vanuit een rubriek
De webapp SHALL het algemene invoerveld vervangen door een toegankelijke plusknop per rubriek. Activeren opent die rubriek zo nodig en toont daar een invoerveld met Toevoegen en Annuleren. Een geslaagde toevoeging plaatst de nieuwe open taak achteraan in de eigen volgorde van die rubriek. Annuleren sluit het formulier, herstelt de inklaptoestand van vóór het openen en laat de taken ongewijzigd.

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

#### Scenario: Toevoegen na handmatig ordenen
- **GIVEN** Werk toont na handmatig ordenen C, A, B in Eigen volgorde
- **WHEN** de gebruiker D toevoegt via de plusknop van Werk
- **THEN** toont Werk C, A, B, D en is D open

### Requirement: Taakvolgorde kiezen
De webapp SHALL de actieve weergave zichtbaar maken en de gebruiker op een Samsung-telefoon met aanraking laten wisselen tussen Eigen volgorde en Open taken eerst. Binnen elke rubriek volgt Eigen volgorde de door de gebruiker bewaarde taakvolgorde. Open taken eerst toont daar onvoltooide vóór voltooide taken en behoudt de eigen volgorde binnen beide groepen. Na een geslaagde statuswijziging past de zichtbare volgorde zich direct aan. Wisselen van weergave verandert geen taakgegevens.

#### Scenario: Taakvolgorde wisselen en herstellen op een echte Samsung
- **GIVEN** de webapp is geopend op een echte Samsung-telefoon met een lege rubriek Niet ingedeeld en zonder opgeslagen volgordevoorkeur
- **WHEN** de gebruiker A, B en C in die volgorde aan Niet ingedeeld toevoegt en B afvinkt
- **THEN** is Eigen volgorde geselecteerd en ziet de gebruiker A, B, C
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** ziet de gebruiker A, C, B
- **WHEN** de gebruiker de browser sluit en de app opnieuw opent op hetzelfde apparaat, in dezelfde browser en hetzelfde profiel, op dezelfde origin en met beschikbare en niet gewiste lokale opslag
- **THEN** is Open taken eerst nog geselecteerd en ziet de gebruiker A, C, B
- **WHEN** de gebruiker B terugzet naar onvoltooid
- **THEN** ziet de gebruiker direct A, B, C
- **WHEN** de gebruiker A afvinkt
- **THEN** ziet de gebruiker direct B, C, A
- **WHEN** de gebruiker weer Eigen volgorde kiest
- **THEN** ziet de gebruiker A, B, C, met A nog steeds afgevinkt

#### Scenario: Oorspronkelijke volgorde binnen beide groepen
- **GIVEN** A, B, C en D zijn in die volgorde toegevoegd en Open taken eerst is geselecteerd
- **WHEN** de gebruiker C afvinkt en daarna A afvinkt
- **THEN** ziet de gebruiker B, D, A, C, met A en C afgevinkt

#### Scenario: Taakvolgorde wordt in iedere rubriek afzonderlijk toegepast
- **GIVEN** Werk bevat A en B in die eigen volgorde met A voltooid, en Thuis bevat C en D met C voltooid
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** toont Werk B, A en Thuis D, C, met behoud van de rubriekvolgorde
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont Werk A, B en Thuis C, D

### Requirement: Alleen de gekozen taakomschrijving wijzigen
Bij Opslaan van alleen een gewijzigde omschrijving met geldige invoer en geslaagde lokale opslag SHALL de webapp terugkeren naar de gewone weergave en alleen de omschrijving van de gekozen taak wijzigen. De taak behoudt haar status en positie in zowel Eigen volgorde als Open taken eerst.

#### Scenario: Gelijknamige taken afzonderlijk bewerken
- **GIVEN** de gebruiker heeft achtereenvolgens twee taken ‘Lezen’ en een taak ‘Wandelen’ toegevoegd en de eerste taak ‘Lezen’ voltooid
- **WHEN** de gebruiker in Open taken eerst de voltooide taak ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’ en opslaat
- **THEN** toont de app ‘Lezen’, ‘Wandelen’, ‘Hoofdstuk lezen’ en blijft alleen de laatste taak voltooid
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont de app ‘Hoofdstuk lezen’, ‘Lezen’, ‘Wandelen’ en is alleen de eerste taak voltooid

### Requirement: Rubriek wijzigen via taakbewerking
De webapp SHALL taken aan maximaal één zelfgemaakte rubriek tegelijk koppelen. Het bestaande bewerkformulier biedt een keuze uit de huidige rubriek, andere rubrieken en Niet ingedeeld. Geslaagd opslaan van een andere keuze verplaatst alleen de gekozen taak, achteraan in de eigen volgorde van de doelrubriek, met behoud van identiteit en voltooidstatus. Bij Open taken eerst staat de taak achteraan in haar statusgroep. Annuleren behoudt indeling en omschrijving.

#### Scenario: Een van twee gelijknamige taken verplaatsen
- **GIVEN** Werk bevat twee taken ‘Lezen’, waarvan één voltooid is
- **WHEN** de gebruiker alleen bij de voltooide taak Thuis kiest en opslaat
- **THEN** blijft de open taak ‘Lezen’ in Werk en staat de voltooide taak ‘Lezen’ met dezelfde identiteit uitsluitend in Thuis
- **WHEN** de gebruiker die taak opnieuw bewerkt, Niet ingedeeld kiest en annuleert
- **THEN** blijft de taak in Thuis
- **WHEN** de gebruiker Niet ingedeeld opnieuw kiest en opslaat
- **THEN** staat de voltooide taak uitsluitend in Niet ingedeeld

#### Scenario: Verplaatsen naar een handmatig geordende rubriek
- **GIVEN** Thuis heeft eigen volgorde C (voltooid), A (open), B (voltooid) en Werk bevat D (voltooid)
- **WHEN** de gebruiker D via het potlood naar Thuis verplaatst
- **THEN** toont Thuis C, A, B, D in Eigen volgorde en A, C, B, D in Open taken eerst. D behoudt identiteit en status

### Requirement: Verplaatste taak zichtbaar maken en focus herstellen
Na geslaagd verplaatsen SHALL de webapp een ingeklapte doelrubriek uitklappen, de verplaatste taak tonen en de toetsenbordfocus terugzetten op het potlood van die taak.

#### Scenario: Omschrijving en rubriek samen wijzigen en herstellen
- **GIVEN** Werk bevat de voltooide taak ‘Offerte’ en de ingeklapte rubriek Kantoor bevat in eigen volgorde A (voltooid), B (open) en C (voltooid), met Open taken eerst geselecteerd
- **WHEN** de gebruiker in één bewerking de omschrijving wijzigt in ‘Offerte versturen’, Kantoor kiest en opslaat
- **THEN** klapt Kantoor open en toont die B, A, C, ‘Offerte versturen’. De verplaatste taak verschijnt uitsluitend daar, blijft voltooid, behoudt haar identiteit en haar potlood krijgt toetsenbordfocus
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app in hetzelfde profiel op dezelfde origin heropent met beschikbare en niet gewiste opslag
- **THEN** staat ‘Offerte versturen’ nog steeds voltooid achteraan in haar statusgroep in de uitgeklapte rubriek Kantoor, met zichtbare volgorde B, A, C, ‘Offerte versturen’
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont Kantoor A, B, C, ‘Offerte versturen’, met behoud van alle statussen
