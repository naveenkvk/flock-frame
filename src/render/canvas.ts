import { birdInFrame, previewShot } from "../core/scoring";
import {
  FRAME_H,
  FRAME_W,
  WORLD_H,
  WORLD_W,
  speciesById,
  type Bird,
  type GameState,
} from "../core/state";

function drawScene(ctx: CanvasRenderingContext2D, time: number, reducedMotion: boolean): void {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, "#2e4a7a");
  sky.addColorStop(0.42, "#c96f4a");
  sky.addColorStop(0.68, "#f2a65a");
  sky.addColorStop(0.72, "#7fb2b0");
  sky.addColorStop(1, "#2f6f6a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Sun low over the water.
  const sunX = WORLD_W * 0.72;
  const sunY = WORLD_H * 0.66;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, "rgba(255,214,140,0.95)");
  glow.addColorStop(0.25, "rgba(255,170,90,0.55)");
  glow.addColorStop(1, "rgba(255,170,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Distant treeline.
  ctx.fillStyle = "rgba(38,58,64,0.85)";
  ctx.beginPath();
  ctx.moveTo(0, WORLD_H * 0.7);
  for (let x = 0; x <= WORLD_W; x += 48) {
    ctx.lineTo(x, WORLD_H * 0.7 - 14 - ((x * 37) % 23));
  }
  ctx.lineTo(WORLD_W, WORLD_H * 0.72);
  ctx.lineTo(0, WORLD_H * 0.72);
  ctx.closePath();
  ctx.fill();

  // Water shimmer.
  ctx.strokeStyle = "rgba(255,220,170,0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = WORLD_H * 0.74 + i * 5.4;
    const w = 26 + ((i * 53) % 70);
    const drift = reducedMotion ? 0 : Math.sin(time * 0.7 + i) * 8;
    const x = ((i * 137) % WORLD_W) + drift;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
  }

  // Foreground reeds.
  ctx.strokeStyle = "rgba(24,44,40,0.9)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const x = (i * 89) % WORLD_W;
    const h = 44 + ((i * 61) % 66);
    const sway = reducedMotion ? 0 : Math.sin(time * 1.1 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(x, WORLD_H);
    ctx.quadraticCurveTo(x + sway, WORLD_H - h * 0.6, x + sway * 1.6, WORLD_H - h);
    ctx.stroke();
  }
}

function drawBird(ctx: CanvasRenderingContext2D, bird: Bird, time: number): void {
  const species = speciesById(bird.speciesId);
  const dir = bird.vx >= 0 ? 1 : -1;
  const s = bird.scale;
  const flap = Math.sin(time * 14 + bird.sinePhase * 3) * 0.85;
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.scale(dir * s, s);
  if (bird.photographed) ctx.globalAlpha = 0.45;

  // Tail.
  ctx.fillStyle = species.wing;
  ctx.beginPath();
  if (species.wingShape === "fork") {
    ctx.moveTo(-16, 0);
    ctx.lineTo(-34, -9);
    ctx.lineTo(-27, 0);
    ctx.lineTo(-34, 9);
  } else {
    ctx.moveTo(-15, 0);
    ctx.lineTo(-32, -6);
    ctx.lineTo(-32, 6);
  }
  ctx.closePath();
  ctx.fill();

  // Far wing.
  ctx.fillStyle = species.wing;
  ctx.save();
  ctx.rotate(-flap * 0.7);
  ctx.beginPath();
  ctx.ellipse(-2, -8, 20, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 11, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Belly accent.
  ctx.fillStyle = species.accent;
  ctx.beginPath();
  ctx.ellipse(4, 5, 13, 5.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Head + beak + eye.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.arc(19, -6, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b2118";
  ctx.beginPath();
  ctx.moveTo(26, -7);
  ctx.lineTo(38, -4.5);
  ctx.lineTo(26, -2.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#14100c";
  ctx.beginPath();
  ctx.arc(21.5, -8, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Near wing (shape cue per species).
  ctx.fillStyle = species.wing;
  ctx.save();
  ctx.translate(0, -3);
  ctx.rotate(flap * 0.75);
  ctx.beginPath();
  const len = species.wingShape === "long" ? 34 : species.wingShape === "broad" ? 27 : 24;
  const wid = species.wingShape === "broad" ? 11 : species.wingShape === "pointed" ? 5.5 : 8;
  ctx.ellipse(-len / 2 + 4, -4, len / 2, wid, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();

  if (bird.speciesId === "golden" && !bird.photographed) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,215,90,0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, 34 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  time: number,
  reducedMotion: boolean,
): void {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  drawScene(ctx, time, reducedMotion);

  const preview = state.phase === "playing" ? previewShot(state) : null;
  for (const bird of state.birds) drawBird(ctx, bird, time);

  // Highlight birds that would score.
  if (preview) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2.5;
    for (const bird of state.birds) {
      if (!bird.photographed && birdInFrame(state, bird)) {
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, 32 * bird.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (state.phase === "playing" || state.phase === "paused") {
    const x = state.frameX - FRAME_W / 2;
    const y = state.frameY - FRAME_H / 2;
    ctx.save();
    ctx.strokeStyle = preview && preview.points > 0 ? "#ffe08a" : "rgba(255,255,255,0.9)";
    ctx.lineWidth = 3;
    const c = 26;
    const corners: Array<[number, number, number, number]> = [
      [x, y, 1, 1],
      [x + FRAME_W, y, -1, 1],
      [x, y + FRAME_H, 1, -1],
      [x + FRAME_W, y + FRAME_H, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
    // Center dot.
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(state.frameX, state.frameY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (preview && preview.points > 0) {
      ctx.font = "700 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe08a";
      ctx.strokeStyle = "rgba(40,25,10,0.8)";
      ctx.lineWidth = 4;
      const label = `+${preview.points}`;
      ctx.strokeText(label, state.frameX, y - 12);
      ctx.fillText(label, state.frameX, y - 12);
    }
    ctx.restore();
  }

  for (const popup of state.popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, popup.ttl);
    ctx.font = "800 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = popup.text === "miss" ? "#e8e2d8" : "#ffe08a";
    ctx.strokeStyle = "rgba(40,25,10,0.85)";
    ctx.lineWidth = 5;
    const y = popup.y - (1.1 - popup.ttl) * 34;
    ctx.strokeText(popup.text, popup.x, y);
    ctx.fillText(popup.text, popup.x, y);
    ctx.restore();
  }

  // Shutter feedback is an edge vignette, never a full-screen white flash
  // (photosensitivity), and is suppressed entirely under reduced motion.
  if (state.flash > 0 && !reducedMotion) {
    ctx.save();
    const vignette = ctx.createRadialGradient(
      WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.32,
      WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.62,
    );
    vignette.addColorStop(0, "rgba(255,255,255,0)");
    vignette.addColorStop(1, `rgba(255,246,220,${Math.min(0.45, state.flash * 2.2)})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.restore();
  }
}
