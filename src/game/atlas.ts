import raw from "./atlas.json" with { type: "json" };
import type { Atlas, Campaign } from "./types";

export const ATLAS = raw as Atlas;

export function campaignById(id: string): Campaign {
  return ATLAS.campaigns.find((c) => c.id === id) ?? ATLAS.campaigns[0];
}
