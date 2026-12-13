import { FRAME_H, FRAME_W, GOLDEN, type Bird, type GameState } from "./state";

/** Points by number of distinct species fully inside the frame. */
export const COMBO_POINTS: readonly number[] = [0, 100, 400, 900, 1600, 2500];
export const GOLDEN_BONUS = 300;

export const MEDALS = [
  { id: "gold", label: "Gold", min: 3000 },
  { id: "silver", label: "Silver", min: 2000 },
  { id: "bronze", label: "Bronze", min: 1000 },
] as const;

export function medalFor(score: number): string | null {
  for (const medal of MEDALS) {
    if (score >= medal.min) return medal.label;
  }
  return null;
}

/** Bird body radius in logical units, used for the fully-inside test. */
export function birdRadius(bird: Bird): number {
  return 26 * bird.scale;
}

export function birdInFrame(state: GameState, bird: Bird): boolean {
  const r = birdRadius(bird);
  return (
    bird.x - r >= state.frameX - FRAME_W / 2 &&
    bird.x + r <= state.frameX + FRAME_W / 2 &&
    bird.y - r >= state.frameY - FRAME_H / 2 &&
    bird.y + r <= state.frameY + FRAME_H / 2
  );
}

export interface ShotPreview {
  points: number;
  speciesIds: string[];
  golden: boolean;
  birdIds: number[];
}

/** What a shutter press right now would score. Pure; does not mutate. */
export function previewShot(state: GameState): ShotPreview {
  const inside = state.birds.filter((b) => !b.photographed && birdInFrame(state, b));
  const speciesIds = [...new Set(inside.map((b) => b.speciesId))];
  const golden = speciesIds.includes(GOLDEN.id);
  const combo = COMBO_POINTS[Math.min(speciesIds.length, COMBO_POINTS.length - 1)] ?? 0;
  return {
    points: combo + (golden ? GOLDEN_BONUS : 0),
    speciesIds,
    golden,
    birdIds: inside.map((b) => b.id),
  };
}
