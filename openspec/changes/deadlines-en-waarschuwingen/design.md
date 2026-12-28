# Ontwerp en beslissingen voor Stephan

## Welke klok telt?

Voorgesteld is lokale kloktijd tot op de minuut. Bij 10.00 is 10.00.00,000 nog op tijd en 10.00.00,001 te laat. Zonder tijd telt de hele dag. Bij reizen blijft 10.00 lokaal 10.00. Vergelijk geldige kalenderdelen, bepaal morgen als volgende datum en tel geen 24 uur op.

Bij een ontbrekende tijd in het voorjaar passeert de klok de grens bij de sprong. Bij een dubbele tijd in het najaar geldt de eerste passage. Voorkom dat een taak weer op tijd lijkt bij het terugzetten. Bepaal daarvoor het eerste lokale grensmoment, bij een gat het begin van de eerstvolgende geldige minuut. Een standaard datumconversie kan 02.30 naar 03.30 verschuiven en voldoet dan niet.

Bereken per taak uit één gedeeld klokmoment de grens en categorie. Zo kunnen een later overzicht en sortering dezelfde berekening gebruiken. Bewaar geen afgeleide status. Plan de eerstvolgende grens of dagwisseling, controleer ook elke minuut op klokwijzigingen en bij focus, pageshow en zichtbaar worden. Werk alleen de betrokken tekst en kleur bij.

## Wat telt mee?

Tel altijd over de hele lijst. Gebruik voor de samenvatting en de taakregels één gedeelde opmaak per status volgens [takenbeheer](specs/takenbeheer/spec.md). Laat labels als geheel omlopen bij ruimtegebrek. Zo kan zoeken geen dringende taak verbergen in de telling. Zoek alleen in omschrijving en rubrieknaam. Laat zoekresultaten, rubriekkleuren, inklapstanden, aantallen en beide volgordeweergaven ongemoeid. Gebruik de bestaande formulieren en één expliciete actie om de hele deadline te wissen.

## Hoe blijven gegevens bruikbaar?

Op basis 24c1852 accepteert app/app.js in IndexedDB (takenlijst, schema 1, toestand, sleutel takenlijst) record 2 en 3. Gebruik dezelfde sleutel en vanaf de eerste geslaagde wijziging record 4, ook bij voorkeurwijziging of herstel. Zo weigert de huidige app onbekende gegevens en kan ze geen deadline stil verliezen. Geen kopie van de lijst of wijziging van het databaseschema.

- Lees eerst het record. Alleen bij afwezigheid volgt localStorage takenlijst:v2, anders takenlijst:v1 onder Niet ingedeeld, anders leeg. Laat de bronnen staan. Neem oude taken zonder deadline over.
- Voor v3 en afgeronde v4 geldt uitsluitend initialOrder. Bij v2 gaat takenlijst:volgorde:v2 voor. Alleen als die sleutel ontbreekt, geldt initialOrder of, zonder databaserecord bij revisie nul, takenlijst:volgorde. Een leesbare onbekende keuze betekent Eigen volgorde.
- Controleer lijstbron en revisie in de schrijftransactie, valideer de hele opvolger en verhoog de lokale revisie één keer. Bevestig pas na voltooiing. Gebruik voor deadline hetzelfde optionele veld als in JSON v2.
- Maak vóór overstap indien mogelijk een gecontroleerde kopie. Bij fouten stop schrijven, behoud het profiel en heropen met een v4-compatibele herstelversie. Test herstel eerst in een apart profiel. Terugzetten van oude software maakt v4 niet leesbaar. Wis of verlaag het record nooit. Een oudere kopie mist latere wijzigingen en deadlines. Herstel alleen na controle en expliciete bevestiging.

## Als alleen de oude voorkeur onleesbaar is

De eis ‘Volgordevoorkeur lokaal bewaren’ en tests/browser.mjs (1186–1201 en 2032–2046 op 24c1852) vereisen stille terugval én werkende taken. Verplicht herladen zou dit blokkeren. De terugval definitief opslaan zou Open taken eerst kunnen verdringen.

Voorgesteld is één tijdelijk optioneel veld in record 4. Bij leesweigering bewaart orderSource de oorspronkelijke terugvalroute (initialOrder of oude sleutel). Behoud de oorspronkelijke initialOrder. Zo verandert de bronkeuze niet wanneer de revisie stijgt. Alleen deze twee routes zijn geldig. Het veld komt nooit in JSON. Ook een fout bij hercontrole mag een lijstwijziging zo laten doorgaan zolang alle lijstbronnen en de revisie kloppen. Een vastgestelde bronwijziging blijft een conflict.

Probeer bij openen en vóór iedere schrijfactie opnieuw te lezen. Toon bij herstel de gevonden voorkeur, leg die bij de eerstvolgende geslaagde schrijfactie vast en verwijder tegelijk orderSource. Een bewuste nieuwe keuze mag ook bij leesweigering de onbekende voorkeur vervangen. Controleer steeds de revisie. Export en herstel vereisen een betrouwbare huidige voorkeur en hercontrole van de bronnen, ook bij bevestiging.

**Beslispunt voor Stephan.** De bestaande functionele eis blijft intact. Accepteer wel de tijdelijke afhankelijkheid van de oude sleutel. Een tabblad van 24c1852 controleert vóór lijstschrijven het record en weigert v4, maar kan vanuit v2 nog rechtstreeks de oude voorkeur schrijven. Zolang die nooit gelezen kon worden, is de laatste waarde bij herstel bepalend. Een eerdere onbekende waarde is dan niet reconstrueerbaar. Sluit oude tabbladen vóór overstap. Na vastlegging in v4 hebben oude sleutels geen invloed meer.

## Welk bestand?

Voorgesteld is v1 zolang geen enkele taak een deadline heeft en anders v2. Eén optionele tekst per taak voorkomt lege velden en tijdzoneconversies. Oude apps weigeren v2. Blijf de bestaande strikte controle op dubbele sleutels, gehele getallen en toegestane velden gebruiken. Exporteer alleen de toegestane velden uit een opnieuw gecontroleerde momentopname.

De grens geldt voor bestanden. Extra deadlinebytes kunnen een geldige lokale lijst te groot maken voor export. Meld dit zonder afkappen. Een gebruiker kan dan geen volledige kopie downloaden. Breek herstel bij twijfel af en bewaar het profiel. Geen automatische verwijdering om ruimte te maken.
