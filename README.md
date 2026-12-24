# Takenlijst

Start vanuit de projectmap met Node.js:

```powershell
node serve.mjs
```

Open http://127.0.0.1:8000/ in je browser. Stop de server met Ctrl+C.

Kies **+** bij de rubriek waarin je een taak wilt toevoegen. Een ingeklapte
rubriek opent voor het formulier. Kies **Toevoegen** om de taak te bewaren
of **Annuleren** om terug te keren naar de vorige inklapstand. Gebruik het
potlood bij een taak om de omschrijving of de rubriek te wijzigen.

Na elke geslaagde taakhandeling bewaart de app de lijst automatisch in de
lokale opslag van je browser. Voor herstel na herladen of opnieuw openen
gebruik je op hetzelfde apparaat dezelfde browser en hetzelfde browserprofiel,
in een normale sessie met beschikbare, niet gewiste opslag. Open steeds
http://127.0.0.1:8000/. Protocol, host en poort moeten gelijk blijven. Zorg
dat de lokale server draait wanneer je de app opent.

Controleer het herstel in Edge met twee testtaken. Vink de eerste af en laat
de tweede onvoltooid. Voeg een derde testtaak toe en verwijder die weer.
Herlaad de pagina en controleer de twee overgebleven taken en hun statussen.
Sluit Edge helemaal en open dezelfde URL opnieuw in hetzelfde profiel.
Controleer opnieuw of de twee taken en hun statussen behouden zijn en of de
verwijderde taak wegblijft.

Draai de browsertests met een draaiende server, Node.js 22 of nieuwer en
Microsoft Edge:

```powershell
node tests/browser.mjs
```

## Licenties van derden

Zie de [licentievermelding voor de meegeleverde OpenSpec-skills](THIRD_PARTY_NOTICES.md).
