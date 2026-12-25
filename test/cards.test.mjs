import assert from "node:assert/strict";
import { test } from "node:test";
import { makeHass, st } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const wh = load();
const { cards } = wh;
const json = (v) => JSON.parse(JSON.stringify(v));

// A card whose shadow root answers every selector with nodes recording their click listeners.
const make = (tag, config, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  card.shadowRoot.querySelector = (s) => (nodes[s] ||= fakeNode());
  card._nodes = nodes;
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  return card;
};
const click = (card, sel) => card._nodes[sel].listeners.click({ stopPropagation() {} });
const HEATER = { entity: "water_heater.explorer" };

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["water-heater-card", "water-heater-mini-card"]) {
    assert.ok(wh.customElements.get(tag), tag);
    assert.ok(wh.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(wh.window.customCards.map((c) => c.type)), ["water-heater-card", "water-heater-mini-card"]);
});

test("discovery: water_heater entities first, then the switches named like one; the roles on the device", () => {
  const h = makeHass();
  assert.deepEqual(json(wh.whHeaters(h)), ["water_heater.explorer", "switch.cumulus"]);
  const r = wh.whFind(h, "water_heater.explorer");
  assert.equal(r.power, "sensor.explorer_power");
  assert.equal(r.energy, "sensor.explorer_energy_today");
  assert.equal(r.litres, "sensor.explorer_v40_water_volume");
  assert.equal(r.boost, "switch.explorer_boost");
  assert.equal(r.error, "sensor.explorer_error");
  assert.equal(r.temperature, undefined, "an outdoor probe is not the water's");
  assert.equal(wh.whFind(h, "water_heater.explorer", { power: "sensor.cumulus_power" }).power, "sensor.cumulus_power");
  assert.deepEqual(json(cards["water-heater-card"].getStubConfig(h)), HEATER);
});

test("hot water: reported, else estimated from the temperature", () => {
  const est = wh.whHotWater({ temp: 55, target: 55, cold: 15, capacity: 200, shower: 50 });
  assert.equal(est.share, 1);
  assert.equal(est.litres, 320);
  assert.equal(est.showers, 6);
  const part = wh.whHotWater({ temp: 50, target: 55, cold: 15, capacity: 200 });
  assert.equal(part.share, 0.875);
  assert.equal(part.litres, 280);
  // Lukewarm water makes no water at 40 °C.
  const tepid = wh.whHotWater({ temp: 30, target: 60 });
  assert.deepEqual([tepid.share, tepid.litres, tepid.showers], [0, 0, 0]);
  // A cold water reading 35 °C or more (a misread probe) never divides by zero.
  const odd = wh.whHotWater({ temp: 55, target: 55, cold: 40 });
  assert.ok(Number.isFinite(odd.litres));
  assert.equal(odd.litres, 320);
  assert.equal(wh.whHotWater({ litres: 186, target: 55 }).showers, 3);
  assert.equal(wh.whHotWater({ level: 72, showers: 4 }).share, 0.72);
  assert.equal(wh.whHotWater({}).share, null);
});

test("full card: header, illustration, tiles and controls while heating", () => {
  const card = make("water-heater-card", HEATER);
  const m = card._items;
  assert.equal(m.state, "heating");
  assert.equal(m.showers, 3);
  assert.equal(m.litres, 185);
  assert.equal(m.heatPump, true, "Explorer: a heat pump");
  const html = card.shadowRoot.innerHTML;
  // The illustrated header: the state as the subtitle, the area and model as the title's tooltip, the bare tank in the
  // utility room (no second tank below), the panel's readings under it.
  assert.match(html, /class="banner"/);
  // The state is the status pill right after the title; the temperature is on the tank and on its own tile (#42).
  assert.match(html, /<div class="trow"><div class="title">[^<]*<\/div><span class="bpill" title="[^"]*" aria-label="[^"]*"><span class="bdot"><\/span><span class="bpt">Heating<\/span>/);
  assert.doesNotMatch(html, /class="subt"/);
  assert.match(html, /class="xt wt act-water"[\s\S]*?Water<\/span>[\s\S]*?54<small>°C/);
  assert.match(html, /title="Utility room · Explorer v4"/);
  assert.match(html, /ha-icon icon="mdi:water-boiler"/);
  assert.match(html, /<g class="tank"/);
  assert.doesNotMatch(html, /class="scene"/);
  assert.match(html, /class="pl"/, "the hot pipe pulses while it heats");
  assert.match(html, /animateTransform/, "the fan turns");
  assert.match(html, /<b>≈ 3<\/b><span>showers/);
  assert.match(html, /185 L at 40 °C/);
  assert.match(html, /Heating to 55 °C/);
  assert.match(html, /Power[\s\S]*0.6<small>kW[\s\S]*Today[\s\S]*2.1<small>kWh[\s\S]*Mode[\s\S]*Auto/);
  assert.match(html, /data-mode="eco"[\s\S]*data-mode="auto"[\s\S]*data-mode="boost"/);
  assert.doesNotMatch(html, /data-mode="off"/);
  assert.doesNotMatch(html, /act-boost/, "boost is a mode: no extra button");
  assert.match(html, /act-away" data-k="away" aria-pressed="false">[\s\S]*?<span>Away<\/span>/);
  assert.match(html, /55 °C<\/b>/);
  assert.match(html, /class="seg" role="group" aria-label="Target 55 °C"/);
});

test("illustration: the drops follow the showers when the share of hot water is unknown; a geyser is no heat pump", () => {
  const h = makeHass();
  h.entities["sensor.explorer_showers"] = { device_id: "explorer", platform: "ariston" };
  h.states["sensor.explorer_showers"] = st("sensor.explorer_showers", "4", { friendly_name: "Water heater Showers" });
  delete h.states["sensor.explorer_v40_water_volume"];
  delete h.states["water_heater.explorer"].attributes.current_temperature;
  const card = make("water-heater-card", HEATER, h);
  assert.equal(card._items.share, null);
  assert.equal(card._items.showers, 4);
  assert.equal((card.shadowRoot.innerHTML.match(/scale\(.62\)" d="[^"]+" fill="#e8590c"/g) || []).length, 4);
  const g = makeHass();
  g.devices.geyser = { name: "Geyser", model: "Geyserwise Max" };
  g.entities["water_heater.geyser"] = { device_id: "geyser", platform: "geyserwise" };
  g.states["water_heater.geyser"] = st("water_heater.geyser", "eco", { operation_mode: "eco", operation_list: ["eco", "boost"], current_temperature: 60, temperature: 60 });
  assert.equal(make("water-heater-card", { entity: "water_heater.geyser" }, g)._items.heatPump, false);
});

test("actions: target, away, mode", () => {
  const h = makeHass();
  const card = make("water-heater-card", HEATER, h);
  click(card, ".act-raise");
  click(card, ".act-away");
  assert.deepEqual(json(h.calls), [
    ["water_heater", "set_temperature", { entity_id: "water_heater.explorer", temperature: 56 }],
    ["water_heater", "set_away_mode", { entity_id: "water_heater.explorer", away_mode: true }],
  ]);
  const max = make("water-heater-card", HEATER, makeHass({ target: 62 }));
  assert.match(max.shadowRoot.innerHTML, /act-raise"[^>]*disabled/);
});

test("states: ready, boost, away, off, error, offline", () => {
  assert.equal(make("water-heater-card", HEATER, makeHass({ temp: 55, power: "0" }))._items.state, "ready");
  assert.equal(make("water-heater-card", HEATER, makeHass({ mode: "boost" }))._items.state, "boost");
  assert.equal(make("water-heater-card", HEATER, makeHass({ boost: "on" }))._items.state, "boost", "the boost switch");
  const away = make("water-heater-card", HEATER, makeHass({ away: "on", power: "0" }));
  assert.equal(away._items.state, "away");
  assert.match(away.shadowRoot.innerHTML, /Back home/);
  assert.equal(make("water-heater-card", HEATER, makeHass({ mode: "off" }))._items.state, "off");
  const err = make("water-heater-card", HEATER, makeHass({ error: "E21 probe fault" }));
  assert.equal(err._items.state, "error");
  assert.match(err.shadowRoot.innerHTML, /E21 probe fault/);
  const h = makeHass();
  h.states["water_heater.explorer"] = st("water_heater.explorer", "unavailable");
  assert.equal(make("water-heater-card", HEATER, h)._items.state, "offline");
  const noPower = makeHass({ temp: 40, target: 55 });
  delete noPower.states["sensor.explorer_power"];
  assert.equal(make("water-heater-card", HEATER, noPower)._items.state, "heating", "well below the target");
});

test("discovery: a bottom probe is no cold inlet, a plug's own temperature is no water temperature", () => {
  const h = makeHass();
  h.entities["sensor.explorer_bottom_tank_water_temperature"] = { device_id: "explorer", platform: "overkiz" };
  h.states["sensor.explorer_bottom_tank_water_temperature"] = st("sensor.explorer_bottom_tank_water_temperature", "40", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Water heater Bottom tank water temperature" });
  assert.notEqual(wh.whFind(h, "water_heater.explorer").inlet, "sensor.explorer_bottom_tank_water_temperature");
  h.entities["sensor.cumulus_device_temperature"] = { device_id: "plug", platform: "shelly", entity_category: "diagnostic" };
  h.states["sensor.cumulus_device_temperature"] = st("sensor.cumulus_device_temperature", "47", { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Cumulus Device temperature" });
  assert.equal(wh.whFind(h, "switch.cumulus").temperature, undefined);
});

test("high_demand is a lasting mode, not a boost", () => {
  const h = makeHass({ mode: "high_demand", temp: 55, power: "0" });
  assert.equal(make("water-heater-card", HEATER, h)._items.state, "ready");
});

test("the away button follows the away mode while the water heater is off", () => {
  const h = makeHass({ mode: "off" });
  const card = make("water-heater-card", HEATER, h);
  assert.match(card.shadowRoot.innerHTML, /<span>Away<\/span>/);
  const on = { ...h, states: { ...h.states, "water_heater.explorer": { ...h.states["water_heater.explorer"], attributes: { ...h.states["water_heater.explorer"].attributes, away_mode: "on" } } } };
  card.hass = on;
  assert.equal(card._items.state, "off");
  assert.match(card.shadowRoot.innerHTML, /Back home/);
});

test("temperatures sent as text: the target steps as numbers; quick presses add up", () => {
  const h = makeHass();
  const a = h.states["water_heater.explorer"].attributes;
  Object.assign(a, { temperature: "55", current_temperature: "54", min_temp: "50", max_temp: "62", target_temp_step: "1" });
  const card = make("water-heater-card", HEATER, h);
  click(card, ".act-raise");
  click(card, ".act-raise");
  click(card, ".act-lower");
  assert.deepEqual(json(h.calls.map((c) => c[2].temperature)), [56, 57, 56]);
  assert.equal(card._nodes[".seg b"].textContent, "56 °C");
});

test("roles found once their states arrive (after a restart)", () => {
  const h = makeHass();
  const early = { ...h, states: { ...h.states } };
  delete early.states["sensor.explorer_v40_water_volume"];
  delete early.states["sensor.explorer_power"];
  const card = make("water-heater-card", HEATER, early);
  assert.equal(card._items.watts, null);
  card.hass = h;
  assert.equal(card._items.litres, 185);
  assert.equal(card._items.watts, 620);
});

test("redraws only when something shown changes", () => {
  const h = makeHass();
  const card = make("water-heater-card", HEATER, h);
  let writes = 0;
  let html = card.shadowRoot.innerHTML;
  Object.defineProperty(card.shadowRoot, "innerHTML", { get: () => html, set: (v) => { writes++; html = v; } });
  for (let i = 1; i <= 50; i++) {
    card.hass = { ...h, states: { ...h.states, "sensor.explorer_energy_today": st("sensor.explorer_energy_today", String(2.1 + i * 0.0001), { device_class: "energy", unit_of_measurement: "kWh", friendly_name: "Water heater Energy today" }) } };
  }
  assert.equal(writes, 0);
});

test("no water heater: a message; no reading: a grey tank; a long error is cut in the scene", () => {
  const none = makeHass();
  none.states = {};
  none.entities = {};
  const card = make("water-heater-card", {}, none);
  assert.match(card.shadowRoot.innerHTML, /No water heater found/);
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="scene"/);
  const bare = makeHass();
  delete bare.states["sensor.explorer_v40_water_volume"];
  delete bare.states["water_heater.explorer"].attributes.current_temperature;
  const grey = make("water-heater-card", HEATER, bare);
  assert.equal(grey._items.share, null);
  assert.match(grey.shadowRoot.innerHTML, /height="66" fill="#c3cad4"/);
  const error = makeHass({ error: "E21 · Upper temperature probe fault, call the installer" });
  const long = make("water-heater-card", { ...HEATER, illustration: false }, error);
  assert.match(long.shadowRoot.innerHTML, /<text[^>]*>E21 · Upper temperature pro…<\/text>/);
  assert.match(long.shadowRoot.innerHTML, /class="sl">[^<]*call the installer/);
  // Under the banner, the note is HTML: whole, wrapped by CSS.
  assert.match(make("water-heater-card", HEATER, error).shadowRoot.innerHTML, /class="nt">E21 · Upper temperature probe fault, call the installer</);
});

test("away: the pill says Away, the date is in the panel and the tile", () => {
  const h = makeHass({ away: "on", power: "0" });
  h.entities["sensor.explorer_away_end"] = { device_id: "explorer", platform: "overkiz" };
  h.states["sensor.explorer_away_end"] = st("sensor.explorer_away_end", "2026-11-21T18:00:00+00:00", { device_class: "timestamp", friendly_name: "Water heater Away mode end" });
  const card = make("water-heater-card", HEATER, h);
  assert.equal(card._status(card._items), "Away");
});

test("a cumulus on a relay: the probe, the plug's power, heat now / stop", () => {
  const h = makeHass();
  const card = make("water-heater-card", { entity: "switch.cumulus", temperature: "sensor.cumulus_temperature", tariff: "sensor.tariff", capacity: 150 }, h);
  const m = card._items;
  assert.equal(m.state, "heating");
  assert.equal(m.temp, 48);
  assert.equal(m.heatPump, false);
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /2.4<small>kW/);
  assert.match(html, /Tariff[\s\S]*Off-peak/);
  assert.doesNotMatch(html, /type="rotate"/, "no heat pump");
  assert.match(html, /Stop/);
  click(card, ".act-relay");
  assert.deepEqual(json(h.calls), [["switch", "turn_off", { entity_id: "switch.cumulus" }]]);
  const off = make("water-heater-card", { entity: "switch.cumulus" }, makeHass({ relay: "off" }));
  assert.equal(off._items.state, "ready");
  assert.match(off.shadowRoot.innerHTML, /Heat now/);
});

test("a PV-routed tank: a power sensor as entity, read-only, today's energy split grid / solar", () => {
  const h = makeHass();
  const pw = (v) => st("sensor.puissance_ecs", v, { device_class: "power", unit_of_measurement: "W", friendly_name: "Puissance ECS" });
  const kwh = (id, v, unit = "kWh") => st(id, v, { device_class: "energy", unit_of_measurement: unit, friendly_name: id });
  h.states = {
    ...h.states,
    "sensor.puissance_ecs": pw("1840"),
    "sensor.consommation_ecs_reseau_journaliere": kwh("sensor.consommation_ecs_reseau_journaliere", "1.56"),
    "sensor.consommation_ecs_solaire_journaliere": kwh("sensor.consommation_ecs_solaire_journaliere", "840", "Wh"),
  };
  const config = {
    entity: "sensor.puissance_ecs",
    entities: { energy_grid: "sensor.consommation_ecs_reseau_journaliere", energy_solar: "sensor.consommation_ecs_solaire_journaliere" },
  };
  const card = make("water-heater-card", config, h);
  const m = card._items;
  assert.equal(m.state, "heating", "heating from its own power");
  assert.equal(m.watts, 1840);
  assert.equal(m.relayId, null, "a sensor is no relay");
  assert.equal(m.energy, 2.4);
  assert.equal(Math.round(m.solarShare * 100), 35);
  const html = card.shadowRoot.innerHTML;
  assert.doesNotMatch(html, /act-relay|Heat now/);
  assert.match(html, /1.8<small>kW/);
  assert.match(html, /Today[\s\S]*2.4<small>kWh<\/small><\/span><span class="xs"><svg[^>]*>[\s\S]*?<\/svg><span>35% solar/);
  // Its solar panel in the illustration: by day, the sun and the current running to the tank while it heats.
  assert.equal(m.solar, true);
  assert.match(html, /<g class="pv">[\s\S]*stroke-dasharray="5 4"[\s\S]*stroke-dashoffset/);
  // By night the moon, and no current: the off-peak forcing comes from the grid.
  const night = make("water-heater-card", config, { ...h, states: { ...h.states, "sun.sun": st("sun.sun", "below_horizon") } });
  assert.equal(night._items.night, true);
  assert.doesNotMatch(night.shadowRoot.innerHTML.replace(/<style>[\s\S]*?<\/style>/, ""), /stroke-dashoffset/);
  assert.match(night.shadowRoot.innerHTML, /<g class="pv">[\s\S]*fill="#f1ecd2"/);
  // No panel for a water heater that is not PV-routed.
  assert.doesNotMatch(make("water-heater-card", HEATER).shadowRoot.innerHTML, /class="pv"/);
  // Below the 50 W rule, the tank is ready; only one half of the split still gives a share.
  h.states = { ...h.states, "sensor.puissance_ecs": pw("12") };
  delete h.states["sensor.consommation_ecs_solaire_journaliere"];
  const idle = make("water-heater-card", config, h);
  assert.equal(idle._items.state, "ready");
  assert.equal(idle._items.solarShare, 0);
});

test("discovery: the grid / solar split by name on the device", () => {
  const h = makeHass();
  const kwh = (id, name) => st(id, "1", { device_class: "energy", unit_of_measurement: "kWh", friendly_name: name });
  h.states = { ...h.states, "sensor.ecs_grid": kwh("sensor.ecs_grid", "Water heater grid energy"), "sensor.ecs_pv": kwh("sensor.ecs_pv", "Water heater solar energy") };
  h.entities = { ...h.entities, "sensor.ecs_grid": { device_id: "explorer" }, "sensor.ecs_pv": { device_id: "explorer" } };
  const r = wh.whFind(h, "water_heater.explorer");
  assert.equal(r.energy_solar, "sensor.ecs_pv");
  assert.equal(r.energy_grid, "sensor.ecs_grid");
});

test("options: no illustration, no animation, no controls", () => {
  const card = make("water-heater-card", { ...HEATER, show_scene: false, show_controls: false });
  assert.doesNotMatch(card.shadowRoot.innerHTML, /class="scene"|class="ctl"/);
  assert.doesNotMatch(make("water-heater-card", { ...HEATER, animations: false }).shadowRoot.innerHTML, /<animate/);
});

test("mini card: the readings as pills, a ring badge", () => {
  const mini = make("water-heater-mini-card", HEATER);
  const html = mini.shadowRoot.innerHTML;
  assert.match(html, /Heating/);
  assert.match(html, /54 °C/);
  assert.match(html, /≈ 3 showers/);
  assert.equal(mini._config.zoom, true);
  // The same 90 px banner: the ring around the state's icon, the readings as chips, the tank at the right.
  assert.match(html, /<ha-card class="lvl-heating bn">[\s\S]*class="banner"/);
  assert.match(html, /class="ringb"[\s\S]*ha-icon icon="mdi:water-boiler"/);
  assert.match(html, /<span class="bpt">Heating<\/span>[\s\S]*<div class="rs">[\s\S]*class="r pill dim"/, "the state in the pill, the readings as chips");
  assert.match(html, /<g class="tank"/);
  // illustration: false keeps the two-line mini card.
  assert.match(make("water-heater-mini-card", { ...HEATER, illustration: false }).shadowRoot.innerHTML, /class="mini"/);
});

test("banner: night by illustration_theme, else the dark theme alone; classic header on demand", () => {
  const h = makeHass();
  const html = (config, hass = h) => make("water-heater-card", { ...HEATER, ...config }, hass).shadowRoot.innerHTML;
  assert.match(html({}), /class="banner"/, "no sun, light theme: day");
  assert.match(html({ illustration_theme: "night" }), /class="banner night"/);
  assert.match(html({}, { ...h, themes: { darkMode: true } }), /class="banner night"/, "no sun: the dark theme");
  const sunUp = { ...h, themes: { darkMode: true }, states: { ...h.states, "sun.sun": st("sun.sun", "above_horizon") } };
  assert.match(html({}, sunUp), /class="banner night"/, "the dark theme gives the night even while the sun is up");
  assert.match(html({}, { ...sunUp, themes: { darkMode: false } }), /class="banner"/, "a light theme with the sun up: day");
  assert.match(html({ illustration_theme: "day" }, sunUp), /class="banner"/, "forced day wins over the dark theme");
  assert.match(html({ illustration_theme: "night" }, { ...sunUp, themes: { darkMode: false } }), /class="banner night"/);
  assert.match(html({ illustration_theme: "day" }, { ...h, states: { ...h.states, "sun.sun": st("sun.sun", "below_horizon") } }), /class="banner"/);
  const sunDown = { ...h, states: { ...h.states, "sun.sun": st("sun.sun", "below_horizon") } };
  assert.match(html({}, sunDown), /class="banner"/, "a light theme after sunset: day");
  assert.match(html({}, { ...sunDown, themes: { darkMode: true } }), /class="banner night"/);
  // illustration: false: the classic header and the big illustration.
  const classic = html({ illustration: false });
  assert.doesNotMatch(classic, /class="banner/);
  assert.match(classic, /class="scene"/);
  assert.match(classic, /≈ 3<tspan[^>]*>showers/);
  // Away: the grey icon; no pulsing pipe while not heating.
  const away = html({}, makeHass({ away: "on", power: "0" }));
  assert.match(away, /ha-icon icon="mdi:bag-suitcase-outline"/);
  assert.doesNotMatch(away, /class="pl"/);
  assert.doesNotMatch(html({ animations: false }), /class="pl"/);
});

test("editors: defaults stay out of the YAML, every field has a label", () => {
  const flat = (schema) => schema.flatMap((f) => (f.schema ? flat(f.schema) : [f]));
  for (const tag of ["water-heater-card", "water-heater-mini-card"]) {
    const ed = new (wh.customElements.get(`${tag}-editor`))();
    ed.appendChild = () => {};
    ed.setConfig({ type: `custom:${tag}`, ...HEATER });
    ed.hass = makeHass();
    for (const f of flat(ed._form.schema)) {
      assert.notEqual(ed._form.computeLabel(f), `ed_${f.name}`, `${tag}: no label for ${f.name}`);
      const helper = ed._form.computeHelper(f);
      if (helper !== undefined) assert.notEqual(helper, `ed_${f.name}_helper`, `${tag}: no helper for ${f.name}`);
    }
    let out;
    ed.dispatchEvent = (e) => (out = e.detail.config);
    ed._form.listeners["value-changed"]({ detail: { value: { type: `custom:${tag}`, ...HEATER, show_scene: true, animations: true } } });
    assert.deepEqual(json(out), { type: `custom:${tag}`, ...HEATER });
  }
});

test("editors: schema and labels set again once the language's translations are in", () => {
  // Until its file has loaded, a language reads the English texts (scripts/i18n-split.mjs).
  const tables = [wh.WH_I18N, wh.RC_I18N];
  const saved = tables.map((t) => ({ ...t.fr }));
  for (const t of tables) for (const k of Object.keys(t.fr)) t.fr[k] = t.en[k];
  try {
    const ed = new (wh.customElements.get("water-heater-card-editor"))();
    ed.appendChild = () => {};
    const config = { type: "custom:water-heater-card", ...HEATER, language: "fr" };
    ed.setConfig(config);
    ed.hass = makeHass();
    const form = ed._form;
    const [schema, label] = [form.schema, form.computeLabel];
    assert.equal(label({ name: "show_title" }), wh.RC_I18N.en.ed_show_title);
    tables.forEach((t, i) => {
      Object.assign(t.fr, saved[i]);
    });
    // The redraw the translations loader asks for once the file is in: the same config object.
    ed.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.notEqual(form.computeLabel, label);
    assert.equal(form.computeLabel({ name: "show_title" }), saved[1].ed_show_title);
  } finally {
    tables.forEach((t, i) => {
      Object.assign(t.fr, saved[i]);
    });
  }
});

test("translations: every language has every key of English, with the same placeholders", () => {
  const LANGS = ["en", "fr", "de", "es", "sr", "sr-Latn", "it", "nl", "pt", "pl", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];
  const vars = (s) => s.match(/\{\w+\}/g)?.sort() ?? [];
  for (const [name, table] of [["shared", wh.RC_I18N], ["wh", wh.WH_I18N]]) {
    assert.deepEqual(json(Object.keys(table)), LANGS, name);
    const ref = json(Object.keys(table.en)).sort();
    for (const lang of LANGS) {
      const keys = json(Object.keys(table[lang])).filter((k) => !["open_f", "closed_f"].includes(k) && !k.endsWith("_few"));
      assert.deepEqual(keys.sort(), ref, `${name}.${lang}`);
      for (const k of ref) assert.deepEqual(json(vars(table[lang][k])), json(vars(table.en[k])), `${name}.${lang}.${k}`);
    }
  }
  const fr = make("water-heater-card", { ...HEATER, language: "fr" });
  assert.equal(fr._status(fr._items), "En chauffe · 54 °C");
  assert.equal(fr._showers(fr._items).label, "douches");
});

test("show_subtitle: false hides the room and model under the title, in both headers", () => {
  for (const illustration of [true, false]) {
    assert.match(make("water-heater-card", { ...HEATER, illustration }).shadowRoot.innerHTML, /Utility room · Explorer v4/);
    assert.doesNotMatch(make("water-heater-card", { ...HEATER, illustration, show_subtitle: false }).shadowRoot.innerHTML, /Utility room|Explorer v4/);
  }
});

test("away and boost as input_boolean helpers (entities): turned on and off in their own domain", () => {
  const h = makeHass();
  const a = h.states["water_heater.explorer"].attributes;
  delete a.away_mode;
  h.states["input_boolean.away"] = st("input_boolean.away", "off", { friendly_name: "Away" });
  h.states["input_boolean.boost"] = st("input_boolean.boost", "on", { friendly_name: "Boost" });
  const card = make("water-heater-card", { ...HEATER, entities: { away: "input_boolean.away", boost: "input_boolean.boost" } }, h);
  click(card, ".act-away");
  click(card, ".act-boost");
  assert.deepEqual(json(h.calls), [
    ["input_boolean", "turn_on", { entity_id: "input_boolean.away" }],
    ["input_boolean", "turn_off", { entity_id: "input_boolean.boost" }],
  ]);
});

test("the roles are found again only when a state of the water heater's own device changes", () => {
  const h = makeHass();
  const card = make("water-heater-card", HEATER, h);
  const found = card._memo.find.value;
  card.hass = { ...h, states: { ...h.states, "sensor.tariff": st("sensor.tariff", "Peak") } };
  assert.equal(card._memo.find.value, found);
  card.hass = { ...h, states: { ...h.states, "sensor.explorer_power": st("sensor.explorer_power", "0", { device_class: "power", unit_of_measurement: "W" }) } };
  assert.notEqual(card._memo.find.value, found);
});

// The water's temperature (#42): its tile, the 24 h curve behind it and what a tap opens.
const curveHass = (rows) => {
  const h = makeHass();
  h.ws = [];
  h.callWS = async (msg) => {
    h.ws.push(msg);
    return { [msg.entity_ids[0]]: rows };
  };
  return h;
};
const ago = (hours) => (Date.now() - hours * 3600e3) / 1000;

test("water temperature: the curve of the water heater's own attribute, broken where it was not known", async () => {
  const at = (t, hours) => ({ s: "auto", a: t == null ? {} : { current_temperature: t }, lu: ago(hours) });
  const h = curveHass([at(44, 24), at(58, 12), at(null, 8), at(54, 4)]);
  const card = make("water-heater-card", HEATER, h);
  await card._load;
  assert.equal(h.ws[0].no_attributes, false, "the temperature is an attribute");
  const html = card.shadowRoot.innerHTML;
  assert.match(html, /class="wr">24 h · 44–58 °C</);
  assert.equal((html.match(/class="wl" d="([^"]*)"/)[1].match(/M/g) || []).length, 2, "two runs, a hole between them");
  assert.equal(card._items.waterId, "water_heater.explorer");
});

test("water temperature: the sensor of `temperature`, which a tap opens; no curve without a history", async () => {
  const h = curveHass([{ s: "48", lu: ago(20) }, { s: "unavailable", lu: ago(2) }]);
  h.states["sensor.probe"] = st("sensor.probe", "48", { unit_of_measurement: "°C", device_class: "temperature" });
  const card = make("water-heater-card", { ...HEATER, temperature: "sensor.probe" }, h);
  await card._load;
  assert.deepEqual(json(h.ws[0].entity_ids), ["sensor.probe"]);
  assert.equal(h.ws[0].no_attributes, true);
  assert.equal(card._items.waterId, "sensor.probe");
  assert.match(card.shadowRoot.innerHTML, /class="wr">24 h · 48 °C</);
  const failing = curveHass([]);
  failing.callWS = async () => {
    throw new Error("no recorder");
  };
  const bare = make("water-heater-card", HEATER, failing);
  await bare._load;
  assert.match(bare.shadowRoot.innerHTML, /act-water/);
  assert.doesNotMatch(bare.shadowRoot.innerHTML, /class="wc"/);
});

// Cost and heating (#107): the meters' long-term statistics and today's history, read through hass.callWS.
const H = 3600 * 1000;
const costHass = () => {
  const now = new Date();
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const before = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const h = makeHass();
  h.ws = [];
  h.callWS = async (msg) => {
    h.ws.push(msg);
    if (msg.type === "recorder/statistics_during_period")
      return {
        "sensor.tank_energy": [
          { start: before, change: 4 },
          { start: month, change: 2 },
          { start: month + 24 * H, change: 1 },
        ],
        "sensor.hot_water": [
          { start: before, change: 0.1 },
          { start: month, change: 0.1 },
          { start: month + 24 * H, change: 0 },
        ],
      };
    const s = (state, t) => ({ s: state, lu: (midnight + t) / 1000 });
    return {
      "sensor.explorer_power": [s("0", 0), s("620", 2 * H), s("0", 3 * H), s("2000", 18 * H), s("0", 18.25 * H)],
      "sensor.tariff": [s("Off-peak", 0), s("Peak", 6 * H)],
    };
  };
  return h;
};
const COST = { ...HEATER, energy_meter: "sensor.tank_energy", water_meter: "sensor.hot_water", energy_price: 0.2, water_price: 4, tariff: "sensor.tariff" };

test("cost: the m³ of hot water, its electricity and water, the standby days, against the period before", async () => {
  const h = costHass();
  const card = make("water-heater-card", COST, h);
  await card._load;
  const html = card.shadowRoot.innerHTML;
  const stats = h.ws.find((m) => m.type === "recorder/statistics_during_period");
  assert.deepEqual(json(stats.statistic_ids), ["sensor.tank_energy", "sensor.hot_water"]);
  assert.equal(stats.period, "day");
  assert.match(html, /€10\.00<\/b><span>per m³ of hot water/);
  assert.match(html, /-17% vs previous/);
  assert.match(html, /Electricity<\/span><\/span><span class="xv">€0\.60<\/span><span class="cx">3\.0 kWh/);
  assert.match(html, /Hot water<\/span><\/span><span class="xv">€0\.40<\/span><span class="cx">0\.10 m³/);
  assert.match(html, /Standby<\/span><\/span><span class="xv">€0\.20<\/span><span class="cx">1 day · 1\.0 kWh/);
  assert.match(html, /class="per on" data-p="month"/);
  // Another period: read again from its own start.
  card._period = "day";
  card._render();
  await card._load;
  const day = h.ws.filter((m) => m.type === "recorder/statistics_during_period").at(-1);
  const now = new Date();
  assert.equal(day.start_time, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toISOString());
  // Not read again before WH_REFRESH.
  const n = h.ws.length;
  card.hass = { ...h };
  assert.equal(h.ws.length, n);
});

test("heating strip: today's spans on the off-peak hours, the part at the peak rate in the alert colour", async () => {
  const h = costHass();
  const card = make("water-heater-card", COST, h);
  await card._load;
  const html = card.shadowRoot.innerHTML;
  const hist = h.ws.find((m) => m.type === "history/history_during_period");
  assert.deepEqual(json(hist.entity_ids), ["sensor.explorer_power", "sensor.tariff"]);
  assert.match(html, /Today’s heating<\/span><span class="cxs">1 h 15 · 15 min at peak rate/);
  assert.equal((html.match(/<i class="run"/g) || []).length, 2);
  assert.equal((html.match(/<i class="pk"/g) || []).length, 1);
  assert.equal((html.match(/<i class="hc"/g) || []).length, 1);
  assert.doesNotMatch(html, /<i class="so"/, "no solar without the tank's grid / solar meters");
  // Without a tariff nor a meter, no strip: the temperature alone is read; show_cost / show_timeline: false hide them.
  const plainHass = costHass();
  await make("water-heater-card", HEATER, plainHass)._load;
  assert.deepEqual(plainHass.ws.map((m) => json(m.entity_ids)), [["water_heater.explorer"]]);
  const off = make("water-heater-card", { ...COST, show_cost: false, show_timeline: false }, costHass());
  await off._load;
  assert.doesNotMatch(off.shadowRoot.innerHTML, /class="tl"|class="cpm"/);
});

test("heating strip: a PV-routed tank's heating outside the off-peak hours is solar only when the solar meter counted it", async () => {
  const midnight = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const s = (state, t) => ({ s: state, lu: (midnight + t) / 1000 });
  const PV = { ...COST, entities: { energy_solar: "sensor.tank_solar", energy_grid: "sensor.tank_grid" } };
  // The 18:00-18:15 run (outside the off-peak hours): which meter counted it?
  const strip = async (solar, grid) => {
    const h = costHass();
    for (const id of ["sensor.tank_solar", "sensor.tank_grid"])
      h.states[id] = { entity_id: id, state: "1", attributes: { unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" } };
    const base = h.callWS;
    h.callWS = async (msg) => {
      const res = await base(msg);
      return msg.type === "history/history_during_period" ? { ...res, "sensor.tank_solar": solar.map(([v, t]) => s(v, t)), "sensor.tank_grid": grid.map(([v, t]) => s(v, t)) } : res;
    };
    const card = make("water-heater-card", PV, h);
    await card._load;
    return { html: card.shadowRoot.innerHTML, hist: h.ws.find((m) => m.type === "history/history_during_period") };
  };
  // Only the solar meter rose (read a minute after the run): solar, in the solar colour, not the peak rate.
  let { html, hist } = await strip([["0", 0], ["0.5", 18.27 * H]], [["0.6", 0], ["1.2", 3 * H]]);
  assert.deepEqual(json(hist.entity_ids), ["sensor.explorer_power", "sensor.tariff", "sensor.tank_solar", "sensor.tank_grid"]);
  assert.equal((html.match(/<i class="so"/g) || []).length, 1);
  assert.equal((html.match(/<i class="pk"/g) || []).length, 0);
  assert.match(html, /1 h 15 · 15 min on solar</);
  assert.match(html, /<span class="so">Solar<\/span>/);
  // The grid meter rose too: not sure it was solar, so it stays at the peak rate.
  ({ html } = await strip([["0", 0], ["0.5", 18.27 * H]], [["0.6", 0], ["0.9", 18.2 * H]]));
  assert.equal((html.match(/<i class="so"/g) || []).length, 0);
  assert.equal((html.match(/<i class="pk"/g) || []).length, 1);
  assert.match(html, /15 min at peak rate/);
  // No meter moved: not solar either.
  ({ html } = await strip([["0", 0]], [["0.6", 0]]));
  assert.equal((html.match(/<i class="so"/g) || []).length, 0);
});

test("cost helpers: periods, off-peak states, peak parts, tally without prices", () => {
  const [w, pw] = wh.whPeriodStart("week", new Date(2026, 10, 22, 13));
  assert.equal(w.getDate(), 16);
  assert.equal(pw.getDate(), 9);
  assert.equal(wh.whPeriodStart("week", new Date(2026, 10, 22, 13), false)[0].getDate(), 22);
  assert.equal(wh.whPeriodStart("year", new Date(2026, 10, 22))[1].getFullYear(), 2025);
  for (const s of ["HC", "Off-peak", "heures_creuses", "Heures Creuses"]) assert.ok(wh.whOffPeak("sensor.t", s), s);
  for (const s of ["HP", "Peak", "heures_pleines"]) assert.ok(!wh.whOffPeak("sensor.t", s), s);
  assert.ok(wh.whOffPeak("binary_sensor.hc", "on"));
  assert.deepEqual(json(wh.whOutside([0, 10], [[2, 4], [8, 12]])), [[0, 2], [4, 8]]);
  const t = wh.whTally([{ e: 2, w: 0.1 }], null, 4);
  assert.equal(t.perM3, null, "no electricity price: no cost per m³");
  assert.equal(t.wCost, 0.4);
  const dyn = wh.whTally([{ e: 1, w: 0.1, pe: 0.3 }, { e: 1, w: 0.1 }], 0.2, 4);
  assert.equal(Math.round(dyn.eCost * 100) / 100, 0.5, "each day at its own mean price, else the price now");
});

test("tariff history prices only new kWh, including after a meter reset", async () => {
  const h = costHass();
  const day = new Date().setHours(0, 0, 0, 0);
  const point = (s, n) => ({ s, lu: day / 1000 + n });
  h.callWS = async (m) => m.type.startsWith("recorder")
    ? { "sensor.tank_energy": [{ start: day, change: 5.835 }] }
    : { "sensor.tariff": [point("HC", 0), point("HP", 2)], "sensor.tank_energy": [point("10", 0), point("15.835", 1), point("15.835", 3)] };
  const card = make("water-heater-card", { ...COST, show_timeline: false, energy_price: undefined, energy_price_peak: 0.17364, energy_price_off_peak: 0.138024 }, h);
  await card._load;
  assert.equal(card._cost.cur[0].pe, 0.138024);
  assert.match(card.shadowRoot.innerHTML, /0[.,]81/);
  const rows = new Map([[day, {}]]);
  h.callWS = async () => ({ "sensor.tariff": [point("HC", 0), point("HP", 2)], "sensor.tank_energy": [point("10", 0), point("12", 2), point("0", 3), point("2", 4)] });
  await card._splitPrices(rows, new Date(day), new Date());
  assert.equal(rows.get(day).pe, (0.138024 + 0.17364) / 2);
});

// Energy today and rolling periods (#45).
const midnightOf = (n = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).getTime();
};
const counterHass = (stats) => {
  const h = makeHass();
  delete h.states["sensor.explorer_energy_today"];
  h.states["sensor.explorer_total"] = st("sensor.explorer_total", "38618", { device_class: "energy", unit_of_measurement: "kWh", friendly_name: "Energy consumption" });
  h.entities["sensor.explorer_total"] = { entity_id: "sensor.explorer_total", device_id: h.entities["water_heater.explorer"].device_id };
  h.ws = [];
  h.callWS = async (msg) => {
    h.ws.push(msg);
    if (msg.type !== "recorder/statistics_during_period") return {};
    return Object.fromEntries(msg.statistic_ids.filter((id) => stats[id]).map((id) => [id, stats[id]]));
  };
  return h;
};
const energyTile = (card) => /class="xl">(Today|Energy)<\/span><\/span><span class="xv">([^<]*)/.exec(card.shadowRoot.innerHTML)?.slice(1);

test("energy tile: a counter shows today's share of its statistics, never its total", async () => {
  const h = counterHass({ "sensor.explorer_total": [{ start: midnightOf(1), change: 9 }, { start: midnightOf(), change: 4 }] });
  const card = make("water-heater-card", HEATER, h);
  assert.deepEqual(json(energyTile(card)), ["Today", "…"]);
  await card._load;
  assert.deepEqual(json(energyTile(card)), ["Today", "4.0"]);
  // Just after midnight: statistics, but nothing yet today.
  const early = make("water-heater-card", HEATER, counterHass({ "sensor.explorer_total": [{ start: midnightOf(1), change: 9 }] }));
  await early._load;
  assert.deepEqual(json(energyTile(early)), ["Today", "0.0"]);
  // No statistics: the sensor's own value, without a period.
  const bare = make("water-heater-card", HEATER, counterHass({}));
  await bare._load;
  assert.equal(energyTile(bare)[0], "Energy");
});

test("energy tile: the cost's meter first, so that both say the same; `entities.energy` still wins", async () => {
  const stats = { "sensor.explorer_total": [{ start: midnightOf(), change: 8.3 }], "sensor.tank_energy": [{ start: midnightOf(), change: 4 }] };
  const config = { ...HEATER, energy_meter: "sensor.tank_energy", cost_period: "day" };
  const card = make("water-heater-card", config, counterHass(stats));
  await card._load;
  assert.deepEqual(json(energyTile(card)), ["Today", "4.0"]);
  const own = make("water-heater-card", { ...config, entities: { energy: "sensor.explorer_total" } }, counterHass(stats));
  await own._load;
  assert.deepEqual(json(energyTile(own)), ["Today", "8.3"]);
});

test("period_mode: rolling reads the last 7, 30 and 365 days, today included", async () => {
  const now = new Date(2026, 10, 22, 13);
  const days = (p) => json(wh.whPeriodStart(p, now, true, true).map((d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()]));
  assert.deepEqual(days("day"), [[2026, 11, 22], [2026, 11, 21]]);
  assert.deepEqual(days("week"), [[2026, 11, 16], [2026, 11, 9]]);
  assert.deepEqual(days("month"), [[2026, 10, 24], [2026, 9, 24]]);
  assert.deepEqual(days("year"), [[2025, 11, 23], [2024, 11, 23]]);
  const h = costHass();
  const card = make("water-heater-card", { ...COST, period_mode: "rolling" }, h);
  await card._load;
  const labels = [...card.shadowRoot.innerHTML.matchAll(/class="per[^>]*>([^<]*)/g)].map((x) => x[1]);
  assert.deepEqual(json(labels), ["Day", "7 days", "30 days", "365 days"]);
  const ask = h.ws.find((m) => m.type === "recorder/statistics_during_period");
  assert.equal(Date.parse(ask.start_time), midnightOf(59));
});

test("energy tile: a meter without statistics leaves the device's counter; yesterday's value is not today's", async () => {
  const stats = { "sensor.explorer_total": [{ start: midnightOf(), change: 4 }] };
  const h = counterHass(stats);
  const card = make("water-heater-card", { ...HEATER, energy_meter: "sensor.tank_energy" }, h);
  await card._load;
  assert.deepEqual(json(energyTile(card)), ["Today", "4.0"]);
  // Past midnight: the value read the day before waits for the new one.
  card._today.day = midnightOf(1);
  card._loadSeq++;
  card._render();
  assert.deepEqual(json(energyTile(card)), ["Today", "…"]);
});

test("energy sensor: yesterday's is never today's, whatever the words around", async () => {
  const named = async (friendly_name, stats = {}) => {
    const h = counterHass(stats);
    h.states["sensor.explorer_total"].attributes.friendly_name = friendly_name;
    const card = make("water-heater-card", HEATER, h);
    await card._load;
    return energyTile(card)?.[0];
  };
  assert.equal(await named("Energy yesterday"), undefined);
  assert.equal(await named("Énergie hier"), undefined);
  assert.equal(await named("Holiday home energy"), "Energy");
  assert.equal(await named("Énergie séjour"), "Energy");
  assert.equal(await named("Energy per day"), "Today");
  assert.equal(await named("Énergie du jour"), "Today");
  assert.equal(await named("Consommation journalière"), "Today");
});

test("error: EMS-ESP's last error counts while it lasts, not once it is over", () => {
  const state = (error) => make("water-heater-card", HEATER, makeHass({ error }))._items;
  for (const over of ["--(5136) 14.08.2026 12:05 - 14.08.2026 12:06", "A01(5040) 03.02.2026 07:10 (12 min)"]) {
    assert.notEqual(state(over).state, "error", over);
    assert.equal(state(over).error, null, over);
  }
  for (const open of ["A01(5136) 14.08.2026 12:05 - now", "A01(5040) 03.02.2026 07:10 (0 min)", "A01(5040)", "E21 probe fault"]) assert.equal(state(open).state, "error", open);
});
