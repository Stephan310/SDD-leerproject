# Proposal

## Why

Bij een lange takenlijst moet de gebruiker rubrieken openen en afzonderlijk doorlopen om een taak terug te vinden. Zoeken maakt ook voltooide taken in ingeklapte rubrieken direct bereikbaar.

## What Changes

- Een vergrootglas opent een standaard verborgen zoekveld. Tijdens invoer zoekt de app op woorddelen in taakomschrijvingen en rubrieknamen, zonder hoofdletteronderscheid en met alle woorden in willekeurige volgorde.
- De lijst toont het aantal gevonden taken, een melding bij nul en alleen rubrieken met treffers. Tijdelijk openen behoudt de oorspronkelijke inklapstand.
- Afvinken, terugzetten, bewerken, verwijderen en verplaatsen blijven beschikbaar. Na succes volgen direct de actuele resultaten in de gekozen weergave. Handmatig ordenen van taken vervalt tijdelijk.
- De zoekopdracht blijft binnen de geopende pagina. De bediening sluit op laptop en telefoon aan bij de bestaande stijl en ondersteunt toetsenbord en aanraking.

## Capabilities

### New Capabilities

- `taakzoeken` beschrijft zoeken, terugkoppeling, bediening en actualisering van resultaten.

### Modified Capabilities

- `takenbeheer` begrenst ordenen en het zichtbaar maken van een verplaatste taak tijdens zoeken.
- `rubrieken` maakt uitzonderingen op permanente zichtbaarheid en onafhankelijk inklappen.
- `lokale-taakopslag` begrenst wat een zoekactie mag bewaren, ook bij gelijktijdige taakhandelingen.

## Impact

Dit voorstel bevat uitsluitend OpenSpec-documenten. Een latere uitvoering raakt app/index.html, app/app.js, app/style.css en tests/browser.mjs. De opslagstructuur, migratie, externe afhankelijkheden en GitHub Actions blijven ongewijzigd. De beslispunten in design.md vragen nog inhoudelijk akkoord.
