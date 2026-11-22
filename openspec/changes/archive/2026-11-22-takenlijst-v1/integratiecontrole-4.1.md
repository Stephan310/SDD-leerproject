# Integratiecontrole 4.1

Uitgevoerd op 22 november 2026 met `node tests/browser.mjs`. De test draaide tegen de geïmplementeerde app op `http://127.0.0.1:8000/`, in headless Microsoft Edge 158.0.4370.33 op Windows met een tijdelijk testprofiel. De suite eindigde met exitcode 0.

De omgeving staat per scenario in de tabel. **Edge** verwijst naar de lokale omgeving hierboven. Bij een **herstart** is Edge volledig afgesloten en opnieuw gestart met hetzelfde testprofiel en dezelfde URL. Bij **foutsimulatie** zijn opslagfouten opgewekt in de browser. De ruwe opslagwaarde is bij leesfouten rechtstreeks uit de testopslag vergeleken na de laadpoging en na de toevoegpoging.

**Samsung** verwijst naar de door de gebruiker gerapporteerde praktijktests, waaronder de herlaad- en heropeningstests van 22 november 2026. Getest op een Samsung A52s met Android 14, One UI 6.1 en Google Chrome 157.0.8103.80 (Official Build, 64 bit), via `http://192.168.68.55:8001/`. De bedieningstest is in staande stand uitgevoerd.

## Takenbeheer

| Scenario | Omgeving | Resultaat en eventuele afwijking |
| --- | --- | --- |
| Geldige omschrijving | Edge en Samsung, handmatig | Geslaagd. Edge bevestigde de juiste omschrijving en status onvoltooid. Op de Samsung werd ook een omschrijving met spaties vóór de tekst geaccepteerd. |
| Toevoegen aan bestaande lijst | Edge | Geslaagd. Bestaande voltooide taak bleef behouden. |
| Twee taken met dezelfde omschrijving afzonderlijk beheren | Edge, pagina herladen | Geslaagd. Eén exemplaar voltooid, daarna verwijderd. Na herladen bleef één onvoltooid exemplaar over. |
| Leeg veld | Edge en Samsung, handmatig | Geslaagd. In Edge bleven bestaande taken ongewijzigd. De Samsung weigerde invoer uit een leeg veld en toonde ‘Vul een taakomschrijving in.’ |
| Alleen spaties | Edge en Samsung, handmatig | Geslaagd. In Edge bleven bestaande taken ongewijzigd. De Samsung weigerde invoer met alleen spaties en toonde ‘Vul een taakomschrijving in.’ |
| Voltooien | Edge | Geslaagd. Omschrijving en andere taak bleven ongewijzigd. Het vinkje en de doorhaling waren ook zichtbaar in de interfacecontrole. |
| Terugzetten | Edge | Geslaagd. Dezelfde omschrijving kreeg weer de status onvoltooid. |
| Een van meerdere taken verwijderen | Edge | Geslaagd. Alleen de gekozen voltooide taak verdween. |
| Laatste taak verwijderen | Edge | Geslaagd. De lege lijst verscheen en opnieuw toevoegen werkte. |
| Eerste bezoek | Edge, zonder bewaarde lijst | Geslaagd. Nul taken en een bereikbaar invoerformulier. |
| Volledige bediening op echte telefoon | Samsung, handmatig | Geslaagd volgens de gebruiker. Toevoegen met het schermtoetsenbord, afvinken, terugzetten, opnieuw afvinken en verwijderen werkten. Vinkje en doorhaling veranderden bij elke statuswissel. Alle bedieningselementen waren bereikbaar zonder horizontaal scrollen. |

## Lokale taakopslag

| Scenario | Omgeving | Resultaat en eventuele afwijking |
| --- | --- | --- |
| Geen opgeslagen lijst na succesvol lezen | Edge | Geslaagd. De lege lijst verscheen en de eerste taak kon worden toegevoegd. |
| Onleesbare lijst of geweigerde leestoegang | Edge, foutsimulatie | Geslaagd voor beide varianten afzonderlijk. Laadmelding zichtbaar, bediening geblokkeerd, geen schrijf- of wisaanroep en ruwe opslag exact behouden. |
| Heropenen na tijdelijke leesfout | Edge, foutsimulatie, app opnieuw geopend | Geslaagd. De oorspronkelijke taken en statussen werden hersteld. Status wijzigen, verwijderen en toevoegen werkten weer. |
| Toegevoegde taak na herladen | Edge en Samsung, pagina herladen | Geslaagd. In een aanvankelijk lege lijst bleef de nieuwe taak onvoltooid. Op de Samsung was dit ‘Lezen’. |
| Voltooide taak na herladen | Edge en Samsung, pagina herladen | Geslaagd. De omschrijving en status bleven behouden. Op de Samsung bleef ‘Lezen’ afgevinkt en doorgestreept. |
| Teruggezette taak na herladen | Edge en Samsung, pagina herladen | Geslaagd. Op de Samsung bleef ‘Wandelen’ onvoltooid na afvinken, terugzetten en herladen. ‘Lezen’ bleef voltooid. |
| Verwijderde taak blijft verwijderd | Edge en Samsung, pagina herladen | Geslaagd. Op de Samsung bleef ‘Boodschappen doen’ weg. ‘Lezen’ en ‘Wandelen’ behielden hun status. |
| Laatste taak blijft verwijderd | Edge en Samsung, pagina herladen | Geslaagd. De lijst bleef leeg na herladen. Op de Samsung is opnieuw toevoegen ook na heropenen bevestigd. |
| Toevoegen mislukt bij geweigerde schrijftoegang | Edge, geweigerde schrijftoegang en volle opslag gesimuleerd | Geslaagd voor beide varianten. Foutmelding zichtbaar, lijst en opslag ongewijzigd, invoer behouden. |
| Afvinken mislukt bij een schrijffout | Edge, geweigerde schrijftoegang en volle opslag gesimuleerd | Geslaagd voor beide varianten. Foutmelding zichtbaar en taak bleef onvoltooid. |
| Terugzetten mislukt bij een schrijffout | Edge, geweigerde schrijftoegang en volle opslag gesimuleerd | Geslaagd voor beide varianten. Foutmelding zichtbaar en taak bleef voltooid. |
| Verwijderen mislukt bij een schrijffout | Edge, geweigerde schrijftoegang en volle opslag gesimuleerd | Geslaagd voor beide varianten. Foutmelding zichtbaar en taak bleef aanwezig. |
| Browser sluiten en opnieuw openen | Edge, volledige herstart. Samsung, Chrome uit Recente apps weggeveegd en dezelfde URL opnieuw geopend | Geslaagd. Op de Samsung was ‘Lezen’ voltooid, ‘Wandelen’ na terugzetten onvoltooid en ‘Boodschappen doen’ bleef weg, zonder aparte bewaaractie. |
| Lege lijst na opnieuw openen | Edge, volledige herstart. Samsung, Chrome uit Recente apps weggeveegd en dezelfde URL opnieuw geopend | Geslaagd. De lijst bleef leeg. Op de Samsung verscheen ‘Test na heropenen’ na toevoegen als onvoltooid. |
| Ongeldige invoer verandert bewaarde lijst niet | Edge en Samsung, pagina herladen | Geslaagd. Lege invoer en alleen spaties veranderden de bewaarde lijst niet. |

De bestaande interfacecontroles slaagden ook bij 1366 CSS-pixels met toetsenbord en bij 320 CSS-pixels met gesimuleerde aanraking. Daarbij bleven de prullenbakken uitgelijnd, was de voltooidstatus herkenbaar en werd markup letterlijk weergegeven. Er zijn geen afwijkingen gevonden in de uitgevoerde scenario’s.

## Voortgang taken 4.1 t/m 4.4

| Taak | Beoordeling |
| --- | --- |
| 4.1 | Voltooid. Alle 26 scenario’s zijn geregistreerd en geslaagd. Edge dekt 25 scenario’s en de handmatige Samsung-test dekt het scenario voor bediening op een echte telefoon. |
| 4.2 | Voltooid. Toestel, Android, One UI, Chrome en test-URL zijn vastgelegd. De handmatige controles op de Samsung bevestigen toevoegen met het schermtoetsenbord, lege invoer en alleen spaties weigeren, afvinken, terugzetten en verwijderen. De bediening bleef bereikbaar zonder horizontaal scrollen. |
| 4.3 | Voltooid. De gebruiker heeft alle acht teststappen op de Samsung uitgevoerd met de verwachte resultaten. Het gemengde herstel is bevestigd na wegvegen van Chrome uit Recente apps en heropenen op dezelfde URL in hetzelfde profiel en een normale sessie. Na verwijdering van de laatste twee taken bleef de lijst bij herladen leeg. |
| 4.4 | Voltooid. De gebruiker heeft vanuit die lege lijst Chrome uit Recente apps weggeveegd en dezelfde URL opnieuw geopend. De lijst bleef leeg en ‘Test na heropenen’ kon worden toegevoegd als onvoltooide taak. |
