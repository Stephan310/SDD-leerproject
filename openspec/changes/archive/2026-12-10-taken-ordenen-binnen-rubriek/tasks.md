# Tasks

Voer de fasen afzonderlijk uit na goedkeuring van de keuzes in het ontwerp.

## 1. Eigen volgorde en lokale opslag

- [x] 1.1 Hernoem de zichtbare keuze naar Eigen volgorde en behoud de bestaande opslagwaarden. Test in Edge de overstap met meerdere rubrieken en beide opgeslagen voorkeuren, plus terugval bij geen, ongeldige of onleesbare voorkeur. Controleer de taak-ID’s, omschrijvingen, statussen en volgorde per rubriek.
- [x] 1.2 Bouw één verplaatsingshandeling voor de bestaande geordende takenarray. Test invoegen voor en na een taak, grenzen van rubriek en statusgroep, twee gelijknamige taken, het voorbeeld Melk, Brood, Appels en het voorbeeld met voltooide taken. Controleer beide weergaven, afvinken en terugzetten en behoud na volledig sluiten en heropenen in hetzelfde Edge-profiel. Verplaats ook een voltooide taak van de derde naar de eerste plek en wijzig alleen haar omschrijving. Controleer positie, identiteit en status na volledig heropenen.
- [x] 1.3 Gebruik de bestaande schrijftransactie en foutmeldingen. Simuleer geweigerde schrijftoegang, volle opslag en afbreken vóór het voltooien van de transactie. Test in twee echte Edge-tabbladen dezelfde rubriek gelijktijdig ordenen en afzonderlijk een gelijktijdige status- of rubriekwijziging. Controleer de conflictmelding, de intacte opgeslagen toestand en een geslaagde hernieuwde poging na herladen.

## 2. Bediening en integratie in Edge

- [x] 2.1 Voeg Volgorde wijzigen en Klaar toe en toon de stapknoppen alleen in de ordeningsstand. Test de symbolen ↑ en ↓, toegankelijke namen, tikvlakken van minstens 44 bij 44 CSS-pixels en afwezigheid van de ordeningsbediening in de toetsenbordvolgorde vóór openen en na afsluiten. Controleer toetsenbordbediening, uitgeschakelde richtingen bij grenzen, aangekondigde positie, focusherstel en behoud van concepten.
- [x] 2.2 Toon de sleepgreep alleen in de ordeningsstand. Test in Edge met muis en aanraakemulatie bij 320 CSS-pixels openen, meerdere verplaatsingen met greep en pijlen en afsluiten met Klaar. Controleer normaal scrollen, randscrollen, ongeldige doelen, afbreken, lange tekst en afwezigheid van horizontaal scrollen. Controleer de bewaarde volgorde en rustige beginweergave na herladen, zowel na Klaar als tijdens het ordenen.
- [x] 2.3 Draai de volledige Edge-suite. Controleer ook dat toevoegen en verplaatsen via het potlood achteraan uitkomen, dat verwijderen van een rubriek haar huidige taakvolgorde behoudt bij terugplaatsen en dat beide taakvolgorden, de rubriekvolgorde en de bestaande foutafhandeling blijven werken.

## 3. Handmatige Samsung-acceptatie

- [x] 3.1 Doorloop in Chrome op de Samsung Galaxy A52s 5G in staande stand onderstaande proef. Leg geteste versie, URL en uitkomst per stap vast.

  De gebruiker bevestigde dat de vorige uitvoering op de Samsung werkte. De ordeningsbediening bij iedere taak maakte het scherm bij dagelijks gebruik te druk.

  **Handmatige telefoonacceptatie, 10 december 2026.** De gebruiker meldt dat de aangepaste bediening op de Samsung goed werkt en accepteert deze versie. Het aangeboden testadres voor de lokale werkversie was `http://192.168.68.64:8001/`. De terugkoppeling geeft een oordeel over de aangepaste bediening als geheel.

  1. Open de app en controleer dat alleen Volgorde wijzigen in de kop staat voor het ordenen. Voeg Melk, Brood en Appels toe aan één rubriek en vink Brood af.
  2. Kies Open taken eerst en tik op Volgorde wijzigen. De kop toont Klaar en bij de taken staan een greep, ↑ en ↓. Sleep Appels boven Melk. In Eigen volgorde zie je Appels, Brood (afgevinkt), Melk.
  3. Zet Appels met ↓ terug onder Melk in Open taken eerst. In Eigen volgorde zie je weer Melk, Brood, Appels. Herhaal met twee afgevinkte taken met een open taak ertussen. Alleen de afgevinkte taken wisselen van plaats.
  4. Veeg in een lange rubriek over de taaktekst en sleep daarna langs de schermrand. Beoordeel leesbaarheid, tikruimte en overzicht. Tik op Klaar, heropen Chrome via hetzelfde adres en controleer de gekozen weergave, opgeslagen volgorde en verborgen ordeningsbediening.
