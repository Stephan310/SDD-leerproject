# Design

## Context

De app is statische HTML, CSS en JavaScript onder `app/`. De vorige appversie bewaart taken als array in `takenlijst:v1` en fase 1 bewaarde rubrieken en taken in `takenlijst:v2`. De arrayvolgorde is de invoegvolgorde. De taakbewerking houdt één concept op taak-ID bij. De browsertests gebruiken een tijdelijk Edge-profiel, smalle aanraakemulatie, gesimuleerde opslagfouten en volledige browserherstarts.

## Goals / Non-Goals

**Goals.** Behoud één bron voor taakidentiteit en status. Scheid dagelijks gebruik van beheer en voorkom dat taken bij een opslagfout hun rubriek of gegevens verliezen.

**Non-Goals.** Synchronisatie tussen apparaten, gedeelde rubrieken en geneste rubrieken vallen buiten dit voorstel.

## Decisions

- **Gegevensmodel voor beoordeling.** Gebruik stabiele rubriek-ID’s, een vaste ID voor Niet ingedeeld en één rubriekverwijzing per taak. Bewaar rubriekvolgorde los van de volgorde van taken. Leid leden, aantallen en zichtbare taakvolgorde af uit de opgeslagen toestand. Zo kan een naam of kleur wijzigen zonder taakrecords opnieuw te koppelen. Elke verwijzing moet naar een bestaande rubriek of naar de vaste rubriek wijzen.
- **Invoegvolgorde per rubriek.** Voeg een verplaatste taak achteraan toe in de invoegvolgorde van de doelrubriek. Bij het verwijderen van een rubriek komt de hele reeks taken achter de bestaande taken van Niet ingedeeld, in de invoegvolgorde van de verwijderde rubriek. In Open taken eerst groepeert de weergave vervolgens op status met behoud van die invoegvolgorde binnen de groepen. Een wijziging van alleen de omschrijving behoudt de positie.
- **Goedgekeurde opslagtechniek.** Bewaar taken, taakindeling, rubrieken, kleuren, rubriekvolgorde en inklapstatus in één versiegebonden IndexedDB-record. Lees bij elke mutatie de actuele toestand in één schrijftransactie, controleer de verwachte revisie, pas de wijziging toe op de gelezen lijst en schrijf het resultaat als geheel terug. Bevestig succes en werk de actieve toestand pas bij na het `complete`-event van de transactie. Bij afbreken blijft de eerdere toestand intact. Zo ziet een volgende schrijver de gecommitteerde toestand van de eerste. Deze grens omvat ook het terugplaatsen van taken bij het verwijderen van een rubriek. De onafhankelijke volgordevoorkeur blijft onder haar eigen sleutel met het bestaande foutgedrag. [IndexedDB-transactiespecificatie](https://w3c.github.io/IndexedDB/#transaction-scheduling)
- **Revisieconflict.** Een tabblad met een verouderde revisie toont bij opslaan een melding en behoudt de invoer. De latere taakbewerking met conflictkeuze toont actuele tekst en concept nadat de transactie is afgelopen. Bij **Opgeslagen tekst behouden** vervalt het concept zonder schrijfactie. Bij **Eigen concept opslaan** controleert een nieuwe schrijftransactie opnieuw de getoonde revisie. Bij een gewijzigde revisie verschijnt het bijgewerkte conflict. Een concurrerende verwijdering mag de taak niet opnieuw aanmaken.
- **Dagelijkse weergave en beheer.** Gebruik een afzonderlijke beheerstand. Houd de plusknop los van de in- en uitklapknop, zodat beide een eigen toegankelijke naam en focus hebben. Gebruik bij de inklapknop een programmatisch herkenbare toestand. Geef de aantallen tekstnamen voor hulptechnologie. Laat koppen en lange tekst afbreken en bediening naar een volgende regel lopen. Kleur is een accent. De gekozen kleur en sorteerpositie moeten ook zonder kleur herkenbaar zijn.
- **Beginstand en annuleren.** Nieuwe rubrieken beginnen uitgeklapt. Niet ingedeeld begint met een grijs kleuraccent dat via hetzelfde palet kan worden gewijzigd. Onthoud bij het openen van een toevoegformulier de eerdere inklapstand. Bij Annuleren herstel je die stand, zodat een alleen voor het formulier geopende rubriek weer inklapt.
- **Eén open formulier.** Houd bij welk taak- of rubriekformulier actief is en bewaar de conceptwaarden zolang het openstaat. Blokkeer het openen van andere formulieren, het openen van Rubrieken beheren en het inklappen van de rubriek van een open taakformulier. De gebruiker kan eerst afronden of annuleren. Bij een invoer- of opslagfout blijft het formulier actief.
- **Herschikken en focus.** Naast verslepen zijn knoppen Omhoog en Omlaag een voorstel voor toetsenbord en aanraking. Kondig de nieuwe positie aan en behoud focus op de verplaatste rubriek. Behoud de bestaande taakbewerking per taak-ID. Het bewerkformulier moet ook uitsluitend een gewijzigde rubriek kunnen opslaan.
- **Verplaatsen en focus.** Neem een eventuele nieuwe omschrijving, de doelrubriek, de nieuwe invoegpositie en het uitklappen van de doelrubriek op in dezelfde kandidaat-toestand. Toon de taak na geslaagde opslag in de uitgeklapte doelrubriek en focus haar potlood via de stabiele taak-ID. Bij een schrijffout blijven bron, doel en focusdoel van de bewaarde toestand ongewijzigd en blijft het formulier beschikbaar voor correctie of opnieuw proberen.

## Risks / Trade-offs

- **Mislukte laad- of schrijfactie.** Toon de bestaande soort laad- of opslagmelding. Houd bij lezen de ruwe waarde intact en blokkeer mutaties. Bij schrijven blijven rubrieken, taken, aantallen en volgorde in de laatst bewaarde toestand. Laat correctie of opnieuw proberen toe met behoud van formulierinvoer.
- **Verkleinde taakregels.** Controleer lange tekst, tellers en actieknoppen met 320 CSS-pixels en ook op de echte Samsung met geopend schermtoetsenbord. De precieze kleurtinten en afstanden kunnen tijdens visuele beoordeling worden gekozen binnen het palet van acht kleuren.

## Migration Plan

Lees eerst IndexedDB. Als daar geen record is, neem geldige fase-1-gegevens uit `takenlijst:v2` over, inclusief rubrieken, posities, statussen en inklapstand. Ontbreekt ook die sleutel, projecteer dan de gevalideerde array uit `takenlijst:v1` in het geheugen op Niet ingedeeld in de oorspronkelijke volgorde. Leg de overgenomen toestand en de eerste wijziging samen vast in de eerste geslaagde schrijftransactie. Laat beide localStorage-lijsten intact. Daarna is het IndexedDB-record leidend, ook als het een lege takenlijst bevat. Bij een leesfout of onleesbaar record blokkeert de app mutaties. Terugval op een oudere lijst kan recentere gegevens verbergen.

Bij tijdelijk terugzetten op hetzelfde webadres en in hetzelfde browserprofiel gebruikt de vorige versie haar eigen oude sleutel. Die versie mag haar lijst wijzigen. Zodra de rubriekenversie terugkeert en er een nieuwe toestand is opgeslagen, leest zij daaruit haar eigen taken en indeling. Er vindt geen automatische samenvoeging plaats. Test beide versies achtereenvolgens op één testadres met één tijdelijk profiel en houd de browseropslag tussen de versiewissels intact.
