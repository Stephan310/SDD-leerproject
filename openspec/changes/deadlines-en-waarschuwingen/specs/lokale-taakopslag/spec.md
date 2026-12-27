## ADDED Requirements

### Requirement: Deadlines veilig met de lijst bewaren
De app SHALL geldige oude bronnen zonder schrijven openen en vanaf de eerste geslaagde wijziging de volledige lijst met voorkeur en eventuele deadlines als record 4 in één transactie bewaren. Onleesbare lijstgegevens blokkeren schrijven zonder terugval op oudere lijsten. Lokale deadlines volgen de geldigheidsregels van bestandsversie 2.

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
