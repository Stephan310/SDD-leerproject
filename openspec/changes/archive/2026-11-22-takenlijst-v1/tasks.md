# Tasks

Dit is uitsluitend een implementatieplan. Alle taken blijven open tot na inhoudelijke review en een nieuwe, expliciete implementatieopdracht. De ontwerpvoorstellen en aannames in design.md moeten dan beoordeeld zijn; gewijzigde beslissingen vereisen eerst bijwerking van dit plan. Documentvalidatie bewijst geen werkende app.

## 1. Browserbasis en taakgedrag

- [x] 1.1 Maak na toestemming de statische HTML/CSS/JavaScript-basis met invoerveld en takenlijst; verifieer via een lokale HTTP(S)-URL dat de lege lijst zichtbaar is en toevoegen bereikbaar is, en documenteer de startprocedure bij de implementatie.
- [x] 1.2 Implementeer toevoegen en invoercontrole; voeg tests toe voor de scenario's Geldige omschrijving, Toevoegen aan bestaande lijst, Leeg veld en Alleen spaties uit takenbeheer en verifieer dat ze slagen zonder bestaande taken te wijzigen bij ongeldige invoer.
- [x] 1.3 Implementeer voltooien en terugzetten met interne taakidentificatie; test beide statusscenario's en controleer met twee gelijknamige taken dat alleen de geselecteerde taak verandert en de omschrijvingen gelijk blijven.
- [x] 1.4 Implementeer verwijderen; test verwijderen uit een gemengde lijst en verwijderen van de laatste taak en verifieer dat de lege lijst opnieuw toevoegen toelaat.

## 2. Lokale bewaring en herstel

- [x] 2.1 Implementeer laden en automatisch opslaan van de volledige actuele lijst, inclusief de lege lijst. Test de scenario's voor automatisch bewaren en ongeldige invoer uit lokale-taakopslag en doorloop het scenario met twee afzonderlijke taken met dezelfde omschrijving tot en met herladen.
- [x] 2.2 Verwerk de laaduitkomsten en schrijffouten volgens het ontwerp. Test succesvol lezen zonder opgeslagen lijst, onleesbare gegevens, geweigerde leestoegang en weer kunnen laden en bewerken na heropenen. Leg voor elk leesfoutgeval de ruwe oorspronkelijke opslagwaarde vast in de testopslag. Controleer via de onderliggende testopslag buiten de app om na de mislukte laadpoging en opnieuw na de toevoegpoging dat de waarde exact gelijk is aan het origineel, zonder de waarde te parsen of opnieuw te serialiseren. Controleer ook dat de app de laadfout toont, alle taakmutaties blokkeert en geen schrijf- of wisaanroep doet. Test toevoegen, afvinken, terugzetten en verwijderen elk met een geforceerde schrijffout en met geweigerde schrijftoegang. Controleer telkens de vorige lijsttoestand en de zichtbare melding dat lokaal bewaren is mislukt. Controleer bij mislukt toevoegen ook dat de omschrijving in het invoerveld blijft staan.
- [x] 2.3 Documenteer bij de implementatie de voorwaarden voor herstel na heropenen en controleer de bewaarscenario's onder die voorwaarden zonder aparte bewaaractie. Controleer dat de documentatie geen accounts, synchronisatie, PWA of offline openen belooft.

## 3. Mobiele interface

- [x] 3.1 Werk de aanraakbediening, labels, zichtbare voltooidstatus en afbreken van lange taaktekst uit; verifieer in een smalle browserweergave dat de volledige taakcyclus zonder horizontaal scrollen werkt en dat de voorgestelde aanraakvlakken minimaal 44 bij 44 CSS-pixels zijn.
- [x] 3.2 Verifieer dat een omschrijving met markuptekens letterlijk wordt weergegeven en geen HTML uitvoert; leg deze controle en de toetsenbord-/aanraakcontrole vast bij de interfaceverificatie.

## 4. Integratie en echte telefoon

- [x] 4.1 Voer de volledige scenarioverzameling uit beide deltaspecificaties geïntegreerd uit op de geïmplementeerde app; registreer per scenario resultaat, testomgeving en eventuele afwijking, en verifieer dat geen scenario onbeoordeeld blijft.
- [x] 4.2 Leg Samsung-model, Androidversie, browsernaam/-versie en stabiele test-URL vast; voer op die echte telefoon met het schermtoetsenbord toevoegen, lege invoer, alleen spaties, voltooien, terugzetten en verwijderen uit en verifieer de verwachte uitkomsten en bereikbare bediening zonder horizontaal scrollen. Desktopemulatie telt niet als vervanging.
- [x] 4.3 Voer op dezelfde echte Samsung-telefoon de herlaadscenario's en het gemengde heropeningsscenario uit. Voltooi Lezen en Wandelen, zet Wandelen terug naar onvoltooid en verwijder Boodschappen doen. Sluit de browser volledig en heropen dezelfde test-URL online in dezelfde browser en hetzelfde profiel, in een normale sessie met beschikbare en niet gewiste opslag. Controleer omschrijvingen, beide statussen en blijvende verwijdering zonder bewaaractie.
- [x] 4.4 Verwijder op de telefoon de laatste taak, herlaad, sluit en heropen de browser; verifieer dat de lijst leeg blijft en opnieuw toevoegen werkt. Leg resultaten samen met 4.2 en 4.3 vast; zonder echte telefoon blijft deze verificatie open en wordt geen geslaagde telefoontest geclaimd.
