# Spec Delta

## ADDED Requirements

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
