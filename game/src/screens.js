// Full-screen states for Barnstorm Escape: the title crest with its
// control legend and pulsing Play button, the CAUGHT panel (Barnaby
// in the roasting kettle), the ESCAPED panel (freedom in the pines),
// and the shared end-of-run stats grid with the flight rank.

import { INK, clamp, celText, roundRectPath } from "./utils.js";
import { GOAL_METERS, PIXELS_PER_METER } from "./terrain.js";
import { drawActionButton } from "./hud.js";

export function drawTitleScreen(g, ctx, sound) {
  const cx = g.width * 0.5;
  const titleY = Math.max(96, g.height * 0.17);
  const bannerW = Math.max(280, Math.min(520, g.width - 32));

  roundRectPath(ctx, cx - bannerW * 0.5, titleY - 58, bannerW, 122, 26);
  ctx.fillStyle = "rgba(24, 14, 28, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "#fcbf49";
  ctx.lineWidth = 4;
  ctx.stroke();
  celText(ctx, "BARNSTORM ESCAPE", cx, titleY - 12,
    `900 ${Math.max(22, Math.min(50, Math.floor(g.width * 0.052)))}px sans-serif`, "#ffbe0b", 7);
  celText(ctx, "WINGED FREEDOM", cx, titleY + 34,
    `900 ${Math.max(14, Math.min(24, Math.floor(g.width * 0.025)))}px sans-serif`, "#00f5d4", 5);

  const cardW = Math.max(290, Math.min(760, g.width - 36));
  const cardH = 166;
  const cardX = cx - cardW * 0.5;
  const cardY = g.height - cardH - 22;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = "rgba(24, 14, 28, 0.9)";
  ctx.fill();
  ctx.strokeStyle = "#fcbf49";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  celText(ctx, "DIVE DOWN HILLS FOR SPEED • FLAP OVER OVENS • PARRY CARVING KNIVES 1,500M TO THE PINES!",
    cx, cardY + 24, `900 ${cardW < 520 ? 10 : 12}px sans-serif`, "#fff3b0", 2.5);

  const badges = [
    { k: "SPACE / W / ▲", d: "Flap & Hold Glide" },
    { k: "S / ▼", d: "Dive Down Hills" },
    { k: "LMB / SHIFT", d: "Feather-Dash" },
    { k: "RMB / E", d: "Parry Knives" },
  ];
  const colW = Math.max(60, (cardW - 36) / 4);
  badges.forEach((b, i) => {
    const bx = cardX + 18 + colW * i + colW * 0.5;
    const by = cardY + 60;
    roundRectPath(ctx, bx - colW * 0.45, by - 14, colW * 0.9, 24, 7);
    ctx.fillStyle = "#3b1e54";
    ctx.fill();
    ctx.strokeStyle = "#f4a261";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    celText(ctx, b.k, bx, by - 1, `900 ${cardW < 520 ? 9 : 11}px sans-serif`, "#ffd166", 0);
    celText(ctx, b.d, bx, by + 21, `700 ${cardW < 520 ? 9 : 11}px sans-serif`, "#e9ecef", 0);
  });

  const btnW = Math.min(270, cardW - 40);
  const btnH = 52;
  const btnX = cx - btnW * 0.5;
  const btnY = cardY + 98;
  const pulse = 1 + Math.sin(g.time * 4.8) * 0.025;
  ctx.save();
  ctx.translate(cx, btnY + btnH * 0.5);
  ctx.scale(pulse, pulse);
  drawActionButton(ctx, "PLAY ESCAPE  ▶", -btnW * 0.5, -btnH * 0.5, btnW, btnH, "#2d6a4f", "#80ed99");
  ctx.restore();
  g.uiButtons.start = { x: btnX, y: btnY, w: btnW, h: btnH, onClick: () => g.startGame() };

  const muteBtn = { x: g.width - 66, y: 20, w: 46, h: 42 };
  roundRectPath(ctx, muteBtn.x, muteBtn.y, muteBtn.w, muteBtn.h, 12);
  ctx.fillStyle = "rgba(24, 14, 28, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "#fcbf49";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  celText(ctx, sound.muted ? "🔇" : "🔊", muteBtn.x + 23, muteBtn.y + 22, "900 18px sans-serif", "#fff", 0);
  g.uiButtons.mute = { ...muteBtn, onClick: () => sound.toggleMute() };
}

function endStatsGrid(g, ctx, cx, centerY, accentColor) {
  const meters = Math.floor(clamp(g.player.x / PIXELS_PER_METER, 0, GOAL_METERS));
  let rank = "C";
  if (g.state === "ESCAPED" && g.lives === 3 && g.score >= 22000) rank = "S+";
  else if (g.state === "ESCAPED") rank = "S";
  else if (meters >= 1000) rank = "A";
  else if (meters >= 500) rank = "B";

  const stats = [
    { label: "DISTANCE", val: `${meters}m / ${GOAL_METERS}m` },
    { label: "FINAL SCORE", val: Math.floor(g.score).toLocaleString() },
    { label: "KNIVES PARRIED", val: `${g.knivesParried}  •  Best x${g.bestCombo}` },
    { label: "FLIGHT RANK", val: `RANK ${rank}` },
  ];
  const boxW = Math.min(245, (g.width - 72) * 0.5);
  const boxH = 50;
  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = cx + (col === 0 ? -boxW - 8 : 8);
    const by = centerY - 38 + row * (boxH + 10);
    roundRectPath(ctx, bx, by, boxW, boxH, 10);
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    celText(ctx, st.label, bx + boxW * 0.5, by + 16, "800 10px sans-serif", "#adb5bd", 0);
    celText(ctx, st.val, bx + boxW * 0.5, by + 35, "900 16px sans-serif", "#ffffff", 2.5);
  });
}

export function drawCaughtScreen(g, ctx) {
  ctx.fillStyle = "rgba(26, 10, 18, 0.82)";
  ctx.fillRect(0, 0, g.width, g.height);
  const cx = g.width * 0.5;
  const cy = g.height * 0.5;
  const panelW = Math.min(600, g.width - 36);
  const panelH = 470;
  roundRectPath(ctx, cx - panelW * 0.5, cy - panelH * 0.5, panelW, panelH, 28);
  ctx.fillStyle = "#231124";
  ctx.fill();
  ctx.strokeStyle = "#ff4d6d";
  ctx.lineWidth = 5;
  ctx.stroke();

  celText(ctx, "CAUGHT!", cx, cy - 194, "900 44px sans-serif", "#ff4d6d", 6);
  celText(ctx, "ALMOST THANKSGIVING DINNER", cx, cy - 156, "900 18px sans-serif", "#ffd166", 3.5);
  celText(ctx, g.caughtReason.toUpperCase(), cx, cy - 130, "800 12px sans-serif", "#ffccd5", 2);

  // Barnaby peeking, dizzy-eyed, out of the brass roasting kettle
  ctx.save();
  ctx.translate(cx, cy - 42);
  ctx.fillStyle = "#c9184a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -18, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(-6, -20, 4.5, 0, Math.PI * 2);
  ctx.arc(6, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-6, -20, 2, 0, Math.PI * 2);
  ctx.arc(6, -20, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  ctx.arc(0, -4, 52, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -58, -10, 116, 12, 6);
  ctx.fillStyle = "#fbbf24";
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  endStatsGrid(g, ctx, cx, cy + 68, "#ff4d6d");
  const btnW = 260;
  const btnH = 54;
  const btnX = cx - btnW * 0.5;
  const btnY = cy + 162;
  drawActionButton(ctx, "TRY AGAIN  ↻", btnX, btnY, btnW, btnH, "#e63946", "#ffccd5");
  g.uiButtons.retry = { x: btnX, y: btnY, w: btnW, h: btnH, onClick: () => g.startGame() };
}

export function drawEscapedScreen(g, ctx) {
  ctx.fillStyle = "rgba(10, 24, 22, 0.82)";
  ctx.fillRect(0, 0, g.width, g.height);
  const cx = g.width * 0.5;
  const cy = g.height * 0.5;
  const panelW = Math.min(620, g.width - 36);
  const panelH = 480;
  roundRectPath(ctx, cx - panelW * 0.5, cy - panelH * 0.5, panelW, panelH, 28);
  ctx.fillStyle = "#132a24";
  ctx.fill();
  ctx.strokeStyle = "#80ed99";
  ctx.lineWidth = 5;
  ctx.stroke();

  celText(ctx, "ESCAPED!", cx, cy - 198, "900 44px sans-serif", "#80ed99", 6);
  celText(ctx, "FREEDOM IN THE PINES", cx, cy - 158, "900 20px sans-serif", "#ffd166", 4);

  // Vignette: Barnaby soaring over the pines, Jeb's cart in the hay
  ctx.save();
  ctx.translate(cx, cy - 58);
  roundRectPath(ctx, -230, -68, 460, 126, 18);
  ctx.fillStyle = "#141836";
  ctx.fill();
  ctx.strokeStyle = "#52b788";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(155, -28, 22, 0, Math.PI * 2);
  ctx.fill();
  [110, 155, 195].forEach((tx, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? "#1b4332" : "#2d6a4f";
    ctx.beginPath();
    ctx.moveTo(tx, -42);
    ctx.lineTo(tx - 24, 56);
    ctx.lineTo(tx + 24, 56);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = "#f4a261";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, -185, 22, 54, 34, 8);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -155, 10, 50, 32, 8);
  ctx.fill();
  ctx.stroke();
  const bob = Math.sin(g.time * 5) * 6;
  ctx.translate(75, -4 + bob);
  ctx.fillStyle = "#f77f00";
  ctx.beginPath();
  ctx.arc(-12, 0, 22, Math.PI * 0.5, Math.PI * 1.5);
  ctx.fill();
  ctx.fillStyle = "#6f3718";
  ctx.beginPath();
  ctx.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c9184a";
  ctx.beginPath();
  ctx.arc(14, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  endStatsGrid(g, ctx, cx, cy + 68, "#52b788");

  // The presidential pardon, stamped over the panel corner: gold for
  // a flawless run, silver for one feather lost, bronze for a limp-in.
  const medal = g.lives >= 3 ? "GOLD" : g.lives === 2 ? "SILVER" : "BRONZE";
  const medalColor = medal === "GOLD" ? "#ffd166" : medal === "SILVER" ? "#e9ecef" : "#f4a261";
  const mins = Math.floor(g.runTime / 60);
  const secs = Math.floor(g.runTime % 60).toString().padStart(2, "0");
  celText(ctx, `ACORNS ${g.acornsCollected}  •  TIME ${mins}:${secs}`, cx, cy + 152, "800 13px sans-serif", "#adb5bd", 0);
  ctx.save();
  ctx.translate(cx + panelW * 0.5 - 58, cy - panelH * 0.5 + 52);
  ctx.rotate(-0.22);
  roundRectPath(ctx, -86, -26, 172, 52, 10);
  ctx.strokeStyle = medalColor;
  ctx.lineWidth = 4;
  ctx.stroke();
  roundRectPath(ctx, -79, -19, 158, 38, 7);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  celText(ctx, `★ ${medal} PARDON ★`, 0, 6, "900 17px sans-serif", medalColor, 0);
  ctx.restore();

  const btnW = 260;
  const btnH = 54;
  const btnX = cx - btnW * 0.5;
  const btnY = cy + 166;
  drawActionButton(ctx, "PLAY AGAIN  ▶", btnX, btnY, btnW, btnH, "#2d6a4f", "#80ed99");
  g.uiButtons.playAgain = { x: btnX, y: btnY, w: btnW, h: btnH, onClick: () => g.startGame() };
}
