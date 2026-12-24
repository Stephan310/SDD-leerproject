# Tasks

## 1. Besluiten vóór uitvoering

- [x] 1.1 Verwerk de goedgekeurde besluiten uit design.md in de delta’s en de verwachte testuitkomsten. Controleer dat elke keuze één toetsbare uitkomst heeft en dat openspec validate zoek-taken --strict slaagt.

## 2. Zoeken en terugkoppeling

- [x] 2.1 Voeg in app/index.html en app/style.css de zoekbediening en status toe. Breid checkInterface in tests/browser.mjs uit voor 1366 pixels met toetsenbord en 320 pixels met aanraking. Controleer verborgen start, naam en directe focus, invoer zonder Enter, wissen met open veld en sluiten met volledig herstel zonder horizontale overloop.
- [x] 2.2 Voeg in app/app.js het filter toe en maak in runBrowserSuite een aparte reeks voor zoekinvoer. Controleer de voorbeelden uit taakzoeken, woorden verdeeld over beide velden, witruimte, herhaalde woorden en letterlijke leestekens. Controleer na plakken en snel wissen de laatste telling en cursorpositie.
- [x] 2.3 Onderscheid nul treffers, een lege lijst en een leesfout. Breid de bestaande laadproeven met instrumentStorage uit. Controleer bij nul een bereikbare wisactie, na wissen op een lege lijst de plus en bij leesfouten uitsluitend de bestaande fout met geblokkeerde mutaties.

## 3. Rubrieken en volgorde

- [x] 3.1 Filter de dagelijkse rubrieken en behoud de opgeslagen standen. Breid de proeven met rubricSummary uit voor wisselende zoekwoorden, een lege passende rubriek en Niet ingedeeld. Controleer de koptellingen van alleen treffers en na wissen het herstel van de aantallen en de oorspronkelijke standen per rubriek.
- [x] 3.2 Blokkeer handmatig ordenen bij actief zoeken. Breid checkTaskOrdering en checkTaskOrderingInterface uit met starten vanuit Klaar, een afgebroken sleepactie, Tab en stapknoppen. Controleer dat geen positie wijzigt en na wissen beide manieren van ordenen weer werken na activering.
- [x] 3.3 Breid de volgordeproeven uit met de reeks Bel A, Lezen, Bel B uit taakzoeken. Controleer beide weergaven, afvinken, terugzetten en behoud van verborgen posities. Simuleer een schrijffout bij weergavekeuze en controleer dat selectie, resultaten en volgorde gelijk blijven.

## 4. Wijzigingen en herstel

- [x] 4.1 Verbind bewerken, verwijderen en verplaatsen met de actuele resultaten. Voeg proeven toe met gelijke omschrijvingen, een verborgen doel met bestaande taken en de laatste treffer. Controleer identiteit, positie achteraan in het doel, focus, telling en behoud van de ingeklapte stand na herladen.
- [x] 4.2 Pas toevoegen en rubriekbeheer toe volgens de vastgelegde keuzes voor melding buiten resultaten, vergrendelde zoekbediening en filterbehoud. Breid de bestaande formulierproeven uit met een niet-passende toevoeging, annuleren, hernoemen en verwijderen van een rubriek. Controleer conceptbehoud, taakindeling en de afgesproken resultaten bij terugkeer.
- [x] 4.3 Breid checkEditConflict uit met een gefilterde taak in twee tabbladen. Controleer bij een conflict beide teksten en na elke expliciete keuze de treffers voor de gekozen versie. Test met instrumentStorage ook geweigerde wijziging, verplaatsing en verwijdering. De fout blijft zichtbaar en de laatst opgeslagen lijst en telling blijven intact.
- [x] 4.4 Voeg een opslagproef toe met traceTaskStorage en controle van de lokale voorkeur. Verwacht bij uitsluitend zoeken geen schrijfactie of revisiewijziging. Controleer via herladen en restartBrowser dat een geslaagde statuswijziging blijft en zoektekst en tijdelijk openen verdwijnen. Breid checkMobileMigration en checkVersionRollback uit met zoeken na herstel en verifieer dezelfde taken, volgorde en statussen.

## 5. Integratie op laptop en telefoon

- [x] 5.1 Draai de volledige suite met node tests/browser.mjs in Chromium in de cloud. Controleer dat de nieuwe zoekproeven en alle bestaande regressieproeven zonder actieve opdracht slagen.
- [x] 5.2 De opdrachtgever heeft de zoekfunctie op een echte telefoon en op een laptop getest en op beide apparaten geaccepteerd.

## Acceptatie en beoordeling

- De handmatige schermlezercontrole op de laptop is op expliciet verzoek van de opdrachtgever vervallen en bewust niet uitgevoerd. Er is geen testresultaat voor deze controle.
- De onafhankelijke inhoudelijke beoordeling van commit `ae123c1` is positief afgerond.
- De automatische kwaliteitscontroles voor `ae123c1`, inclusief de browsersuite in Edge op Windows, zijn [geslaagd](https://github.com/Stephan310/SDD-leerproject/actions/runs/51650575486).
