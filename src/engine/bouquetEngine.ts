// Complete TypeScript + Canvas port of the 3D ASCII Lily Bouquet & Blue Morpho Butterfly engine

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3.0 - Math.sqrt(5.0));

export const LOOP_SECONDS = 11.0;
export const INTRO_SECONDS = 4.0;
const INTRO_FLIGHT = 0.22;
const INTRO_DOT_SIZE = 2.6;
const INTRO_TURNS = 1.3;
const INTRO_GLOW = 0.14;
const BLOOM_START = 0.52;
const BLOOM_END = 1.0;

const START_ANGLE = 30.0;
const SEED = 4;

const LILY_RINGS: Array<[number, number, number]> = [
  [3, 27.0, 30.0],
  [6, 70.0, 0.0],
];
const LILY_LENGTH = 1.22;
const PETAL_WIDTH = 0.33;
const SEPAL_WIDTH = 0.22;
const DEW_PER_PETAL = 4;
const ROSE_SIZE = 0.43;
const ROSE_CREAM_RATIO = 0.4;
const LEAF_COUNT = 26;
const BREATH = 0.05;

const BUTTERFLY_SPAN = 1.35;
const BUTTERFLY_FLAPS = 30;

const CLOSEUP_LILY = 1;
const CLOSEUP_ZOOM = 2.3;
const CLOSEUP_TIMES: [number, number, number, number] = [0.16, 0.42, 0.62, 0.88];
const CLOSEUP_SLOWDOWN = 0.62;

const CAMERA_TILT = 30.0;
const CAMERA_DISTANCE = 17.0;
const VIEW_WIDTH = 6.7;
const CENTER_HEIGHT = 1.05;

const CHAR_SIZE = 10;
const LINE_HEIGHT = 0.95;
const CELL_FILL = 0.56;
const BRIGHTNESS = 1.24;
const OUTLINE = 0.55;
const PAPER_GRAIN = 1.35;

type RGB = [number, number, number];
const LILY_WHITE: RGB = [255, 242, 248];
const LILY_PINK: RGB = [250, 98, 168];
const LILY_DEEP: RGB = [214, 14, 100];
const LILY_SPOT: RGB = [122, 0, 44];
const LILY_THROAT: RGB = [190, 216, 84];
const PETAL_SHADOW: RGB = [236, 128, 184];
const FILAMENT_COLOR: RGB = [224, 226, 172];
const ANTHER_COLOR: RGB = [164, 60, 16];
const STIGMA_COLOR: RGB = [150, 70, 110];
const ROSE_PINK: RGB = [244, 150, 150];
const ROSE_PINK_DARK: RGB = [128, 34, 52];
const ROSE_CREAM: RGB = [250, 230, 188];
const ROSE_CREAM_DARK: RGB = [146, 98, 56];
const LEAF_LIGHT: RGB = [104, 158, 74];
const LEAF_DARK: RGB = [16, 46, 26];
const PAPER_LIGHT: RGB = [246, 164, 184];
const PAPER_DARK: RGB = [150, 62, 92];
const RIBBON_LIGHT: RGB = [255, 236, 226];
const RIBBON_DARK: RGB = [176, 120, 124];
const MORPHO_LIGHT: RGB = [120, 222, 255];
const MORPHO_BLUE: RGB = [26, 120, 246];
const MORPHO_EDGE: RGB = [22, 34, 84];
const DUST_COLOR: RGB = [150, 226, 255];

const EMPTY_M = 0;
const LILY_M = 1;
const STAMEN_M = 2;
const ROSE_M = 3;
const LEAF_M = 4;
const PAPER_M = 5;
const RIBBON_M = 6;
const WING_M = 7;
const DEW_M = 8;

const TOKENS: ReadonlyArray<[string, string, string]> = [
  [' ', ' ', ' '],
  ['~;', 'lily()', 'bloom{}lily()'],
  ['i;', 'ij', '01'],
  ['(;)', 'rose()', 'rose(){}'],
  [';,', 'leaf;', 'leaf()'],
  [':;', 'wrap=', 'paper[]='],
  ['=-', 'bow()', 'ribbon[]'],
  ['\\/', 'fly()', 'morpho{}'],
  ['o', 'o', '@'],
];

const SHINE_BY_MAT = new Float32Array([0, 0.13, 0.25, 0.04, 0.12, 0.1, 0.38, 0.3, 0.2]);
const AMBIENT_BY_MAT = new Float32Array([0, 0.5, 0.54, 0.46, 0.38, 0.6, 0.58, 0.66, 0.62]);

const DOME_CENTER: RGB = [0.0, -0.45, 0.0];
const KEY_LIGHT = norm3([-0.5, 0.68, 0.54]);
const RIM_LIGHT = norm3([0.8, 0.35, 0.1]);

function norm3(v: RGB): RGB {
  const len = Math.hypot(v[0], v[1], v[2]) || 1e-9;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function cross3(a: RGB, b: RGB): RGB {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a: RGB, b: RGB): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(lo: number, hi: number, x: number): number {
  const t = clamp((x - lo) / (hi - lo), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

function mixRGB(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function interp1D(x: number, xs: ReadonlyArray<number>, ys: ReadonlyArray<number>): number {
  if (x <= xs[0]) return ys[0];
  const last = xs.length - 1;
  if (x >= xs[last]) return ys[last];
  for (let i = 0; i < last; i++) {
    if (x <= xs[i + 1]) {
      const f = (x - xs[i]) / (xs[i + 1] - xs[i] || 1e-9);
      return ys[i] + (ys[i + 1] - ys[i]) * f;
    }
  }
  return ys[last];
}

function linspace(start: number, stop: number, count: number, endpoint = true): number[] {
  if (count <= 0) return [];
  if (count === 1) return [start];
  const div = endpoint ? count - 1 : count;
  const step = (stop - start) / div;
  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) out[i] = start + i * step;
  return out;
}

class RNG {
  private state: number;
  private hasSpare = false;
  private spare = 0;

  constructor(seed: number) {
    this.state = (seed >>> 0) || 1;
  }

  random(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  uniform(lo: number, hi: number): number {
    return lo + (hi - lo) * this.random();
  }

  normal(mean = 0, std = 1): number {
    if (this.hasSpare) {
      this.hasSpare = false;
      return mean + std * this.spare;
    }
    let u = 0;
    let v = 0;
    while (u === 0) u = this.random();
    while (v === 0) v = this.random();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    this.spare = mag * Math.sin(TAU * v);
    this.hasSpare = true;
    return mean + std * mag * Math.cos(TAU * v);
  }
}

function direction(polar: number, azimuth: number): RGB {
  return [
    Math.sin(polar) * Math.sin(azimuth),
    Math.cos(polar),
    Math.sin(polar) * Math.cos(azimuth),
  ];
}

// Returns 3 rows: row0, row1 (axis), row2
function flowerFrame(axis: RGB, spin: number): [RGB, RGB, RGB] {
  const ref: RGB = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const side = norm3(cross3(ref, axis));
  const other = cross3(side, axis);
  const c = Math.cos(spin);
  const s = Math.sin(spin);
  return [
    [c * side[0] + s * other[0], c * side[1] + s * other[1], c * side[2] + s * other[2]],
    axis,
    [c * other[0] - s * side[0], c * other[1] - s * side[1], c * other[2] - s * side[2]],
  ];
}

function applyFrame(local: RGB, f: [RGB, RGB, RGB]): RGB {
  return [
    local[0] * f[0][0] + local[1] * f[1][0] + local[2] * f[2][0],
    local[0] * f[0][1] + local[1] * f[1][1] + local[2] * f[2][1],
    local[0] * f[0][2] + local[1] * f[1][2] + local[2] * f[2][2],
  ];
}

function bezier(pts: [RGB, RGB, RGB, RGB], n: number): RGB[] {
  const out: RGB[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const mt = 1 - t;
    const w0 = mt * mt * mt;
    const w1 = 3 * t * mt * mt;
    const w2 = 3 * t * t * mt;
    const w3 = t * t * t;
    out[i] = [
      w0 * pts[0][0] + w1 * pts[1][0] + w2 * pts[2][0] + w3 * pts[3][0],
      w0 * pts[0][1] + w1 * pts[1][1] + w2 * pts[2][1] + w3 * pts[3][1],
      w0 * pts[0][2] + w1 * pts[1][2] + w2 * pts[2][2] + w3 * pts[3][2],
    ];
  }
  return out;
}

function pathLength(path: RGB[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(
      path[i][0] - path[i - 1][0],
      path[i][1] - path[i - 1][1],
      path[i][2] - path[i - 1][2]
    );
  }
  return total;
}

function resample(path: RGB[], n: number): RGB[] {
  const oldN = path.length;
  const out: RGB[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : (i / (n - 1)) * (oldN - 1);
    const idx = Math.min(Math.floor(u), oldN - 2);
    const f = u - idx;
    out[i] = [
      path[idx][0] + (path[idx + 1][0] - path[idx][0]) * f,
      path[idx][1] + (path[idx + 1][1] - path[idx][1]) * f,
      path[idx][2] + (path[idx + 1][2] - path[idx][2]) * f,
    ];
  }
  return out;
}

function sheetNormals(grid: RGB[][]): RGB[][] {
  const rows = grid.length;
  const cols = grid[0].length;
  const out: RGB[][] = Array.from({ length: rows }, () => new Array<RGB>(cols));
  for (let r = 0; r < rows; r++) {
    const r0 = Math.max(0, r - 1);
    const r1 = Math.min(rows - 1, r + 1);
    const drScale = r === 0 || r === rows - 1 ? 1 : 0.5;
    for (let c = 0; c < cols; c++) {
      const c0 = Math.max(0, c - 1);
      const c1 = Math.min(cols - 1, c + 1);
      const dcScale = c === 0 || c === cols - 1 ? 1 : 0.5;
      const dr: RGB = [
        (grid[r1][c][0] - grid[r0][c][0]) * drScale,
        (grid[r1][c][1] - grid[r0][c][1]) * drScale,
        (grid[r1][c][2] - grid[r0][c][2]) * drScale,
      ];
      const dc: RGB = [
        (grid[r][c1][0] - grid[r][c0][0]) * dcScale,
        (grid[r][c1][1] - grid[r][c0][1]) * dcScale,
        (grid[r][c1][2] - grid[r][c0][2]) * dcScale,
      ];
      out[r][c] = norm3(cross3(dr, dc));
    }
  }
  return out;
}

function tube(path: RGB[], profile: number[], spacing: number): { pos: RGB[]; nrm: RGB[] } {
  const n = Math.max(3, Math.floor(pathLength(path) / spacing));
  const center = resample(path, n);
  const radii = new Array<number>(n);
  let rMax = 0;
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : (i / (n - 1)) * (profile.length - 1);
    const idx = Math.min(Math.floor(u), Math.max(0, profile.length - 2));
    const f = profile.length === 1 ? 0 : u - idx;
    const r = profile.length === 1 ? profile[0] : profile[idx] + (profile[idx + 1] - profile[idx]) * f;
    radii[i] = r;
    if (r > rMax) rMax = r;
  }
  const m = Math.max(6, Math.floor((TAU * rMax) / spacing));
  const pos: RGB[] = [];
  const nrm: RGB[] = [];
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(n - 1, i + 1);
    const tangent = norm3([
      center[i1][0] - center[i0][0],
      center[i1][1] - center[i0][1],
      center[i1][2] - center[i0][2],
    ]);
    const side = norm3(cross3(tangent, [0.31, 0.22, 0.92]));
    const up = cross3(side, tangent);
    const r = radii[i];
    for (let j = 0; j < m; j++) {
      const a = (TAU * j) / m;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const nv: RGB = [
        side[0] * ca + up[0] * sa,
        side[1] * ca + up[1] * sa,
        side[2] * ca + up[2] * sa,
      ];
      nrm.push(nv);
      pos.push([center[i][0] + nv[0] * r, center[i][1] + nv[1] * r, center[i][2] + nv[2] * r]);
    }
  }
  return { pos, nrm };
}

interface Chunk {
  start: number;
  count: number;
  center: RGB;
  radius: number;
  axis: RGB;
  hidden: number;
}

interface RawPart {
  pos: RGB[];
  nrm: RGB[];
  col: RGB[];
  mat: number;
  ord: number[];
}

class PointsBuilder {
  parts: RawPart[] = [];
  donePos: number[] = [];
  doneNrm: number[] = [];
  doneCol: number[] = [];
  doneMat: number[] = [];
  chunks: Chunk[] = [];
  total = 0;

  add(pos: RGB[], nrm: RGB[], col: RGB[], mat: number, ord?: number[]) {
    const order =
      ord ?? pos.map((_, idx) => (idx * 0.6180339887) % 1.0);
    this.parts.push({ pos, nrm, col, mat, ord: order });
  }

  addGrid(grid: RGB[][], nrmGrid: RGB[][], colGrid: RGB[][], mat: number, mask?: boolean[][]) {
    const rows = grid.length;
    const cols = grid[0].length;
    const pos: RGB[] = [];
    const nrm: RGB[] = [];
    const col: RGB[] = [];
    const ord: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (mask && !mask[r][c]) continue;
        pos.push(grid[r][c]);
        nrm.push(nrmGrid[r][c]);
        col.push(colGrid[r][c]);
        ord.push((r * 0.7548776662 + c * 0.569840291) % 1.0);
      }
    }
    this.add(pos, nrm, col, mat, ord);
  }

  close(axis: RGB = [0, 0, 0], hidden = -1.0) {
    let count = 0;
    for (const p of this.parts) count += p.pos.length;
    if (count === 0) {
      this.parts = [];
      return;
    }
    const indices = new Int32Array(count);
    const flatPos: RGB[] = new Array(count);
    const flatNrm: RGB[] = new Array(count);
    const flatCol: RGB[] = new Array(count);
    const flatMat = new Uint8Array(count);
    const flatOrd = new Float64Array(count);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let k = 0;
    for (const part of this.parts) {
      for (let i = 0; i < part.pos.length; i++) {
        const p = part.pos[i];
        flatPos[k] = p;
        flatNrm[k] = part.nrm[i];
        flatCol[k] = part.col[i];
        flatMat[k] = part.mat;
        flatOrd[k] = part.ord[i];
        indices[k] = k;
        if (p[0] < minX) minX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[2] < minZ) minZ = p[2];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] > maxY) maxY = p[1];
        if (p[2] > maxZ) maxZ = p[2];
        k++;
      }
    }
    this.parts = [];
    indices.sort((a, b) => flatOrd[a] - flatOrd[b]);
    const center: RGB = [0.5 * (minX + maxX), 0.5 * (minY + maxY), 0.5 * (minZ + maxZ)];
    let maxR2 = 0;
    for (let i = 0; i < count; i++) {
      const idx = indices[i];
      const p = flatPos[idx];
      const dx = p[0] - center[0];
      const dy = p[1] - center[1];
      const dz = p[2] - center[2];
      const r2 = dx * dx + dy * dy + dz * dz;
      if (r2 > maxR2) maxR2 = r2;
      this.donePos.push(p[0], p[1], p[2]);
      this.doneNrm.push(flatNrm[idx][0], flatNrm[idx][1], flatNrm[idx][2]);
      this.doneCol.push(flatCol[idx][0], flatCol[idx][1], flatCol[idx][2]);
      this.doneMat.push(flatMat[idx]);
    }
    this.chunks.push({
      start: this.total,
      count,
      center,
      radius: Math.sqrt(maxR2),
      axis,
      hidden,
    });
    this.total += count;
  }
}

function arrange(): { lilies: RGB[]; roses: RGB[] } {
  const rng = new RNG(SEED);
  const lilies: RGB[] = [];
  for (const [count, polar, turn] of LILY_RINGS) {
    for (let k = 0; k < count; k++) {
      const pRad = ((polar + rng.uniform(-3, 3)) * Math.PI) / 180;
      const aRad = (TAU * k) / count + ((turn + rng.uniform(-4, 4)) * Math.PI) / 180;
      lilies.push(direction(pRad, aRad));
    }
  }
  const cosMinY = Math.cos((93.0 * Math.PI) / 180);
  const cosClear = Math.cos(0.30);
  const cosRoseGap = Math.cos(0.42);
  const roses: RGB[] = [];
  for (let i = 0; i < 6500; i++) {
    const spot = norm3([rng.normal(), rng.normal(), rng.normal()]);
    if (spot[1] <= cosMinY) continue;
    let maxDot = -1;
    for (const l of lilies) {
      const d = dot3(spot, l);
      if (d > maxDot) maxDot = d;
    }
    if (maxDot >= cosClear) continue;
    let ok = true;
    for (const r of roses) {
      if (dot3(spot, r) >= cosRoseGap) {
        ok = false;
        break;
      }
    }
    if (ok) roses.push(spot);
  }
  return { lilies, roses };
}

function visibleFromOutside(pos: RGB[], size: number): boolean[] {
  const seen = new Array<boolean>(pos.length).fill(false);
  const views: Array<[number, number]> = [[0, 0]];
  for (const polar of [0.45, 0.9, 1.35]) {
    for (let k = 0; k < 10; k++) views.push([polar, (TAU * k) / 10]);
  }
  for (const [polar, az] of views) {
    const axis = direction(polar, az);
    const frame = flowerFrame(axis, 0);
    const xs = new Float32Array(pos.length);
    const ds = new Float32Array(pos.length);
    const ys = new Float32Array(pos.length);
    let minX = Infinity, minY = Infinity, maxX = -Infinity;
    for (let i = 0; i < pos.length; i++) {
      const p = pos[i];
      const x = p[0] * frame[0][0] + p[1] * frame[0][1] + p[2] * frame[0][2];
      const d = p[0] * frame[1][0] + p[1] * frame[1][1] + p[2] * frame[1][2];
      const y = p[0] * frame[2][0] + p[1] * frame[2][1] + p[2] * frame[2][2];
      xs[i] = x;
      ds[i] = d;
      ys[i] = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
    }
    const cols = Math.floor((maxX - minX) / size) + 1;
    const cellIdx = new Int32Array(pos.length);
    let maxCell = 0;
    for (let i = 0; i < pos.length; i++) {
      const col = Math.floor((xs[i] - minX) / size);
      const row = Math.floor((ys[i] - minY) / size);
      const cell = row * cols + col;
      cellIdx[i] = cell;
      if (cell > maxCell) maxCell = cell;
    }
    const top = new Float32Array(maxCell + 1).fill(-Infinity);
    for (let i = 0; i < pos.length; i++) {
      const c = cellIdx[i];
      if (ds[i] > top[c]) top[c] = ds[i];
    }
    for (let i = 0; i < pos.length; i++) {
      if (ds[i] >= top[cellIdx[i]] - 0.04) seen[i] = true;
    }
  }
  return seen;
}

function buildRose(
  points: PointsBuilder,
  axis: RGB,
  light: RGB,
  dark: RGB,
  spin: number,
  spacing: number,
  lilyDirs: RGB[],
  kept: boolean[][] | null
): boolean[][] | null {
  const frame = flowerFrame(axis, spin);
  const origin: RGB = [
    DOME_CENTER[0] + axis[0] * 1.6,
    DOME_CENTER[1] + axis[1] * 1.6,
    DOME_CENTER[2] + axis[2] * 1.6,
  ];
  const petals = 17;
  const collectedParts: RGB[][] = [];
  const cos50 = Math.cos(0.5);
  const cos18 = Math.cos(0.18);

  for (let k = 0; k < petals; k++) {
    const q = k / (petals - 1);
    const reach = ROSE_SIZE * (0.95 + 0.22 * q);
    const span = 1.35 - 0.5 * q;
    const ns = Math.max(6, Math.floor((0.75 * reach) / spacing));
    const nu = Math.max(6, Math.floor((2 * span * ROSE_SIZE * (0.25 + 0.75 * q)) / spacing));
    const lean = ((3 + 62 * Math.pow(q, 1.15)) * Math.PI) / 180;
    const sinLean = Math.sin(lean);
    const cosLean = Math.cos(lean);

    const grid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(nu));
    const colGrid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(nu));
    const rawPart: RGB[] = [];

    for (let is = 0; is < ns; is++) {
      const s = 0.25 + (0.75 * is) / (ns - 1);
      const curl = 0.55 * q * smoothstep(0.62, 1.0, s);
      for (let iu = 0; iu < nu; iu++) {
        const u = -1 + (2 * iu) / (nu - 1);
        const edge = 1.0 - 0.2 * Math.pow(Math.abs(u), 2.6);
        let radius = 0.035 + 0.11 * q + reach * s * edge * sinLean * 0.8 + 0.11 * curl;
        radius += 0.03 * u * (1 - 0.4 * q);
        const height =
          reach * s * edge * cosLean * (1.0 - 0.12 * q) - 0.09 * curl + 0.06 * (1 - q);
        const angle = GOLDEN * k + u * span;
        const local: RGB = [radius * Math.cos(angle), height, radius * Math.sin(angle)];
        const worldOffset = applyFrame(local, frame);
        const pos: RGB = [
          origin[0] + worldOffset[0],
          origin[1] + worldOffset[1],
          origin[2] + worldOffset[2],
        ];
        grid[is][iu] = pos;
        rawPart.push(pos);

        const tone = clamp(
          smoothstep(0.62, 1.0, s) * (0.85 + 0.15 * q) + 0.08 * Math.sin(k * 2.1),
          0,
          1
        );
        let color = mixRGB(dark, light, tone);
        const dirFromCenter = norm3([
          pos[0] - DOME_CENTER[0],
          pos[1] - DOME_CENTER[1],
          pos[2] - DOME_CENTER[2],
        ]);
        let cover = -1;
        for (const ld of lilyDirs) {
          const d = dot3(dirFromCenter, ld);
          if (d > cover) cover = d;
        }
        const f1 = 1.0 - 0.28 * smoothstep(cos50, cos18, cover);
        const f2 = 1.0 - 0.45 * smoothstep(0.7, 1.22, radius / ROSE_SIZE);
        color = [color[0] * f1 * f2, color[1] * f1 * f2, color[2] * f1 * f2];
        colGrid[is][iu] = color;
      }
    }

    if (kept === null) {
      collectedParts.push(rawPart);
    } else {
      const nrmGrid = sheetNormals(grid);
      const keepFlat = kept[k];
      const posOut: RGB[] = [];
      const nrmOut: RGB[] = [];
      const colOut: RGB[] = [];
      const ordOut: number[] = [];
      let idx = 0;
      for (let is = 0; is < ns; is++) {
        for (let iu = 0; iu < nu; iu++) {
          if (keepFlat[idx++]) {
            posOut.push(grid[is][iu]);
            nrmOut.push(nrmGrid[is][iu]);
            colOut.push(colGrid[is][iu]);
            ordOut.push((is * 0.7548776662 + iu * 0.569840291) % 1.0);
          }
        }
      }
      points.add(posOut, nrmOut, colOut, ROSE_M, ordOut);
    }
  }

  if (kept === null) {
    const flat: RGB[] = [];
    for (const part of collectedParts) for (const p of part) flat.push(p);
    const seen = visibleFromOutside(flat, spacing * 2.0);
    const split: boolean[][] = [];
    let offset = 0;
    for (const part of collectedParts) {
      split.push(seen.slice(offset, offset + part.length));
      offset += part.length;
    }
    return split;
  }
  points.close(axis, -0.6);
  return null;
}

function buildLeaves(
  points: PointsBuilder,
  rng: RNG,
  spacing: number,
  roseDirs: RGB[],
  lilyDirs: RGB[]
) {
  const count = Math.floor((TAU * 2 * 1.56 * 1.56) / Math.pow(1.3 * spacing, 2));
  const cosRose = Math.cos(0.2);
  const buckets: Array<{ pos: RGB[]; nrm: RGB[]; col: RGB[] }> = roseDirs.map(() => ({
    pos: [],
    nrm: [],
    col: [],
  }));

  for (let i = 0; i < count; i++) {
    const height = 1.0 - (2.0 * (i + 0.5)) / count;
    if (height <= -0.37) continue;
    const ring = Math.sqrt(Math.max(0, 1.0 - height * height));
    const turn = GOLDEN * i;
    const d: RGB = [ring * Math.sin(turn), height, ring * Math.cos(turn)];
    const az = Math.atan2(d[0], d[2]);
    const polar = Math.acos(clamp(d[1], -1, 1));
    const tone =
      0.28 + 0.22 * Math.sin(9 * az + 14 * polar) * Math.sin(17 * polar - 4 * az);
    const c = mixRGB(LEAF_DARK, LEAF_LIGHT, clamp(tone, 0, 1));
    const color: RGB = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6];

    let bestIdx = 0;
    let bestDot = -Infinity;
    for (let k = 0; k < roseDirs.length; k++) {
      const dt = dot3(d, roseDirs[k]);
      if (dt > bestDot) {
        bestDot = dt;
        bestIdx = k;
      }
    }
    if (bestDot < cosRose) {
      buckets[bestIdx].pos.push([
        DOME_CENTER[0] + d[0] * 1.56,
        DOME_CENTER[1] + d[1] * 1.56,
        DOME_CENTER[2] + d[2] * 1.56,
      ]);
      buckets[bestIdx].nrm.push(d);
      buckets[bestIdx].col.push(color);
    }
  }

  for (let k = 0; k < roseDirs.length; k++) {
    if (buckets[k].pos.length > 0) {
      points.add(buckets[k].pos, buckets[k].nrm, buckets[k].col, LEAF_M);
      points.close(roseDirs[k], -0.45);
    }
  }

  const cosLilyClear = Math.cos(0.36);
  for (let k = 0; k < LEAF_COUNT; k++) {
    const azimuth = (TAU * (k + rng.uniform(-0.3, 0.3))) / LEAF_COUNT;
    const axis = direction((rng.uniform(58, 86) * Math.PI) / 180, azimuth);
    let tooClose = false;
    for (const ld of lilyDirs) {
      if (dot3(ld, axis) > cosLilyClear) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;
    let side = norm3(cross3(axis, [0, 1, 0]));
    const ortho = cross3(axis, side);
    const skew = rng.uniform(-0.5, 0.5);
    side = norm3([
      side[0] + skew * ortho[0],
      side[1] + skew * ortho[1],
      side[2] + skew * ortho[2],
    ]);
    const back = cross3(side, axis);
    const length = rng.uniform(0.95, 1.25);
    const width = rng.uniform(0.13, 0.19);
    const ns = Math.max(8, Math.floor(length / spacing));
    const nv = Math.max(5, Math.floor((2 * width) / spacing));
    const jitter = rng.uniform(-0.1, 0.1);

    const grid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(nv));
    const colGrid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(nv));
    for (let is = 0; is < ns; is++) {
      const s = is / (ns - 1);
      const w = width * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.8)), 0.8);
      for (let iv = 0; iv < nv; iv++) {
        const v = -1 + (2 * iv) / (nv - 1);
        const axDist = 1.45 + length * s;
        const siDist = w * v;
        const bkDist = 0.22 * s * s + 0.05 * Math.abs(v);
        grid[is][iv] = [
          DOME_CENTER[0] + axis[0] * axDist + side[0] * siDist + back[0] * bkDist,
          DOME_CENTER[1] + axis[1] * axDist + side[1] * siDist + back[1] * bkDist,
          DOME_CENTER[2] + axis[2] * axDist + side[2] * siDist + back[2] * bkDist,
        ];
        const tone = clamp(0.35 + 0.45 * s - 0.35 * Math.exp(-Math.pow(v / 0.22, 2)) + jitter, 0, 1);
        colGrid[is][iv] = mixRGB(LEAF_DARK, LEAF_LIGHT, tone);
      }
    }
    points.addGrid(grid, sheetNormals(grid), colGrid, LEAF_M);
    points.close();
  }
}

function buildPaper(points: PointsBuilder, spacing: number) {
  const stops = [0.0, 0.1, 0.16, 0.5, 0.78, 1.0, 1.2];
  const radii = [0.95, 0.42, 0.36, 1.34, 2.16, 2.76, 3.18];
  const heights = [-5.15, -4.42, -4.1, -2.1, -0.8, 0.02, 0.52];
  const layers: Array<[number, number, number]> = [
    [5, 0.2, 0.0],
    [6, 0.75, 0.09],
  ];

  for (let layer = 0; layer < layers.length; layer++) {
    const [corners, turn, gap] = layers[layer];
    const na = Math.max(48, Math.floor((TAU * 2.5) / spacing));
    const ns = Math.max(24, Math.floor(6.4 / spacing));
    const grid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(na));
    const colGrid: RGB[][] = Array.from({ length: ns }, () => new Array<RGB>(na));
    const qGrid: number[][] = Array.from({ length: ns }, () => new Array<number>(na));
    const rGrid: number[][] = Array.from({ length: ns }, () => new Array<number>(na));
    const aArr = linspace(0, TAU, na, false);

    for (let is = 0; is < ns; is++) {
      const s = is / (ns - 1);
      for (let ia = 0; ia < na; ia++) {
        const a = aArr[ia];
        const wedge = Math.abs((((a / TAU) * corners + turn) % 1.0) * 2 - 1);
        const q = s * (0.84 + (0.25 - 0.05 * layer) * Math.pow(wedge, 1.2));
        const fold = Math.sin(a * corners * 3 + 1.4 * layer) + 0.5 * Math.sin(a * corners * 5 + 2.0);
        let r = interp1D(q, stops, radii) + gap * smoothstep(0.2, 0.8, q);
        r *=
          1 +
          0.04 * fold * smoothstep(0.02, 0.35, q) * (1 - 0.45 * q) +
          0.05 * fold * smoothstep(0.12, 0.0, q);
        const y = interp1D(q, stops, heights) - 0.1 * layer * smoothstep(0.3, 0.9, q);
        grid[is][ia] = [r * Math.sin(a), y, r * Math.cos(a)];
        qGrid[is][ia] = q;
        rGrid[is][ia] = r;

        const tone = clamp(
          0.62 +
            0.1 * fold +
            0.22 * smoothstep(0.35, 1.0, s) -
            0.45 * Math.exp(-Math.pow((q - 0.14) / 0.06, 2)),
          0,
          1
        );
        let color = mixRGB(PAPER_DARK, PAPER_LIGHT, tone);
        color = mixRGB(color, [255, 226, 232], 0.75 * smoothstep(0.975, 0.99, s));
        colGrid[is][ia] = color;
      }
    }

    const nrmGrid = sheetNormals(grid);
    const rowSplits = 14;
    const colSplits = 24;
    for (let rs = 0; rs < rowSplits; rs++) {
      const rStart = Math.floor((rs * ns) / rowSplits);
      const rEnd = Math.floor(((rs + 1) * ns) / rowSplits);
      for (let cs = 0; cs < colSplits; cs++) {
        const cStart = Math.floor((cs * na) / colSplits);
        const cEnd = Math.floor(((cs + 1) * na) / colSplits);
        const posOut: RGB[] = [];
        const nrmOut: RGB[] = [];
        const colOut: RGB[] = [];
        const ordOut: number[] = [];
        let qSum = 0;
        let qCount = 0;
        let aSum = 0;
        for (let r = rStart; r < rEnd; r++) {
          for (let c = cStart; c < cEnd; c++) {
            const ord = (r * 0.7548776662 + c * 0.569840291) % 1.0;
            qSum += qGrid[r][c];
            qCount++;
            if (r === rStart) aSum += aArr[c];
            if ((ord * 7.0) % 1.0 < (1.15 * rGrid[r][c]) / 2.9) {
              posOut.push(grid[r][c]);
              nrmOut.push(nrmGrid[r][c]);
              colOut.push(colGrid[r][c]);
              ordOut.push(ord);
            }
          }
        }
        const middle = aSum / Math.max(1, cEnd - cStart);
        const inner = qSum / Math.max(1, qCount) < 0.7;
        points.add(posOut, nrmOut, colOut, PAPER_M, ordOut);
        points.close(inner ? [Math.sin(middle), 0, Math.cos(middle)] : [0, 0, 0], -0.15);
      }
    }
  }
}

function buildRibbon(points: PointsBuilder, spacing: number) {
  const na = Math.max(24, Math.floor((TAU * 0.5) / spacing));
  const nh = Math.max(6, Math.floor(0.34 / spacing));
  const aArr = linspace(0, TAU, na, false);
  const hArr = linspace(-1, 1, nh);
  const band: RGB[][] = Array.from({ length: nh }, () => new Array<RGB>(na));
  const bandCol: RGB[][] = Array.from({ length: nh }, () => new Array<RGB>(na));

  for (let ih = 0; ih < nh; ih++) {
    const h = hArr[ih];
    const r = 0.44 + 0.03 * Math.cos(h * 2.5);
    const tone = clamp(0.8 + 0.2 * Math.sin(h * 9), 0, 1);
    const col = mixRGB(RIBBON_DARK, RIBBON_LIGHT, tone);
    for (let ia = 0; ia < na; ia++) {
      const a = aArr[ia];
      band[ih][ia] = [r * Math.sin(a), -4.22 + 0.17 * h, r * Math.cos(a)];
      bandCol[ih][ia] = col;
    }
  }
  points.addGrid(band, sheetNormals(band), bandCol, RIBBON_M);

  const front: RGB = [0.0, -4.2, 0.52];
  for (const sign of [-1, 1]) {
    const loop = bezier(
      [
        [0, 0, 0],
        [sign * 0.85, 0.8, 0.16],
        [sign * 1.45, -0.25, 0.2],
        [0, 0, 0.1],
      ],
      60
    );
    const tail = bezier(
      [
        [0, 0, 0.05],
        [sign * 0.2, -0.35, 0.22],
        [sign * 0.28, -0.75, 0.2],
        [sign * 0.62, -1.22, 0.3],
      ],
      40
    );
    const items: Array<[RGB[], number, boolean]> = [
      [loop, 0.17, true],
      [tail, 0.13, false],
    ];
    for (const [path, width, isLoop] of items) {
      const n = Math.max(8, Math.floor(pathLength(path) / spacing));
      const center = resample(path, n);
      const nv = Math.max(6, Math.floor((2 * width) / spacing));
      const vArr = linspace(-1, 1, nv);
      const grid: RGB[][] = Array.from({ length: n }, () => new Array<RGB>(nv));
      const colGrid: RGB[][] = Array.from({ length: n }, () => new Array<RGB>(nv));

      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(n - 1, i + 1);
        const tang: RGB = [
          center[i1][0] - center[i0][0],
          center[i1][1] - center[i0][1],
          center[i1][2] - center[i0][2],
        ];
        const flat = norm3(cross3(tang, [0, 0, 1]));
        const across = norm3([0.75 * flat[0], 0.75 * flat[1], 0.75 * flat[2] + 0.66]);
        const pinch = isLoop ? smoothstep(1.0, 0.7, t) : 1.0;
        const w = width * (0.35 + 0.65 * smoothstep(0, 0.3, t) * pinch);
        for (let iv = 0; iv < nv; iv++) {
          const v = vArr[iv];
          grid[i][iv] = [
            front[0] + center[i][0] + across[0] * w * v,
            front[1] + center[i][1] + across[1] * w * v,
            front[2] + center[i][2] + across[2] * w * v,
          ];
          const tone = clamp(0.55 + 0.45 * Math.abs(v) + 0.2 * Math.sin(5 * t), 0, 1);
          colGrid[i][iv] = mixRGB(RIBBON_DARK, RIBBON_LIGHT, tone);
        }
      }
      points.addGrid(grid, sheetNormals(grid), colGrid, RIBBON_M);
    }
  }

  const rng = new RNG(1);
  const knotPos: RGB[] = [];
  const knotNrm: RGB[] = [];
  const knotCol: RGB[] = [];
  for (let i = 0; i < 600; i++) {
    const b = norm3([rng.normal(), rng.normal(), rng.normal()]);
    knotPos.push([front[0] + b[0] * 0.13, front[1] + b[1] * 0.15, front[2] + 0.08 + b[2] * 0.11]);
    knotNrm.push(b);
    knotCol.push(RIBBON_LIGHT);
  }
  points.add(knotPos, knotNrm, knotCol, RIBBON_M);
  points.close();
}

class Lilies {
  static readonly STEPS = 320;
  count: number;
  frames: [RGB, RGB, RGB][];
  origins: RGB[];
  size: Float32Array;
  offset: Float64Array;
  chunks: Chunk[] = [];
  petalsCount: number;
  totalCount: number;

  // Petal arrays
  lily: Int32Array;
  row: Int32Array;
  step: Int32Array;
  cosPhi: Float32Array;
  sinPhi: Float32Array;
  across: Float32Array;
  lift: Float32Array;
  tiltV: Float32Array;
  tiltS: Float32Array;

  // Stamen template
  stamenPos: Float32Array;
  stamenNrm: Float32Array;
  stamenLen: number;

  color: Float32Array;
  material: Uint8Array;
  owner: Int32Array;

  private wavePhase = 0;

  constructor(axes: RGB[], spacing: number) {
    const rng = new RNG(SEED + 2);
    this.count = axes.length;
    this.frames = axes.map((a) => flowerFrame(a, rng.uniform(0, TAU)));
    this.origins = axes.map((a) => [
      DOME_CENTER[0] + a[0] * 1.8,
      DOME_CENTER[1] + a[1] * 1.8,
      DOME_CENTER[2] + a[2] * 1.8,
    ]);
    this.size = new Float32Array(this.count);
    this.offset = new Float64Array(this.count);
    for (let i = 0; i < this.count; i++) {
      this.size[i] = rng.uniform(0.95, 1.06);
      this.offset[i] = rng.uniform(0, TAU);
    }

    interface PetalRec {
      lily: number;
      row: number;
      step: number;
      phi: number;
      across: number;
      lift: number;
      tiltV: number;
      tiltS: number;
      r: number;
      g: number;
      b: number;
      mat: number;
      ord: number;
    }

    const allRecs: PetalRec[] = [];
    let start = 0;
    for (let lily = 0; lily < this.count; lily++) {
      const axis = axes[lily];
      const lilyRecs: PetalRec[] = [];
      for (let k = 0; k < 6; k++) {
        this.pushPetal(lily, k, rng, spacing, lilyRecs);
        this.pushDew(lily, k, rng, spacing, lilyRecs);
      }
      lilyRecs.sort((a, b) => a.ord - b.ord);
      for (const rec of lilyRecs) allRecs.push(rec);
      this.chunks.push({
        start,
        count: lilyRecs.length,
        center: [
          this.origins[lily][0] + axis[0] * 0.45,
          this.origins[lily][1] + axis[1] * 0.45,
          this.origins[lily][2] + axis[2] * 0.45,
        ],
        radius: 1.3,
        axis,
        hidden: -0.75,
      });
      start += lilyRecs.length;
    }

    const pLen = allRecs.length;
    this.petalsCount = pLen;
    this.lily = new Int32Array(pLen);
    this.row = new Int32Array(pLen);
    this.step = new Int32Array(pLen);
    this.cosPhi = new Float32Array(pLen);
    this.sinPhi = new Float32Array(pLen);
    this.across = new Float32Array(pLen);
    this.lift = new Float32Array(pLen);
    this.tiltV = new Float32Array(pLen);
    this.tiltS = new Float32Array(pLen);

    const stamen = this.buildStamens(spacing * 1.35);
    this.stamenPos = stamen.pos;
    this.stamenNrm = stamen.nrm;
    this.stamenLen = stamen.mat.length;

    for (let lily = 0; lily < this.count; lily++) {
      const axis = axes[lily];
      this.chunks.push({
        start,
        count: this.stamenLen,
        center: [
          this.origins[lily][0] + axis[0] * 0.45,
          this.origins[lily][1] + axis[1] * 0.45,
          this.origins[lily][2] + axis[2] * 0.45,
        ],
        radius: 0.7,
        axis,
        hidden: -0.75,
      });
      start += this.stamenLen;
    }

    this.totalCount = start;
    this.color = new Float32Array(start * 3);
    this.material = new Uint8Array(start);
    this.owner = new Int32Array(start);

    for (let i = 0; i < pLen; i++) {
      const rec = allRecs[i];
      this.lily[i] = rec.lily;
      this.row[i] = rec.row;
      this.step[i] = rec.step;
      this.cosPhi[i] = Math.cos(rec.phi);
      this.sinPhi[i] = Math.sin(rec.phi);
      this.across[i] = rec.across;
      this.lift[i] = rec.lift;
      this.tiltV[i] = rec.tiltV;
      this.tiltS[i] = rec.tiltS;
      this.color[i * 3] = rec.r;
      this.color[i * 3 + 1] = rec.g;
      this.color[i * 3 + 2] = rec.b;
      this.material[i] = rec.mat;
      this.owner[i] = rec.lily;
    }

    let offset = pLen;
    for (let lily = 0; lily < this.count; lily++) {
      for (let j = 0; j < this.stamenLen; j++) {
        this.color[(offset + j) * 3] = stamen.col[j * 3];
        this.color[(offset + j) * 3 + 1] = stamen.col[j * 3 + 1];
        this.color[(offset + j) * 3 + 2] = stamen.col[j * 3 + 2];
        this.material[offset + j] = stamen.mat[j];
        this.owner[offset + j] = lily;
      }
      offset += this.stamenLen;
    }
  }

  private surface(s: number, v: number, width: number, wavePhase: number) {
    const shape = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * s, 0.95)), 0.0), 0.8);
    const sgnV = v > 0 ? 1 : v < 0 ? -1 : 0;
    const wave = 17 * s + wavePhase + 1.2 * sgnV;
    let lift =
      ((0.17 * v * v - 0.055 * Math.exp(-Math.pow(v / 0.16, 2))) * shape * width) / 0.29;
    lift += 0.05 * Math.sin(wave) * Math.pow(Math.abs(v), 2.5) * shape;
    const tiltV = -(
      0.8 * v +
      0.55 * sgnV * Math.exp(-Math.pow((Math.abs(v) - 0.12) / 0.14, 2)) +
      0.1 * Math.sin(v * 30.0) * (1 - v * v)
    );
    const tiltS = -0.48 * Math.cos(wave) * Math.pow(Math.abs(v), 2.5);
    return { shape, lift, tiltV, tiltS };
  }

  private petalColor(s: number, v: number): RGB {
    const sgnV = v > 0 ? 1 : v < 0 ? -1 : 0;
    const edge = 0.8 + 0.06 * Math.sin(23 * s + 2.0 * sgnV) - 0.22 * smoothstep(0.55, 1.0, s);
    const blush =
      smoothstep(edge + 0.14, edge - 0.4, Math.abs(v)) *
      (0.25 + 0.75 * smoothstep(1.04, 0.62, s));
    let color = mixRGB(LILY_WHITE, LILY_PINK, blush);
    const heart =
      Math.exp(-Math.pow(v / (0.46 - 0.22 * s), 2)) * smoothstep(1.02, 0.5, s);
    color = mixRGB(color, LILY_DEEP, 0.8 * heart);
    const vein = 0.5 + 0.5 * Math.cos(v * 30.0 * (1.0 - 0.15 * s));
    color = mixRGB(color, LILY_DEEP, 0.2 * vein * vein * vein * blush);
    const rib = Math.exp(-Math.pow(v / 0.055, 2)) * smoothstep(0.95, 0.6, s);
    color = mixRGB(color, LILY_WHITE, 0.28 * rib);
    const nectar = smoothstep(0.3, 0.12, s) * Math.exp(-Math.pow(v / 0.3, 2));
    color = mixRGB(color, LILY_WHITE, 0.55 * smoothstep(0.26, 0.1, s));
    color = mixRGB(color, LILY_THROAT, nectar);
    const fade = 0.6 + 0.4 * smoothstep(0.0, 0.2, s);
    return [color[0] * fade, color[1] * fade, color[2] * fade];
  }

  private pushPetal(
    lily: number,
    k: number,
    rng: RNG,
    spacing: number,
    out: Array<{
      lily: number;
      row: number;
      step: number;
      phi: number;
      across: number;
      lift: number;
      tiltV: number;
      tiltS: number;
      r: number;
      g: number;
      b: number;
      mat: number;
      ord: number;
    }>
  ) {
    const kind = k % 2;
    const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
    this.wavePhase = rng.uniform(0, TAU);
    const ns = Math.max(8, Math.floor(LILY_LENGTH / spacing));
    const nv = Math.max(7, Math.floor((2 * width) / spacing));
    const freckles = kind ? 30 : 46;
    const fs = new Array<number>(freckles);
    const fv = new Array<number>(freckles);
    const fsize = new Array<number>(freckles);
    for (let f = 0; f < freckles; f++) {
      fs[f] = 0.16 + 0.48 * Math.pow(rng.random(), 0.9);
      fv[f] = rng.uniform(-0.7, 0.7);
      fsize[f] = rng.uniform(0.01, 0.018);
    }
    const phi = (TAU * k) / 6;
    const row = lily * 2 + kind;

    for (let is = 0; is < ns; is++) {
      const s = is / (ns - 1);
      const step = Math.round(s * Lilies.STEPS);
      for (let iv = 0; iv < nv; iv++) {
        const v = -1 + (2 * iv) / (nv - 1);
        const surf = this.surface(s, v, width, this.wavePhase);
        let lift = surf.lift;
        let tiltV = surf.tiltV;
        let tiltS = surf.tiltS;
        let color = this.petalColor(s, v);

        let bestPeak = 0;
        let bestF = 0;
        let bestDs = 0;
        let bestDv = 0;
        for (let f = 0; f < freckles; f++) {
          const ds = ((s - fs[f]) * LILY_LENGTH) / 1.5;
          const dv = (v - fv[f]) * width;
          const sz = fsize[f];
          const b = Math.exp(-(ds * ds + dv * dv) / (sz * sz));
          if (b > bestPeak) {
            bestPeak = b;
            bestF = f;
            bestDs = ds;
            bestDv = dv;
          }
        }
        lift += 0.014 * bestPeak;
        tiltV += (0.9 * bestPeak * bestDv) / fsize[bestF];
        tiltS += (0.9 * bestPeak * bestDs) / fsize[bestF];
        color = mixRGB(color, LILY_SPOT, 0.92 * Math.min(1.25 * bestPeak, 1.0));

        out.push({
          lily,
          row,
          step,
          phi,
          across: v * surf.shape * width,
          lift,
          tiltV,
          tiltS,
          r: color[0],
          g: color[1],
          b: color[2],
          mat: LILY_M,
          ord: (is * 0.7548776662 + iv * 0.569840291) % 1.0,
        });
      }
    }
  }

  private pushDew(
    lily: number,
    k: number,
    rng: RNG,
    spacing: number,
    out: Array<{
      lily: number;
      row: number;
      step: number;
      phi: number;
      across: number;
      lift: number;
      tiltV: number;
      tiltS: number;
      r: number;
      g: number;
      b: number;
      mat: number;
      ord: number;
    }>
  ) {
    const kind = k % 2;
    const width = kind ? SEPAL_WIDTH : PETAL_WIDTH;
    const phi = (TAU * k) / 6;
    const row = lily * 2 + kind;
    const n = Math.max(5, Math.floor((2 * 0.034) / (spacing * 0.8)));
    const ptsAB: Array<[number, number]> = [];
    for (let ia = 0; ia < n; ia++) {
      const a = -1 + (2 * ia) / (n - 1);
      for (let ib = 0; ib < n; ib++) {
        const b = -1 + (2 * ib) / (n - 1);
        if (Math.hypot(a, b) <= 1.0) ptsAB.push([a, b]);
      }
    }
    const total = DEW_PER_PETAL * ptsAB.length;
    let idx = 0;
    for (let d = 0; d < DEW_PER_PETAL; d++) {
      const atS = rng.uniform(0.34, 0.9);
      const atV = rng.uniform(-0.75, 0.75);
      const rad = rng.uniform(0.016, 0.034);
      const surf = this.surface(atS, atV, width, this.wavePhase);
      const baseCol = this.petalColor(atS, atV);
      for (const [a, b] of ptsAB) {
        const s = clamp(atS + (a * rad) / LILY_LENGTH, 0, 1);
        const dome = Math.sqrt(Math.max(1.0 - a * a - b * b, 0.0));
        const across = atV * surf.shape * width + b * rad;
        const mixT = 0.12 + 0.5 * smoothstep(0.2, 1.0, -a);
        const c = mixRGB(baseCol, [255, 250, 255], mixT);
        const shade = 0.74 + 0.26 * dome;
        out.push({
          lily,
          row,
          step: Math.round(s * Lilies.STEPS),
          phi,
          across,
          lift: surf.lift + 0.008 + 0.75 * rad * dome,
          tiltV: 1.1 * b,
          tiltS: 1.1 * a,
          r: c[0] * shade,
          g: c[1] * shade,
          b: c[2] * shade,
          mat: DEW_M,
          ord: idx++ / total,
        });
      }
    }
  }

  private buildStamens(spacing: number) {
    const pb = new PointsBuilder();
    const up: RGB = [0, 1, 0];
    const rng = new RNG(2);
    for (let k = 0; k < 7; k++) {
      const angle = (TAU * (k + 0.5)) / 6;
      const isPistil = k === 6;
      const out: RGB = [Math.cos(angle), 0, Math.sin(angle)];
      const reach = isPistil ? 0.9 : 0.72;
      const spread = isPistil ? 0.14 : 0.46;
      const path = bezier(
        [
          [up[0] * 0.05, up[1] * 0.05, up[2] * 0.05],
          [
            up[0] * reach * 0.4 + out[0] * 0.17 * spread,
            up[1] * reach * 0.4 + out[1] * 0.17 * spread,
            up[2] * reach * 0.4 + out[2] * 0.17 * spread,
          ],
          [
            up[0] * reach * 0.8 + out[0] * 0.38 * spread,
            up[1] * reach * 0.8 + out[1] * 0.38 * spread,
            up[2] * reach * 0.8 + out[2] * 0.38 * spread,
          ],
          [
            up[0] * reach + out[0] * spread,
            up[1] * reach + out[1] * spread,
            up[2] * reach + out[2] * spread,
          ],
        ],
        24
      );
      const rad = isPistil ? [0.022, 0.018, 0.02] : [0.018, 0.013, 0.009];
      const stem = tube(path, rad, spacing * 0.8);
      pb.add(
        stem.pos,
        stem.nrm,
        stem.pos.map(() => FILAMENT_COLOR),
        STAMEN_M
      );

      if (isPistil) {
        const bPos: RGB[] = [];
        const bNrm: RGB[] = [];
        const bCol: RGB[] = [];
        const tip = path[path.length - 1];
        for (let i = 0; i < 450; i++) {
          const b = norm3([rng.normal(), rng.normal(), rng.normal()]);
          const lobes = 1.0 + 0.22 * Math.cos(3 * Math.atan2(b[2], b[0]));
          bPos.push([
            tip[0] + b[0] * 0.058 * lobes,
            tip[1] + b[1] * 0.035 * lobes,
            tip[2] + b[2] * 0.058 * lobes,
          ]);
          bNrm.push(b);
          bCol.push(STIGMA_COLOR);
        }
        pb.add(bPos, bNrm, bCol, STAMEN_M);
      } else {
        const tangent = cross3(up, out);
        const tip = path[path.length - 1];
        const bar: RGB[] = [];
        for (let i = 0; i < 14; i++) {
          const along = -1 + (2 * i) / 13;
          bar.push([
            tip[0] + 0.1 * along * tangent[0] - 0.03 * along * along * up[0],
            tip[1] + 0.1 * along * tangent[1] - 0.03 * along * along * up[1],
            tip[2] + 0.1 * along * tangent[2] - 0.03 * along * along * up[2],
          ]);
        }
        const anther = tube(bar, [0.016, 0.036, 0.04, 0.036, 0.016], spacing * 0.7);
        pb.add(
          anther.pos,
          anther.nrm,
          anther.pos.map(() => ANTHER_COLOR),
          STAMEN_M
        );
      }
    }
    pb.close();
    return {
      pos: new Float32Array(pb.donePos),
      nrm: new Float32Array(pb.doneNrm),
      col: new Float32Array(pb.doneCol),
      mat: new Uint8Array(pb.doneMat),
    };
  }

  // Pre-allocated curve buffers
  private curveSin = new Float32Array(18 * (Lilies.STEPS + 1));
  private curveCos = new Float32Array(18 * (Lilies.STEPS + 1));
  private curveR = new Float32Array(18 * (Lilies.STEPS + 1));
  private curveH = new Float32Array(18 * (Lilies.STEPS + 1));
  private closedCurve: number[] = [];
  private openCurve0: number[] = [];
  private openCurve1: number[] = [];

  private initCurvesOnce() {
    if (this.closedCurve.length > 0) return;
    const knots = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
    const cVals = [24, 14, 4, -4, -10, -15];
    const oVals0 = [22, 38, 56, 76, 108, 158];
    const oVals1 = [26, 43, 64, 88, 124, 176];
    const n = Lilies.STEPS + 1;
    this.closedCurve = new Array(n);
    this.openCurve0 = new Array(n);
    this.openCurve1 = new Array(n);
    for (let i = 0; i < n; i++) {
      const s = i / Lilies.STEPS;
      this.closedCurve[i] = interp1D(s, knots, cVals);
      this.openCurve0[i] = interp1D(s, knots, oVals0);
      this.openCurve1[i] = interp1D(s, knots, oVals1);
    }
  }

  updateCurves(bloom: Float32Array) {
    this.initCurvesOnce();
    const n = Lilies.STEPS + 1;
    const stepLen = LILY_LENGTH / Lilies.STEPS;
    for (let lily = 0; lily < this.count; lily++) {
      const bl = bloom[lily];
      for (let kind = 0; kind < 2; kind++) {
        const row = lily * 2 + kind;
        const rowOff = row * n;
        const openArr = kind === 0 ? this.openCurve0 : this.openCurve1;
        let rAcc = 0.05;
        let hAcc = 0.0;
        for (let i = 0; i < n; i++) {
          const deg = this.closedCurve[i] + (openArr[i] - this.closedCurve[i]) * bl;
          const th = (deg * Math.PI) / 180;
          const sn = Math.sin(th);
          const cs = Math.cos(th);
          rAcc += sn * stepLen;
          hAcc += cs * stepLen;
          this.curveSin[rowOff + i] = sn;
          this.curveCos[rowOff + i] = cs;
          this.curveR[rowOff + i] = rAcc > 0.01 ? rAcc : 0.01;
          this.curveH[rowOff + i] = hAcc;
        }
      }
    }
  }

  // Transform tables per lily for current frame
  frameTurn = new Float32Array(9 * 9); // max 9 lilies * 9 floats
  originTurn = new Float32Array(9 * 3);

  prepareFrameTransforms(turn: Float32Array) {
    for (let l = 0; l < this.count; l++) {
      const f = this.frames[l];
      const ftOff = l * 9;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          this.frameTurn[ftOff + r * 3 + c] =
            f[r][0] * turn[c] + f[r][1] * turn[3 + c] + f[r][2] * turn[6 + c];
        }
      }
      const o = this.origins[l];
      const otOff = l * 3;
      this.originTurn[otOff] = o[0] * turn[0] + o[1] * turn[3] + o[2] * turn[6];
      this.originTurn[otOff + 1] = o[0] * turn[1] + o[1] * turn[4] + o[2] * turn[7];
      this.originTurn[otOff + 2] = o[0] * turn[2] + o[1] * turn[5] + o[2] * turn[8];
    }
  }

  outX = 0;
  outY = 0;
  outZ = 0;

  setPetalPos(id: number, bloom: Float32Array) {
    const lily = this.lily[id];
    const key = this.row[id] * (Lilies.STEPS + 1) + this.step[id];
    const lf = this.lift[id];
    const radial = this.curveR[key] - lf * this.curveCos[key];
    const height = this.curveH[key] + lf * this.curveSin[key];
    const ac = this.across[id] * (0.55 + 0.45 * bloom[lily]);
    const c = this.cosPhi[id];
    const s = this.sinPhi[id];
    const sz = this.size[lily];
    const lx = (radial * c - ac * s) * sz;
    const ly = height * sz;
    const lz = (radial * s + ac * c) * sz;
    const ft = lily * 9;
    const ot = lily * 3;
    this.outX = lx * this.frameTurn[ft] + ly * this.frameTurn[ft + 3] + lz * this.frameTurn[ft + 6] + this.originTurn[ot];
    this.outY = lx * this.frameTurn[ft + 1] + ly * this.frameTurn[ft + 4] + lz * this.frameTurn[ft + 7] + this.originTurn[ot + 1];
    this.outZ = lx * this.frameTurn[ft + 2] + ly * this.frameTurn[ft + 5] + lz * this.frameTurn[ft + 8] + this.originTurn[ot + 2];
  }

  setPetalNormal(id: number) {
    const lily = this.lily[id];
    const key = this.row[id] * (Lilies.STEPS + 1) + this.step[id];
    const sn = this.curveSin[key];
    const cs = this.curveCos[key];
    const along = this.tiltS[id];
    const side = this.tiltV[id];
    const radial = along * sn - cs;
    const height = sn + along * cs;
    const c = this.cosPhi[id];
    const s = this.sinPhi[id];
    const lx = radial * c - side * s;
    const ly = height;
    const lz = radial * s + side * c;
    const ft = lily * 9;
    const nx = lx * this.frameTurn[ft] + ly * this.frameTurn[ft + 3] + lz * this.frameTurn[ft + 6];
    const ny = lx * this.frameTurn[ft + 1] + ly * this.frameTurn[ft + 4] + lz * this.frameTurn[ft + 7];
    const nz = lx * this.frameTurn[ft + 2] + ly * this.frameTurn[ft + 5] + lz * this.frameTurn[ft + 8];
    const inv = 1 / (Math.hypot(nx, ny, nz) || 1e-9);
    this.outX = nx * inv;
    this.outY = ny * inv;
    this.outZ = nz * inv;
  }

  setStamenPos(stamenId: number, bloom: Float32Array) {
    const lily = Math.floor(stamenId / this.stamenLen);
    const pt = (stamenId % this.stamenLen) * 3;
    const grow = 0.35 + 0.65 * bloom[lily];
    const grow2 = grow * grow;
    const sz = this.size[lily];
    const lx = this.stamenPos[pt] * grow2 * sz;
    const ly = this.stamenPos[pt + 1] * grow * sz;
    const lz = this.stamenPos[pt + 2] * grow2 * sz;
    const ft = lily * 9;
    const ot = lily * 3;
    this.outX = lx * this.frameTurn[ft] + ly * this.frameTurn[ft + 3] + lz * this.frameTurn[ft + 6] + this.originTurn[ot];
    this.outY = lx * this.frameTurn[ft + 1] + ly * this.frameTurn[ft + 4] + lz * this.frameTurn[ft + 7] + this.originTurn[ot + 1];
    this.outZ = lx * this.frameTurn[ft + 2] + ly * this.frameTurn[ft + 5] + lz * this.frameTurn[ft + 8] + this.originTurn[ot + 2];
  }

  setStamenNormal(stamenId: number) {
    const lily = Math.floor(stamenId / this.stamenLen);
    const pt = (stamenId % this.stamenLen) * 3;
    const lx = this.stamenNrm[pt];
    const ly = this.stamenNrm[pt + 1];
    const lz = this.stamenNrm[pt + 2];
    const ft = lily * 9;
    this.outX = lx * this.frameTurn[ft] + ly * this.frameTurn[ft + 3] + lz * this.frameTurn[ft + 6];
    this.outY = lx * this.frameTurn[ft + 1] + ly * this.frameTurn[ft + 4] + lz * this.frameTurn[ft + 7];
    this.outZ = lx * this.frameTurn[ft + 2] + ly * this.frameTurn[ft + 5] + lz * this.frameTurn[ft + 8];
  }
}

class Butterfly {
  wingXZ: Float32Array;
  wingCount: number;
  bodyPos: Float32Array;
  bodyNrm: Float32Array;
  bodyCount: number;
  color: Float32Array;
  material: Uint8Array;
  totalCount: number;

  constructor(spacing: number) {
    const half = BUTTERFLY_SPAN / 2;
    const step = (spacing * 0.75) / half;
    const foreA = [-12, 2, 22, 42, 58, 72];
    const foreR = [0.4, 0.74, 0.96, 1.08, 0.8, 0.0];
    const hindA = [-84, -70, -48, -28, -8, 6];
    const hindR = [0.0, 0.55, 0.8, 0.8, 0.66, 0.0];

    const wXZ: number[] = [];
    const wCol: number[] = [];
    for (let gx = -1.1; gx <= 1.1; gx += step) {
      if (gx <= 0) continue;
      for (let gz = -1.1; gz <= 1.1; gz += step) {
        const r = Math.hypot(gx, gz);
        const a = (Math.atan2(gz, gx) * 180) / Math.PI;
        const limit = Math.max(interp1D(a, foreA, foreR), interp1D(a, hindA, hindR));
        if (r < limit) {
          const q = r / limit;
          let c = mixRGB(MORPHO_LIGHT, MORPHO_BLUE, smoothstep(0.1, 0.62, q));
          c = mixRGB(c, MORPHO_EDGE, smoothstep(0.8, 0.88, q));
          const dots = Math.sin(a * 0.42) > 0.75 ? 1 : 0;
          c = mixRGB(c, [230, 240, 255], smoothstep(0.9, 0.93, q) * dots);
          wXZ.push(gx * half, gz * half);
          wCol.push(c[0], c[1], c[2]);
        }
      }
    }

    this.wingCount = wXZ.length / 2;
    this.wingXZ = new Float32Array(wXZ);

    const bodyTube = tube(
      [
        [0, 0, -0.52 * half],
        [0, 0.02 * half, 0],
        [0, 0.02 * half, 0.46 * half],
      ],
      [0.02 * half, 0.06 * half, 0.07 * half, 0.1 * half, 0.07 * half, 0.05 * half],
      spacing * 0.6
    );
    const antL = tube(
      [
        [0, 0.03 * half, 0.42 * half],
        [-0.12 * half, 0.12 * half, 0.62 * half],
        [-0.24 * half, 0.16 * half, 0.8 * half],
      ],
      [0.012],
      spacing * 0.6
    );
    const antR = tube(
      [
        [0, 0.03 * half, 0.42 * half],
        [0.12 * half, 0.12 * half, 0.62 * half],
        [0.24 * half, 0.16 * half, 0.8 * half],
      ],
      [0.012],
      spacing * 0.6
    );

    const allBodyPos = [...bodyTube.pos, ...antL.pos, ...antR.pos];
    const allBodyNrm = [...bodyTube.nrm, ...antL.nrm, ...antR.nrm];
    this.bodyCount = allBodyPos.length;
    this.bodyPos = new Float32Array(this.bodyCount * 3);
    this.bodyNrm = new Float32Array(this.bodyCount * 3);
    for (let i = 0; i < this.bodyCount; i++) {
      this.bodyPos[i * 3] = allBodyPos[i][0];
      this.bodyPos[i * 3 + 1] = allBodyPos[i][1];
      this.bodyPos[i * 3 + 2] = allBodyPos[i][2];
      this.bodyNrm[i * 3] = allBodyNrm[i][0];
      this.bodyNrm[i * 3 + 1] = allBodyNrm[i][1];
      this.bodyNrm[i * 3 + 2] = allBodyNrm[i][2];
    }

    this.totalCount = this.wingCount * 2 + this.bodyCount;
    this.color = new Float32Array(this.totalCount * 3);
    for (let i = 0; i < this.wingCount; i++) {
      const r = wCol[i * 3], g = wCol[i * 3 + 1], b = wCol[i * 3 + 2];
      this.color[i * 3] = r;
      this.color[i * 3 + 1] = g;
      this.color[i * 3 + 2] = b;
      const li = (this.wingCount + i) * 3;
      this.color[li] = r;
      this.color[li + 1] = g;
      this.color[li + 2] = b;
    }
    for (let i = 0; i < this.bodyCount; i++) {
      const bi = (this.wingCount * 2 + i) * 3;
      this.color[bi] = 92;
      this.color[bi + 1] = 70;
      this.color[bi + 2] = 62;
    }
    this.material = new Uint8Array(this.totalCount).fill(WING_M);
  }

  static path(seconds: number): RGB {
    const phase = (TAU * seconds) / LOOP_SECONDS;
    const early = INTRO_SECONDS > 0 ? Math.max(0.0, -seconds / INTRO_SECONDS) : 0.0;
    const orbit = phase - TAU * INTRO_TURNS * Math.pow(early, 1.6);
    const height = 2.15 + 0.28 * Math.sin(2 * phase + 0.6) + 0.1 * Math.sin(5 * phase);
    return [
      2.3 * Math.sin(orbit) - 5.0 * Math.pow(early, 7),
      height - 6.6 * Math.pow(early, 1.4),
      (1.9 + 0.5 * early) * Math.cos(orbit),
    ];
  }

  computePose(seconds: number, viewMat: Float32Array, outPos: Float32Array, outNrm: Float32Array) {
    const phase = (TAU * seconds) / LOOP_SECONDS;
    const beat = Math.sin(BUTTERFLY_FLAPS * phase);
    const flap = ((24 + 40 * beat) * Math.PI) / 180;
    const c = Math.cos(flap);
    const s = Math.sin(flap);
    const pPrev = Butterfly.path(seconds - 0.04);
    const pNext = Butterfly.path(seconds + 0.04);
    const ahead = norm3([
      pNext[0] - pPrev[0],
      (pNext[1] - pPrev[1]) * 0.6,
      pNext[2] - pPrev[2],
    ]);
    const side = norm3(cross3([-0.15, 1.0, 0.75], ahead));
    const up = cross3(ahead, side);
    const where = Butterfly.path(seconds);
    where[1] += -0.05 * beat;

    // Combined frame * view.T (since view.T rotates world pos into view space)
    const f: [RGB, RGB, RGB] = [side, up, ahead];
    const m = new Float32Array(9);
    for (let r = 0; r < 3; r++) {
      for (let col = 0; col < 3; col++) {
        // view.T has columns = rows of view
        m[r * 3 + col] = f[r][0] * viewMat[col * 3] + f[r][1] * viewMat[col * 3 + 1] + f[r][2] * viewMat[col * 3 + 2];
      }
    }
    const wx = where[0] * viewMat[0] + where[1] * viewMat[1] + where[2] * viewMat[2];
    const wy = where[0] * viewMat[3] + where[1] * viewMat[4] + where[2] * viewMat[5];
    const wz = where[0] * viewMat[6] + where[1] * viewMat[7] + where[2] * viewMat[8];

    const rnX = -s * m[0] + c * m[3];
    const rnY = -s * m[1] + c * m[4];
    const rnZ = -s * m[2] + c * m[5];
    const lnX = s * m[0] + c * m[3];
    const lnY = s * m[1] + c * m[4];
    const lnZ = s * m[2] + c * m[5];

    const wc = this.wingCount;
    for (let i = 0; i < wc; i++) {
      const x = this.wingXZ[i * 2];
      const z = this.wingXZ[i * 2 + 1];
      const xc = x * c;
      const xs = x * s;

      // Right wing
      const ri = i * 3;
      outPos[ri] = xc * m[0] + xs * m[3] + z * m[6] + wx;
      outPos[ri + 1] = xc * m[1] + xs * m[4] + z * m[7] + wy;
      outPos[ri + 2] = xc * m[2] + xs * m[5] + z * m[8] + wz;
      outNrm[ri] = rnX;
      outNrm[ri + 1] = rnY;
      outNrm[ri + 2] = rnZ;

      // Left wing
      const li = (wc + i) * 3;
      outPos[li] = -xc * m[0] + xs * m[3] + z * m[6] + wx;
      outPos[li + 1] = -xc * m[1] + xs * m[4] + z * m[7] + wy;
      outPos[li + 2] = -xc * m[2] + xs * m[5] + z * m[8] + wz;
      outNrm[li] = lnX;
      outNrm[li + 1] = lnY;
      outNrm[li + 2] = lnZ;
    }

    const base = wc * 2;
    for (let i = 0; i < this.bodyCount; i++) {
      const bi = (base + i) * 3;
      const x = this.bodyPos[i * 3];
      const y = this.bodyPos[i * 3 + 1];
      const z = this.bodyPos[i * 3 + 2];
      outPos[bi] = x * m[0] + y * m[3] + z * m[6] + wx;
      outPos[bi + 1] = x * m[1] + y * m[4] + z * m[7] + wy;
      outPos[bi + 2] = x * m[2] + y * m[5] + z * m[8] + wz;

      const nx = this.bodyNrm[i * 3];
      const ny = this.bodyNrm[i * 3 + 1];
      const nz = this.bodyNrm[i * 3 + 2];
      outNrm[bi] = nx * m[0] + ny * m[3] + nz * m[6];
      outNrm[bi + 1] = nx * m[1] + ny * m[4] + nz * m[7];
      outNrm[bi + 2] = nx * m[2] + ny * m[5] + nz * m[8];
    }
  }
}

export interface BouquetStats {
  angleDeg: number;
  bloom: number;
  letters: number;
  isIntro: boolean;
}

export class BouquetEngine {
  private fixedPos: Float32Array;
  private fixedNrm: Float32Array;
  private fixedCount: number;
  private petalEnd: number;
  private bouquetCount: number;
  private totalPoints: number;

  private color: Float32Array;
  private material: Uint8Array;
  private lilies: Lilies;
  private butterfly: Butterfly;
  private flyPos: Float32Array;
  private flyNrm: Float32Array;

  private chunks: Chunk[];
  private chunkPaper: Uint8Array;
  private hero: RGB;

  // Intro particle state
  private arrive: Float32Array;
  private pickIds: Int32Array;
  private pickArrive: Float32Array;
  private startNormX: Float32Array;
  private startNormY: Float32Array;
  private driftNormX: Float32Array;
  private driftNormY: Float32Array;
  private trailWorld: RGB[];

  // Per-viewport glyph atlas & frame buffers
  private width = 0;
  private height = 0;
  private cellW = 6;
  private cellH = 10;
  private cols = 0;
  private rows = 0;
  private cx = 0;
  private cy = 0;
  private focal = 1;

  private atlasChars = '';
  private blankIndex = 0;
  private glyphInk: Float32Array[] = [];
  private tokenMap: Int32Array[] = [];
  private imageData: ImageData | null = null;
  private pixelBuf32: Uint32Array | null = null;

  // Pre-allocated cell raster buffers
  private nearBuf = new Float32Array(0);
  private countBuf = new Int32Array(0);
  private colRBuf = new Float32Array(0);
  private colGBuf = new Float32Array(0);
  private colBBuf = new Float32Array(0);
  private sparkleBuf = new Float32Array(0);
  private matBuf = new Uint8Array(0);
  private charBuf = new Int32Array(0);
  private contactBuf = new Float32Array(0);
  private bloomArr: Float32Array;

  constructor() {
    const spacing = 0.032;
    const coarse = 0.048;
    const { lilies: lilyDirs, roses: roseDirs } = arrange();
    const rng = new RNG(SEED + 1);
    const pb = new PointsBuilder();

    buildPaper(pb, spacing * PAPER_GRAIN);
    buildRibbon(pb, coarse / 1.5);
    buildLeaves(pb, rng, spacing, roseDirs, lilyDirs);
    const kept = buildRose(pb, [0, 1, 0], ROSE_PINK, ROSE_PINK_DARK, 0, spacing * 1.1, [[0, 1, 0]], null);
    for (const axis of roseDirs) {
      const cream = rng.random() < ROSE_CREAM_RATIO;
      const light = cream ? ROSE_CREAM : ROSE_PINK;
      const dark = cream ? ROSE_CREAM_DARK : ROSE_PINK_DARK;
      buildRose(pb, axis, light, dark, rng.uniform(0, TAU), spacing * 1.1, lilyDirs, kept);
    }

    this.fixedCount = pb.total;
    this.fixedPos = new Float32Array(pb.donePos);
    this.fixedNrm = new Float32Array(pb.doneNrm);

    this.lilies = new Lilies(lilyDirs, spacing);
    this.bloomArr = new Float32Array(this.lilies.count);
    this.petalEnd = this.fixedCount + this.lilies.petalsCount;
    this.bouquetCount = this.fixedCount + this.lilies.totalCount;

    this.butterfly = new Butterfly(coarse / 2.0);
    this.flyPos = new Float32Array(this.butterfly.totalCount * 3);
    this.flyNrm = new Float32Array(this.butterfly.totalCount * 3);
    this.totalPoints = this.bouquetCount + this.butterfly.totalCount;

    this.color = new Float32Array(this.totalPoints * 3);
    this.material = new Uint8Array(this.totalPoints);

    this.color.set(pb.doneCol, 0);
    this.color.set(this.lilies.color, this.fixedCount * 3);
    this.color.set(this.butterfly.color, this.bouquetCount * 3);

    this.material.set(pb.doneMat, 0);
    this.material.set(this.lilies.material, this.fixedCount);
    this.material.set(this.butterfly.material, this.bouquetCount);

    this.chunks = [
      ...pb.chunks,
      ...this.lilies.chunks.map((c) => ({ ...c, start: this.fixedCount + c.start })),
    ];
    this.chunkPaper = new Uint8Array(this.chunks.length);
    for (let i = 0; i < this.chunks.length; i++) {
      this.chunkPaper[i] = this.material[this.chunks[i].start] === PAPER_M ? 1 : 0;
    }

    const heroOrigin = this.lilies.origins[CLOSEUP_LILY];
    const heroAxis = this.lilies.frames[CLOSEUP_LILY][1];
    this.hero = [
      heroOrigin[0] + heroAxis[0] * 0.45,
      heroOrigin[1] + heroAxis[1] * 0.45,
      heroOrigin[2] + heroAxis[2] * 0.45,
    ];

    // Precompute intro plan
    this.arrive = new Float32Array(this.bouquetCount);
    const introRng = new RNG(5);
    const weights = new Float32Array(this.bouquetCount);
    for (let i = 0; i < this.bouquetCount; i++) {
      const y =
        i < this.fixedCount
          ? this.fixedPos[i * 3 + 1]
          : this.lilies.origins[this.lilies.owner[i - this.fixedCount]][1];
      const climb = clamp((y + 5.2) / 7.0, 0, 1);
      const m = this.material[i];
      const isWrap = m === PAPER_M || m === RIBBON_M;
      const isLily = m === LILY_M || m === STAMEN_M || m === DEW_M;
      const rawArrive = isWrap ? 0.7 * climb : isLily ? 0.02 + 0.8 * climb : 0.05 + 0.8 * climb;
      const jitter = introRng.uniform(-0.03, 0.03);
      this.arrive[i] = INTRO_FLIGHT + clamp(rawArrive + jitter, 0, 1) * (0.98 - INTRO_FLIGHT);
      weights[i] = isLily ? 2.0 : 1.0;
    }

    const dotCount = Math.min(12000, Math.floor(this.bouquetCount * 0.25));
    const scores = new Float32Array(this.bouquetCount);
    const indices = new Int32Array(this.bouquetCount);
    for (let i = 0; i < this.bouquetCount; i++) {
      scores[i] = introRng.random() / weights[i];
      indices[i] = i;
    }
    indices.sort((a, b) => scores[a] - scores[b]);
    this.pickIds = indices.slice(0, dotCount);
    this.pickIds.sort((a, b) => a - b);
    this.pickArrive = new Float32Array(dotCount);
    this.startNormX = new Float32Array(dotCount);
    this.startNormY = new Float32Array(dotCount);
    this.driftNormX = new Float32Array(dotCount);
    this.driftNormY = new Float32Array(dotCount);

    this.trailWorld = [];
    for (let i = 0; i < 240; i++) {
      const u = i / 239;
      this.trailWorld.push(Butterfly.path((u - 1.0) * INTRO_SECONDS));
    }

    for (let i = 0; i < dotCount; i++) {
      const id = this.pickIds[i];
      this.pickArrive[i] = this.arrive[id];
      this.driftNormX[i] = introRng.normal(0, 0.1);
      this.driftNormY[i] = introRng.uniform(0.02, 0.16);
      // Random offset on start stored in startNormX/Y as normal jitter, trail base added per viewport
      this.startNormX[i] = introRng.normal(0, 0.022);
      this.startNormY[i] = introRng.normal(0, 0.022);
    }

    this.initTokens();
  }

  private initTokens() {
    const set = new Set<string>();
    for (const grp of TOKENS) {
      for (const str of grp) {
        for (const ch of str) set.add(ch);
      }
    }
    this.atlasChars = Array.from(set).sort().join('');
    this.blankIndex = this.atlasChars.indexOf(' ');
    this.tokenMap = [];
    for (const grp of TOKENS) {
      for (const str of grp) {
        const arr = new Int32Array(str.length);
        for (let i = 0; i < str.length; i++) arr[i] = this.atlasChars.indexOf(str[i]);
        this.tokenMap.push(arr);
      }
    }
  }

  resize(width: number, height: number) {
    if (width === this.width && height === this.height) return;
    this.width = Math.max(200, width);
    this.height = Math.max(200, height);
    this.cx = this.width / 2;
    this.cy = this.height / 2;

    // Fit cleanly on both mobile portrait and desktop landscape
    const isCompact = this.width < 600;
    const refScale = isCompact
      ? clamp(this.width / 390, 0.86, 1.05) * 0.9
      : clamp(Math.min(this.width / 820, this.height / 960), 0.92, 1.3);
    const fontSize = Math.max(8, Math.round(CHAR_SIZE * refScale));
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d')!;
    const fontSpec = `700 ${fontSize}px "JetBrains Mono", Consolas, Menlo, monospace`;
    mCtx.font = fontSpec;
    this.cellW = Math.max(5, Math.ceil(mCtx.measureText('0').width));
    this.cellH = Math.max(8, Math.round(fontSize * LINE_HEIGHT));

    this.cols = Math.ceil(this.width / this.cellW);
    this.rows = Math.ceil(this.height / this.cellH);
    this.focal = Math.min(this.width / VIEW_WIDTH, this.height / 9.2) * CAMERA_DISTANCE;

    // Build glyph ink atlas (gray float 0..1 per pixel of cell)
    measureCanvas.width = this.cellW;
    measureCanvas.height = this.cellH;
    this.glyphInk = [];
    for (let i = 0; i < this.atlasChars.length; i++) {
      mCtx.fillStyle = '#000';
      mCtx.fillRect(0, 0, this.cellW, this.cellH);
      mCtx.font = fontSpec;
      mCtx.fillStyle = '#fff';
      mCtx.textBaseline = 'middle';
      mCtx.fillText(this.atlasChars[i], 0, this.cellH * 0.54);
      const data = mCtx.getImageData(0, 0, this.cellW, this.cellH).data;
      const arr = new Float32Array(this.cellW * this.cellH);
      for (let p = 0; p < arr.length; p++) {
        const ink = data[p * 4] / 255.0;
        arr[p] = CELL_FILL + (1.0 - CELL_FILL) * ink;
      }
      this.glyphInk.push(arr);
    }

    const total = this.rows * this.cols;
    this.nearBuf = new Float32Array(total);
    this.countBuf = new Int32Array(total);
    this.colRBuf = new Float32Array(total);
    this.colGBuf = new Float32Array(total);
    this.colBBuf = new Float32Array(total);
    this.sparkleBuf = new Float32Array(total);
    this.matBuf = new Uint8Array(total);
    this.charBuf = new Int32Array(total);
    this.contactBuf = new Float32Array(total);

    this.imageData = new ImageData(this.width, this.height);
    this.pixelBuf32 = new Uint32Array(this.imageData.data.buffer);
  }

  render(
    ctx: CanvasRenderingContext2D,
    seconds: number,
    extraYaw = 0,
    allowCloseup = true
  ): BouquetStats {
    if (!this.imageData || !this.pixelBuf32) {
      return { angleDeg: 0, bloom: 0, letters: 0, isIntro: true };
    }

    const t = INTRO_SECONDS > 0 ? seconds / INTRO_SECONDS : 1.0;
    const isIntro = t < 1.0;
    const loopSec = seconds - INTRO_SECONDS;
    const phase = TAU * ((((loopSec / LOOP_SECONDS) % 1.0) + 1.0) % 1.0);
    const animSeconds = isIntro ? (t - 1.0) * INTRO_SECONDS : (phase * LOOP_SECONDS) / TAU;

    const yaw = phase + CLOSEUP_SLOWDOWN * Math.sin(phase) + (START_ANGLE * Math.PI) / 180 + extraYaw;
    const tilt = (CAMERA_TILT * Math.PI) / 180;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(tilt);
    const sx = Math.sin(tilt);

    const viewMat = new Float32Array([1, 0, 0, 0, cx, -sx, 0, sx, cx]);
    // turn = (view @ yawMat).T
    const turn = new Float32Array([
      cy,
      sx * sy,
      -cx * sy,
      0,
      cx,
      sx,
      sy,
      -sx * cy,
      cx * cy,
    ]);

    let close = 0.0;
    if (!isIntro && allowCloseup) {
      const [begin, full, leave, end] = CLOSEUP_TIMES;
      const u = phase / TAU;
      close = smoothstep(begin, full, u) * smoothstep(end, leave, u);
    }
    const zoom = Math.pow(CLOSEUP_ZOOM, close);
    const shift = (1.0 - 1.0 / zoom) / (1.0 - 1.0 / CLOSEUP_ZOOM);

    const hx = this.hero[0] * turn[0] + this.hero[1] * turn[3] + this.hero[2] * turn[6];
    const hy = this.hero[0] * turn[1] + this.hero[1] * turn[4] + this.hero[2] * turn[7];
    const panX = hx * shift;
    const panY = -CENTER_HEIGHT * (1.0 - shift) + hy * shift;

    let bloomSum = 0;
    for (let i = 0; i < this.lilies.count; i++) {
      const order = 0.3 - (0.3 * i) / Math.max(1, this.lilies.count - 1);
      const opened = smoothstep(
        0,
        1,
        ((t - BLOOM_START) / (BLOOM_END - BLOOM_START)) * 1.3 - order
      );
      const bl = opened * (1.0 - BREATH * (0.5 + 0.5 * Math.sin(2 * phase + this.lilies.offset[i])));
      this.bloomArr[i] = bl;
      bloomSum += bl;
    }

    this.lilies.updateCurves(this.bloomArr);
    this.lilies.prepareFrameTransforms(turn);
    this.butterfly.computePose(animSeconds, viewMat, this.flyPos, this.flyNrm);

    const totalCells = this.rows * this.cols;
    this.nearBuf.fill(Infinity);
    this.countBuf.fill(0);
    this.colRBuf.fill(0);
    this.colGBuf.fill(0);
    this.colBBuf.fill(0);
    this.sparkleBuf.fill(0);
    this.matBuf.fill(EMPTY_M);

    const zoomInvSqrt = 0.04 / Math.sqrt(zoom);
    const cols = this.cols;
    const rows = this.rows;
    const cellW = this.cellW;
    const cellH = this.cellH;
    const focalZoom = this.focal * zoom;
    const camCx = this.cx;
    const camCy = this.cy;

    // Select visible chunks
    const activeChunks: number[] = [];
    for (let ci = 0; ci < this.chunks.length; ci++) {
      const ch = this.chunks[ci];
      const cxW = ch.center[0] * turn[0] + ch.center[1] * turn[3] + ch.center[2] * turn[6];
      const cyW = ch.center[0] * turn[1] + ch.center[1] * turn[4] + ch.center[2] * turn[7];
      const czW = ch.center[0] * turn[2] + ch.center[1] * turn[5] + ch.center[2] * turn[8];
      const scale = focalZoom / (CAMERA_DISTANCE - czW);
      const reach = ch.radius * scale * 1.15;
      if (Math.abs(scale * (cxW - panX)) >= camCx + reach) continue;
      if (Math.abs(scale * (cyW - panY)) >= camCy + reach) continue;
      const az = ch.axis[0] * turn[2] + ch.axis[1] * turn[5] + ch.axis[2] * turn[8];
      if (!(az > ch.hidden || (isIntro && this.chunkPaper[ci]))) continue;
      activeChunks.push(ci);
    }

    // Pass 1: Z-buffer closest depth per cell
    const stride = this.width < 600 && zoom < 1.35 ? 2 : 1;
    const visitRange = (start: number, end: number, stepStride: number, onPoint: (id: number, x: number, y: number, z: number, cell: number, d: number) => void) => {
      for (let id = start; id < end; id += stepStride) {
        if (isIntro && id < this.bouquetCount && t < this.arrive[id]) continue;
        let px: number, py: number, pz: number;
        if (id < this.fixedCount) {
          const i3 = id * 3;
          const fx = this.fixedPos[i3], fy = this.fixedPos[i3 + 1], fz = this.fixedPos[i3 + 2];
          px = fx * turn[0] + fy * turn[3] + fz * turn[6];
          py = fx * turn[1] + fy * turn[4] + fz * turn[7];
          pz = fx * turn[2] + fy * turn[5] + fz * turn[8];
        } else if (id < this.petalEnd) {
          this.lilies.setPetalPos(id - this.fixedCount, this.bloomArr);
          px = this.lilies.outX; py = this.lilies.outY; pz = this.lilies.outZ;
        } else if (id < this.bouquetCount) {
          this.lilies.setStamenPos(id - this.petalEnd, this.bloomArr);
          px = this.lilies.outX; py = this.lilies.outY; pz = this.lilies.outZ;
        } else {
          const bi = (id - this.bouquetCount) * 3;
          px = this.flyPos[bi]; py = this.flyPos[bi + 1]; pz = this.flyPos[bi + 2];
        }
        const d = CAMERA_DISTANCE - pz;
        if (d <= 0.5) continue;
        const sc = focalZoom / d;
        const sx2 = camCx + sc * (px - panX);
        const sy2 = camCy - sc * (py - panY);
        const col = Math.floor(sx2 / cellW);
        const row = Math.floor(sy2 / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
        onPoint(id, px, py, pz, row * cols + col, d);
      }
    };

    for (const ci of activeChunks) {
      const ch = this.chunks[ci];
      visitRange(ch.start, ch.start + ch.count, stride, (id, _px, _py, _pz, cell, d) => {
        if (d < this.nearBuf[cell]) {
          this.nearBuf[cell] = d;
          this.matBuf[cell] = this.material[id];
        }
      });
    }
    // Butterfly
    visitRange(this.bouquetCount, this.totalPoints, 1, (id, _px, _py, _pz, cell, d) => {
      if (d < this.nearBuf[cell]) {
        this.nearBuf[cell] = d;
        this.matBuf[cell] = this.material[id];
      }
    });

    // Pass 2: Shade front-surface points and accumulate into cells
    const shadePoint = (id: number, px: number, py: number, pz: number, cell: number, d: number) => {
      const nearD = this.nearBuf[cell];
      if (d > nearD + zoomInvSqrt) return;

      let nx = 0, ny = 0, nz = 1;
      if (id < this.fixedCount) {
        const i3 = id * 3;
        const fx = this.fixedNrm[i3], fy = this.fixedNrm[i3 + 1], fz = this.fixedNrm[i3 + 2];
        nx = fx * turn[0] + fy * turn[3] + fz * turn[6];
        ny = fx * turn[1] + fy * turn[4] + fz * turn[7];
        nz = fx * turn[2] + fy * turn[5] + fz * turn[8];
      } else if (id < this.petalEnd) {
        this.lilies.setPetalNormal(id - this.fixedCount);
        nx = this.lilies.outX; ny = this.lilies.outY; nz = this.lilies.outZ;
      } else if (id < this.bouquetCount) {
        this.lilies.setStamenNormal(id - this.petalEnd);
        nx = this.lilies.outX; ny = this.lilies.outY; nz = this.lilies.outZ;
      } else {
        const bi = (id - this.bouquetCount) * 3;
        nx = this.flyNrm[bi]; ny = this.flyNrm[bi + 1]; nz = this.flyNrm[bi + 2];
      }

      const vx = -px;
      const vy = -py;
      const vz = CAMERA_DISTANCE - pz;
      const vLen = Math.hypot(vx, vy, vz) || 1e-9;
      const vnx = vx / vLen, vny = vy / vLen, vnz = vz / vLen;

      let facing = nx * vnx + ny * vny + nz * vnz;
      if (facing < 0) {
        nx = -nx; ny = -ny; nz = -nz;
        facing = -facing;
      }

      const key = nx * KEY_LIGHT[0] + ny * KEY_LIGHT[1] + nz * KEY_LIGHT[2];
      const diffuse = Math.max((key + 0.35) / 1.35, 0.0);
      const rimDot = Math.max(nx * RIM_LIGHT[0] + ny * RIM_LIGHT[1] + nz * RIM_LIGHT[2], 0.0);
      const rim = rimDot * Math.pow(1.0 - Math.abs(facing), 2);
      const hxL = KEY_LIGHT[0] + vnx, hyL = KEY_LIGHT[1] + vny, hzL = KEY_LIGHT[2] + vnz;
      const hLen = Math.hypot(hxL, hyL, hzL) || 1e-9;
      const mirror = Math.max((nx * hxL + ny * hyL + nz * hzL) / hLen, 0.0);

      const mat = this.material[id];
      const shine = SHINE_BY_MAT[mat];
      const ambient = AMBIENT_BY_MAT[mat];
      const light = ambient + (1.1 - ambient) * diffuse + 0.3 * rim;

      const c3 = id * 3;
      let r = this.color[c3] * light;
      let g = this.color[c3 + 1] * light;
      let b = this.color[c3 + 2] * light;

      if (mat === LILY_M || mat === DEW_M) {
        const shadow = clamp(1.05 - light, 0.0, 0.5) * 2.0;
        r *= 1.0 + shadow * (PETAL_SHADOW[0] / 255.0 - 1.0);
        g *= 1.0 + shadow * (PETAL_SHADOW[1] / 255.0 - 1.0);
        b *= 1.0 + shadow * (PETAL_SHADOW[2] / 255.0 - 1.0);
      }

      const spec = 255.0 * shine * Math.pow(mirror, 24);
      r += spec;
      g += spec;
      b += spec;

      if (isIntro && id < this.bouquetCount) {
        const age = (t - this.arrive[id]) * INTRO_SECONDS;
        const fresh = 0.7 * Math.exp(-age / INTRO_GLOW);
        r += (255 - r) * fresh;
        g += (244 - g) * fresh;
        b += (248 - b) * fresh;
      }

      this.colRBuf[cell] += r;
      this.colGBuf[cell] += g;
      this.colBBuf[cell] += b;
      this.countBuf[cell] += 1;

      if (mat === DEW_M) {
        const gl = smoothstep(0.9, 0.985, mirror);
        if (gl > 0.2 && gl > this.sparkleBuf[cell]) {
          this.sparkleBuf[cell] = gl;
        }
      }
    };

    for (const ci of activeChunks) {
      const ch = this.chunks[ci];
      visitRange(ch.start, ch.start + ch.count, stride, shadePoint);
    }
    visitRange(this.bouquetCount, this.totalPoints, 1, shadePoint);

    // Contact shadow + normalize colors + dew sparkles
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const cell = row * cols + col;
        const cnt = this.countBuf[cell];
        if (cnt === 0) {
          this.contactBuf[cell] = 1.0;
          continue;
        }
        const nCenter = this.nearBuf[cell];
        const nUp = row > 0 && Number.isFinite(this.nearBuf[cell - cols]) ? this.nearBuf[cell - cols] : 99.0;
        const nDn = row < rows - 1 && Number.isFinite(this.nearBuf[cell + cols]) ? this.nearBuf[cell + cols] : 99.0;
        const nLf = col > 0 && Number.isFinite(this.nearBuf[cell - 1]) ? this.nearBuf[cell - 1] : 99.0;
        const nRt = col < cols - 1 && Number.isFinite(this.nearBuf[cell + 1]) ? this.nearBuf[cell + 1] : 99.0;
        const closest = Math.min(nUp, nDn, nLf, nRt);
        const contact = (1.0 - OUTLINE * smoothstep(0.1, 0.5, nCenter - closest)) * BRIGHTNESS;
        const inv = contact / cnt;

        let r = this.colRBuf[cell] * inv;
        let g = this.colGBuf[cell] * inv;
        let b = this.colBBuf[cell] * inv;

        const sp = Math.min(this.sparkleBuf[cell], 1.0);
        if (sp > 0) {
          r += (255 - r) * sp;
          g += (255 - g) * sp;
          b += (255 - b) * sp;
          if (sp > 0.45) this.matBuf[cell] = DEW_M;
        }

        const heightNorm = (row + 0.5) / rows;
        const fade = 1.0 - 0.92 * close * smoothstep(0.76, 0.93, heightNorm);
        this.colRBuf[cell] = r * fade;
        this.colGBuf[cell] = g * fade;
        this.colBBuf[cell] = b * fade;
      }
    }

    // Close tiny 1-cell gaps
    for (let pass = 0; pass < 2; pass++) {
      for (let row = 1; row < rows - 1; row++) {
        for (let col = 1; col < cols - 1; col++) {
          const cell = row * cols + col;
          const nC = Number.isFinite(this.nearBuf[cell]) ? this.nearBuf[cell] : 99.0;
          const nL = Number.isFinite(this.nearBuf[cell - 1]) ? this.nearBuf[cell - 1] : 99.0;
          const nR = Number.isFinite(this.nearBuf[cell + 1]) ? this.nearBuf[cell + 1] : 99.0;
          const maxLR = Math.max(nL, nR);
          if (maxLR < 99.0 && nC > maxLR + 0.09 && Math.abs(nL - nR) < 0.16) {
            this.colRBuf[cell] = 0.5 * (this.colRBuf[cell - 1] + this.colRBuf[cell + 1]);
            this.colGBuf[cell] = 0.5 * (this.colGBuf[cell - 1] + this.colGBuf[cell + 1]);
            this.colBBuf[cell] = 0.5 * (this.colBBuf[cell - 1] + this.colBBuf[cell + 1]);
            this.matBuf[cell] = this.matBuf[cell - 1];
            this.nearBuf[cell] = maxLR;
            this.countBuf[cell] = 1;
          }
          const nU = Number.isFinite(this.nearBuf[cell - cols]) ? this.nearBuf[cell - cols] : 99.0;
          const nD = Number.isFinite(this.nearBuf[cell + cols]) ? this.nearBuf[cell + cols] : 99.0;
          const maxUD = Math.max(nU, nD);
          if (maxUD < 99.0 && nC > maxUD + 0.09 && Math.abs(nU - nD) < 0.16) {
            this.colRBuf[cell] = 0.5 * (this.colRBuf[cell - cols] + this.colRBuf[cell + cols]);
            this.colGBuf[cell] = 0.5 * (this.colGBuf[cell - cols] + this.colGBuf[cell + cols]);
            this.colBBuf[cell] = 0.5 * (this.colBBuf[cell - cols] + this.colBBuf[cell + cols]);
            this.matBuf[cell] = this.matBuf[cell - cols];
            this.nearBuf[cell] = maxUD;
            this.countBuf[cell] = 1;
          }
        }
      }
    }

    // Clear pixel buffer with BACKGROUND = (5, 5, 5)
    const bgPacked = (255 << 24) | (5 << 16) | (5 << 8) | 5;
    this.pixelBuf32.fill(bgPacked);

    let letters = 0;
    for (let row = 0; row < rows; row++) {
      const y0 = row * cellH;
      const yMax = Math.min(cellH, this.height - y0);
      for (let col = 0; col < cols; col++) {
        const cell = row * cols + col;
        if (this.countBuf[cell] === 0) continue;
        const r = clamp(this.colRBuf[cell], 0, 255);
        const g = clamp(this.colGBuf[cell], 0, 255);
        const b = clamp(this.colBBuf[cell], 0, 255);
        const light = 0.3 * r + 0.59 * g + 0.11 * b;
        if (light < 6) continue;

        const tokIdx = this.matBuf[cell] * 3 + (light > 52 ? 1 : 0) + (light > 118 ? 1 : 0);
        const tok = this.tokenMap[tokIdx];
        const chIdx = tok[(col + 5 * row) % tok.length];
        if (chIdx === this.blankIndex) continue;
        letters++;

        const glyph = this.glyphInk[chIdx];
        const x0 = col * cellW;
        const xMax = Math.min(cellW, this.width - x0);
        for (let py = 0; py < yMax; py++) {
          const rowBase = (y0 + py) * this.width + x0;
          const gBase = py * cellW;
          for (let px = 0; px < xMax; px++) {
            const ink = glyph[gBase + px];
            const pr = (r * ink) | 0;
            const pg = (g * ink) | 0;
            const pb = (b * ink) | 0;
            this.pixelBuf32[rowBase + px] = (255 << 24) | (pb << 16) | (pg << 8) | pr;
          }
        }
      }
    }

    // Intro glowing particle dust flying from butterfly spiral trail
    if (isIntro) {
      const dot = Math.max(1, Math.round((INTRO_DOT_SIZE * this.width) / 1080));
      // Project trail points
      const trailX = new Float32Array(this.trailWorld.length);
      const trailY = new Float32Array(this.trailWorld.length);
      for (let i = 0; i < this.trailWorld.length; i++) {
        const w = this.trailWorld[i];
        const vx = w[0];
        const vy = w[1] * cx - w[2] * sx + CENTER_HEIGHT;
        const vz = CAMERA_DISTANCE - (w[1] * sx + w[2] * cx);
        const sc = this.focal / vz;
        trailX[i] = camCx + sc * vx;
        trailY[i] = camCy - sc * vy;
      }

      for (let i = 0; i < this.pickIds.length; i++) {
        const p = 1.0 + (t - this.pickArrive[i]) / INTRO_FLIGHT;
        if (p <= 0 || p >= 1) continue;
        const id = this.pickIds[i];
        let px: number, py: number, pz: number;
        if (id < this.fixedCount) {
          const i3 = id * 3;
          const fx = this.fixedPos[i3], fy = this.fixedPos[i3 + 1], fz = this.fixedPos[i3 + 2];
          px = fx * turn[0] + fy * turn[3] + fz * turn[6];
          py = fx * turn[1] + fy * turn[4] + fz * turn[7];
          pz = fx * turn[2] + fy * turn[5] + fz * turn[8];
        } else if (id < this.petalEnd) {
          this.lilies.setPetalPos(id - this.fixedCount, this.bloomArr);
          px = this.lilies.outX; py = this.lilies.outY; pz = this.lilies.outZ;
        } else {
          this.lilies.setStamenPos(id - this.petalEnd, this.bloomArr);
          px = this.lilies.outX; py = this.lilies.outY; pz = this.lilies.outZ;
        }
        const d = CAMERA_DISTANCE - pz;
        if (d <= 0.5) continue;
        const sc = focalZoom / d;
        const tx = camCx + sc * (px - panX);
        const ty = camCy - sc * (py - panY);

        const launch = clamp(this.pickArrive[i] - INTRO_FLIGHT, 0, 1) * (trailX.length - 1);
        const lIdx = Math.min(Math.floor(launch), trailX.length - 2);
        const lf = launch - lIdx;
        const sx0 = trailX[lIdx] + (trailX[lIdx + 1] - trailX[lIdx]) * lf + this.startNormX[i] * this.width;
        const sy0 = trailY[lIdx] + (trailY[lIdx + 1] - trailY[lIdx]) * lf + this.startNormY[i] * this.width;

        const ease = smoothstep(0, 1, p);
        const arc = Math.sin(Math.PI * p);
        const x = Math.round(sx0 * (1 - ease) + tx * ease + this.driftNormX[i] * this.width * arc);
        const y = Math.round(sy0 * (1 - ease) + ty * ease + this.driftNormY[i] * this.width * arc);
        if (x < 0 || y < 0 || x >= this.width - dot || y >= this.height - dot) continue;

        const c3 = id * 3;
        const cr = this.color[c3], cg = this.color[c3 + 1], cb = this.color[c3 + 2];
        const peak = Math.max(cr, cg, cb, 1.0);
        const boost = Math.max(1.0, 185.0 / peak);
        const dustT = 0.85 * Math.pow(1.0 - p, 1.5);
        const dr = clamp(cr * boost + (DUST_COLOR[0] - cr * boost) * dustT, 0, 255) | 0;
        const dg = clamp(cg * boost + (DUST_COLOR[1] - cg * boost) * dustT, 0, 255) | 0;
        const db = clamp(cb * boost + (DUST_COLOR[2] - cb * boost) * dustT, 0, 255) | 0;
        const packed = (255 << 24) | (db << 16) | (dg << 8) | dr;

        for (let dy = 0; dy < dot; dy++) {
          const rowBase = (y + dy) * this.width + x;
          for (let dx = 0; dx < dot; dx++) {
            this.pixelBuf32[rowBase + dx] = packed;
          }
        }
      }
    }

    ctx.putImageData(this.imageData, 0, 0);

    return {
      angleDeg: (((yaw * 180) / Math.PI) % 360 + 360) % 360,
      bloom: bloomSum / this.lilies.count,
      letters,
      isIntro,
    };
  }
}
