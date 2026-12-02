# Tasks

## 1. Taakregel en bediening

- [x] 1.1 Voeg naast de prullenbak de potloodknop Taak bewerken toe en open het ingevulde formulier in dezelfde taakregel. Test de toegankelijke naam, het openen voor open en voltooide taken, toetsenbordfocus en de terugkeer naar de potloodknop na annuleren. Typ in taak A en controleer dat taak B geblokkeerd blijft en de concepttekst bij A blijft. Controleer dat Annuleren de oorspronkelijke tekst herstelt, niets schrijft en B opnieuw bewerkbaar maakt.
- [x] 1.2 Maak ruimte voor Opslaan en Annuleren in een smalle taakregel. Controleer bij 320 CSS-pixels en een lange taakomschrijving dat beide knoppen leesbaar en met aanraking bereikbaar blijven zonder horizontaal scrollen.

## 2. Opslaan, valideren en herstel

- [x] 2.1 Werk bij geslaagd opslaan alleen de omschrijving bij en herstel focus op de potloodknop. Test opslag met het toetsenbord en bewerking van één van twee gelijknamige taken. Controleer dat geslaagd opslaan de andere potloodknoppen weer inschakelt. Controleer in beide taakvolgorden de posities en statussen en verifieer behoud van de nieuwe omschrijving na herladen en na een volledige browserherstart in hetzelfde profiel.
- [x] 2.2 Weiger lege invoer en invoer met alleen witruimte, ieder afzonderlijk getest. Controleer de exacte melding ‘Vul een taakomschrijving in.’, het open veld en de ongewijzigde opslag. Simuleer geweigerde schrijftoegang en volle opslag afzonderlijk. Controleer de bestaande opslagmelding, behoud van ruwe opslag en concepttekst en herstel van de oorspronkelijke taakregel bij annuleren. Controleer bij iedere invoer- en opslagfout dat andere potloodknoppen uitgeschakeld blijven zolang de bewerking open is.

## 3. Integratie en Samsung-acceptatie

- [x] 3.1 Draai de bestaande en nieuwe controles met `node tests/browser.mjs`. Controleer ook toevoegen, afvinken, verwijderen en wisselen van taakvolgorde rond het bewerken.
- [x] 3.2 Test op een echte Samsung in staande stand. Bewerk een open en een voltooide taak, controleer met geopend schermtoetsenbord of Opslaan en Annuleren bereikbaar blijven zonder horizontaal scrollen, en doorloop opslaan, annuleren en lege invoer. Herlaad en heropen dezelfde URL in hetzelfde browserprofiel om de opgeslagen omschrijving te bevestigen. Leg toestel, browser, test-URL en resultaten vast.

### Verificatieresultaat 3.2

De gebruiker accepteert de wijziging na een praktijktest op een Samsung Galaxy A52s in Chrome, in staande stand, op de [Cloudflare-preview](https://test.sdd-leerproject.pages.dev/) van commit `3e2729b`.

1. De omschrijving van een open taak kon worden gewijzigd en opgeslagen. Met het schermtoetsenbord open waren Opslaan en Annuleren bereikbaar zonder horizontaal scrollen.
2. Bij een voltooide taak bleven na Annuleren de oorspronkelijke tekst en voltooidstatus behouden. Bij Opslaan met een leeg veld bleef het veld open met de melding ‘Vul een taakomschrijving in.’
3. De opgeslagen omschrijving bleef zichtbaar na herladen en na het sluiten en heropenen van Chrome op dezelfde preview-URL in hetzelfde browserprofiel.
