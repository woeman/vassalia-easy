import { campaignById } from "./atlas.ts";
import type { AttackReport, Bag, Campaign, Faction, Game, ResKey, Tile } from "./types";

export const RES: ResKey[] = ["F", "M", "G"];
export const RN: Record<ResKey, string> = {
  F: "food",
  M: "materials",
  G: "gold",
};
export const MAX_GARRISON = 6;
export const SWAP_RATE = 3;

const EMPTY: Bag = { F: 0, M: 0, G: 0 };

export function bag(partial?: Partial<Bag>): Bag {
  return { F: partial?.F ?? 0, M: partial?.M ?? 0, G: partial?.G ?? 0 };
}

export function addBag(a: Bag, b: Bag): Bag {
  return { F: a.F + b.F, M: a.M + b.M, G: a.G + b.G };
}

export function hasBag(res: Bag, cost: Bag): boolean {
  return RES.every((r) => res[r] >= cost[r]);
}

export function costText(cost: Bag): string {
  const parts = RES.filter((r) => cost[r] > 0).map((r) => `${cost[r]} ${RN[r]}`);
  if (parts.length === 0) return "nothing";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export function claimCost(): Bag {
  return { F: 2, M: 1, G: 0 };
}
export function recruitCost(guide: string): Bag {
  return { F: 1, M: 1, G: guide === "alp" ? 0 : 1 };
}
export function marketCost(): Bag {
  return { F: 0, M: 2, G: 1 };
}

export function pips(n: number): number {
  return n === 7 ? 0 : 6 - Math.abs(7 - n);
}

export function ready(t: Tile): number {
  return Math.max(0, Math.min(t.a - 1, t.a - t.sp));
}

export function nextRand(seed: number): { n: number; seed: number } {
  let a = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const n = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { n, seed: a >>> 0 };
}

function die(seed: number): { face: number; seed: number } {
  const r = nextRand(seed);
  return { face: 1 + Math.floor(r.n * 6), seed: r.seed };
}

function shuffle<T>(arr: T[], seed: number): { arr: T[]; seed: number } {
  const a = arr.slice();
  let s = seed >>> 0;
  for (let i = a.length - 1; i > 0; i--) {
    const r = nextRand(s);
    s = r.seed;
    const j = Math.floor(r.n * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return { arr: a, seed: s };
}

function clone(g: Game): Game {
  return structuredClone(g);
}

function pay(res: Bag, cost: Bag) {
  for (const r of RES) res[r] -= cost[r];
}

function pushLog(g: Game, line: string) {
  g.log = [line, ...g.log].slice(0, 30);
}

export function humanIndex(g: Game): number {
  const i = g.f.findIndex((f) => f.human);
  return i < 0 ? 0 : i;
}

export function landsOf(g: Game, fi: number): number {
  let n = 0;
  for (const t of g.pv) if (t.o === fi) n++;
  return n;
}

export function marketsOf(g: Game, fi: number): number {
  let n = 0;
  for (const t of g.pv) if (t.o === fi && t.mk) n++;
  return n;
}

export function goodsOf(g: Game, fi: number): number {
  const r = g.f[fi].res;
  return r.F + r.M + r.G;
}

export function isKey(camp: Campaign, p: number): boolean {
  return camp.keys.includes(p);
}

export function isAnyCapital(g: Game, p: number): boolean {
  return g.f.some((f) => f.cap === p);
}

function regionName(camp: Campaign, id: string): string {
  return camp.regions.find((r) => r.id === id)?.name ?? id;
}

export function placeLabel(camp: Campaign, p: number): string {
  const prov = camp.provinces[p];
  return `${prov.n} · ${regionName(camp, prov.r)}`;
}

function bfs(camp: Campaign, start: number): number[] {
  const n = camp.provinces.length;
  const d = new Array<number>(n).fill(99);
  if (start < 0) return d;
  d[start] = 0;
  const q = [start];
  while (q.length) {
    const x = q.shift()!;
    for (const y of camp.provinces[x].adj) {
      if (d[y] > d[x] + 1) {
        d[y] = d[x] + 1;
        q.push(y);
      }
    }
  }
  return d;
}

function checkOver(g: Game) {
  if (g.over) return;
  g.f.forEach((f, i) => {
    if (f.alive && !g.pv.some((t) => t.o === i)) f.alive = false;
  });
  const human = humanIndex(g);
  const alive = g.f.map((_, i) => i).filter((i) => g.f[i].alive);
  const finish = (winner: number, kind: "domination" | "defeat") => {
    g.over = { type: kind, winner };
    g.phase = "over";
  };
  if (!g.f[human].alive) {
    finish(bestIndex(g, alive.length ? alive : [0]), "defeat");
    return;
  }
  if (alive.length === 1) {
    finish(alive[0], alive[0] === human ? "domination" : "defeat");
    return;
  }
  const caps = g.f.map((f) => f.cap);
  for (const fi of alive) {
    if (caps.every((c) => c >= 0 && g.pv[c].o === fi)) {
      finish(fi, fi === human ? "domination" : "defeat");
      return;
    }
  }
}

function bestIndex(g: Game, pool: number[]): number {
  const scored = pool.length ? pool : g.f.map((_, i) => i);
  scored.sort((a, b) => compareScore(g, b, a));
  return scored[0] ?? 0;
}

function compareScore(g: Game, a: number, b: number): number {
  const la = landsOf(g, a);
  const lb = landsOf(g, b);
  if (la !== lb) return la - lb;
  const ma = marketsOf(g, a);
  const mb = marketsOf(g, b);
  if (ma !== mb) return ma - mb;
  const ga = goodsOf(g, a);
  const gb = goodsOf(g, b);
  if (ga !== gb) return ga - gb;
  if (g.f[a].human !== g.f[b].human) return g.f[a].human ? 1 : -1;
  return 0;
}

export function ranking(g: Game): number[] {
  return g.f
    .map((_, i) => i)
    .sort((a, b) => compareScore(g, b, a));
}

function payYear(g: Game, camp: Campaign, total: number) {
  const gain: Bag[] = g.f.map(() => bag());
  const paid: number[] = [];
  if (total !== 7) {
    g.pv.forEach((t, i) => {
      if (t.o < 0 || t.num !== total) return;
      let n = isKey(camp, i) ? 2 : 1;
      if (t.mk) n += 1;
      gain[t.o][camp.provinces[i].res] += n;
      paid.push(i);
    });
  }
  const tithe: Bag[] = g.f.map(() => bag());
  g.f.forEach((f, fi) => {
    if (!f.alive) return;
    for (const cap of g.f.map((x) => x.cap)) {
      if (cap >= 0 && g.pv[cap].o === fi) {
        tithe[fi].F++;
        tithe[fi].M++;
        tithe[fi].G++;
      }
    }
  });
  g.f.forEach((f, fi) => {
    if (!f.alive) return;
    f.res = addBag(f.res, addBag(gain[fi], tithe[fi]));
  });
  const hi = humanIndex(g);
  g.paid = paid;
  g.gain = gain[hi] ?? EMPTY;
  g.tithe = tithe[hi] ?? EMPTY;
}

export function beginYear(g0: Game, camp: Campaign): Game {
  const g = clone(g0);
  for (const t of g.pv) t.sp = 0;
  for (const f of g.f) f.swapped = false;
  let seed = g.seed >>> 0 || 1;
  const a = die(seed);
  seed = a.seed;
  const b = die(seed);
  seed = b.seed;
  g.seed = seed;
  g.roll = [a.face, b.face];
  payYear(g, camp, a.face + b.face);
  const total = a.face + b.face;
  const hi = humanIndex(g);
  const you = describeIncome(g.gain, g.tithe);
  pushLog(
    g,
    total === 7
      ? `A 7. A quiet year. ${you}`
      : `Rolled ${total}. ${you}`,
  );
  g.phase = "act";
  return g;
}

export function describeIncome(gain: Bag, tithe: Bag): string {
  const dice = RES.filter((r) => gain[r] > 0).map((r) => `${gain[r]} ${RN[r]}`);
  const titheN = tithe.F + tithe.M + tithe.G;
  const diceBit = dice.length ? `The dice paid you ${dice.join(", ")}.` : "The dice paid you nothing.";
  const titheBit =
    titheN > 0
      ? `Your capitals sent ${tithe.F} food, ${tithe.M} materials and ${tithe.G} gold.`
      : "You hold no capital, so no supplies arrived.";
  return `${diceBit} ${titheBit}`;
}

export function newGame(camp: Campaign, houseId: string, guideId: string, seed0?: number): Game {
  let seed = (seed0 ?? Math.floor(Math.random() * 1_000_000_000)) >>> 0;
  if (seed === 0) seed = 1;
  const P = camp.provinces;
  const np = P.length;
  const bag18 = [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  let nums: number[] = [];
  while (nums.length < np) nums.push(...bag18);
  nums = nums.slice(0, np);
  const shuffled = shuffle(nums, seed);
  nums = shuffled.arr;
  seed = shuffled.seed;
  const pv: Tile[] = nums.map((num) => ({ o: -1, a: 0, mk: 0, num, sp: 0 }));
  const houses = camp.houses;
  const hi = Math.max(0, houses.findIndex((h) => h.id === houseId));
  const caps = houses.map((h) => P.findIndex((p) => p.n === h.cap));
  const dist = caps.map((c) => bfs(camp, c));
  const others = houses.map((_, i) => i).filter((i) => i !== hi);
  let best: number[] = others.slice(0, 2);
  let bestScore = -1;
  for (let i = 0; i < others.length; i++) {
    for (let j = i + 1; j < others.length; j++) {
      const all = [hi, others[i], others[j]];
      let mn = 99;
      let sm = 0;
      for (let a = 0; a < all.length; a++) {
        for (let b = a + 1; b < all.length; b++) {
          const d = dist[all[a]][caps[all[b]]] ?? 99;
          mn = Math.min(mn, d);
          sm += d;
        }
      }
      const r = nextRand(seed);
      seed = r.seed;
      const sc = mn * 100 + sm + r.n;
      if (sc > bestScore) {
        bestScore = sc;
        best = [others[i], others[j]];
      }
    }
  }
  const guideIds = camp.guides.map((g) => g.id);
  const taken = new Set<string>([guideId]);
  const pickGuide = () => {
    const free = guideIds.filter((id) => !taken.has(id));
    const pool = free.length ? free : guideIds;
    const r = nextRand(seed);
    seed = r.seed;
    const id = pool[Math.floor(r.n * pool.length)] ?? guideIds[0];
    taken.add(id);
    return id;
  };
  const order = [hi, ...best];
  const f: Faction[] = order.map((hx, k) => {
    const h = houses[hx];
    return {
      hid: h.id,
      name: h.name,
      col: h.col,
      dk: h.dk,
      human: k === 0,
      guide: k === 0 ? guideId : pickGuide(),
      res: { F: 2, M: 2, G: 1 },
      alive: true,
      cap: caps[hx],
      swapped: false,
    };
  });
  const game: Game = {
    v: 1,
    map: camp.id,
    year: 1,
    maxYears: 8,
    seed,
    pv,
    f,
    roll: [1, 1],
    phase: "act",
    over: null,
    log: [],
    rivalNotes: [],
    paid: [],
    gain: bag(),
    tithe: bag(),
  };
  f.forEach((fac, fi) => {
    if (fac.cap < 0) return;
    const t = game.pv[fac.cap];
    t.o = fi;
    t.a = 2;
  });
  f.forEach((fac, fi) => {
    if (fac.cap < 0) return;
    const nbrs = camp.provinces[fac.cap].adj
      .filter((q) => game.pv[q].o < 0 && !isAnyCapital(game, q) && !isKey(camp, q))
      .sort((a, b) => pips(game.pv[b].num) - pips(game.pv[a].num) || a - b);
    for (const q of nbrs.slice(0, 2)) {
      game.pv[q].o = fi;
      game.pv[q].a = 1;
    }
  });
  const started = beginYear(game, camp);
  pushLog(started, `${f[0].name} hold ${camp.provinces[f[0].cap]?.n ?? "their capital"}. Eight years begin.`);
  return started;
}

function ownedAdj(g: Game, fi: number, p: number, camp: Campaign): boolean {
  return camp.provinces[p].adj.some((q) => g.pv[q].o === fi);
}

export type ActResult = { ok: true; game: Game } | { ok: false; error: string };

export function settle(g0: Game, camp: Campaign, fi: number, p: number): ActResult {
  const g = clone(g0);
  const t = g.pv[p];
  if (!t || t.o !== -1) return { ok: false, error: "Someone already holds that land." };
  if (!ownedAdj(g, fi, p, camp)) return { ok: false, error: "You can only settle land touching your own." };
  const cost = claimCost();
  if (!hasBag(g.f[fi].res, cost)) return { ok: false, error: `You need ${costText(cost)}.` };
  pay(g.f[fi].res, cost);
  t.o = fi;
  t.a = 1;
  t.sp = 0;
  pushLog(g, `${who(g, fi)} settled ${camp.provinces[p].n}.`);
  checkOver(g);
  return { ok: true, game: g };
}

export function recruit(g0: Game, camp: Campaign, fi: number, p: number): ActResult {
  const g = clone(g0);
  const t = g.pv[p];
  if (!t || t.o !== fi) return { ok: false, error: "Raise soldiers only on your own land." };
  if (t.a >= MAX_GARRISON) return { ok: false, error: "That garrison is already full." };
  const cost = recruitCost(g.f[fi].guide);
  if (!hasBag(g.f[fi].res, cost)) return { ok: false, error: `You need ${costText(cost)}.` };
  pay(g.f[fi].res, cost);
  t.a++;
  pushLog(g, `${who(g, fi)} raised a soldier in ${camp.provinces[p].n}.`);
  return { ok: true, game: g };
}

export function buildMarket(g0: Game, camp: Campaign, fi: number, p: number): ActResult {
  const g = clone(g0);
  const t = g.pv[p];
  if (!t || t.o !== fi) return { ok: false, error: "Build markets only on your own land." };
  if (t.mk) return { ok: false, error: "This land already has a market." };
  const cost = marketCost();
  if (!hasBag(g.f[fi].res, cost)) return { ok: false, error: `You need ${costText(cost)}.` };
  pay(g.f[fi].res, cost);
  t.mk = 1;
  pushLog(g, `${who(g, fi)} built a market in ${camp.provinces[p].n}. It will pay one extra.`);
  return { ok: true, game: g };
}

export function swapGoods(g0: Game, fi: number, give: ResKey, get: ResKey): ActResult {
  const g = clone(g0);
  const f = g.f[fi];
  if (f.swapped) return { ok: false, error: "You can swap only once each year." };
  if (give === get) return { ok: false, error: "Pick two different goods." };
  if (f.res[give] < SWAP_RATE) return { ok: false, error: `You need ${SWAP_RATE} ${RN[give]} to swap.` };
  f.res[give] -= SWAP_RATE;
  f.res[get] += 1;
  f.swapped = true;
  pushLog(g, `${who(g, fi)} traded ${SWAP_RATE} ${RN[give]} for 1 ${RN[get]}.`);
  return { ok: true, game: g };
}

function who(g: Game, fi: number): string {
  return g.f[fi].human ? "You" : g.f[fi].name;
}

export function bonuses(g: Game, camp: Campaign, fi: number, to: number): [number, number] {
  const att = g.f[fi];
  const defi = g.pv[to].o;
  const def = defi >= 0 ? g.f[defi] : null;
  let ab = 0;
  let db = 0;
  if (att.guide === "alex") ab++;
  if (att.guide === "mehmed" && (isAnyCapital(g, to) || isKey(camp, to))) ab += 2;
  if (att.guide === "pincer") {
    const touches = camp.provinces[to].adj.filter((q) => g.pv[q].o === fi).length;
    if (touches >= 2) ab++;
  }
  if (def?.guide === "belisarius") db++;
  if (def?.guide === "castle" && (isAnyCapital(g, to) || isKey(camp, to))) db += 2;
  if (camp.provinces[to].h) db++;
  return [ab, db];
}

export function clashChance(ab: number, db: number): number {
  let c = 0;
  for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + ab > j + db) c++;
  return c / 36;
}

export type OddsWord = "good" | "close" | "poor";

export function oddsWord(attackers: number, defenders: number, ab: number, db: number): OddsWord {
  const p = clashChance(ab, db);
  if (attackers > defenders && p >= 0.5) return "good";
  if (attackers >= defenders && p >= 0.42) return "close";
  if (p >= 0.62 && attackers + 1 >= defenders) return "close";
  return attackers > defenders ? "close" : "poor";
}

export function oddsSentence(word: OddsWord): string {
  if (word === "good") return "You'd probably take it.";
  if (word === "close") return "It's a close fight. You might lose the soldiers you send.";
  return "They're stronger. You'd likely lose the soldiers you send.";
}

export function bestAttackFrom(g: Game, camp: Campaign, fi: number, to: number): number {
  let best = -1;
  let score = -1;
  for (const q of camp.provinces[to].adj) {
    const t = g.pv[q];
    if (t.o !== fi) continue;
    const r = ready(t);
    if (r > score) {
      score = r;
      best = q;
    }
  }
  return score > 0 ? best : -1;
}

export function attack(g0: Game, camp: Campaign, fi: number, from: number, to: number): AttackReport | { error: string } {
  const g = clone(g0);
  const A = g.pv[from];
  const B = g.pv[to];
  if (!A || !B || A.o !== fi || B.o < 0 || B.o === fi) return { error: "Pick a rival land next to your soldiers." };
  if (!camp.provinces[from].adj.includes(to)) return { error: "That land doesn't touch yours." };
  const k = ready(A);
  if (k < 1) {
    return {
      error:
        A.sp > 0
          ? "Those soldiers are resting after a fight. Raise more, or wait until next year."
          : "Leave one soldier to hold the land. Raise another if you want to attack.",
    };
  }
  const def = B.o;
  const [ab, db] = bonuses(g, camp, fi, to);
  let x = k;
  let y = B.a;
  const y0 = y;
  let seed = g.seed >>> 0 || 1;
  while (x > 0 && y > 0) {
    const r1 = die(seed);
    seed = r1.seed;
    const r2 = die(seed);
    seed = r2.seed;
    if (r1.face + ab > r2.face + db) y--;
    else x--;
  }
  g.seed = seed;
  A.a -= k;
  const won = y === 0;
  const toName = camp.provinces[to].n;
  const fromName = camp.provinces[from].n;
  if (won) {
    B.o = fi;
    B.a = x;
    B.sp = g.f[fi].guide === "momentum" ? 0 : x;
    if (g.f[fi].guide === "plunder") {
      const loser = g.f[def].res;
      const me = g.f[fi].res;
      for (let n = 0; n < 3; n++) {
        const r = RES.reduce((a, z) => (loser[z] > loser[a] ? z : a));
        if (loser[r] > 0) {
          loser[r]--;
          me[r]++;
        }
      }
    }
    pushLog(g, `${who(g, fi)} took ${toName} from ${g.f[def].name}.`);
  } else {
    B.a = y;
    pushLog(g, `${g.f[def].name} held ${toName} against ${g.f[fi].human ? "you" : g.f[fi].name}.`);
  }
  checkOver(g);
  const att = g.f[fi].human ? "You" : g.f[fi].name;
  const defIsYou = g.f[def].human;
  const defName = defIsYou ? "you" : g.f[def].name;
  const attLost = won ? k - x : k;
  const defLost = won ? y0 : y0 - y;
  const losses = `${att === "You" ? "You" : "They"} lost ${attLost}, ${defIsYou ? "you" : "they"} lost ${defLost}.`;
  const summary = won
    ? `${att} took ${toName} from ${defName}. ${losses}`
    : `${defIsYou ? "You" : g.f[def].name} held ${toName}. ${losses}`;
  return {
    game: g,
    won,
    summary,
    fromName,
    toName,
    sent: k,
    lostAttack: won ? k - x : k,
    lostDefend: won ? y0 : y0 - y,
  };
}

export function settleTargets(g: Game, camp: Campaign, fi: number): number[] {
  const out: number[] = [];
  g.pv.forEach((t, i) => {
    if (t.o === -1 && ownedAdj(g, fi, i, camp)) out.push(i);
  });
  return out;
}

export function attackTargets(g: Game, camp: Campaign, fi: number): number[] {
  const out: number[] = [];
  g.pv.forEach((t, i) => {
    if (t.o < 0 || t.o === fi || !g.f[t.o].alive) return;
    if (bestAttackFrom(g, camp, fi, i) >= 0) out.push(i);
  });
  return out;
}

function playerAhead(g: Game, fi: number): boolean {
  const human = humanIndex(g);
  return landsOf(g, human) > landsOf(g, fi) + 1;
}

function runRival(g: Game, camp: Campaign, fi: number, notes: string[]) {
  const name = g.f[fi].name;
  let notable = 0;
  for (let step = 0; step < 4; step++) {
    if (!g.f[fi].alive || g.over) break;
    const move = pickRivalMove(g, camp, fi);
    if (!move) break;
    if (move.kind === "settle") {
      const r = settle(g, camp, fi, move.p);
      if (!r.ok) break;
      copyInto(g, r.game);
      if (notable < 2) notes.push(`${name} settled ${camp.provinces[move.p].n}.`);
      notable++;
    } else if (move.kind === "market") {
      const r = buildMarket(g, camp, fi, move.p);
      if (!r.ok) break;
      copyInto(g, r.game);
      if (notable < 2) notes.push(`${name} built a market in ${camp.provinces[move.p].n}.`);
      notable++;
    } else if (move.kind === "recruit") {
      const r = recruit(g, camp, fi, move.p);
      if (!r.ok) break;
      copyInto(g, r.game);
    } else if (move.kind === "swap") {
      const r = swapGoods(g, fi, move.give, move.get);
      if (!r.ok) break;
      copyInto(g, r.game);
    } else if (move.kind === "attack") {
      const r = attack(g, camp, fi, move.from, move.to);
      if ("error" in r) break;
      const victim = g.pv[move.to].o;
      copyInto(g, r.game);
      const human = humanIndex(g);
      if (victim === human || r.won) {
        notes.push(r.summary);
        notable++;
      }
    }
  }
  if (notable === 0) notes.push(`${name} held their ground.`);
}

function copyInto(target: Game, src: Game) {
  target.pv = src.pv;
  target.f = src.f;
  target.seed = src.seed;
  target.log = src.log;
  target.over = src.over;
  target.phase = src.phase;
  target.paid = src.paid;
  target.gain = src.gain;
  target.tithe = src.tithe;
}

type RivalMove =
  | { kind: "settle"; p: number }
  | { kind: "market"; p: number }
  | { kind: "recruit"; p: number }
  | { kind: "attack"; from: number; to: number }
  | { kind: "swap"; give: ResKey; get: ResKey };

function pickRivalMove(g: Game, camp: Campaign, fi: number): RivalMove | null {
  const f = g.f[fi];
  const targets = settleTargets(g, camp, fi).sort(
    (a, b) => pips(g.pv[b].num) - pips(g.pv[a].num) || (isKey(camp, b) ? 1 : 0) - (isKey(camp, a) ? 1 : 0),
  );
  const bestSettle = targets[0];
  if (bestSettle !== undefined && hasBag(f.res, claimCost()) && f.res.F - 2 >= 0) {
    return { kind: "settle", p: bestSettle };
  }
  if (bestSettle !== undefined && !f.swapped && pips(g.pv[bestSettle].num) >= 4) {
    const need = claimCost();
    const short = RES.find((r) => f.res[r] < need[r]);
    if (short) {
      const give = RES.find((r) => r !== short && f.res[r] >= SWAP_RATE + (need[r] > 0 && r !== short ? 0 : 0) && f.res[r] >= SWAP_RATE);
      if (give && f.res[give] >= SWAP_RATE) {
        const after = bag(f.res);
        after[give] -= SWAP_RATE;
        after[short] += 1;
        if (hasBag(after, need)) return { kind: "swap", give, get: short };
      }
    }
  }
  const human = humanIndex(g);
  let bestAtk: { from: number; to: number; score: number } | null = null;
  for (const to of attackTargets(g, camp, fi)) {
    const owner = g.pv[to].o;
    if (owner === human && !playerAhead(g, fi)) continue;
    const from = bestAttackFrom(g, camp, fi, to);
    if (from < 0) continue;
    const atk = ready(g.pv[from]);
    const def = g.pv[to].a + (camp.provinces[to].h ? 1 : 0);
    if (atk <= def) continue;
    const score = atk - def + (isAnyCapital(g, to) ? 3 : 0) + (isKey(camp, to) ? 2 : 0) + pips(g.pv[to].num);
    if (!bestAtk || score > bestAtk.score) bestAtk = { from, to, score };
  }
  if (bestAtk && bestAtk.score >= 2) return { kind: "attack", from: bestAtk.from, to: bestAtk.to };

  let weak = -1;
  let threat = 0;
  g.pv.forEach((t, i) => {
    if (t.o !== fi || t.a >= MAX_GARRISON) return;
    let danger = 0;
    for (const q of camp.provinces[i].adj) {
      const o = g.pv[q].o;
      if (o >= 0 && o !== fi && g.f[o].alive) danger = Math.max(danger, ready(g.pv[q]));
    }
    if (danger > t.a && danger > threat) {
      threat = danger;
      weak = i;
    }
  });
  if (weak >= 0 && hasBag(f.res, recruitCost(f.guide)) && f.res.F > 1) return { kind: "recruit", p: weak };

  if (hasBag(f.res, marketCost()) && f.res.F >= 2 && f.res.G >= 2) {
    const spot = g.pv
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.o === fi && !t.mk)
      .sort((a, b) => pips(b.t.num) - pips(a.t.num))[0];
    if (spot && pips(spot.t.num) >= 3) return { kind: "market", p: spot.i };
  }
  return null;
}

export function playRivals(g0: Game, camp: Campaign): Game {
  const g = clone(g0);
  const notes: string[] = [];
  for (let fi = 0; fi < g.f.length; fi++) {
    if (!g.f[fi].human && g.f[fi].alive && !g.over) runRival(g, camp, fi, notes);
  }
  g.rivalNotes = notes.slice(0, 6);
  if (!g.over) g.phase = "recap";
  return g;
}

export function startNextYear(g0: Game, camp: Campaign): Game {
  const g = clone(g0);
  if (g.over) return g;
  g.year += 1;
  if (g.year > g.maxYears) {
    const winner = bestIndex(
      g,
      g.f.map((_, i) => i).filter((i) => g.f[i].alive),
    );
    const human = humanIndex(g);
    g.over = winner === human ? { type: "years", winner } : { type: "defeat", winner };
    g.phase = "over";
    const lead = g.f[winner].name;
    pushLog(
      g,
      winner === human
        ? `Eight years are up. You hold the most land.`
        : `Eight years are up. ${lead} hold the most land.`,
    );
    return g;
  }
  const notes = g.rivalNotes;
  const next = beginYear(g, camp);
  next.rivalNotes = notes;
  return next;
}

export function coach(g: Game, camp: Campaign): string {
  if (g.phase === "over" || g.over) return "The campaign is over.";
  if (g.phase === "recap") return "See what the other houses did, then start the next year.";
  const fi = humanIndex(g);
  const settles = settleTargets(g, camp, fi);
  const canSettle = settles.some(() => hasBag(g.f[fi].res, claimCost()));
  if (g.year === 1 && g.log.length < 4 && canSettle) {
    return "Gold edges mark empty land touching yours. Tap one to settle it.";
  }
  if (canSettle) return "You can afford to settle. Tap a gold-edged land next to yours.";
  if (settles.length && !g.f[fi].swapped) {
    return `Settling costs ${costText(claimCost())}. Tap Swap if you need to trade 3 of one good for 1 of another.`;
  }
  const attacks = attackTargets(g, camp, fi);
  const tempting = attacks.find((to) => {
    const from = bestAttackFrom(g, camp, fi, to);
    if (from < 0) return false;
    const [ab, db] = bonuses(g, camp, fi, to);
    return oddsWord(ready(g.pv[from]), g.pv[to].a, ab, db) === "good";
  });
  if (tempting !== undefined) return "You outnumber a neighbour. Tap their land if you want to try to take it.";
  return "Raise soldiers on your own land, or end the year whenever you like. You don't have to spend everything.";
}

export function incomeLine(g: Game): string {
  return describeIncome(g.gain, g.tithe);
}

export function loadCampaign(g: Game): Campaign {
  return campaignById(g.map);
}
