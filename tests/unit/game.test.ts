import { describe, expect, it } from "vitest";
import { seedFromString } from "../../src/core/rng";
import { birdInFrame, medalFor, previewShot } from "../../src/core/scoring";
import { createGame, startRun, type Bird, type GameState } from "../../src/core/state";
import { NO_INPUT, step } from "../../src/core/step";

function bird(partial: Partial<Bird>): Bird {
  return {
    id: 1,
    speciesId: "tanager",
    x: 480,
    y: 230,
    vx: 100,
    baseY: 230,
    sineAmp: 0,
    sineFreq: 1,
    sinePhase: 0,
    scale: 1,
    photographed: false,
    ...partial,
  };
}

function playingState(seed = 42): GameState {
  const state = createGame(seed, "random");
  startRun(state);
  state.spawnTimer = 999; // no ambient spawns in unit tests
  return state;
}

describe("scoring", () => {
  it("scores distinct species combos", () => {
    const state = playingState();
    state.birds = [
      bird({ id: 1, speciesId: "tanager", x: 430 }),
      bird({ id: 2, speciesId: "bunting", x: 480 }),
      bird({ id: 3, speciesId: "goldfinch", x: 530 }),
    ];
    expect(previewShot(state).points).toBe(900);
  });

  it("does not multiply same-species duplicates", () => {
    const state = playingState();
    state.birds = [bird({ id: 1, x: 450 }), bird({ id: 2, x: 510 })];
    expect(previewShot(state).points).toBe(100);
  });

  it("adds the golden bonus", () => {
    const state = playingState();
    state.birds = [bird({ id: 1, speciesId: "golden" })];
    const preview = previewShot(state);
    expect(preview.golden).toBe(true);
    expect(preview.points).toBe(400);
  });

  it("requires the whole bird inside the frame", () => {
    const state = playingState();
    const edge = bird({ x: state.frameX + 140 }); // center on frame edge
    expect(birdInFrame(state, edge)).toBe(false);
    expect(birdInFrame(state, bird({}))).toBe(true);
  });

  it("medals at thresholds", () => {
    expect(medalFor(999)).toBeNull();
    expect(medalFor(1000)).toBe("Bronze");
    expect(medalFor(2000)).toBe("Silver");
    expect(medalFor(3000)).toBe("Gold");
  });
});

describe("shooting", () => {
  it("consumes film, marks birds, and prevents re-farming", () => {
    const state = playingState();
    state.birds = [bird({ id: 1 }), bird({ id: 2, speciesId: "oriole", x: 520 })];
    step(state, { frameTarget: null, shoot: true }, 0.016);
    expect(state.framesLeft).toBe(11);
    expect(state.score).toBe(400);
    expect(state.capturedSpecies.sort()).toEqual(["oriole", "tanager"]);
    expect(previewShot(state).points).toBe(0);
  });

  it("shutter cooldown stops a double-tap burning two frames", () => {
    const state = playingState();
    state.birds = [];
    step(state, { frameTarget: null, shoot: true }, 0.016);
    step(state, { frameTarget: null, shoot: true }, 0.016);
    expect(state.framesLeft).toBe(11);
    for (let i = 0; i < 25; i++) step(state, NO_INPUT, 0.016);
    step(state, { frameTarget: null, shoot: true }, 0.016);
    expect(state.framesLeft).toBe(10);
  });

  it("a miss still consumes film", () => {
    const state = playingState();
    state.birds = [];
    step(state, { frameTarget: null, shoot: true }, 0.016);
    expect(state.framesLeft).toBe(11);
    expect(state.score).toBe(0);
  });

  it("ends the run when film runs out", () => {
    const state = playingState();
    state.framesLeft = 1;
    step(state, { frameTarget: null, shoot: true }, 0.016);
    for (let i = 0; i < 80 && state.phase === "playing"; i++) step(state, NO_INPUT, 0.016);
    expect(state.phase).toBe("results");
  });

  it("ends the run when light runs out", () => {
    const state = playingState();
    state.timeLeft = 0.05;
    for (let i = 0; i < 80 && state.phase === "playing"; i++) step(state, NO_INPUT, 0.016);
    expect(state.phase).toBe("results");
  });
});

describe("determinism", () => {
  it("same seed produces the same spawns", () => {
    const run = () => {
      const state = createGame(1234, "daily");
      startRun(state);
      for (let i = 0; i < 60 * 20; i++) step(state, NO_INPUT, 1 / 60);
      return state.birds.map((b) => `${b.speciesId}@${Math.round(b.x)},${Math.round(b.y)}`);
    };
    expect(run()).toEqual(run());
  });

  it("daily seed is stable per date string", () => {
    expect(seedFromString("flock-frame-2026-12-13")).toBe(seedFromString("flock-frame-2026-12-13"));
    expect(seedFromString("flock-frame-2026-12-13")).not.toBe(seedFromString("flock-frame-2026-12-14"));
  });

  it("birds spawn during a run and stay in the sky band", () => {
    const state = createGame(7, "random");
    startRun(state);
    let sawBird = false;
    for (let i = 0; i < 60 * 30; i++) {
      step(state, NO_INPUT, 1 / 60);
      if (state.birds.length > 0) sawBird = true;
      for (const b of state.birds) {
        expect(b.y).toBeGreaterThan(0);
        expect(b.y).toBeLessThan(460);
      }
    }
    expect(sawBird).toBe(true);
  });
});
