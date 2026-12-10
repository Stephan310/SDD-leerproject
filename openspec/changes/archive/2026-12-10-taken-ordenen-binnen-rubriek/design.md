# Design

## Context

De app bewaart het IndexedDB-record als een geordende takenarray. Bij inlezen ontstaat daaruit een Map op taak-ID. De dagelijkse weergave verdeelt de taken over rubrieken en groepeert voor Open taken eerst stabiel op voltooidstatus. De weergavevoorkeur gebruikt de waarden `insertion` en `open-first`. Het rubriekbeheer gebruikt een aparte greep en stapknoppen, met focusherstel na opslaan.

## Goals / Non-Goals

**Goals.** Gebruik één bewaarde eigen volgorde per rubriek voor beide weergaven. Bied dezelfde verplaatsing aan via muis, aanraking en toetsenbord. Behoud bestaande gegevens en weergavevoorkeur.

**Non-Goals.** Rubriekbeheer, uitwisseling tussen apparaten en slepen naar een andere rubriek vallen buiten deze wijziging. Verplaatsen naar een andere rubriek blijft beschikbaar via het bewerkformulier.

## Decisions

- **Volgorde en compatibiliteit.** Gebruik de bestaande positie van taakrecords in de array als eigen volgorde. Laat de bestaande opslagversie, weergavewaarden, voorkeurssleutels en migratiepaden ongemoeid. Toon bij `insertion` voortaan **Eigen volgorde**. Een eerste bezoek of een ongeldige of onleesbare voorkeur valt terug op die weergave. Bij toevoegen of verplaatsen via het potlood komt de taak achteraan in de eigen volgorde van de doelrubriek. Terugplaatsen na verwijderen van een rubriek gebruikt haar actuele eigen volgorde.
- **Plaatsen van een statusgroep.** Haal binnen de rubriek de in aanmerking komende taak-ID's op, in eigen volgorde. Neem bij Eigen volgorde alle plaatsen van die rubriek en bij Open taken eerst alleen de plaatsen van de statusgroep. Verplaats de gekozen ID binnen die reeks en vul dezelfde plaatsen opnieuw. Zo wordt Melk, Brood (voltooid), Appels na het verplaatsen van Appels vóór Melk in Open taken eerst opgeslagen als Appels, Brood, Melk. Dezelfde regel geldt voor voltooide taken. Bij afvinken wordt alleen de status bijgewerkt. Ook bij gelijknamige taken gebeurt de selectie op ID.
- **Ordeningsstand.** Plaats één knop Volgorde wijzigen in de kop van de takenlijst. Houd de ordeningsstand alleen in het geheugen. Render sleepgrepen en stapknoppen uitsluitend tijdens het ordenen, zodat ze buiten die stand ook uit de toetsenbordvolgorde blijven. Dezelfde kopknop heet dan Klaar en houdt na afsluiten de focus. Iedere verplaatsing gebruikt direct de bestaande opslagtransactie. Klaar sluit de stand zonder aparte opslaghandeling.
- **Bediening.** Toon per taak een sleepgreep en twee pijlknoppen met tikvlakken van minimaal 44 bij 44 CSS-pixels. Geef de knoppen namen zoals ‘Melk omhoog verplaatsen’ en ‘Melk omlaag verplaatsen’. Gebruik pointer-events voor muis en aanraking. Alleen de greep neemt het gebaar over na een korte bewegingsdrempel. Buiten de greep kan de gebruiker normaal scrollen. Tijdens slepen scrollt de lijst aan de schermrand en markeert de app de geldige invoegpositie. Loslaten buiten een geldige positie, een onderbroken aanraking, Escape en loslaten op dezelfde plaats breken de handeling af zonder opslag. Plaats de bediening op een volgende regel als de breedte dat vraagt.
- **Dezelfde actie via de knoppen.** Zowel slepen als stapknoppen leveren één verplaatsing op voor dezelfde taak-ID en toegestane bestemming. De knoppen slaan taken buiten de statusgroep over wanneer Open taken eerst actief is. Schakel richtingen uit aan de grenzen. Houd ordenen tijdens een open taak- of rubriekformulier tijdelijk uitgeschakeld, zodat het concept intact blijft. Herstel na geslaagde opslag focus op een bruikbare knop van de verplaatste taak en kondig de positie aan zoals bij het ordenen van rubrieken.
- **Opslag en revisieconflict.** Bereken de kandidaatvolgorde in de bestaande IndexedDB-schrijftransactie na lezen en controleren van de verwachte revisie. Controleer binnen de transactie ook de rubriek, geldige bestemming en statusgroep. Werk de zichtbare volgorde pas bij na voltooide opslag. Gebruik bij een fout de bestaande opslagmelding. Bij een verouderde revisie blijft de nieuwere toestand behouden en meldt de app dat de gebruiker kan herladen en de handeling opnieuw uitvoeren. De huidige keuze om een conflicterende taakomschrijving expliciet te vervangen blijft gekoppeld aan het bewerkformulier.

## Risks / Trade-offs

- Op een smal scherm concurreren extra knoppen met de taaktekst om ruimte. Controleer afbreken van tekst, aanraakdoelen, focus en scrollen op 320 CSS-pixels en tijdens de echte Samsung-proef.
- Een revisieconflict kan ook volgen op een wijziging in een andere rubriek. Het voorstel gebruikt de bestaande controle op de revisie van de hele takenlijst.

## Samsung-beoordeling

De gebruiker bevestigde dat de vorige uitvoering werkte op de Samsung. De zichtbare bediening bij iedere taak maakte de lijst bij dagelijks gebruik te druk. Beoordeel de aangepaste ordeningsstand op de Samsung met een lange lijst, inclusief de rustige beginweergave en leesbare, bereikbare ordeningsbediening tijdens het ordenen.
