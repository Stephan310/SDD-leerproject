## ADDED Requirements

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
