## 1. Besluit vóór bouw

- [x] 1.1 Laat ChatGPT onafhankelijk de verschillen, eisen en validatie beoordelen. Leg Stephans expliciete akkoord met commitlink vast, inclusief tijdgrens, klokwissels, telling tijdens zoeken en versiebeleid. Vraag opnieuw akkoord bij gewijzigde eisen.

## 2. Bouw en geautomatiseerde verificatie na akkoord

- [x] 2.1 Leg alle scenario's vooraf vast met synthetische gegevens in aparte profielen. Gebruik handgeschreven bestanden, vaste klokmomenten en verwachte waarden uit de scenario's onafhankelijk van de app.
- [x] 2.2 Bouw en test invoer, categorieën en automatische updates. Controleer ook Amsterdam op 31 oktober 2027 om 00.30.01 UTC en 01.00 UTC, beide verlopen voor 02.30 lokaal.
- [x] 2.3 Bouw en test record 4, alle oude bronnen, voorkeuren, conflicten, onderbreking en terugkeer naar de vorige versie. Vergelijk bij fouten ruwe opslag vóór en na.
- [x] 2.3a Herhaal de bestaande terugvalproeven met beide voorkeurbronnen. Simuleer schrijffouten op de werkelijke opslaglaag en controleer bij herhaling ook revisie en bronroute. Test 24c1852 in een al geopend tabblad naast T26 met vastgelegde en uitgestelde voorkeur. Vergelijk na elke poging onafhankelijk het hele databaserecord en de losse sleutel.
- [x] 2.4 Bouw en test beide JSON-versies. Controleer import én export met multibytetekst bij 10485759, 10485760 en 10485761 bytes per versie. Alleen de laatste faalt wegens omvang. Test dubbele deadlinevelden, ongeldige UTF-8 en een fout in de laatste taak zonder enige vervanging.
- [x] 2.5 Draai de bestaande regressies en nieuwe browserproeven. Verplaats twee gelijknamige taken met verschillende deadlines, orden en wissel weergave. Controleer per ID behoud van deadline, status en eigen positie na terugschakelen. Zoeken op alleen waarschuwingstekst geeft geen treffers. Controleer toetsenbord, toegankelijke namen, contrast en smalle weergave.

## 3. Onafhankelijke eindcontrole

- [x] 3.1 Codex voert buiten de testsuite met echte browserbediening de keten oude versie → bewerken → herstart → downloaden → herstellen in ander profiel uit. Vergelijk bestand en scherm met vooraf vastgelegde voorbeelden. Controleer ook twee tabbladen, annuleren, foutbestand, klokovergang en herstel na terugzetten van software.
- [x] 3.2 Functionele praktijkproef op Samsung en laptop, zie [praktijkresultaat](verificatie.md#praktijkresultaat-en-vervolg).
- [x] 3.2a Stephan gaf op 28 december 2026 na onafhankelijke beoordeling expliciet akkoord voor implementatie van de [presentatieaanvulling 185f91f](https://github.com/Stephan310/SDD-leerproject/commit/185f91f3d7a145c646ab98b3537387df303411c2).
- [x] 3.2b Presentatie geïmplementeerd en getoetst, inclusief contrast, schermlezersemantiek en telling bij zoeken en inklappen. Zie [testbewijs](verificatie.md#presentatieaanvulling).
- [x] 3.2c Laat Stephan de presentatie op Samsung en laptop visueel beoordelen, ook na terugkeer uit schermvergrendeling en zonder kleur.
- [x] 3.3 Leg bewijs, herstelstappen en resterende risico's vast. Laat gegevensbehoud onafhankelijk beoordelen en bij twijfel deskundig toetsen. Volg vóór vrijgave de projectcontroles.
