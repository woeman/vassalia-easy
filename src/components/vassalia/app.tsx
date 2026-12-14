import { useEffect, useState, type ReactNode } from "react";
import { Boxes, ChevronLeft, Coins, Dice5, Map as MapIcon, Swords, Wheat, X } from "lucide-react";
import { ATLAS, campaignById } from "@/game/atlas";
import {
  attack,
  bestAttackFrom,
  bonuses,
  buildMarket,
  claimCost,
  coach,
  costText,
  hasBag,
  humanIndex,
  incomeLine,
  isAnyCapital,
  isKey,
  landsOf,
  marketCost,
  newGame,
  oddsSentence,
  oddsWord,
  playRivals,
  ranking,
  ready,
  recruit,
  recruitCost,
  RN,
  settle,
  settleTargets,
  startNextYear,
  SWAP_RATE,
  swapGoods,
} from "@/game/engine";
import type { Bag, Campaign, Game, HouseDef, ResKey } from "@/game/types";
import { MapBoard } from "./map-board";

const SAVE = "vassalia-easy.v1";

function pub(path: string) {
  const root = import.meta.env.VITE_ASSET_ROOT || import.meta.env.BASE_URL;
  return `${root}${path.replace(/^\//, "")}`;
}

type Screen =
  | { name: "title" }
  | { name: "maps" }
  | { name: "houses"; map: string }
  | { name: "guides"; map: string; house: string }
  | { name: "how"; map: string; house: string; guide: string }
  | { name: "play"; game: Game; past: Game[] };

const RES_META: { key: ResKey; label: string; Icon: typeof Wheat }[] = [
  { key: "F", label: "food", Icon: Wheat },
  { key: "M", label: "materials", Icon: Boxes },
  { key: "G", label: "gold", Icon: Coins },
];

export function VassaliaEasy() {
  const [screen, setScreen] = useState<Screen>({ name: "title" });
  const [save, setSave] = useState<Game | null>(null);
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE);
      if (raw) {
        const game = JSON.parse(raw) as Game;
        if (game?.v === 1 && game.map && campaignById(game.map).id === game.map) setSave(game);
      }
    } catch {
      /* ignore broken saves */
    }
    setBooted(true);
  }, []);

  useEffect(() => {
    if (screen.name !== "play") return;
    try {
      localStorage.setItem(SAVE, JSON.stringify(screen.game));
      setSave(screen.game);
    } catch {
      /* private mode */
    }
  }, [screen]);

  if (screen.name === "title") {
    return (
      <Title
        save={booted ? save : null}
        onPlay={() => setScreen({ name: "maps" })}
        onContinue={() => save && setScreen({ name: "play", game: save, past: [] })}
      />
    );
  }
  if (screen.name === "maps") {
    return <Maps onBack={() => setScreen({ name: "title" })} onPick={(map) => setScreen({ name: "houses", map })} />;
  }
  if (screen.name === "houses") {
    const camp = campaignById(screen.map);
    return (
      <Houses
        camp={camp}
        onBack={() => setScreen({ name: "maps" })}
        onPick={(house) => setScreen({ name: "guides", map: screen.map, house })}
      />
    );
  }
  if (screen.name === "guides") {
    const camp = campaignById(screen.map);
    return (
      <Guides
        camp={camp}
        house={camp.houses.find((h) => h.id === screen.house) ?? camp.houses[0]}
        onBack={() => setScreen({ name: "houses", map: screen.map })}
        onPick={(guide) => setScreen({ name: "how", map: screen.map, house: screen.house, guide })}
      />
    );
  }
  if (screen.name === "how") {
    return (
      <How
        camp={campaignById(screen.map)}
        onBack={() => setScreen({ name: "guides", map: screen.map, house: screen.house })}
        onStart={() => {
          const camp = campaignById(screen.map);
          const game = newGame(camp, screen.house, screen.guide);
          setScreen({ name: "play", game, past: [] });
        }}
      />
    );
  }
  return (
    <Play
      screen={screen}
      onChange={setScreen}
      onTitle={() => setScreen({ name: "title" })}
      onAbandon={() => {
        localStorage.removeItem(SAVE);
        setSave(null);
        setScreen({ name: "title" });
      }}
    />
  );
}

function Title({ save, onPlay, onContinue }: { save: Game | null; onPlay: () => void; onContinue: () => void }) {
  const mid = save && !save.over;
  return (
    <div className="fixed inset-0 bg-jade-deep text-ink">
      <img src={pub("/vassalia/ui/hero.jpg")} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-jade-deep via-jade-deep/75 to-jade-deep/25" />
      <div className="relative flex h-full flex-col justify-end px-6 pt-16 pb-10">
        <p className="kicker">Eight years on a real map</p>
        <h1 className="mt-2 font-display text-5xl text-parchment">Vassalia</h1>
        <p className="font-display text-2xl text-gold-bright">Easy</p>
        <p className="mt-3 max-w-md text-lg text-parchment">
          Lead a famous house. The dice pay your lands. Settle, raise soldiers, and try to hold the most ground.
          No research, no treaties, no homework.
        </p>
        <div className="mt-6 flex max-w-md flex-col gap-3">
          <button type="button" className="btn-gold w-full text-lg" onClick={onPlay} data-testid="play-button">
            {mid ? "New campaign" : "Play"}
          </button>
          {save && (
            <button type="button" className="btn-ghost w-full" onClick={onContinue} data-testid="continue-button">
              {save.over ? "See how it ended" : `Continue · year ${save.year} of ${save.maxYears}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Maps({ onBack, onPick }: { onBack: () => void; onPick: (id: string) => void }) {
  return (
    <ScreenShell kicker="Choose a country" title="Where will you rule?" onBack={onBack}>
      <div className="grid gap-4">
        {ATLAS.campaigns.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onPick(c.id)}
            className="relative h-44 overflow-hidden rounded-2xl text-left shadow-lg"
            data-testid={`map-${c.id}`}
          >
            <img src={pub(`/vassalia/covers/${c.id}.webp`)} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-linear-to-t from-jade-deep via-jade-deep/35 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4">
              {c.note && <span className="kicker">{c.note}</span>}
              <span className="font-display text-2xl text-parchment">{c.title}</span>
              <span className="text-sm text-parchment-deep">
                {c.provinces.length} {c.units}. {c.blurb}
              </span>
            </span>
          </button>
        ))}
      </div>
    </ScreenShell>
  );
}

function Houses({ camp, onBack, onPick }: { camp: Campaign; onBack: () => void; onPick: (id: string) => void }) {
  return (
    <ScreenShell
      kicker={camp.title}
      title="Pick your house"
      onBack={onBack}
      backdrop={pub(`/vassalia/titles/${camp.id}.webp`)}
    >
      <p className="mb-4 text-muted">Each house starts in its old capital, with two neighbouring lands.</p>
      <div className="grid gap-3">
        {camp.houses.map((h) => (
          <button
            key={h.id}
            type="button"
            onClick={() => onPick(h.id)}
            className="flex items-center gap-3 rounded-2xl bg-jade-panel/90 p-3 text-left shadow-[inset_0_0_0_1px_rgba(201,166,91,0.28)]"
            data-testid={`house-${h.id}`}
          >
            <img src={pub(`/vassalia/crests/${h.id}.webp`)} alt="" className="size-16 shrink-0 object-contain" />
            <span>
              <span className="block font-display text-lg" style={{ color: h.col }}>
                {h.name}
              </span>
              <span className="block text-sm text-gold">Capital: {h.cap}</span>
              <span className="mt-1 block text-sm text-muted">{h.blurb}</span>
            </span>
          </button>
        ))}
      </div>
    </ScreenShell>
  );
}

function Guides({
  camp,
  house,
  onBack,
  onPick,
}: {
  camp: Campaign;
  house: HouseDef;
  onBack: () => void;
  onPick: (id: string) => void;
}) {
  return (
    <ScreenShell kicker={house.name} title="Choose one helper" onBack={onBack} backdrop={pub(`/vassalia/titles/${camp.id}.webp`)}>
      <p className="mb-4 text-muted">
        In the full game you hire a whole council. Here you pick one person. They give you a single bonus.
      </p>
      <div className="grid gap-3">
        {camp.guides.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => onPick(g.id)}
            className="flex gap-3 rounded-2xl bg-jade-panel/90 p-3 text-left shadow-[inset_0_0_0_1px_rgba(201,166,91,0.28)]"
            data-testid={`guide-${g.id}`}
          >
            <img
              src={pub(`/vassalia/people/${g.slug}.webp`)}
              alt=""
              className="size-20 shrink-0 rounded-xl object-cover object-top"
            />
            <span>
              <span className="kicker">{g.short}</span>
              <span className="mt-1 block font-display text-lg text-parchment">{g.name}</span>
              <span className="mt-1 block text-sm text-gold-bright">{g.text}</span>
              <span className="mt-1 block text-sm text-muted">{g.bio}</span>
            </span>
          </button>
        ))}
      </div>
    </ScreenShell>
  );
}

function How({ camp, onBack, onStart }: { camp: Campaign; onBack: () => void; onStart: () => void }) {
  const steps = [
    {
      Icon: Dice5,
      title: "The dice pay the map",
      body: "Each year two dice are rolled. Every land showing that number pays its owner. A 7 is a quiet year. Your capitals also send a little food, materials and gold.",
    },
    {
      Icon: MapIcon,
      title: "Grow your lands",
      body: "Settle empty land that touches yours. Raise soldiers. Build a market and that land pays one extra. Short on something? Swap 3 of one good for 1 of another, once a year.",
    },
    {
      Icon: Swords,
      title: "Eight years, most land wins",
      body: "To attack, keep one soldier at home and send the rest. Both sides roll; the higher roll removes a soldier, until one side is gone. Hold every capital and you win at once.",
    },
  ];
  return (
    <ScreenShell kicker={camp.title} title="Three things to know" onBack={onBack}>
      <ol className="grid gap-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl bg-jade-panel p-4 shadow-[inset_0_0_0_1px_rgba(201,166,91,0.22)]">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-jade-mid text-gold-bright">
              <s.Icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="kicker">0{i + 1}</span>
              <span className="mt-1 block font-display text-lg">{s.title}</span>
              <span className="mt-1 block text-sm text-muted">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <button type="button" className="btn-gold mt-5 w-full text-lg" onClick={onStart} data-testid="start-campaign">
        Start the campaign
      </button>
    </ScreenShell>
  );
}

function ScreenShell({
  kicker,
  title,
  onBack,
  children,
  backdrop,
}: {
  kicker: string;
  title: string;
  onBack: () => void;
  children: ReactNode;
  backdrop?: string;
}) {
  return (
    <div className="fixed inset-0 overflow-y-auto bg-jade-deep text-ink">
      {backdrop && (
        <img src={backdrop} alt="" className="pointer-events-none fixed inset-x-0 top-0 h-56 w-full object-cover opacity-50" />
      )}
      <div className="relative mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pt-4 pb-10">
        <button type="button" className="btn-ghost mb-4 w-fit px-3" onClick={onBack}>
          <ChevronLeft className="size-5" /> Back
        </button>
        <p className="kicker">{kicker}</p>
        <h1 className="mt-1 mb-4 font-display text-3xl text-parchment">{title}</h1>
        {children}
      </div>
    </div>
  );
}

function Play({
  screen,
  onChange,
  onTitle,
  onAbandon,
}: {
  screen: Extract<Screen, { name: "play" }>;
  onChange: (s: Screen) => void;
  onTitle: () => void;
  onAbandon: () => void;
}) {
  const { game, past } = screen;
  const camp = campaignById(game.map);
  const fi = humanIndex(game);
  const [selected, setSelected] = useState(-1);
  const [menu, setMenu] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const [fight, setFight] = useState<string | null>(null);
  const [rules, setRules] = useState(false);
  const guide = camp.guides.find((g) => g.id === game.f[fi].guide);

  const commit = (next: Game) => {
    onChange({ name: "play", game: next, past: [game, ...past].slice(0, 12) });
  };

  const endYear = () => {
    setConfirmEnd(false);
    setSelected(-1);
    setSwapping(false);
    const after = playRivals(game, camp);
    onChange({ name: "play", game: after, past: [] });
  };

  if (game.over && !fight) {
    return <Ending camp={camp} game={game} onAgain={() => {
      const again = newGame(camp, game.f[fi].hid, game.f[fi].guide);
      onChange({ name: "play", game: again, past: [] });
    }} onTitle={onTitle} />;
  }

  return (
    <div className="fixed inset-0 flex flex-col bg-jade-deep text-ink">
      <header className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-2">
        <button type="button" className="btn-ghost min-h-11 px-3" onClick={() => setMenu(true)}>
          Menu
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="font-display text-lg leading-none">
            Year {Math.min(game.year, game.maxYears)} of {game.maxYears}
          </p>
          <p className="truncate text-xs text-gold">{camp.title}</p>
        </div>
        <button
          type="button"
          className="btn-gold min-h-11 px-3"
          disabled={game.phase !== "act"}
          onClick={() => setConfirmEnd(true)}
          data-testid="end-year"
        >
          End year
        </button>
      </header>

      <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 pb-2">
        {game.f.map((f, i) => (
          <div
            key={f.hid}
            className="flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-3 pl-1"
            style={{ boxShadow: `inset 0 0 0 1px ${i === fi ? "var(--color-gold-bright)" : "rgba(201,166,91,0.3)"}` }}
          >
            <img src={pub(`/vassalia/crests/${f.hid}.webp`)} alt="" className="size-7 object-contain" />
            <span className="text-sm font-bold" style={{ color: f.col }}>
              {landsOf(game, i)}
            </span>
            <span className="text-xs text-muted">{i === fi ? "you" : f.name.split(" ")[0]}</span>
          </div>
        ))}
      </div>

      <div className="flex shrink-0 items-center gap-1 px-3 pb-2">
        {RES_META.map(({ key, label, Icon }) => (
          <div key={key} className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-xl bg-jade-panel py-1.5 text-sm">
            <Icon className="size-4 text-gold" aria-hidden />
            <span className="font-bold">{game.f[fi].res[key]}</span>
            <span className="text-muted">{label}</span>
          </div>
        ))}
        <button type="button" className="btn-ghost min-h-11 shrink-0 px-3" onClick={() => setSwapping(true)} disabled={game.phase !== "act"}>
          Swap
        </button>
      </div>

      {game.phase === "act" && (
        <p className="shrink-0 px-3 pb-2 text-sm text-parchment-deep">{shortRoll(game)}</p>
      )}

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="min-h-40 flex-1">
          <MapBoard camp={camp} game={game} selected={selected} onSelect={setSelected} />
        </div>
        <aside className="dock max-h-[46dvh] shrink-0 overflow-y-auto border-t border-gold/30 bg-jade md:max-h-none md:w-96 md:border-t-0 md:border-l">
          {selected < 0 ? (
            <div className="p-4">
              <p className="font-display text-lg">Tap a land</p>
              <p className="mt-1 text-sm text-muted">{coach(game, camp)}</p>
              {guide && (
                <button type="button" className="btn-ghost mt-3 w-full" onClick={() => setRules(true)}>
                  Helper: {guide.name}
                </button>
              )}
            </div>
          ) : (
            <LandSheet
              camp={camp}
              game={game}
              index={selected}
              onAct={commit}
              onFight={setFight}
            />
          )}
        </aside>
      </div>

      {fight && (
        <Modal title="The fight" onClose={() => setFight(null)}>
          <p>{fight}</p>
          <button type="button" className="btn-gold mt-4 w-full" onClick={() => setFight(null)}>
            {game.over ? "See the result" : "Back to the map"}
          </button>
        </Modal>
      )}
      {confirmEnd && (
        <Modal title="End the year?" onClose={() => setConfirmEnd(false)}>
          <p>The other houses will take their turns. You can undo your own moves until you do this.</p>
          <button type="button" className="btn-gold mt-4 w-full" onClick={endYear} data-testid="confirm-end">
            End the year
          </button>
          <button type="button" className="btn-ghost mt-2 w-full" onClick={() => setConfirmEnd(false)}>
            Not yet
          </button>
        </Modal>
      )}
      {game.phase === "recap" && (
        <Modal title="Meanwhile">
          <ul className="grid gap-2 text-sm">
            {game.rivalNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
          <button
            type="button"
            className="btn-gold mt-4 w-full"
            data-testid="next-year"
            onClick={() => {
              setSelected(-1);
              onChange({ name: "play", game: startNextYear(game, camp), past: [] });
            }}
          >
            {game.year >= game.maxYears ? "See who won" : `Start year ${game.year + 1}`}
          </button>
        </Modal>
      )}
      {swapping && (
        <SwapDialog
          res={game.f[fi].res}
          used={game.f[fi].swapped}
          onClose={() => setSwapping(false)}
          onSwap={(give, get) => {
            const r = swapGoods(game, fi, give, get);
            if (r.ok) {
              commit(r.game);
              setSwapping(false);
            }
          }}
        />
      )}
      {menu && (
        <Modal title="Menu" onClose={() => setMenu(false)}>
          <button type="button" className="btn-ghost w-full" disabled={past.length === 0 || game.phase !== "act"} onClick={() => {
            const prev = past[0];
            if (!prev) return;
            onChange({ name: "play", game: prev, past: past.slice(1) });
            setMenu(false);
          }}>
            Undo last move
          </button>
          <button type="button" className="btn-ghost mt-2 w-full" onClick={() => { setRules(true); setMenu(false); }}>
            How to play
          </button>
          <button type="button" className="btn-ghost mt-2 w-full" onClick={onTitle}>
            Back to the title
          </button>
          <button type="button" className="btn-ghost mt-2 w-full text-bad" onClick={onAbandon}>
            Abandon this campaign
          </button>
        </Modal>
      )}
      {rules && guide && (
        <Modal title={guide.name} onClose={() => setRules(false)}>
          <p className="text-gold-bright">{guide.text}</p>
          <p className="mt-2 text-sm text-muted">{guide.bio}</p>
          <RulesList />
          <button type="button" className="btn-gold mt-4 w-full" onClick={() => setRules(false)}>
            Back to the map
          </button>
        </Modal>
      )}
    </div>
  );
}

function shortRoll(game: Game): string {
  const total = game.roll[0] + game.roll[1];
  const bits = (["F", "M", "G"] as const).filter((r) => game.gain[r] > 0).map((r) => `+${game.gain[r]} ${RN[r]}`);
  const dice = total === 7 ? "Rolled a quiet 7" : `Rolled ${total}`;
  const pay = bits.length ? bits.join(", ") : "the dice paid you nothing";
  const tithe = game.tithe.G > 0 ? ` Capitals sent ${game.tithe.F} of each.` : "";
  return `${dice}: ${pay}.${tithe}`;
}

function LandSheet({
  camp,
  game,
  index,
  onAct,
  onFight,
}: {
  camp: Campaign;
  game: Game;
  index: number;
  onAct: (g: Game) => void;
  onFight: (text: string) => void;
}) {
  const p = camp.provinces[index];
  const t = game.pv[index];
  const fi = humanIndex(game);
  const region = camp.regions.find((r) => r.id === p.r)?.name ?? p.r;
  const mine = t.o === fi;
  const empty = t.o < 0;
  const touch = p.adj.some((q) => game.pv[q].o === fi);
  const locked = game.phase !== "act" || !!game.over;
  const owner = empty ? "Nobody holds it yet" : mine ? "This land is yours" : `Held by ${game.f[t.o].name}`;
  const resName = p.res === "F" ? "food" : p.res === "M" ? "materials" : "gold";
  const from = bestAttackFrom(game, camp, fi, index);
  const [ab, db] = from >= 0 ? bonuses(game, camp, fi, index) : [0, 0];
  const word = from >= 0 ? oddsWord(ready(game.pv[from]), t.a, ab, db) : "poor";

  return (
    <div className="p-4">
      <p className="font-display text-2xl">{p.n}</p>
      <p className="text-sm text-gold">{region}</p>
      <p className="mt-2 text-sm">
        Known for {p.pr.toLowerCase()}, which pays as <span className="text-parchment">{resName}</span>. The dice number here is{" "}
        <span className="font-bold text-gold-bright">{t.num}</span>.
      </p>
      <p className="mt-1 text-sm text-muted">
        {owner}. Soldiers: {t.a}.{t.mk ? " A market makes it pay one extra." : ""}
        {isKey(camp, index) ? " Key land: it pays double." : ""}
        {p.h ? " Hills help the defender." : ""}
        {isAnyCapital(game, index) ? " This is a capital." : ""}
      </p>
      <div className="mt-3 grid gap-2">
        {empty && touch && (
          <Action
            label={hasBag(game.f[fi].res, claimCost()) ? `Settle · ${costText(claimCost())}` : `Need ${costText(claimCost())} to settle`}
            disabled={locked || !hasBag(game.f[fi].res, claimCost())}
            onClick={() => {
              const r = settle(game, camp, fi, index);
              if (r.ok) onAct(r.game);
            }}
          />
        )}
        {empty && !touch && <p className="text-sm text-muted">You can only settle land that touches yours.</p>}
        {mine && (
          <>
            <Action
              label={
                hasBag(game.f[fi].res, recruitCost(game.f[fi].guide))
                  ? `Raise a soldier · ${costText(recruitCost(game.f[fi].guide))}`
                  : `Need ${costText(recruitCost(game.f[fi].guide))} to raise a soldier`
              }
              disabled={locked || t.a >= 6 || !hasBag(game.f[fi].res, recruitCost(game.f[fi].guide))}
              onClick={() => {
                const r = recruit(game, camp, fi, index);
                if (r.ok) onAct(r.game);
              }}
            />
            <Action
              ghost
              label={
                t.mk
                  ? "Market already built"
                  : hasBag(game.f[fi].res, marketCost())
                    ? `Build a market · ${costText(marketCost())}`
                    : `Need ${costText(marketCost())} for a market`
              }
              disabled={locked || !!t.mk || !hasBag(game.f[fi].res, marketCost())}
              onClick={() => {
                const r = buildMarket(game, camp, fi, index);
                if (r.ok) onAct(r.game);
              }}
            />
          </>
        )}
        {!empty && !mine && touch && from >= 0 && (
          <>
            <p className="text-sm">{oddsSentence(word)} You would send {ready(game.pv[from])} from {camp.provinces[from].n} and leave one behind.</p>
            <Action
              label={`Attack from ${camp.provinces[from].n}`}
              disabled={locked}
              onClick={() => {
                const r = attack(game, camp, fi, from, index);
                if ("error" in r) return;
                onAct(r.game);
                onFight(r.summary);
              }}
            />
          </>
        )}
        {!empty && !mine && touch && from < 0 && (
          <p className="text-sm text-muted">You need two soldiers on a land next to this one. One always stays behind.</p>
        )}
        {!empty && !mine && !touch && <p className="text-sm text-muted">This land doesn’t touch yours.</p>}
      </div>
    </div>
  );
}

function Action({ label, disabled, onClick, ghost }: { label: string; disabled?: boolean; onClick: () => void; ghost?: boolean }) {
  return (
    <button type="button" className={`${ghost ? "btn-ghost" : "btn-gold"} w-full`} disabled={disabled} onClick={onClick}>
      {label}
    </button>
  );
}

function SwapDialog({
  res,
  used,
  onClose,
  onSwap,
}: {
  res: Bag;
  used: boolean;
  onClose: () => void;
  onSwap: (give: ResKey, get: ResKey) => void;
}) {
  const [give, setGive] = useState<ResKey>("F");
  const [get, setGet] = useState<ResKey>("G");
  const ok = !used && give !== get && res[give] >= SWAP_RATE;
  return (
    <Modal title="Swap at the market" onClose={onClose}>
      <p className="text-sm text-muted">Trade 3 of one good for 1 of another. Once each year.</p>
      <p className="mt-3 text-sm">Give 3</p>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {RES_META.map((r) => (
          <button key={r.key} type="button" className={give === r.key ? "btn-gold" : "btn-ghost"} onClick={() => setGive(r.key)}>
            {r.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm">Get 1</p>
      <div className="mt-1 grid grid-cols-3 gap-2">
        {RES_META.map((r) => (
          <button key={r.key} type="button" className={get === r.key ? "btn-gold" : "btn-ghost"} onClick={() => setGet(r.key)}>
            {r.label}
          </button>
        ))}
      </div>
      <button type="button" className="btn-gold mt-4 w-full" disabled={!ok} onClick={() => onSwap(give, get)}>
        {used ? "Already swapped this year" : ok ? `Swap 3 ${RN[give]} for 1 ${RN[get]}` : `Need 3 ${RN[give]}`}
      </button>
    </Modal>
  );
}

function Ending({
  camp,
  game,
  onAgain,
  onTitle,
}: {
  camp: Campaign;
  game: Game;
  onAgain: () => void;
  onTitle: () => void;
}) {
  const fi = humanIndex(game);
  const win = !!game.over && game.over.winner === fi && game.over.type !== "defeat";
  const order = ranking(game);
  return (
    <div className="fixed inset-0 overflow-y-auto bg-jade-deep text-ink">
      <img
        src={pub(`/vassalia/end/${camp.id}-${win ? "win" : "lose"}.webp`)}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-t from-jade-deep via-jade-deep/80 to-jade-deep/30" />
      <div className="relative mx-auto flex min-h-full max-w-lg flex-col justify-end px-5 pt-16 pb-10">
        <p className="kicker">{win ? "Victory" : "The campaign ends"}</p>
        <h1 className="mt-2 font-display text-4xl">{win ? "The land is yours" : `${game.f[game.over?.winner ?? 0].name} hold more`}</h1>
        <p className="mt-2 text-muted">
          {game.over?.type === "domination"
            ? "Every capital flew one banner."
            : game.over?.type === "defeat" && !game.f[fi].alive
              ? "Your house was driven from the map."
              : "Eight years are up. The house with the most land takes the crown."}
        </p>
        <ol className="mt-4 grid gap-2">
          {order.map((i, place) => (
            <li key={game.f[i].hid} className="flex items-center gap-3 rounded-xl bg-jade/80 px-3 py-2">
              <span className="w-6 font-display text-gold">{place + 1}</span>
              <img src={pub(`/vassalia/crests/${game.f[i].hid}.webp`)} alt="" className="size-10 object-contain" />
              <span className="flex-1" style={{ color: game.f[i].col }}>
                {game.f[i].name}
                {i === fi ? " (you)" : ""}
              </span>
              <span className="text-sm">{landsOf(game, i)} lands</span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn-gold mt-5 w-full" onClick={onAgain}>
          Play this map again
        </button>
        <button type="button" className="btn-ghost mt-2 w-full" onClick={onTitle}>
          Choose another country
        </button>
      </div>
    </div>
  );
}

function RulesList() {
  return (
    <ul className="mt-3 grid gap-2 text-sm text-muted">
      <li>Lands pay when the dice match their number. A 7 pays nobody.</li>
      <li>Settle land that touches yours. Markets pay one extra. Key lands pay double.</li>
      <li>Leave one soldier at home when you attack. Higher die removes a soldier.</li>
      <li>Most land after 8 years wins. Take every capital and you win right away.</li>
    </ul>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-jade-deep/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dock w-full max-w-md rounded-2xl bg-jade-panel p-4 shadow-[inset_0_0_0_1px_rgba(201,166,91,0.4)]">
        <div className="mb-2 flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl">{title}</h2>
          {onClose && (
            <button type="button" className="btn-ghost size-11 min-h-11 p-0" aria-label="Close" onClick={onClose}>
              <X className="size-5" />
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
