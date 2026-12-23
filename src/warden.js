import * as THREE from 'three';
import { clamp, damp, dampAngle, TAU } from './utils.js';
import { makeGlowSprite } from './actors.js';

/* ═══════════════════════════════════════════════════════════
   WARDEN DRONE — Midtown's night-watch spotlight
   Patrols the Night Market. If the cat lingers in its amber
   sweep the beam turns red and the Warden gives chase. Climb
   or break line of sight to make it lose the trail.
   ═══════════════════════════════════════════════════════════ */
export function createWarden(waypoints) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shell = new THREE.MeshStandardMaterial({ color: 0x2a3246, metalness: 0.78, roughness: 0.34 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10131f, metalness: 0.62, roughness: 0.42 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x46526c, metalness: 0.7, roughness: 0.36 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff9a3c, emissiveIntensity: 2.4, roughness: 0.22, toneMapped: false });
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x6af3ff, emissive: 0x6af3ff, emissiveIntensity: 1.8, roughness: 0.3, toneMapped: false });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffb347, transparent: true, opacity: 0.075, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });

  const add = (geo, mat, pos, scale = null, rot = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    m.castShadow = true;
    body.add(m);
    return m;
  };

  // main hull
  add(new THREE.SphereGeometry(0.44, 24, 16), shell, [0, 0, 0], [1.15, 0.62, 1.05]);
  add(new THREE.SphereGeometry(0.3, 18, 12), dark, [0, -0.11, 0.02], [1.05, 0.56, 1.1]);
  add(new THREE.TorusGeometry(0.46, 0.045, 8, 36), trim, [0, 0.02, 0], [1.08, 0.86, 1], [Math.PI / 2, 0, 0]);
  add(new THREE.TorusGeometry(0.3, 0.025, 8, 28), stripMat, [0, -0.09, 0], [1.08, 1.08, 1], [Math.PI / 2, 0, 0]);
  // sensor housing + eye
  add(new THREE.CylinderGeometry(0.17, 0.24, 0.22, 18), dark, [0, -0.02, -0.42], null, [Math.PI / 2, 0, 0]);
  add(new THREE.SphereGeometry(0.145, 18, 14), eyeMat, [0, -0.02, -0.56], [1, 0.72, 0.5]);
  add(new THREE.TorusGeometry(0.17, 0.022, 8, 24), trim, [0, -0.02, -0.52]);
  // fins
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.07, 0.2, 0.34), shell, [s * 0.5, 0.02, 0.08], null, [0, s * 0.3, s * -0.25]);
    add(new THREE.BoxGeometry(0.03, 0.03, 0.26), stripMat, [s * 0.53, 0.06, 0.08], null, [0, s * 0.3, s * -0.25]);
  }
  // antenna + top beacon
  add(new THREE.CylinderGeometry(0.012, 0.018, 0.32, 6), trim, [0, 0.33, 0.08]);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff4050, toneMapped: false });
  const beacon = add(new THREE.SphereGeometry(0.05, 10, 8), beaconMat, [0, 0.5, 0.08]);
  beacon.castShadow = false;

  // hover rotors
  const rotors = [];
  for (const s of [-1, 1]) {
    const r = new THREE.Group();
    r.position.set(s * 0.56, 0.12, 0.06);
    body.add(r);
    const disc = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 24), trim);
    disc.rotation.x = Math.PI / 2; r.add(disc);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.035), trim); blade.castShadow = false; r.add(blade);
    const blade2 = blade.clone(); blade2.rotation.y = Math.PI / 2; r.add(blade2);
    rotors.push(r);
  }

  // scanning cone (apex at lens, projects forward & down)
  const CONE_LEN = 7.4;
  const coneGeo = new THREE.ConeGeometry(2.85, CONE_LEN, 26, 1, true);
  coneGeo.translate(0, -CONE_LEN / 2, 0);
  const cone = new THREE.Mesh(coneGeo, beamMat);
  cone.rotation.x = Math.PI / 2 - 0.36;
  cone.position.set(0, -0.02, -0.5);
  cone.renderOrder = 3;
  cone.frustumCulled = false;
  root.add(cone);
  // inner hot cone
  const coreMat = beamMat.clone(); coreMat.opacity = 0.05; coreMat.color.set(0xffd98a);
  const coneCoreGeo = new THREE.ConeGeometry(1.25, 5.6, 20, 1, true);
  coneCoreGeo.translate(0, -2.8, 0);
  const coneCore = new THREE.Mesh(coneCoreGeo, coreMat);
  coneCore.rotation.x = Math.PI / 2 - 0.36;
  coneCore.position.set(0, -0.02, -0.5);
  coneCore.renderOrder = 3;
  coneCore.frustumCulled = false;
  root.add(coneCore);

  const glow = makeGlowSprite(0xffb347, 1.5, 0.42);
  glow.position.set(0, -0.02, -0.62);
  body.add(glow);
  const light = new THREE.PointLight(0xffb347, 3.0, 10, 1.7);
  light.position.set(0, -0.1, -0.8);
  body.add(light);

  // state
  let wpIndex = 0;
  let yaw = 0;
  let alertedOnce = false;
  const state = {
    x: waypoints[0][0], z: waypoints[0][1], y: 2.62,
    alert: 0, chasing: false, detected: false, caught: false, beep: false,
    justSpotted: false, lostT: 0, beepT: 0, yaw: 0,
  };
  let speedBlend = 0;
  const amber = new THREE.Color(0xffb347);
  const red = new THREE.Color(0xff3d50);
  const tmpColor = new THREE.Color();
  const cAmber = new THREE.Color(0xffb347);
  const cRed = new THREE.Color(0xff2f47);

  function reset(index = 0) {
    wpIndex = index % waypoints.length;
    state.x = waypoints[wpIndex][0]; state.z = waypoints[wpIndex][1];
    state.alert = 0; state.chasing = false; state.detected = false; state.caught = false;
    state.justSpotted = false; state.lostT = 0; state.beepT = 0;
    const next = waypoints[(wpIndex + 1) % waypoints.length];
    yaw = state.yaw = Math.atan2(-(next[0] - state.x), -(next[1] - state.z));
    root.position.set(state.x, state.y, state.z);
    root.rotation.y = yaw;
  }
  reset(0);

  function nearestWaypoint() {
    let best = 0, bd = Infinity;
    for (let i = 0; i < waypoints.length; i++) {
      const d = (waypoints[i][0] - state.x) ** 2 + (waypoints[i][1] - state.z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /**
   * @param {number} t
   * @param {number} dt
   * @param {{x:number,y:number,z:number}} player
   * @param {boolean} detect  true when the cat can be seen/chased
   */
  function update(t, dt, player, detect) {
    state.caught = false; state.beep = false; state.justSpotted = false;
    const px = player.x, py = player.y, pz = player.z;
    const dx = px - state.x, dz = pz - state.z;
    const dist = Math.hypot(dx, dz);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);

    let sees = false;
    const inMarket = pz < 6.0 && pz > -24.1 && Math.abs(px) < 19.2;
    if (detect && inMarket && py < 1.65) {
      const facing = dist > 0.001 ? (dx * fx + dz * fz) / dist : 1;
      if (dist < 8.8 && (facing > 0.6 || dist < 2.5)) sees = true;
    }
    state.detected = sees;

    if (!state.chasing) {
      if (sees) {
        state.alert = Math.min(1, state.alert + dt * 1.45);
        if (state.alert >= 1) {
          state.chasing = true; state.lostT = 0; state.beepT = 0; state.justSpotted = true;
        }
      } else {
        state.alert = Math.max(0, state.alert - dt * 0.55);
      }
    } else {
      // chase upkeep
      if (!detect || !inMarket || py > 2.05 || dist > 15) state.lostT += dt;
      else state.lostT = Math.max(0, state.lostT - dt * 1.5);
      state.alert = 1;
      if (state.lostT > 1.4) {
        state.chasing = false;
        state.alert = 0;
        wpIndex = nearestWaypoint();
        state.lostT = 0;
      } else if (detect && dist < 1.05 && py < 1.35) {
        state.caught = true;
      }
    }

    // movement target
    let tx, tz, speed;
    if (state.chasing) { tx = px; tz = pz; speed = 4.65; }
    else if (state.alert > 0.2 && detect && dist < 12) { tx = px; tz = pz; speed = 0.95; }
    else {
      const wp = waypoints[wpIndex];
      tx = wp[0]; tz = wp[1]; speed = 2.15;
      if (Math.hypot(tx - state.x, tz - state.z) < 0.35) {
        wpIndex = (wpIndex + 1) % waypoints.length;
        const nw = waypoints[wpIndex]; tx = nw[0]; tz = nw[1];
      }
    }
    const mdx = tx - state.x, mdz = tz - state.z;
    const mdist = Math.hypot(mdx, mdz);
    speedBlend = damp(speedBlend, speed, 3.5, dt);
    if (mdist > 0.08 && (state.chasing || state.alert <= 0.2 || detect)) {
      const step = Math.min(mdist, speedBlend * dt);
      state.x += (mdx / mdist) * step;
      state.z += (mdz / mdist) * step;
    }
    // facing: look at the cat while alerted, else direction of travel
    let targetYaw;
    if ((state.chasing || state.alert > 0.15) && dist < 16) targetYaw = Math.atan2(-dx, -dz);
    else if (mdist > 0.05) targetYaw = Math.atan2(-mdx, -mdz);
    else targetYaw = yaw;
    yaw = dampAngle(yaw, targetYaw, state.chasing ? 8 : 2.6, dt);
    state.yaw = yaw;

    // beeps
    if (state.chasing) {
      state.beepT -= dt;
      if (state.beepT <= 0) { state.beepT = 0.34; state.beep = true; }
    } else if (state.alert > 0.12) {
      state.beepT -= dt;
      if (state.beepT <= 0) { state.beepT = 0.85; state.beep = true; }
    } else state.beepT = 0;

    // visuals
    const hostile = state.chasing ? 1 : state.alert;
    const pulse = 0.5 + 0.5 * Math.sin(t * (state.chasing ? 16 : 6.5));
    tmpColor.copy(cAmber).lerp(cRed, hostile);
    eyeMat.color.copy(tmpColor);
    eyeMat.emissive.copy(tmpColor);
    eyeMat.emissiveIntensity = 2.0 + hostile * 2.1 + pulse * 0.6;
    beaconMat.color.copy(tmpColor).multiplyScalar(1.6 + pulse * 1.4);
    glow.material.color.copy(tmpColor);
    glow.material.opacity = 0.3 + hostile * 0.35 + pulse * 0.08;
    light.color.copy(tmpColor);
    light.intensity = 2.4 + hostile * 4.2;
    beamMat.color.copy(tmpColor);
    beamMat.opacity = 0.055 + hostile * 0.11 + pulse * 0.012;
    coreMat.color.copy(tmpColor).lerp(amber, 0.4);
    coreMat.opacity = 0.035 + hostile * 0.075;
    cone.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - hostile);
    coneCore.rotation.y = cone.rotation.y;

    root.position.set(state.x, state.y + Math.sin(t * 2.1) * 0.11, state.z);
    root.rotation.y = yaw;
    body.rotation.z = Math.sin(t * 1.4) * 0.045 * (1 + hostile);
    body.rotation.x = (state.chasing ? 0.13 : 0.03) + Math.sin(t * 1.1) * 0.025;
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y += dt * (18 + hostile * 12) * (i ? 1 : -1);
  }

  return { root, update, reset, state, get x() { return state.x; }, get z() { return state.z; }, get y() { return state.y; }, WAYPOINTS: waypoints };
}
