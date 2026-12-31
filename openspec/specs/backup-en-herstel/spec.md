# backup-en-herstel Specification

## Purpose

De gebruiker kan een volledige lokale takenlijst tussen laptop en telefoon overbrengen en veilig terugzetten.

## Requirements

### Requirement: Lokale bediening en volledige export
De app SHALL op laptop en telefoon via Back-up de acties Back-up maken en Back-up terugzetten aanbieden. Alle verwerking SHALL lokaal gebeuren. Voor elke download en vóór herstel SHALL de app duidelijk melden dat het bestand onversleuteld is.

#### Scenario: Zoeken verbergt opgeslagen taken
- **GIVEN** op 3 april 2027 om 08.05 lokale tijd is één van drie taken zichtbaar door zoeken
- **WHEN** de gebruiker Back-up maken kiest
- **THEN** biedt de app takenlijst-2027-04-03-0805.json aan volgens takenlijst-JJJJ-MM-DD-UUMM.json met alle drie taken en alle rubrieken, ook lege en ingeklapte
- **AND** blijven zoekopdracht en opslag intact en verlaat geen inhoud via het netwerk de app

#### Scenario: Export kan niet worden voorbereid
- **WHEN** lezen, valideren of starten van de download aantoonbaar faalt
- **THEN** meldt de app de fout zonder succesclaim of wijziging van de lijst

### Requirement: Controleerbaar bestandsformaat
De app SHALL uitsluitend volledig geldige UTF-8 JSON tot en met 10 MiB uitvoeren en accepteren. Elk object SHALL precies de velden uit het bijbehorende versiescenario bevatten, elk eenmaal. De arrayvolgordes bepalen rubriekvolgorde en eigen taakvolgorde, onafhankelijk van de gekozen weergave.

#### Scenario: Velden van een v1-bestand
- **WHEN** de app een v1-bestand maakt of controleert
- **THEN** gelden voor elk object de volgende voorwaarden

| Object | Velden en voorwaarden |
| --- | --- |
| Hoofdobject | formatVersion (getal 1), order (insertion of open-first als tekst), rubrics en tasks (arrays) |
| Rubriek | id (unieke niet-lege tekst), name (tekst, na trimmen niet leeg en uniek zonder hoofdletteronderscheid), color (gray, blue, green, orange, red, purple, teal of pink als tekst), collapsed (boolean) |
| Taak | id (uniek positief geheel getal tot en met 9007199254740991), description (tekst met minimaal één niet-witruimteteken), completed (boolean), rubricId (exact bestaande rubriek-id) |

Versie en taak-ID gebruiken cijfers zonder decimaalteken of exponent. Precies één rubriek heeft id niet-ingedeeld en naam Niet ingedeeld. Controles SHALL teksten, koppelingen en ID's ongewijzigd laten. Revisies, zoektermen en concepten blijven buiten het bestand.

#### Scenario: Versiekeuze en velden van v2
- **WHEN** de lijst minstens één deadline bevat, ook alleen op een voltooide taak
- **THEN** schrijft de app v2, anders v1
- **WHEN** de app v2 schrijft of leest
- **THEN** geldt dezelfde tabel met formatVersion 2 en uitsluitend bij taken één optioneel extra veld deadline
- **AND** ontbreekt dit veld zonder deadline en bevat het anders exact JJJJ-MM-DD of JJJJ-MM-DDTHH:mm met ASCII-cijfers, letterlijke T, geldige Gregoriaanse datum van 0001 tot 9999 en tijd 00:00 tot 23:59 zonder zone of seconden

#### Scenario: Ongeldige deadline
- **WHEN** één taak een deadline in v1 heeft of in v2 null, een losse tijd, 2027-02-29, 2028-01-01T24:00 of een zone bevat
- **THEN** volgt een fout zonder bevestiging of wijziging van enige taak of voorkeur

#### Scenario: Onbekend formaat
- **WHEN** de versie ontbreekt, tekst is of geen geheel getal 1 of 2 is
- **THEN** meldt de app een ontbrekende of niet-ondersteunde versie en biedt geen bevestiging of gedeeltelijke import aan

#### Scenario: Beschadigd of schadelijk bestand
- **WHEN** de gebruiker afzonderlijk ongeldige JSON, ongeldige UTF-8, te grote invoer, dubbele sleutels of ID's, extra velden zoals __proto__, een ontbrekende standaardrubriek, onbekende verwijzing of andere schending van de tabel kiest
- **THEN** volgt vóór enig schrijven een begrijpelijke fout en blijven huidige gegevens en voorkeur ongewijzigd

#### Scenario: Markup in geldige tekst
- **WHEN** een geldige omschrijving een HTML-tag met gebeurteniscode bevat
- **THEN** verschijnt die letterlijk, ook na herladen, zonder uitvoering of externe aanvraag

### Requirement: Bewuste volledige vervanging
De app SHALL na volledige validatie de aantallen taken en rubrieken inclusief standaardrubriek voor beide lijsten tonen, voor volledig overschrijven waarschuwen en een optionele huidige back-up, annulering en afzonderlijke expliciete bevestiging aanbieden.

#### Scenario: Kopie en annulering
- **GIVEN** huidig zijn er 3 taken en 2 rubrieken en inkomend 1 taak en 4 rubrieken
- **WHEN** de gebruiker Back-up terugzetten kiest en het geldige bestand selecteert
- **THEN** staan alle vier aantallen met hun betekenis in beeld
- **WHEN** de gebruiker de huidige lijst downloadt of die poging mislukt
- **THEN** blijft bevestiging uit en kan de gebruiker annuleren met ongewijzigde opslag, net als bij sluiten van de bestandskiezer

#### Scenario: Geldige lege lijst
- **WHEN** de gebruiker na de waarschuwing voor verlies van alle huidige taken expliciet herstel bevestigt van nul taken met alleen de standaardrubriek
- **THEN** blijven ook na heropenen nul taken en alleen die rubriek over en kan de gebruiker een taak toevoegen

### Requirement: Ondeelbaar herstel en conflicten
De app SHALL de bevestigde inhoud en voorkeur samen vervangen, bij een vastgestelde bronwijziging stoppen en succes pas na voltooide opslag melden.

#### Scenario: Heropenen en verder werken
- **WHEN** de gebruiker een andere lijst bevestigt en de opslag slaagt
- **THEN** bevat de heropende app uitsluitend de inkomende gegevens met dezelfde statussen, namen, kleuren, inklapstanden, koppelingen, eigen volgordes en weergavekeuze
- **AND** blijven latere taak-, rubriek- en voorkeurwijzigingen na herladen behouden

#### Scenario: Tweede tabblad
- **WHEN** tussen overzicht en schrijfcontrole een andere revisie of gewijzigde oude bronwaarde wordt aangetroffen, ook bij gelijke aantallen
- **THEN** stopt herstel met een conflictmelding en vereist de app opnieuw laden, vergelijken en bevestigen
- **AND** kan een verouderde lijstmutatie na herstel de herstelde lijst niet overschrijven

#### Scenario: Opslagweigering of onvoldoende ruimte
- **WHEN** lezen of schrijven wordt geweigerd of de transactie wegens ruimtegebrek afbreekt
- **THEN** meldt de app de fout met een passende vervolgstap en blijven oorspronkelijke lijst en voorkeur behouden

#### Scenario: Onderbreking tijdens herstel
- **WHEN** de browser sluit tijdens het opslaan
- **THEN** verschijnt bij succesvol heropenen de volledige oude of volledige nieuwe toestand, nooit een combinatie

### Requirement: Omvang en continuïteit
De app SHALL bij export de werkelijke UTF-8-omvang bepalen en bij overschrijding duidelijk melden dat de eigen lijst te groot is voor volledige export. Bij ingebruikname SHALL bestaande gegevens en voorkeuren behouden blijven.

#### Scenario: Multibyte tekst op de grens
- **WHEN** de volledige JSON 10485759, 10485760 of 10485761 bytes omvat
- **THEN** slagen de eerste twee exports en volgt bij de derde een waarschuwing zonder download, inkorting of opslagwijziging

#### Scenario: Softwareherstel op dezelfde herkomst
- **WHEN** na v3-opslag tijdelijk 9cf3421 wordt geopend en vervolgens de compatibele herstelversie in hetzelfde profiel
- **THEN** blokkeert de oude versie wijzigingen en leest de herstelversie alle gegevens en voorkeuren ongewijzigd terug

### Requirement: Lokale termijnen volledig overdragen
De app SHALL bij bevestigd herstel de lokale waarden zonder tijdzoneomrekening overnemen en vóór bevestiging waarschuwen als de huidige deadlines door vervanging kunnen verdwijnen. De bestaande validatie, conflictcontrole en ondeelbare vervanging gelden voor beide versies.

#### Scenario: Overdracht en oude kopie
- **WHEN** A met 2028-02-29, B met 2028-02-29T08:05 en C zonder deadline vanuit Amsterdam in New York worden teruggezet
- **THEN** behoudt A alleen de datum, B dezelfde datum met 08.05 lokale tijd en C geen deadline
- **WHEN** een v1-kopie met dezelfde taken na waarschuwing wordt bevestigd
- **THEN** hebben alle drie na heropenen geen deadline meer

#### Scenario: Zelfde aantal maar andere deadline
- **WHEN** een tweede tabblad na de vergelijking en vóór bevestiging alleen B's tijd wijzigt
- **THEN** stopt herstel wegens conflict zonder gedeeltelijke vervanging en moet de gebruiker opnieuw laden, vergelijken en bevestigen

#### Scenario: Voorkeur nog onleesbaar
- **WHEN** de huidige voorkeur bij export of herstel niet betrouwbaar leesbaar is of bij bevestiging niet meer kan worden gecontroleerd
- **THEN** volgt een fout zonder download, vervanging of revisiewijziging
- **WHEN** de gebruiker na leesherstel opnieuw begint
- **THEN** gebruikt de app de herlezen voorkeur voor de huidige kopie en vereist herstel opnieuw vergelijking en bevestiging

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
