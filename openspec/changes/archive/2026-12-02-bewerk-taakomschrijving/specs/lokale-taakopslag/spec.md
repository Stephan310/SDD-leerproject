# Spec Delta

## ADDED Requirements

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
