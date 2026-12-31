## MODIFIED Requirements

### Requirement: Taak verwijderen
De webapp SHALL de geselecteerde taak laten verwijderen zonder andere taken te wijzigen.

#### Scenario: Een van meerdere taken verwijderen
- **GIVEN** `Lezen` is voltooid en `Wandelen` is onvoltooid
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** ontbreekt `Lezen` en blijft `Wandelen` onvoltooid aanwezig

#### Scenario: Laatste taak verwijderen
- **GIVEN** de lijst bevat alleen `Lezen`
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** bevat de lijst geen taken en blijft toevoegen beschikbaar, bij een actieve selectie via ‘Alle taken’

### Requirement: Verplaatste taak zichtbaar maken en focus herstellen
Na geslaagd verplaatsen zonder zoek- of deadlinefilter SHALL de webapp een ingeklapte doelrubriek uitklappen, de verplaatste taak tonen en de toetsenbordfocus terugzetten op het potlood van die taak.

Bij een zoek- of deadlinefilter SHALL de app alleen een nog passende verplaatste taak tonen en haar potlood focussen. Valt de taak weg, dan blijven de filters bruikbaar. De opgeslagen inklapstand blijft in beide gevallen intact.

#### Scenario: Omschrijving en rubriek samen wijzigen en herstellen
- **GIVEN** er is geen zoek- of deadlinefilter, Werk bevat de voltooide taak ‘Offerte’ en de ingeklapte rubriek Kantoor bevat in eigen volgorde A (voltooid), B (open) en C (voltooid), met Open taken eerst geselecteerd
- **WHEN** de gebruiker in één bewerking de omschrijving wijzigt in ‘Offerte versturen’, Kantoor kiest en opslaat
- **THEN** klapt Kantoor open en toont die B, A, C, ‘Offerte versturen’. De verplaatste taak verschijnt uitsluitend daar, blijft voltooid, behoudt haar identiteit en haar potlood krijgt toetsenbordfocus
- **WHEN** de gebruiker de browser volledig sluit en dezelfde app in hetzelfde profiel op dezelfde origin heropent met beschikbare en niet gewiste opslag
- **THEN** staat ‘Offerte versturen’ nog steeds voltooid achteraan in haar statusgroep in de uitgeklapte rubriek Kantoor, met zichtbare volgorde B, A, C, ‘Offerte versturen’
- **WHEN** de gebruiker Eigen volgorde kiest
- **THEN** toont Kantoor A, B, C, ‘Offerte versturen’, met behoud van alle statussen

#### Scenario: Doelrubriek was verborgen
- **GIVEN** Werk bevat ‘Bel klant’ en Thuis is leeg en ingeklapt
- **WHEN** de gebruiker zoekt op ‘bel’ en via het bewerkformulier Thuis kiest en opslaat
- **THEN** verschijnt de taak met focus op het potlood in tijdelijk geopend Thuis en verdwijnt Werk
- **WHEN** de gebruiker wist
- **THEN** is Thuis ingeklapt met één taak

#### Scenario: Alleen de bronrubriek paste
- **GIVEN** ‘Bel klant’ in Werk is de enige treffer voor ‘werk’
- **WHEN** de gebruiker de taak naar Thuis verplaatst
- **THEN** verschijnen nul resultaten zonder focus op een verborgen taak en is na wissen de taak uitsluitend in Thuis terug te vinden

### Requirement: Ordeningsstand openen en afsluiten
De webapp SHALL in de kop één knop Volgorde wijzigen tonen. Bij openen en herladen zijn de sleepgrepen en stapknoppen verborgen en onbereikbaar met Tab. Bij een zoek- of deadlinefilter SHALL de ordeningsstand gesloten en ontoegankelijk zijn. Zonder zoek- of deadlinefilter verschijnen na activeren de grepen en stapknoppen bij de taken en heet de knop Klaar. Klaar verbergt de ordeningsbediening opnieuw en laat de focus bij de knop in de kop.

#### Scenario: Ordenen op een smal scherm en daarna afsluiten
- **GIVEN** Werk toont in Eigen volgorde A, B, C bij 320 CSS-pixels en de app toont alleen Volgorde wijzigen als ingang voor ordenen
- **WHEN** de gebruiker Volgorde wijzigen activeert, C boven A sleept en dan B met ↑ boven A zet
- **THEN** toont Werk C, B, A, zijn de ordeningsknoppen bedienbaar zonder horizontaal scrollen en toont de kop Klaar
- **WHEN** de gebruiker Klaar kiest en daarna herlaadt
- **THEN** toont Werk nog steeds C, B, A, zijn de grepen en stapknoppen verborgen en toont de kop Volgorde wijzigen

#### Scenario: Zoeken vanuit de ordeningsstand
- **GIVEN** Volgorde wijzigen is geactiveerd
- **WHEN** een zoekopdracht actief wordt
- **THEN** kunnen sleepgreep, stapknoppen en toetsenbord geen taak herschikken en blijft verplaatsen via bewerken mogelijk
- **WHEN** de gebruiker wist
- **THEN** kan de gebruiker Volgorde wijzigen opnieuw activeren en de volledige rubriek ordenen

### Requirement: Bewerken met toetsenbord en aanraking
De webapp SHALL Taak bewerken, het invoerveld, Opslaan en Annuleren met het toetsenbord bereikbaar maken en op een Samsung in staande stand zonder horizontaal scrollen toegankelijk en met aanraking bedienbaar maken.

#### Scenario: Bewerken zonder muis
- **WHEN** de gebruiker Taak bewerken via het toetsenbord activeert
- **THEN** krijgt het invoerveld focus en kan de gebruiker Opslaan en Annuleren met het toetsenbord bereiken en activeren
- **WHEN** de gebruiker succesvol opslaat of annuleert
- **THEN** gaat de focus terug naar Taak bewerken van dezelfde taak als die zichtbaar blijft, anders naar de actieve deadlinecategorie of bij alleen zoeken het zoekveld

#### Scenario: Bewerken op een echte Samsung in staande stand
- **GIVEN** de gebruiker opent een taak voor bewerking op een echte Samsung in staande stand
- **WHEN** het schermtoetsenbord verschijnt en de gebruiker de omschrijving wijzigt
- **THEN** blijven het veld en beide gelabelde knoppen bereikbaar zonder horizontaal scrollen

### Requirement: Bewerking annuleren
Bij Annuleren SHALL de webapp de oorspronkelijke omschrijving en gewone taakweergave herstellen zonder de taak te wijzigen of de concepttekst op te slaan.

#### Scenario: Concepttekst verwerpen
- **GIVEN** de gebruiker heeft de omschrijving ‘Lezen’ geopend en ‘Wandelen’ ingevoerd
- **WHEN** de gebruiker Annuleren activeert
- **THEN** sluit het invoerveld en blijft ‘Lezen’ bewaard en zichtbaar voor zover de actuele selectie dit toelaat

### Requirement: Voltooidstatus wisselen
De webapp SHALL de gebruiker elke taak afzonderlijk als voltooid laten markeren en weer naar onvoltooid laten terugzetten, zonder de omschrijving of andere taken te wijzigen.

#### Scenario: Voltooien
- **GIVEN** `Lezen` en `Wandelen` zijn onvoltooid
- **WHEN** de gebruiker `Lezen` als voltooid markeert
- **THEN** is `Lezen` buiten een deadlinefilter herkenbaar voltooid en verdwijnt zij bij een actief deadlinefilter uit de resultaten, blijft de omschrijving gelijk en blijft `Wandelen` onvoltooid

#### Scenario: Terugzetten
- **GIVEN** `Lezen` is voltooid
- **WHEN** de gebruiker `Lezen` terugzet naar onvoltooid
- **THEN** is `Lezen` herkenbaar onvoltooid met dezelfde omschrijving

## ADDED Requirements

### Requirement: T28a Eén deadlinecategorie kiezen
De app SHALL Verlopen, Vandaag en Morgen inclusief nul als knoppen aanbieden. Kies uitsluitend open taken met het actuele label. Een andere knop vervangt de keuze, dezelfde wist alleen de categorie. ‘Alle taken’ wist ook zoektekst en sluit zoeken. Toon de keuze in tekst en met een markering, meld naam, globaal aantal en ingedrukte toestand aan hulptechnologie. Houd focus zichtbaar en de bediende knop stabiel.

#### Scenario: Lege selectie en terugkeer
- **GIVEN** A is verlopen, B is vandaag, C is later, D heeft geen datum en E van morgen is voltooid
- **WHEN** de gebruiker via Tab en Enter Vandaag kiest en met Spatie Morgen kiest
- **THEN** verschijnt eerst B en daarna ‘Geen taken gevonden’ met actief Morgen, globale aantallen 1, 1, 0 en bereikbare knoppen
- **WHEN** de gebruiker opnieuw Morgen kiest
- **THEN** staan alle vijf taken weer in hun bestaande volgorde zonder actieve categorie

#### Scenario: Geen gedeeltelijke ordening
- **WHEN** de gebruiker tijdens handmatig ordenen Vandaag activeert
- **THEN** sluit ordenen, vervalt een onafgemaakte sleepactie en blijven slepen en stapknoppen onbereikbaar tot na wissen en opnieuw activeren
- **AND** blijft wisselen tussen Eigen volgorde en Open taken eerst mogelijk met behoud van de relatieve volgorde van treffers

### Requirement: T28a Handelen in de actuele selectie
De app SHALL de selectie bij elke geslaagde taakhandeling behouden en direct opnieuw toepassen. Bied toevoegen via zichtbare plussen, bewerken, verplaatsen, afvinken en verwijderen. Meld een opgeslagen toevoeging of bewerking buiten de selectie. Blokkeer verwijderen dat een open concept zou sluiten en blokkeer selectiebediening tijdens taak- en rubriekformulieren en lopende schrijfacties. Laat een mislukte actie de bewaarde taken ongemoeid.

#### Scenario: Toevoegen, wijzigen en afvinken
- **GIVEN** Vandaag toont A in Werk
- **WHEN** de gebruiker B zonder deadline toevoegt en daarna C voor vandaag
- **THEN** volgt bij B een melding buiten de selectie en staan daarna A en C met Vandaag 2
- **WHEN** A naar ingeklapt Thuis verhuist en daarna een deadline morgen krijgt
- **THEN** krijgt eerst het potlood in tijdelijk geopend Thuis focus, daarna verdwijnt A met melding en focus op Vandaag
- **WHEN** C wordt afgevinkt
- **THEN** staan Vandaag en het resultaat op nul en toont ‘Alle taken’ ook de voltooide C op haar eigen positie
- **AND** telt C na heropenen van de taak opnieuw mee voor Vandaag

#### Scenario: Concept bij dagwisseling
- **GIVEN** Vandaag toont alleen A zonder tijd en de gebruiker bewerkt A
- **WHEN** middernacht passeert, opslaan mislukt en de gebruiker Morgen of Alle taken probeert
- **THEN** telt Verlopen 1 en Vandaag 0, blijft het formulier afzonderlijk bereikbaar buiten de treffers met invoer, focus binnen het formulier en fout intact en blijft Vandaag actief
- **WHEN** de gebruiker annuleert
- **THEN** verdwijnt het formulier en blijft de nulmelding staan met de filters weer beschikbaar

### Requirement: T28a Selectie op de lokale klok
De app SHALL label, globale aantallen en treffers volgens dezelfde lokale tijdgrens verversen bij grenspassage, dagwisseling, klok- of zonewijziging en terugkeer zodra uitvoering mogelijk is. Behoud de categorienaam, zoektekst en lopende invoer. Verliest een rij door verversing of een actie focus doordat ze verdwijnt, focus dan de actieve categorie of bij alleen zoeken het zoekveld, tenzij een specifiekere focusregel geldt.

#### Scenario: Van morgen naar vandaag
- **GIVEN** Morgen toont A voor de volgende dag om 10.00
- **WHEN** de pagina na middernacht om 09.00 terugkeert
- **THEN** blijft Morgen actief zonder A en telt Vandaag A
- **WHEN** Vandaag actief is op 10.00.00,000 en de klok één milliseconde verder gaat
- **THEN** verdwijnt A precies bij die stap en telt alleen Verlopen A

### Requirement: T28b Laatste verwijdering bedienen
De app SHALL pas na een geslaagde individuele verwijdering een tijdelijke melding met omschrijving als tekst, rubriek, termijn en ‘Ongedaan maken’ aanbieden. Vervang een eerder aanbod volledig. Kondig de melding rustig aan zonder focus te stelen. Laat vanaf de focus na verwijderen met één Tab herstel bereikbaar zijn. Meld succes, verval en fouten ook aan hulptechnologie zonder elke seconde aan te kondigen.

#### Scenario: Focus na verwijderen
- **WHEN** een taak verdwijnt door verwijderen
- **THEN** krijgt binnen die rubriek de volgende zichtbare verwijderknop focus, anders de vorige, anders de zichtbare plus
- **AND** krijgt bij wegvallen van de rubriek de actieve categorie focus of bij alleen zoeken het zoekveld

#### Scenario: Laatste taak en focus
- **WHEN** de laatste taak zonder filters wordt verwijderd
- **THEN** blijft toevoegen bereikbaar, krijgt de plus van de bronrubriek focus en blijft herstel buiten de lege lijst beschikbaar
- **WHEN** de gebruiker via Tab en Enter herstelt
- **THEN** keert de taak eenmaal terug met focus op haar potlood
- **AND** gaat focus bij verborgen herstel naar de actieve categorie, anders het zoekveld bij zoeken of de ingeklapte rubriekkop zonder selectie

#### Scenario: Meerdere verwijderingen
- **GIVEN** A is verwijderd en de volgende zichtbare rij heeft focus op verwijderen
- **WHEN** verwijderen van B door een gewone schrijffout mislukt
- **THEN** blijft B aanwezig en behoudt A de resterende termijn
- **WHEN** B alsnog succesvol wordt verwijderd
- **THEN** krijgt alleen B een nieuwe volledige termijn en kan een oud signaal voor A geen taak herstellen of het nieuwe aanbod sluiten

### Requirement: T28b Tijd en toegankelijke bediening
De app SHALL vanaf beschikbaarheid standaard 10 seconden bieden en vooraf op de pagina een keuze voor 100 seconden bieden. Pauzeer zolang focus of aanwijzer op de melding staat. Hervat met de resterende tijd bij verlaten. Verborgen paginatijd telt door. Blokkeer herstel tijdens formulieren, beheer, back-updialogen en opslaan zonder extra pauze. Beoordeel tijd bij activering, vergrendel direct en laat een tijdige opdracht afronden.

#### Scenario: Exacte grens en dubbele bediening
- **WHEN** zonder pauze na 9.999 ms tweemaal wordt geactiveerd en opslag pas na 11 seconden slaagt
- **THEN** volgt precies één invoeging en één succesmelding
- **WHEN** in een afzonderlijke proef de eerste bediening op of na 10.000 ms komt, ook na een vertraagde timer
- **THEN** is het aanbod vervallen zonder schrijfactie en blijft de lijst bedienbaar

#### Scenario: Extra leestijd
- **WHEN** met 100 seconden gekozen na 8 seconden de knop 30 seconden focus houdt en daarna focus en aanwijzer buiten de melding zijn
- **THEN** resteren 92 seconden en blijft de knop bereikbaar met toetsenbord en aanraking

#### Scenario: Smal scherm en laptop
- **WHEN** de gebruiker bij 320, 360 en 1366 CSS-pixels en tot 200% tekstgrootte met lange tekst filtert, verwijdert en herstelt
- **THEN** blijven melding en knoppen leesbaar zonder overlap of horizontaal scrollen, met zichtbare focus, tekstcontrast minstens 4,5:1 en tikvlakken van minstens 44 × 44 CSS-pixels

### Requirement: T28c Herstel in de actuele weergave
De app SHALL na geslaagd herstel alleen de actuele selectie, tijd, inklapstanden en weergave gebruiken, alle tellingen bijwerken en verborgen herstel expliciet melden. Bij mislukking mag de app geen herstelde taak meetellen of succes melden.

#### Scenario: Drie taken vandaag
- **GIVEN** drie open taken met deadline vandaag zijn de enige taken en Vandaag is actief
- **WHEN** de gebruiker één taak verwijdert
- **THEN** zijn twee taken zichtbaar en daalt Vandaag naar twee
- **WHEN** de gebruiker binnen de termijn zonder conflict Ongedaan maken kiest
- **THEN** zijn de oorspronkelijke drie taken zichtbaar, staat Vandaag weer op drie en blijft Vandaag actief

#### Scenario: Andere selectie en verstreken tijd
- **GIVEN** alleen ‘Bel’ voor 10.00 is om 09.59.58 verwijderd uit Vandaag
- **WHEN** de gebruiker Morgen kiest, ‘mail’ zoekt en om 10.00.01 herstelt
- **THEN** blijven Morgen en ‘mail’ actief met nul treffers, telt Verlopen 1 en meldt de app verborgen herstel
- **WHEN** de gebruiker Verlopen kiest en de zoektekst wist
- **THEN** verschijnt ‘Bel’ precies eenmaal

#### Scenario: Fout of conflict na verwijderen
- **GIVEN** van drie open taken voor vandaag met ‘bel’ resteren er twee onder Vandaag en ‘bel’
- **WHEN** herstel door opslaggebrek mislukt of een ander tabblad intussen een resterende taak wijzigt
- **THEN** blijft de lokale selectie met twee laatst bevestigde treffers staan, meldt de app respectievelijk de fout of het conflict en wordt niets toegevoegd
- **AND** toont herladen de werkelijk opgeslagen taken inclusief eventuele externe wijziging zonder filters of herstelactie
