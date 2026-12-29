# Design

## Context

Op f38c2b8 bepaalt refreshDeadlines de labels en totaaltellingen. renderTasks bouwt de lijst opnieuw op en gebruikt zoektekst ook om ordening en inklappen te sturen. Bij toevoegen en verplaatsen bepaalt die tekst of de opgeslagen doelrubriek opent. De verwijderknop gebruikt saveState. writeState leest en valideert binnen een IndexedDB-schrijftransactie en bevestigt via oncomplete. De back-uproute kan de hele lijst vervangen.

## Goals / Non-Goals

Een tijdelijke selectie en een tijdelijke herstelactie moeten samenwerken met die bestaande regels. De vijf delta’s bepalen het waarneembare gedrag. Geen geschiedenis van wijzigingen, synchronisatiedienst, uitbreiding van het gegevensmodel of automatische terugzetting.

## Decisions

### T28a Eén selectie berekenen

De categorieën sluiten elkaar uit. Eén optionele categorie voorkomt extra bediening voor combinaties. Maak de drie bestaande labels stabiele knoppen met aria-pressed, zichtbare rand en tekstuele actieve keuze. Laat ‘Alle taken’ bij een selectie beschikbaar, ook bij nul. Houd de bestaande samenvattingstekst, kleuren en omslagpunten intact. Plaats aanvullende tekst en acties erbuiten.

1. Neem één lokaal klokmoment en leid met de bestaande expiry en lokale kalender voor alle opgeslagen taken labels, drie totalen en de volgende grens af. Hergebruik grenswekker, minuutcontrole, focus, pageshow en zichtbaar worden. Geen sortering op deadline.
2. Selecteer in bestaande volgorde op label én de bestaande woordtest. Gebruik de doorsnede voor koppen, rubriektellingen en één resultaatmelding. Zonder selectie gelden de normale lege lijst en inklapstanden. In beheer blijft de hele indeling beschikbaar.
3. Gebruik dezelfde selectievlag bij ordenen, verplaatsen, toevoegen en focusherstel. Behoud gewone weergavekeuze en ingestelde inklapstanden. Annuleer slepen bij filteren. Laat een lopende opslag eerst afronden.
4. Werk bij kloksignalen alleen gewijzigde resultaten en tellers bij. Bewaar bestaande formulierelementen inclusief invoermethode, cursor, validatie en conflictkeuze. Houd het formulier bij het wegvallen van de laatste treffer apart van de getelde rijen en koppen. Herbereken bij afronden. Blokkeer ook verwijderen dat een open concept zou sluiten.

### T28b Eén tijdelijk aanbod

Tien seconden is kort maar bruikbaar voor een direct opgemerkte vergissing. Aankondiging, motorische bediening of een schermtoetsenbord kunnen die tijd opsouperen. Bied daarom vóór verwijderen een compacte, gelabelde keuze 10 of 100 seconden voor volgende acties, zonder blijvende instelling. Toets dit op de echte telefoon en met schermlezer. Maak de termijn en pauze zichtbaar. Een vaste korte termijn zonder aanpassing is onvoldoende.

- Leg in de verwijdertransactie een losse kopie van de gevonden taak en beide buur-ID’s binnen de eigen rubriek vast. Publiceer na commit één aanbod met unieke generatie en starttijd. Laat een mislukte verwijdering het oude aanbod ongemoeid tenzij de bron onveilig blijkt. Reserveer de ID ook in de lus die vanaf nextTaskId een vrij nummer zoekt.
- Gebruik verstreken monotone tijd, exclusief pauzes in een zichtbare pagina. Controleer bij terugkeer ook verstreken achtergrondtijd inclusief slaap, zonder dubbel te tellen. Behandel onbetrouwbare tijd bij hervatten conservatief als vervallen. Een timer ruimt op. Controleer ook vóór pauzeren en activeren zodat vertraagde events niets doen herleven. Verwijder verwijzingen bij verbruik, vervanging, verval en pagina-afsluiting. Laat oude callbacks uitsluitend hun eigen generatie bedienen.
- Plaats een rustige statusregio en een echte knop in de leesvolgorde direct na het focusdoel, buiten verdwijnende rijen waar nodig. Na verwijderen krijgt de volgende zichtbare verwijderknop in de rubriek focus, anders de vorige, dan de zichtbare plus, actieve categorie of het zoekveld. Gebruik geen positieve tabindex. Houd de melding zichtbaar met gereserveerde ruimte en laat lange tekst afbreken. Voorkom verspringen onder de vinger. Toon omschrijving via tekstinhoud. Herstel bij wegvallen van een gefocuste knop de laatst bruikbare focus. Laat fouten leesbaar na verval.
- Vergrendel aanbod en schrijfacties synchroon vóór asynchroon werk. Geen wachtrij van klikken. Bij gewone schrijffout ontgrendelen binnen de oorspronkelijke termijn. Bij definitieve weigering reden melden en aanbod opruimen. Na bevestigde opslag met mislukte schermverversing opnieuw laden en de opgeslagen toestand controleren. Geen tweede schrijfopdracht.

### T28b Actuele lijst als enige schrijfbron

Voer herstel uit als gewone wijziging via saveState en writeState. Gebruik nooit het argument voor volledige back-upvervanging. Neem alleen eigen succesvolle vervolgtransacties mee via de bijgewerkte lokale revisie. Trek het aanbod in bij importsucces, bronverlies, verwijdering van de rubriek of een ontdekt extern conflict, ook vóór het overnemen van een externe revisie bij taakbewerking. Hernoemen, kleur, inklappen en verplaatsen van dezelfde rubriek zijn veilig. Een gelijknamige nieuwe rubriek is een andere bestemming.

Controleer in dezelfde readwrite-transactie recordaanwezigheid, geldigheid, verwachte revisie, bestaande voorkeurbron, vrije taak-ID en bestaande rubriek-ID. Gebruik geen terugval op oude data bij verdwenen record. Bij een afwijking volgt geen put. Geen automatische samenvoeging van tabbladen, ook bij ogenschijnlijk onafhankelijke wijzigingen. Een andere tab kan de hele lijst hebben geïmporteerd. De bestaande expliciete conflictkeuze voor taakbewerking blijft uitsluitend voor die bewerking gelden.

Bouw de geordende Map uit de juist gelezen taken met één extra item volgens de buurregel in lokale-taakopslag. Een oude index kan na herschikken naar een andere plek wijzen. Gebruik bij achteraan invoegen het einde van de rubriek. Behoud de relatieve volgorde van alle andere items. Valideer de hele opvolger en schrijf één record v4 met revisie +1. De fysieke schrijfoperatie omvat het record, de inhoudelijke wijziging alleen de invoeging en het reguliere revisie- en voorkeurbeheer.

De bestaande IndexedDB-versie 1, sleutel en leesroutes voor oude lijsten blijven voldoen. Na verwijderen bestaat al een v4-record. JSON v1 zonder deadlines en v2 met deadlines bevatten alle duurzame taakvelden. Tijdelijke gegevens horen in geen van beide. Export behoudt de limiet van 10 MiB. De revisiecontrole beschermt normale app-schrijvers. Manipulatie buiten de app met hergebruik van dezelfde revisie is daarmee niet volledig detecteerbaar.

### T28c Onafhankelijke testreferentie

Gebruik uitsluitend synthetische fixtures in geïsoleerde profielen. Leg onderstaande verwachte waarden letterlijk vast vóór bouw. Bereken ze niet met productiehelpers. Laat ChatGPT ze afzonderlijk narekenen. Vergelijk scherm, focus, toegankelijke namen, volledige ruwe opslag en export na elke stap en na heropenen. Elke proef begint opnieuw tenzij anders vermeld.

Op 3 april 2027, 09.00 in Europe/Amsterdam, bevat Werk in eigen volgorde 7 ‘Bel’, 8 ‘Bel’, 9 ‘Mail’, alle open met datum 3 april zonder tijd. Thuis is leeg. Revisie 20, v4, Eigen volgorde. Getallen zijn Verlopen / Vandaag / Morgen.

| Proef | Verwachte uitkomst |
| --- | --- |
| Vandaag, verwijder 8, herstel | 7 8 9 → 7 9 → 7 8 9. Vandaag 3 → 2 → 3. Revisies 20 → 21 → 22 |
| Idem met ‘bel’ | Zichtbaar 7 8 → 7 → 7 8. Globale aantallen identiek aan de eerste proef |
| Verwijder 8, wijzig 9 naar ‘Post’, herstel 8 | Revisie 23, 7 8 9 met ‘Post’ op 9. Geen ander veld gewijzigd |
| Verwijder 8, tweede tab leest 21 en voltooit 9, eerste probeert herstel | Conflict. Op schijf 22 met open 7 en voltooide 9, geen 8. Na laden 0 / 1 / 0 |
| Afbreken vóór commit van herstel | Revisie 21 met 7 9, 0 / 2 / 0. Na bevestigde commit en direct sluiten juist 22 met 7 8 9 |
| Verwijder 8 om 23.59.58, herstel om 00.00.01 | Vandaag blijft actief met nul treffers, 3 / 0 / 0, alle datums nog 3 april |

## Risks / Trade-offs

- Herstel kan verlopen tijdens beheer of invoer. Toon dit vooraf en laat de gebruiker de termijn verlengen. Een verwijdering is direct duurzaam. Sluiten of herladen maakt herstel uit geheugen onmogelijk.
- Test naast de tabel alle deltascenario’s, beide tabvolgordes, quota, leesweigering, oude voorkeurbron, afgebroken import, tijdsprongen en versieovergangen. Controleer ook dat een oud tabblad geen ongeziene wijzigingen overschrijft. Behoud de bestaande tests in checkSearch, checkDeadlines, checkTaskOrderingConflicts en checkBackups.
- **Herstelplan bij een defect** — Stop verdere schrijfacties en uitrol, bewaar profiel en sitegegevens. Maak zo mogelijk een gecontroleerde actuele export. Vergelijk de ruwe toestand en laatste betrouwbare kopie in een apart profiel. Laat bij onverklaard verlies eerst deskundig beoordelen. Test de v4-compatibele basis f38c2b8 of een gecorrigeerde versie met de regressies en versiewissel. Hervat pas na beoordeling en persoonlijke vrijgave op dezelfde origin. Heropen en vergelijk ID’s, volgorde, deadlines, voorkeur en export. Een softwareterugkeer brengt verwijderde taken niet terug. Volledige gegevensvervanging kan latere wijzigingen kosten en vereist afzonderlijke expliciete toestemming. Nooit opslag wissen of automatisch een kopie terugzetten.
