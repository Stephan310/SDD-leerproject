# Werken aan de takenlijst

In `Stephan310/SDD-leerproject` beheert de gebruiker taken en rubrieken in de
browser. De lijst blijft lokaal per browserprofiel en oorsprong (protocol,
host en poort). Zie de [README](README.md) voor gebruik en herstel.

Deze instructies volgen [AI-ontwikkelmethode v0.9](https://github.com/Stephan310/AI-ontwikkelmethode/blob/1c662dd057e058e83250a1e4809bb4ebcc726cc4/ONTWIKKELMETHODE.md)
op commit `1c662dd057e058e83250a1e4809bb4ebcc726cc4`. Neem latere versies
alleen na vergelijking en expliciet besluit over. Zonder toegang tot de
private bron kun je hieronder verder. Meld ontbrekende toegang en vraag
bij een ontbrekende beslisregel om de vastgelegde versie.

## Startcontrole

Controleer vóór het inhoudelijke werk bij elke nieuwe opdracht het volgende.
Bij een kort vervolg binnen dezelfde taak mag je aantoonbaar geldige resultaten
hergebruiken. Controleer opnieuw wat kan zijn veranderd.

1. Bevestig project en repository. Controleer bij een lokale werkmap (ook in
   de cloud) de werkdirectory met `pwd`, de actieve branch en lokale wijzigingen
   met `git status`. Controleer ook op unieke lokale commits.
2. Vergelijk de beoogde basis rechtstreeks met de actuele versie op GitHub.
   Lokale remote-verwijzingen kunnen achterlopen. Controleer relevante
   open PR's, besluiten en checks voor de betreffende versie.
3. Lees alle toepasselijke `AGENTS.md`-bestanden en overige projectinstructies
   expliciet, ook als je al automatisch instructies hebt ontvangen.

- **Nieuwe ontwikkeling** — Start op een aparte branch vanaf de gecontroleerde
  actuele GitHub-`main`. Gebruik één PR naar `main` per samenhangende wijziging.
  Werk een achterlopende lokale basis alleen bij als de opdracht dit toestaat,
  de werkmap schoon is en al het werk behouden blijft. Gebruik bij voorkeur
  `--ff-only` als de lokale commit aantoonbaar een voorouder van de doelcommit
  is. Controleer daarna de versie en herlees de actuele instructies.
- **Hervatting** — Vergelijk de bestaande werkbranch met de actuele PR-commit.
  Hervat op dezelfde branch. Behoud lokale wijzigingen, unieke commits en
  geschiedenis. Synchroniseer niet automatisch met `main`.
- **Alleen lezen** — Wijzig en synchroniseer niets. Raadpleeg zo nodig de
  bronnen rechtstreeks op GitHub. Meld verschillen en beperkingen.

Meld afwijkingen en blokkades. Stop bij conflicten, een onduidelijk project,
onverwachte afwijkingen, onvoldoende toegang voor de opdracht of risico op
werkverlies. Ga bij een correcte uitgangssituatie zelfstandig verder.

## Afbakening en afspraken

1. Lees de betrokken [hoofdspecificaties](openspec/specs/) en
   [wijzigingen](openspec/changes/). Volg het schema
   [spec-driven](openspec/config.yaml). Motiveer bij een kleine correctie
   zonder effect op gedrag, betekenis of rechten waarom de bestaande eisen
   volstaan. Verwijs bij foutherstel naar de goedgekeurde eis en voeg een
   regressietest toe.
2. Leg nieuw of gewijzigd gedrag eerst in een OpenSpec-voorstel in de PR
   vast met eisen, verwachte uitkomsten, ontwerp en taken. Wacht met bouwen
   op Stephans expliciete akkoord op de voorstelcommit. Bewaar besluit en
   versielink. Vraag bij gewijzigde eisen opnieuw akkoord.
3. Gebruik synthetische testgegevens en een apart testprofiel. JSON-import
   vervangt de lijst en back-ups zijn onversleuteld. Houd echte gegevens en
   geheimen uit Git en logs. Bij risico op gegevensverlies of ongewenste
   toegang zijn ook onafhankelijke referenties, integratie- en regressietests,
   een herstelplan en zo nodig deskundige beoordeling nodig.
4. Stop bij onduidelijkheid, veiligheidsrisico's of noodzakelijke
   afwijkingen. Vraag vooraf expliciet akkoord voor kosten, destructieve handelingen
   (ook herstel) of ingrijpende afhankelijkheidswijzigingen.
   Laat rechten en beveiliging aan de beheerder.

## Uitvoering en controles

Houd code, eisen, taken en tests consistent binnen de opdracht. Test normale
werking, grenzen, fouten en regressies. Voer vanuit de projectmap de
toepasselijke controles uit. De [workflow](.github/workflows/kwaliteit.yml)
gebruikt Node.js 24. Voor de browsersuite is minimaal Node.js 22 nodig.

- **JavaScript-syntaxis** in Bash

  ```bash
  git ls-files -z -- '*.js' '*.mjs' '*.cjs' | xargs -0 -r -n 1 node --check
  ```

- **OpenSpec-validatie** van de hoofdspecificaties zoals in CI. Valideer
  daarnaast elke actieve wijziging afzonderlijk vóór archivering. Vervang
  `WIJZIGINGSNAAM` door de mapnaam onder `openspec/changes/`.

  ```sh
  npx --yes --package=@fission-ai/openspec@2.0.0 openspec validate --specs --strict --no-interactive
  npx --yes --package=@fission-ai/openspec@2.0.0 openspec validate WIJZIGINGSNAAM --strict --no-interactive
  ```

- **Browsertests in Edge** met volledige Git-historie voor de versiewissel.
  Start `node serve.mjs`, wacht tot http://127.0.0.1:8000/ bereikbaar is
  en draai `node tests/browser.mjs` in een tweede terminal. CI gebruikt
  Windows met Microsoft Edge. Stop de server daarna met Ctrl+C.

## Beoordeling en vrijgave

- Rapporteer PR-link, volledige commit, bewijs per controle, overgeslagen
  tests met reden, risico's en volgende actie. ChatGPT beoordeelt eisen,
  verschillen en testbewijs onafhankelijk. Stephan voert de praktijkproef
  uit. Verwerk alleen bevestigde resultaten. Archiveer in dezelfde PR zodra
  de voorwaarden van de wijziging zijn vervuld, inclusief vereiste
  praktijkproeven. Valideer daarna de hoofdspecificaties opnieuw.
- Controleer na de laatste push of de branch actueel is en alle drie de
  genoemde GitHub Actions-controles op de laatste PR-commit slagen. Een
  Cloudflare-preview vervangt geen controle. Laat bij ontbrekende, lopende
  of mislukte checks de PR open. Laat de laatste verschillen en checks
  opnieuw beoordelen als de basis of PR wijzigt.
- Controleer vóór vrijgave of samenvoegen naar main automatisch publiceert
  via Cloudflare. Zo ja, laat Stephan ook die publicatie expliciet goedkeuren.
  Alleen Stephan geeft de beoordeelde versie vrij en voegt samen. Push nooit
  direct naar main, schakel automatisch samenvoegen niet in en publiceer
  niet zelfstandig. Controleer een publicatie apart op versie en werking.
