// Boot for Barnstorm Escape: builds the audio engine and the game on
// the page canvas, then runs the fixed-clamp frame loop. The game
// handle is exposed read-only for automated playtest harnesses.

import { HarvestAudio } from "./audio.js";
import { BarnstormGame } from "./game.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const sound = new HarvestAudio();
const game = new BarnstormGame(canvas, ctx, sound);

window.__barnstorm = game;

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
