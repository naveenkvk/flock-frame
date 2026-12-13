import "./style.css";
import { seedFromString } from "./core/rng";
import { medalFor } from "./core/scoring";
import {
  GOLDEN,
  SPECIES,
  WORLD_H,
  WORLD_W,
  createGame,
  speciesById,
  startRun,
  type GameState,
  type Mode,
} from "./core/state";
import { step, type Input } from "./core/step";
import { draw } from "./render/canvas";
import { loadSave, storeSave } from "./storage/save";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`missing #${id}`);
  return node as T;
}

const canvas = el<HTMLCanvasElement>("game");
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Canvas 2D unavailable");

const hudScore = el("hud-score");
const hudTime = el("hud-time");
const hudFrames = el("hud-frames");
const overlayTitle = el("overlay-title");
const overlayPause = el("overlay-pause");
const overlayResults = el("overlay-results");
const srStatus = el("sr-status");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let save = loadSave();
let soundOn = true;
let audio: AudioContext | null = null;

function dailySeed(): number {
  const now = new Date();
  const key = `${now.getUTCFullYear()}-${now.getUTCMonth() + 1}-${now.getUTCDate()}`;
  return seedFromString(`flock-frame-${key}`);
}

let state: GameState = createGame(dailySeed(), "daily");
let aimTarget: { x: number; y: number } | null = null;
let shootQueued = false;
const keys = new Set<string>();
let resultsShown = false;

function beep(freq: number, dur: number, gain = 0.05): void {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch {
    // Audio is optional.
  }
}

function shutterSound(points: number): void {
  beep(1400, 0.05, 0.04);
  if (points > 0) window.setTimeout(() => beep(880 + Math.min(points, 1600) / 2, 0.14, 0.05), 60);
}

function announce(text: string): void {
  srStatus.textContent = text;
}

function begin(mode: Mode): void {
  const seed = mode === "daily" ? dailySeed() : Math.floor(Math.random() * 2 ** 31);
  state = createGame(seed, mode);
  startRun(state);
  resultsShown = false;
  aimTarget = null;
  overlayTitle.classList.add("hidden");
  overlayPause.classList.add("hidden");
  overlayResults.classList.add("hidden");
  announce("Outing started. Frame different species together and shoot.");
}

function showResults(): void {
  resultsShown = true;
  const medal = medalFor(state.score);
  const isBest = state.score > save.bestScore;
  save = {
    bestScore: Math.max(save.bestScore, state.score),
    lifeList: [...new Set([...save.lifeList, ...state.capturedSpecies])],
  };
  storeSave(save);
  el("results-score").textContent = `${state.score} points`;
  el("results-medal").textContent = medal ? `${medal} outing!` : "The light faded — try again for bronze (1000).";
  const journal = el<HTMLUListElement>("results-journal");
  journal.replaceChildren();
  for (const species of [...SPECIES, GOLDEN]) {
    const li = document.createElement("li");
    const got = state.capturedSpecies.includes(species.id);
    li.textContent = got ? `✓ ${species.name}` : species.name;
    if (!got) li.classList.add("missing");
    journal.append(li);
  }
  el("results-best").textContent = isBest
    ? "New personal best!"
    : `Best score: ${save.bestScore}`;
  overlayResults.classList.remove("hidden");
  announce(`Outing over. Score ${state.score}. ${medal ? medal + " medal." : ""}`);
  el<HTMLButtonElement>("btn-again").focus();
}

function syncHud(): void {
  hudScore.textContent = String(state.score);
  hudTime.textContent = String(Math.ceil(state.timeLeft));
  hudFrames.textContent = String(state.framesLeft);
}

function toLogical(event: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * WORLD_W,
    y: ((event.clientY - rect.top) / rect.height) * WORLD_H,
  };
}

let pointerDown: { x: number; y: number; at: number } | null = null;
canvas.addEventListener("pointerdown", (event) => {
  canvas.setPointerCapture(event.pointerId);
  pointerDown = { ...toLogical(event), at: performance.now() };
  aimTarget = toLogical(event);
});
canvas.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" || pointerDown) aimTarget = toLogical(event);
});
canvas.addEventListener("pointerup", (event) => {
  const up = toLogical(event);
  if (
    pointerDown &&
    performance.now() - pointerDown.at < 300 &&
    Math.hypot(up.x - pointerDown.x, up.y - pointerDown.y) < 8 &&
    state.phase === "playing"
  ) {
    shootQueued = true;
  }
  pointerDown = null;
});
canvas.addEventListener("pointercancel", () => {
  pointerDown = null;
});

function queueShoot(): void {
  if (state.phase === "playing") shootQueued = true;
}
el<HTMLButtonElement>("btn-shutter").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  queueShoot();
});

function togglePause(): void {
  if (state.phase === "playing") {
    state.phase = "paused";
    overlayPause.classList.remove("hidden");
  } else if (state.phase === "paused") {
    state.phase = "playing";
    overlayPause.classList.add("hidden");
  }
}
el<HTMLButtonElement>("btn-pause").addEventListener("click", togglePause);
el<HTMLButtonElement>("btn-resume").addEventListener("click", togglePause);
el<HTMLButtonElement>("btn-restart-pause").addEventListener("click", () => begin(state.mode));
el<HTMLButtonElement>("btn-start").addEventListener("click", () => begin("random"));
el<HTMLButtonElement>("btn-daily").addEventListener("click", () => begin("daily"));
el<HTMLButtonElement>("btn-again").addEventListener("click", () => begin(state.mode));
el<HTMLButtonElement>("btn-sound").addEventListener("click", (event) => {
  soundOn = !soundOn;
  (event.currentTarget as HTMLButtonElement).textContent = soundOn ? "🔊" : "🔇";
});
el<HTMLButtonElement>("btn-share").addEventListener("click", async (event) => {
  const names = state.capturedSpecies.map((id) => speciesById(id).name).join(", ");
  const text = `Flock Frame ${state.mode === "daily" ? "daily" : ""}: ${state.score} pts, ${state.capturedSpecies.length} species (${names}) 📸`;
  try {
    await navigator.clipboard.writeText(text);
    (event.currentTarget as HTMLButtonElement).textContent = "Copied!";
  } catch {
    announce(text);
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (key === " " && !event.repeat) {
    if (state.phase === "playing") queueShoot();
    else if (state.phase === "title") begin("random");
  }
  if (key === "escape") togglePause();
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.phase === "playing") togglePause();
});

el("title-best").textContent = save.bestScore > 0 ? `Best score: ${save.bestScore}` : "";

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  // Keyboard aiming.
  const speed = 520 * dt;
  let kx = 0;
  let ky = 0;
  if (keys.has("arrowleft") || keys.has("a")) kx -= speed;
  if (keys.has("arrowright") || keys.has("d")) kx += speed;
  if (keys.has("arrowup") || keys.has("w")) ky -= speed;
  if (keys.has("arrowdown") || keys.has("s")) ky += speed;
  if (kx !== 0 || ky !== 0) {
    aimTarget = { x: state.frameX + kx, y: state.frameY + ky };
  }

  const shotsBefore = state.shots.length;
  const input: Input = { frameTarget: aimTarget, shoot: shootQueued };
  shootQueued = false;
  step(state, input, dt);
  if (state.shots.length > shotsBefore) {
    const shot = state.shots[state.shots.length - 1];
    if (shot) {
      shutterSound(shot.points);
      announce(
        shot.points > 0
          ? `${shot.points} points. Score ${state.score}, ${state.framesLeft} frames left.`
          : `Miss. ${state.framesLeft} frames left.`,
      );
    }
  }
  if (state.phase === "results" && !resultsShown) showResults();

  draw(ctx as CanvasRenderingContext2D, state, now / 1000, reducedMotion);
  syncHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets smoke tests drive a deterministic run.
(window as unknown as { __flockFrame: unknown }).__flockFrame = {
  get state() {
    return state;
  },
  begin,
};
