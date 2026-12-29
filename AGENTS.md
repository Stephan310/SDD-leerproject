# Werken aan de takenlijst

In `Stephan310/SDD-leerproject` beheert de gebruiker taken en rubrieken in de
browser. De lijst blijft lokaal per browserprofiel en oorsprong (protocol,
host en poort). Zie de [README](README.md) voor gebruik en herstel.

Deze instructies volgen [AI-ontwikkelmethode v0.10](https://github.com/Stephan310/AI-ontwikkelmethode/blob/91e8eb24d1f269c9dbdb309b4a8b11a915ef631d/ONTWIKKELMETHODE.md)
op commit `91e8eb24d1f269c9dbdb309b4a8b11a915ef631d`. Neem latere versies
alleen na vergelijking en expliciet besluit over. Zonder toegang tot de
private bron kun je hieronder verder. Meld ontbrekende toegang en vraag
bij een ontbrekende beslisregel om de vastgelegde versie.

## Startcontrole

Controleer vóór het inhoudelijke werk bij elke nieuwe opdracht het volgende.
Bij een kort vervolg binnen dezelfde taak mag je aantoonbaar geldige resultaten
hergebruiken. Controleer opnieuw wat kan zijn veranderd.

1. Bevestig project, repository en het gebruikte GitHub-account. Gebruik
   voor schrijfacties van Codex `Stephan310-Automation`. Controleer bij een
   lokale werkmap (ook in de cloud) de werkdirectory met `pwd`, de actieve
   branch en lokale wijzigingen met `git status`. Controleer ook op unieke
   lokale commits.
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

## Zelfstandigheid en toestemming

Onderzoek, specificeer, implementeer, test, verifieer, herstel en documenteer
zo zelfstandig mogelijk binnen opdracht, bevoegdheden en risicogrenzen
tot het afgesproken eindpunt. Bundel keuzes voor Stephan over inhoud, kosten en risico's.

- Controleer bij een eerste technische beperking wat al gelukt is, ook bij
  de startcontrole of een browsertest. Vraag via de reguliere procedure
  gericht tijdelijke toestemming (standaard eenmalig) voor de
  noodzakelijke, toegestane actie.
  Gebruik waar geschikt Auto-review als Stephan dit heeft ingeschakeld.
  Respecteer menselijke bevestigingen. Technische toestemming geldt alleen
  voor die actie en geeft geen inhoudelijk akkoord of vrijgave.
- Meld afwijkingen. Stop bij conflicten, onduidelijkheid, twijfel over
  gegevensgebruik, noodzakelijke afwijkingen, veiligheidsrisico's,
  onverwachte afwijkingen, dreigend werkverlies, ontbrekende
  bevoegdheden, een beleidsblokkade of definitieve weigering. Laat rechten
  en beveiliging aan de beheerder. Omzeil of deactiveer de sandbox nooit.
- Vraag vooraf expliciet akkoord voor kosten, destructieve handelingen
  (ook herstel) en ingrijpende afhankelijkheidswijzigingen.

## Afbakening en risico

Lees de betrokken [hoofdspecificaties](openspec/specs/) en
[wijzigingen](openspec/changes/). Volg OpenSpec 2.0.0 met het schema
[spec-driven](openspec/config.yaml). Stem de controles af op de gevolgen.

- **Kleine correctie** zonder effect op gedrag, betekenis of rechten — De
  exacte opdracht volstaat. Motiveer waarom de eisen actueel blijven.
  Behoud passende tests, korte onafhankelijke beoordeling en vrijgave.
- **Nieuw of gewijzigd gedrag** — Leg eisen, verwachte uitkomsten, ontwerp
  en taken vast in een OpenSpec-voorstel in de PR. Laat ChatGPT dit toetsen.
  Bouw pas na Stephans expliciete akkoord op de exacte voorstelcommit.
  Bewaar besluit en versielink. Stop bij gewijzigde eisen voor nieuw akkoord.
- **Foutherstel** binnen een goedgekeurde eis — Verwijs naar die eis zonder
  nieuw voorstel. Voeg een regressietest toe. Laat waar haalbaar dezelfde
  test op de oorspronkelijke versie door de fout falen en na herstel slagen.
  Controleer vergelijkbare gevallen en neveneffecten.
- **Kritisch risico**, ook bij herstel — Voeg bij mogelijk financieel verlies,
  gegevensverlies, onveilige situaties of ongewenste toegang onafhankelijke
  referenties, integratie- en regressietests, een herstelplan en zo nodig
  deskundige beoordeling toe. Bespreek extra beslismomenten vooraf.

## Uitvoering en controles

Houd code, eisen, taken, tests en documentatie consistent. Gebruik Node.js 24
zoals in de [workflow](.github/workflows/kwaliteit.yml). De browsersuite
vereist minimaal Node.js 22. Voer toepasselijke controles uit in de projectmap.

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

- **Inhoudelijke verificatie** staat los van technische validatie. Toets
  uitvoering aan eisen, scenario's, ontwerp en taken op volledigheid,
  correctheid en samenhang. Gebruik bij passende actieve wijzigingen de
  officiële OpenSpec-procedure Verify. Ontbreekt de skill, volg dan waar
  beschikbaar de officiële verificatie-instructies voor OpenSpec 2.0.0.
  Toets herstel op dezelfde manier aan de goedgekeurde eis. Maak hiervoor
  geen wijzigingsvoorstel of eigen skill. Meld aanpak en beperkingen.

- **Browsertests** met volledige Git-historie voor de versiewissel.
  Start `node serve.mjs`, wacht tot http://127.0.0.1:8000/ bereikbaar is
  en draai `node tests/browser.mjs` in een tweede terminal. Stop de server
  daarna met Ctrl+C. Lokaal op Linux kan ook
  `TAKENLIJST_BROWSER=/pad/naar/chromium node tests/browser.mjs`.
  Rapporteer de werkelijk geteste browser en het besturingssysteem apart
  van het doelplatform. Edge op Windows blijft verplicht in GitHub Actions.

Doorloop relevante gebruikersscenario's zelfstandig in een geïsoleerd
browserprofiel met synthetische gegevens. Vergelijk verwachting en uitkomst
bij normaal gebruik, grenzen, fouten en regressies. Houd echte gegevens en
geheimen uit Git en logs. Back-ups zijn onversleuteld en JSON-import vervangt
de lijst. Controleer bij migratie, back-up en herstel ook conflicten,
onderbrekingen, herstelbaarheid en de opgeslagen inhoud na heropenen.

Onderzoek mislukte tests en herhaal gericht. Bewaar het oorspronkelijke
bewijs en meld onverklaarde fouten ook na een geslaagde herhaling. Verzwak
geen tests. Onderzoek na relevante fouten waar herhaling te voorkomen is.
Verbeter alleen de passende bron binnen de opdracht. Meld overige voorstellen
apart en voeg niet automatisch procesregels toe.

## Beoordeling en vrijgave

1. Volg na elke push de drie verplichte GitHub Actions-controles op de
   actuele PR-commit tot de uitslag. Onderzoek en herstel problemen binnen
   de opdracht. Toets reviewpunten aan eisen en bewijs, verwerk terechte
   punten en motiveer afwijkingen. Hergebruik geldig bewijs en herhaal
   getroffen controles. Respecteer de afgesproken conceptstatus.
2. Rapporteer PR-link, volledige commit, bewijs per controle, ontbrekende
   tests met reden, onzekerheden, risico's en volgende actie. ChatGPT
   beoordeelt onafhankelijk de opdracht, eisen, volledige diff en testlogs.
   Stephan controleert de werking in de praktijk. Verwerk alleen bevestigde
   resultaten. Archiveer in dezelfde PR zodra alle voorwaarden, inclusief
   vereiste praktijkproeven, zijn vervuld. Valideer daarna de hoofdspecificaties
   opnieuw.
3. Controleer vlak voor vrijgave account, PR, eindcommit, doelbranch `main`
   en actuele basis. Laat de PR open bij een achterlopende branch, onduidelijke
   blokkade, ontbrekend bewijs of ontbrekende, lopende of falende controles
   (JavaScript-syntaxis, OpenSpec-validatie en Browsertests in Edge).
   Een Cloudflare-preview vervangt geen controle. Houd de PR bij een nieuwe
   commit, basis of workflow open tot ChatGPT het verschil en de actuele
   controles opnieuw heeft beoordeeld. Herhaal getroffen praktijkproeven.
4. Alleen Stephan accepteert de beoordeelde eindversie, geeft persoonlijk
   vrij en voegt via de PR samen met `Stephan310`. Controleer vooraf of
   samenvoegen automatisch via Cloudflare naar productie publiceert. Zo ja,
   houd de PR open tot Stephan bij vrijgave ook die publicatie expliciet
   goedkeurt. Geen directe push naar `main`, automatische merge of zelfstandige
   publicatie. Controleer productie apart op werking en exacte versie.
   Meld een onbekende versie als de koppeling met de commit ontbreekt.
