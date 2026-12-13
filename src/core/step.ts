import { nextFloat, pick, range } from "./rng";
import { previewShot } from "./scoring";
import {
  FRAME_H,
  FRAME_W,
  GOLDEN,
  SPECIES,
  WORLD_H,
  WORLD_W,
  speciesById,
  type Bird,
  type GameState,
} from "./state";

export interface Input {
  /** Desired viewfinder center (logical coords), or null to keep position. */
  frameTarget: { x: number; y: number } | null;
  shoot: boolean;
}

export const NO_INPUT: Input = { frameTarget: null, shoot: false };

function clampFrame(state: GameState): void {
  state.frameX = Math.min(WORLD_W - FRAME_W / 2, Math.max(FRAME_W / 2, state.frameX));
  state.frameY = Math.min(WORLD_H - FRAME_H / 2, Math.max(FRAME_H / 2, state.frameY));
}

/** Difficulty stage 0, 1, 2 across the 90-second run. */
export function stageFor(elapsed: number): number {
  if (elapsed < 30) return 0;
  if (elapsed < 60) return 1;
  return 2;
}

function spawnBird(
  state: GameState,
  speciesId: string,
  dir: 1 | -1,
  y: number,
  speed: number,
  xOffset: number,
): void {
  const species = speciesById(speciesId);
  const bird: Bird = {
    id: state.nextBirdId++,
    speciesId,
    x: dir === 1 ? -60 - xOffset : WORLD_W + 60 + xOffset,
    y,
    vx: dir * speed,
    baseY: y,
    sineAmp: range(state.rng, 6, 26),
    sineFreq: range(state.rng, 0.6, 1.6),
    sinePhase: range(state.rng, 0, Math.PI * 2),
    scale: species.size * range(state.rng, 0.9, 1.1),
    photographed: false,
  };
  state.birds.push(bird);
}

/**
 * Spawn a crossing event. Later stages favour multi-species groups flying
 * together so combo shots are regularly available (no boring waiting).
 */
function spawnEvent(state: GameState): void {
  const stage = stageFor(state.elapsed);
  const dir: 1 | -1 = nextFloat(state.rng) < 0.5 ? 1 : -1;
  const baseSpeed = [95, 125, 155][stage] ?? 120;
  const speed = baseSpeed * range(state.rng, 0.85, 1.2);
  const y = range(state.rng, 90, WORLD_H - 170);

  // One guaranteed golden visitor, somewhere in the middle of the run.
  if (!state.goldenSpawned && state.elapsed > 35 && nextFloat(state.rng) < 0.35) {
    state.goldenSpawned = true;
    spawnBird(state, GOLDEN.id, dir, y, speed * 1.05, 0);
    return;
  }

  const roll = nextFloat(state.rng);
  const groupSize =
    stage === 0 ? (roll < 0.55 ? 1 : 2) : stage === 1 ? (roll < 0.3 ? 1 : roll < 0.75 ? 2 : 3) : roll < 0.15 ? 1 : roll < 0.55 ? 2 : roll < 0.9 ? 3 : 4;

  const pool = [...SPECIES];
  for (let i = 0; i < groupSize; i++) {
    const idx = Math.floor(nextFloat(state.rng) * pool.length);
    const species = pool.splice(idx, 1)[0] ?? pick(state.rng, SPECIES);
    spawnBird(
      state,
      species.id,
      dir,
      y + (i - (groupSize - 1) / 2) * range(state.rng, 34, 52),
      speed * range(state.rng, 0.94, 1.06),
      i * range(state.rng, 26, 60),
    );
  }
}

function shoot(state: GameState): void {
  if (state.framesLeft <= 0 || state.shutterCooldown > 0) return;
  state.shutterCooldown = 0.3; // a double-tap must not burn two frames
  const preview = previewShot(state);
  state.framesLeft -= 1;
  state.flash = 0.18;
  state.score += preview.points;
  for (const bird of state.birds) {
    if (preview.birdIds.includes(bird.id)) bird.photographed = true;
  }
  for (const id of preview.speciesIds) {
    if (!state.capturedSpecies.includes(id)) state.capturedSpecies.push(id);
  }
  state.shots.push({
    atSecond: Math.round(state.elapsed),
    points: preview.points,
    speciesIds: preview.speciesIds,
    golden: preview.golden,
  });
  state.popups.push({
    x: state.frameX,
    y: state.frameY - FRAME_H / 2 - 14,
    text: preview.points > 0 ? `+${preview.points}` : "miss",
    ttl: 1.1,
  });
  if (state.framesLeft <= 0 && state.endTimer === 0) state.endTimer = 0.9;
}

/** Advance the simulation. Pure with respect to the outside world. */
export function step(state: GameState, input: Input, dt: number): void {
  if (state.phase !== "playing") return;
  const clampedDt = Math.min(dt, 0.05);

  if (input.frameTarget) {
    state.frameX = input.frameTarget.x;
    state.frameY = input.frameTarget.y;
    clampFrame(state);
  }
  if (input.shoot) shoot(state);

  state.elapsed += clampedDt;
  state.timeLeft = Math.max(0, state.timeLeft - clampedDt);
  state.flash = Math.max(0, state.flash - clampedDt);
  state.shutterCooldown = Math.max(0, state.shutterCooldown - clampedDt);
  for (const popup of state.popups) popup.ttl -= clampedDt;
  state.popups = state.popups.filter((p) => p.ttl > 0);

  state.spawnTimer -= clampedDt;
  if (state.spawnTimer <= 0 && state.timeLeft > 2) {
    spawnEvent(state);
    const stage = stageFor(state.elapsed);
    state.spawnTimer = range(state.rng, [2.2, 1.8, 1.5][stage] ?? 1.8, [3.2, 2.6, 2.2][stage] ?? 2.6);
  }

  for (const bird of state.birds) {
    bird.x += bird.vx * clampedDt;
    bird.y = bird.baseY + Math.sin(state.elapsed * bird.sineFreq * Math.PI + bird.sinePhase) * bird.sineAmp;
  }
  state.birds = state.birds.filter((b) => b.x > -140 && b.x < WORLD_W + 140);

  if (state.timeLeft <= 0 && state.endTimer === 0) state.endTimer = 0.4;
  if (state.endTimer > 0) {
    state.endTimer -= clampedDt;
    if (state.endTimer <= 0 && (state.timeLeft <= 0 || state.framesLeft <= 0)) {
      state.phase = "results";
    }
  }
}
