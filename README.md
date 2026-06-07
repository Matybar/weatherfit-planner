# WeatherFit Planner

WeatherFit Planner je webová PWA aplikace, která na základě předpovědi počasí automaticky sestaví týdenní plán fyzických aktivit přizpůsobený uživateli. Zohledňuje teplotu, srážky, oblíbené sporty, fitness úroveň a týdenní kalorický cíl.

Mnoho lidí odkládá sport kvůli nepříznivému počasí nebo nevědí, jakou aktivitu zvolit. WeatherFit tento problém řeší – propojuje data o reálném počasí s osobními preferencemi a generuje konkrétní týdenní tréninkový plán.

## Struktura projektu

```
weatherfit/
├── index.html        # Struktura všech views (setup, dashboard, historie)
├── style.css         # Dark theme, CSS proměnné, responzivní layout
├── script.js         # Veškerá logika aplikace
├── manifest.json     # PWA manifest
└── README.md         # Dokumentace
```

`index.html` obsahuje tři sekce (setup, dashboard, historie), mezi kterými se přepíná pomocí JS bez načítání stránky.

`style.css` je postaven na CSS custom properties. Responzivní grid pomocí auto-fill/minmax. Fonty Syne a DM Sans z Google Fonts.

`script.js` obsahuje správu globálního state objektu, komunikaci s API přes fetch/async/await, plánovací algoritmus, renderovací engine a localStorage persistenci.

## Použitá API

### Open-Meteo Geocoding API
Převede název města na zeměpisné souřadnice.

Endpoint: `GET https://geocoding-api.open-meteo.com/v1/search`  
Parametry: `name`, `count=1`, `language=cs`, `format=json`  
Odpověď: `results[0].latitude`, `results[0].longitude`, `results[0].name`  
Autentizace: není vyžadována

### Open-Meteo Forecast API
Předpověď počasí na 7 dní pro zadané souřadnice.

Endpoint: `GET https://api.open-meteo.com/v1/forecast`  
Parametry: `latitude`, `longitude`, `daily=weather_code,temperature_2m_max,precipitation_sum`, `timezone=auto`  
Odpověď: pole `daily.time`, `daily.weather_code`, `daily.temperature_2m_max`, `daily.precipitation_sum`  
Autentizace: není vyžadována

WMO kódy počasí jsou mapovány na popisky a emoji pomocí objektu `WMO_MAP` v script.js.

## Princip fungování

**Inicializace** – po načtení stránky `initApp()` zkontroluje localStorage. Pokud data existují, přeskočí setup a zobrazí dashboard. Jinak spustí průvodce nastavením.

**Multi-step setup** – tři kroky průvodce sbírají data uživatele do objektu `state.user`. Přechod mezi kroky validuje vstupy.

**Načtení dat** – `fetchWeatherAndPlan()` zavolá Geocoding API pro souřadnice, pak Forecast API pro 7 dní předpovědi, následně spustí `generateSmartPlan()`, uloží do localStorage a vykreslí UI.

**Plánovací algoritmus** – pro každý den vyhodnotí podmínky počasí: silný déšť (>5 mm), mráz (<3 °C) nebo vedro (>34 °C) znamená nutně indoor aktivity; slabý déšť nebo zima (<8 °C) preferuje indoor; jinak se volí outdoor. Z dostupných aktivit uživatele se vybere ta s nejbližší ideální teplotou. Délka tréninku je 30/45/60 min podle fitness úrovně, kalorie se počítají vzorcem MET × váha × čas.

**Persistencia** – `saveState()` serializuje celý state do localStorage jako JSON. Při dalším načtení se stav obnoví.

**Editace** – uživatel může označit den jako splněný nebo upravit aktivitu a délku v modálním okně. Po uložení se přepočítají kalorie a aktualizuje progress bar.

**Archivace** – pokud uživatel splní všechny dny, `archiveCurrentWeek()` uloží souhrn do `state.history` a vygeneruje nový týden.

## Use-Case diagram

```
+-----------+       Nastavit profil a aktivity
|           |-----> Nastavit kalorický cíl
|           |
|           |-----> Zobrazit týdenní plán
| Uživatel  |-----> Zobrazit předpověď počasí
|           |
|           |-----> Označit aktivitu jako splněnou
|           |-----> Upravit aktivitu nebo délku
|           |-----> Obnovit plán (nová předpověď)
|           |
|           |-----> Zobrazit historii týdnů
|           |-----> Resetovat aplikaci
+-----------+
                 |
                 v
      +----------------------+
      |   Open-Meteo API     |
      | Geocoding + Počasí   |
      +----------------------+
```

## Technologie

HTML5, CSS3 (Custom Properties, Grid, Flexbox), Vanilla JavaScript ES6+, localStorage, Open-Meteo API, PWA Web App Manifest, Google Fonts.

## Autor

Matyáš Barniak – školní projekt, 2. ročník střední školy
