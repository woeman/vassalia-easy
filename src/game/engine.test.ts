import assert from "node:assert/strict";
import { ATLAS } from "./atlas.ts";
import {
  attack,
  bestAttackFrom,
  claimCost,
  hasBag,
  humanIndex,
  landsOf,
  newGame,
  playRivals,
  recruit,
  settle,
  settleTargets,
  startNextYear,
} from "./engine.ts";

let games = 0;
for (const camp of ATLAS.campaigns) {
  for (let s = 1; s <= 4; s++) {
    const house = camp.houses[(s * 3) % camp.houses.length];
    const guide = camp.guides[s % camp.guides.length];
    let g = newGame(camp, house.id, guide.id, s * 997 + camp.provinces.length);
    g.f.forEach((f, fi) => {
      assert.ok(f.cap >= 0, `${camp.id} missing capital ${f.name}`);
      assert.equal(g.pv[f.cap].o, fi);
      assert.ok(landsOf(g, fi) >= 1);
    });
    assert.equal(g.f.filter((f) => f.human).length, 1);
    assert.ok(g.roll[0] >= 1 && g.roll[0] <= 6);
    let guard = 0;
    while (!g.over && guard++ < 30) {
      assert.equal(g.phase, "act");
      const fi = humanIndex(g);
      const cost = claimCost();
      const spot = settleTargets(g, camp, fi).find(() => hasBag(g.f[fi].res, cost));
      if (spot !== undefined) {
        const r = settle(g, camp, fi, spot);
        assert.equal(r.ok, true);
        if (r.ok) g = r.game;
      }
      for (const r of g.f) {
        for (const k of ["F", "M", "G"] as const) assert.ok(r.res[k] >= 0, "negative goods");
      }
      if (!g.over) g = playRivals(g, camp);
      if (g.phase === "recap") g = startNextYear(g, camp);
    }
    assert.ok(g.over, `stuck ${camp.id}`);
    assert.ok(g.year <= 9);
    games++;
  }
}

const camp = ATLAS.campaigns[0];
let g = newGame(camp, camp.houses[0].id, camp.guides[0].id, 42);
const fi = humanIndex(g);
const illegal = settle(g, camp, fi, g.f[fi].cap);
assert.equal(illegal.ok, false);
const from = g.f[fi].cap;
const foe = g.pv.findIndex((t, i) => t.o > 0 && camp.provinces[from].adj.includes(i));
if (foe >= 0 && bestAttackFrom(g, camp, fi, foe) >= 0) {
  const rep = attack(g, camp, fi, bestAttackFrom(g, camp, fi, foe), foe);
  assert.ok(!("error" in rep));
}
const own = g.pv.findIndex((t) => t.o === fi && t.a < 6);
const rec = recruit(g, camp, fi, own);
assert.equal(rec.ok, true);
console.log(`engine ok ${games} campaigns`);
