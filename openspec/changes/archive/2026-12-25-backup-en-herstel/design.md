# Design

## Context

Op 9cf3421 opent app/app.js database takenlijst (schema 1), store toestand, sleutel takenlijst. parseState controleert recordversie 2. De volgorde van de rubriekenarray en de iteratievolgorde van de taken-Map bewaren de eigen volgorde. De zichtbare sortering kan daarvan afwijken. writeState leest en vergelijkt de verwachte revision binnen een readwrite-transactie. Bij een ontbrekend record vergelijkt het ook de oorspronkelijke bronwaarden.

loadTasks leest alleen bij afwezigheid van het record eerst localStorage takenlijst:v2 en anders takenlijst:v1 (taken naar niet-ingedeeld, revisie 0). loadTaskOrder geeft takenlijst:volgorde:v2 voorrang boven initialOrder, met terugval op takenlijst:volgorde bij een geïmporteerde revisie 0 zonder record. Een leesfout kan Eigen volgorde tonen. De voorkeur wijzigen verhoogt nu geen revisie.

## Goals / Non-Goals

Eén volledige toestand na heropenen, ook bij onderbreking. Beperk de opslagaanpassing tot wat herstel vereist. Behoud identificaties voor latere overdracht. Een lokale revisie heeft geen betekenis op een ander apparaat. Geen synchronisatieprotocol of extra infrastructuur.

## Decisions

### Bestand en invoer

Gebruik uitsluitend de velden uit de v1-specificatie. Bouw nieuwe objecten via een expliciete veldselectie. Lees lokaal met strikte UTF-8-decodering. Controleer vóór objectconstructie met een begrensde JSON-tokenlezer de vaste nesting en dubbele gedecodeerde sleutels (JSON.parse alleen verliest die informatie). Lees de versie en ID’s als gehele getallen zonder decimaalteken of exponent om afronding uit te sluiten. Valideer daarna structuur en domein volgens parseState, inclusief alle relaties. Gebruik tekstnodes, vaste kleurmapping en veilige ID-verwijzingen zonder interpolatie in selectors of HTML. Geen bestandsinhoud in logging of foutmeldingen.

Gebruik voor v1 de goedgekeurde limiet van 10 MiB om mobiel geheugengebruik te beperken. Meet uitsluitend bij bestandsacties. Controleer File.size vóór lezen en de werkelijke UTF-8-exportomvang vóór downloaden. Breek bij overschrijding af zonder afkappen. Toets deze grens op echte toestellen.

### Consistente momentopname

Wacht lopende schrijfacties af. Vraag open bewerkingen eerst af te ronden of te annuleren. Lees de volledige opgeslagen toestand opnieuw, los de voorkeur op en vergelijk met de geladen revisie en bronwaarden. Blokkeer bij onleesbare bronnen of conflict. Bewaar voor het overzicht een onveranderlijke huidige en inkomende kopie. De optionele download gebruikt exact de huidige kopie. Laat geen lokale mutatie of tweede bevestiging toe zolang herstel loopt.

### Eén beslissende schrijfactie

IndexedDB en localStorage delen geen transactie. Twee writes met compensatie laten bij een crash of mislukte compensatie een gemengde toestand toe. Gebruik daarom vanaf het eerste bevestigde herstel recordversie 3 in dezelfde store en sleutel. Veld initialOrder bevat dan de actuele voorkeur. Alle lees- en schrijfpaden respecteren v3, negeren oude sleutels en bewaren ook latere voorkeurwijzigingen via dezelfde revisiecontrole. Laat v2 en oude bronnen tot herstel ongemoeid. Een oude client weigert v3 via parseState en kan het record daardoor niet terugschrijven.

1. Na bevestiging herlees binnen één readwrite-transactie versie en revisie (ook afwezigheid). Vergelijk bij oude opslag ook alle relevante ruwe waarden inclusief ontbrekende sleutels en voorkeur. Bij verschil afbreken en opnieuw laten laden en beoordelen.
2. Schrijf één gevalideerd v3-record met de lokale bronrevisie plus één, ook voor een lege lijst. Breek af bij onveilige ophoging. Geen clear, localStorage-write of extern wachten binnen de transactie.
3. Pas na complete de weergave opnieuw opbouwen als bij openen. Bij abort blijft de vorige toestand geldig. Bij onzekere uitkomst of renderfout mutaties blokkeren en het record opnieuw lezen vóór verdere actie. Nooit blind terugschrijven.

## Risks / Trade-offs

- Een concurrerende IndexedDB-write wordt geserialiseerd. Een oude voorkeurwrite na de laatste localStorage-controle kan technisch niet worden uitgesloten. Waarschuw vooraf andere tabbladen te sluiten. Vanaf de commit heeft v3 voorrang, ook bij latere oude writes. Een eerder geopend tabblad kan verouderde gegevens tonen tot herladen.
- Bij ruimtegebrek kan ook een vervanging tijdelijk extra ruimte vergen. Meld de fout, laat ruimte vrijmaken en opnieuw beginnen zonder de lijst te wissen. Browseropslag kan worden verwijderd. Achtergebleven historische waarden kunnen bij afzonderlijk verlies van IndexedDB weer zichtbaar worden. Alleen een apart bewaard bestand biedt dan een herstelroute.
- Een downloadverzoek bewijst geen geslaagde opslag. Vraag de kopie te controleren. Een geldig bestand kan gemanipuleerd zijn. Gebruik vertrouwde bestanden en bewaar ze privé. Na onbedoeld bevestigd herstel kan de gebruiker de vooraf gemaakte kopie via dezelfde procedure terugzetten. Zonder kopie is er geen gegarandeerde terugweg. Voor terugkeer naar oude software is eerst een v3-compatibele lezer nodig.

## Softwareherstel en vrijgave

Bewaar de geteste v3-compatibele app van deze wijziging als herstelbasis. Stop bij publicatieproblemen verdere uitrol. Een tijdelijke terugzetting naar 9cf3421 blokkeert v3 via parseState zonder de database te wissen. Adviseer gebruikers niets te wissen of opnieuw in te voeren. Corrigeer de fout vooruit op de compatibele basis, herhaal de versiewisseltest en lever na beoordeling op exact dezelfde herkomst. Controleer na opnieuw openen inhoud en voorkeur en maak een kopie. Geen downgrade van records. Dit beschermt tegen incompatibele software, niet tegen al gewiste browsergegevens.

Na onafhankelijke beoordeling test de opdrachtgever fysiek op Windows-laptop en Samsung Android vóór vrijgave. iOS is optioneel en onbewezen.
