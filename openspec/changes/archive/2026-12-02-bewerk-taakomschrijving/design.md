# Design

## Context

`app/app.js` bewaart taken als geordende Map met taak-ID als sleutel. Beide weergaven worden daaruit afgeleid. `saveTasks` schrijft eerst de volledige lijst naar lokale opslag en neemt de nieuwe toestand pas over als schrijven lukt. De huidige taakregel reserveert 44 CSS-pixels voor de prullenbak.

## Goals / Non-Goals

**Goals:** Bewerk één omschrijving binnen haar taakregel en gebruik de bestaande route voor veilige taakmutaties.

**Non-Goals:** Rubrieken, een nieuw opslagformaat en het bewaren van onopgeslagen concepten na heropenen vallen buiten het ontwerp.

## Decisions

- Gebruik een eigen formulier in de taakregel met een gelabeld veld, Opslaan als verzendknop en Annuleren als gewone knop. Zet focus in het veld bij openen en op de potloodknop van dezelfde taak bij annuleren of geslaagd opslaan. De bestaande hoofdvorm voor toevoegen blijft zelfstandig.
- Houd één actieve bewerking bij op taak-ID, met de concepttekst apart van de opgeslagen taak. Schakel de andere potloodknoppen uit zolang die bewerking actief is. Behoud de concepttekst bij opnieuw tekenen zolang de bewerkte taak bestaat. Gebruik dezelfde controle op alleen witruimte als bij toevoegen. Geef de fout bij het bewerkveld weer en laat de focus daar bij ongeldige invoer. Een invoer- of opslagfout houdt de bewerking en blokkering actief. Annuleren of geslaagd Opslaan beëindigt de bewerking en maakt de andere potloodknoppen weer beschikbaar.
- Werk bij geldige invoer de bestaande Map-sleutel bij met uitsluitend een nieuwe omschrijving en gebruik `saveTasks`. De sleutelpositie en status blijven gelijk. De bestaande opslagmelding blijft van toepassing als schrijven mislukt en het concept blijft bewerkbaar. Annuleren verwerpt alleen het concept en ruimt de feedback van die bewerking op. Bij een mislukte laadpoging blijft de bestaande blokkade op taakmutaties gelden.
- Geef de potloodknop en prullenbak ieder voldoende aanraakruimte, met 44 CSS-pixels als uitgangspunt. Laat het formulier binnen dezelfde taakregel over de beschikbare breedte lopen en laat Opslaan en Annuleren op een volgende regel doorlopen als de breedte te klein is. De normale taaktekst kan blijven afbreken.

## Risks / Trade-offs

- Twee actieknoppen laten in een smalle weergave minder ruimte voor de taaktekst. Controleer regelafbreking met een lange omschrijving en met het schermtoetsenbord open.
- Een volledige hertekening kan invoer of focus verliezen. Houd het concept gekoppeld aan de taak-ID en controleer focus en conceptbehoud bij een schrijf- of invoerfout.

## Migration Plan

Bestaande records bevatten al een omschrijving. Bewerken verandert alleen die waarde, waardoor bestaande gegevens zonder migratie leesbaar blijven.

## Open Questions

De precieze afmetingen van het potloodicoon en de afstand tussen de knoppen kunnen bij de mobiele visuele beoordeling worden bepaald.
