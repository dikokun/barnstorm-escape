// Barnstorm Escape engine: Barnaby the turkey flees Farmer Jeb's
// coal-fired roaster cart across 1,500 m of rolling harvest hills.
// Momentum flight — dive the downhills for speed, flap and glide over
// ovens and swinging cleavers, parry the carving knives Jeb throws,
// ride the golden thermals, and reach the pine sanctuary.
// States: TITLE (a live diorama) -> PLAYING -> PAUSED / CAUGHT /
// ESCAPED, with restart from either end screen.

import { clamp, lerp, distToSegment } from "./utils.js";
import {
  GOAL_METERS, GOAL_WORLD_X, PIXELS_PER_METER,
  ZONE_CALLOUTS, terrainY, terrainSlope, zoneIndexAt,
} from "./terrain.js";
import {
  drawSky, drawBackdrop, drawEmbers, drawThermals, drawTerrain,
  drawZoneGates, drawSteamVents,
  drawOvensAndCleavers, drawCollectibles, drawProjectiles,
  drawShockwaves, drawTurkey, drawFarmerCart, drawParticles,
  drawFloatingTexts,
} from "./sprites.js";
import { CampaignDirector } from "./campaign.js";
import { drawHUD, drawPauseOverlay, drawDangerVignette, drawKnifeWarnings, drawReticle } from "./hud.js";
import { drawTitleScreen, drawCaughtScreen, drawEscapedScreen } from "./screens.js";

export const STATE = { TITLE: "TITLE", PLAYING: "PLAYING", PAUSED: "PAUSED", CAUGHT: "CAUGHT", ESCAPED: "ESCAPED" };

export class BarnstormGame {
  constructor(canvas, ctx, sound) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.sound = sound;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.state = STATE.TITLE;
    this.campaign = new CampaignDirector();
    this.palette = this.campaign.paletteAt(0);
    this.zoneIndex = 0;
    this.time = 0;
    this.hitstop = 0;
    this.shakeTime = 0;
    this.shakeMag = 0;

    this.keys = {};
    this.isGlidingHeld = false;
    this.isDivingHeld = false;
    this.mouseScreen = { x: this.width * 0.65, y: this.height * 0.45 };
    this.uiButtons = {};

    this.stars = [];
    for (let i = 0; i < 55; i++) {
      this.stars.push({ x: Math.random(), y: Math.random() * 0.42, r: 1 + Math.random() * 1.8, twinkle: Math.random() * Math.PI * 2 });
    }
    this.embers = [];
    for (let i = 0; i < 30; i++) this.embers.push(this.makeEmber(true));

    this.resetRun();
    this.bindEvents();
    this.handleResize();
  }

  makeEmber(randomX = false) {
    return {
      x: randomX ? Math.random() * this.width : this.width + 20,
      y: this.height * (0.25 + Math.random() * 0.65),
      vx: -28 - Math.random() * 45,
      vy: -12 - Math.random() * 24,
      size: 2.2 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.6 ? "#ffd166" : "#ff7b00",
    };
  }

  get meters() {
    return clamp(this.player.x / PIXELS_PER_METER, 0, GOAL_METERS);
  }

  camera() {
    // 760 logical vertical units framed on any desktop screen
    const scale = Math.max(0.65, this.height / 760);
    const playerScreenX = Math.min(this.width * 0.34, 430);
    const camX = this.player.x - playerScreenX / scale;
    const camY = clamp((this.player.y - 360) * 0.38, -140, 110);
    return { scale, camX, camY, playerScreenX };
  }

  screenToWorld(sx, sy) {
    const { scale, camX, camY } = this.camera();
    return { x: sx / scale + camX, y: sy / scale + camY };
  }

  cartWorldX() {
    const { scale, camX, playerScreenX } = this.camera();
    const cartScreenX = lerp(-48, playerScreenX - 42, this.pursuit.ratio);
    return camX + cartScreenX / scale;
  }

  resetRun() {
    this.score = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.comboTimer = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.knivesParried = 0;
    this.smoothDives = 0;
    this.caughtReason = "Farmer Jeb's Coal-Fired Roaster Cart";
    this.lastZoneIndex = 0;

    const startX = 180;
    this.player = {
      x: startX,
      y: terrainY(startX) - 24,
      vx: 360,
      vy: 0,
      radius: 22,
      onGround: true,
      flapsLeft: 3,
      maxFlaps: 3,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 1.5,
      parryTimer: 0,
      parryCooldown: 0,
      parryMaxCooldown: 1.35,
      invulnTimer: 0,
      turboTimer: 0,
      wasDivingInAir: false,
      diveTrail: [],
      pitchAngle: 0,
      wingCycle: 0,
      flapAnim: 0,
      squashX: 1,
      squashY: 1,
    };

    this.pursuit = {
      ratio: 0.28,
      targetRatio: 0.26,
      wheelRot: 0,
      pitchforkWave: 0,
      throwCooldown: 2.6,
      throwWindup: 0,
      smokeTimer: 0,
    };

    this.nextGenX = 680;
    this.ovens = [];
    this.steamVents = [];
    this.acornsCollected = 0;
    this.runTime = 0;
    this.cleavers = [];
    this.thermals = [];
    this.collectibles = [];
    this.thrownKnives = [];
    this.fireballs = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];

    this.generateUpTo(3400);
  }

  startGame() {
    this.sound.unlock();
    this.resetRun();
    this.state = STATE.PLAYING;
    this.sound.playGobble(1.06, 0.15);
    this.addFloatingText("DIVE HILLS & FLY TO THE PINES!", this.player.x + 180, this.player.y - 95, "#ffd166", 26);
  }

  handleResize() {
    this.width = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 800);
    this.height = Math.max(240, window.innerHeight || document.documentElement.clientHeight || 600);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindEvents() {
    window.addEventListener("resize", () => this.handleResize());

    window.addEventListener("keydown", (e) => {
      this.sound.unlock();
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      const alreadyHeld = !!this.keys[k];
      this.keys[k] = true;

      if (k === "m") { this.sound.toggleMute(); return; }
      if (this.state === STATE.TITLE) {
        if (k === " " || k === "enter") this.startGame();
        return;
      }
      if (this.state === STATE.CAUGHT || this.state === STATE.ESCAPED) {
        if (k === " " || k === "enter" || k === "r") this.startGame();
        return;
      }
      if (k === "p" || k === "escape") {
        if (this.state === STATE.PLAYING) this.state = STATE.PAUSED;
        else if (this.state === STATE.PAUSED) this.state = STATE.PLAYING;
        return;
      }
      if (this.state !== STATE.PLAYING) return;

      if (k === " " || k === "w" || k === "arrowup") {
        this.isGlidingHeld = true;
        if (!alreadyHeld) this.triggerWingFlap();
      } else if (k === "s" || k === "arrowdown") {
        if (!this.isDivingHeld && !this.player.onGround) this.sound.playDiveStart();
        this.isDivingHeld = true;
      } else if (k === "shift") {
        if (!alreadyHeld) this.triggerFeatherDash(false);
      } else if (k === "e") {
        if (!alreadyHeld) this.triggerGobbleParry();
      }
    });

    window.addEventListener("keyup", (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (k === " " || k === "w" || k === "arrowup") this.isGlidingHeld = false;
      if (k === "s" || k === "arrowdown") this.isDivingHeld = false;
    });

    this.canvas.addEventListener("pointermove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreen.x = e.clientX - rect.left;
      this.mouseScreen.y = e.clientY - rect.top;
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      this.sound.unlock();
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this.mouseScreen.x = sx;
      this.mouseScreen.y = sy;
      for (const key of Object.keys(this.uiButtons)) {
        const b = this.uiButtons[key];
        if (b && sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
          b.onClick();
          return;
        }
      }
      if (this.state !== STATE.PLAYING) return;
      if (e.button === 2) this.triggerGobbleParry();
      else if (e.button === 0) this.triggerFeatherDash(true);
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // --- Abilities -----------------------------------------------------

  triggerWingFlap() {
    const p = this.player;
    if (p.onGround) {
      p.onGround = false;
      p.vy = -450;
      p.vx = Math.max(p.vx, 370);
      p.flapAnim = 1.0;
      p.squashX = 0.78;
      p.squashY = 1.3;
      this.sound.playFlap(1);
      this.spawnFeatherBurst(p.x, p.y, 6, false);
    } else if (p.flapsLeft > 0) {
      const flapNum = p.maxFlaps - p.flapsLeft + 1;
      p.flapsLeft--;
      p.vy = Math.min(p.vy * 0.25, 0) - 415;
      p.vx = Math.max(p.vx, 360);
      p.flapAnim = 1.0;
      p.squashX = 0.8;
      p.squashY = 1.28;
      this.isDivingHeld = false;
      this.sound.playFlap(flapNum);
      this.spawnFeatherBurst(p.x, p.y + 8, 7, false);
    }
  }

  triggerFeatherDash(aimAtMouse) {
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    let dx = 1;
    let dy = -0.32;
    if (aimAtMouse) {
      const target = this.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);
      dx = target.x - p.x;
      dy = target.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      if (dx < 0.25) {
        dx = 0.25;
        const reLen = Math.hypot(dx, dy);
        dx /= reLen;
        dy /= reLen;
      }
    }
    p.onGround = false;
    p.dashTimer = 0.24;
    p.dashCooldown = p.dashMaxCooldown;
    p.invulnTimer = Math.max(p.invulnTimer, 0.34);
    p.flapsLeft = Math.min(p.maxFlaps, p.flapsLeft + 1);
    p.vx = Math.max(p.vx, 420) * 0.55 + dx * 480;
    p.vy = dy * 540;
    p.flapAnim = 1.0;
    p.squashX = 1.36;
    p.squashY = 0.72;
    this.isDivingHeld = false;
    this.sound.playDash();
    this.spawnFeatherBurst(p.x, p.y, 12, true);
  }

  triggerGobbleParry() {
    const p = this.player;
    if (p.parryCooldown > 0) return;
    p.parryTimer = 0.32;
    p.parryCooldown = p.parryMaxCooldown;
    p.squashX = 1.25;
    p.squashY = 1.25;
    this.sound.playGobble(1.18, 0.16);
    this.shockwaves.push({ x: p.x, y: p.y, radius: 24, maxRadius: 145, life: 0.32, maxLife: 0.32 });

    let parriedSomething = false;
    const parryRange = 148;
    for (const knife of this.thrownKnives) {
      if (!knife.parried && Math.hypot(knife.x - p.x, knife.y - p.y) <= parryRange) {
        knife.parried = true;
        knife.vx = -420;
        knife.vy = -520;
        parriedSomething = true;
        this.knivesParried++;
        this.combo = Math.min(8, this.combo + 1);
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        this.comboTimer = 4.0;
        const pts = 250 * this.combo;
        this.score += pts;
        this.pursuit.targetRatio = Math.max(0.08, this.pursuit.targetRatio - 0.14);
        this.addFloatingText(`KNIFE PARRIED! +${pts}`, knife.x, knife.y - 26, "#00f5d4", 24);
        this.spawnFeatherBurst(knife.x, knife.y, 14, true);
      }
    }
    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      if (Math.hypot(fb.x - p.x, fb.y - p.y) <= parryRange) {
        parriedSomething = true;
        this.score += 150 * this.combo;
        this.addFloatingText(`FIRE SNUFFED! +${150 * this.combo}`, fb.x, fb.y - 20, "#ffd166", 20);
        this.spawnDustBurst(fb.x, fb.y, 10, "#adb5bd");
        this.fireballs.splice(i, 1);
      }
    }
    if (parriedSomething) {
      this.hitstop = 0.045;
      this.triggerShake(0.22, 8);
      this.sound.playKnifeParry();
    }
  }

  triggerShake(dur, mag) {
    this.shakeTime = Math.max(this.shakeTime, dur);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  // --- Course generation ----------------------------------------------

  generateUpTo(targetX) {
    while (this.nextGenX < targetX && this.nextGenX < GOAL_WORLD_X - 420) {
      const x = this.nextGenX;
      const progress = clamp(x / GOAL_WORLD_X, 0, 1);
      const groundY = terrainY(x);
      const slope = terrainSlope(x);

      // Arcs of golden acorns along the hills
      const arcCount = 4 + Math.floor(Math.random() * 3);
      const arcHeight = slope > 0.1 ? 34 : 95 + Math.random() * 55;
      for (let i = 0; i < arcCount; i++) {
        const ax = x + i * 52;
        if (ax >= GOAL_WORLD_X - 300) break;
        const t = arcCount > 1 ? i / (arcCount - 1) : 0.5;
        const ay = terrainY(ax) - 34 - Math.sin(t * Math.PI) * arcHeight;
        this.collectibles.push({ type: "ACORN", x: ax, y: ay, bob: i * 0.5, collected: false });
      }

      if (Math.random() < 0.26) {
        const cx = x + 110;
        this.collectibles.push({ type: "CHILI", x: cx, y: terrainY(cx) - 135, bob: 0, collected: false });
      }

      if (groundY > 585 && Math.random() < 0.52) {
        this.thermals.push({ x: x + 140, baseY: terrainY(x + 140), height: 270, width: 72, phase: Math.random() * Math.PI * 2 });
      } else {
        const hazardX = x + 210;
        const hazardGroundY = terrainY(hazardX);
        const hazardSlope = terrainSlope(hazardX);
        const hazardZone = zoneIndexAt(hazardX / PIXELS_PER_METER);
        if (this.campaign.prefersSteamVent(hazardZone) && Math.random() < 0.45) {
          // Zone 2 ground breathes steam: a vent grate on the floor
          this.steamVents.push({
            x: hazardX, y: hazardGroundY,
            cycle: Math.max(2.8, 3.6 - progress * 0.6),
            offset: Math.random() * 3.0,
            columnHeight: 225 + progress * 30,
            state: "IDLE", charge: 0,
          });
        } else if (Math.abs(hazardSlope) < 0.24 && Math.random() < 0.58) {
          this.ovens.push({
            x: hazardX, y: hazardGroundY,
            cycle: Math.max(2.6, 3.4 - progress * 0.7),
            offset: Math.random() * 3.0,
            flameHeight: 155 + progress * 35,
            state: "IDLE", charge: 0, firedBall: false,
          });
        } else {
          this.cleavers.push({
            pivotX: hazardX, pivotY: hazardGroundY - 265,
            length: 148, arc: 0.78,
            speed: 2.1 + progress * 0.65,
            phase: Math.random() * Math.PI * 2,
            currentAngle: Math.PI * 0.5,
          });
        }
      }

      this.nextGenX += clamp(480 - progress * 95 + Math.random() * 140, 360, 620);
    }
  }

  // --- Particles and floating texts ------------------------------------

  spawnFeatherBurst(x, y, count, isGolden) {
    const palette = isGolden
      ? ["#ffd166", "#ffbe0b", "#fff3b0", "#ff7b00"]
      : ["#e63946", "#f77f00", "#fcbf49", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 210;
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 7 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 10,
        life: 0.55 + Math.random() * 0.4,
        maxLife: 0.95,
        color: palette[i % palette.length],
        isFeather: true,
      });
    }
  }

  spawnDustBurst(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 130,
        vy: -30 - Math.random() * 95,
        size: 5 + Math.random() * 7,
        rot: 0, vRot: 0,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        color, isFeather: false,
      });
    }
  }

  addFloatingText(text, x, y, color, size = 20) {
    this.floatingTexts.push({ text, x, y, vy: -54, color, size, life: 1.0, maxLife: 1.0 });
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.isFeather ? 140 : 60) * dt;
      pt.rot += pt.vRot * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  damagePlayer(reason) {
    const p = this.player;
    this.lives--;
    this.combo = 1;
    p.invulnTimer = 1.65;
    p.vx = Math.max(250, p.vx * 0.68);
    p.vy = -310;
    p.onGround = false;
    this.caughtReason = reason;
    this.pursuit.targetRatio = Math.min(0.96, this.pursuit.ratio + 0.28);
    this.hitstop = 0.055;
    this.triggerShake(0.32, 12);
    this.sound.playHit();
    this.spawnFeatherBurst(p.x, p.y, 18, false);
    this.addFloatingText("OUCH! -1 FEATHER!", p.x, p.y - 38, "#ff4d6d", 25);
    if (this.lives <= 0) {
      this.lives = 0;
      this.pursuit.ratio = 0.96;
      this.state = STATE.CAUGHT;
    }
  }

  // --- Simulation -------------------------------------------------------

  update(dt) {
    this.time += dt;

    for (let i = 0; i < this.embers.length; i++) {
      const em = this.embers[i];
      em.x += em.vx * dt;
      em.y += em.vy * dt + Math.sin(this.time * 2.5 + em.phase) * 14 * dt;
      if (em.x < -20 || em.y < -20) this.embers[i] = this.makeEmber(false);
    }

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    if (this.state === STATE.TITLE) {
      // The title is a live diorama: Barnaby glides the hills forever
      this.player.x += 270 * dt;
      if (this.player.x > GOAL_WORLD_X - 2000) this.player.x = 240;
      const gy = terrainY(this.player.x);
      this.player.y = gy - (Math.sin(this.time * 2.1) * 55 + 75);
      this.player.pitchAngle = Math.cos(this.time * 2.1) * 0.24;
      this.player.wingCycle += dt * 11;
      this.pursuit.wheelRot += dt * 8;
      this.pursuit.pitchforkWave += dt * 6;
      this.updateParticles(dt);
      return;
    }

    if (this.state !== STATE.PLAYING) {
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      return;
    }

    const p = this.player;
    const meters = this.meters;
    const progress = meters / GOAL_METERS;

    const zoneIdx = zoneIndexAt(meters);
    if (zoneIdx > this.lastZoneIndex) {
      this.lastZoneIndex = zoneIdx;
      this.addFloatingText(ZONE_CALLOUTS[zoneIdx], p.x + 160, p.y - 120, "#00f5d4", 26);
      this.sound.playGobble(1.15, 0.14);
    }

    this.generateUpTo(p.x + 2200);
    this.sound.updateMusic(dt, clamp((this.pursuit.ratio - 0.35) / 0.65, 0, 1));

    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.parryCooldown = Math.max(0, p.parryCooldown - dt);
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.parryTimer = Math.max(0, p.parryTimer - dt);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.turboTimer = Math.max(0, p.turboTimer - dt);
    p.flapAnim = Math.max(0, p.flapAnim - dt * 3.8);
    p.squashX = lerp(p.squashX, 1, dt * 11);
    p.squashY = lerp(p.squashY, 1, dt * 11);

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    const isTurbo = p.turboTimer > 0;
    this.updateFlight(dt, progress, isTurbo);
    this.updateThermals(dt);
    this.updatePursuit(dt, progress, meters, isTurbo);
    if (this.state !== STATE.PLAYING) return; // the cart may have caught him
    this.runTime += dt;
    this.updateKnives(dt, isTurbo);
    this.updateOvens(dt, isTurbo);
    this.updateSteamVents(dt, isTurbo);
    this.updateCleavers(isTurbo);
    this.updateCollectibles(dt, isTurbo);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      sw.radius = lerp(24, sw.maxRadius, 1 - sw.life / sw.maxLife);
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (p.x >= GOAL_WORLD_X) {
      p.x = GOAL_WORLD_X;
      this.score += this.lives * 1000 + this.knivesParried * 250;
      this.state = STATE.ESCAPED;
      this.sound.playVictory();
      this.spawnFeatherBurst(p.x, p.y, 32, true);
    }
  }

  updateFlight(dt, progress, isTurbo) {
    const p = this.player;
    const slope = terrainSlope(p.x);
    const targetCruiseVx = (375 + progress * 95) * (isTurbo ? 1.48 : 1.0);

    if (p.dashTimer > 0) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.diveTrail.push({ x: p.x, y: p.y, alpha: 0.7, color: "#ffd166" });
    } else if (p.onGround) {
      p.flapsLeft = p.maxFlaps;
      p.wasDivingInAir = false;
      p.vx += slope * 690 * dt;
      if (p.vx < targetCruiseVx) p.vx = lerp(p.vx, targetCruiseVx, dt * 3.2);
      else p.vx = lerp(p.vx, targetCruiseVx, dt * 0.65);
      p.vx = clamp(p.vx, 270, isTurbo ? 780 : 680);
      p.x += p.vx * dt;
      const newGroundY = terrainY(p.x);
      const newSlope = terrainSlope(p.x);
      // Fast enough over a crest and the hill itself launches him
      if (newSlope - slope > 0.016 && p.vx > 455 && !this.isDivingHeld) {
        p.onGround = false;
        p.vy = newSlope * p.vx * 0.92 - 95;
        p.y = newGroundY - p.radius - 2;
      } else {
        p.y = newGroundY - p.radius;
        p.vy = newSlope * p.vx;
      }
      p.pitchAngle = lerp(p.pitchAngle, Math.atan(newSlope), dt * 14);
      p.wingCycle += dt * (p.vx * 0.045);
      if (p.vx > 480 && Math.random() < 0.5) {
        p.diveTrail.push({ x: p.x, y: p.y + 8, alpha: 0.55, color: "#fcbf49" });
      }
    } else {
      let gravity = 980;
      if (this.isDivingHeld && !isTurbo) {
        gravity = 2350;
        p.wasDivingInAir = true;
        p.squashX = lerp(p.squashX, 1.24, dt * 10);
        p.squashY = lerp(p.squashY, 0.78, dt * 10);
        p.diveTrail.push({ x: p.x, y: p.y, alpha: 0.6, color: "#ff9e00" });
      } else if (this.isGlidingHeld && p.vy > 0) {
        gravity = 310;
        p.wasDivingInAir = false;
        if (Math.random() < 0.35) p.diveTrail.push({ x: p.x, y: p.y, alpha: 0.35, color: "#fff3b0" });
      }
      p.vy += gravity * dt;
      p.vy = clamp(p.vy, -650, 880);
      p.vx = lerp(p.vx, targetCruiseVx, dt * 1.1);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 65) {
        p.y = 65;
        p.vy = Math.max(0, p.vy);
      }
      p.pitchAngle = lerp(p.pitchAngle, clamp(Math.atan2(p.vy, p.vx), -0.65, 0.78), dt * 10);
      p.wingCycle += dt * (this.isGlidingHeld ? 5 : 14);

      const landGroundY = terrainY(p.x);
      if (p.y + p.radius >= landGroundY) {
        const impactVy = p.vy;
        const landSlope = terrainSlope(p.x);
        p.y = landGroundY - p.radius;
        p.onGround = true;
        p.flapsLeft = p.maxFlaps;
        if ((this.isDivingHeld || p.wasDivingInAir) && impactVy > 260 && landSlope > 0.08) {
          // Smooth dive: the slope converts the fall into raw speed
          const boost = clamp(impactVy * 0.44 + landSlope * 320, 140, 290);
          p.vx = Math.min(isTurbo ? 780 : 690, p.vx + boost);
          p.squashX = 1.38;
          p.squashY = 0.66;
          this.smoothDives++;
          this.combo = Math.min(8, this.combo + 1);
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          this.comboTimer = 4.0;
          const pts = 150 * this.combo;
          this.score += pts;
          this.pursuit.targetRatio = Math.max(0.06, this.pursuit.targetRatio - 0.13);
          this.sound.playSmoothDiveBoost();
          this.triggerShake(0.18, 6);
          this.spawnDustBurst(p.x, landGroundY, 14, "#ffd166");
          this.addFloatingText(`SMOOTH DIVE! +${pts}`, p.x, p.y - 45, "#ffd166", 24);
        } else if ((this.isDivingHeld || p.wasDivingInAir) && impactVy > 340 && landSlope < -0.16) {
          p.vx *= 0.84;
          p.squashX = 1.3;
          p.squashY = 0.7;
          this.spawnDustBurst(p.x, landGroundY, 8, "#bc6c25");
          this.addFloatingText("UPHILL BUMP!", p.x, p.y - 35, "#ff7b00", 17);
        } else {
          p.squashX = 1.2;
          p.squashY = 0.82;
          this.spawnDustBurst(p.x, landGroundY, 6, "#e9c46a");
        }
        p.wasDivingInAir = false;
      }
    }

    for (let i = p.diveTrail.length - 1; i >= 0; i--) {
      p.diveTrail[i].alpha -= dt * 2.4;
      if (p.diveTrail[i].alpha <= 0) p.diveTrail.splice(i, 1);
    }

    this.score += p.vx * dt * 0.08 * this.combo;
  }

  updateThermals(dt) {
    const p = this.player;
    for (const th of this.thermals) {
      th.phase += dt * 5;
      if (Math.abs(p.x - th.x) < th.width * 0.65 && p.y <= th.baseY && p.y >= th.baseY - th.height) {
        p.onGround = false;
        p.vy -= 1420 * dt;
        p.vy = Math.max(p.vy, -460);
        if (p.flapsLeft < p.maxFlaps) {
          p.flapsLeft = p.maxFlaps;
          this.addFloatingText("THERMAL LIFT! FLAPS FULL", p.x, p.y - 38, "#fff3b0", 17);
        }
      }
    }
  }

  updatePursuit(dt, progress, meters, isTurbo) {
    const p = this.player;
    const pur = this.pursuit;
    pur.wheelRot += p.vx * dt * 0.035;
    pur.pitchforkWave += dt * 8.5;

    // Outrun him and the gap grows; dawdle and he creeps closer
    const speedAdvantage = (p.vx - (345 + progress * 85)) / 240;
    const naturalCreep = 0.032 + progress * 0.018 - speedAdvantage * 0.075;
    pur.targetRatio = clamp(pur.targetRatio + naturalCreep * dt, 0.06, 1.02);
    pur.ratio = lerp(pur.ratio, pur.targetRatio, dt * 3.5);

    pur.smokeTimer -= dt;
    if (pur.smokeTimer <= 0) {
      pur.smokeTimer = 0.08;
      const cartX = this.cartWorldX();
      this.spawnDustBurst(cartX - 24, terrainY(cartX) - 92, 1, "rgba(40, 32, 48, 0.65)");
    }

    pur.throwCooldown -= dt;
    pur.throwWindup = pur.throwCooldown <= 0.65 && pur.throwCooldown > 0 ? 1 - pur.throwCooldown / 0.65 : 0;

    if (pur.throwCooldown <= 0 && meters < GOAL_METERS - 60) {
      pur.throwCooldown = clamp(3.3 - progress * 0.95, 2.0, 3.4);
      const cartX = this.cartWorldX();
      const startKnifeY = terrainY(cartX) - 74;
      const aimY = clamp(p.y + (Math.random() - 0.5) * 70, 140, terrainY(p.x + 260) - 35);
      const flightTime = 1.05;
      const targetX = p.x + p.vx * flightTime * 0.88;
      this.thrownKnives.push({
        x: cartX + 36,
        y: startKnifeY,
        vx: (targetX - cartX) / flightTime,
        vy: (aimY - startKnifeY - 0.5 * 360 * flightTime * flightTime) / flightTime,
        spin: 0,
        parried: false,
        life: 3.2,
      });
    }

    if (pur.ratio >= 0.98 && !isTurbo) {
      this.caughtReason = "Overtaken by Farmer Jeb's Roaster Cart!";
      this.state = STATE.CAUGHT;
      this.sound.playHit();
    }
  }

  updateKnives(dt, isTurbo) {
    const p = this.player;
    for (let i = this.thrownKnives.length - 1; i >= 0; i--) {
      const k = this.thrownKnives[i];
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      k.vy += (k.parried ? 850 : 360) * dt;
      k.spin += (k.parried ? -24 : 18) * dt;
      k.life -= dt;
      if (!k.parried && Math.hypot(k.x - p.x, k.y - p.y) < p.radius + 18) {
        if (isTurbo || p.dashTimer > 0) {
          k.parried = true;
          k.vx = -380;
          k.vy = -480;
          this.knivesParried++;
          this.score += 200;
          this.sound.playKnifeParry();
          this.addFloatingText("DEFLECTED! +200", k.x, k.y - 20, "#ffd166", 20);
        } else if (p.invulnTimer <= 0) {
          this.damagePlayer("Sliced by Farmer Jeb's Spinning Carving Knife!");
          this.thrownKnives.splice(i, 1);
          continue;
        }
      }
      if (k.life <= 0 || k.y > terrainY(k.x) + 40) this.thrownKnives.splice(i, 1);
    }
  }

  updateOvens(dt, isTurbo) {
    const p = this.player;
    for (const oven of this.ovens) {
      if (Math.abs(oven.x - p.x) > 1600) continue;
      const norm = ((this.time + oven.offset) % oven.cycle) / oven.cycle;
      const prevNorm = ((this.time - dt + oven.offset) % oven.cycle) / oven.cycle;
      oven.state = norm < 0.46 ? "IDLE" : norm < 0.72 ? "TELEGRAPH" : "ERUPT";
      oven.charge = norm < 0.46 ? 0 : norm < 0.72 ? (norm - 0.46) / 0.26 : 1;
      if (oven.state === "ERUPT" && prevNorm < 0.72) {
        this.sound.playOvenRoar();
        this.fireballs.push({ x: oven.x, y: oven.y - 68, vx: -140 - Math.random() * 80, vy: -430 - Math.random() * 90, life: 2.8 });
      }
      const flameTopY = oven.state === "ERUPT" ? oven.y - oven.flameHeight : oven.y - 62;
      const inX = Math.abs(p.x - oven.x) < p.radius + 26;
      const inY = p.y + p.radius > flameTopY && p.y - p.radius < oven.y;
      if (inX && inY) {
        if (isTurbo) {
          oven.offset += 1.5;
          this.score += 200;
          this.addFloatingText("BLAZING SMASH! +200", oven.x, oven.y - 80, "#ffbe0b", 21);
        } else if (p.invulnTimer <= 0 && p.dashTimer <= 0) {
          this.damagePlayer(oven.state === "ERUPT" ? "Roasted by an Erupting Cast-Iron Oven!" : "Crashed into a Cast-Iron Roaster Oven!");
        }
      }
    }

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      fb.vy += 680 * dt;
      fb.life -= dt;
      if (Math.hypot(fb.x - p.x, fb.y - p.y) < p.radius + 14) {
        if (!isTurbo && p.invulnTimer <= 0 && p.dashTimer <= 0) {
          this.damagePlayer("Hit by a Blazing Oven Fireball!");
        }
        this.fireballs.splice(i, 1);
        continue;
      }
      if (fb.life <= 0 || fb.y > terrainY(fb.x) + 20) this.fireballs.splice(i, 1);
    }
  }

  // Steam vents breathe on the oven cycle: idle, a hissing telegraph,
  // then a scalding eruption column. Turbo ploughs through unharmed
  // for points, exactly like smashing an oven.
  updateSteamVents(dt, isTurbo) {
    const p = this.player;
    for (const vent of this.steamVents) {
      if (Math.abs(vent.x - p.x) > 1600) continue;
      const norm = ((this.time + vent.offset) % vent.cycle) / vent.cycle;
      vent.state = norm < 0.46 ? "IDLE" : norm < 0.72 ? "TELEGRAPH" : "ERUPT";
      vent.charge = norm < 0.46 ? 0 : norm < 0.72 ? (norm - 0.46) / 0.26 : 1;
      if (vent.state !== "ERUPT") continue;
      const inX = Math.abs(p.x - vent.x) < p.radius + 24;
      const inY = p.y + p.radius > vent.y - vent.columnHeight && p.y - p.radius < vent.y;
      if (inX && inY) {
        if (isTurbo) {
          vent.offset += 1.5;
          this.score += 200;
          this.addFloatingText("STEAM SURF! +200", vent.x, vent.y - 90, "#ffbe0b", 21);
        } else if (p.invulnTimer <= 0 && p.dashTimer <= 0) {
          this.damagePlayer("Scalded by a Courtyard Steam Vent!");
        }
      }
    }
  }

  updateCleavers(isTurbo) {
    const p = this.player;
    for (const cl of this.cleavers) {
      if (Math.abs(cl.pivotX - p.x) > 1500) continue;
      cl.currentAngle = Math.PI * 0.5 + Math.sin(this.time * cl.speed + cl.phase) * cl.arc;
      const tipX = cl.pivotX + Math.cos(cl.currentAngle) * cl.length;
      const tipY = cl.pivotY + Math.sin(cl.currentAngle) * cl.length;
      const startX = cl.pivotX + Math.cos(cl.currentAngle) * 45;
      const startY = cl.pivotY + Math.sin(cl.currentAngle) * 45;
      if (distToSegment(p.x, p.y, startX, startY, tipX, tipY) < p.radius + 16) {
        if (!isTurbo && p.invulnTimer <= 0 && p.dashTimer <= 0) {
          this.damagePlayer("Clipped by a Giant Swinging Butcher Cleaver!");
        }
      }
    }
  }

  updateCollectibles(dt, isTurbo) {
    const p = this.player;
    for (const col of this.collectibles) {
      if (col.collected || Math.abs(col.x - p.x) > 1400) continue;
      col.bob += dt * 4.5;
      const pickupR = isTurbo ? p.radius + 46 : p.radius + 22;
      if (Math.hypot(col.x - p.x, col.y - p.y) < pickupR) {
        col.collected = true;
        if (col.type === "ACORN") {
          this.acornsCollected++;
          this.combo = Math.min(8, this.combo + 1);
          this.bestCombo = Math.max(this.bestCombo, this.combo);
          this.comboTimer = 3.6;
          const pts = 100 * this.combo;
          this.score += pts;
          this.sound.playAcorn(this.combo);
          this.spawnDustBurst(col.x, col.y, 6, "#ffd166");
          this.addFloatingText(`+${pts}`, col.x, col.y - 20, "#ffd166", 19);
        } else if (col.type === "CHILI") {
          p.turboTimer = 4.0;
          p.invulnTimer = 4.2;
          p.flapsLeft = p.maxFlaps;
          this.score += 400;
          this.pursuit.targetRatio = Math.max(0.05, this.pursuit.targetRatio - 0.18);
          this.sound.playChiliTurbo();
          this.triggerShake(0.25, 7);
          this.spawnFeatherBurst(col.x, col.y, 16, true);
          this.addFloatingText("BLAZING TURBO!!", col.x, col.y - 30, "#ff5400", 28);
        }
      }
    }
  }

  // --- Rendering ---------------------------------------------------------

  render() {
    const ctx = this.ctx;
    this.uiButtons = {};
    ctx.save();
    if (this.shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * 2 * this.shakeMag, (Math.random() - 0.5) * 2 * this.shakeMag);
    }
    const { scale, camX, camY } = this.camera();
    const viewRight = camX + this.width / scale + 120;
    this.zoneIndex = zoneIndexAt(this.meters);
    this.palette = this.campaign.paletteAt(this.meters);

    drawSky(this, ctx);
    drawBackdrop(this, ctx, camX);
    drawEmbers(this, ctx);

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-camX, -camY);
    drawThermals(this, ctx, camX, viewRight);
    drawTerrain(this, ctx, camX, viewRight);
    drawZoneGates(this, ctx, camX, viewRight);
    drawOvensAndCleavers(this, ctx, camX, viewRight);
    drawSteamVents(this, ctx, camX, viewRight);
    drawCollectibles(this, ctx, camX, viewRight);
    drawProjectiles(this, ctx);
    drawShockwaves(this, ctx);
    drawTurkey(this, ctx);
    drawFarmerCart(this, ctx, this.cartWorldX());
    drawParticles(this, ctx);
    drawFloatingTexts(this, ctx);
    ctx.restore();

    if (this.state === STATE.PLAYING) {
      drawDangerVignette(this, ctx);
      drawKnifeWarnings(this, ctx, camX, camY, scale);
      drawReticle(this, ctx);
    }
    if (this.state === STATE.PLAYING || this.state === STATE.PAUSED) {
      drawHUD(this, ctx, this.sound);
      if (this.state === STATE.PAUSED) drawPauseOverlay(this, ctx);
    } else if (this.state === STATE.TITLE) {
      drawTitleScreen(this, ctx, this.sound);
    } else if (this.state === STATE.CAUGHT) {
      drawCaughtScreen(this, ctx);
    } else if (this.state === STATE.ESCAPED) {
      drawEscapedScreen(this, ctx);
    }
    ctx.restore();
  }
}
