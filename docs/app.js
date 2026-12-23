import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import opentype from './vendor/opentype.module.js';
import Module from './vendor/manifold.js';

const BODY_X = 18.0;
const BODY_Y = 20.0;
const BODY_H = 28.0;
const CORNER_R = 3.5;

const MICRO_BODY_H = 26.0;
const MICRO_X_MIN = -8.0;
const MICRO_X_MAX = 3.5;
const MICRO_Y_MIN = -4.0;
const MICRO_Y_MAX = 8.0;
const MICRO_CORNER_R = 2.0;
// Spine-down maps sharpener_v3() (x, y, z) -> (26 - z, y, x + 8).
const MICRO_CENTER_X = MICRO_BODY_H / 2; // 13.0
const MICRO_CENTER_Z = ((MICRO_X_MIN + MICRO_CORNER_R) + (MICRO_X_MAX - MICRO_CORNER_R)) / 2 - MICRO_X_MIN; // 5.75
const MICRO_SIDE_WALL = 1.50; // y = -4.0 to shaving slot (-2.5)
const MICRO_BACK_WALL = 1.60; // y = +8.0 to blade pocket (+6.4)

const FACE_BOUNDS = {
  spine:      { u: BODY_Y - 2 * CORNER_R - 1.6, v: BODY_H - 4.0, label: 'Spine (-X, 13×28 mm)' },
  side:       { u: BODY_X - 2 * CORNER_R - 1.6, v: BODY_H - 4.0, label: 'Side (-Y, 11×28 mm)' },
  micro_side: { u: MICRO_BODY_H - 4.0, v: (MICRO_X_MAX - MICRO_X_MIN) - 2 * MICRO_CORNER_R - 1.5, label: 'Side (-Y, 22×7.5 mm)' },
  micro_back: { u: MICRO_BODY_H - 4.0, v: (MICRO_X_MAX - MICRO_X_MIN) - 2 * MICRO_CORNER_R - 1.5, label: 'Back (+Y, 22×7.5 mm)' },
};

function isMicroVariant(variant = state.variant) {
  return variant === 'micro' || variant === 'micro_labelled' || variant === 'micro_v33';
}

function isMicroEngraved(variant = state.variant) {
  return variant === 'micro_labelled' || variant === 'micro_v33';
}

function isLabelEnabled(variant = state.variant) {
  return variant === 'standard' || isMicroEngraved(variant);
}

const CONE_HALF_ANGLE_RAD = (10.0 * Math.PI) / 180.0;
const BLADE_ACTUAL_T = 0.60;

function computeEdgeDrop(bevel, bite) {
  return bite + (bevel === 'double' ? (BLADE_ACTUAL_T / 2) / Math.cos(CONE_HALF_ANGLE_RAD) : 0);
}

// Minimum solid wall behind the tilted M2 screw pilot rim, before any spine label cut.
function computeBlankMinScrewWall(bevel, bite) {
  const drop = computeEdgeDrop(bevel, bite);
  const micro = isMicroVariant();
  const guideBoreD = micro ? 2.55 : 2.35;
  const rearBoundary = micro ? Math.abs(MICRO_X_MIN) : BODY_X / 2;
  const holeFromEnd = state.variant === 'micro_v33' ? 11.60 : 11.25;
  const x0 = guideBoreD / 2 - drop;
  const pxCenter = x0 - 5.2 * Math.cos(CONE_HALF_ANGLE_RAD) - (holeFromEnd - 0.3) * Math.sin(CONE_HALF_ANGLE_RAD);
  const pxMin = pxCenter - (1.55 / 2) * Math.sin(CONE_HALF_ANGLE_RAD);
  return rearBoundary + pxMin;
}

function getModelFrame() {
  return isMicroVariant()
    ? { center: [MICRO_CENTER_X, 2, MICRO_CENTER_Z] }
    : { center: [0, 0, BODY_H / 2] };
}

const FONT_DEFS = {
  sans:   { file: './fonts/LiberationSans-Bold.ttf',       scad: 'Liberation Sans:style=Bold' },
  narrow: { file: './fonts/LiberationSansNarrow-Bold.ttf', scad: 'Liberation Sans Narrow:style=Bold' },
  mono:   { file: './fonts/LiberationMono-Bold.ttf',       scad: 'Liberation Mono:style=Bold' },
};

const state = {
  variant: 'micro_v33',
  text: 'Shivansh',
  bevel: 'single',
  bite: '0.10',
  style: 'engrave',
  face: 'side',
  orientation: 'horizontal',
  fontKey: 'sans',
  autoFit: true,
  size: 4.0,
  depth: 0.5,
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
  microSpecs: document.getElementById('microSpecs'),
  microLabelNote: document.getElementById('microLabelNote'),
  verificationBadge: document.getElementById('verificationBadge'),
  labelControls: document.getElementById('labelControls'),
  styleSeg: document.getElementById('styleSeg'),
  faceSeg: document.getElementById('faceSeg'),
  orientSeg: document.getElementById('orientSeg'),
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
controls.minDistance = 16;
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
  if (isMicroVariant()) {
    controls.target.set(cx, cy, cz);
    if (view === 'side') {
      camera.position.set(cx, -40, cz + 5);
    } else if (view === 'back') {
      camera.position.set(cx, 44, cz + 5);
    } else if (view === 'spine') {
      camera.position.set(cx - 10, -20, -26);
    } else if (view === 'blade') {
      camera.position.set(cx + 22, 16, cz + 30);
    } else {
      camera.position.set(cx + 24, -30, cz + 18);
    }
  } else {
    controls.target.set(cx, cy, cz);
    if (view === 'spine') {
      camera.position.set(cx - 54, cy - 22, cz + 4);
    } else if (view === 'side') {
      camera.position.set(cx - 18, cy - 56, cz + 4);
    } else if (view === 'back') {
      camera.position.set(cx - 18, cy + 56, cz + 4);
    } else if (view === 'blade') {
      camera.position.set(cx + 52, cy + 26, cz + 16);
    } else {
      camera.position.set(cx - 46, cy - 42, cz + 22);
    }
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
setCameraView('side');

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

function getActiveFaceKeys() {
  if (isMicroVariant()) {
    return state.face === 'both' ? ['micro_side', 'micro_back'] : [state.face === 'back' ? 'micro_back' : 'micro_side'];
  }
  return state.face === 'both' ? ['spine', 'side'] : [state.face];
}

function computeFittedSize(font, text) {
  const ref = measureTextBounds(font, text, 10);
  if (ref.w <= 0 || ref.h <= 0) return isMicroVariant() ? 4.0 : 5.2;

  const faces = getActiveFaceKeys();
  const minU = Math.min(...faces.map((f) => FACE_BOUNDS[f].u));
  const minV = Math.min(...faces.map((f) => FACE_BOUNDS[f].v));
  const isVert = state.orientation !== 'horizontal';

  // When vertical, text width maps to face height (v) and letter height maps to face width (u).
  const maxW = isVert ? minV : minU;
  const maxH = isVert ? minU : minV;
  const fitted = 10 * Math.min(maxW / ref.w, maxH / ref.h);
  const maxCap = isMicroVariant() ? 5.6 : 8.0; // cap near v3.2 default (~4.0 OpenSCAD / ~5.5 em)
  return Math.max(1.5, Math.min(maxCap, Math.floor(fitted * 10) / 10));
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

  // Match OpenSCAD placements:
  //   v2.3 spine (-X): translate([-BODY_X/2, 0, BODY_H/2]) rotate([90, 0, -90])
  //   v2.3 side  (-Y): translate([0, -BODY_Y/2, BODY_H/2]) rotate([90, 0, 0])
  //   v3.2 spine_down side (-Y): translate([13.0, -4.0, 5.75]) rotate([90, 0, 0])
  //   v3.2 spine_down back (+Y): translate([13.0,  8.0, 5.75]) rotate([90, 0, 180])
  let t2;
  let t3;
  if (face === 'spine') {
    t2 = t1.rotate([90, 0, -90]);
    t3 = t2.translate([-BODY_X / 2, 0, BODY_H / 2]);
  } else if (face === 'side') {
    t2 = t1.rotate([90, 0, 0]);
    t3 = t2.translate([0, -BODY_Y / 2, BODY_H / 2]);
  } else if (face === 'micro_side') {
    t2 = t1.rotate([90, 0, 0]);
    t3 = t2.translate([MICRO_CENTER_X, MICRO_Y_MIN, MICRO_CENTER_Z]);
  } else {
    t2 = t1.rotate([90, 0, 180]);
    t3 = t2.translate([MICRO_CENTER_X, MICRO_Y_MAX, MICRO_CENTER_Z]);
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
  if (variant === 'micro_v33') return `micro_v33_${config}`;
  return isMicroVariant(variant) ? `micro_${config}` : config;
}

async function ensureBaseManifold(variant, bevel, biteStr) {
  const key = baseKey(variant, bevel, biteStr);
  if (baseManifolds[key]) return baseManifolds[key];
  let url = `./models/base_${key}.stl`;
  if (variant === 'micro_v33') url = `./models/v3_3/${key}.stl`;
  else if (isMicroVariant(variant)) url = `./models/v3_micro/${key}.stl`;
  const buf = await fetch(url).then((r) => {
    if (!r.ok) throw new Error(`Failed to load ${url}`);
    return r.arrayBuffer();
  });
  const m = parseBinaryStlToManifold(buf);
  baseManifolds[key] = m;
  return m;
}

function getMicroLabelBackingWall() {
  if (state.face === 'back') return MICRO_BACK_WALL;
  return MICRO_SIDE_WALL; // 'side' or 'both' (shaving slot on -Y is thinner: 1.50 vs 1.60 mm)
}

function updateWallReadout() {
  const biteNum = parseFloat(state.bite);
  const drop = computeEdgeDrop(state.bevel, biteNum);
  el.dropVal.textContent = `drop: ${drop.toFixed(3)} mm`;
  const micro = isMicroVariant();
  const baseWall = computeBlankMinScrewWall(state.bevel, biteNum);
  const usesSpine = state.variant === 'standard' && (state.face === 'spine' || state.face === 'both');
  const textActive = isLabelEnabled() && state.text.trim().length > 0;
  const spineCut = textActive && usesSpine && state.style === 'engrave' ? state.depth : 0;
  const minWall = baseWall - spineCut;
  const microLabelWall = isMicroEngraved() && textActive
    ? getMicroLabelBackingWall() - state.depth
    : null;
  const warn = (state.variant === 'standard' && (baseWall < 2.50 || minWall < 1.85))
    || (microLabelWall !== null && microLabelWall < 0.80);
  el.wallStatus.className = `status-box ${warn ? 'warn' : 'ok'}`;
  const wallPrecision = micro ? 3 : 2;
  if (isMicroEngraved() && textActive) {
    el.wallStatus.innerHTML = `Min pilot rim wall: <strong>${minWall.toFixed(wallPrecision)} mm</strong> · label wall: <strong>${microLabelWall.toFixed(2)} mm</strong>`;
  } else {
    el.wallStatus.innerHTML = `Min ${micro ? 'pilot rim' : 'screw'} wall: <strong>${minWall.toFixed(wallPrecision)} mm</strong>${usesSpine && textActive && state.style === 'engrave' ? ` (−${state.depth.toFixed(2)} engrave)` : ' (blank)'}`;
  }
}

function syncSegmentedActive(container, val) {
  container.querySelectorAll('button[data-val]').forEach((b) => {
    b.classList.toggle('active', b.dataset.val === val);
  });
}

function updateFaceButtonsForVariant() {
  const buttons = el.faceSeg.querySelectorAll('button');
  if (isMicroVariant()) {
    buttons[0].dataset.val = 'side';
    buttons[0].textContent = 'Side (-Y)';
    buttons[1].dataset.val = 'back';
    buttons[1].textContent = 'Back (+Y)';
    buttons[2].dataset.val = 'both';
    buttons[2].textContent = 'Both';
  } else {
    buttons[0].dataset.val = 'spine';
    buttons[0].textContent = 'Spine (-X)';
    buttons[1].dataset.val = 'side';
    buttons[1].textContent = 'Side (-Y)';
    buttons[2].dataset.val = 'both';
    buttons[2].textContent = 'Both';
  }
  syncSegmentedActive(el.faceSeg, state.face);
}

function updateVariantControls() {
  const micro = isMicroVariant();
  const microV33 = state.variant === 'micro_v33';
  const microLabelled = state.variant === 'micro_labelled';
  const microEngraved = isMicroEngraved();
  const labelsOn = isLabelEnabled();

  el.labelControls.hidden = !labelsOn;
  el.labelControls.querySelectorAll('input, select, button').forEach((control) => {
    control.disabled = !labelsOn || (control === el.sizeRange && state.autoFit);
  });

  if (microEngraved) {
    // v3.2/v3.3 SCAD support recessed engraving along the horizontal 26 mm body only.
    el.styleSeg.querySelector('button[data-val="emboss"]').disabled = true;
    el.orientSeg.querySelector('button[data-val="vertical_up"]').disabled = true;
    el.orientSeg.querySelector('button[data-val="vertical_down"]').disabled = true;
  }
  syncSegmentedActive(el.styleSeg, state.style);
  syncSegmentedActive(el.orientSeg, state.orientation);
  updateFaceButtonsForVariant();

  el.standardStatus.hidden = micro;
  document.getElementById('standardSpecs').hidden = micro;
  el.microDetails.hidden = !micro;

  if (microV33) {
    el.editionBadge.textContent = 'v3.3 Micro · CAD/mesh checked';
    el.microSpecs.innerHTML = '<strong>v3.3 Micro specifications:</strong><br />'
      + 'Print box: 26.0 × 12.0 × 11.5 mm (spine-down)<br />'
      + '<code>guide_bore_d = 2.55 mm</code> · Exit channel: 1.10 mm<br />'
      + 'Screw hole: <code>hole_from_end = 11.60 mm</code> (+0.35 mm) · Counterbore: <code>2.2 × 0.5 mm</code><br />'
      + 'Recessed label band: 22.0 × 7.5 mm flat on Side (-Y) / Back (+Y)<br />'
      + '~2.5 g PLA · 0.08 mm layer · 0% supports · 3 mm brim';
    el.microLabelNote.className = 'note';
    el.microLabelNote.textContent = 'Check your v3.2 print first: the screw must touch the blade-hole edge nearest the entry funnel (if nearest the dust exit, set hole_from_end = 10.90). Print screw_test_coupon.stl (1/2/3 dots = 2.1/2.2/2.3 mm) first; rear wall behind pilot is 1.96 mm (single, bite=0.10).';
  } else if (microLabelled) {
    el.editionBadge.textContent = 'v3.2 Micro Labelled · CAD/mesh checked';
    el.microSpecs.innerHTML = '<strong>v3.2 Micro Labelled specifications:</strong><br />'
      + 'Print box: 26.0 × 12.0 × 11.5 mm (spine-down)<br />'
      + '<code>guide_bore_d = 2.55 mm</code> · Exit channel: 1.10 mm<br />'
      + 'Recessed label band: 22.0 × 7.5 mm flat on Side (-Y) / Back (+Y)<br />'
      + '~2.5 g PLA · 0.08 mm layer · 0% supports · 3 mm brim';
    el.microLabelNote.className = 'note';
    el.microLabelNote.textContent = 'Engraving cuts into Side (-Y) / Back (+Y), keeping the -X bed spine flat and preserving the 2.018 mm M2 pilot rim wall (1.00 mm wall behind -Y / 1.10 mm behind +Y at 0.50 mm depth).';
  } else if (micro) {
    el.editionBadge.textContent = 'v3.1 Micro · Verified base (no label)';
    el.microSpecs.innerHTML = '<strong>v3.1 Micro specifications:</strong><br />'
      + 'Print box: 26.0 × 12.0 × 11.5 mm (spine-down)<br />'
      + '<code>guide_bore_d = 2.55 mm</code> · Exit channel: 1.10 mm<br />'
      + '~2.5 g PLA · 0.08 mm layer · 0% supports · 3 mm brim';
    el.microLabelNote.className = 'note warn';
    el.microLabelNote.textContent = 'Name engraving is disabled on v3.1 Micro (unlabelled verified print). Switch to v3.3 Micro or v3.2 Micro Labelled above for custom recessed Side (-Y) / Back (+Y) text.';
  } else {
    el.editionBadge.textContent = 'v2.3 Standard · CAD-checked mesh';
  }

  const verifiedBase = state.bevel === 'single' && state.bite === '0.10';
  el.verificationBadge.className = `note ${verifiedBase ? 'verified' : 'warn'}`;
  if (microV33) {
    el.verificationBadge.textContent = verifiedBase
      ? 'Base v3.1 geometry physically verified (A1 Mini, PLA, 0.08 mm). v3.3 screw centering (+0.35 mm), 2.2 × 0.5 mm counterbore, and label: CAD/mesh checked (unprinted).'
      : 'Untested — CAD/mesh check only';
  } else if (microLabelled) {
    el.verificationBadge.textContent = verifiedBase
      ? 'Base v3.1 geometry physically verified (A1 Mini, PLA, 0.08 mm — sharpens 2.0 mm lead to ~0.3 mm). v3.2 recessed label: CAD/mesh checked (labelled print untested).'
      : 'Untested — CAD/mesh check only';
  } else {
    el.verificationBadge.textContent = verifiedBase
      ? 'Physically verified: A1 Mini, 0.4 mm nozzle, PLA, 0.08 mm — sharpens 2.0 mm lead to ~0.3 mm'
      : 'Untested — CAD/mesh check only';
  }
}

async function rebuild() {
  if (!wasm) return;

  const labelsOn = isLabelEnabled();
  const cleanText = labelsOn ? state.text.trim() : '';
  const [font, base] = await Promise.all([
    labelsOn ? ensureFont(state.fontKey) : Promise.resolve(null),
    ensureBaseManifold(state.variant, state.bevel, state.bite),
  ]);

  if (labelsOn && state.autoFit && cleanText.length > 0) {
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
    if (!labelsOn || cleanText.length === 0) {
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
        const faces = getActiveFaceKeys();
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
    } else if (isMicroEngraved() && cleanText.length > 0 && getMicroLabelBackingWall() - state.depth < 0.80) {
      const backing = getMicroLabelBackingWall();
      el.fitNote.className = 'note warn';
      el.fitNote.textContent = `Thin wall behind label (${(backing - state.depth).toFixed(2)} mm left on ${state.face === 'back' ? 'Back (+Y)' : 'Side (-Y)'}). Prefer depth ≤ 0.50 mm (recommended default).`;
    } else if (isMicroEngraved() && state.face === 'both') {
      el.fitNote.className = 'note';
      el.fitNote.textContent = `STL includes engraved text on both Side (-Y) and Back (+Y). Note: downloadable ${state.variant === 'micro_v33' ? 'v3.3' : 'v3.2'} .scad supports one face at a time and defaults to "side".`;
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
      if (isMicroVariant()) {
        setCameraView(state.face === 'back' ? 'back' : 'side');
      } else {
        setCameraView(state.face === 'side' ? 'side' : 'spine');
      }
    }
    scheduleRebuild();
  });
}

el.variant.addEventListener('change', () => {
  state.variant = el.variant.value;
  if (isMicroEngraved()) {
    state.style = 'engrave';
    state.orientation = 'horizontal';
    if (state.face === 'spine') state.face = 'side';
    state.depth = 0.5;
    el.depthRange.value = '0.5';
  } else if (state.variant === 'standard') {
    if (state.face === 'back') state.face = 'spine';
    state.orientation = 'vertical_up';
    state.depth = 0.6;
    el.depthRange.value = '0.6';
  }
  updateVariantControls();
  if (isMicroEngraved()) {
    setCameraView(state.face === 'back' ? 'back' : 'side');
  } else if (state.variant === 'micro') {
    setCameraView('iso');
  } else {
    setCameraView(state.face === 'side' ? 'side' : 'spine');
  }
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
  const defaultDepth = isMicroEngraved() ? 0.5 : 0.6;
  state.text = 'Shivansh';
  state.autoFit = true;
  state.depth = defaultDepth;
  el.text.value = 'Shivansh';
  el.autoFit.checked = true;
  el.sizeRange.disabled = true;
  el.depthRange.value = String(defaultDepth);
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
  let name;
  if (isMicroEngraved()) {
    const ver = state.variant === 'micro_v33' ? 'v3.3' : 'v3.2';
    const faceTag = state.face === 'both' ? 'side_back' : state.face;
    name = `lead_sharpener_2mm_${ver}_micro_${slugify(state.text)}_${state.bevel}_bite${state.bite.replace('.', '')}_${faceTag}_spine_down.stl`;
  } else if (state.variant === 'micro') {
    name = `lead_sharpener_2mm_v3.1_micro_${state.bevel}_bite${state.bite.replace('.', '')}_spine_down.stl`;
  } else {
    name = `lead_sharpener_2mm_${slugify(state.text)}_${state.bevel}_bite${state.bite.replace('.', '')}_${state.style}.stl`;
  }
  triggerDownload(new Blob([buf], { type: 'application/octet-stream' }), name);
});

el.downloadScadBtn.addEventListener('click', async () => {
  let sourcePath = './lead_sharpener_v2_vertical.scad';
  if (state.variant === 'micro_v33') sourcePath = './lead_sharpener_v3.3.scad';
  else if (state.variant === 'micro_labelled') sourcePath = './lead_sharpener_v3.2.scad';
  else if (state.variant === 'micro') sourcePath = './lead_sharpener_v3_micro.scad';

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

  if (isMicroEngraved()) {
    const ver = state.variant === 'micro_v33' ? 'v3.3' : 'v3.2';
    const faceForScad = state.face === 'back' ? 'back' : 'side';
    const isAllCaps = state.text.trim().length > 0 && state.text.trim() === state.text.trim().toUpperCase() && /[A-Z]/.test(state.text);
    scad = scad
      .replace(/bevel\s*=\s*"[^"]*";/, `bevel             = "${state.bevel}";`)
      .replace(/bite\s*=\s*[0-9.]+;/, `bite              = ${state.bite};`)
      .replace(/label_text\s*=\s*"[^"]*";/, `label_text        = "${escText}";`)
      .replace(/label_font\s*=\s*"[^"]*";/, `label_font        = "${fontScad}";`)
      .replace(/label_size\s*=\s*[0-9.]+;/, `label_size        = ${scadSize.toFixed(2)};`)
      .replace(/label_depth\s*=\s*[0-9.]+;/, `label_depth       = ${state.depth.toFixed(2)};`)
      .replace(/label_face\s*=\s*"[^"]*";/, `label_face        = "${faceForScad}";`)
      .replace(/label_width_k\s*=\s*[0-9.]+;/, `label_width_k     = ${isAllCaps ? '0.95' : '0.80'};`);
    triggerDownload(new Blob([scad], { type: 'text/plain;charset=utf-8' }), `lead_sharpener_${ver}_${slugify(state.text)}.scad`);
    return;
  }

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
