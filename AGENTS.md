# Werken aan de takenlijst

In `Stephan310/SDD-leerproject` beheert de gebruiker taken en rubrieken in de
browser. De lijst blijft lokaal per browserprofiel en oorsprong (protocol,
host en poort). Zie de [README](README.md) voor gebruik en herstel.

Deze instructies volgen [AI-ontwikkelmethode v0.8](https://github.com/Stephan310/AI-ontwikkelmethode/blob/8dc833e847e89c84849d6a5916d4a67cabeacf4d/ONTWIKKELMETHODE.md)
op commit `8dc833e847e89c84849d6a5916d4a67cabeacf4d`. Neem latere versies
alleen na vergelijking en expliciet besluit over. Zonder toegang tot de
private bron kun je hieronder verder. Meld ontbrekende toegang en vraag
bij een ontbrekende beslisregel om de vastgelegde versie.

## Begin en afbakening

1. Controleer repository, werkbranch, `git status`, actuele GitHub-`main`
   en eventuele PR, besluiten en checks. Bescherm lokaal werk. Start vanaf
   de gecontroleerde main op een aparte branch. Gebruik één PR naar main
   per samenhangende wijziging. Hervat een voorstel op dezelfde branch.
2. Lees de betrokken [hoofdspecificaties](openspec/specs/) en
   [wijzigingen](openspec/changes/). Volg het schema
   [spec-driven](openspec/config.yaml). Motiveer bij een kleine correctie
   zonder effect op gedrag, betekenis of rechten waarom de bestaande eisen
   volstaan. Verwijs bij foutherstel naar de goedgekeurde eis en voeg een
   regressietest toe.
3. Leg nieuw of gewijzigd gedrag eerst in een OpenSpec-voorstel in de PR
   vast met eisen, verwachte uitkomsten, ontwerp en taken. Wacht met bouwen
   op Stephans expliciete akkoord op de voorstelcommit. Bewaar besluit en
   versielink. Vraag bij gewijzigde eisen opnieuw akkoord.
4. Gebruik synthetische testgegevens en een apart testprofiel. JSON-import
   vervangt de lijst en back-ups zijn onversleuteld. Houd echte gegevens en
   geheimen uit Git en logs. Bij risico op gegevensverlies of ongewenste
   toegang zijn ook onafhankelijke referenties, integratie- en regressietests,
   een herstelplan en zo nodig deskundige beoordeling nodig.
5. Stop bij onduidelijkheid, conflicten, veiligheidsrisico's of noodzakelijke
   afwijkingen. Vraag vooraf akkoord voor kosten, destructieve handelingen
   of ingrijpende afhankelijkheidswijzigingen. Laat rechten en beveiliging
   aan de beheerder.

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
