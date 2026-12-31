## ADDED Requirements

### Requirement: T28a en T28b Tijdelijke toestand per pagina
De app SHALL deadlinekeuze, tijdelijke zichtbaarheid, termijnkeuze en herstelgegevens uitsluitend op de huidige pagina houden. Filteren, tijdverloop en vervallen schrijven niets. Na herladen of opnieuw openen gelden de opgeslagen lijst en voorkeur zonder filters, met standaardtermijn en zonder herstelactie.

#### Scenario: Gescheiden pagina’s
- **WHEN** de gebruiker onder Vandaag verwijdert en na succes een tweede tab opent
- **THEN** ziet die tab de lijst zonder die taak, zonder filter en zonder herstelknop
- **WHEN** de eerste tab herlaadt
- **THEN** geldt daar hetzelfde en zijn opgeslagen inklapstanden intact

### Requirement: T28b Eén taak ondeelbaar terugplaatsen
De app SHALL uitsluitend de verwijderde taak met dezelfde vrije identiteit, exacte omschrijving, voltooidstatus, deadline of afwezigheid daarvan en oorspronkelijke rubriek-ID in de actuele geldige lijst invoegen. Reserveer de taak-ID lokaal tijdens het aanbod. Behoud alle overige gegevens, relatieve volgorde, voorkeur en bestaande broncontroles. Meld succes pas na volledige lokale opslag met één revisiestap.

#### Scenario: Gelijke namen en gewijzigde rubriek
- **GIVEN** Werk bevat open 7 en voltooide 8, beide ‘Bel’, alleen 8 heeft deadline 2027-04-03T08:05
- **WHEN** de gebruiker 8 verwijdert, Werk hernoemt, 7 wijzigt en 8 tijdig herstelt
- **THEN** bevat dezelfde hernoemde rubriek de gewijzigde 7 en eenmaal de oorspronkelijke voltooide 8 met exacte deadline, ook na heropenen
- **AND** telt 8 in geen enkele deadlinecategorie

#### Scenario: Vrijgekomen nummer
- **WHEN** de gebruiker de enige taak 1 zonder deadline verwijdert, een taak toevoegt en 1 herstelt
- **THEN** heeft de nieuwe taak een andere identiteit en is 1 zonder deadline terug

### Requirement: T28b Positie in de eigen volgorde
De app SHALL de oorspronkelijke directe buren binnen de rubriek gebruiken, inclusief verborgen en voltooide taken. Plaats vóór de nog aanwezige opvolger als de voorganger ontbreekt of eerder staat, anders na de enige resterende voorganger. Bij omgekeerde buren of geen resterende buren komt de taak achteraan. Meld die terugval. Gebruik daarna de gekozen weergave.

#### Scenario: Andere volgorde na verwijdering van B uit A B C
- **WHEN** de actuele eigen volgorde na lokale wijzigingen A D C, D C, A D, C A of D is en de gebruiker B herstelt
- **THEN** wordt de eigen volgorde respectievelijk A D B C, D B C, A B D, C A B of D B
- **AND** blijft bij Open taken eerst een voltooide B in de voltooide groep

### Requirement: T28b Onveilig herstel weigeren
De app SHALL bij een bezette identiteit, verdwenen bronrubriek, ongeldige of ontbrekende opslagbron, vastgestelde bronwijziging of afwijkende revisie herstel weigeren en het aanbod intrekken. Meld de reden en bij veroudering de noodzaak te herladen. Geef geen overschrijfoptie. Bij een gewone afgebroken schrijfactie blijft alleen de resterende termijn voor opnieuw proberen.

#### Scenario: Verwijderde rubriek
- **WHEN** de gebruiker na verwijdering van A de bronrubriek verwijdert en een gelijknamige aanmaakt
- **THEN** vervalt herstel van A met uitleg, zonder heraanmaak of verplaatsing van A naar Niet ingedeeld

#### Scenario: Andere tab schrijft
- **GIVEN** verwijdering van B is bevestigd op revisie 8
- **WHEN** een tweede tab vanaf 8 een wijziging vastlegt op 9 en de eerste herstel probeert
- **THEN** blijft 9 volledig intact en meldt de eerste tab een conflict, ook als alleen de voorkeur is gewijzigd
- **WHEN** in een afzonderlijke proef herstel vanaf 8 eerst slaagt
- **THEN** kan de tweede tab met een gewone verouderde schrijfactie vanaf 8 de herstelde taak op 9 niet verdringen

#### Scenario: Identiteit bezet of lezen onmogelijk
- **WHEN** de controles bij herstel een reeds aanwezige taak met dezelfde ID of onleesbare lijst vinden
- **THEN** wordt niets geschreven of gedupliceerd en blijft bij onleesbaarheid elke mutatie geblokkeerd

#### Scenario: Opslag afgebroken
- **WHEN** herstel bij revisie 8 wegens ruimtegebrek afbreekt
- **THEN** blijven taak en succesmelding afwezig en blijft revisie 8 intact met zichtbare opslagfout
- **WHEN** binnen de resterende tijd opnieuw proberen slaagt
- **THEN** bestaat de taak eenmaal op revisie 9 en kan dezelfde actie niet opnieuw worden gebruikt
