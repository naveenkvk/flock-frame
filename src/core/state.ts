import { createRng, type Rng } from "./rng";

export const WORLD_W = 960;
export const WORLD_H = 540;
export const FRAME_W = 280;
export const FRAME_H = 196;
export const RUN_SECONDS = 90;
export const RUN_FRAMES = 12;

export type Phase = "title" | "playing" | "paused" | "results";
export type Mode = "daily" | "random";

export interface Species {
  id: string;
  name: string;
  body: string;
  wing: string;
  accent: string;
  /** Relative body size multiplier. */
  size: number;
  /** Wing shape cue so species read by silhouette, not color alone. */
  wingShape: "round" | "pointed" | "long" | "broad" | "fork";
}

export const SPECIES: readonly Species[] = [
  { id: "tanager", name: "Scarlet Tanager", body: "#d93a2b", wing: "#2b2b33", accent: "#f6c453", size: 1.0, wingShape: "round" },
  { id: "bunting", name: "Indigo Bunting", body: "#2f6fd0", wing: "#1d4e9e", accent: "#bcd7ff", size: 0.82, wingShape: "pointed" },
  { id: "goldfinch", name: "American Goldfinch", body: "#f2c531", wing: "#33302a", accent: "#ffffff", size: 0.78, wingShape: "round" },
  { id: "oriole", name: "Baltimore Oriole", body: "#f07f13", wing: "#26221f", accent: "#ffd9a8", size: 0.95, wingShape: "long" },
  { id: "woodduck", name: "Wood Duck", body: "#1f8a70", wing: "#6d4c9f", accent: "#e8f6f0", size: 1.18, wingShape: "broad" },
];

export const GOLDEN: Species = {
  id: "golden",
  name: "Golden Visitor",
  body: "#ffcf3f",
  wing: "#e09f1f",
  accent: "#fff3c4",
  size: 0.9,
  wingShape: "fork",
};

export function speciesById(id: string): Species {
  if (id === GOLDEN.id) return GOLDEN;
  const found = SPECIES.find((s) => s.id === id);
  if (!found) throw new Error(`unknown species ${id}`);
  return found;
}

export interface Bird {
  id: number;
  speciesId: string;
  x: number;
  y: number;
  vx: number;
  baseY: number;
  sineAmp: number;
  sineFreq: number;
  sinePhase: number;
  scale: number;
  photographed: boolean;
}

export interface Shot {
  atSecond: number;
  points: number;
  speciesIds: string[];
  golden: boolean;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  ttl: number;
}

export interface GameState {
  phase: Phase;
  mode: Mode;
  seed: number;
  rng: Rng;
  elapsed: number;
  timeLeft: number;
  framesLeft: number;
  score: number;
  birds: Bird[];
  nextBirdId: number;
  spawnTimer: number;
  goldenSpawned: boolean;
  frameX: number; // center, logical coords
  frameY: number;
  shots: Shot[];
  capturedSpecies: string[];
  flash: number; // seconds remaining of shutter flash
  shutterCooldown: number; // seconds until the shutter can fire again
  popups: Popup[];
  endTimer: number; // delay before results so the last shot registers
}

export function createGame(seed: number, mode: Mode): GameState {
  return {
    phase: "title",
    mode,
    seed,
    rng: createRng(seed),
    elapsed: 0,
    timeLeft: RUN_SECONDS,
    framesLeft: RUN_FRAMES,
    score: 0,
    birds: [],
    nextBirdId: 1,
    spawnTimer: 0.4,
    goldenSpawned: false,
    frameX: WORLD_W / 2,
    frameY: WORLD_H / 2 - 40,
    shots: [],
    capturedSpecies: [],
    flash: 0,
    shutterCooldown: 0,
    popups: [],
    endTimer: 0,
  };
}

export function startRun(state: GameState): void {
  const fresh = createGame(state.seed, state.mode);
  Object.assign(state, fresh, { phase: "playing" as Phase });
}
