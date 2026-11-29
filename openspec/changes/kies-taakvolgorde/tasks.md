# Tasks

## 1. Weergave en taakgedrag

- [x] 1.1 Voeg boven de lijst een gelabeld keuzeveld toe met Invoegvolgorde en Open taken eerst. Controleer de zichtbare selectie en bereikbaarheid bij toetsenbordbediening en in een smalle aanraakweergave zonder horizontaal scrollen.
- [x] 1.2 Leid beide weergaven af uit de invoegvolgorde en werk de lijst bij na geslaagde taakhandelingen. Controleer met browsertests beide groepsvolgordes, de directe verplaatsing bij statuswissels, het toevoegen en verwijderen in de gegroepeerde weergave en focusbehoud bij het verplaatsen van een taak.

## 2. Lokale voorkeur en bestaande taken

- [x] 2.1 Bewaar de keuze onder een afzonderlijke lokale sleutel en herstel die bij het openen van de app. Verifieer herladen in beide standen en volledig opnieuw openen in hetzelfde browserprofiel. Laad ook een bestaande taakarray zonder voorkeur en controleer dat omschrijvingen, statussen en opgeslagen volgorde gelijk blijven bij het wisselen van weergave.
- [x] 2.2 Verwerk ontbrekende, ongeldige en onleesbare voorkeuren en schrijffouten volgens het ontwerp. Laat bij het openen alleen het lezen van de voorkeur mislukken en controleer het scenario in de deltaspecificatie voor lokale taakopslag, inclusief de beschikbare taakbediening en het uitblijven van een aparte foutmelding. Test dat een mislukte voorkeursschrijfhandeling de vorige keuze behoudt en een zichtbare melding geeft. Verifieer ook dat een mislukte laadpoging voor de takenlijst geen opslagwrites of -verwijderingen veroorzaakt, ook bij een poging om de volgorde te wijzigen.

## 3. Integratie en acceptatie op Samsung

- [ ] 3.1 Draai de bestaande en nieuwe browsertests samen met `node tests/browser.mjs` tegen de lokale app. Controleer dat bestaande taakhandelingen en opslagfoutscenario’s in de nieuwe versie blijven slagen.
- [ ] 3.2 Doorloop op een echte Samsung in staande stand de vijf stappen uit het acceptatiescenario in de deltaspecificatie voor takenbeheer. Sluit de browser bij stap 3 volledig en heropen dezelfde URL in hetzelfde profiel. Leg toestel, browser, test-URL en resultaat per stap vast.
