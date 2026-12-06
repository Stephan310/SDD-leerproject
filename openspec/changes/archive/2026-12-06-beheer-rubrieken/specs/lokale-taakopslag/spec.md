# Spec Delta

## ADDED Requirements

### Requirement: Bestaande taken behouden bij eerste gebruik van rubrieken
Bij het openen van de nieuwe versie SHALL de webapp geldige taken uit de vorige versie automatisch onder Niet ingedeeld tonen met behoud van identiteit, omschrijving, status en oorspronkelijke invoegvolgorde. De bestaande keuze voor taakvolgorde blijft gelden.

#### Scenario: Lijst uit de vorige versie openen
- **GIVEN** de vorige versie bewaarde A, B en C in die volgorde, met B voltooid, en de voorkeur Open taken eerst
- **WHEN** de gebruiker de nieuwe versie opent
- **THEN** staan A, C, B onder Niet ingedeeld en is alleen B voltooid
- **WHEN** de gebruiker Invoegvolgorde kiest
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
