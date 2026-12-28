# T26 – besluit en verificatie

Stephan gaf op 27 december 2026 na onafhankelijke beoordeling expliciet akkoord voor implementatie van het [volledige voorstel](https://github.com/Stephan310/SDD-leerproject/commit/9f0ba8d09f6a95060969da7f162d919d6baca5ff), inclusief tijdgrenzen, klokwissels, telling tijdens zoeken, record 4, beide bestandsversies en het restrisico van oude tabbladen. Dit besluit betreft uitsluitend de bouw.

## Referenties vooraf

Gebruik de scenario’s onder specs en de grenswaarden uit tasks.md in geïsoleerde profielen. Vergelijk met vaste uitkomsten, zonder de app als bron voor verwachtingen.

- Amsterdam, 28 maart 2027, 00.59.59 UTC → 01.00 UTC. Voor 02.30 gaat Vandaag naar Verlopen. Op 31 oktober om 00.30 UTC is 02.30 nog vandaag, één milliseconde later en bij de tweede 02.00 verlopen.
- Oude lijst A open en B voltooid op revisie 7. Na deadline op A verwacht revisie 8. Vergelijk ook bij geweigerde voorkeurlezing en na een afgebroken transactie alle velden en losse sleutels.
- Zelfstandige proef met Atlas, datum 2028-02-29 en 08.05. Verwacht in het bestand versie 2, één open taak onder niet-ingedeeld met deadline 2028-02-29T08:05. Verwacht dezelfde waarden na herstel. Een bestand met 2027-02-29 moet de lijst intact laten.

## Uitvoering fase 2

Alle proeven gebruikten synthetische gegevens en aparte browserprofielen.

- Lokaal met Node 24 en Chromium 156 slaagde de volledige browsersuite. Daarna zijn de aangescherpte controles voor toetsenbord, kalender, opslag en back-ups gericht opnieuw uitgevoerd. Edge draait in GitHub Actions. Controleer de checks op de laatste PR-commit.
- In tests/browser.mjs vergelijkt checkDeadlines vaste UTC-momenten, invoer, telling, focus, taakidentiteit, v2/v3, herhaalde conflicten en uitgestelde voorkeuren. checkBackups toetst beide formaten, ook met 10.485.759, 10.485.760 en 10.485.761 bytes. Alleen de laatste omvang werd geweigerd. Ongeldige bestanden, geweigerde opslag en afbreken na schrijven gaven geen gedeeltelijke vervanging.
- checkVersionRollback laadt historische bestanden uit Git. In de proef met 24c1852 bleven na eerder voorbereid herstel, voorkeurwijziging, afvinken en verwijderen vanuit het oude tabblad het hele record en revisie 8 gelijk. Alleen de losse voorkeur veranderde. Na uitgestelde overname en expliciete keuze bleef revisie 9 met Open taken eerst intact.
- De onafhankelijke browserroute buiten tests/browser.mjs gebruikte Playwright met Chromium op 360 CSS-pixels. Atlas is in 24c1852 toegevoegd, in T26 met aanraking bewerkt en na een geweigerde oude verwijdering en tijdelijk terugzetten van de software na volledige herstart teruggelezen. Het echte downloadbestand bevatte de verwachte taak (ID 1). In een tweede profiel in New York bleef na annuleren de lijst leeg. Na bevestiging bleef 08.05 lokaal behouden. De gesimuleerde klok ging van 08.04.30 voorbij 08.05. Vandaag veranderde automatisch in Verlopen. De ongeldige schrikkeldag bood geen bevestiging en na herladen bleef Atlas intact.
- De waarschuwingsteksten hebben op de pagina-achtergrond ten minste 6,7:1 contrast volgens de relatieve luminanties. De suite controleert aanraakbediening op 320 CSS-pixels en toetsenbordbediening op 1366 CSS-pixels.
- De controle van de sleepmarkering faalde incidenteel ook lokaal. De test wacht nu op ontvangst van de laatste pointerbeweging met een tijdslimiet en controleert daarna nog steeds de markering en opgeslagen positie. De precieze oorzaak van de eerdere incidentele fouten is niet bewezen.

## Praktijkresultaat en vervolg

Op 28 december 2026 bevestigde Stephan dat de functionaliteit van [cc14e15](https://github.com/Stephan310/SDD-leerproject/commit/cc14e15afdd8fb0f503ba1e55994ff209fe86b2f) op de Samsung en de laptop goed werkt. Deze functionele acceptatie blijft geldig.

Op 28 december 2026 keurde Stephan ook de aangepaste presentatie van [b7db8f1](https://github.com/Stephan310/SDD-leerproject/commit/b7db8f146658c39b18783b35d532b8b6207e36f7) op laptop en Samsung goed, inclusief de controle na schermvergrendeling en de begrijpelijkheid zonder kleur (3.2c).

ChatGPT beoordeelde de presentatie, implementatie, gegevensbescherming bij opslag en herstel en het beschikbare testbewijs onafhankelijk. Er waren geen blokkerende bevindingen (3.3). De [drie projectcontroles](https://github.com/Stephan310/SDD-leerproject/actions/runs/52268018207) slaagden op die versie. De archiveringscommit vraagt nog een onafhankelijke eindbeoordeling vóór vrijgave.

De [herstelstappen](../../../../README.md#herstel-bij-een-mislukte-software-update) zijn gecontroleerd. Sluit oude tabbladen, behoud profiel en sitegegevens en gebruik bij herstel een v4-compatibele versie op dezelfde oorsprong. Test een kopie eerst in een apart profiel. Oude software kan record 4 niet openen. Bij uitgestelde overname kan een oud tabblad de losse voorkeur nog wijzigen. Back-ups blijven onversleuteld en boven 10 MiB is volledige export onmogelijk. De beperkingen van de schermlezerproef en de onzekerheid rond de incidentele sleeptest blijven gelden.

## Hercontrole na onafhankelijke beoordeling van 904f997

- [Ongeldige invoer](specs/takenbeheer/spec.md). De nieuwe proef in checkDeadlines faalde op 904f997 bij een losse tijd tijdens bewerken. De knop vergeleek alleen de opslaanbare waarde en de geldigheid van elk veld afzonderlijk. Na de correctie is Opslaan bij werkelijk ongewijzigde invoer uitgeschakeld. Bij een losse tijd verschijnt na de opslagpoging een melding met focus op Datum. Toevoegen, bewerken, de tijd weer wissen en alleen de datum verwijderen zijn in Chromium gecontroleerd met behoud van het opgeslagen record. Een afzonderlijke proef op 360 CSS-pixels bevestigde dat na correctie 29-02-2028 12:34 ook na herladen zichtbaar bleef.
- [Zelfde aantal maar andere deadline](specs/backup-en-herstel/spec.md). In checkBackups wijzigde het tweede tabblad na de vergelijking uitsluitend de tijd van taak 9 van 08.05 naar 09.15. Alleen de deadline en revisie veranderden. Het volledige record bleef na de geweigerde en de herhaalde bevestiging gelijk. Na herladen toonde de nieuwe vergelijking de actuele taken en pas na bevestiging werd de volledige inkomende lijst opgeslagen. De bestaande herstelcontrole volstond.

## Presentatieaanvulling

- De volledige lokale Chromium-suite slaagde. checkDeadlineLayout controleert 18 combinaties van 320, 360 en 1366 CSS-pixels, tekst op 100% en 200% en 0, 1 of 100 taken per status. De driecijferige proef telt per status 99 extra taken in een gesloten rubriek. De bestaande zoek- en inklapproeven controleren ook de nieuwe samenvatting.
- Browserbeelden op alle drie breedtes zijn visueel gecontroleerd. Bij 320 pixels en 200% tekst was de oude pagina 20 pixels te breed en werd de volgordekeuze afgekapt. De keuze krijgt bij weinig ruimte een eigen regel. Alle geteste breedtes bleven binnen het scherm. Bij standaardtekst kromp de gemeten ruimte onder de omschrijving van 19 naar circa 3,4 CSS-pixels. De drie tikvlakken bleven minstens 44 × 44.
- De berekende labelkleuren kwamen overeen met de specificatie. Contrast volgens relatieve luminantie voor Verlopen, Vandaag en Morgen was respectievelijk 8,63:1, 7,98:1 en 9,87:1. De donkere datum en tijd haalden 11,61:1 op de pagina-achtergrond.
- De Chromium-toegankelijkheidsstructuur toonde een beleefde, atomair bijgewerkte statusregio en per label één tekst zoals ‘Vandaag 1’. De toegankelijke naam van het selectievakje bevatte de taak, toepasselijke status en datum met eventuele tijd. Er is geen echte schermlezer of spraakuitvoer getest.
- De sleeptest faalde incidenteel bij de invoegmarkering. De test wacht nu op de laatste pointerbeweging na de lijsthandler in plaats van tijdens de capture-fase. De controle op positie en opgeslagen volgorde bleef behouden. De historische oorzaak is niet definitief bewezen.
