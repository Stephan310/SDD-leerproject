# Taken voor T28

## 1. Voorwaarde voor uitvoering

- [x] 1.1 Controleer in de concept-PR de onafhankelijke beoordeling door ChatGPT en Stephans expliciete akkoord met link naar de exacte voorstelcommit. Stop bij ontbrekend bewijs of gewijzigde eisen.
- [x] 1.2 Leg vóór bouw de synthetische referenties uit design.md vast in de browsersuite. Controleer de verwachte ID’s, velden, revisies en klokuitkomsten onafhankelijk van de app.

## 2. T28a Deadlinefilters

- [x] 2.1 Deel de lokale classificatie tussen telling, labels en selectie. Test exacte milliseconde, middernacht, tijdzone, beide zomertijdgrenzen en terugkeer uit de achtergrond.
- [x] 2.2 Maak de drie knoppen en Alle taken bedienbaar. Test nul, wisselen, wissen, woordcombinaties, dubbele namen en globale tegenover gefilterde aantallen volgens taakzoeken.
- [x] 2.3 Pas rubrieken, beide volgordeweergaven en ordeningsblokkade toe. Vergelijk opgeslagen volgorde, inklapstanden en revisie vóór en na uitsluitend filteren, beheer en herladen.
- [x] 2.4 Toets toevoegen, afvinken, bewerken, verwijderen en verplaatsen met en zonder zoektekst. Controleer bij klokwissel, annuleren, conflict en schrijffout concept, cursor, foutmelding en focus.

## 3. T28b Taakherstel

- [x] 3.1 Koppel één tijdelijk aanbod aan bevestigde verwijdering. Test laatste taak, gelijknamige en voltooide taken, snelle successen, mislukte tweede verwijdering en verouderde callbacks.
- [x] 3.2 Bouw termijnkeuze en toegankelijke melding. Test met beheer, dialoog, concept, achtergrondtijd, focus, aanwijzer, 9.999 en 10.000 ms, verlenging, dubbelklik en vertraagde commit.
- [x] 3.3 Reserveer de ID en voeg transactioneel één taak in. Vergelijk bij alle buurgevallen en rubriekwijzigingen de volledige ruwe v4-inhoud, relatieve volgorde, voorkeur en revisie na heropenen.
- [x] 3.4 Forceer leesweigering, ongeldige bron, bezette ID, quota, onderbreking en twee echte tabs in beide schrijfvolgordes. Bewijs weigering zonder nevenschade, veilige herhaling en behoud van bestaande bewerkingsconflicten.
- [x] 3.5 Test oude bronnen en onleesbare voorkeur, v1/v2-export, omvanggrens, annulering, fout en vervanging met dezelfde ID’s. Vergelijk bestanden en opslag met de fixtures en controleer afwezigheid van tijdelijke gegevens.

## 4. T28c Integratie en regressie

- [x] 4.1 Automatiseer alle rijen van de referentietabel en de gezamenlijke deltascenario’s. Controleer 3 → 2 → 3, gewijzigde zoektekst en categorie, verborgen herstel, grenspassage, opslagfout en externe wijziging op scherm en in opslag.
- [x] 4.2 Controleer tikvlakken, lange tekst, contrast, toetsenbordvolgorde, schermlezermeldingen en focus bij 320, 360 en 1366 CSS-pixels en 200% tekst. Leg afzonderlijk de praktijkproef met Stephan op Samsung en laptop vast.
- [x] 4.3 Documenteer selectie, hersteltermijn, weigeringen en beperkingen in README.md. Beproef het herstelplan met synthetische kopieën in een apart profiel en vergelijk na heropenen de volledige inhoud.
- [x] 4.4 Draai JavaScript-syntaxis, beide strikte OpenSpec-controles en de volledige browsersuite met Git-historie volgens AGENTS.md. Verifieer alle eisen tegen diff en logs, inclusief versieovergang en Edge op Windows. Onderzoek afwijkingen en leg onafhankelijke beoordeling en praktijkbewijs vast vóór verdere vrijgavestappen.

## Bewijs voor 4.2 en 4.4 op 31 december 2026

Stephan bevestigde in ChatGPT alle twaalf proeven op Samsung, laptop en met schermlezer zonder aanvullende opmerkingen. ChatGPT beoordeelde de twee focuscorrecties onafhankelijk opnieuw, testte beide routes met succes en bevestigde dat HTML, CSS en JavaScript van de preview exact overeenkwamen met [de geteste herstelcommit c9f1694e70f13d2d639f7e7b8ca1cb5851c50167](https://github.com/Stephan310/SDD-leerproject/commit/c9f1694e70f13d2d639f7e7b8ca1cb5851c50167). Er bleven geen blokkerende bevindingen over.

De [registratie bij PR #12](https://github.com/Stephan310/SDD-leerproject/pull/12#issuecomment-8248964785) bevat de via de vervolgopdracht doorgegeven resultaten per proef en de preview. De praktijkproeven vullen de simulaties op 320, 360 en 1366 CSS-pixels met 100% en 200% tekst en de [geslaagde controles inclusief Edge op Windows](https://github.com/Stephan310/SDD-leerproject/actions/runs/52727229877) aan. De eindcommit vereist nog onafhankelijke controle en persoonlijke vrijgave door Stephan.
