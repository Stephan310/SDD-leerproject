# Spec Delta

## ADDED Requirements

### Requirement: Zoektoestand tot de pagina beperken
De webapp SHALL zoektekst en tijdelijke zichtbaarheid uitsluitend op de geopende pagina gebruiken. Zoeken zelf schrijft niets. Gewone wijzigingen blijven volgens de bestaande opslagregels werken zonder zoekgegevens of tijdelijk geopende standen mee te bewaren. Na herladen en heropenen start de app ongefilterd met verborgen zoekveld.

#### Scenario: Zoeken zonder gegevenswijziging
- **GIVEN** Werk is ingeklapt en Open taken eerst is bewaard
- **WHEN** de gebruiker zoekt, wist, opnieuw zoekt en een tweede tab opent
- **THEN** zijn de opgeslagen gegevens inclusief revisie en voorkeur gelijk gebleven en opent de tweede tab zonder filter met Werk ingeklapt

#### Scenario: Herladen en volledig heropenen na afvinken
- **WHEN** de gebruiker een treffer in tijdelijk geopend Werk afvinkt en na succesvolle opslag herlaadt of de browser sluit en op dezelfde origin in hetzelfde profiel heropent met beschikbare opslag
- **THEN** is het veld verborgen en leeg, Werk ingeklapt, de taak voltooid en de volgordevoorkeur behouden

#### Scenario: Opslaan van een verplaatsing mislukt
- **WHEN** de gebruiker een treffer hernoemt en verplaatst en de opslag weigert de schrijfactie
- **THEN** blijven zoektekst, telling, oorspronkelijke gegevens, concept en doelkeuze behouden en verschijnt de opslagfout
- **WHEN** de gebruiker annuleert
- **THEN** verschijnt de oorspronkelijke treffer weer in de bronrubriek

#### Scenario: Laden mislukt
- **WHEN** de app de lijst niet kan lezen
- **THEN** blijft de laadfout zichtbaar zonder nulresultaatmelding, mutaties of overschrijven van gegevens
