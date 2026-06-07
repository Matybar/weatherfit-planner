# Zadání projektu – WeatherFit Planner

## Název aplikace

WeatherFit Planner

## Popis a účel aplikace

WeatherFit Planner je webová aplikace zaměřená na plánování fyzických aktivit podle aktuální předpovědi počasí. Uživatel si při prvním spuštění nastaví profil – zadá jméno, váhu, fitness úroveň, oblíbené sporty a týdenní kalorický cíl. Na základě těchto údajů a předpovědi počasí pro jeho město aplikace automaticky vygeneruje optimální týdenní tréninkový plán.

Reálné využití aplikace spočívá v tom, že uživatel nemusí sám rozhodovat, jakou aktivitu zvolit při různých podmínkách – aplikace automaticky doporučí venkovní sporty při hezkém počasí a indoor aktivity při dešti, mrazu nebo vedru. Uživatel pak jen plní plán a sleduje svůj pokrok vůči týdennímu cíli.

## Use-case

Hlavní scénář použití: Uživatel si ráno otevře aplikaci, zkontroluje jakou aktivitu má dnes naplánovanou a jaké bude počasí. Po splnění aktivity ji označí jako hotovou. Na konci týdne vidí, kolik kalorií celkem spálil oproti svému cíli. Historie uzavřených týdnů mu umožňuje sledovat dlouhodobý progres.

Potenciál pro rozšíření: přidání notifikací, integrace s GPS trasami, sdílení plánů mezi uživateli, podpora více uživatelských profilů.

## Funkcionality

- Krokový průvodce nastavením profilu (jméno, váha, fitness úroveň, aktivity, kalorický cíl, město)
- Načítání předpovědi počasí z veřejného REST API (Open-Meteo)
- Automatické generování týdenního plánu aktivit podle počasí a preferencí uživatele
- Výpočet spálených kalorií pomocí MET hodnot (MET × váha × čas)
- Označování splněných aktivit a sledování pokroku vůči týdennímu cíli
- Editace aktivity nebo délky tréninku pro každý den
- Archivace uzavřených tréninkových týdnů do historie
- Ukládání všech dat lokálně pomocí localStorage
- Responzivní design použitelný na mobilu i desktopu
- PWA – aplikace je instalovatelná jako nativní aplikace

## Design

Aplikace používá tmavý (dark) theme s neonovou mintovou barvou pro aktivní prvky. Typografie je postavena na fontech Syne (nadpisy) a DM Sans (tělo textu). Layout využívá CSS Grid a Flexbox pro responzivitu. Styl je inspirován moderními fitness a sportovními aplikacemi.

## Použité technologie

- HTML5, CSS3, Vanilla JavaScript (ES6+)
- Open-Meteo API (geocoding + předpověď počasí) – veřejné API bez nutnosti klíče
- localStorage pro lokální persistenci dat
- PWA (Web App Manifest)

## Požadavky zadání a jejich splnění

| Požadavek | Splnění |
|-----------|---------|
| Dynamický obsah přes JS | Ano – veškerý obsah dashboardu se generuje JavaScriptem |
| Lokální ukládání dat | Ano – localStorage |
| Komunikace s REST API | Ano – Open-Meteo Geocoding API + Forecast API |
| PWA | Ano – manifest.json |
| Responzivní design | Ano – CSS Grid s auto-fill/minmax |
| Dokumentace v Markdown | Ano – README.md |
| Use-case diagram | Ano – součást README.md |
