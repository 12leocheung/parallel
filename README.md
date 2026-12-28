# Parallel Earth

Two copies of a real island (ten to choose from; the Isle of Wight by default): one follows our rules, in the other you change a rule.

    npm start                                 # then open http://localhost:8000/parallel-earth/
    node run.js --rules                       # list all 39 rules
    node run.js moonMass=0 --years 30 --seeds 6 --csv out.csv

No packages to install. `site/engine.js` is the whole simulation.

## The hub
**Live at https://parallelhub.up.railway.app** (short addresses: `/earth` and `/charms`, set by `short` in `projects.json`).

`server.js` is one website that holds several projects: `/` lists them, `/parallel-earth/` is this simulation, and other projects sit beside it.
To add one, add an entry to `projects.json`: use `folder` for web files kept in this repo, or `url` for a site that runs somewhere else.
It runs on Railway, and every push to `main` redeploys it. The simulation itself runs in each visitor's browser.

## Use it as a template
    const {World}=require('./site/engine.js')        // set globalThis.EARTH_DATA and EARTH_BRAIN first, as run.js does
    const w=new World({kindness:2}, 1); w.run(20); console.log(w.years)
* **Add a rule:** add a line to `RULES`, then read it as `this.R.yourRule` where it should act.
* **Plug in another mind:** `w.describe(person)` and `w.surroundings()` say what a person knows; `w.decide(id,{...})` applies a decision.
* **Matching luck:** every random draw is addressed by (seed, purpose, person, week), so unchanged rules give an identical twin.

## What is law, what is tuned
* **Laws:** gravity between ten bodies, sunlight by latitude and tilt, tidal pull, energy balance, water vapour, carbon dioxide forcing.
* **Simplified models:** crops, soil, illness, ageing (Gompertz), jobs and prices, friendship, families.
* **Tuned to real figures:** constants at the end of `engine.js`, starting tie/mood/birth weights. No rule changes them.
* **Clock:** people decide, act, meet, fall ill, are born and die day by day (`dayPeople`, `lives`). Weather, soil, pay and hiring move weekly; the sky every 3 hours.
* **Learned:** how people spend each day (`tools/train.js`, evolution strategies, then lifelong learning per person).

A rule switches on at January 2027, after three shared years. Brightness does not follow the Sun's mass or gravity, because a real Sun would take millions of years to respond.

## Working backwards
`site/routes.js` turns a wanted outcome into rule changes and a chain of causes. `site/atlas.js` holds how each rule moves each outcome; rebuild it with `node tools/atlas.js` (about 8 minutes) whenever the engine changes. Causal links are listed in `LINKS` and `ROOT`; add your new rule to `ROOT` and to the values in `tools/atlas.js`.

## Overview
`site/overview.js` writes the overviews from measured results. `year()` writes the summary of each year. It uses no AI service. If you add a measure, give it words in `N`.

## Places
`site/places/*.json` holds each island's terrain, towns, population, ages, farmland, climate fit and rule table. To add one:
1. Add its facts to `P` in `tools/make_places.py` and run it with a folder holding `land.json` (Natural Earth `ne_10m_land.geojson`) and `nyc.json`.
2. Add its week-to-week weather swing to `SWING` in `tools/tune_places.js` and run that. It fits heat, seasons, rain and tide to the real records.
3. Run `node tools/places_atlas.js <id>` (about a minute) and then `node tools/scen_atlas.js <id>`, and add the place to `PLACES` in `site/index.html`.

Wages, prices, taxes and habits are the same British-style ones everywhere.

## Scenarios
`site/scenarios.js` lists stories such as an AI takeover. Each one only sets causes (engine rules at full strength); the simulation decides the outcome.
To add one, append it to `LIST`, give it `env:1` if it depends on land, sea or sky, and run `node tools/scen_atlas.js` (about 5 minutes).

## Feasibility
`site/feasible.js` rates rule changes from 0 to 10 on today's Earth. The bands are judgements, kept in one table so you can edit them.

## Checks
    node tools/places_test.js     # ten years in every place; add --rules for every rule at both extremes (6 minutes)
    node tools/overview_test.js   # writes overviews for 12 different universes and checks wording and directions
    node tools/routes_test.js     # proposes routes for nine goals and re-tests them
    node tools/verify.js 10       # our universe against real figures, 8 seeds
    node tools/rules_test.js      # every rule at both extremes, and the identical-twin test
    node tools/sky_test.js        # sky positions against observatory theories
