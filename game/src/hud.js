// Screen-space interface for Barnstorm Escape: the three-panel HUD
// (feather lives + flap charges, zone/progress/pursuit track, score
// and combo), the dash and parry cooldown pills, the danger vignette,
// incoming-knife edge warnings, the mouse reticle and pause overlay.

import { INK, clamp, celText, roundRectPath } from "./utils.js";
import { GOAL_METERS, PIXELS_PER_METER, ZONE_NAMES, zoneIndexAt } from "./terrain.js";

function panel(ctx, x, y, w, h) {
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = "rgba(24, 14, 28, 0.84)";
  ctx.fill();
  ctx.strokeStyle = "#fcbf49";
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

export function drawHUD(g, ctx, sound) {
  const pad = 16;
  const p = g.player;

  // Top-left: feather lives and remaining air flaps
  panel(ctx, pad, pad, 226, 72);
  for (let i = 0; i < g.maxLives; i++) {
    const active = i < g.lives;
    ctx.save();
    ctx.translate(pad + 32 + i * 34, pad + 26);
    ctx.rotate(-0.35);
    ctx.fillStyle = active ? "#ff9e00" : "#3d2c42";
    ctx.strokeStyle = active ? "#fff3b0" : INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  celText(ctx, `${g.lives}/${g.maxLives} LIVES`, pad + 170, pad + 26, "900 12px sans-serif", "#fff3b0", 2);
  celText(
    ctx,
    `AIR FLAPS: ${"▲".repeat(p.flapsLeft)}${"△".repeat(p.maxFlaps - p.flapsLeft)}`,
    pad + 113, pad + 53, "900 12px sans-serif", "#80ed99", 2
  );

  // Top-centre: zone, distance and the pursuit track
  const progW = Math.min(440, g.width - 530);
  if (progW > 170) {
    const progX = g.width * 0.5 - progW * 0.5;
    panel(ctx, progX, pad, progW, 72);
    const meters = Math.floor(clamp(p.x / PIXELS_PER_METER, 0, GOAL_METERS));
    celText(
      ctx,
      `${ZONE_NAMES[zoneIndexAt(meters)]}  •  ${meters}m / ${GOAL_METERS}m`,
      g.width * 0.5, pad + 20, "900 12px sans-serif", "#ffd166", 2.5
    );
    const trackX = progX + 26;
    const trackW = progW - 52;
    const trackY = pad + 48;
    roundRectPath(ctx, trackX, trackY - 6, trackW, 12, 6);
    ctx.fillStyle = "#120a16";
    ctx.fill();
    ctx.strokeStyle = "#fcbf49";
    ctx.lineWidth = 2;
    for (const frac of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(trackX + trackW * frac, trackY - 8);
      ctx.lineTo(trackX + trackW * frac, trackY + 8);
      ctx.stroke();
    }
    const pct = clamp(meters / GOAL_METERS, 0, 1);
    roundRectPath(ctx, trackX, trackY - 6, Math.max(10, trackW * pct), 12, 6);
    ctx.fillStyle = "#80ed99";
    ctx.fill();
    const turkeyX = trackX + trackW * pct;
    const farmerX = Math.max(trackX, turkeyX - (1 - g.pursuit.ratio) * 58);
    ctx.fillStyle = "#e63946";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(farmerX, trackY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffbe0b";
    ctx.beginPath();
    ctx.arc(turkeyX, trackY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Top-right: score, combo, mute and pause buttons
  const scoreW = 224;
  const scoreX = g.width - pad - scoreW;
  panel(ctx, scoreX, pad, scoreW, 72);
  celText(ctx, Math.floor(g.score).toLocaleString(), scoreX + scoreW * 0.5, pad + 24, "900 24px sans-serif", "#ffffff", 3);
  celText(ctx, `COMBO x${g.combo}`, scoreX + 64, pad + 53, "900 13px sans-serif", g.combo > 1 ? "#00f5d4" : "#adb5bd", 2);
  const muteBtn = { x: scoreX + scoreW - 76, y: pad + 40, w: 32, h: 24 };
  const pauseBtn = { x: scoreX + scoreW - 38, y: pad + 40, w: 32, h: 24 };
  for (const b of [{ r: muteBtn, lbl: sound.muted ? "🔇" : "🔊" }, { r: pauseBtn, lbl: "❚❚" }]) {
    roundRectPath(ctx, b.r.x, b.r.y, b.r.w, b.r.h, 7);
    ctx.fillStyle = "#3b1e54";
    ctx.fill();
    ctx.strokeStyle = "#fcbf49";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    celText(ctx, b.lbl, b.r.x + b.r.w * 0.5, b.r.y + 13, "900 11px sans-serif", "#fff", 0);
  }
  g.uiButtons.mute = { ...muteBtn, onClick: () => sound.toggleMute() };
  g.uiButtons.pause = {
    ...pauseBtn,
    onClick: () => { g.state = g.state === "PAUSED" ? "PLAYING" : "PAUSED"; },
  };

  // Bottom pills: dash (left) and parry (right), lit when ready
  const dashReady = p.dashCooldown <= 0;
  const dashPill = { x: pad, y: g.height - 44, w: 238, h: 28 };
  roundRectPath(ctx, dashPill.x, dashPill.y, dashPill.w, dashPill.h, 10);
  ctx.fillStyle = dashReady ? "rgba(27, 67, 50, 0.88)" : "rgba(24, 14, 28, 0.85)";
  ctx.fill();
  ctx.strokeStyle = dashReady ? "#80ed99" : "#6c757d";
  ctx.lineWidth = 2;
  ctx.stroke();
  celText(
    ctx,
    dashReady ? "[LMB / SHIFT] FEATHER DASH" : `DASH: ${p.dashCooldown.toFixed(1)}s`,
    dashPill.x + dashPill.w * 0.5, dashPill.y + 15, "900 11px sans-serif",
    dashReady ? "#80ed99" : "#ced4da", 2
  );
  g.uiButtons.dash = { ...dashPill, onClick: () => g.triggerFeatherDash(false) };

  const parryReady = p.parryCooldown <= 0;
  const parryPill = { x: g.width - pad - 246, y: g.height - 44, w: 246, h: 28 };
  roundRectPath(ctx, parryPill.x, parryPill.y, parryPill.w, parryPill.h, 10);
  ctx.fillStyle = parryReady ? "rgba(127, 79, 36, 0.88)" : "rgba(24, 14, 28, 0.85)";
  ctx.fill();
  ctx.strokeStyle = parryReady ? "#00f5d4" : "#6c757d";
  ctx.lineWidth = 2;
  ctx.stroke();
  celText(
    ctx,
    parryReady ? "[RMB / E] GOBBLE PARRY" : `PARRY: ${p.parryCooldown.toFixed(1)}s`,
    parryPill.x + parryPill.w * 0.5, parryPill.y + 15, "900 11px sans-serif",
    parryReady ? "#00f5d4" : "#ced4da", 2
  );
  g.uiButtons.parry = { ...parryPill, onClick: () => g.triggerGobbleParry() };
}

export function drawPauseOverlay(g, ctx) {
  ctx.fillStyle = "rgba(16, 10, 24, 0.72)";
  ctx.fillRect(0, 0, g.width, g.height);
  celText(ctx, "FLIGHT PAUSED", g.width * 0.5, g.height * 0.42, "900 46px sans-serif", "#fcbf49", 6);
  const btn = { x: g.width * 0.5 - 130, y: g.height * 0.52, w: 260, h: 56 };
  drawActionButton(ctx, "RESUME FLIGHT", btn.x, btn.y, btn.w, btn.h, "#2d6a4f", "#80ed99");
  g.uiButtons.resume = { ...btn, onClick: () => { g.state = "PLAYING"; } };
}

export function drawActionButton(ctx, label, x, y, w, h, fill, borderCol) {
  roundRectPath(ctx, x, y + 4, w, h, 14);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 3;
  ctx.stroke();
  celText(ctx, label, x + w * 0.5, y + h * 0.5 + 1, "900 19px sans-serif", "#ffffff", 3.5);
}

// Red edge glow that closes in as the roaster cart gains on Barnaby.
export function drawDangerVignette(g, ctx) {
  const danger = clamp((g.pursuit.ratio - 0.45) / 0.55, 0, 1);
  if (danger <= 0) return;
  const grad = ctx.createRadialGradient(
    g.width * 0.5, g.height * 0.5, Math.min(g.width, g.height) * 0.32,
    g.width * 0.5, g.height * 0.5, Math.max(g.width, g.height) * 0.72
  );
  grad.addColorStop(0, "rgba(230, 57, 70, 0)");
  grad.addColorStop(1, `rgba(230, 57, 70, ${0.38 * danger * (0.8 + 0.2 * Math.sin(g.time * 9))})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, g.width, g.height);
}

// A warning chevron at the screen edge for each knife still off-screen
// and flying at the player.
export function drawKnifeWarnings(g, ctx, camX, camY, scale) {
  for (const k of g.thrownKnives) {
    if (k.parried) continue;
    const sx = (k.x - camX) * scale;
    const sy = (k.y - camY) * scale;
    if (sx > -20 && sx < g.width + 20 && sy > -20 && sy < g.height + 20) continue;
    const cx = clamp(sx, 26, g.width - 26);
    const cy = clamp(sy, 90, g.height - 70);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "rgba(230, 57, 70, 0.9)";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -9);
    ctx.lineTo(-7, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawReticle(g, ctx) {
  const { x, y } = g.mouseScreen;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 243, 176, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 17, y);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 17, y);
  ctx.moveTo(x, y - 17);
  ctx.lineTo(x, y - 6);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y + 17);
  ctx.stroke();
  ctx.restore();
}
