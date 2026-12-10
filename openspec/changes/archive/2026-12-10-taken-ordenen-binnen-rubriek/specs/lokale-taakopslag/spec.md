# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Bestaande taken behouden bij eerste gebruik van rubrieken
Bij het openen van de nieuwe versie SHALL de webapp geldige taken uit de vorige versie automatisch onder Niet ingedeeld tonen met behoud van identiteit, omschrijving, status en oorspronkelijke invoegvolgorde. De bestaande keuze voor taakvolgorde blijft gelden.

#### Scenario: Lijst uit de vorige versie openen
- **GIVEN** de vorige versie bewaarde A, B en C in die volgorde, met B voltooid, en de voorkeur Open taken eerst
- **WHEN** de gebruiker de nieuwe versie opent
- **THEN** staan A, C, B onder Niet ingedeeld en is alleen B voltooid
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** staan A, B, C met dezelfde taakidentiteiten en statussen onder Niet ingedeeld
