# Spec Delta

## MODIFIED Requirements

### Requirement: Rubriek verwijderen na bevestiging
De webapp SHALL voor het verwijderen van een zelfgemaakte rubriek bevestiging vragen. Bij bevestiging verdwijnt de rubriek en komen haar taken in hun actuele eigen volgorde achter de bestaande taken van Niet ingedeeld. Elke taak behoudt haar identiteit, omschrijving en status. Bij annuleren blijven rubrieken, taken en instellingen ongewijzigd.

#### Scenario: Eerst annuleren en daarna verwijderen
- **GIVEN** Werk heeft na handmatig ordenen B (voltooid) en C (open) in die eigen volgorde en Niet ingedeeld bevat A (open)
- **WHEN** de gebruiker het verwijderen van Werk aanvraagt en annuleert
- **THEN** blijft Werk met beide taken ongewijzigd aanwezig
- **WHEN** de gebruiker het verwijderen opnieuw aanvraagt en bevestigt
- **THEN** verdwijnt Werk, toont Niet ingedeeld in Eigen volgorde A, B, C met alleen B voltooid, en toont de kop daar ○ 2 en ✓ 1
- **WHEN** de gebruiker Open taken eerst kiest
- **THEN** toont Niet ingedeeld A, C, B met alleen B voltooid
