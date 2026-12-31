## ADDED Requirements

### Requirement: T28b en T28c Volledige back-up scheiden van taakherstel
De app SHALL bij export de volledige actuele opgeslagen lijst volgens de bestaande versie- en omvangregels gebruiken. Sluit tijdelijke selectie, verwijderde taak en herstelgegevens uit. Een geslaagde volledige vervanging wist aanbod, zoektekst en deadlinekeuze. Selectie van een bestand, export, annuleren en gewone importfouten veranderen de selectie en resterende termijn niet, afgezien van tijdverloop. Een vastgesteld bronconflict trekt het aanbod in.

#### Scenario: Laatste deadline
- **GIVEN** alleen A heeft een deadline, B is verborgen door Vandaag
- **WHEN** de gebruiker A verwijdert, exporteert en binnen de termijn terugkeert
- **THEN** bevat het bestand alleen B als taak in versie 1 en blijft Vandaag actief
- **WHEN** de gebruiker A tijdig herstelt en opnieuw exporteert
- **THEN** bevat versie 2 A met deadline en B zonder deadline

#### Scenario: Annuleren en vervangen
- **WHEN** de gebruiker na verwijderen een ongeldige import probeert of de bevestiging annuleert
- **THEN** blijft herstel na sluiten van het dialoogvenster binnen de termijn mogelijk
- **WHEN** in plaats daarvan bevestigde vervanging slaagt, ook met hergebruikte ID’s of een lege lijst
- **THEN** verschijnt de ongefilterde geïmporteerde lijst en kan geen oude herstelactie daarin schrijven
