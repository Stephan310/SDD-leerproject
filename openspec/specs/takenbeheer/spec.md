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
- **THEN** is `Lezen` buiten een deadlinefilter herkenbaar voltooid en verdwijnt zij bij een actief deadlinefilter uit de resultaten, blijft de omschrijving gelijk en blijft `Wandelen` onvoltooid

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
- **THEN** bevat de lijst geen taken en blijft toevoegen beschikbaar, bij een actieve selectie via ‘Alle taken’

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

### Requirement: Taakomschrijving in dezelfde regel bewerken
De webapp SHALL voor elke open en voltooide taak naast de prullenbak een potloodknop met de toegankelijke naam ‘Taak bewerken’ tonen. Na activeren verschijnt in dezelfde taakregel een invoerveld met de huidige omschrijving, een keuzemenu met de huidige rubriek en de knoppen Opslaan en Annuleren.

#### Scenario: Een open en een voltooide taak openen voor bewerking
- **GIVEN** de lijst bevat een open en een voltooide taak
- **WHEN** de gebruiker voor elk van beide taken afzonderlijk Taak bewerken activeert
- **THEN** verschijnt in de gekozen regel een ingevuld invoerveld met de huidige rubriek geselecteerd en met Opslaan en Annuleren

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
Bij Opslaan van alleen een gewijzigde omschrijving met geldige invoer en geslaagde lokale opslag SHALL de webapp terugkeren naar de gewone weergave en alleen de omschrijving van de gekozen taak wijzigen. De taak behoudt haar status en positie in zowel Eigen volgorde als Open taken eerst.

#### Scenario: Gelijknamige taken afzonderlijk bewerken
- **GIVEN** de gebruiker heeft achtereenvolgens twee taken ‘Lezen’ en een taak ‘Wandelen’ toegevoegd en de eerste taak ‘Lezen’ voltooid
- **WHEN** de gebruiker in Open taken eerst de voltooide taak ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’ en opslaat
- **THEN** toont de app ‘Lezen’, ‘Wandelen’, ‘Hoofdstuk lezen’ en blijft alleen de laatste taak voltooid
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont de app ‘Hoofdstuk lezen’, ‘Lezen’, ‘Wandelen’ en is alleen de eerste taak voltooid

### Requirement: Bewerking annuleren
Bij Annuleren SHALL de webapp de oorspronkelijke omschrijving en gewone taakweergave herstellen zonder de taak te wijzigen of de concepttekst op te slaan.

#### Scenario: Concepttekst verwerpen
- **GIVEN** de gebruiker heeft de omschrijving ‘Lezen’ geopend en ‘Wandelen’ ingevoerd
- **WHEN** de gebruiker Annuleren activeert
- **THEN** sluit het invoerveld en blijft ‘Lezen’ bewaard en zichtbaar voor zover de actuele selectie dit toelaat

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
- **THEN** gaat de focus terug naar Taak bewerken van dezelfde taak als die zichtbaar blijft, anders naar de actieve deadlinecategorie of bij alleen zoeken het zoekveld

#### Scenario: Bewerken op een echte Samsung in staande stand
- **GIVEN** de gebruiker opent een taak voor bewerking op een echte Samsung in staande stand
- **WHEN** het schermtoetsenbord verschijnt en de gebruiker de omschrijving wijzigt
- **THEN** blijven het veld en beide gelabelde knoppen bereikbaar zonder horizontaal scrollen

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
Na geslaagd verplaatsen zonder zoek- of deadlinefilter SHALL de webapp een ingeklapte doelrubriek uitklappen, de verplaatste taak tonen en de toetsenbordfocus terugzetten op het potlood van die taak.

Bij een zoek- of deadlinefilter SHALL de app alleen een nog passende verplaatste taak tonen en haar potlood focussen. Valt de taak weg, dan blijven de filters bruikbaar. De opgeslagen inklapstand blijft in beide gevallen intact.

#### Scenario: Omschrijving en rubriek samen wijzigen en herstellen
- **GIVEN** er is geen zoek- of deadlinefilter, Werk bevat de voltooide taak ‘Offerte’ en de ingeklapte rubriek Kantoor bevat in eigen volgorde A (voltooid), B (open) en C (voltooid), met Open taken eerst geselecteerd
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
De webapp SHALL in de kop één knop Volgorde wijzigen tonen. Bij openen en herladen zijn de sleepgrepen en stapknoppen verborgen en onbereikbaar met Tab. Bij een zoek- of deadlinefilter SHALL de ordeningsstand gesloten en ontoegankelijk zijn. Zonder zoek- of deadlinefilter verschijnen na activeren de grepen en stapknoppen bij de taken en heet de knop Klaar. Klaar verbergt de ordeningsbediening opnieuw en laat de focus bij de knop in de kop.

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

### Requirement: Optionele deadline bedienen
De app SHALL bij toevoegen en bewerken van open én voltooide taken een optionele geldige Gregoriaanse datum (jaar 0001–9999) en alleen daarbij een optionele lokale tijd (00.00–23.59 per minuut) aanbieden. Verleden is toegestaan. De taakregel toont de gekozen datum en eventuele tijd. Annuleren bewaart niets.

#### Scenario: Wijzigen en wissen
- **WHEN** de gebruiker A zonder deadline en B met gisteren om 09.15 toevoegt, B naar morgen wijzigt en alleen de tijd wist
- **THEN** heeft alleen B een deadline, morgen zonder tijd
- **WHEN** de gebruiker B een tijd geeft, opslaat en daarna de deadline wist en annuleert
- **THEN** blijven datum en tijd behouden
- **WHEN** de gebruiker de deadline wist en opslaat
- **THEN** verdwijnen beide waarden zonder wijziging van identiteit, omschrijving, status, rubriek of positie

#### Scenario: Ongeldige invoer
- **WHEN** iemand een losse tijd, onvolledige datum, 29 februari 2027 of 24.00 probeert te bewaren
- **THEN** blijft de lijst intact met een begrijpelijke veldmelding en corrigeerbaar concept

#### Scenario: Toegankelijk op laptop en telefoon
- **WHEN** iemand met toetsenbord of aanraking bij 360 CSS-pixels breed een deadline instelt en verwijdert
- **THEN** zijn alle acties bereikbaar zonder horizontaal scrollen, met zichtbare focus, toegankelijke veldnamen en aan het veld gekoppelde fouten

### Requirement: Actuele waarschuwingen voor de hele lijst
De app SHALL open taken met deadline elk precies eenmaal indelen. Verlopen gaat voor, daarna vandaag, morgen en anders later volgens de lokale kalender. Toon de categorie in tekst en boven de lijst compact de eerste drie aantallen inclusief nullen voor alle open taken. Voltooide taken tonen alleen hun deadline zonder waarschuwing. Herbereken bij wijzigingen, tijdgrenzen en terugkeer zodra de browser uitvoering toestaat.

#### Scenario: Telling na verwijderen
- **WHEN** de enige open taak van vandaag wordt verwijderd
- **THEN** staat vandaag op nul

### Requirement: Leesbare en consistente deadlineweergave
De app SHALL bij ‘Deadlines t/m morgen’ drie labels met aantallen tonen, breed waar mogelijk naast de titel en smal eronder. Gebruik bij open taken dezelfde labels zonder aantal. Schermlezers lezen status en aantal samen. Tekstcontrast is minstens 4,5:1.

| Status | Achtergrond | Tekst |
| --- | --- | --- |
| Verlopen | #FFE2E5 | #800F1A |
| Vandaag | #FFE8CB | #713500 |
| Morgen | #DDECFF | #153767 |

#### Scenario: Taakregels en nulwaarden
- **GIVEN** één open taak per categorie en een voltooide taak met deadline
- **WHEN** de gebruiker de lijst bekijkt
- **THEN** staan datum en eventuele tijd in donkere tekst naast het statuslabel, met regelomloop waar nodig. Later staat er als neutrale tekst zonder gekleurd label. De voltooide taak toont als deadline alleen de neutrale datum en eventuele tijd
- **WHEN** de gebruiker alle open taken afvinkt
- **THEN** blijven alle drie labels met elk nul zichtbaar en zonder kleur begrijpelijk

#### Scenario: Compacte weergave op laptop en telefoon
- **WHEN** de lijst bij standaardtekstgrootte met enkelcijferige aantallen wordt getoond
- **THEN** staan de labels bij 1366 CSS-pixels naast de titel en bij 320 en 360 CSS-pixels eronder
- **AND** is de verticale afstand tussen de laatste omschrijvingsregel en de deadline kleiner dan op cc14e15 bij dezelfde breedte en lettergrootte. De tikvlakken voor afvinken, bewerken en verwijderen blijven minstens 44 × 44 CSS-pixels
- **WHEN** de cijfers drie posities beslaan of de tekst tot 200% wordt vergroot
- **THEN** blijven titel, labels, aantallen, datum, tijd en bediening volledig leesbaar en bereikbaar zonder overlap, afkapping of horizontaal scrollen

### Requirement: Lokale tijdgrens
De app SHALL een datum zonder tijd laten verlopen bij aanvang van de volgende lokale dag. Met tijd geldt strikt na de eerste passage van het gekozen tijdstip, bij een overgeslagen tijd vanaf de kloksprong. Bij een zonewisseling gelden dezelfde kalenderwaarden in de nieuwe lokale zone.

#### Scenario: Exacte grens
- **GIVEN** A vervalt vandaag om 10.00 en B vandaag zonder tijd
- **WHEN** de lokale klok van 09.59.59,999 via 10.00.00,000 naar 10.00.00,001 gaat
- **THEN** zijn eerst beide vandaag, ook op het exacte tijdstip, daarna is alleen A verlopen
- **WHEN** de volgende dag begint
- **THEN** is ook B verlopen

#### Scenario: Zoeken, inklappen en status
- **GIVEN** gisteren A in ingeklapt Werk, vandaag B, morgen C, overmorgen D, E zonder datum en voltooide F van gisteren
- **WHEN** alleen D door zoeken zichtbaar is
- **THEN** staat bij D ‘Later’ en toont de samenvatting 1 verlopen, 1 vandaag en 1 morgen
- **WHEN** de gebruiker het filter wist, Werk opent en A afvinkt
- **THEN** blijft de datum zichtbaar en daalt verlopen naar 0
- **WHEN** A wordt heropend
- **THEN** staat er weer 1 verlopen

#### Scenario: Kalender en hervatten
- **WHEN** de app met een open concept van 31 december 2027 naar 1 januari 2028 gaat, apart actief en na slaapstand
- **THEN** verandert 1 januari van morgen naar vandaag en 2 januari van later naar morgen zonder focusverlies, opslag of ordeningswijziging
- **WHEN** op 28 februari 2028 de dag eindigt
- **THEN** wordt 29 februari vandaag en 1 maart morgen

#### Scenario: Kloksprongen in Europe/Amsterdam
- **WHEN** op 28 maart 2027 de klok van 01.59.59 naar 03.00 springt
- **THEN** gaat 02.30 van vandaag naar verlopen
- **WHEN** op 31 oktober 2027 de eerste 02.30 verstreken is en het opnieuw 02.00 wordt
- **THEN** blijft 02.30 verlopen, ook na herladen

### Requirement: T28a Eén deadlinecategorie kiezen
De app SHALL Verlopen, Vandaag en Morgen inclusief nul als knoppen aanbieden. Kies uitsluitend open taken met het actuele label. Een andere knop vervangt de keuze, dezelfde wist alleen de categorie. ‘Alle taken’ wist ook zoektekst en sluit zoeken. Toon de keuze in tekst en met een markering, meld naam, globaal aantal en ingedrukte toestand aan hulptechnologie. Houd focus zichtbaar en de bediende knop stabiel.

#### Scenario: Lege selectie en terugkeer
- **GIVEN** A is verlopen, B is vandaag, C is later, D heeft geen datum en E van morgen is voltooid
- **WHEN** de gebruiker via Tab en Enter Vandaag kiest en met Spatie Morgen kiest
- **THEN** verschijnt eerst B en daarna ‘Geen taken gevonden’ met actief Morgen, globale aantallen 1, 1, 0 en bereikbare knoppen
- **WHEN** de gebruiker opnieuw Morgen kiest
- **THEN** staan alle vijf taken weer in hun bestaande volgorde zonder actieve categorie

#### Scenario: Geen gedeeltelijke ordening
- **WHEN** de gebruiker tijdens handmatig ordenen Vandaag activeert
- **THEN** sluit ordenen, vervalt een onafgemaakte sleepactie en blijven slepen en stapknoppen onbereikbaar tot na wissen en opnieuw activeren
- **AND** blijft wisselen tussen Eigen volgorde en Open taken eerst mogelijk met behoud van de relatieve volgorde van treffers

### Requirement: T28a Handelen in de actuele selectie
De app SHALL de selectie bij elke geslaagde taakhandeling behouden en direct opnieuw toepassen. Bied toevoegen via zichtbare plussen, bewerken, verplaatsen, afvinken en verwijderen. Meld een opgeslagen toevoeging of bewerking buiten de selectie. Blokkeer verwijderen dat een open concept zou sluiten en blokkeer selectiebediening tijdens taak- en rubriekformulieren en lopende schrijfacties. Laat een mislukte actie de bewaarde taken ongemoeid.

#### Scenario: Toevoegen, wijzigen en afvinken
- **GIVEN** Vandaag toont A in Werk
- **WHEN** de gebruiker B zonder deadline toevoegt en daarna C voor vandaag
- **THEN** volgt bij B een melding buiten de selectie en staan daarna A en C met Vandaag 2
- **WHEN** A naar ingeklapt Thuis verhuist en daarna een deadline morgen krijgt
- **THEN** krijgt eerst het potlood in tijdelijk geopend Thuis focus, daarna verdwijnt A met melding en focus op Vandaag
- **WHEN** C wordt afgevinkt
- **THEN** staan Vandaag en het resultaat op nul en toont ‘Alle taken’ ook de voltooide C op haar eigen positie
- **AND** telt C na heropenen van de taak opnieuw mee voor Vandaag

#### Scenario: Concept bij dagwisseling
- **GIVEN** Vandaag toont alleen A zonder tijd en de gebruiker bewerkt A
- **WHEN** middernacht passeert, opslaan mislukt en de gebruiker Morgen of Alle taken probeert
- **THEN** telt Verlopen 1 en Vandaag 0, blijft het formulier afzonderlijk bereikbaar buiten de treffers met invoer, focus binnen het formulier en fout intact en blijft Vandaag actief
- **WHEN** de gebruiker annuleert
- **THEN** verdwijnt het formulier en blijft de nulmelding staan met de filters weer beschikbaar

### Requirement: T28a Selectie op de lokale klok
De app SHALL label, globale aantallen en treffers volgens dezelfde lokale tijdgrens verversen bij grenspassage, dagwisseling, klok- of zonewijziging en terugkeer zodra uitvoering mogelijk is. Behoud de categorienaam, zoektekst en lopende invoer. Verliest een rij door verversing of een actie focus doordat ze verdwijnt, focus dan de actieve categorie of bij alleen zoeken het zoekveld, tenzij een specifiekere focusregel geldt.

#### Scenario: Van morgen naar vandaag
- **GIVEN** Morgen toont A voor de volgende dag om 10.00
- **WHEN** de pagina na middernacht om 09.00 terugkeert
- **THEN** blijft Morgen actief zonder A en telt Vandaag A
- **WHEN** Vandaag actief is op 10.00.00,000 en de klok één milliseconde verder gaat
- **THEN** verdwijnt A precies bij die stap en telt alleen Verlopen A

### Requirement: T28b Laatste verwijdering bedienen
De app SHALL pas na een geslaagde individuele verwijdering een tijdelijke melding met omschrijving als tekst, rubriek, termijn en ‘Ongedaan maken’ aanbieden. Vervang een eerder aanbod volledig. Kondig de melding rustig aan zonder focus te stelen. Laat vanaf de focus na verwijderen met één Tab herstel bereikbaar zijn. Meld succes, verval en fouten ook aan hulptechnologie zonder elke seconde aan te kondigen.

#### Scenario: Focus na verwijderen
- **WHEN** een taak verdwijnt door verwijderen
- **THEN** krijgt binnen die rubriek de volgende zichtbare verwijderknop focus, anders de vorige, anders de zichtbare plus
- **AND** krijgt bij wegvallen van de rubriek de actieve categorie focus of bij alleen zoeken het zoekveld

#### Scenario: Laatste taak en focus
- **WHEN** de laatste taak zonder filters wordt verwijderd
- **THEN** blijft toevoegen bereikbaar, krijgt de plus van de bronrubriek focus en blijft herstel buiten de lege lijst beschikbaar
- **WHEN** de gebruiker via Tab en Enter herstelt
- **THEN** keert de taak eenmaal terug met focus op haar potlood
- **AND** gaat focus bij verborgen herstel naar de actieve categorie, anders het zoekveld bij zoeken of de ingeklapte rubriekkop zonder selectie

#### Scenario: Meerdere verwijderingen
- **GIVEN** A is verwijderd en de volgende zichtbare rij heeft focus op verwijderen
- **WHEN** verwijderen van B door een gewone schrijffout mislukt
- **THEN** blijft B aanwezig en behoudt A de resterende termijn
- **WHEN** B alsnog succesvol wordt verwijderd
- **THEN** krijgt alleen B een nieuwe volledige termijn en kan een oud signaal voor A geen taak herstellen of het nieuwe aanbod sluiten

### Requirement: T28b Tijd en toegankelijke bediening
De app SHALL vanaf beschikbaarheid standaard 10 seconden bieden en vooraf op de pagina een keuze voor 100 seconden bieden. Pauzeer zolang focus of aanwijzer op de melding staat. Hervat met de resterende tijd bij verlaten. Verborgen paginatijd telt door. Blokkeer herstel tijdens formulieren, beheer, back-updialogen en opslaan zonder extra pauze. Beoordeel tijd bij activering, vergrendel direct en laat een tijdige opdracht afronden.

#### Scenario: Exacte grens en dubbele bediening
- **WHEN** zonder pauze na 9.999 ms tweemaal wordt geactiveerd en opslag pas na 11 seconden slaagt
- **THEN** volgt precies één invoeging en één succesmelding
- **WHEN** in een afzonderlijke proef de eerste bediening op of na 10.000 ms komt, ook na een vertraagde timer
- **THEN** is het aanbod vervallen zonder schrijfactie en blijft de lijst bedienbaar

#### Scenario: Extra leestijd
- **WHEN** met 100 seconden gekozen na 8 seconden de knop 30 seconden focus houdt en daarna focus en aanwijzer buiten de melding zijn
- **THEN** resteren 92 seconden en blijft de knop bereikbaar met toetsenbord en aanraking

#### Scenario: Smal scherm en laptop
- **WHEN** de gebruiker bij 320, 360 en 1366 CSS-pixels en tot 200% tekstgrootte met lange tekst filtert, verwijdert en herstelt
- **THEN** blijven melding en knoppen leesbaar zonder overlap of horizontaal scrollen, met zichtbare focus, tekstcontrast minstens 4,5:1 en tikvlakken van minstens 44 × 44 CSS-pixels

### Requirement: T28c Herstel in de actuele weergave
De app SHALL na geslaagd herstel alleen de actuele selectie, tijd, inklapstanden en weergave gebruiken, alle tellingen bijwerken en verborgen herstel expliciet melden. Bij mislukking mag de app geen herstelde taak meetellen of succes melden.

#### Scenario: Drie taken vandaag
- **GIVEN** drie open taken met deadline vandaag zijn de enige taken en Vandaag is actief
- **WHEN** de gebruiker één taak verwijdert
- **THEN** zijn twee taken zichtbaar en daalt Vandaag naar twee
- **WHEN** de gebruiker binnen de termijn zonder conflict Ongedaan maken kiest
- **THEN** zijn de oorspronkelijke drie taken zichtbaar, staat Vandaag weer op drie en blijft Vandaag actief

#### Scenario: Andere selectie en verstreken tijd
- **GIVEN** alleen ‘Bel’ voor 10.00 is om 09.59.58 verwijderd uit Vandaag
- **WHEN** de gebruiker Morgen kiest, ‘mail’ zoekt en om 10.00.01 herstelt
- **THEN** blijven Morgen en ‘mail’ actief met nul treffers, telt Verlopen 1 en meldt de app verborgen herstel
- **WHEN** de gebruiker Verlopen kiest en de zoektekst wist
- **THEN** verschijnt ‘Bel’ precies eenmaal

#### Scenario: Fout of conflict na verwijderen
- **GIVEN** van drie open taken voor vandaag met ‘bel’ resteren er twee onder Vandaag en ‘bel’
- **WHEN** herstel door opslaggebrek mislukt of een ander tabblad intussen een resterende taak wijzigt
- **THEN** blijft de lokale selectie met twee laatst bevestigde treffers staan, meldt de app respectievelijk de fout of het conflict en wordt niets toegevoegd
- **AND** toont herladen de werkelijk opgeslagen taken inclusief eventuele externe wijziging zonder filters of herstelactie
