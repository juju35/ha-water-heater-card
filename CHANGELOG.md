# Changelog

## 1.10.2 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.10.1 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.10.0 - 2026-12-25

### Features
- `period_mode: rolling` turns the Week, Month and Year tabs of the cost into the last 7, 30 and 365 days, today included, against the same number of days before (#45).

### Fixes
- The energy tile of a counter that runs since its installation tells today's energy, from its long-term statistics, instead of its total: the one of `energy_meter` when set, as the Day tab of the cost. A daily sensor of the device and `entities.energy` still come first (#45).
- A sensor of yesterday's energy is no longer taken for today's.
- A past fault that EMS-ESP keeps as its last error, with its end or its length, no longer shows the water heater in error.

## 1.9.0 - 2026-12-24

### Features
- **Water temperature**: a tile across the card with the temperature, its curve over the last 24 h and its extremes; a tap opens the history of its sensor (the water heater when it has none) (#42).
- The temperature is no longer repeated under the title: it is on the tank and on its tile.

### Fixes
- A reading of the recorder that fails no longer hides the others (cost, today's heating).

## 1.8.0 - 2026-12-24

### Features

- The header shows the bathroom of the other ha-* cards behind the tank, with its wall and its floor.

## 1.7.0 - 2026-12-24

### Features

- The header puts the tank first, almost twice as wide, with its temperature on a display and its hot water above the cold, in
  front of a quiet bathroom.
- What heats the water stands next to it, as large: the outdoor unit of a heat pump, or the solar panel of a PV-routed tank.

### Fixes

- The picture fades where the text begins, so that a long title or status stays readable over it.

## 1.6.0 - 2026-12-22

### Features
- The illustrated header is redrawn, day and night: a tiled bathroom with its bath, its mirror and the tank under its pipes; a heat pump water heater shows its outdoor unit, a PV-routed one its solar panel at the window.
- The tank keeps its readings: the hot water above the cold at the share of hot water, the temperature, the bubbles and the pulsing pipe while it heats; the bath is full of foam while there is hot water.
- The picture fades in right of the text, whatever the length of the title and the width of the card.

## 1.5.0 - 2026-12-16

### Features
- Optional peak and off-peak prices weight daily electricity costs by consumption at each tariff across all periods (#35).

## 1.4.8 - 2026-12-12

### Fixes
- **The cards no longer stay in English on the first opening of the app**: only English ships in the bundle, every other language is fetched when a card first needs it, and the cards are redrawn once it is in. That redraw only reached the cards attached to the page, while Home Assistant builds a view's cards before attaching them (one by one in the masonry view, a cached view keeps them detached): a card drawn in English meanwhile kept English until the page was reloaded. Every card and visual editor configured so far is now redrawn, attached or not; the visual editor sets its labels and lists again once the translations are in; the language picked in Home Assistant's profile is fetched at start-up even when the page does not show it yet; and a language file that fails to load (a cold start, a network hiccup) is fetched again a few times, with a growing delay.
- **Buttons follow the ha-* charter**: no filled button. Heat now, the modes, Boost, Away and the set point are an outline on a see-through face, the same height as before; the main action and the active mode show by an accent outline, icon and text. The cost period selector reads as tabs (the active one underlined), and the tiles take the 10 px radius.

## 1.4.7 - 2026-12-10

### Fixes
- Status pill: placed again whenever the card's width changes, even by a fraction of a pixel. The width was rounded, so a card crossing a CSS breakpoint by a quarter of a pixel kept the old placement, the title cut beside the label.
- Status pill: a title or a label cut by less than a pixel is now seen — their whole widths are measured from their text (fractional), not from the whole-pixel scroll and client widths.

## 1.4.6 - 2026-11-27

### Fixes
- Updates of Home Assistant no longer rewrite the whole card: it is brought up to date in place, so the page no longer jumps under you, the animations no longer start over and the focus, hover and inner scroll stay.
- Compact card: the zoom button follows the view without being redrawn.

## 1.4.5 - 2026-11-27

### Fixes
- Tiles have the 10 px corner radius shared by the ha-* cards.

## 1.4.4 - 2026-11-24

### Fixes
- **Heating strip**: on a PV-routed tank (grid and solar energy meters), the heating outside the off-peak hours that only the solar meter counted is drawn in the theme's success green (`--wh-solar-heat`, free energy) and labelled *Solar* (*1 h 15 · 15 min on solar*), instead of *Peak rate*. Heating the grid meter counted too, or that no meter counted, stays at the peak rate.

## 1.4.3 - 2026-11-24

### Maintenance
- The card source is split into ES modules: `src/shared/` (entry `src/shared/index.js`), `src/water-heater-card/` (entry `src/water-heater-card/index.js`), cut at its sections, with the translations in one file per language (`i18n/<lang>.js`). `scripts/bundle.mjs` concatenates them back, in their original order, into the same single file and per-language files as before; the tests evaluate that bundle.

## 1.4.2 - 2026-11-22

### Performance
- Card picker: the previews are back (`preview: true`), and light. Each card's preview is drawn only once it scrolls into view of Home Assistant's card picker, which otherwise builds the preview of every card at once: until then it holds Home Assistant's state (no render, no history request, no animation). On a dashboard or in the card editor the card is drawn as before.

## 1.4.1 - 2026-11-22

### Performance
- Card picker: the cards no longer ask Home Assistant for a live preview (`preview: false` in `window.customCards`). The picker drew every card at once (history requests, animations), which made the list slow to open; it now shows each card's description instead.

## 1.4.0 - 2026-11-22

### Features
- **Cost of hot water** ([ha-smart-appliance-card#107](https://github.com/juju35/ha-smart-appliance-card/issues/107)): with the tank's own electricity meter (`energy_meter`) and a hot water meter (`water_meter`), a **Cost** section with **Day / Week / Month / Year** tabs (`cost_period`, `month` by default): the cost of a m³ of hot water (its electricity and its cold water, over the water drawn) against the period before, then the **electricity** (cost and kWh), the **hot water** (cost and m³) and the **standby** (the days with no hot water drawn, whose energy only kept the water hot). Prices are fixed (`energy_price`, `water_price`) or read from an entity (`energy_price_entity`, `water_price_entity`: a dynamic price counts each day at its daily mean); `currency` (YAML) overrides Home Assistant's. Read from the long-term statistics, every 5 minutes.
- **Today's heating**: a 24 h strip with the `tariff`'s off-peak hours behind and each heating span on them (heating sensor, else power above 50 W, else the relay), the part at the peak rate in red, with the run time and the time at the peak rate — to check that the tank heats at off-peak. Shown with `tariff` or a meter; `show_cost: false` / `show_timeline: false` hide either. Every new option is in the visual editor of both cards, in a folded **Cost and heating** section.

## 1.3.0 - 2026-11-20

### Features
- `show_subtitle` option (`true` by default), in the visual editor of both cards, as in the other juju35 cards: `false` hides the room and model under the title.

### Fixes
- Boost and away set to an `input_boolean` helper in `entities` are turned on and off as one (they were called as a `switch`).
- README: the `device` option (a device id whose water heater the card shows when `entity` is not set) is documented, YAML only.

### Performance
- The bundle no longer carries the room-card helpers, methods and translations this card never uses (225 KB → 171 KB, 117 KB once the languages are split); a test keeps dead code out.
- The roles of the water heater's device are found again only when one of that device's states changes, not at every state change of the instance, and the number and date formats are made once per language.

## 1.2.1 - 2026-11-18

### Fixes
- Illustrated header: `auto` now follows the Home Assistant theme alone — a light theme keeps the day picture after sunset, a dark theme still shows the night one.

## 1.2.0 - 2026-11-17

### Features
- **Illustrated header** on the full and the mini card: a 90 px banner with the tank drawn big in a utility corner (tiled wall, hot and cold water pipes, a shelf, the washing machine, the floor drain) and a 10 px concrete floor strip edge to edge; the name and the state on the wall at the left, beside a round badge whose icon takes the state's colour (heating, ready, boost, grey when away or off, red on error). The tank keeps its states and animations (bubbles, glowing element, turning fan, pale when away or off); the hot pipe pulses while it heats.
- **Night mode**: the room turns dark with the sun below the horizon or with the dark theme, even while the sun is up (the solar panel's sun or moon keeps following the real sun); `illustration_theme: day | night` forces it. `illustration: false` keeps the classic header and the big illustration. Both options are in the visual editor.
- Under the banner, the full card shows the panel's readings (showers left, litres at 40 °C, the note) rather than a second tank; the mini card shows its readings as chips on the banner, with the hot-water ring around the badge.
- Status pill (dot and state: Heating, Ready, Away…) in the icon's colour on a frosted tint, the temperature under it, placed by measurement in every language (banner and classic header): right after the title only when the whole title and the whole label fit there, otherwise on its own line under the subtitle (then kept to one line); when the label would still be cut or leave the banner above its floor strip, and on a card of 200 px or less, only its dot shows. On narrower cards the utility corner is drawn smaller (75 %, 62 %, then 50 % of its height) so that the title stays whole and the pill keeps its label. The mini card's expand / collapse button is a 24 px frosted round button 5 px from the banner's top right corner, the tank and its pipes stepping aside, clear of it.

## 1.1.0 - 2026-11-16

### Features
- **PV-routed tanks** ([#6](https://github.com/juju35/ha-water-heater-card/issues/6)): a power sensor as `entity` (also in the visual editor) for a cumulus with no relay, driven by a PV router (Mk2PVRouter, MSunPV, F1ATB…) — read-only, no **Heat now** button, heating from its power (above 50 W).
- **`energy_grid` / `energy_solar` roles**: today's energy split between the grid (off-peak forcing) and the solar surplus, shown in the energy tile as the total and the solar share (*Today 2.4 kWh · 35% solar*); found by name on the device, or set in `entities`.
- **Solar panel in the illustration**: a PV-routed cumulus is drawn with its panel and the cable to its element; while it heats by day the sun turns and the current runs along the cable, by night (`sun.sun`) the moon, the cable still — the off-peak forcing is the grid's.

### Fixes
- **Heat now** / **Stop** only for a `switch` or `input_boolean` relay: never a `turn_on` on a sensor set as `entity`.

## 1.0.0 - 2026-11-14

### Features
- **Water heater card** (`custom:water-heater-card`): the tank illustrated — on its feet with its pipes, on a wall and a floor following the light or dark theme, a heat pump on top for heat pump water heaters; the water inside, hot above cold, the boundary at the share of hot water; a glass panel with the showers left, the litres at 40 °C and where the water heater is going.
- **Hot water** from the integration (volume at 40 °C, share, showers), else estimated from the water's temperature, the tank's `capacity`, the cold water's temperature and `shower_volume`.
- **States**: heating (bubbles rise, the element glows, the fan turns — `animations`), ready, boost, away (until its end date), off, error (the integration's fault), offline.
- **Three tiles** chosen by state: power, energy, mode, `tariff`, cold water, end of an absence.
- **Controls**: the water heater's own modes, boost (switch), away / back home, the target temperature within its range; heat now / stop for a cumulus on a relay (`show_controls`).
- **Discovery** of the water heater (`water_heater` entities, then switches named like one) and of each role on its device; `entities` overrides any role. A plain cumulus works with its switch as `entity` and its probe as `temperature`.
- **Water heater mini card** (`custom:water-heater-mini-card`): two lines, a hot-water ring as the badge, the key readings as pills, a zoom to the full card.
- Options: `entity`, `device`, `title`, `show_title`, `navigation_path`, `temperature`, `capacity`, `shower_volume`, `tariff`, `show_scene`, `animations`, `show_controls`, `zoom`, `entities`, `language`. All in the visual editor.
- Labels in 22 languages (English in the bundle, the others loaded on demand), screenshots in light and dark, heating animations.
