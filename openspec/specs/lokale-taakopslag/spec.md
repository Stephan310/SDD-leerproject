# lokale-taakopslag Specification

## Purpose

Behoud de actuele takenlijst automatisch lokaal, zodat de gebruiker in dezelfde browser op hetzelfde apparaat na opnieuw openen verder kan werken.

## Requirements

### Requirement: Lokale lijst veilig laden
Als lokaal lezen lukt en er geen opgeslagen lijst is, SHALL de webapp een lege, bewerkbare lijst tonen. Bij onleesbare lijstgegevens of geweigerde leestoegang SHALL de webapp zichtbaar melden dat laden is mislukt, alle taakwijzigingen blokkeren en niets schrijven of wissen, ook bij een poging tot toevoegen. Als laden bij heropenen weer lukt, SHALL de webapp de oorspronkelijke taken met hun voltooidstatus tonen en taakwijzigingen weer toestaan.

#### Scenario: Geen opgeslagen lijst na succesvol lezen
- **GIVEN** de lokale opslag is leesbaar en bevat geen opgeslagen lijst
- **WHEN** de gebruiker de app opent en de opslag succesvol wordt gelezen
- **THEN** toont de app een lege lijst en kan de gebruiker de eerste taak toevoegen

#### Scenario: Onleesbare lijst of geweigerde leestoegang
- **GIVEN** er is een opgeslagen lijstwaarde en voor deze test is die waarde onleesbaar of weigert de browser leestoegang, elk afzonderlijk getest
- **WHEN** de gebruiker de app opent en laden mislukt
- **THEN** ziet de gebruiker dat laden is mislukt en zijn toevoegen, afvinken, terugzetten en verwijderen geblokkeerd
- **WHEN** de gebruiker toch probeert `Boodschappen doen` toe te voegen
- **THEN** wordt geen taak toegevoegd en heeft de app tijdens het laden en de toevoegpoging niets geschreven of gewist. De oorspronkelijke opslagwaarde is exact behouden

#### Scenario: Heropenen na tijdelijke leesfout
- **GIVEN** de opslag bevat `Lezen` als voltooid en `Wandelen` als onvoltooid en een eerdere laadpoging mislukte door een tijdelijke leesfout
- **WHEN** de gebruiker de app heropent in dezelfde omgeving en het lezen nu lukt
- **THEN** toont de app `Lezen` als voltooid en `Wandelen` als onvoltooid en kan de gebruiker beide taken weer afvinken of terugzetten waar van toepassing, taken verwijderen en een taak toevoegen

### Requirement: Mutaties automatisch bewaren
De webapp SHALL omschrijvingen, voltooidstatus en verwijderingen automatisch lokaal bewaren na iedere geslaagde taakhandeling, zonder aparte bewaaractie.

#### Scenario: Toegevoegde taak na herladen
- **GIVEN** de lijst is leeg
- **WHEN** de gebruiker `Boodschappen doen` toevoegt en direct daarna de pagina herlaadt
- **THEN** is precies die taak met dezelfde omschrijving als onvoltooid beschikbaar zonder een bewaaractie te hebben uitgevoerd

#### Scenario: Voltooide taak na herladen
- **GIVEN** `Lezen` is onvoltooid
- **WHEN** de gebruiker `Lezen` voltooit en daarna herlaadt
- **THEN** staat `Lezen` met dezelfde omschrijving als voltooid in de lijst

#### Scenario: Teruggezette taak na herladen
- **GIVEN** `Lezen` is voltooid
- **WHEN** de gebruiker `Lezen` terugzet naar onvoltooid en daarna herlaadt
- **THEN** staat `Lezen` met dezelfde omschrijving als onvoltooid in de lijst

#### Scenario: Verwijderde taak blijft verwijderd
- **GIVEN** de lijst bevat `Lezen` en `Wandelen`
- **WHEN** de gebruiker `Lezen` verwijdert en daarna herlaadt
- **THEN** ontbreekt `Lezen` en is `Wandelen` ongewijzigd aanwezig

#### Scenario: Laatste taak blijft verwijderd
- **GIVEN** de lijst bevat alleen `Lezen`
- **WHEN** de gebruiker `Lezen` verwijdert en daarna herlaadt
- **THEN** blijft de lijst leeg en kan de gebruiker een nieuwe taak toevoegen

### Requirement: Mislukte schrijfactie melden
Als lokaal schrijven bij toevoegen, voltooien, terugzetten of verwijderen mislukt, ook bij geweigerde schrijftoegang, SHALL de webapp de lijsttoestand van vóór de handeling behouden en zichtbaar melden dat lokaal bewaren is mislukt. Bij mislukt toevoegen SHALL de ingevoerde omschrijving in het invoerveld blijven staan.

#### Scenario: Toevoegen mislukt bij geweigerde schrijftoegang
- **GIVEN** de lijst bevat alleen de voltooide taak `Lezen`, het invoerveld bevat `Boodschappen doen` en de browser weigert lokaal schrijven
- **WHEN** de gebruiker probeert de taak toe te voegen
- **THEN** bevat de lijst nog uitsluitend `Lezen` als voltooid, blijft `Boodschappen doen` in het invoerveld staan en ziet de gebruiker een melding dat lokaal bewaren is mislukt

#### Scenario: Afvinken mislukt bij een schrijffout
- **GIVEN** de lijst bevat alleen `Lezen` als onvoltooid en de eerstvolgende schrijfactie zal mislukken
- **WHEN** de gebruiker `Lezen` afvinkt
- **THEN** bevat de lijst nog uitsluitend `Lezen` als onvoltooid en ziet de gebruiker een melding dat lokaal bewaren is mislukt

#### Scenario: Terugzetten mislukt bij een schrijffout
- **GIVEN** de lijst bevat alleen `Lezen` als voltooid en de eerstvolgende schrijfactie zal mislukken
- **WHEN** de gebruiker `Lezen` terugzet naar onvoltooid
- **THEN** bevat de lijst nog uitsluitend `Lezen` als voltooid en ziet de gebruiker een melding dat lokaal bewaren is mislukt

#### Scenario: Verwijderen mislukt bij een schrijffout
- **GIVEN** de lijst bevat alleen `Lezen` als voltooid en de eerstvolgende schrijfactie zal mislukken
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** bevat de lijst nog uitsluitend `Lezen` als voltooid en ziet de gebruiker een melding dat lokaal bewaren is mislukt

### Requirement: Herstellen na opnieuw openen
De webapp SHALL de actuele lokaal bewaarde lijst herstellen na sluiten en opnieuw openen op hetzelfde apparaat, in dezelfde browser en hetzelfde browserprofiel, op dezelfde origin, in een normale browsersessie met beschikbare en niet gewiste lokale opslag.

#### Scenario: Browser sluiten en opnieuw openen
- **GIVEN** de gebruiker heeft vanuit een lege lijst `Lezen` toegevoegd en voltooid, `Wandelen` toegevoegd, voltooid en daarna teruggezet naar onvoltooid, en `Boodschappen doen` toegevoegd en verwijderd
- **WHEN** de gebruiker de browser sluit en dezelfde webapp online heropent op hetzelfde apparaat, in dezelfde browser met hetzelfde profiel, op dezelfde origin en in een normale browsersessie met beschikbare en niet gewiste lokale opslag
- **THEN** is `Lezen` voltooid, is `Wandelen` onvoltooid, zijn beide omschrijvingen gelijk gebleven en ontbreekt `Boodschappen doen`

#### Scenario: Lege lijst na opnieuw openen
- **GIVEN** de gebruiker heeft de laatste taak verwijderd
- **WHEN** de gebruiker de browser sluit en dezelfde webapp online heropent op hetzelfde apparaat, in dezelfde browser met hetzelfde profiel, op dezelfde origin en in een normale browsersessie met beschikbare en niet gewiste lokale opslag
- **THEN** is de lijst leeg en blijft toevoegen mogelijk

#### Scenario: Ongeldige invoer verandert bewaarde lijst niet
- **GIVEN** de bewaarde lijst bevat `Lezen` als voltooid
- **WHEN** de gebruiker een leeg veld en daarna drie spaties probeert toe te voegen en de pagina herlaadt
- **THEN** bevat de lijst uitsluitend `Lezen` als voltooid

### Requirement: Volgordevoorkeur lokaal bewaren
De webapp SHALL Eigen volgorde selecteren zolang geen geldige voorkeur beschikbaar is, een geslaagde weergavekeuze automatisch lokaal bewaren en deze na herladen en opnieuw openen herstellen op hetzelfde apparaat, in dezelfde browser en hetzelfde profiel, op dezelfde origin, in een normale sessie met beschikbare en niet gewiste lokale opslag.

#### Scenario: Weergavekeuze blijft behouden na herladen
- **GIVEN** Eigen volgorde is geselecteerd en A, B en C zijn in die volgorde opgeslagen met B voltooid
- **WHEN** de gebruiker Open taken eerst kiest en de pagina herlaadt
- **THEN** is Open taken eerst geselecteerd en ziet de gebruiker A, C, B, met B voltooid
- **WHEN** de gebruiker Eigen volgorde kiest en opnieuw herlaadt
- **THEN** is Eigen volgorde geselecteerd en ziet de gebruiker A, B, C, met B voltooid

#### Scenario: Onbekende voorkeur met een leesbare takenlijst
- **GIVEN** de opgeslagen volgordevoorkeur is ongeldig en de opgeslagen takenlijst is leesbaar
- **WHEN** de gebruiker de app opent
- **THEN** toont de app de taken in Eigen volgorde met hun bestaande status en blijven taakhandelingen beschikbaar

#### Scenario: Lezen van de volgordevoorkeur mislukt
- **GIVEN** de opgeslagen takenlijst is leesbaar en bevat A, B en C in die volgorde, met B voltooid
- **WHEN** de gebruiker de app opent en het lezen van de volgordevoorkeur mislukt
- **THEN** is Eigen volgorde zichtbaar geselecteerd, toont de lijst A, B, C met B voltooid, blijft de taakbediening beschikbaar en verschijnt er voor deze terugval geen aparte foutmelding

### Requirement: Bestaande taken in beide weergaven behouden
De webapp SHALL beide weergaven toepassen op bestaande opgeslagen taken met behoud van hun bestaande eigen volgorde, omschrijvingen en statussen.

#### Scenario: Eerder opgeslagen lijst zonder voorkeur
- **GIVEN** een eerdere appversie heeft A, B en C in die volgorde opgeslagen met B voltooid en er is geen opgeslagen volgordevoorkeur
- **WHEN** de gebruiker de nieuwe appversie opent
- **THEN** is Eigen volgorde geselecteerd en ziet de gebruiker A, B, C met B voltooid
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** ziet de gebruiker A, C, B met B voltooid en blijft de opgeslagen takenlijst ongewijzigd

#### Scenario: Overstap vanuit de huidige rubriekenversie
- **GIVEN** de huidige versie heeft in Werk A, B (voltooid), C en in Thuis D (voltooid), E opgeslagen, met in afzonderlijke proeven Invoegvolgorde en Open taken eerst geselecteerd
- **WHEN** de gebruiker de nieuwe versie opent met dezelfde browseropslag
- **THEN** blijft de gekozen weergave actief, met Eigen volgorde als nieuwe naam van Invoegvolgorde. Per rubriek blijven de bestaande zichtbare volgorde, identiteit, omschrijving en status behouden

### Requirement: Schrijffout bij keuze van taakvolgorde melden
Als het bewaren van de volgordevoorkeur mislukt bij een leesbare takenlijst, SHALL de webapp de vorige selectie en zichtbare volgorde behouden en zichtbaar melden dat de voorkeur niet is opgeslagen.

#### Scenario: Bewaren van de voorkeur mislukt
- **GIVEN** de lijst A, B, C met B voltooid wordt getoond in Eigen volgorde en schrijven naar lokale opslag wordt geweigerd
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** blijft Eigen volgorde geselecteerd, blijft A, B, C zichtbaar met B voltooid en verschijnt een melding dat de voorkeur niet is opgeslagen

### Requirement: Gewijzigde taakomschrijving lokaal bewaren
Bij Opslaan van alleen een gewijzigde omschrijving met geldige invoer SHALL de webapp de nieuwe omschrijving automatisch lokaal bewaren en herstellen bij herladen en heropenen onder de bestaande voorwaarden voor lokale taakopslag. De taak behoudt haar status en haar actuele positie in de eigen volgorde.

#### Scenario: Gewijzigde omschrijving na herladen en heropenen
- **GIVEN** de opgeslagen taken staan in eigen volgorde ‘Lezen’, ‘Wandelen’, met ‘Lezen’ voltooid
- **WHEN** de gebruiker ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’, opslaat en de pagina herlaadt
- **THEN** toont Eigen volgorde ‘Hoofdstuk lezen’, ‘Wandelen’, met alleen de eerste taak voltooid
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app heropent op dezelfde origin, hetzelfde apparaat en in hetzelfde browserprofiel met beschikbare en niet gewiste opslag
- **THEN** zijn de nieuwe omschrijving, beide statussen en de eigen volgorde nog behouden

#### Scenario: Omschrijving wijzigen na handmatig ordenen
- **GIVEN** Werk toont in Eigen volgorde A, B, C, met alleen C voltooid
- **WHEN** de gebruiker C van de derde naar de eerste plek verplaatst en daarna alleen haar omschrijving wijzigt in ‘C bijgewerkt’
- **THEN** toont Werk ‘C bijgewerkt’, A, B en blijft alleen de eerste taak voltooid
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app in hetzelfde profiel op hetzelfde adres heropent
- **THEN** staat dezelfde taak met de gewijzigde omschrijving nog steeds op de eerste plek en is zij nog steeds voltooid

### Requirement: Mislukte opslag van bewerkte omschrijving melden
Als lokaal schrijven bij Opslaan mislukt, SHALL de webapp de oorspronkelijke lijsttoestand en opgeslagen taak behouden, zichtbaar melden dat lokaal bewaren is mislukt en het invoerveld met de ingevoerde concepttekst open houden.

#### Scenario: Schrijffout bij bewerken
- **GIVEN** de opgeslagen taak ‘Lezen’ is voltooid en de gebruiker heeft ‘Hoofdstuk lezen’ in het bewerkveld getypt
- **WHEN** de gebruiker Opslaan activeert en schrijven wordt geweigerd of de opslag is vol, elk afzonderlijk getest
- **THEN** blijft ‘Lezen’ met dezelfde status en positie opgeslagen, blijft het bewerkveld open met ‘Hoofdstuk lezen’ en ziet de gebruiker dat lokaal bewaren is mislukt
- **WHEN** de gebruiker Annuleren activeert
- **THEN** verschijnt de gewone taakregel met ‘Lezen’ nog steeds voltooid

### Requirement: Bestaande taken behouden bij eerste gebruik van rubrieken
Bij het openen van de nieuwe versie SHALL de webapp geldige taken uit de vorige versie automatisch onder Niet ingedeeld tonen met behoud van identiteit, omschrijving, status en oorspronkelijke invoegvolgorde. De bestaande keuze voor taakvolgorde blijft gelden.

#### Scenario: Lijst uit de vorige versie openen
- **GIVEN** de vorige versie bewaarde A, B en C in die volgorde, met B voltooid, en de voorkeur Open taken eerst
- **WHEN** de gebruiker de nieuwe versie opent
- **THEN** staan A, C, B onder Niet ingedeeld en is alleen B voltooid
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** staan A, B, C met dezelfde taakidentiteiten en statussen onder Niet ingedeeld

### Requirement: Rubrieken en taakindeling lokaal herstellen
De webapp SHALL geslaagde wijzigingen aan rubrieken, taakindeling, kleur, rubriekvolgorde en inklapstatus lokaal bewaren en herstellen na herladen en heropenen onder de geldende voorwaarden voor lokale taakopslag.

#### Scenario: Rubriekwijzigingen en taakverplaatsing blijven behouden
- **GIVEN** de gebruiker heeft Werk aangemaakt, hernoemd, van kleur veranderd en verplaatst, heeft er een taak naartoe verplaatst en heeft de rubriek ingeklapt
- **WHEN** de gebruiker herlaadt en vervolgens de browser volledig sluit en dezelfde app in hetzelfde profiel heropent
- **THEN** behoudt de rubriek haar gewijzigde naam, kleur, positie en inklapstatus en staat de taak nog in die rubriek wanneer de gebruiker haar uitklapt

### Requirement: Samengestelde wijzigingen veilig bewaren
De webapp SHALL samenhangende wijzigingen aan taken en rubrieken alleen als geheel zichtbaar en duurzaam maken. Bij een mislukte schrijfhandeling blijft de laatst bewaarde toestand intact, verschijnt een begrijpelijke opslagmelding en blijft de invoer van een open formulier beschikbaar. Gegevens die onleesbaar zijn of niet gelezen kunnen worden SHALL intact blijven en mutaties blijven geblokkeerd.

#### Scenario: Mislukte verwijdering verandert geen rubriek of taak
- **GIVEN** Werk bevat open en voltooide taken en Niet ingedeeld bevat al een taak
- **WHEN** de gebruiker verwijdering van Werk bevestigt en lokaal schrijven wordt geweigerd of de opslag is vol, elk apart getest
- **THEN** verschijnt een opslagmelding en blijven beide rubrieken met hun taken, statussen en aantallen intact
- **WHEN** de gebruiker na de fout herlaadt
- **THEN** is dezelfde volledige toestand nog aanwezig

#### Scenario: Schrijffout bij verplaatsen en tegelijk hernoemen van een taak
- **GIVEN** de gebruiker kiest in het bewerkformulier een ingeklapte doelrubriek en een nieuwe taakomschrijving
- **WHEN** Opslaan mislukt
- **THEN** blijven de oude rubriek, omschrijving, positie en status opgeslagen, blijft de doelrubriek ingeklapt, verschijnt de opslagmelding en blijven invoer en rubriekkeuze in het open formulier beschikbaar

#### Scenario: Onleesbare rubriekgegevens beschermen ook de taken
- **GIVEN** de lokaal bewaarde toestand met rubrieken en taken is onleesbaar of kan niet worden gelezen, elk apart getest
- **WHEN** de gebruiker de app opent en een mutatie probeert
- **THEN** verschijnt een laadmelding, is muteren geblokkeerd en wordt geen opgeslagen waarde geschreven of gewist

#### Scenario: Eerste schrijffout na de overstap
- **GIVEN** de vorige versie heeft leesbare taken en de nieuwe versie toont deze onder Niet ingedeeld
- **WHEN** de eerste poging om een wijziging in de nieuwe versie op te slaan mislukt
- **THEN** verschijnt een opslagmelding en blijven de oorspronkelijke taken behouden, ook na herladen

#### Scenario: Gegevens uit fase 1 eenmaal overnemen
- **GIVEN** de oude takenlijst bestaat en fase 1 heeft al een geldige nieuwere toestand met rubrieken, taakindeling en statussen opgeslagen
- **WHEN** de gebruiker de app opent, een taak wijzigt, een andere taak verwijdert en de app opnieuw opent
- **THEN** blijft de gewijzigde taak met haar nieuwe gegevens en rubriek aanwezig, komt de verwijderde taak niet terug en zijn er geen duplicaten. Beide eerdere opslagwaarden zijn ongewijzigd

#### Scenario: Twee tabbladen voegen een verschillende taak toe
- **GIVEN** twee tabbladen op hetzelfde webadres in hetzelfde browserprofiel tonen dezelfde revisie
- **WHEN** A taak A toevoegt en B vanuit dezelfde revisie taak B probeert toe te voegen
- **THEN** bevestigt de app alleen voltooide opslag. Bij een revisieconflict verschijnt een melding en blijft de invoer in het geweigerde formulier staan. Na herladen tonen beide tabbladen iedere taak waarvan opslag is bevestigd
- **WHEN** in een afzonderlijke proef B eerst herlaadt nadat A taak A heeft opgeslagen en daarna taak B toevoegt
- **THEN** melden beide formulieren succes en tonen beide tabbladen na herladen taak A en taak B

### Requirement: Conflict bij bewerking in twee tabbladen oplossen
De webapp SHALL bij opslaan van een taak die ondertussen in een ander tabblad is gewijzigd een conflictmelding tonen met de actuele opgeslagen tekst en het eigen concept. De opgeslagen tekst blijft intact totdat de gebruiker expliciet kiest het eigen concept op te slaan. De gebruiker kan ook de opgeslagen tekst behouden.

#### Scenario: Twee tabbladen bewerken Melk kopen
- **GIVEN** tabbladen A en B hebben op hetzelfde webadres en in hetzelfde browserprofiel de taak ‘Melk kopen’ open voor bewerking
- **WHEN** A de taak wijzigt in ‘Havermelk kopen’ en opslaat, en B daarna ‘Melk en brood kopen’ probeert op te slaan
- **THEN** toont B een conflictmelding met ‘Havermelk kopen’ als opgeslagen tekst en ‘Melk en brood kopen’ als eigen concept, terwijl ‘Havermelk kopen’ opgeslagen blijft
- **WHEN** de gebruiker in B kiest om de opgeslagen tekst te behouden
- **THEN** blijft ‘Havermelk kopen’ opgeslagen en toont B die tekst
- **WHEN** de gebruiker na het opnieuw doorlopen van dezelfde startsituatie in B expliciet kiest om het eigen concept op te slaan en de getoonde opgeslagen versie nog actueel is
- **THEN** wordt ‘Melk en brood kopen’ opgeslagen voor dezelfde taak

#### Scenario: Opgeslagen tekst verandert opnieuw vóór de keuze
- **GIVEN** B toont een conflict met ‘Havermelk kopen’ als opgeslagen tekst en ‘Melk en brood kopen’ als eigen concept
- **WHEN** A eerst ‘Yoghurt kopen’ opslaat en de gebruiker in B daarna kiest om het eigen concept op te slaan
- **THEN** blijft ‘Yoghurt kopen’ opgeslagen, toont B die tekst naast het behouden concept en is een nieuwe expliciete keuze nodig

### Requirement: Opslag behouden bij tijdelijk terugzetten
De rubriekenversie SHALL bij de overstap de oude takenlijst behouden en haar eigen gegevens afzonderlijk bewaren. Na tijdelijk gebruik van de vorige appversie SHALL de rubriekenversie haar eigen opgeslagen taken en indeling herstellen. Wijzigingen opgeslagen door de vorige versie worden niet automatisch samengevoegd.

#### Scenario: Vorige appversie tijdelijk gebruiken op hetzelfde webadres
- **GIVEN** de vorige versie heeft een takenlijst opgeslagen en beide appversies worden achtereenvolgens op hetzelfde webadres in hetzelfde browserprofiel geopend, zonder de opslag te wissen
- **WHEN** de gebruiker in de rubriekenversie ‘Paspoort controleren’ toevoegt onder ‘Vakantie’ en daarna de vorige appversie opent
- **THEN** toont de vorige versie de lijst van vóór de update zonder ‘Paspoort controleren’
- **WHEN** de gebruiker in de vorige versie ‘Koffer wegen’ toevoegt, de vorige versie sluit en weer de rubriekenversie opent
- **THEN** herstelt de rubriekenversie haar eigen takenlijst en indeling met ‘Paspoort controleren’ onder ‘Vakantie’, zonder ‘Koffer wegen’ automatisch over te nemen

### Requirement: Eigen taakvolgorde veilig bewaren
De webapp SHALL een nieuwe taakvolgorde pas zichtbaar bevestigen nadat de opslag is geslaagd en haar na herladen en volledig heropenen herstellen. Bij een schrijffout blijft de vorige volgorde zichtbaar en behouden en verschijnt de bestaande opslagmelding. Een verouderde revisie SHALL een conflictmelding geven en de nieuwere toestand intact laten.

#### Scenario: Herladen zonder eerst Klaar te kiezen
- **GIVEN** de ordeningsstand is actief en Werk toont A, B, C in Eigen volgorde
- **WHEN** de gebruiker C voor A zet en na bevestiging van die verplaatsing herlaadt zonder Klaar te kiezen
- **THEN** toont Werk C, A, B en opent de app met de knop Volgorde wijzigen en verborgen ordeningsbediening

#### Scenario: Schrijffout bij ordenen
- **GIVEN** Werk toont A, B, C en de gebruiker zet C boven A, in afzonderlijke proeven met geweigerde schrijftoegang, volle opslag en een afgebroken schrijfactie
- **WHEN** de nieuwe volgorde niet kan worden bewaard
- **THEN** verschijnt een opslagmelding en blijft Werk A, B, C tonen, ook na herladen, zonder wijziging in status of rubriek

#### Scenario: Twee tabbladen ordenen dezelfde rubriek
- **GIVEN** twee Edge-tabbladen op hetzelfde adres in hetzelfde profiel tonen Werk als A, B, C op dezelfde revisie
- **WHEN** A slaat C, A, B op en B probeert vanuit de oude revisie B, A, C op te slaan
- **THEN** is de wijziging in A bevestigd, krijgt B een conflictmelding en blijft C, A, B opgeslagen
- **WHEN** B herlaadt, A's volgorde ziet en daarna B boven C zet
- **THEN** zien beide tabbladen na herladen B, C, A

#### Scenario: Een recentere wijziging aan status of rubriek behouden
- **GIVEN** A en B tonen dezelfde revisie en B bereidt een verplaatsing binnen Werk voor
- **WHEN** A eerst de status van de taak wijzigt of de taak naar Thuis verplaatst, in afzonderlijke proeven, en B daarna de herschikking bewaart
- **THEN** meldt B het revisieconflict en blijft de opgeslagen status of rubriek van A behouden

### Requirement: Zoektoestand tot de pagina beperken
De webapp SHALL zoektekst en tijdelijke zichtbaarheid uitsluitend op de geopende pagina gebruiken. Zoeken zelf schrijft niets. Gewone wijzigingen blijven volgens de bestaande opslagregels werken zonder zoekgegevens of tijdelijk geopende standen mee te bewaren. Na herladen en heropenen start de app ongefilterd met verborgen zoekveld.

#### Scenario: Zoeken zonder gegevenswijziging
- **GIVEN** Werk is ingeklapt en Open taken eerst is bewaard
- **WHEN** de gebruiker zoekt, wist, opnieuw zoekt en een tweede tab opent
- **THEN** zijn de opgeslagen gegevens inclusief revisie en voorkeur gelijk gebleven en opent de tweede tab zonder filter met Werk ingeklapt

#### Scenario: Herladen en volledig heropenen na afvinken
- **WHEN** de gebruiker een treffer in tijdelijk geopend Werk afvinkt en na succesvolle opslag herlaadt of de browser sluit en op dezelfde origin in hetzelfde profiel heropent met beschikbare opslag
- **THEN** is het veld verborgen en leeg, Werk ingeklapt, de taak voltooid en de volgordevoorkeur behouden

#### Scenario: Opslaan van een verplaatsing mislukt
- **WHEN** de gebruiker een treffer hernoemt en verplaatst en de opslag weigert de schrijfactie
- **THEN** blijven zoektekst, telling, oorspronkelijke gegevens, concept en doelkeuze behouden en verschijnt de opslagfout
- **WHEN** de gebruiker annuleert
- **THEN** verschijnt de oorspronkelijke treffer weer in de bronrubriek

#### Scenario: Laden mislukt
- **WHEN** de app de lijst niet kan lezen
- **THEN** blijft de laadfout zichtbaar zonder nulresultaatmelding, mutaties of overschrijven van gegevens

### Requirement: Deadlines veilig met de lijst bewaren
De app SHALL geldige oude bronnen zonder schrijven openen en vanaf de eerste geslaagde wijziging de volledige lijst met voorkeur of tijdelijke bronverwijzing en eventuele deadlines als record 4 in één transactie bewaren. Onleesbare lijstgegevens blokkeren schrijven zonder terugval op oudere lijsten. Lokale deadlines volgen de geldigheidsregels van bestandsversie 2.

#### Scenario: Overstap per bron
- **GIVEN** afzonderlijk een oude takenlijst, rubrieken in lokale webopslag of een databaserecord 2 of 3 met A voltooid en B open
- **WHEN** B een deadline 2028-02-29 om 08.05 krijgt en de gebruiker herlaadt en de browser volledig heropent in hetzelfde profiel op hetzelfde adres
- **THEN** blijft alleen B van deze deadline voorzien met behoud van alle ID's, teksten, indeling, kleuren, inklapstanden, volgordes, voorkeur en statussen
- **AND** blijven oudere webopslagwaarden intact en komen verwijderde taken na latere wijzigingen niet terug

#### Scenario: Fout of onderbreking
- **WHEN** de eerste opslag van een verplaatsing met deadline op volle opslag of schrijfweigering stuit
- **THEN** blijven bron en voorkeur intact, verschijnt een fout en blijft het volledige concept open
- **WHEN** de browser tijdens conversie sluit
- **THEN** verschijnt na heropenen uitsluitend de volledige oude of nieuwe lijst
- **WHEN** record 4 een ongeldige deadline bevat of een onbekende recordversie wordt gelezen
- **THEN** verschijnt een laadfout zonder schrijven of wissen

#### Scenario: Terug naar de vorige app
- **WHEN** na opslag van record 4 eerst 24c1852 en daarna een compatibele herstelversie hetzelfde profiel openen
- **THEN** blokkeert de oude app lijstwijzigingen en leest de herstelversie alles inclusief deadlines en voorkeur terug

### Requirement: Deadlineconflict herkennen
De app SHALL ook bij alleen een deadlineverschil de opgeslagen en eigen omschrijving, rubriek en deadline inclusief afwezigheid vergelijken en tonen bij een bewerkingsconflict. Alleen een expliciete keuze voor het concept tegen de nog actuele getoonde revisie mag die taak overschrijven.

#### Scenario: Tweede wijziging tijdens keuze
- **WHEN** A 10.00 opslaat en B vanuit dezelfde beginversie de deadline wist en opslaat
- **THEN** ziet B 10.00 naast ‘geen deadline’ en blijft 10.00 opgeslagen
- **WHEN** A 11.00 opslaat voordat B het eigen concept kiest
- **THEN** vraagt B opnieuw met 11.00 en hetzelfde concept om een keuze
- **WHEN** B zonder verdere wijzigingen de opgeslagen versie of het eigen concept kiest, apart getest
- **THEN** blijft respectievelijk 11.00 of geen deadline staan na herladen

### Requirement: Voorkeur later overnemen
De app SHALL bij een leesfout van alleen de oude voorkeur stil Eigen volgorde tonen en lijstwijzigingen inclusief deadlines blijven bewaren met behoud van de oorspronkelijke voorkeurbron. Bij heropenen en opslaan probeert de app opnieuw te lezen. Alleen een herstelde voorkeur of bewuste nieuwe keuze mag bij geslaagde opslag de bronverwijzing vervangen.

#### Scenario: Doorgaan en opnieuw proberen
- **GIVEN** A, B voltooid en C in eigen volgorde en Open taken eerst achter een leesweigering op de v2-sleutel of afzonderlijk de toepasselijke oudere sleutel
- **WHEN** de gebruiker opent
- **THEN** verschijnen A, B, C in Eigen volgorde zonder waarschuwing of schrijfactie
- **WHEN** de gebruiker B heropent, D toevoegt, A verwijdert en C een deadline geeft terwijl de weigering voortduurt
- **THEN** blijven B, C, D en de deadline na herladen behouden, met de oorspronkelijke bronroute en ongewijzigde sleutels
- **WHEN** B wordt voltooid en de gebruiker na opheffen van de weigering herlaadt
- **THEN** verschijnt Open taken eerst met C, D, B zonder opslagwijziging
- **WHEN** de gebruiker D hernoemt en opslaat
- **THEN** bevat record 4 Open taken eerst zonder bronverwijzing en blijft de eigen volgorde B, C, hernoemde D

#### Scenario: Nieuwe keuze mislukt en lukt alsnog
- **WHEN** bij onleesbare voorkeur de gebruiker Open taken eerst kiest en de transactie afbreekt
- **THEN** blijven Eigen volgorde, lijst, bron en revisie intact en verschijnt de melding dat de voorkeur niet is opgeslagen
- **WHEN** dezelfde keuze bij aanhoudende leesweigering wel wordt opgeslagen
- **THEN** geldt Open taken eerst ook na herladen, zonder bronverwijzing en met precies één revisiestap

#### Scenario: Mislukte overname
- **WHEN** na leesherstel het bewaren van een deadline mislukt
- **THEN** blijven bronverwijzing, taken en revisie intact en blijft het concept open met opslagmelding
- **WHEN** de gebruiker opnieuw opslaat bij ongewijzigde bronnen en revisie
- **THEN** worden de herlezen voorkeur en deadline samen eenmaal vastgelegd

### Requirement: Oude tabbladen na overstap
De app SHALL een vastgelegde v4-voorkeur onafhankelijk van oudere sleutels lezen. Schrijfpogingen vanuit een al geopend tabblad van 24c1852 mogen het v4-record niet wijzigen.

#### Scenario: Oud tabblad blijft open
- **GIVEN** op dezelfde oorsprong in hetzelfde profiel opent eerst 24c1852 en daarna T26 met record 2, revisie 7, A open, B voltooid en Open taken eerst via de v2-sleutel
- **WHEN** T26 bij A 2028-02-29T08:05 opslaat
- **THEN** bevat record 4 revisie 8, beide taken met oorspronkelijke status en volgorde, die deadline en de vastgelegde voorkeur Open taken eerst
- **WHEN** het oude tabblad zonder herladen Eigen volgorde kiest, A afvinkt, B verwijdert of eerder voorbereid herstel bevestigt, elk apart vanaf dezelfde uitgangssituatie
- **THEN** mag alleen de oude voorkeurkeuze de losse sleutel wijzigen en slaagt geen lijstschrijfactie
- **AND** is na elke poging het volledige record gelijk aan de opname van revisie 8 en toont T26 na herladen beide taken, dezelfde deadline en Open taken eerst

#### Scenario: Oude sleutel blijft tijdelijk relevant
- **GIVEN** dezelfde overstap met voor T26 onleesbare v2-voorkeur en dus een bronverwijzing op revisie 8
- **WHEN** het oude tabblad Eigen volgorde schrijft
- **THEN** blijft het gehele record op revisie 8 intact en leest T26 bij leesherstel Eigen volgorde
- **WHEN** T26 expliciet Open taken eerst opslaat en het oude tabblad eerst Open taken eerst en daarna Eigen volgorde kiest
- **THEN** blijft revisie 9 met Open taken eerst en dezelfde taken en deadline behouden

### Requirement: T28a en T28b Tijdelijke toestand per pagina
De app SHALL deadlinekeuze, tijdelijke zichtbaarheid, termijnkeuze en herstelgegevens uitsluitend op de huidige pagina houden. Filteren, tijdverloop en vervallen schrijven niets. Na herladen of opnieuw openen gelden de opgeslagen lijst en voorkeur zonder filters, met standaardtermijn en zonder herstelactie.

#### Scenario: Gescheiden pagina’s
- **WHEN** de gebruiker onder Vandaag verwijdert en na succes een tweede tab opent
- **THEN** ziet die tab de lijst zonder die taak, zonder filter en zonder herstelknop
- **WHEN** de eerste tab herlaadt
- **THEN** geldt daar hetzelfde en zijn opgeslagen inklapstanden intact

### Requirement: T28b Eén taak ondeelbaar terugplaatsen
De app SHALL uitsluitend de verwijderde taak met dezelfde vrije identiteit, exacte omschrijving, voltooidstatus, deadline of afwezigheid daarvan en oorspronkelijke rubriek-ID in de actuele geldige lijst invoegen. Reserveer de taak-ID lokaal tijdens het aanbod. Behoud alle overige gegevens, relatieve volgorde, voorkeur en bestaande broncontroles. Meld succes pas na volledige lokale opslag met één revisiestap.

#### Scenario: Gelijke namen en gewijzigde rubriek
- **GIVEN** Werk bevat open 7 en voltooide 8, beide ‘Bel’, alleen 8 heeft deadline 2027-04-03T08:05
- **WHEN** de gebruiker 8 verwijdert, Werk hernoemt, 7 wijzigt en 8 tijdig herstelt
- **THEN** bevat dezelfde hernoemde rubriek de gewijzigde 7 en eenmaal de oorspronkelijke voltooide 8 met exacte deadline, ook na heropenen
- **AND** telt 8 in geen enkele deadlinecategorie

#### Scenario: Vrijgekomen nummer
- **WHEN** de gebruiker de enige taak 1 zonder deadline verwijdert, een taak toevoegt en 1 herstelt
- **THEN** heeft de nieuwe taak een andere identiteit en is 1 zonder deadline terug

### Requirement: T28b Positie in de eigen volgorde
De app SHALL de oorspronkelijke directe buren binnen de rubriek gebruiken, inclusief verborgen en voltooide taken. Plaats vóór de nog aanwezige opvolger als de voorganger ontbreekt of eerder staat, anders na de enige resterende voorganger. Bij omgekeerde buren of geen resterende buren komt de taak achteraan. Meld die terugval. Gebruik daarna de gekozen weergave.

#### Scenario: Andere volgorde na verwijdering van B uit A B C
- **WHEN** de actuele eigen volgorde na lokale wijzigingen A D C, D C, A D, C A of D is en de gebruiker B herstelt
- **THEN** wordt de eigen volgorde respectievelijk A D B C, D B C, A B D, C A B of D B
- **AND** blijft bij Open taken eerst een voltooide B in de voltooide groep

### Requirement: T28b Onveilig herstel weigeren
De app SHALL bij een bezette identiteit, verdwenen bronrubriek, ongeldige of ontbrekende opslagbron, vastgestelde bronwijziging of afwijkende revisie herstel weigeren en het aanbod intrekken. Meld de reden en bij veroudering de noodzaak te herladen. Geef geen overschrijfoptie. Bij een gewone afgebroken schrijfactie blijft alleen de resterende termijn voor opnieuw proberen.

#### Scenario: Verwijderde rubriek
- **WHEN** de gebruiker na verwijdering van A de bronrubriek verwijdert en een gelijknamige aanmaakt
- **THEN** vervalt herstel van A met uitleg, zonder heraanmaak of verplaatsing van A naar Niet ingedeeld

#### Scenario: Andere tab schrijft
- **GIVEN** verwijdering van B is bevestigd op revisie 8
- **WHEN** een tweede tab vanaf 8 een wijziging vastlegt op 9 en de eerste herstel probeert
- **THEN** blijft 9 volledig intact en meldt de eerste tab een conflict, ook als alleen de voorkeur is gewijzigd
- **WHEN** in een afzonderlijke proef herstel vanaf 8 eerst slaagt
- **THEN** kan de tweede tab met een gewone verouderde schrijfactie vanaf 8 de herstelde taak op 9 niet verdringen

#### Scenario: Identiteit bezet of lezen onmogelijk
- **WHEN** de controles bij herstel een reeds aanwezige taak met dezelfde ID of onleesbare lijst vinden
- **THEN** wordt niets geschreven of gedupliceerd en blijft bij onleesbaarheid elke mutatie geblokkeerd

#### Scenario: Opslag afgebroken
- **WHEN** herstel bij revisie 8 wegens ruimtegebrek afbreekt
- **THEN** blijven taak en succesmelding afwezig en blijft revisie 8 intact met zichtbare opslagfout
- **WHEN** binnen de resterende tijd opnieuw proberen slaagt
- **THEN** bestaat de taak eenmaal op revisie 9 en kan dezelfde actie niet opnieuw worden gebruikt
