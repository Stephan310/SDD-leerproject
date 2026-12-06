# Tasks

De fasen hieronder zijn afzonderlijk te beoordelen. Gebruik de goedgekeurde opslagafspraken en de opslagtechniek uit het ontwerp zodra die is beoordeeld.

## 1. Gegevensbehoud en dagelijkse rubriekweergave

- [x] 1.1 Bouw de versiegebonden IndexedDB-opslag met één schrijftransactie per mutatie. Test een leeg profiel, migratie uit beide localStorage-versies, herstel zonder duplicaten of terugzetten van gewijzigde of verwijderde taken, afzonderlijke leesfouten en een afgebroken eerste schrijfactie. Doorloop in twee Edge-tabbladen beide toevoegscenario’s uit de opslagspecificatie. Vergelijk de formulieruitkomsten en behouden invoer met de taken na herladen. Verifieer dat de ruwe oudere opslagwaarden intact blijven en succes pas volgt op de voltooide transactie.

  Gecontroleerd in een tijdelijk Edge-profiel. Bij gelijke revisies slaagde één toevoeging en behield het andere tabblad zijn invoer met een conflictmelding. Na herladen zag elk tabblad de bevestigde taak. Na herladen vóór de tweede toevoeging slaagden beide toevoegingen en bleven beide taken zichtbaar. De migratie uit beide localStorage-versies, een afgebroken eerste transactie en het behoud van wijzigingen na volledige browserherstart zijn gecontroleerd. De volledige Edge-suite slaagde.
- [x] 1.2 Toon Niet ingedeeld en overige rubrieken, ook als die leeg zijn. Pas beide taakvolgorden per rubriek toe, voeg accent en afzonderlijke aantallen toe en bewaar de inklaptoestand per rubriek. Gebruik opgeslagen testgegevens met meerdere rubrieken om beide volgordes, aantallen vóór en na statuswissels, onafhankelijk inklappen, herladen en volledige browserherstart te verifiëren.

## 2. Rubrieken beheren

- [x] 2.1 Maak Rubrieken beheren en bied aanmaken ook dagelijks aan. Test dat nieuwe rubrieken onderaan en uitgeklapt beginnen, dat hernoemen koppelingen en positie behoudt en dat de vaste rubriek beschermd blijft. Test lege en dubbele namen met begrijpelijke foutmeldingen en controleer dat een tweede beheerformulier de conceptnaam in het eerste formulier intact laat.
- [x] 2.2 Voeg het palet van acht kleuren, verslepen en het toegankelijke toetsenbordalternatief toe. Test het grijze standaardaccent van Niet ingedeeld, kleurwijziging voor vaste en zelfgemaakte rubrieken, gelijke uitkomst van beide manieren van herschikken, focus en herstel van kleur en volgorde na heropenen. Controleer lange namen in beheer bij 320 CSS-pixels.
- [x] 2.3 Voeg bevestiging bij verwijderen en terugplaatsen naar Niet ingedeeld toe. Test annuleren en controleer na bevestiging dat open en voltooide taken achter de bestaande taken komen met behoud van onderlinge invoegvolgorde en status. Test beide taakweergaven en de bijgewerkte aantallen. Simuleer geweigerde schrijftoegang en volle opslag afzonderlijk en controleer ook na herladen dat de ruwe toestand geheel behouden is.

## 3. Taken vanuit rubrieken toevoegen en verplaatsen

- [x] 3.1 Vervang het algemene invoerveld door plusknoppen en lokale formulieren. Test automatisch uitklappen, toevoegen in een lege rubriek, het juiste open aantal en invoer- en schrijffouten. Test Annuleren met een aanvankelijk ingeklapte én uitgeklapte rubriek. Controleer dat een poging een tweede formulier of beheer te openen of de actieve rubriek in te klappen het formulier en de concepttekst behoudt en dat de acties na afronden of annuleren weer beschikbaar zijn. Werk de gebruikersinstructie voor toevoegen bij.
- [x] 3.2 Voeg de rubriekkeuze toe aan het bestaande bewerkformulier. Test alleen verplaatsen, annuleren en een schrijffout met behoud van beide invoerwaarden en de ingeklapte doelrubriek. Gebruik gelijknamige taken en controleer identiteit, bron- en doelaantallen en invoegpositie in beide weergaven. Voer het scenario uit waarin tekst en rubriek tegelijk veranderen. Verifieer automatisch uitklappen en focus op het verplaatste potlood, en controleer na volledig heropenen tekst, rubriek, positie en voltooidstatus. Test ook dat de bewerking een ander formulier en het inklappen van de actieve rubriek blokkeert.
- [x] 3.3 Test het conflict met twee echte Edge-tabbladen in hetzelfde profiel op hetzelfde webadres. Laat A ‘Melk kopen’ opslaan als ‘Havermelk kopen’ en B daarna ‘Melk en brood kopen’ proberen op te slaan. Controleer de melding, beide teksten en de ongewijzigde opslag vóór een keuze. Test vanuit afzonderlijke startsituaties **Opgeslagen tekst behouden** en **Eigen concept opslaan**. Laat in een extra proef A nogmaals opslaan vóór de keuze in B en controleer dat B opnieuw om een keuze vraagt.

## 4. Integratie en mobiele acceptatie

- [x] 4.1 Draai de bestaande en nieuwe browsertests met `node tests/browser.mjs`, inclusief regressie op toevoegen, invoerfeedback, statuswisseling, verwijderen, bewerken, sorteren, focus en opslagfouten. Test een volledige gebruikersroute met eerder opgeslagen gegevens, lange tekst, een smalle aanraakweergave en een volledige browserherstart.
- [x] 4.2 Voer de praktijktest uit op Samsung Galaxy A52s in Chrome in staande stand via de lokale LAN-server. Test aanmaken uit beide weergaven, hernoemen, kleur, herschikken, inklappen en heropenen, toevoegen, verplaatsen, annuleren en bevestigen van verwijdering. Beoordeel leesbaarheid van naam en beide tellers, bereikbaarheid van knoppen bij lange tekst en geopend schermtoetsenbord, en de visuele rust bij meerdere rubrieken. Leg de geteste versie, URL, browser en het resultaat per stap vast.

  **Handmatige telefoontest, 6 december 2026.** De gebruiker accepteerde de lokale werkversie via wifi op `http://192.168.68.53:8001/`, getest op een Samsung Galaxy A52s 5G in Chrome in staande stand. De werkversie had nog geen commit. Alle vijf stappen gaven volgens de gebruiker de verwachte uitkomst.

  1. De app opende met Niet ingedeeld, beide tellers en de plusknop.
  2. Aanmaken vanuit de takenlijst en vanuit beheer, hernoemen, kleur kiezen en herschikken werkten. De nieuwe naam, het accent, de volgorde en beide tellers waren zichtbaar.
  3. Annuleren na toevoegen vanuit een ingeklapte rubriek herstelde de inklapstand. Toevoegen en afvinken werkten en de tellers klopten. Ook met het schermtoetsenbord open waren de knoppen bereikbaar.
  4. Verplaatsen en tegelijk hernoemen opende de doelrubriek en behield de voltooidstatus. Na sluiten en heropenen van Chrome bleven de inklapstand en tellers behouden.
  5. Annuleren liet de gevulde rubriek intact. Na bevestigen stonden de taken in Niet ingedeeld als A, B, C in Invoegvolgorde en A, C, B in Open taken eerst. Alleen B was afgevinkt.
- [x] 4.3 Wissel in een tijdelijk Edge-profiel op één testadres tussen de vorige appversie en de rubriekenversie, zonder opslag te wissen. Voeg in de rubriekenversie ‘Paspoort controleren’ toe onder ‘Vakantie’. Controleer in de vorige versie de lijst van vóór de update en voeg ‘Koffer wegen’ toe. Open de rubriekenversie opnieuw en controleer dat haar eigen taken en indeling terugkomen, inclusief ‘Paspoort controleren’ onder ‘Vakantie’, zonder ‘Koffer wegen’. Verifieer dat de oude taaklijst vóór de proefwijziging door de vorige versie byte voor byte behouden is.
