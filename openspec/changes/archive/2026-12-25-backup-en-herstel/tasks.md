# Tasks

Uitvoering pas na expliciet akkoord. Gebruik uitsluitend synthetische gegevens in geïsoleerde browserprofielen.

## 1. Bestand en opslag

- [x] 1.1 Bouw de v1-lezer, veldselectie, domeincontrole en export met lokale bestandsnaam en groottecontrole.
- [x] 1.2 Maak een consistente momentopname voor huidige en oudere opslag en controleer revisie en bronwaarden opnieuw bij bevestiging.
- [x] 1.3 Voeg één transactionele vervanging toe. Ondersteun v3 bij laden, gewone mutaties en voorkeurwijzigingen. Behandel abort, conflict, revisieoverloop en onbekende uitkomst.

## 2. Bediening

- [x] 2.1 Voeg toegankelijke acties toe voor toetsenbord en aanraking met bestandskiezer, download, privacywaarschuwing en foutmeldingen.
- [x] 2.2 Bouw vergelijking, optionele kopie, annulering en expliciete bevestiging met bescherming tegen dubbel bedienen. Herstel focus en ververs de lijst na succes.
- [x] 2.3 Beschrijf handmatige overdracht, sluiten van andere tabbladen, controle van downloads en terugzetten van de vorige kopie in de handleiding.

## 3. Testplan en vrijgavecriteria

- [x] 3.1 Exporteer A met een lege rubriek, ingeklapte Werk, twee gelijknamige taken met verschillende ID's en statussen, accenten en emoji. Zet een voltooide taak handmatig vooraan. Test beide weergaven met actieve zoekfilter. Importeer over afwijkende B, heropen en exporteer C. Vergelijk A en C veld voor veld inclusief beide arrayvolgordes en ID's. Controleer ook tegen de oorspronkelijke bron en herstel daarna B uit de optionele kopie.
- [x] 3.2 Herhaal met lege lijst, alleen lege rubrieken, ontbrekend record, beide historische bronnen en v2 met afwijkende voorkeur. Controleer lokale middernacht bij afwijkende UTC-datum en voorloopnullen.
- [x] 3.3 Test elke ongeldige variant uit de specificatie afzonderlijk, ook diep geneste JSON, afgeronde decimale ID, dubbele naam na trimmen, identieke gedecodeerde sleutels en de bytegrens plus/min één. Controleer onveranderde opslag en revisie, geen scriptuitvoering of netwerkverkeer.
- [x] 3.4 Simuleer annuleren, dubbele bevestiging, geweigerde toegang, downloadfout, quota-abort na put en afsluiten voor en na complete. Vergelijk na heropening de hele toestand met oud en nieuw. Test een fout bij opnieuw tekenen na commit.
- [x] 3.5 Wijzig in tab B een omschrijving zonder aantalswijziging en afzonderlijk de voorkeur tijdens het overzicht in A. Test beide schrijfvolgordes, oude sleutels en een verouderde client. Controleer conflict en v3-voorrang.
- [x] 3.6 Draai de bestaande browsersuite volgens README en herhaal toevoegen, bewerken, voltooien, verwijderen, rubriekbeheer, inklappen, ordenen, zoeken en opslagfouten na herstel.
- [x] 3.7 Wissel bestanden in beide richtingen uit tussen Windows-laptop en Samsung Android-telefoon door de opdrachtgever na beoordeling en vóór vrijgave (iOS optioneel). Controleer offline na laden, kleine schermen, focus, bestandskiezer, terugvinden van de download en geheugen bij de grens. Leg browser, toestel, resultaat en afwijkingen vast.
- [x] 3.8 Test v3 → 9cf3421 → compatibele versie op één herkomst inclusief voorkeur en verdere bewerking.

## Testbewijs

In tests/browser.mjs dekken checkBackups en checkVersionRollback de bestandsproeven en versiewissels. De lokale Chromium-proeven gebruiken een tijdelijk profiel, echte downloads, een synthetische bestandsselectie, twee tabbladen, een tijdzoneverschil en een geëmuleerd scherm van 320 CSS-pixels. De grensproef onderschept de downloadklik. De tests simuleren geweigerde opslag, quota, een transactie-abort, een downloadfout en een renderfout. Herladen vanuit de put-callback beproeft onderbreking zonder fysieke stroomuitval.

## Praktijkacceptatie T21f

De opdrachtgever heeft de drie praktijktests op commit `06c371514f07e323d5c6ad9f84445056f1e22e39` als geslaagd beoordeeld.

- De overdracht van Windows-laptop naar Samsung Android-telefoon en terug is geslaagd.
- Annuleren en volledig herstel zijn geslaagd.
- De grensproef met 10 MiB is geslaagd.

Bij een eerste importpoging via een vanuit ChatGPT geopende link verscheen na de bestandsselectie kort een melding over onvoldoende geheugen. De pagina bleef open. Bij rechtstreeks openen in Chrome op Samsung lukte de import. De oorzaak is onbekend.

De opdrachtgever rapporteerde geen afzonderlijke resultaten voor offlinegebruik na laden, schermindeling, focus of het terugvinden van de download. iOS is niet getest en is geen vrijgavevoorwaarde.
