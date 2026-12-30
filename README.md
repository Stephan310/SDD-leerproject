# Takenlijst

Start vanuit de projectmap met Node.js:

```powershell
node serve.mjs
```

Open http://127.0.0.1:8000/ in je browser. Stop de server met Ctrl+C.

Kies **+** bij de rubriek waarin je een taak wilt toevoegen. Een ingeklapte
rubriek opent voor het formulier. Kies **Toevoegen** om de taak te bewaren
of **Annuleren** om terug te keren naar de vorige inklapstand. Gebruik het
potlood bij een taak om de omschrijving of de rubriek te wijzigen.

Na elke geslaagde taakhandeling bewaart de app de lijst automatisch in de
lokale opslag van je browser. Voor herstel na herladen of opnieuw openen
gebruik je op hetzelfde apparaat dezelfde browser en hetzelfde browserprofiel,
in een normale sessie met beschikbare, niet gewiste opslag. Open steeds
http://127.0.0.1:8000/. Protocol, host en poort moeten gelijk blijven. Zorg
dat de lokale server draait wanneer je de app opent.

## Deadlines

Kies bij toevoegen of via het potlood een datum en eventueel een tijd.
Met **Deadline wissen** verwijder je beide. Kies daarna **Opslaan**.
Zonder tijd geldt de hele lokale dag. Met tijd is de taak verlopen
zodra het gekozen tijdstip voorbij is. Bij reizen blijft 08.05 dus
08.05 op de plaatselijke klok. Een overgeslagen tijd verstrijkt bij
de kloksprong, een dubbele tijd bij de eerste passage.

Onder **Deadlines t/m morgen** staan de aantallen Verlopen, Vandaag en Morgen voor de hele lijst,
ook tijdens zoeken en bij ingeklapte rubrieken. Elke open taak telt hoogstens
één keer. Later en taken zonder deadline tellen niet mee. Bij afvinken
blijft de datum staan en vervalt de waarschuwing. Bij heropenen telt de
taak weer mee. De app verstuurt geen meldingen buiten de lijst.

## Filteren en zoeken

Kies **Verlopen**, **Vandaag** of **Morgen** om alleen de open taken in
die categorie te zien. De gemarkeerde knop en de tekst **Actief** laten
zien welke keuze geldt. Kies dezelfde knop opnieuw om de categorie te
wissen. Ook een knop met nul taken werkt. De aantallen op de knoppen
blijven gelden voor de hele lijst.

Via het vergrootglas zoek je binnen de selectie. Elk woord moet voorkomen
in de omschrijving of de rubrieknaam. Het resultaat en de aantallen per
rubriek tellen alleen treffers. **Wissen** en **Sluiten** behouden de
deadlinekeuze. **Alle taken** beëindigt beide filters, ook bij nul treffers.

Rubrieken met treffers gaan tijdelijk open. Hun opgeslagen stand blijft
bewaard. In **Rubrieken beheren** zie je alle rubrieken. De gekozen
taakvolgorde blijft gelden. Wis de filters om handmatig te ordenen.
Gebruik de plus bij een zichtbare rubriek om daar toe te voegen.

De selectie volgt de lokale klok en verandert direct na opslaan.
Zo verdwijnt een afgevinkte taak uit Vandaag. Rond een open formulier
eerst af of annuleer het om van filter te wisselen. Ook als de deadline
ondertussen verstrijkt, blijft het formulier beschikbaar.

## Verwijderen ongedaan maken

Verwijderen bewaart de wijziging meteen. Kies bij een vergissing
**Ongedaan maken** in de melding. Met het toetsenbord kom je er na
verwijderen met één Tab en herstel je met Enter. Alleen de laatste
geslaagde verwijdering van één taak komt in aanmerking.

- Standaard heb je 10 seconden. Kies vooraf onder de lijst bij
  **Hersteltijd na verwijderen** eventueel 100 seconden.
- De tijd pauzeert met de aanwijzer of toetsenbordfocus op de melding.
  In een verborgen tabblad loopt de tijd door. Tijdens invoer, beheer,
  back-up en opslaan is herstel tijdelijk geblokkeerd en loopt de tijd door.
- De taak keert met dezelfde gegevens terug in de oorspronkelijke
  rubriek. De app gebruikt de vorige en volgende taak als herkenningspunt.
  Zijn beide weg of staan ze omgekeerd, dan komt de taak achteraan.
  Andere wijzigingen blijven behouden. De huidige filters blijven gelden.
- Een andere tab kan de lijst intussen hebben gewijzigd. Bij een conflict
  stopt herstel. Controleer na herladen de bewaarde lijst. Ook bij een
  verdwenen rubriek of bezet taaknummer weigert de app herstel.
  Bij een gewone schrijffout kun je binnen de resterende tijd opnieuw proberen.

Na herladen of opnieuw openen start je zonder filters en herstelknop,
met de standaardtermijn. Er is geen prullenbak. Rubrieken verwijderen
kun je hiermee niet terugdraaien. Een back-up bevat de opgeslagen lijst
zonder herstelgegevens. Een geslaagde volledige vervanging wist ook het
tijdelijke aanbod en beide filters.

## Back-up maken en terugzetten

Kies onder de lijst **Back-up**. Rond een open bewerking eerst af of annuleer
die. Je gegevens blijven in de browser en het door jou gekozen bestand.
Het JSON-bestand is **onversleuteld**. Bewaar het privé, bijvoorbeeld op
een eigen gegevensdrager. Controleer waar je browser downloads opslaat.

1. Kies **Back-up maken**. Zoek in Downloads naar bijvoorbeeld
   `takenlijst-2027-04-03-0805.json` (lokale datum en tijd). Controleer of
   het bestand er echt staat. Bij herhaling binnen dezelfde minuut kan de
   browser een volgnummer toevoegen. Ook verborgen taken, lege rubrieken,
   inklapstanden en de volgorde gaan mee.
2. Kopieer het bestand voor overdracht zelf naar het andere apparaat.
   Open daar de takenlijst. Sluit andere tabbladen met deze app.
3. Kies **Back-up → Back-up terugzetten** en selecteer een vertrouwd
   bestand. Controleer beide aantallen. De standaardrubriek telt mee.
   Kies desgewenst **Eerst huidige lijst downloaden** en controleer die
   kopie. Met **Annuleren** blijft de lijst intact.
4. **Alles vervangen en terugzetten** vervangt ook de volgordevoorkeur.
   Een lege back-up verwijdert alle taken. Controleer na herladen de
   inhoud. Bij vergissing kun je de vorige kopie op dezelfde manier
   terugzetten. Zonder kopie kan de oude inhoud verloren zijn.

Zonder deadlines schrijft de app bestandsversie 1, anders versie 2.
Oudere apps kunnen versie 2 niet lezen. Herstel van een oude kopie vervangt
ook alle deadlines. Beide formaten ondersteunen maximaal 10 MiB (10.485.760 UTF-8-bytes).
Een grotere lijst geeft bij export een waarschuwing en geen deelbestand.
Wis in dat geval geen browsergegevens. Bij ruimtegebrek maak je elders
ruimte vrij. Herlaad bij conflicten en vergelijk opnieuw. Na een
onderbreking controleer je eerst welke volledige lijst is geladen.

## Herstel bij een mislukte software-update

Maak zo mogelijk vóór de overstap een gecontroleerde kopie. Sluit oude
tabbladen. Vanaf de eerste geslaagde wijziging gebruikt de app recordversie 4.
Bij een tijdelijk onleesbare volgordevoorkeur kun je in Eigen volgorde
doorwerken. Heropen de app zodra de voorkeur weer leesbaar is. Tot die
is overgenomen kan een oud tabblad de losse voorkeur nog wijzigen.
Een bewuste nieuwe keuze legt de voorkeur direct vast. Bij een onleesbare
voorkeur zijn back-up en herstel geblokkeerd.

Bij een defect in deadlinefilters of taakherstel is `f38c2b8` de
v4-compatibele herstelbasis. Stop verdere wijzigingen. Controleer in een
apart profiel de inhoud en export vóór en na de versiewissel, inclusief
taaknummers, volgorde, deadlines en voorkeur. Terugkeer naar deze versie
herstelt geen eerder verwijderde gegevens. Vervang een lijst alleen na
vergelijking en expliciet akkoord wegens mogelijk verlies van latere wijzigingen.

Bewaar de geteste v4-versie als herstelbasis. Stop bij een defect de uitrol.
De vorige versie `24c1852` blokkeert bij v4 het laden en schrijven van de lijst.
Test herstel van een kopie eerst in een apart profiel. Laat gebruikers het
profiel en de sitegegevens intact houden. Wis of converteer de database
niet. Corrigeer de fout op de compatibele basis en draai de browsersuite
met volledige Git-historie. De versiewisselproef controleert de blokkade,
de ongewijzigde inhoud en verdere bewerking na herstel. Lever na beoordeling
de compatibele versie op hetzelfde protocol, dezelfde host en poort.
Heropen in hetzelfde profiel, vergelijk de lijst en maak een back-up.

## Controles

Controleer het herstel in Edge met twee testtaken. Vink de eerste af en laat
de tweede onvoltooid. Voeg een derde testtaak toe en verwijder die weer.
Herlaad de pagina en controleer de twee overgebleven taken en hun statussen.
Sluit Edge helemaal en open dezelfde URL opnieuw in hetzelfde profiel.
Controleer opnieuw of de twee taken en hun statussen behouden zijn en of de
verwijderde taak wegblijft.

Gebruik voor ontwikkeling Node.js 24. Draai de browsertests met een draaiende
server en Microsoft Edge (de suite vereist minimaal Node.js 22). Zie
[Uitvoering en controles](AGENTS.md#uitvoering-en-controles) voor Chromium
op Linux en de verplichte Edge-controle in GitHub Actions.

```powershell
node tests/browser.mjs
```

## Licenties van derden

Zie de [licentievermelding voor de meegeleverde OpenSpec-skills](THIRD_PARTY_NOTICES.md).

## Ontwikkelmethode

Dit project volgt AI-ontwikkelmethode v0.10. Zie [AGENTS.md](AGENTS.md)
voor de vastgelegde methodecommit, werkwijze en controles.
