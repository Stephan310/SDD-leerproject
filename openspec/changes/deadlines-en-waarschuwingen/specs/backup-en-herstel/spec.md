## MODIFIED Requirements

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

## ADDED Requirements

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
