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
De webapp SHALL Invoegvolgorde selecteren zolang geen geldige voorkeur beschikbaar is, een geslaagde weergavekeuze automatisch lokaal bewaren en deze na herladen en opnieuw openen herstellen op hetzelfde apparaat, in dezelfde browser en hetzelfde profiel, op dezelfde origin, in een normale sessie met beschikbare en niet gewiste lokale opslag.

#### Scenario: Weergavekeuze blijft behouden na herladen
- **GIVEN** Invoegvolgorde is geselecteerd en A, B en C zijn in die volgorde opgeslagen met B voltooid
- **WHEN** de gebruiker Open taken eerst kiest en de pagina herlaadt
- **THEN** is Open taken eerst geselecteerd en ziet de gebruiker A, C, B, met B voltooid
- **WHEN** de gebruiker Invoegvolgorde kiest en opnieuw herlaadt
- **THEN** is Invoegvolgorde geselecteerd en ziet de gebruiker A, B, C, met B voltooid

#### Scenario: Onbekende voorkeur met een leesbare takenlijst
- **GIVEN** de opgeslagen volgordevoorkeur is ongeldig en de opgeslagen takenlijst is leesbaar
- **WHEN** de gebruiker de app opent
- **THEN** toont de app de taken in Invoegvolgorde met hun bestaande status en blijven taakhandelingen beschikbaar

#### Scenario: Lezen van de volgordevoorkeur mislukt
- **GIVEN** de opgeslagen takenlijst is leesbaar en bevat A, B en C in die volgorde, met B voltooid
- **WHEN** de gebruiker de app opent en het lezen van de volgordevoorkeur mislukt
- **THEN** is Invoegvolgorde zichtbaar geselecteerd, toont de lijst A, B, C met B voltooid, blijft de taakbediening beschikbaar en verschijnt er voor deze terugval geen aparte foutmelding

### Requirement: Bestaande taken in beide weergaven behouden
De webapp SHALL beide weergaven toepassen op bestaande opgeslagen taken met behoud van hun oorspronkelijke invoegvolgorde, omschrijvingen en statussen.

#### Scenario: Eerder opgeslagen lijst zonder voorkeur
- **GIVEN** een eerdere appversie heeft A, B en C in die volgorde opgeslagen met B voltooid en er is geen opgeslagen volgordevoorkeur
- **WHEN** de gebruiker de nieuwe appversie opent
- **THEN** is Invoegvolgorde geselecteerd en ziet de gebruiker A, B, C met B voltooid
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** ziet de gebruiker A, C, B met B voltooid en blijft de opgeslagen takenlijst ongewijzigd

### Requirement: Schrijffout bij keuze van taakvolgorde melden
Als het bewaren van de volgordevoorkeur mislukt bij een leesbare takenlijst, SHALL de webapp de vorige selectie en zichtbare volgorde behouden en zichtbaar melden dat de voorkeur niet is opgeslagen.

#### Scenario: Bewaren van de voorkeur mislukt
- **GIVEN** de lijst A, B, C met B voltooid wordt getoond in Invoegvolgorde en schrijven naar lokale opslag wordt geweigerd
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** blijft Invoegvolgorde geselecteerd, blijft A, B, C zichtbaar met B voltooid en verschijnt een melding dat de voorkeur niet is opgeslagen

### Requirement: Gewijzigde taakomschrijving lokaal bewaren
Bij Opslaan met geldige invoer SHALL de webapp de nieuwe omschrijving automatisch lokaal bewaren en haar bij herladen en heropenen herstellen onder de bestaande voorwaarden voor lokale taakopslag, met behoud van de status en invoegpositie.

#### Scenario: Gewijzigde omschrijving na herladen en heropenen
- **GIVEN** de opgeslagen taken staan in invoegvolgorde ‘Lezen’, ‘Wandelen’, met ‘Lezen’ voltooid
- **WHEN** de gebruiker ‘Lezen’ wijzigt in ‘Hoofdstuk lezen’, opslaat en de pagina herlaadt
- **THEN** toont Invoegvolgorde ‘Hoofdstuk lezen’, ‘Wandelen’, met alleen de eerste taak voltooid
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app heropent op dezelfde origin, hetzelfde apparaat en in hetzelfde browserprofiel met beschikbare en niet gewiste opslag
- **THEN** zijn de nieuwe omschrijving, beide statussen en de invoegvolgorde nog behouden

### Requirement: Mislukte opslag van bewerkte omschrijving melden
Als lokaal schrijven bij Opslaan mislukt, SHALL de webapp de oorspronkelijke lijsttoestand en opgeslagen taak behouden, zichtbaar melden dat lokaal bewaren is mislukt en het invoerveld met de ingevoerde concepttekst open houden.

#### Scenario: Schrijffout bij bewerken
- **GIVEN** de opgeslagen taak ‘Lezen’ is voltooid en de gebruiker heeft ‘Hoofdstuk lezen’ in het bewerkveld getypt
- **WHEN** de gebruiker Opslaan activeert en schrijven wordt geweigerd of de opslag is vol, elk afzonderlijk getest
- **THEN** blijft ‘Lezen’ met dezelfde status en positie opgeslagen, blijft het bewerkveld open met ‘Hoofdstuk lezen’ en ziet de gebruiker dat lokaal bewaren is mislukt
- **WHEN** de gebruiker Annuleren activeert
- **THEN** verschijnt de gewone taakregel met ‘Lezen’ nog steeds voltooid
