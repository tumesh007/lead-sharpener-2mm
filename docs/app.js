import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import opentype from './vendor/opentype.module.js';
import Module from './vendor/manifold.js';

const BODY_X = 18.0;
const BODY_Y = 20.0;
const BODY_H = 28.0;
const CORNER_R = 3.5;

const FACE_BOUNDS = {
  spine: { u: BODY_Y - 2 * CORNER_R - 1.6, v: BODY_H - 4.0, label: 'Spine (-X, 13×28 mm)' },
  side:  { u: BODY_X - 2 * CORNER_R - 1.6, v: BODY_H - 4.0, label: 'Side (-Y, 11×28 mm)' },
};

const CONE_HALF_ANGLE_RAD = (10.0 * Math.PI) / 180.0;
const BLADE_ACTUAL_T = 0.60;

function computeEdgeDrop(bevel, bite) {
  return bite + (bevel === 'double' ? (BLADE_ACTUAL_T / 2) / Math.cos(CONE_HALF_ANGLE_RAD) : 0);
}

// Minimum solid wall behind the tilted M2 screw pilot rim, before any label cut.
function computeBlankMinScrewWall(bevel, bite) {
  const drop = computeEdgeDrop(bevel, bite);
  const isMicro = state.variant === 'micro';
  const guideBoreD = isMicro ? 2.55 : 2.35;
  const rearBoundary = isMicro ? 8.0 : BODY_X / 2;
  const x0 = guideBoreD / 2 - drop;
  const pxCenter = x0 - 5.2 * Math.cos(CONE_HALF_ANGLE_RAD) - (11.25 - 0.3) * Math.sin(CONE_HALF_ANGLE_RAD);
  const pxMin = pxCenter - (1.55 / 2) * Math.sin(CONE_HALF_ANGLE_RAD);
  return rearBoundary + pxMin;
}

function getModelFrame() {
  return state.variant === 'micro'
    ? { center: [13, 2, 5.75] }
    : { center: [0, 0, BODY_H / 2] };
}

const FONT_DEFS = {
  sans:   { file: './fonts/LiberationSans-Bold.ttf',       scad: 'Liberation Sans:style=Bold' },
  narrow: { file: './fonts/LiberationSansNarrow-Bold.ttf', scad: 'Liberation Sans Narrow:style=Bold' },
  mono:   { file: './fonts/LiberationMono-Bold.ttf',       scad: 'Liberation Mono:style=Bold' },
};

const state = {
  variant: 'standard',
  text: 'Shivansh',
  bevel: 'single',
  bite: '0.10',
  style: 'engrave',
  face: 'spine',
  orientation: 'vertical_up',
  fontKey: 'sans',
  autoFit: true,
  size: 5.2,
  depth: 0.6,
};

let wasm = null;
const baseManifolds = {};
const loadedFonts = {};
let currentManifold = null;
let currentMeshObject = null;
let currentTriCount = 0;
let currentVolume = 0;
let buildTimer = null;

// --- UI refs ---
const el = {
  canvas: document.getElementById('viewport'),
  variant: document.getElementById('variantSelect'),
  editionBadge: document.getElementById('editionBadge'),
  standardStatus: document.getElementById('standardStatus'),
  microDetails: document.getElementById('microDetails'),
  verificationBadge: document.getElementById('verificationBadge'),
  labelControls: document.getElementById('labelControls'),
  text: document.getElementById('labelText'),
  resetBtn: document.getElementById('resetBtn'),
  dropVal: document.getElementById('dropVal'),
  fontSelect: document.getElementById('fontSelect'),
  autoFit: document.getElementById('autoFit'),
  sizeRange: document.getElementById('sizeRange'),
  sizeVal: document.getElementById('sizeVal'),
  depthRange: document.getElementById('depthRange'),
  depthVal: document.getElementById('depthVal'),
  meshStatus: document.getElementById('meshStatus'),
  wallStatus: document.getElementById('wallStatus'),
  fitNote: document.getElementById('fitNote'),
  downloadStlBtn: document.getElementById('downloadStlBtn'),
  downloadScadBtn: document.getElementById('downloadScadBtn'),
};

// --- Three.js scene (Z-up matching OpenSCAD & Bambu Studio) ---
const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 400);
camera.up.set(0, 0, 1);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, BODY_H / 2);
controls.minDistance = 24;
controls.maxDistance = 160;

// Build plate grid on Z = 0
const grid = new THREE.GridHelper(100, 20, 0x3b4d63, 0x222d3b);
grid.rotation.x = Math.PI / 2;
grid.position.z = -0.02;
scene.add(grid);

// Lighting designed to make both engraved and raised text pop cleanly
scene.add(new THREE.HemisphereLight(0xcfe0f5, 0x232c38, 0.85));

const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(-42, -30, 50);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xf2a93b, 0.55);
rimLight.position.set(45, 35, 22);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0x88b4ff, 0.55);
fillLight.position.set(-20, 48, 12);
scene.add(fillLight);

const bodyMat = new THREE.MeshStandardMaterial({
  color: 0xd9922c,
  roughness: 0.36,
  metalness: 0.12,
});

function setCameraView(view) {
  const frame = getModelFrame();
  const [cx, cy, cz] = frame.center;
  controls.target.set(cx, cy, cz);
  if (view === 'spine') {
    camera.position.set(cx - 54, cy - 22, cz + 4);
  } else if (view === 'side') {
    camera.position.set(cx - 18, cy - 56, cz + 4);
  } else if (view === 'blade') {
    camera.position.set(cx + 52, cy + 26, cz + 16);
  } else {
    camera.position.set(cx - 46, cy - 42, cz + 22);
  }
  controls.update();
}

function resize() {
  const wrap = el.canvas.parentElement;
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w === 0 || h === 0) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();
setCameraView('spine');

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

function assertManifoldOk(m, label) {
  const st = m.status();
  if (st !== wasm.status.NoError) {
    throw new Error(`${label} error (status ${st && st.value !== undefined ? st.value : st})`);
  }
}
function parseBinaryStlToManifold(buffer) {
  const view = new DataView(buffer);
  const triCount = view.getUint32(80, true);
  const vertMap = new Map();
  const vertProps = [];
  const triVerts = new Uint32Array(triCount * 3);

  function addVert(x, y, z) {
    const key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = vertProps.length / 3;
      vertMap.set(key, idx);
      vertProps.push(x, y, z);
    }
    return idx;
  }

  let off = 84;
  for (let i = 0; i < triCount; i++) {
    off += 12; // skip normal
    triVerts[i * 3 + 0] = addVert(view.getFloat32(off, true), view.getFloat32(off + 4, true), view.getFloat32(off + 8, true));
    off += 12;
    triVerts[i * 3 + 1] = addVert(view.getFloat32(off, true), view.getFloat32(off + 4, true), view.getFloat32(off + 8, true));
    off += 12;
    triVerts[i * 3 + 2] = addVert(view.getFloat32(off, true), view.getFloat32(off + 4, true), view.getFloat32(off + 8, true));
    off += 14; // skip attr byte count
  }

  const mesh = new wasm.Mesh({
    numProp: 3,
    vertProperties: new Float32Array(vertProps),
    triVerts,
  });
  const m = wasm.Manifold.ofMesh(mesh);
  assertManifoldOk(m, 'Base STL mesh');
  return m;
}

function manifoldToBufferGeometry(manifold) {
  const m = manifold.getMesh();
  const geom = new THREE.BufferGeometry();
  const stride = m.numProp;
  let pos;
  if (stride === 3) {
    pos = m.vertProperties;
  } else {
    const n = m.vertProperties.length / stride;
    pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = m.vertProperties[i * stride];
      pos[i * 3 + 1] = m.vertProperties[i * stride + 1];
      pos[i * 3 + 2] = m.vertProperties[i * stride + 2];
    }
  }
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setIndex(new THREE.BufferAttribute(m.triVerts, 1));
  const flat = geom.toNonIndexed();
  geom.dispose();
  flat.computeVertexNormals();
  return flat;
}

function manifoldToBinaryStl(manifold) {
  const m = manifold.getMesh();
  const stride = m.numProp;
  const vp = m.vertProperties;
  const tv = m.triVerts;
  const triCount = tv.length / 3;
  const buf = new ArrayBuffer(84 + triCount * 50);
  const view = new DataView(buf);
  const header = 'lead-sharpener-2mm customizer (Manifold mesh binary STL)';
  for (let i = 0; i < Math.min(header.length, 80); i++) {
    view.setUint8(i, header.charCodeAt(i));
  }
  view.setUint32(80, triCount, true);

  let off = 84;
  for (let i = 0; i < triCount; i++) {
    const i0 = tv[i * 3] * stride;
    const i1 = tv[i * 3 + 1] * stride;
    const i2 = tv[i * 3 + 2] * stride;
    const ax = vp[i0], ay = vp[i0 + 1], az = vp[i0 + 2];
    const bx = vp[i1], by = vp[i1 + 1], bz = vp[i1 + 2];
    const cx = vp[i2], cy = vp[i2 + 1], cz = vp[i2 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    view.setFloat32(off, nx, true); view.setFloat32(off + 4, ny, true); view.setFloat32(off + 8, nz, true); off += 12;
    view.setFloat32(off, ax, true); view.setFloat32(off + 4, ay, true); view.setFloat32(off + 8, az, true); off += 12;
    view.setFloat32(off, bx, true); view.setFloat32(off + 4, by, true); view.setFloat32(off + 8, bz, true); off += 12;
    view.setFloat32(off, cx, true); view.setFloat32(off + 4, cy, true); view.setFloat32(off + 8, cz, true); off += 12;
    view.setUint16(off, 0, true); off += 2;
  }
  return buf;
}

// --- OpenType path flattening -> Manifold CrossSection ---
function pathToPolygons(path, curveSteps = 10) {
  const polys = [];
  let cur = null;
  let px = 0, py = 0;

  function pushPt(x, y) {
    // Flip Y: opentype screen coords have Y down; CAD coords have Y up.
    const cx = x;
    const cy = -y;
    const prev = cur[cur.length - 1];
    if (!prev || Math.hypot(cx - prev[0], cy - prev[1]) > 1e-4) {
      cur.push([cx, cy]);
    }
  }

  for (const cmd of path.commands) {
    if (cmd.type === 'M') {
      if (cur && cur.length >= 3) polys.push(cur);
      cur = [];
      px = cmd.x; py = cmd.y;
      pushPt(px, py);
    } else if (cmd.type === 'L') {
      px = cmd.x; py = cmd.y;
      if (cur) pushPt(px, py);
    } else if (cmd.type === 'Q') {
      const x0 = px, y0 = py;
      for (let i = 1; i <= curveSteps; i++) {
        const t = i / curveSteps;
        const mt = 1 - t;
        const x = mt * mt * x0 + 2 * mt * t * cmd.x1 + t * t * cmd.x;
        const y = mt * mt * y0 + 2 * mt * t * cmd.y1 + t * t * cmd.y;
        pushPt(x, y);
      }
      px = cmd.x; py = cmd.y;
    } else if (cmd.type === 'C') {
      const x0 = px, y0 = py;
      for (let i = 1; i <= curveSteps; i++) {
        const t = i / curveSteps;
        const mt = 1 - t;
        const x = mt * mt * mt * x0 + 3 * mt * mt * t * cmd.x1 + 3 * mt * t * t * cmd.x2 + t * t * t * cmd.x;
        const y = mt * mt * mt * y0 + 3 * mt * mt * t * cmd.y1 + 3 * mt * t * t * cmd.y2 + t * t * t * cmd.y;
        pushPt(x, y);
      }
      px = cmd.x; py = cmd.y;
    } else if (cmd.type === 'Z') {
      if (cur && cur.length >= 3) {
        const first = cur[0];
        const last = cur[cur.length - 1];
        if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-4) {
          cur.pop();
        }
        if (cur.length >= 3) polys.push(cur);
      }
      cur = null;
    }
  }
  if (cur && cur.length >= 3) polys.push(cur);
  return polys;
}

function measureTextBounds(font, text, size) {
  const path = font.getPath(text, 0, 0, size);
  const bb = path.getBoundingBox();
  const w = bb.x2 - bb.x1;
  const h = bb.y2 - bb.y1;
  return { bb, w, h };
}

function computeFittedSize(font, text) {
  const ref = measureTextBounds(font, text, 10);
  if (ref.w <= 0 || ref.h <= 0) return 5.2;

  const faces = state.face === 'both' ? ['spine', 'side'] : [state.face];
  const minU = Math.min(...faces.map((f) => FACE_BOUNDS[f].u));
  const minV = Math.min(...faces.map((f) => FACE_BOUNDS[f].v));
  const isVert = state.orientation !== 'horizontal';

  // When vertical, text width maps to face height (v) and letter height maps to face width (u).
  const maxW = isVert ? minV : minU;
  const maxH = isVert ? minU : minV;
  const fitted = 10 * Math.min(maxW / ref.w, maxH / ref.h);
  return Math.max(1.5, Math.min(8.0, Math.floor(fitted * 10) / 10));
}

function buildTextManifoldForFace(polys, bounds, depth, isCut, face, orientation) {
  const cx = (bounds.x1 + bounds.x2) / 2;
  const cy = -(bounds.y1 + bounds.y2) / 2; // Y was flipped

  let cs = wasm.CrossSection.ofPolygons(polys, 'EvenOdd');
  let csCentered = cs.translate([-cx, -cy]);
  cs.delete();

  if (orientation === 'vertical_up') {
    const rot = csCentered.rotate(90);
    csCentered.delete();
    csCentered = rot;
  } else if (orientation === 'vertical_down') {
    const rot = csCentered.rotate(-90);
    csCentered.delete();
    csCentered = rot;
  }

  const extH = depth + 0.2;
  const zOff = isCut ? -depth : -0.2;
  let solid = csCentered.extrude(extH);
  csCentered.delete();

  let t1 = solid.translate([0, 0, zOff]);
  solid.delete();

  // Match OpenSCAD:
  //   spine (-X): translate([-BODY_X/2, 0, BODY_H/2]) rotate([90, 0, -90])
  //   side  (-Y): translate([0, -BODY_Y/2, BODY_H/2]) rotate([90, 0, 0])
  let t2;
  let t3;
  if (face === 'spine') {
    t2 = t1.rotate([90, 0, -90]);
    t3 = t2.translate([-BODY_X / 2, 0, BODY_H / 2]);
  } else {
    t2 = t1.rotate([90, 0, 0]);
    t3 = t2.translate([0, -BODY_Y / 2, BODY_H / 2]);
  }
  t1.delete();
  t2.delete();
  return t3;
}

async function ensureFont(key) {
  if (loadedFonts[key]) return loadedFonts[key];
  const resp = await fetch(FONT_DEFS[key].file);
  if (!resp.ok) throw new Error(`Failed to load font ${FONT_DEFS[key].file}`);
  const buf = await resp.arrayBuffer();
  const font = opentype.parse(buf);
  loadedFonts[key] = font;
  return font;
}

function baseKey(variant, bevel, biteStr) {
  const config = `${bevel}_bite${biteStr.replace('.', '')}`;
  return variant === 'micro' ? `micro_${config}` : config;
}

async function ensureBaseManifold(variant, bevel, biteStr) {
  const key = baseKey(variant, bevel, biteStr);
  if (baseManifolds[key]) return baseManifolds[key];
  const url = variant === 'micro'
    ? `./models/v3_micro/${key}.stl`
    : `./models/base_${key}.stl`;
  const buf = await fetch(url).then((r) => {
    if (!r.ok) throw new Error(`Failed to load ${url}`);
    return r.arrayBuffer();
  });
  const m = parseBinaryStlToManifold(buf);
  baseManifolds[key] = m;
  return m;
}

function updateWallReadout() {
  const biteNum = parseFloat(state.bite);
  const drop = computeEdgeDrop(state.bevel, biteNum);
  el.dropVal.textContent = `drop: ${drop.toFixed(3)} mm`;
  const baseWall = computeBlankMinScrewWall(state.bevel, biteNum);
  const usesSpine = state.variant === 'standard' && (state.face === 'spine' || state.face === 'both');
  const textActive = state.variant === 'standard' && state.text.trim().length > 0;
  const spineCut = textActive && usesSpine && state.style === 'engrave' ? state.depth : 0;
  const minWall = baseWall - spineCut;
  const warn = state.variant === 'standard' && (baseWall < 2.50 || minWall < 1.85);
  el.wallStatus.className = `status-box ${warn ? 'warn' : 'ok'}`;
  const wallPrecision = state.variant === 'micro' ? 3 : 2;
  el.wallStatus.innerHTML = `Min ${state.variant === 'micro' ? 'pilot rim' : 'screw'} wall: <strong>${minWall.toFixed(wallPrecision)} mm</strong>${usesSpine && textActive && state.style === 'engrave' ? ` (−${state.depth.toFixed(2)} engrave)` : ' (blank)'}`;
}

function updateVariantControls() {
  const isMicro = state.variant === 'micro';
  el.labelControls.hidden = isMicro;
  el.labelControls.querySelectorAll('input, select, button').forEach((control) => {
    control.disabled = isMicro || (control === el.sizeRange && state.autoFit);
  });
  el.standardStatus.hidden = isMicro;
  document.getElementById('standardSpecs').hidden = isMicro;
  el.microDetails.hidden = !isMicro;
  el.editionBadge.textContent = isMicro
    ? 'v3.1 Micro · CAD/mesh checked'
    : 'v2.3 Standard · CAD-checked mesh';
  el.verificationBadge.className = `note ${state.bevel === 'single' && state.bite === '0.10' ? 'verified' : 'warn'}`;
  el.verificationBadge.textContent = state.bevel === 'single' && state.bite === '0.10'
    ? 'Physically verified: A1 Mini, 0.4 mm nozzle, PLA, 0.08 mm — sharpens 2.0 mm lead to ~0.3 mm'
    : 'Untested — CAD/mesh check only';
}

async function rebuild() {
  if (!wasm) return;

  const cleanText = state.variant === 'standard' ? state.text.trim() : '';
  const [font, base] = await Promise.all([
    state.variant === 'standard' ? ensureFont(state.fontKey) : Promise.resolve(null),
    ensureBaseManifold(state.variant, state.bevel, state.bite),
  ]);

  if (state.variant === 'standard' && state.autoFit && cleanText.length > 0) {
    state.size = computeFittedSize(font, cleanText);
    el.sizeRange.value = state.size.toFixed(1);
  }
  el.sizeVal.textContent = `${state.size.toFixed(1)} mm`;
  el.depthVal.textContent = `${state.depth.toFixed(2)} mm`;
  updateWallReadout();

  const t0 = performance.now();
  el.downloadStlBtn.disabled = true;
  el.meshStatus.className = 'status-box';
  el.meshStatus.textContent = 'Validating manifold mesh…';

  let fitWarn = '';
  let nextManifold = null;

  try {
    if (state.variant === 'micro' || cleanText.length === 0) {
      nextManifold = base;
    } else {
      const path = font.getPath(cleanText, 0, 0, state.size);
      const bb = path.getBoundingBox();
      const polys = pathToPolygons(path, 10);
      if (polys.length === 0) {
        nextManifold = base;
        fitWarn = 'No printable glyph outlines found for the entered characters.';
      } else {
        const w = bb.x2 - bb.x1;
        const h = bb.y2 - bb.y1;
        const span = state.orientation === 'horizontal' ? w : h;
        const along = state.orientation === 'horizontal' ? h : w;
        const faces = state.face === 'both' ? ['spine', 'side'] : [state.face];
        const maxSpan = Math.min(...faces.map((f) => FACE_BOUNDS[f].u));
        const maxAlong = Math.min(...faces.map((f) => FACE_BOUNDS[f].v));
        if (span > maxSpan + 0.1 || along > maxAlong + 0.1) {
          fitWarn = `Text footprint (${span.toFixed(1)}×${along.toFixed(1)} mm) exceeds the flat face (${maxSpan.toFixed(1)}×${maxAlong.toFixed(1)} mm). Enable Auto-fit or shorten text.`;
        }

        const isCut = state.style === 'engrave';
        const solids = faces.map((f) =>
          buildTextManifoldForFace(polys, bb, state.depth, isCut, f, state.orientation)
        );
        let textUnion = solids.length === 1 ? solids[0] : wasm.Manifold.union(solids);
        if (solids.length > 1) solids.forEach((s) => s.delete());

        nextManifold = isCut
          ? wasm.Manifold.difference(base, textUnion)
          : wasm.Manifold.union(base, textUnion);
        textUnion.delete();
      }
    }

    assertManifoldOk(nextManifold, 'Boolean operation');

    const oldManifold = currentManifold;
    currentManifold = nextManifold;
    if (oldManifold && !Object.values(baseManifolds).includes(oldManifold)) {
      oldManifold.delete();
    }

    const geom = manifoldToBufferGeometry(currentManifold);
    if (currentMeshObject) {
      currentMeshObject.geometry.dispose();
      currentMeshObject.geometry = geom;
    } else {
      currentMeshObject = new THREE.Mesh(geom, bodyMat);
      scene.add(currentMeshObject);
    }

    const mesh = currentManifold.getMesh();
    currentTriCount = mesh.triVerts.length / 3;
    currentVolume = currentManifold.volume();
    const dt = Math.round(performance.now() - t0);

    el.meshStatus.className = 'status-box ok';
    el.meshStatus.innerHTML = `<strong>Manifold mesh</strong> · ${currentTriCount.toLocaleString()} tris · ${currentVolume.toFixed(0)} mm³ · ${dt} ms`;
    el.downloadStlBtn.disabled = false;

    const blankWall = computeBlankMinScrewWall(state.bevel, parseFloat(state.bite));
    if (fitWarn) {
      el.fitNote.className = 'note warn';
      el.fitNote.textContent = fitWarn;
    } else if (state.variant === 'standard' && (blankWall < 2.50 || (state.face !== 'side' && state.style === 'engrave' && blankWall - state.depth < 1.85))) {
      el.fitNote.className = 'note warn';
      el.fitNote.textContent = `Thin rear wall behind M2 screw pilot: ${blankWall.toFixed(2)} mm blank / ${(blankWall - (state.face !== 'side' && state.style === 'engrave' ? state.depth : 0)).toFixed(2)} mm with text. Prefer bite ≤ 0.10 mm, Side (-Y), or Raised.`;
    } else {
      el.fitNote.className = 'note';
      el.fitNote.textContent = 'Models, fonts, and the WASM engine load from this site; no geometry or text is sent to a backend.';
    }
  } catch (err) {
    console.error(err);
    el.meshStatus.className = 'status-box err';
    el.meshStatus.textContent = `Error: ${err.message}`;
  }
}

function scheduleRebuild() {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(rebuild, 110);
}

function wireSegmented(id, key) {
  const wrap = document.getElementById(id);
  wrap.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-val]');
    if (!btn) return;
    wrap.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state[key] = btn.dataset.val;
    if (key === 'bevel' || key === 'bite') updateVariantControls();
    if (key === 'face') {
      if (state.face === 'side') setCameraView('side');
      else setCameraView('spine');
    }
    scheduleRebuild();
  });
}

el.variant.addEventListener('change', () => {
  state.variant = el.variant.value;
  updateVariantControls();
  setCameraView('iso');
  updateWallReadout();
  scheduleRebuild();
});

wireSegmented('bevelSeg', 'bevel');
wireSegmented('biteSeg', 'bite');
wireSegmented('styleSeg', 'style');
wireSegmented('faceSeg', 'face');
wireSegmented('orientSeg', 'orientation');

el.text.addEventListener('input', () => {
  state.text = el.text.value;
  scheduleRebuild();
});

el.resetBtn.addEventListener('click', () => {
  state.text = 'Shivansh';
  state.autoFit = true;
  state.depth = 0.6;
  el.text.value = 'Shivansh';
  el.autoFit.checked = true;
  el.sizeRange.disabled = true;
  el.depthRange.value = '0.6';
  scheduleRebuild();
});

el.fontSelect.addEventListener('change', () => {
  state.fontKey = el.fontSelect.value;
  scheduleRebuild();
});

el.autoFit.addEventListener('change', () => {
  state.autoFit = el.autoFit.checked;
  el.sizeRange.disabled = state.autoFit;
  scheduleRebuild();
});

el.sizeRange.addEventListener('input', () => {
  state.size = parseFloat(el.sizeRange.value);
  el.sizeVal.textContent = `${state.size.toFixed(1)} mm`;
  scheduleRebuild();
});

el.depthRange.addEventListener('input', () => {
  state.depth = parseFloat(el.depthRange.value);
  el.depthVal.textContent = `${state.depth.toFixed(2)} mm`;
  updateWallReadout();
  scheduleRebuild();
});

document.querySelectorAll('.cam-bar button[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraView(btn.dataset.cam));
});

function slugify(s) {
  return (s || 'blank').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'blank';
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

el.downloadStlBtn.addEventListener('click', () => {
  if (!currentManifold) return;
  const buf = manifoldToBinaryStl(currentManifold);
  const name = state.variant === 'micro'
    ? `lead_sharpener_2mm_v3.1_micro_${state.bevel}_bite${state.bite.replace('.', '')}_spine_down.stl`
    : `lead_sharpener_2mm_${slugify(state.text)}_${state.bevel}_bite${state.bite.replace('.', '')}_${state.style}.stl`;
  triggerDownload(new Blob([buf], { type: 'application/octet-stream' }), name);
});

el.downloadScadBtn.addEventListener('click', async () => {
  const sourcePath = state.variant === 'micro'
    ? '../lead_sharpener_v3_micro.scad'
    : './lead_sharpener_v2_vertical.scad';
  const resp = await fetch(sourcePath);
  if (!resp.ok) throw new Error(`Failed to load ${sourcePath}`);
  let scad = await resp.text();
  if (state.variant === 'micro') {
    scad = scad
      .replace(/bevel\s*=\s*"[^"]*";/, `bevel             = "${state.bevel}";`)
      .replace(/bite\s*=\s*[0-9.]+;/, `bite              = ${state.bite};`);
    triggerDownload(new Blob([scad], { type: 'text/plain;charset=utf-8' }), 'lead_sharpener_v3_micro.scad');
    return;
  }

  const escText = state.text.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const fontScad = FONT_DEFS[state.fontKey].scad;
  const scadSize = state.size / 1.36; // Convert OpenType em-size to OpenSCAD text() size
  scad = scad
    .replace(/bevel\s*=\s*"[^"]*";/, `bevel           = "${state.bevel}";`)
    .replace(/bite\s*=\s*[0-9.]+;/, `bite            = ${state.bite};`)
    .replace(/label_text\s*=\s*"[^"]*";/, `label_text        = "${escText}";`)
    .replace(/label_font\s*=\s*"[^"]*";/, `label_font        = "${fontScad}";`)
    .replace(/label_size\s*=\s*[0-9.]+;/, `label_size        = ${scadSize.toFixed(2)};`)
    .replace(/label_depth\s*=\s*[0-9.]+;/, `label_depth       = ${state.depth.toFixed(2)};`)
    .replace(/label_style\s*=\s*"[^"]*";/, `label_style       = "${state.style}";`)
    .replace(/label_face\s*=\s*"[^"]*";/, `label_face        = "${state.face}";`)
    .replace(/label_orientation\s*=\s*"[^"]*";/, `label_orientation = "${state.orientation}";`);
  triggerDownload(new Blob([scad], { type: 'text/plain;charset=utf-8' }), `lead_sharpener_${slugify(state.text)}.scad`);
});

async function init() {
  try {
    wasm = await Module({ locateFile: () => './vendor/manifold.wasm' });
    wasm.setup();

    await Promise.all([
      ensureBaseManifold(state.variant, state.bevel, state.bite),
      ensureFont('sans'),
    ]);

    updateVariantControls();
    updateWallReadout();
    await rebuild();
  } catch (err) {
    console.error(err);
    el.meshStatus.className = 'status-box err';
    el.meshStatus.textContent = `Init failed: ${err.message}`;
  }
}

init();
