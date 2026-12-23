import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createContext, buildEnvironment, createWorldUpdater } from './world-kit.js';
import { buildAlley } from './world-alley.js';
import { buildPlaza } from './world-plaza.js';
import { buildStation } from './world-station.js';
import { createCat, createLumen, createRobot, createCore, createMemory } from './actors.js';
import { createWarden } from './warden.js';
import { AudioEngine } from './audio.js';
import { createUI } from './ui.js';
import { clamp, lerp, damp, dampAngle, smoothstep, TAU } from './utils.js';

/* ═══════════════════════════════════════════════════════════
   CONFIG
   ═══════════════════════════════════════════════════════════ */
const CAT_SCALE = 0.62;
const PLAYER_R = 0.25;
const PLAYER_H = 0.62;
const WALK_SPEED = 4.15;
const SPRINT_SPEED = 6.35;
const ACCEL_GROUND = 15;
const ACCEL_AIR = 5.5;
const GRAVITY = 21.5;
const JUMP_V = 7.85;
const COYOTE_TIME = 0.14;
const JUMP_BUFFER = 0.16;

const START = { x: -1.35, y: 0, z: 28.6, yaw: 0 };
const SAFE_RESPAWN = { x: -2.6, y: 0, z: 4.15 };

const DOCK = { x: 4.02, y: 1.64, z: 11.0 };
const STATION_TERMINAL_SPOT = { x: 4.85, y: 0, z: -28.7 };
const ALLEY_TERMINAL_SPOT = { x: 3.85, y: 0, z: 11.0 };
const LIFT_PAD = { x: 0, z: -34.2, y: 0, radius: 1.95 };
const WORLD_EDGE = { minX: -25, maxX: 25, minZ: -39.5, maxZ: 35.8, minY: -4 };

const CORE_DEFS = [
  { name: 'SALVAGE AWNING', hint: 'Above the Tech Salvage awning in the east market.', color: '#6af3ff' },
  { name: 'WEST OVERLOOK', hint: 'On the old transit overlook balcony, west side of the plaza.', color: '#6af3ff' },
  { name: 'MEMORY WELL', hint: 'At the top of the Memory Well spire, plaza centre.', color: '#6af3ff' },
];

const MEMORY_DEFS = [
  { id: 'alley', title: 'The First Rain', text: '“It rained the night the city stopped looking up.”', pos: [-3.55, 0.52, 30.2] },
  { id: 'mug', title: 'Mug-9’s Midnight Miso', text: '“Every bowl came with a wish. Nobody ever finished the last one.”', pos: [-10.66, 1.62, 3.35] },
  { id: 'balcony', title: 'The Overlook Promise', text: '“Two shadows on the west rail, agreeing to meet above the clouds.”', pos: [-16.55, 3.62, -12.35] },
  { id: 'bibi', title: 'Bibi’s Starlight Song', text: '“Twinkle, little signal — find your way back home.”', pos: [8.2, 0.6, -19.6] },
  { id: 'lift', title: 'The Way Out', text: '“The sky was never gone. We just stopped riding the lift.”', pos: [2.9, 0.62, -37.25] },
];

const STAGES = [
  {
    step: '01 / 04', title: 'A light in the rain',
    desc: 'Follow the amber marker down the alley to the old access terminal.',
  },
  {
    step: '02 / 04', title: 'Recover 3 signal cores',
    desc: 'They hum on high places. Climb crates, awnings and the west overlook.',
  },
  {
    step: '03 / 04', title: 'Wake Surface Lift 09',
    desc: 'Carry all three cores north through the Night Market to the station terminal.',
  },
  {
    step: '04 / 04', title: 'Step into the light',
    desc: 'The lift is online. Board the glowing pad inside the station chamber.',
  },
];

const zone = (x, z) => (z > 7.0 ? 'alley' : z > -24.2 ? 'plaza' : z > -30.9 ? 'forecourt' : 'chamber');
const ZONES = {
  alley: ['MIDTOWN · SECTOR 09', 'MILK RUN ALLEY'],
  plaza: ['NIGHT MARKET · SECTOR 09', 'NIGHT MARKET'],
  forecourt: ['MIDTOWN TRANSIT AUTHORITY', 'SURFACE LIFT 09'],
  chamber: ['PLATFORM · −412 m', 'LIFT CHAMBER'],
};

/* ═══════════════════════════════════════════════════════════
   RENDERER / SCENE / WORLD
   ═══════════════════════════════════════════════════════════ */
const query = new URLSearchParams(window.location.search);
const prefersCoarse = (() => {
  try { return window.matchMedia('(pointer: coarse)').matches; } catch (_) { return false; }
})();
let touchMode = query.has('touch') || prefersCoarse || (('ontouchstart' in window) && navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !touchMode, powerPreference: 'high-performance', stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touchMode ? 1.35 : 1.6));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.06, 190);
camera.position.set(2.1, 2.6, 25.5);
scene.add(camera);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), touchMode ? 0.52 : 0.64, 0.55, 0.82);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const ctx = createContext(scene, renderer);
buildEnvironment(ctx);
buildAlley(ctx);
buildPlaza(ctx);
buildStation(ctx);
const station = ctx.station;

/* Soft world boundaries so the cat stays inside Midtown's playable lanes. */
(function addBoundaries() {
  // alley walls + back wall
  ctx.addCollider(-7.2, 0, 21.2, 4.2, 14, 28.2);
  ctx.addCollider(7.15, 0, 20.7, 4.2, 14, 29.0);
  ctx.addCollider(0, 0, 35.7, 12.2, 14, 2.0);
  // night market perimeter blocks
  ctx.addCollider(-21.75, 0, -9.0, 4.7, 16, 34.2);
  ctx.addCollider(21.75, 0, -9.0, 4.7, 16, 34.2);
  ctx.addCollider(-12.4, 0, 10.7, 14.2, 16, 9.0);
  ctx.addCollider(12.4, 0, 10.7, 14.2, 16, 9.0);
  // forecourt side walls
  ctx.addCollider(-21.45, 0, -27.6, 4.3, 16, 8.6);
  ctx.addCollider(21.45, 0, -27.6, 4.3, 16, 8.6);
  // station chamber inner walls
  ctx.addCollider(-6.2, 0, -34.5, 0.5, 12, 7.4);
  ctx.addCollider(6.2, 0, -34.5, 0.5, 12, 7.4);
})();

const updateWorld = createWorldUpdater(ctx);

/* ═══════════════════════════════════════════════════════════
   ACTORS
   ═══════════════════════════════════════════════════════════ */
const cat = createCat();
cat.root.scale.setScalar(CAT_SCALE);
scene.add(cat.root);

const lumen = createLumen();
scene.add(lumen.root);

const NPC_DEFS = [
  {
    key: 'mug', name: 'Mug-9', prompt: 'Talk to MUG-9',
    x: -12.15, y: 0, z: 1.35, rotY: Math.PI / 2, radius: 2.6,
    cfg: { name: 'MUG-9', accent: '#ff9a3c', accentHex: 0xff9a3c, accent2Hex: 0xff4f9d, bodyColor: 0x633b31, baseColor: 0x241820, face: 'happy', type: 'chef', label: 'NOODLE VENDOR', nameColor: '#ffb347' },
    lines: [
      { speaker: 'npc', name: 'MUG-9', role: 'NOODLE VENDOR', text: 'Hot broth for cold circuits! Oh — a cat. You don’t need a bowl, do you?' },
      { speaker: 'npc', name: 'MUG-9', role: 'NOODLE VENDOR', text: 'The surface lift? Old LUMEN used to ride it up every dawn. If anyone can wake that little orb, it’s someone with four paws.' },
    ],
    repeat: { speaker: 'npc', name: 'MUG-9', role: 'NOODLE VENDOR', text: 'Mind the steam, little one. And tell LUMEN I still owe it a bowl of midnight miso.' },
    meow: ['SOUP’S ON!', 'MRRROW TO YOU TOO', 'EXTRA CHASHU?'],
  },
  {
    key: 'nova', name: 'Nova', prompt: 'Talk to NOVA',
    x: 14.9, y: 0.5, z: -8.1, rotY: Math.PI / 2, radius: 2.9,
    cfg: { name: 'NOVA', accent: '#ff4f9d', accentHex: 0xff4f9d, accent2Hex: 0x6af3ff, bodyColor: 0x3a3658, baseColor: 0x17162c, face: 'cool', type: 'musician', label: 'LIVE TONIGHT', nameColor: '#ff6fb0' },
    lines: [
      { speaker: 'npc', name: 'NOVA', role: 'STAGE MUSICIAN', text: 'You hear that? Four chords and the rain keeps perfect time.' },
      { speaker: 'npc', name: 'NOVA', role: 'STAGE MUSICIAN', text: 'The big Warden drone hates an audience. When its spotlight burns red, be somewhere else — up high works nicely.' },
    ],
    repeat: { speaker: 'npc', name: 'NOVA', role: 'STAGE MUSICIAN', text: 'Turn it up, Midtown. Even the static sounds like a chorus tonight.' },
    meow: ['A MEOW IN D MINOR', 'ENCORE!', 'THAT’S MY HOOK'],
  },
  {
    key: 'rivet', name: 'Rivet', prompt: 'Talk to RIVET',
    x: -5.0, y: 0, z: -4.7, rotY: 1.13, radius: 2.4,
    cfg: { name: 'RIVET', accent: '#b8ff5a', accentHex: 0xb8ff5a, accent2Hex: 0x6af3ff, bodyColor: 0x405448, baseColor: 0x1a231e, face: 'flat', type: 'sweeper', label: 'SALVAGE HAND', nameColor: '#b8ff5a' },
    lines: [
      { speaker: 'npc', name: 'RIVET', role: 'SALVAGE HAND', text: 'Careful on those crates. Some of that junk is worth more than the roof it sits under.' },
      { speaker: 'npc', name: 'RIVET', role: 'SALVAGE HAND', text: 'Saw a bright core fall on the salvage awning, east side. Another hums above the west balcony. The tall one? It never left the Memory Well.' },
    ],
    repeat: { speaker: 'npc', name: 'RIVET', role: 'SALVAGE HAND', text: 'If you find spare cores, don’t sell them to anyone but me. Kidding! Mostly.' },
    meow: ['MIND THE JUNK', 'NICE PAWS', 'THAT’S RECYCLABLE'],
  },
  {
    key: 'bibi', name: 'Bibi', prompt: 'Talk to BIBI',
    x: 6.3, y: 0, z: -20.9, rotY: 2.4, radius: 2.3,
    cfg: { name: 'BIBI', accent: '#ff5ea6', accentHex: 0xff5ea6, accent2Hex: 0x6af3ff, bodyColor: 0x5a4c70, baseColor: 0x1d1934, face: 'cat', type: 'tiny', label: 'MASCOT UNIT', nameColor: '#ff7ab8' },
    lines: [
      { speaker: 'npc', name: 'BIBI', role: 'MASCOT UNIT', text: 'Meow! I mean — hello. I’ve been practicing.' },
      { speaker: 'npc', name: 'BIBI', role: 'MASCOT UNIT', text: 'The station uses three cores. My screen says so. It flickers when I try to read it, so I memorized it.' },
    ],
    repeat: { speaker: 'npc', name: 'BIBI', role: 'MASCOT UNIT', text: 'Psst. If you meow at me again, I might short-circuit. In a good way.' },
    meow: ['MEOW BACK!', 'SIGNAL STRONG', 'BEEP BOOP MRROW'],
  },
];

const npcs = NPC_DEFS.map((def) => {
  const robot = createRobot(def.cfg);
  robot.root.position.set(def.x, def.y, def.z);
  robot.root.rotation.y = def.rotY;
  scene.add(robot.root);
  return { ...def, robot, talked: false, nearTimer: 0, bubbleT: 0, bubbleSide: 0 };
});

const WARDEN_WAYPOINTS = [[-8.6, -15.0], [0, -16.2], [8.6, -15.0], [9.8, -5.0], [0, -3.8], [-9.8, -5.0]];
const warden = createWarden(WARDEN_WAYPOINTS);
scene.add(warden.root);

/* collectibles (rebuilt each run) */
let cores = [];
let memories = [];
const PICKUP_CORE = 1.12;
const PICKUP_MEMORY = 1.02;

function disposeActors(list) {
  for (const a of list) {
    if (a && a.root && a.root.parent) a.root.parent.remove(a.root);
  }
}
function spawnCollectibles() {
  disposeActors(cores);
  disposeActors(memories);
  cores = CORE_DEFS.map((def, i) => {
    const actor = createCore(i);
    actor.root.position.set(def.pos[0], def.pos[1], def.pos[2]);
    scene.add(actor.root);
    return actor;
  });
  memories = MEMORY_DEFS.map((def, i) => {
    const actor = createMemory(i);
    actor.root.position.set(def.pos[0], def.pos[1], def.pos[2]);
    scene.add(actor.root);
    return actor;
  });
}

/* ═══════════════════════════════════════════════════════════
   AUDIO / UI
   ═══════════════════════════════════════════════════════════ */
const audio = new AudioEngine();
let muted = false;
try { muted = localStorage.getItem('stray-muted') === '1'; } catch (_) { muted = false; }

const ui = createUI({
  onStart: () => startGame(),
  onToggleMute: () => toggleMute(),
  onPause: () => { if (gameState === 'playing' && !dialogue.active) setPaused(true); },
  onResume: () => setPaused(false),
  onRestart: () => { resetRun(); startGame(); },
  onQuit: () => { resetRun(); showTitleScreen(); },
  onEndingStay: () => stayInMidtown(),
  onEndingAgain: () => { resetRun(); startGame(); },
  onDialogueAdvance: () => advanceDialogue(),
  onDialogueBlip: () => audio.blip(0.9 + Math.random() * 0.35),
  onJoystick: (x, y) => { joyInput.x = x; joyInput.y = y; },
  onJump: () => queueJump(),
  onMeow: () => doMeow(),
  onUse: () => useAction(),
});

/* ═══════════════════════════════════════════════════════════
   GAME STATE
   ═══════════════════════════════════════════════════════════ */
let gameState = 'title'; // title | playing | paused | cutscene | ending
let stage = 0;
let lumenAwake = false;
let liftActive = false;
let coresCollected = 0;
let memoriesFound = 0;
let collectedMemories = new Set();
let meowCount = 0;
let runTime = 0;
let simTime = 0;
let currentZone = '';
let currentPrompt = null;
let toastFlags = { firstCore: false, lowCore: false };

const player = {
  x: START.x, y: START.y, z: START.z,
  vx: 0, vy: 0, vz: 0,
  grounded: true, supportY: 0,
  visualYaw: START.yaw, targetYaw: START.yaw,
  coyote: 0, jumpBuffer: 0, sitting: false, lookUp: 0,
  landSquash: 0, stepT: 0, stepIdx: 0, airTime: 0,
  lastSafe: { x: START.x, z: START.z, y: START.y },
};

const keys = Object.create(null);
const joyInput = { x: 0, y: 0 };
let jumpQueued = false;

const cam = {
  yaw: 0, pitch: 0.3, dist: touchMode ? 6.7 : 5.7,
  px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0, yawT: 0, pitchT: 0.3, distT: touchMode ? 6.7 : 5.7,
  snap: true,
};
const look = { dragging: false, pointerId: null, lastX: 0, lastY: 0 };

const dialogue = { active: false, lines: [], index: 0, onDone: null };

const cutscene = {
  active: false, t: 0, duration: 5.4, dismissed: false,
  camPos: new THREE.Vector3(), camLook: new THREE.Vector3(),
};

let titleTime = 0;
let wardenCaughtCooldown = 0;
let zoneAnnounceDelay = 0;
let hintShown = false;

spawnCollectibles();
