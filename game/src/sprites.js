// All canvas drawing for the world of Barnstorm Escape: the twilight
// sky, three parallax layers, the rolling terrain with its sanctuary
// finish, hazards, pickups, projectiles, Barnaby himself and Farmer
// Jeb's roaster cart. Cel-shaded shapes with ink outlines throughout.
// Every function receives the game (g) for time and state, and draws
// in world coordinates unless its name says it is screen-space.

import { INK, clamp, celText, roundRectPath } from "./utils.js";
import { GOAL_METERS, GOAL_WORLD_X, PIXELS_PER_METER, terrainY } from "./terrain.js";

export function drawSky(g, ctx) {
  const progress = clamp(g.player.x / GOAL_WORLD_X, 0, 1);
  const sky = ctx.createLinearGradient(0, 0, 0, g.height * 0.85);
  sky.addColorStop(0, "#141836");
  sky.addColorStop(0.36, progress > 0.65 ? "#231942" : "#3b1e54");
  sky.addColorStop(0.68, progress > 0.65 ? "#6d2e46" : "#b52b3c");
  sky.addColorStop(0.88, "#f77f00");
  sky.addColorStop(1, "#fcbf49");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, g.width, g.height);

  for (const st of g.stars) {
    const alpha = 0.35 + 0.55 * Math.sin(g.time * 2.5 + st.twinkle);
    ctx.fillStyle = `rgba(255, 248, 220, ${alpha})`;
    ctx.beginPath();
    ctx.arc(st.x * g.width, st.y * g.height, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const moonX = g.width * 0.78;
  const moonY = g.height * 0.22;
  const moonR = Math.min(g.width, g.height) * 0.068;
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.4);
  halo.addColorStop(0, "rgba(255, 243, 176, 0.85)");
  halo.addColorStop(0.4, "rgba(252, 191, 73, 0.25)");
  halo.addColorStop(1, "rgba(252, 191, 73, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackdrop(g, ctx, camX) {
  // Far mountain silhouettes (0.12x)
  ctx.fillStyle = "#241738";
  ctx.beginPath();
  ctx.moveTo(0, g.height);
  const mStep = 90;
  const mScroll = camX * 0.12;
  for (let sx = -mStep; sx <= g.width + mStep; sx += mStep) {
    const wx = sx + mScroll;
    const h = Math.sin(wx * 0.0022) * 55 + Math.cos(wx * 0.0047) * 32 + 250;
    ctx.lineTo(sx, g.height - h);
  }
  ctx.lineTo(g.width, g.height);
  ctx.closePath();
  ctx.fill();

  // Rolling harvest hills (0.28x)
  const hStep = 60;
  const hScroll = camX * 0.28;
  ctx.fillStyle = "#3a1c38";
  ctx.beginPath();
  ctx.moveTo(0, g.height);
  for (let sx = -hStep; sx <= g.width + hStep; sx += hStep) {
    const wx = sx + hScroll;
    ctx.lineTo(sx, g.height - (Math.sin(wx * 0.0031 + 0.8) * 42 + 185));
  }
  ctx.lineTo(g.width, g.height);
  ctx.closePath();
  ctx.fill();

  // Landmarks every 640 px of layer scroll: barns and windmills
  const spacing = 640;
  const firstIdx = Math.floor(hScroll / spacing) - 1;
  const lastIdx = Math.ceil((hScroll + g.width) / spacing) + 1;
  for (let idx = firstIdx; idx <= lastIdx; idx++) {
    const wx = idx * spacing + 220;
    const sx = wx - hScroll;
    const baseY = g.height - (Math.sin(wx * 0.0031 + 0.8) * 42 + 182);
    if (Math.abs(idx) % 2 === 0) {
      ctx.save();
      ctx.translate(sx, baseY);
      ctx.fillStyle = "#5c1a28";
      ctx.fillRect(-34, -44, 68, 44);
      ctx.beginPath();
      ctx.moveTo(-40, -44);
      ctx.lineTo(0, -72);
      ctx.lineTo(40, -44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#451524";
      roundRectPath(ctx, 36, -68, 22, 68, 10);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-9, -32, 18, 14);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(sx, baseY);
      ctx.strokeStyle = "#4a1c35";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(-4, -76);
      ctx.lineTo(4, -76);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.translate(0, -74);
      ctx.rotate(g.time * 0.85 + idx);
      ctx.strokeStyle = "#d4a373";
      ctx.lineWidth = 2.5;
      for (let b = 0; b < 4; b++) {
        ctx.rotate(Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -34);
        ctx.stroke();
        ctx.fillStyle = "rgba(252, 191, 73, 0.35)";
        ctx.fillRect(0, -32, 9, 22);
      }
      ctx.restore();
    }
  }

  // Midground pine silhouettes (0.55x)
  const pScroll = camX * 0.55;
  const treeSpacing = 145;
  const tFirst = Math.floor(pScroll / treeSpacing) - 1;
  const tLast = Math.ceil((pScroll + g.width) / treeSpacing) + 1;
  ctx.fillStyle = "#261429";
  for (let idx = tFirst; idx <= tLast; idx++) {
    const wx = idx * treeSpacing;
    const sx = wx - pScroll;
    const by = g.height - (Math.sin(wx * 0.004) * 32 + 128);
    const th = 54 + (Math.abs(idx * 29) % 34);
    ctx.beginPath();
    ctx.moveTo(sx, by - th);
    ctx.lineTo(sx - th * 0.34, by + 18);
    ctx.lineTo(sx + th * 0.34, by + 18);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawEmbers(g, ctx) {
  for (const em of g.embers) {
    ctx.fillStyle = em.color;
    ctx.beginPath();
    ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawThermals(g, ctx, camX, viewRight) {
  for (const th of g.thermals) {
    if (th.x + 80 < camX || th.x - 80 > viewRight) continue;
    ctx.save();
    const grad = ctx.createLinearGradient(th.x, th.baseY, th.x, th.baseY - th.height);
    grad.addColorStop(0, "rgba(255, 230, 128, 0.32)");
    grad.addColorStop(1, "rgba(255, 230, 128, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(th.x - th.width * 0.5, th.baseY - th.height, th.width, th.height);
    ctx.strokeStyle = "rgba(255, 248, 200, 0.55)";
    ctx.lineWidth = 2.5;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      for (let dy = 0; dy <= th.height; dy += 24) {
        const waveX = th.x + s * 16 + Math.sin(dy * 0.035 - th.phase) * 14;
        const wy = th.baseY - dy;
        if (dy === 0) ctx.moveTo(waveX, wy);
        else ctx.lineTo(waveX, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawTerrain(g, ctx, camX, viewRight) {
  const leftX = Math.floor(camX - 80);
  const rightX = Math.ceil(viewRight + 40);
  const step = 16;

  const earth = ctx.createLinearGradient(0, 440, 0, 860);
  earth.addColorStop(0, "#5c2c16");
  earth.addColorStop(0.45, "#3b1b12");
  earth.addColorStop(1, "#1c0d0e");
  ctx.fillStyle = earth;
  ctx.beginPath();
  ctx.moveTo(leftX, 920);
  for (let x = leftX; x <= rightX; x += step) ctx.lineTo(x, terrainY(x));
  ctx.lineTo(rightX, 920);
  ctx.closePath();
  ctx.fill();

  const crust = (style, width, lift) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (let x = leftX; x <= rightX; x += step) {
      const y = terrainY(x) + lift;
      if (x === leftX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  crust("#e07a22", 18, 6);
  crust("#fcbf49", 7, 1);
  crust(INK, 3.5, 0);

  // Wooden mileposts every 250 m
  for (let m = 250; m < GOAL_METERS; m += 250) {
    const mx = m * PIXELS_PER_METER;
    if (mx < leftX - 40 || mx > rightX + 40) continue;
    ctx.save();
    ctx.translate(mx, terrainY(mx));
    ctx.fillStyle = "#6f4518";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-4, -46, 8, 46);
    ctx.strokeRect(-4, -46, 8, 46);
    roundRectPath(ctx, -28, -62, 56, 22, 6);
    ctx.fillStyle = "#fcbf49";
    ctx.fill();
    ctx.stroke();
    celText(ctx, `${m}m`, 0, -51, "900 11px sans-serif", INK, 0);
    ctx.restore();
  }

  // The pine sanctuary finish at 1,500 m
  if (GOAL_WORLD_X >= leftX - 180 && GOAL_WORLD_X <= rightX + 350) {
    const fy = terrainY(GOAL_WORLD_X);
    ctx.save();
    ctx.translate(GOAL_WORLD_X, fy);
    for (let t = 0; t < 5; t++) {
      const tx = 45 + t * 58;
      const ty = terrainY(GOAL_WORLD_X + tx) - fy;
      const th = 190 + (t % 2) * 45;
      ctx.fillStyle = t % 2 === 0 ? "#1b4332" : "#2d6a4f";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx, ty - th);
      ctx.lineTo(tx - 46, ty + 6);
      ctx.lineTo(tx + 46, ty + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#6f4518";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.fillRect(-14, -185, 22, 185);
    ctx.strokeRect(-14, -185, 22, 185);
    roundRectPath(ctx, -68, -210, 136, 36, 10);
    ctx.fillStyle = "#80ed99";
    ctx.fill();
    ctx.stroke();
    celText(ctx, "SANCTUARY!", 0, -192, "900 15px sans-serif", "#1b4332", 0);
    ctx.restore();
  }
}

export function drawOvensAndCleavers(g, ctx, camX, viewRight) {
  for (const oven of g.ovens) {
    if (oven.x + 80 < camX || oven.x - 80 > viewRight) continue;
    ctx.save();
    ctx.translate(oven.x, oven.y);
    if (oven.state === "TELEGRAPH") {
      ctx.fillStyle = `rgba(255, 84, 0, ${0.12 + oven.charge * 0.25})`;
      ctx.fillRect(-20, -oven.flameHeight, 40, oven.flameHeight - 55);
    }
    if (oven.state === "ERUPT") {
      const flicker = Math.sin(g.time * 42) * 6;
      ctx.fillStyle = "#ff5400";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-22, -58);
      ctx.quadraticCurveTo(-26 - flicker, -oven.flameHeight * 0.55, 0, -oven.flameHeight);
      ctx.quadraticCurveTo(26 + flicker, -oven.flameHeight * 0.55, 22, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffbe0b";
      ctx.beginPath();
      ctx.moveTo(-11, -58);
      ctx.lineTo(0, -oven.flameHeight * 0.78);
      ctx.lineTo(11, -58);
      ctx.closePath();
      ctx.fill();
    }
    roundRectPath(ctx, -30, -64, 60, 66, 10);
    ctx.fillStyle = "#2b2d42";
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = "#d95d39";
    ctx.fillRect(-33, -70, 66, 9);
    ctx.strokeRect(-33, -70, 66, 9);
    roundRectPath(ctx, -20, -48, 40, 28, 6);
    ctx.fillStyle = oven.state === "ERUPT" ? "#ffbe0b" : oven.state === "TELEGRAPH" ? "#ff4d6d" : "#d62828";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const cl of g.cleavers) {
    if (cl.pivotX + 180 < camX || cl.pivotX - 180 > viewRight) continue;
    ctx.save();
    ctx.strokeStyle = "rgba(230, 57, 70, 0.25)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cl.pivotX, cl.pivotY, cl.length, Math.PI * 0.5 - cl.arc, Math.PI * 0.5 + cl.arc);
    ctx.stroke();
    ctx.setLineDash([]);
    const groundBelow = terrainY(cl.pivotX);
    ctx.fillStyle = "#582f0e";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(cl.pivotX - 7, cl.pivotY - 12, 14, groundBelow - cl.pivotY + 18);
    ctx.strokeRect(cl.pivotX - 7, cl.pivotY - 12, 14, groundBelow - cl.pivotY + 18);
    ctx.translate(cl.pivotX, cl.pivotY);
    ctx.rotate(cl.currentAngle);
    ctx.fillStyle = "#9c6644";
    roundRectPath(ctx, 0, -6, 52, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#edf2f4";
    roundRectPath(ctx, 48, -18, cl.length - 48, 36, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(52, 11, cl.length - 56, 5);
    ctx.fillStyle = "#ffb703";
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCollectibles(g, ctx, camX, viewRight) {
  for (const col of g.collectibles) {
    if (col.collected || col.x + 40 < camX || col.x - 40 > viewRight) continue;
    const bobY = col.y + Math.sin(col.bob) * 5;
    ctx.save();
    ctx.translate(col.x, bobY);
    if (col.type === "ACORN") {
      // Golden acorn: amber nut under a dark harvest cap
      ctx.fillStyle = "#ffb703";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#7f4f24";
      ctx.beginPath();
      ctx.ellipse(0, -6, 12, 6, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-1.5, -15, 3, 5);
    } else {
      // Spicy chili pepper, glowing faintly with heat
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      glow.addColorStop(0, "rgba(255, 84, 0, 0.5)");
      glow.addColorStop(1, "rgba(255, 84, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e63946";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.quadraticCurveTo(14, -2, 8, 14);
      ctx.quadraticCurveTo(2, 20, -6, 12);
      ctx.quadraticCurveTo(-12, 2, -4, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#2d6a4f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.quadraticCurveTo(-2, -16, 4, -17);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawProjectiles(g, ctx) {
  for (const fb of g.fireballs) {
    ctx.save();
    ctx.translate(fb.x, fb.y);
    const flick = Math.sin(g.time * 30 + fb.x) * 3;
    ctx.fillStyle = "#ff5400";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffbe0b";
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(0, -14 - flick, 6, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const k of g.thrownKnives) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.spin);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = "#edf2f4";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#9c6644";
    roundRectPath(ctx, -22, -3.5, 11, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawShockwaves(g, ctx) {
  for (const sw of g.shockwaves) {
    const alpha = clamp(sw.life / sw.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = "#00f5d4";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawTurkey(g, ctx) {
  const p = g.player;
  const isTurbo = p.turboTimer > 0;

  for (const tr of p.diveTrail) {
    ctx.save();
    ctx.globalAlpha = tr.alpha * 0.55;
    ctx.fillStyle = tr.color;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hurt flicker: skip every other flash frame (never during turbo/dash)
  if (p.invulnTimer > 0 && !isTurbo && p.dashTimer <= 0 && Math.floor(g.time * 18) % 2 === 0) return;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.pitchAngle);
  ctx.scale(p.squashX, p.squashY);

  if (isTurbo) {
    const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, 56);
    aura.addColorStop(0, "rgba(255, 230, 0, 0.9)");
    aura.addColorStop(0.55, "rgba(255, 84, 0, 0.55)");
    aura.addColorStop(1, "rgba(255, 0, 0, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";

  // Fanned tail: spread wide gliding, tucked in a dive
  const tailSpread = g.isDivingHeld ? 0.1 : g.isGlidingHeld ? 0.34 : 0.22;
  const tailColors = ["#d62828", "#f77f00", "#fcbf49", "#e63946", "#fcbf49", "#f77f00", "#d62828"];
  for (let i = -3; i <= 3; i++) {
    ctx.save();
    ctx.translate(-14, -2);
    ctx.rotate(Math.PI + i * tailSpread + Math.sin(p.wingCycle * 0.4 + i) * 0.04);
    ctx.fillStyle = tailColors[i + 3];
    ctx.beginPath();
    ctx.ellipse(18, 0, 18, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Plump chestnut body with a russet breast
  ctx.fillStyle = isTurbo ? "#ff9e00" : "#6f3718";
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isTurbo ? "#ffe169" : "#a45a2a";
  ctx.beginPath();
  ctx.ellipse(5, 4, 13, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Neck and red head, wide eye, golden beak, bobbing wattle
  ctx.fillStyle = "#803e1b";
  roundRectPath(ctx, 11, -18, 12, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c9184a";
  ctx.beginPath();
  ctx.arc(19, -18, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(21, -20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(22.5, -20, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb703";
  ctx.beginPath();
  ctx.moveTo(28, -21);
  ctx.lineTo(38, -17);
  ctx.lineTo(28, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const wattleSway = Math.sin(p.wingCycle * 0.9) * 3;
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.ellipse(27, -10 + wattleSway * 0.4, 3.5, 6, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flapping wing with a motion-blur crescent at full flap
  const wingAngle = p.flapAnim > 0
    ? Math.sin(p.flapAnim * Math.PI) * 1.15 - 0.45
    : g.isGlidingHeld ? -0.35 : Math.sin(p.wingCycle) * 0.32;
  ctx.save();
  ctx.translate(2, 0);
  ctx.rotate(wingAngle);
  ctx.fillStyle = "#4f230d";
  ctx.beginPath();
  ctx.ellipse(-4, 4, 15, 8.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (p.flapAnim > 0.25) {
    ctx.strokeStyle = "rgba(255, 243, 176, 0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-4, 4, 21, 0.3, 2.2);
    ctx.stroke();
  }
  ctx.restore();

  // Air-flap charge pips orbiting underneath while airborne
  if (!p.onGround) {
    for (let f = 0; f < p.maxFlaps; f++) {
      ctx.fillStyle = f < p.flapsLeft ? "#80ed99" : "rgba(255,255,255,0.2)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-10 + f * 12, 28, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawFarmerCart(g, ctx, cartWorldX) {
  const groundY = terrainY(cartWorldX);
  const slope = (terrainY(cartWorldX + 4) - terrainY(cartWorldX - 4)) / 8;
  ctx.save();
  ctx.translate(cartWorldX, groundY);
  ctx.rotate(Math.atan(slope) * 0.75);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;

  roundRectPath(ctx, -64, -46, 128, 28, 8);
  ctx.fillStyle = "#6f4518";
  ctx.fill();
  ctx.stroke();

  roundRectPath(ctx, 4, -84, 52, 42, 8);
  ctx.fillStyle = "#2b2d42";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1d1e2c";
  ctx.fillRect(36, -112, 14, 28);
  ctx.strokeRect(36, -112, 14, 28);
  const pulse = 0.85 + Math.sin(g.time * 16) * 0.15;
  roundRectPath(ctx, 14, -74, 32, 22, 5);
  ctx.fillStyle = `rgba(255, ${Math.floor(125 * pulse)}, 0, 1)`;
  ctx.fill();
  ctx.stroke();

  // Farmer Jeb on the rear deck
  ctx.save();
  ctx.translate(-28, -46);
  ctx.fillStyle = "#d62828";
  roundRectPath(ctx, -15, -42, 30, 42, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#274c77";
  roundRectPath(ctx, -12, -26, 24, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f4a261";
  ctx.beginPath();
  ctx.arc(0, -52, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fcbf49";
  ctx.beginPath();
  ctx.ellipse(0, -61, 24, 6, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -11, -72, 22, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Pitchfork arm; the windup pulls it back before a knife throw
  const wave = Math.sin(g.pursuit.pitchforkWave) * 0.25 - g.pursuit.throwWindup * 0.65;
  ctx.save();
  ctx.translate(10, -32);
  ctx.rotate(wave);
  ctx.strokeStyle = "#7f4f24";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-12, 16);
  ctx.lineTo(34, -28);
  ctx.stroke();
  ctx.strokeStyle = "#edf2f4";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -34);
  ctx.lineTo(40, -22);
  ctx.moveTo(28, -34);
  ctx.lineTo(42, -48);
  ctx.moveTo(34, -28);
  ctx.lineTo(48, -42);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Spoked wagon wheels
  for (const wx of [-38, 34]) {
    ctx.save();
    ctx.translate(wx, -16);
    ctx.rotate(g.pursuit.wheelRot);
    ctx.fillStyle = "#9c6644";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let s = 0; s < 4; s++) {
      ctx.rotate(Math.PI * 0.25);
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawParticles(g, ctx) {
  for (const pt of g.particles) {
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.fillStyle = pt.color;
    if (pt.isFeather) {
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawFloatingTexts(g, ctx) {
  for (const ft of g.floatingTexts) {
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    celText(ctx, ft.text, ft.x, ft.y, `900 ${ft.size}px sans-serif`, ft.color, 4);
    ctx.restore();
  }
}
