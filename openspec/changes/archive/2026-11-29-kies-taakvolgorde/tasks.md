# Tasks

## 1. Weergave en taakgedrag

- [x] 1.1 Voeg boven de lijst een gelabeld keuzeveld toe met Invoegvolgorde en Open taken eerst. Controleer de zichtbare selectie en bereikbaarheid bij toetsenbordbediening en in een smalle aanraakweergave zonder horizontaal scrollen.
- [x] 1.2 Leid beide weergaven af uit de invoegvolgorde en werk de lijst bij na geslaagde taakhandelingen. Controleer met browsertests beide groepsvolgordes, de directe verplaatsing bij statuswissels, het toevoegen en verwijderen in de gegroepeerde weergave en focusbehoud bij het verplaatsen van een taak.

## 2. Lokale voorkeur en bestaande taken

- [x] 2.1 Bewaar de keuze onder een afzonderlijke lokale sleutel en herstel die bij het openen van de app. Verifieer herladen in beide standen en volledig opnieuw openen in hetzelfde browserprofiel. Laad ook een bestaande taakarray zonder voorkeur en controleer dat omschrijvingen, statussen en opgeslagen volgorde gelijk blijven bij het wisselen van weergave.
- [x] 2.2 Verwerk ontbrekende, ongeldige en onleesbare voorkeuren en schrijffouten volgens het ontwerp. Laat bij het openen alleen het lezen van de voorkeur mislukken en controleer het scenario in de deltaspecificatie voor lokale taakopslag, inclusief de beschikbare taakbediening en het uitblijven van een aparte foutmelding. Test dat een mislukte voorkeursschrijfhandeling de vorige keuze behoudt en een zichtbare melding geeft. Verifieer ook dat een mislukte laadpoging voor de takenlijst geen opslagwrites of -verwijderingen veroorzaakt, ook bij een poging om de volgorde te wijzigen.

## 3. Integratie en acceptatie op Samsung

- [x] 3.1 Draai de bestaande en nieuwe browsertests samen met `node tests/browser.mjs` tegen de lokale app. Controleer dat bestaande taakhandelingen en opslagfoutscenario’s in de nieuwe versie blijven slagen.
- [x] 3.2 Doorloop op een echte Samsung in staande stand de vijf stappen uit het acceptatiescenario in de deltaspecificatie voor takenbeheer. Sluit de browser bij stap 3 volledig en heropen dezelfde URL in hetzelfde profiel. Leg toestel, browser, test-URL en resultaat per stap vast.

### Verificatieresultaten

- **3.1 · 29 november 2026.** De volledige Edge-browsertestset op commit `ffd01d7` slaagde met exitcode 0, inclusief bestaande taakhandelingen en opslagfouten, de nieuwe volgordevoorkeur en herstel na volledige browserherstart.

**3.2 · Gebruikersacceptatie.** De gebruiker heeft de [Cloudflare Pages-preview](https://kies-taakvolgorde.sdd-leerproject.pages.dev/) van commit `ffd01d7` getest op een Samsung Galaxy A52s in Chrome, in staande stand. De gebruiker accepteert de wijziging en bevestigt dat alle vijf stappen de verwachte uitkomst gaven.

1. Na toevoegen van A, B en C en afvinken van B toonde Invoegvolgorde A, B, C.
2. Na kiezen van Open taken eerst toonde de lijst A, C, B.
3. Na het wegvegen van Chrome en heropenen van dezelfde preview-URL in hetzelfde profiel bleef Open taken eerst geselecteerd. De lijst toonde A, C, B met B afgevinkt.
4. Na terugzetten van B naar onvoltooid toonde de lijst direct A, B, C.
5. Na afvinken van A toonde de lijst B, C, A. Na terugschakelen naar Invoegvolgorde toonde de lijst A, B, C met A nog afgevinkt.
