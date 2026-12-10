# Proposal

## Why

De huidige volgorde binnen een rubriek volgt wanneer taken zijn toegevoegd of ernaartoe zijn verplaatst. De gebruiker wil die volgorde zelf bepalen, ook op een telefoon en met het toetsenbord.

## What Changes

- Hernoem **Invoegvolgorde** naar **Eigen volgorde** en behoud bij de overstap de bestaande taakposities en gekozen weergave.
- Open de ordeningsstand via **Volgorde wijzigen**. Daar verschijnen per taak een sleepgreep en de stapknoppen **↑** en **↓**. Met **Klaar** keren de taken terug naar de rustige weergave.
- Laat in **Eigen volgorde** elke positie binnen de rubriek toe. Laat in **Open taken eerst** alleen ordenen binnen dezelfde statusgroep toe.
- Laat een herschikte statusgroep haar bestaande plaatsen in de eigen volgorde hergebruiken. Een statuswissel verandert deze eigen volgorde niet.
- Bewaar de nieuwe volgorde lokaal en sluit aan op de bestaande verwerking van opslagfouten en revisieconflicten.

## Capabilities

### New Capabilities

Geen nieuwe capability.

### Modified Capabilities

- `takenbeheer` — Taakvolgorde kiezen en taken binnen een rubriek ordenen, met behoud van bestaand gedrag bij verplaatsen tussen rubrieken.
- `lokale-taakopslag` — Bestaande taakvolgorde en weergavevoorkeur behouden, nieuwe volgorde herstellen en conflicten bij ordenen melden.
- `rubrieken` — De volgorde bij het terugplaatsen van taken uit een verwijderde rubriek baseren op hun eigen volgorde.

## Impact

De wijziging raakt de dagelijkse taakweergave, de bestaande lokale opslag en de Edge-browsertests. De acceptatie omvat een korte praktijktest op de Samsung Galaxy A52s 5G in Chrome. Rubriekbeheer, kleuren en rubriekvolgorde vallen buiten deze wijziging.
