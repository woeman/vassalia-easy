# Vassalia — Living Kingdoms

Isolated experimental prototype. This does not change the existing application, its original modes, its GitHub Pages build or main branch. Open index.html with its sibling scripts on a static server. The original Vassalia engine vendor is copied from woeman/Anatolia's js/vendor/three-r14x-orbit.js (MIT notice preserved); typefaces are loaded from the existing vassalia-easy fonts directory. World models are new procedural 3D meshes, not imported final art.

## Intent

A short portrait-first kingdom game where "tall" is genuinely competitive with "wide". Each round gives two orders; the maximum is ten rounds. Scouting takes an order and gold, reveals value the following round, and is mandatory before annexing a free state. A claim costs 4 + local upkeep + risk. Each province has distinct yield and upkeep, and holdings above two impose two gold per additional province in administration. The AI uses identical action costs, border checks, scouting delays and order limits.

Three independent visible investments: markets, military fortifications and religious buildings. Markets add houses, stalls, wagons and guilds; defence adds a watchtower, curtain walls, towers and a keep; renown adds chapel/abbey architecture. Upgrades rise into place; flags and miniature inhabitants move. Use the focus button to zoom in on a selected province and back to the realm. Drag to orbit; pinch or +/- to zoom. The menu has Play or Watch. Watch uses the real decision policy (no hard-coded move sequence), shows a brief rationale, supports pause, speed and uninterrupted Take control.

## Prototype rules

- Prosperity: 18 points. Markets +3 per level, trade treaties +2, and +1 per 4 treasury gold capped at 9. A fortified, rich single capital can win without annexation.
- Renown: 16 points. Religious buildings +4 per level, pacts +2.
- Dominion: 15 points. Each holding +3, each captured rival capital +3 more. Siege opens round 4, requires a stronger neighbouring garrison of at least level 2, and costs gold plus a garrison level. Treaties prevent bilateral sieges.
- Pacts contribute +1 income each round to both parties.
- Ties at victory threshold use normalized progress, combined progress, then treasury. If ten rounds expire, combined capped progress determines the winner, then treasury.
- Two rivals play each round, one oriented toward territory and one toward renown. Rules and numbers are intentionally provisional.

## QA and limitations

Run node prototypes/living-kingdoms/tests/logic-test.cjs from the repo root. The smoke test instantiates genuine Three.js mesh geometry with a mocked renderer, checks order exhaustion, upgrade state, scouting delay, claiming, and simulation completion. A deterministic tall policy (upgrade the market and garrison to level 3, then save) wins prosperity on round 6 with just Crownfield. This is evidence of viability for this map and AI seed, not full balance certification.

Browser QA: actual cloud browser desktop and 390px-wide portrait layout tested on the software 3D fallback (the environment has WebGL disabled). Play transition, raising walls and a keep, independent market upgrade, scout delay/returns, claim cost, focus zoom, Watch, pause, and Take Control verified, including a completed 4× spectator match (round 7 results). The fallback still projects the real world geometry through the very same orthographic camera; WebGL with shadows is preferred where available. Real-device frame rate, pinch gestures, WebGL rendering and all end-game paths need further interactive QA. No phone hardware performance claim.

The direction is deliberately a relief / illuminated atlas with restrained greens, parchment, and heraldic metal. The procedural world currently uses modest low-poly geometry; the next artistic pass should bring highly crafted stone/timber asset detail and lighting closer to the agreed premium miniature aesthetic. New 3D assets are provisional and do not replace any original game's models.

For a phone-width browser review append ?phone=1; ordinary mode adapts automatically to viewport width.
