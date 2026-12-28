## ADDED Requirements

### Requirement: Optionele deadline bedienen
De app SHALL bij toevoegen en bewerken van open én voltooide taken een optionele geldige Gregoriaanse datum (jaar 0001–9999) en alleen daarbij een optionele lokale tijd (00.00–23.59 per minuut) aanbieden. Verleden is toegestaan. De taakregel toont de gekozen datum en eventuele tijd. Annuleren bewaart niets.

#### Scenario: Wijzigen en wissen
- **WHEN** de gebruiker A zonder deadline en B met gisteren om 09.15 toevoegt, B naar morgen wijzigt en alleen de tijd wist
- **THEN** heeft alleen B een deadline, morgen zonder tijd
- **WHEN** de gebruiker B een tijd geeft, opslaat en daarna de deadline wist en annuleert
- **THEN** blijven datum en tijd behouden
- **WHEN** de gebruiker de deadline wist en opslaat
- **THEN** verdwijnen beide waarden zonder wijziging van identiteit, omschrijving, status, rubriek of positie

#### Scenario: Ongeldige invoer
- **WHEN** iemand een losse tijd, onvolledige datum, 29 februari 2027 of 24.00 probeert te bewaren
- **THEN** blijft de lijst intact met een begrijpelijke veldmelding en corrigeerbaar concept

#### Scenario: Toegankelijk op laptop en telefoon
- **WHEN** iemand met toetsenbord of aanraking bij 360 CSS-pixels breed een deadline instelt en verwijdert
- **THEN** zijn alle acties bereikbaar zonder horizontaal scrollen, met zichtbare focus, toegankelijke veldnamen en aan het veld gekoppelde fouten

### Requirement: Actuele waarschuwingen voor de hele lijst
De app SHALL open taken met deadline elk precies eenmaal indelen. Verlopen gaat voor, daarna vandaag, morgen en anders later volgens de lokale kalender. Toon de categorie in tekst en boven de lijst compact de eerste drie aantallen inclusief nullen voor alle open taken. Voltooide taken tonen alleen hun deadline zonder waarschuwing. Herbereken bij wijzigingen, tijdgrenzen en terugkeer zodra de browser uitvoering toestaat.

#### Scenario: Telling na verwijderen
- **WHEN** de enige open taak van vandaag wordt verwijderd
- **THEN** staat vandaag op nul

### Requirement: Leesbare en consistente deadlineweergave
De app SHALL bij ‘Deadlines t/m morgen’ drie labels met aantallen tonen, breed waar mogelijk naast de titel en smal eronder. Gebruik bij open taken dezelfde labels zonder aantal. Schermlezers lezen status en aantal samen. Tekstcontrast is minstens 4,5:1.

| Status | Achtergrond | Tekst |
| --- | --- | --- |
| Verlopen | #FFE2E5 | #800F1A |
| Vandaag | #FFE8CB | #713500 |
| Morgen | #DDECFF | #153767 |

#### Scenario: Taakregels en nulwaarden
- **GIVEN** één open taak per categorie en een voltooide taak met deadline
- **WHEN** de gebruiker de lijst bekijkt
- **THEN** staan datum en eventuele tijd in donkere tekst naast het statuslabel, met regelomloop waar nodig. Later staat er als neutrale tekst zonder gekleurd label. De voltooide taak toont als deadline alleen de neutrale datum en eventuele tijd
- **WHEN** de gebruiker alle open taken afvinkt
- **THEN** blijven alle drie labels met elk nul zichtbaar en zonder kleur begrijpelijk

#### Scenario: Compacte weergave op laptop en telefoon
- **WHEN** de lijst bij standaardtekstgrootte met enkelcijferige aantallen wordt getoond
- **THEN** staan de labels bij 1366 CSS-pixels naast de titel en bij 320 en 360 CSS-pixels eronder
- **AND** is de verticale afstand tussen de laatste omschrijvingsregel en de deadline kleiner dan op cc14e15 bij dezelfde breedte en lettergrootte. De tikvlakken voor afvinken, bewerken en verwijderen blijven minstens 44 × 44 CSS-pixels
- **WHEN** de cijfers drie posities beslaan of de tekst tot 200% wordt vergroot
- **THEN** blijven titel, labels, aantallen, datum, tijd en bediening volledig leesbaar en bereikbaar zonder overlap, afkapping of horizontaal scrollen

### Requirement: Lokale tijdgrens
De app SHALL een datum zonder tijd laten verlopen bij aanvang van de volgende lokale dag. Met tijd geldt strikt na de eerste passage van het gekozen tijdstip, bij een overgeslagen tijd vanaf de kloksprong. Bij een zonewisseling gelden dezelfde kalenderwaarden in de nieuwe lokale zone.

#### Scenario: Exacte grens
- **GIVEN** A vervalt vandaag om 10.00 en B vandaag zonder tijd
- **WHEN** de lokale klok van 09.59.59,999 via 10.00.00,000 naar 10.00.00,001 gaat
- **THEN** zijn eerst beide vandaag, ook op het exacte tijdstip, daarna is alleen A verlopen
- **WHEN** de volgende dag begint
- **THEN** is ook B verlopen

#### Scenario: Zoeken, inklappen en status
- **GIVEN** gisteren A in ingeklapt Werk, vandaag B, morgen C, overmorgen D, E zonder datum en voltooide F van gisteren
- **WHEN** alleen D door zoeken zichtbaar is
- **THEN** staat bij D ‘Later’ en toont de samenvatting 1 verlopen, 1 vandaag en 1 morgen
- **WHEN** de gebruiker het filter wist, Werk opent en A afvinkt
- **THEN** blijft de datum zichtbaar en daalt verlopen naar 0
- **WHEN** A wordt heropend
- **THEN** staat er weer 1 verlopen

#### Scenario: Kalender en hervatten
- **WHEN** de app met een open concept van 31 december 2027 naar 1 januari 2028 gaat, apart actief en na slaapstand
- **THEN** verandert 1 januari van morgen naar vandaag en 2 januari van later naar morgen zonder focusverlies, opslag of ordeningswijziging
- **WHEN** op 28 februari 2028 de dag eindigt
- **THEN** wordt 29 februari vandaag en 1 maart morgen

#### Scenario: Kloksprongen in Europe/Amsterdam
- **WHEN** op 28 maart 2027 de klok van 01.59.59 naar 03.00 springt
- **THEN** gaat 02.30 van vandaag naar verlopen
- **WHEN** op 31 oktober 2027 de eerste 02.30 verstreken is en het opnieuw 02.00 wordt
- **THEN** blijft 02.30 verlopen, ook na herladen
