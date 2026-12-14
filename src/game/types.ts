export type ResKey = "F" | "M" | "G";
export type Bag = Record<ResKey, number>;

export type Province = {
  n: string;
  r: string;
  pr: string;
  res: ResKey;
  h: number;
  adj: number[];
  x: number;
  y: number;
  d: string;
};

export type HouseDef = {
  id: string;
  name: string;
  cap: string;
  col: string;
  dk: string;
  blurb: string;
};

export type GuideDef = {
  id: string;
  name: string;
  short: string;
  text: string;
  bio: string;
  slug: string;
};

export type Campaign = {
  id: string;
  name: string;
  title: string;
  blurb: string;
  unit: string;
  units: string;
  w: number;
  h: number;
  regions: { id: string; name: string }[];
  keys: number[];
  provinces: Province[];
  houses: HouseDef[];
  guides: GuideDef[];
  note: string;
};

export type Atlas = { campaigns: Campaign[] };

export type Tile = { o: number; a: number; mk: number; num: number; sp: number };

export type Faction = {
  hid: string;
  name: string;
  col: string;
  dk: string;
  human: boolean;
  guide: string;
  res: Bag;
  alive: boolean;
  cap: number;
  swapped: boolean;
};

export type Phase = "act" | "recap" | "over";

export type Outcome =
  | { type: "years" | "domination"; winner: number }
  | { type: "defeat"; winner: number };

export type Game = {
  v: 1;
  map: string;
  year: number;
  maxYears: number;
  seed: number;
  pv: Tile[];
  f: Faction[];
  roll: [number, number];
  phase: Phase;
  over: Outcome | null;
  log: string[];
  rivalNotes: string[];
  paid: number[];
  gain: Bag;
  tithe: Bag;
};

export type AttackReport = {
  game: Game;
  won: boolean;
  summary: string;
  fromName: string;
  toName: string;
  sent: number;
  lostAttack: number;
  lostDefend: number;
};
