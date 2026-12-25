# Proposal

## Why

Een lijst blijft gebonden aan de lokale browseropslag. Een draagbaar bestand maakt herstel na gegevensverlies en handmatige overdracht tussen laptop en telefoon mogelijk.

## What Changes

- Bied via Back-up een volledige, lokale JSON-export en vervangend herstel aan.
- Laat de gebruiker na validatie de aantallen vergelijken, eventueel eerst een kopie maken en bewust bevestigen of annuleren.
- Bewaar na herstel ook de weergavevolgorde in dezelfde transactie als de lijst.

### Buiten scope

Samenvoegen, automatische synchronisatie, accounts, cloudopslag, periodieke back-ups, versleuteling, overige functies en algemene refactoring.

## Capabilities

### New Capabilities

- `backup-en-herstel` omvat bestandsuitwisseling, controle en veilige vervanging.

### Modified Capabilities

Geen wijzigingen aan de bestaande functionele eisen.

## Impact

Na akkoord raakt dit de bediening en lokale opslag in app/, de browsercontroles en de gebruikershandleiding. Geen server, nieuwe afhankelijkheid of netwerkverkeer nodig. Oudere appversies kunnen de voorgestelde herstelde toestand niet lezen.
