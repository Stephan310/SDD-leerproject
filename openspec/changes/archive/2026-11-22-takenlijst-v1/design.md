# Design

## Context

Zie proposal.md voor aanleiding en goedgekeurde scope. De twee deltaspecificaties beschrijven het te beoordelen gedrag. Er is nog geen applicatiecode of testinrichting. Dit ontwerp is nodig om de nieuwe gegevensstructuur en opslagaanpak vóór implementatie te beoordelen.

Status van uitspraken: de functies in proposal.md zijn goedgekeurde eisen; de toetsbare uitwerking in specs is ter inhoudelijke beoordeling. Alle technische keuzes hieronder zijn ontwerpvoorstellen, geen reeds goedgekeurde implementatiekeuzes.

## Goals / Non-Goals

**Goals:** minimale browserarchitectuur, directe lokale opslag per mutatie en een aanraakbare interface. Toetsbare scheiding tussen taakgedrag, opslag en weergave.

**Non-Goals:** serverdatabase, frameworkarchitectuur en service worker. De functionele uitsluitingen uit proposal.md blijven gelden.

## Decisions

1. **Voorstel: statische HTML, CSS en gewone JavaScript, zonder runtime-framework of backend.** Dit past bij een scherm en drie handelingen. Alternatief: een SPA-framework; dat voegt voor deze omvang onnodige inrichting toe. Hosting via een vaste HTTP(S)-origin, geen direct geopende `file:`-bestanden. Er worden nu geen afhankelijkheden geïnstalleerd.
2. **Voorstel: een JSON-lijst in localStorage onder een app-specifieke sleutel met versienummer.** Bewaar de volledige actuele lijst na toevoegen, statuswissel en verwijderen; schrijf ook een lege lijst na verwijderen van de laatste taak. Laad die lijst bij opstarten. Alternatieven: geheugen en sessionStorage bieden geen passende basis voor heropenen; IndexedDB en een backend zijn voor deze kleine gegevensstructuur complexer. Geen uitgestelde opslag die bij direct herladen verloren kan gaan.
3. **Voorstel gegevensmodel:** intern uniek id, omschrijving als tekst en voltooid als boolean. Het id is technisch, geen extra invoerveld. Gebruik het id om uitsluitend de bedoelde taak te wijzigen, ook bij gelijke omschrijvingen. Stel een nieuwe taak onvoltooid in. Gebruik witruimtecontrole uitsluitend om lege invoer te weigeren; bewaar overige ingevoerde tekst onveranderd. Geen extra lengtebeperking of verbod op gelijke omschrijvingen. Voorstel voor voorspelbare weergave: invoegvolgorde behouden, geen automatische hersortering bij voltooien.
4. **Voorstel interface:** gebruik een gelabeld tekstveld, een toevoegenknop en per taak een native checkbox met een zichtbaar vakje van 24 × 24 CSS-pixels. Toon een compacte prullenbak in een knop met de toegankelijke naam ‘Taak verwijderen’. Plaats de prullenbakknoppen in een vaste rechterkolom, ook bij omschrijvingen over meerdere regels. Geef afvinken en verwijderen elk een bedienbaar oppervlak van minimaal 44 × 44 CSS-pixels. Toon voltooiing met het vinkje en doorgehaalde tekst. Laat lange omschrijvingen afbreken en render de omschrijving als letterlijke tekst. De native bediening ondersteunt toetsenbord en aanraking. Geen bevestigingsdialoog, ongedaan-makenfunctie of extra scherm toevoegen.
5. **Voorstel opslagconsistentie:** onderscheid bij laden een ontbrekende opslagwaarde, een leesfout en een leesbare lijst. Toon na succesvol lezen zonder opgeslagen waarde een lege, bewerkbare lijst. Toon bij onleesbare gegevens of geweigerde leestoegang een zichtbare laadfout. Blokkeer dan alle taakmutaties, inclusief een poging tot toevoegen, en schrijf of wis niets. Lees bij heropenen opnieuw en herstel bij succes de oorspronkelijke taken met hun voltooidstatus en schakel taakbediening weer in. Bereken bij een toegestane mutatie de volgende lijsttoestand en toon die pas na succesvol opslaan. Behoud bij een schrijffout, inclusief geweigerde schrijftoegang, de vorige lijsttoestand en toon een duidelijke foutmelding. Wis bij toevoegen de invoer pas na succesvol opslaan.

## Assumptions

- Voor herstel na heropenen gelden hetzelfde apparaat, dezelfde browser en hetzelfde profiel, dezelfde origin en een normale browsersessie met beschikbare en niet gewiste lokale opslag. De eis voor schrijffouten geldt ook bij geweigerde schrijftoegang.
- De gebruiker keert terug naar dezelfde origin: schema, host en poort blijven gelijk. Een andere origin kan een andere lokale lijst opleveren. De uiteindelijke test-URL moet daarom stabiel zijn.
- Eerste verificatie richt zich op de daadwerkelijk gekozen browser op de Samsung-telefoon; dit bewijst geen compatibiliteit met alle Samsung-modellen of browsers. Model, Androidversie en browserversie worden geregistreerd.
- Gelijktijdig wijzigen vanuit meerdere tabbladen is geen vastgesteld gebruiksscenario; dit ontwerp introduceert geen synchronisatiefunctie. Als dat een acceptatievoorwaarde is, moet de gebruiker dit eerst beslissen.

## Risks / Trade-offs

- [Lokale opslag kan geweigerd, vol of beschadigd zijn] → volg bij schrijffouten de eisen voor lijstbehoud, invoerbehoud en foutmelding. Behoud opgeslagen gegevens bij een leesfout.
- [Gegevens zijn gekoppeld aan browsergegevens en origin] → vaste URL gebruiken; wissen van browsergegevens valt volgens goedgekeurde scope buiten de garantie.
- [Taaktekst kan markup bevatten] → tekstweergave gebruiken; controleer letterlijk weergegeven tekens tijdens verificatie.
- [Een desktopemulatie mist telefoonproblemen] → expliciete verificatietaak op een echte Samsung-telefoon, inclusief toetsenbord en browserherstart.
- [Handmatige wijzigingen in meerdere tabbladen kunnen elkaar overschrijven] → geen claim op gelijktijdige tabbladbewerking; geen verborgen uitbreiding naar synchronisatie.

## Migration Plan

Geen bestaande applicatiegegevens of migratie aanwezig. Na afzonderlijke implementatietoestemming de eerste versie op een vaste origin aanbieden; geen opslag wissen bij opnieuw laden of publiceren. Een rollback mag de opslag niet automatisch verwijderen. Hosting en publicatie worden met dit document niet uitgevoerd.

## Open Questions

Registreer het Samsung-model, de gebruikte browser en de stabiele test-URL tijdens de latere telefoontest. Als de review een andere opslaggarantie of gelijktijdig tabbladgebruik verlangt, moet het plan eerst worden herzien.
