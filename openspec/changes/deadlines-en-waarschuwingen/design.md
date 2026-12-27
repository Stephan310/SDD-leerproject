# Ontwerp en beslissingen voor Stephan

## Welke klok telt?

Voorgesteld is lokale kloktijd tot op de minuut. Bij 10.00 is 10.00.00,000 nog op tijd en 10.00.00,001 te laat. Zonder tijd telt de hele dag. Bij reizen blijft 10.00 lokaal 10.00. Vergelijk geldige kalenderdelen, bepaal morgen als volgende datum en tel geen 24 uur op.

Bij een ontbrekende tijd in het voorjaar passeert de klok de grens bij de sprong. Bij een dubbele tijd in het najaar geldt de eerste passage. Voorkom dat een taak weer op tijd lijkt bij het terugzetten. Bepaal daarvoor het eerste lokale grensmoment, bij een gat het begin van de eerstvolgende geldige minuut. Een standaard datumconversie kan 02.30 naar 03.30 verschuiven en voldoet dan niet.

Bereken per taak uit één gedeeld klokmoment de grens en categorie. Zo kunnen een later overzicht en sortering dezelfde berekening gebruiken. Bewaar geen afgeleide status. Plan de eerstvolgende grens of dagwisseling, controleer ook elke minuut op klokwijzigingen en bij focus, pageshow en zichtbaar worden. Werk alleen de betrokken tekst en kleur bij.

## Wat telt mee?

Voorgesteld is altijd de hele lijst, herkenbaar aan het opschrift ‘Alle open taken’. Zo kan zoeken geen dringende taak verbergen in de telling. Zoek alleen in omschrijving en rubrieknaam. Laat zoekresultaten, rubriekkleuren, inklapstanden, aantallen en beide volgordeweergaven ongemoeid. Gebruik de bestaande formulieren en één expliciete actie om de hele deadline te wissen.

## Hoe blijven gegevens bruikbaar?

Op basis 24c1852 accepteert app/app.js in IndexedDB (takenlijst, schema 1, toestand, sleutel takenlijst) record 2 en 3. Gebruik dezelfde sleutel en vanaf de eerste geslaagde wijziging record 4, ook bij voorkeurwijziging of herstel. Zo weigert de huidige app onbekende gegevens en kan ze geen deadline stil verliezen. Geen kopie van de lijst of wijziging van het databaseschema.

- Lees eerst het record. Alleen bij afwezigheid volgt localStorage takenlijst:v2, anders takenlijst:v1 onder Niet ingedeeld, anders leeg. Laat de bronnen staan. Neem oude taken zonder deadline over.
- Voor v3 en v4 geldt initialOrder. Voor v2 gaat takenlijst:volgorde:v2 voor op initialOrder. Zonder record bij revisie nul is de oudere terugval takenlijst:volgorde. Behoud de bestaande terugval Eigen volgorde bij onbekende voorkeur. Bij tijdelijke leesweigering geen onzekere voorkeur definitief migreren. Vraag opnieuw laden vóór conversie.
- Bewaar in v4 de voorkeur en taken samen. Gebruik voor deadline hetzelfde optionele veld als in JSON v2. Controleer bronwaarden en revisie opnieuw binnen de bestaande schrijftransactie, valideer de hele opvolger en verhoog de lokale revisie één keer. Bevestig pas na voltooiing. Oude localStorage-schrijvers delen die transactie niet. Sluit oude tabbladen vóór overstap, een late oude voorkeurwijziging kan buiten v4 vallen.
- Maak vóór overstap indien mogelijk een gecontroleerde kopie. Bij fouten stop schrijven, behoud het profiel en heropen met een v4-compatibele herstelversie. Test herstel eerst in een apart profiel. Terugzetten van oude software maakt v4 niet leesbaar. Wis of verlaag het record nooit. Een oudere kopie mist latere wijzigingen en deadlines. Herstel alleen na controle en expliciete bevestiging.

## Welk bestand?

Voorgesteld is v1 zolang geen enkele taak een deadline heeft en anders v2. Eén optionele tekst per taak voorkomt lege velden en tijdzoneconversies. Oude apps weigeren v2. Blijf de bestaande strikte controle op dubbele sleutels, gehele getallen en toegestane velden gebruiken. Exporteer alleen de toegestane velden uit een opnieuw gecontroleerde momentopname.

De grens geldt voor bestanden. Extra deadlinebytes kunnen een geldige lokale lijst te groot maken voor export. Meld dit zonder afkappen. Een gebruiker kan dan geen volledige kopie downloaden. Breek herstel bij twijfel af en bewaar het profiel. Geen automatische verwijdering om ruimte te maken.
