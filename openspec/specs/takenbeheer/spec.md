# takenbeheer Specification

## Purpose

Laat de gebruiker een eenvoudige takenlijst in de browser beheren, inclusief toevoegen, status wijzigen en verwijderen op een Samsung-telefoon.

## Requirements

### Requirement: Taak toevoegen
De webapp SHALL een taak met de ingevoerde omschrijving en status onvoltooid toevoegen wanneer de invoer niet leeg is en niet uitsluitend uit witruimte bestaat.

#### Scenario: Geldige omschrijving
- **GIVEN** de lijst is leeg
- **WHEN** de gebruiker `Boodschappen doen` invoert en toevoegen activeert
- **THEN** bevat de lijst precies een taak met omschrijving `Boodschappen doen` en status onvoltooid

#### Scenario: Toevoegen aan bestaande lijst
- **GIVEN** een taak `Lezen` bestaat en is voltooid
- **WHEN** de gebruiker `Wandelen` toevoegt
- **THEN** blijft `Lezen` voltooid aanwezig en staat ook `Wandelen` als onvoltooid in de lijst

### Requirement: Gelijke omschrijvingen toestaan
De webapp SHALL taken met dezelfde omschrijving afzonderlijk toevoegen, tonen, voltooien, terugzetten naar onvoltooid en verwijderen.

#### Scenario: Twee taken met dezelfde omschrijving afzonderlijk beheren
- **GIVEN** de lijst is leeg en lokale opslag is beschikbaar
- **WHEN** de gebruiker twee keer `Boodschappen doen` toevoegt en één exemplaar afvinkt
- **THEN** staan beide taken met de omschrijving `Boodschappen doen` in de lijst, één voltooid en één onvoltooid
- **WHEN** de gebruiker het voltooide exemplaar verwijdert en de pagina herlaadt
- **THEN** staat precies één onvoltooide taak met de omschrijving `Boodschappen doen` in de lijst

### Requirement: Ongeldige invoer weigeren
De webapp SHALL lege invoer en invoer die uitsluitend uit witruimte bestaat weigeren zonder de bestaande taken te wijzigen.

#### Scenario: Leeg veld
- **GIVEN** de lijst bevat `Lezen` en het invoerveld is leeg
- **WHEN** de gebruiker toevoegen activeert
- **THEN** wordt geen taak toegevoegd en blijft `Lezen` ongewijzigd

#### Scenario: Alleen spaties
- **GIVEN** het invoerveld bevat drie spaties
- **WHEN** de gebruiker toevoegen activeert
- **THEN** wordt geen taak toegevoegd en blijft de lijst ongewijzigd

### Requirement: Voltooidstatus wisselen
De webapp SHALL de gebruiker elke taak afzonderlijk als voltooid laten markeren en weer naar onvoltooid laten terugzetten, zonder de omschrijving of andere taken te wijzigen.

#### Scenario: Voltooien
- **GIVEN** `Lezen` en `Wandelen` zijn onvoltooid
- **WHEN** de gebruiker `Lezen` als voltooid markeert
- **THEN** is `Lezen` herkenbaar voltooid, blijft de omschrijving gelijk en blijft `Wandelen` onvoltooid

#### Scenario: Terugzetten
- **GIVEN** `Lezen` is voltooid
- **WHEN** de gebruiker `Lezen` terugzet naar onvoltooid
- **THEN** is `Lezen` herkenbaar onvoltooid met dezelfde omschrijving

### Requirement: Taak verwijderen
De webapp SHALL de geselecteerde taak laten verwijderen zonder andere taken te wijzigen.

#### Scenario: Een van meerdere taken verwijderen
- **GIVEN** `Lezen` is voltooid en `Wandelen` is onvoltooid
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** ontbreekt `Lezen` en blijft `Wandelen` onvoltooid aanwezig

#### Scenario: Laatste taak verwijderen
- **GIVEN** de lijst bevat alleen `Lezen`
- **WHEN** de gebruiker `Lezen` verwijdert
- **THEN** bevat de lijst geen taken en blijft toevoegen beschikbaar

### Requirement: Lege lijst bedienen
De webapp SHALL een lijst zonder taken kunnen tonen met een beschikbare mogelijkheid om de eerste taak toe te voegen.

#### Scenario: Eerste bezoek
- **GIVEN** er zijn geen eerder bewaarde taken
- **WHEN** de gebruiker de webapp opent
- **THEN** bevat de lijst nul taken en kan de gebruiker een taak toevoegen

### Requirement: Bediening op Samsung-telefoon
De webapp SHALL op een Samsung-telefoon in de browser leesbaar en met aanraking bedienbaar zijn voor toevoegen, statuswissels en verwijderen.

#### Scenario: Volledige bediening op echte telefoon
- **GIVEN** de webapp is geopend op een echte Samsung-telefoon in staande stand
- **WHEN** de gebruiker met het schermtoetsenbord `Boodschappen doen` toevoegt, voltooit, terugzet en verwijdert
- **THEN** zijn alle bedieningselementen bereikbaar zonder horizontaal scrollen en levert elke handeling de hierboven beschreven uitkomst op
