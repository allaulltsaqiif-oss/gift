/**
 * =====================================================================
 *  TULIP BOUQUET ENGINE — Faithful 3D Procedural Port from Python
 *  Preserves the exact bouquet silhouette, 12-tulip dome layout,
 *  6-petal tulip curves (polynomial fit, veins, flames, golden base,
 *  dew drops, stamens & pistil), pleated double-layer wrapping paper,
 *  satin bow & flowing tails, 20 phyllotaxis leaves, 40 baby's breath
 *  sprays, 30 drifting 3D petals, warm volumetric sun rays, twinkling
 *  dust glyphs, contact occlusion/outline, and ASCII token shader.
 *
 *  Also exposes a matching Single Tulip renderer for the Final Surprise.
 * =====================================================================
 */
(function (global) {
  "use strict";

  const TAU = Math.PI * 2;

  /* -------------------------------------------------------------------
   *  Exact Constants from the Reference Python Script
   * ------------------------------------------------------------------- */
  const CONST = {
    SEED: 7,
    TULIPS: [
      [0.05, -1.05], [-1.00, -0.85], [0.98, -0.72],
      [-1.60, -0.15], [1.55, -0.15], [-0.52, -0.20],
      [0.55, -0.15], [-1.12, 0.62], [1.08, 0.66],
      [0.08, 0.62], [-0.45, 1.25], [0.62, 1.30],
    ],
    TULIP_HEIGHT: 1.24,
    TULIP_WIDTH: 1.16,
    DEW_PER_PETAL: 3,
    LEAF_COUNT: 20,
    SPRAY_COUNT: 40,
    BLOSSOMS_PER_SPRAY: 11,

    TURN_ANGLE: -22.77,
    SWAY: 0.05,
    LEAN: 4.570,
    BREATH: 0.22,
    CAMERA_TILT: 20.0,
    CAMERA_DISTANCE: 17.0,
    VIEW_WIDTH: 5.7,
    CENTER_HEIGHT: -0.55,

    SUN_SHADOW: 0.30,
    SUN_SHIFT: -0.891,
    DUST_COUNT: 70,
    RAY_LIGHT: 0.30,

    PETAL_COUNT: 30,
    PETAL_SIZE: [0.17, 0.30],

    CELL_FILL: 0.42,
    BRIGHTNESS: 1.58,
    OUTLINE: 0.44,
    OCCLUSION: 0.52,
    TRANSLUCENCY: 0.44,

    BACKGROUND: [5, 5, 5], // Pure black matching the original Python script
    PETAL_PINK: [246, 112, 146],
    PETAL_DEEP: [206, 30, 86],
    PETAL_PALE: [255, 230, 226],
    PETAL_BASE: [244, 226, 170],
    STEM_COLOR: [112, 150, 70],
    LEAF_LIGHT: [116, 160, 66],
    LEAF_DARK: [22, 56, 26],
    TWIG_COLOR: [116, 136, 60],
    BLOSSOM_COLORS: [
      [255, 246, 224],
      [255, 246, 224],
      [236, 150, 168],
      [188, 196, 134],
    ],
    PAPER_LIGHT: [250, 228, 196],
    PAPER_DARK: [150, 108, 76],
    PAPER_EDGE: [255, 244, 216],
    RIBBON_LIGHT: [255, 176, 180],
    RIBBON_DARK: [176, 78, 92],
    SUN_COLOR: [255, 232, 198],
    SHADE_COLOR: [228, 184, 170],
    DUST_COLOR: [255, 206, 130],
    RAY_COLOR: [255, 176, 104],
    ANTHER_COLOR: [92, 62, 40],
    PISTIL_COLOR: [222, 218, 132],
    HUD_COLOR: "rgba(235, 230, 226, 0.88)",
    HUD_DIM: "rgba(165, 155, 152, 0.72)",
    KNOT: [0.0, -2.30, 0.0],
    TOKENS: [
      [" ", " ", " "],
      ["(;)", "tulip()", "tulip{}bloom()"],
      ["|;", "stem|", "stem()"],
      [";,", "leaf;", "leaf()"],
      ["*", "*o", "@*"],
      [":;", "wrap=", "paper[]="],
      ["=-", "bow()", "ribbon[]"],
      ["~", "·", "~"],
    ],
    SHINE: new Float32Array([0, 0.10, 0.08, 0.12, 0.05, 0.08, 0.40, 0.10]),
    AMBIENT: new Float32Array([0, 0.50, 0.42, 0.36, 0.66, 0.42, 0.50, 0.60]),
  };

  const EMPTY_M = 0, TULIP_M = 1, STEM_M = 2, LEAF_M = 3,
        BLOSSOM_M = 4, PAPER_M = 5, RIBBON_M = 6, PETAL_M = 7;

  /* -------------------------------------------------------------------
   *  Deterministic PRNG (Mulberry32 + Box-Muller Gaussian)
   * ------------------------------------------------------------------- */
  class SeededRNG {
    constructor(seed) {
      this.state = seed >>> 0;
      this._spare = null;
    }
    random() {
      let t = (this.state += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    uniform(lo, hi) {
      return lo + (hi - lo) * this.random();
    }
    int(max) {
      return Math.floor(this.random() * max);
    }
    normal() {
      if (this._spare !== null) {
        const v = this._spare;
        this._spare = null;
        return v;
      }
      let u = 0, v = 0;
      while (u === 0) u = this.random();
      while (v === 0) v = this.random();
      const mag = Math.sqrt(-2.0 * Math.log(u));
      this._spare = mag * Math.sin(TAU * v);
      return mag * Math.cos(TAU * v);
    }
  }

  /* -------------------------------------------------------------------
   *  Math Helpers (exact equivalents of NumPy helpers in Python)
   * ------------------------------------------------------------------- */
  function clamp(x, lo, hi) {
    return x < lo ? lo : x > hi ? hi : x;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutSine(t) {
    t = clamp(t, 0, 1);
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function mixColor(a, b, t, out) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  function normalize3(x, y, z) {
    const len = Math.max(Math.hypot(x, y, z), 1e-9);
    return [x / len, y / len, z / len];
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  const KEY_LIGHT = normalize3(-0.62, 0.55, 0.56);

  function domeHeight(x, z) {
    return 1.55 - 0.24 * x * x - 0.62 * z;
  }

  function flowerFrame(axis, spin) {
    const ref = Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const side = normalize3(...cross3(ref, axis));
    const other = cross3(side, axis);
    const c = Math.cos(spin), s = Math.sin(spin);
    return [
      [c * side[0] + s * other[0], c * side[1] + s * other[1], c * side[2] + s * other[2]],
      axis,
      [c * other[0] - s * side[0], c * other[1] - s * side[1], c * other[2] - s * side[2]],
    ];
  }

  // Row-vector times 3x3 matrix `frame` (matching Python `vec @ frame`)
  function mulFrame(x, y, z, f) {
    return [
      x * f[0][0] + y * f[1][0] + z * f[2][0],
      x * f[0][1] + y * f[1][1] + z * f[2][1],
      x * f[0][2] + y * f[1][2] + z * f[2][2],
    ];
  }

  // Exact degree-4 polynomial fit (5x5 Gaussian elimination) for exact tulip curves
  function polyfit4(xs, ys) {
    const n = 5;
    const A = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) row.push(Math.pow(xs[i], n - 1 - j));
      row.push(ys[i]);
      A.push(row);
    }
    for (let i = 0; i < n; i++) {
      let maxRow = i;
      for (let k = i + 1; k < n; k++) {
        if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
      }
      const tmp = A[i]; A[i] = A[maxRow]; A[maxRow] = tmp;
      const piv = A[i][i];
      for (let k = i + 1; k < n; k++) {
        const factor = A[k][i] / piv;
        for (let j = i; j <= n; j++) A[k][j] -= factor * A[i][j];
      }
    }
    const c = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = A[i][n];
      for (let j = i + 1; j < n; j++) s -= A[i][j] * c[j];
      c[i] = s / A[i][i];
    }
    return c;
  }

  function polyval4(c, x) {
    return (((c[0] * x + c[1]) * x + c[2]) * x + c[3]) * x + c[4];
  }

  const TULIP_KNOTS = [0.0, 0.14, 0.42, 0.75, 1.0];
  const PROFILE_CLOSED = [0.04, 0.25, 0.35, 0.27, 0.08];
  const PROFILE_OPENED_TARGET = [0.04, 0.29, 0.43, 0.41, 0.35];

  function bezier(p0, p1, p2, p3, n) {
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const u = 1 - t;
      const b0 = u * u * u;
      const b1 = 3 * t * u * u;
      const b2 = 3 * t * t * u;
      const b3 = t * t * t;
      out[i] = [
        b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
        b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
        b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2],
      ];
    }
    return out;
  }

  function pathLength(path) {
    let sum = 0;
    for (let i = 1; i < path.length; i++) {
      sum += Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1],
        path[i][2] - path[i - 1][2]
      );
    }
    return sum;
  }

  function resample(path, n) {
    const m = path.length;
    if (m === n) return path;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const pos = (i / Math.max(1, n - 1)) * (m - 1);
      const i0 = Math.floor(pos);
      const i1 = Math.min(m - 1, i0 + 1);
      const t = pos - i0;
      out[i] = [
        path[i0][0] + (path[i1][0] - path[i0][0]) * t,
        path[i0][1] + (path[i1][1] - path[i0][1]) * t,
        path[i0][2] + (path[i1][2] - path[i0][2]) * t,
      ];
    }
    return out;
  }

  // Compute central-difference surface normals for an [R x C] grid of [x,y,z]
  function computeGridNormals(grid, rows, cols) {
    const nrm = new Float32Array(rows * cols * 3);
    for (let r = 0; r < rows; r++) {
      const r0 = Math.max(0, r - 1), r1 = Math.min(rows - 1, r + 1);
      for (let c = 0; c < cols; c++) {
        const c0 = Math.max(0, c - 1), c1 = Math.min(cols - 1, c + 1);
        const ia = (r1 * cols + c) * 3, ib = (r0 * cols + c) * 3;
        const ic = (r * cols + c1) * 3, id = (r * cols + c0) * 3;
        const drx = grid[ia] - grid[ib], dry = grid[ia + 1] - grid[ib + 1], drz = grid[ia + 2] - grid[ib + 2];
        const dcx = grid[ic] - grid[id], dcy = grid[ic + 1] - grid[id + 1], dcz = grid[ic + 2] - grid[id + 2];
        const nx = dry * dcz - drz * dcy;
        const ny = drz * dcx - drx * dcz;
        const nz = drx * dcy - dry * dcx;
        const len = Math.max(Math.hypot(nx, ny, nz), 1e-9);
        const k = (r * cols + c) * 3;
        nrm[k] = nx / len; nrm[k + 1] = ny / len; nrm[k + 2] = nz / len;
      }
    }
    return nrm;
  }

  // Compact growable typed-array builder for bouquet geometry
  class PointBuilder {
    constructor() {
      this.cap = 16384;
      this.len = 0;
      this._alloc(this.cap);
      this.kind = [];
    }
    _alloc(cap) {
      this.ox = new Float32Array(cap); this.oy = new Float32Array(cap); this.oz = new Float32Array(cap);
      this.lx = new Float32Array(cap); this.ly = new Float32Array(cap); this.lz = new Float32Array(cap);
      this.dx = new Float32Array(cap); this.dy = new Float32Array(cap); this.dz = new Float32Array(cap);
      this.nx = new Float32Array(cap); this.ny = new Float32Array(cap); this.nz = new Float32Array(cap);
      this.dnx = new Float32Array(cap); this.dny = new Float32Array(cap); this.dnz = new Float32Array(cap);
      this.cr = new Float32Array(cap); this.cg = new Float32Array(cap); this.cb = new Float32Array(cap);
      this.mat = new Uint8Array(cap);
      this.item = new Uint16Array(cap);
      this.stage = new Float32Array(cap); // 0..1 staging reveal time
      this.bend = new Float32Array(cap);
    }
    _ensure(extra) {
      if (this.len + extra <= this.cap) return;
      let next = this.cap;
      while (next < this.len + extra) next *= 2;
      const copy = (old, Ctor) => { const arr = new Ctor(next); arr.set(old.subarray(0, this.len)); return arr; };
      this.ox = copy(this.ox, Float32Array); this.oy = copy(this.oy, Float32Array); this.oz = copy(this.oz, Float32Array);
      this.lx = copy(this.lx, Float32Array); this.ly = copy(this.ly, Float32Array); this.lz = copy(this.lz, Float32Array);
      this.dx = copy(this.dx, Float32Array); this.dy = copy(this.dy, Float32Array); this.dz = copy(this.dz, Float32Array);
      this.nx = copy(this.nx, Float32Array); this.ny = copy(this.ny, Float32Array); this.nz = copy(this.nz, Float32Array);
      this.dnx = copy(this.dnx, Float32Array); this.dny = copy(this.dny, Float32Array); this.dnz = copy(this.dnz, Float32Array);
      this.cr = copy(this.cr, Float32Array); this.cg = copy(this.cg, Float32Array); this.cb = copy(this.cb, Float32Array);
      this.mat = copy(this.mat, Uint8Array);
      this.item = copy(this.item, Uint16Array);
      this.stage = copy(this.stage, Float32Array);
      this.bend = copy(this.bend, Float32Array);
      this.cap = next;
    }
    newItem(k) {
      this.kind.push(k);
      return this.kind.length - 1;
    }
    push(ox, oy, oz, lx, ly, lz, openX, openY, openZ, nx, ny, nz, onx, ony, onz, r, g, b, mat, itemId, stage) {
      this._ensure(1);
      const i = this.len++;
      this.ox[i] = ox; this.oy[i] = oy; this.oz[i] = oz;
      this.lx[i] = lx; this.ly[i] = ly; this.lz[i] = lz;
      this.dx[i] = openX - lx; this.dy[i] = openY - ly; this.dz[i] = openZ - lz;
      this.nx[i] = nx; this.ny[i] = ny; this.nz[i] = nz;
      this.dnx[i] = onx - nx; this.dny[i] = ony - ny; this.dnz[i] = onz - nz;
      this.cr[i] = r; this.cg[i] = g; this.cb[i] = b;
      this.mat[i] = mat;
      this.item[i] = itemId;
      this.stage[i] = stage;
      const swayable = mat === TULIP_M || mat === STEM_M || mat === LEAF_M || mat === BLOSSOM_M;
      this.bend[i] = swayable ? Math.pow(clamp(oy / 4.0, 0, 1.3), 2) : 0;
    }
    finalize() {
      const n = this.len;
      const trim = (a) => a.subarray(0, n);
      return {
        count: n,
        ox: trim(this.ox), oy: trim(this.oy), oz: trim(this.oz),
        lx: trim(this.lx), ly: trim(this.ly), lz: trim(this.lz),
        dx: trim(this.dx), dy: trim(this.dy), dz: trim(this.dz),
        nx: trim(this.nx), ny: trim(this.ny), nz: trim(this.nz),
        dnx: trim(this.dnx), dny: trim(this.dny), dnz: trim(this.dnz),
        cr: trim(this.cr), cg: trim(this.cg), cb: trim(this.cb),
        mat: trim(this.mat),
        item: trim(this.item),
        stage: trim(this.stage),
        bend: trim(this.bend),
        kind: this.kind,
      };
    }
  }

  /* -------------------------------------------------------------------
   *  Shared Tube & Tulip Generators (exact Python formulas)
   * ------------------------------------------------------------------- */
  function addTube(builder, path, r0, r1, r2, spacing, colorFn, mat, itemId, stageLo, stageHi) {
    const n = Math.max(3, Math.floor(pathLength(path) / spacing));
    const center = resample(path, n);
    const maxR = Math.max(r0, r1, r2);
    const m = Math.max(6, Math.floor((TAU * maxR) / spacing));
    const colTmp = [0, 0, 0];

    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const r = t < 0.5 ? r0 + (r1 - r0) * (t * 2) : r1 + (r2 - r1) * ((t - 0.5) * 2);
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      const tang = normalize3(
        center[i1][0] - center[i0][0],
        center[i1][1] - center[i0][1],
        center[i1][2] - center[i0][2]
      );
      const side = normalize3(...cross3(tang, [0.31, 0.22, 0.92]));
      const up = cross3(side, tang);
      colorFn(t, colTmp);
      const st = stageLo + (stageHi - stageLo) * t;
      for (let j = 0; j < m; j++) {
        const a = (TAU * j) / m;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = side[0] * ca + up[0] * sa;
        const ny = side[1] * ca + up[1] * sa;
        const nz = side[2] * ca + up[2] * sa;
        const px = center[i][0] + nx * r;
        const py = center[i][1] + ny * r;
        const pz = center[i][2] + nz * r;
        builder.push(px, py, pz, 0, 0, 0, 0, 0, 0, nx, ny, nz, nx, ny, nz, colTmp[0], colTmp[1], colTmp[2], mat, itemId, st);
      }
    }
    return center;
  }

  function addStem(builder, endWorld, radius, color, mat, spacing, itemId, knot, stageLo, stageHi) {
    const end = [endWorld[0] - knot[0], endWorld[1] - knot[1], endWorld[2] - knot[2]];
    const path = bezier(
      [0, 0, 0],
      [end[0] * 0.15, end[1] * 0.35, end[2] * 0.15],
      [end[0] * 0.75, end[1] * 0.68, end[2] * 0.75],
      end,
      36
    );
    const col = color;
    addTube(builder, path, radius, radius, radius, spacing, (_t, out) => {
      out[0] = col[0]; out[1] = col[1]; out[2] = col[2];
    }, mat, itemId, stageLo, stageHi);
    return path;
  }

  function addTulipHead(builder, rng, anchor, axis, spin, size, deep, loose, spacing, itemId, stageBud, stagePetalEnd, customColors) {
    const frame = flowerFrame(axis, spin);
    const openedVals = PROFILE_CLOSED.map((c, i) => c + loose * (PROFILE_OPENED_TARGET[i] - c));
    const polyClosed = polyfit4(TULIP_KNOTS, PROFILE_CLOSED);
    const polyOpened = polyfit4(TULIP_KNOTS, openedVals);

    const rows = Math.max(10, Math.floor((1.25 * CONST.TULIP_HEIGHT) / spacing));
    const cols = Math.max(8, Math.floor(1.15 / spacing));

    const pinkCol = (customColors && customColors.pink) || CONST.PETAL_PINK;
    const deepCol = (customColors && customColors.deep) || CONST.PETAL_DEEP;
    const paleCol = (customColors && customColors.pale) || CONST.PETAL_PALE;
    const baseCol = (customColors && customColors.base) || CONST.PETAL_BASE;

    const cTmp = [0, 0, 0];
    const gridClosed = new Float32Array(rows * cols * 3);
    const gridOpened = new Float32Array(rows * cols * 3);
    const colGrid = new Float32Array(rows * cols * 3);

    for (let petal = 0; petal < 6; petal++) {
      const outer = petal % 2 === 0;
      const turn = rng.uniform(-0.10, 0.10);
      const tall = rng.uniform(0.93, 1.06);
      const lean = rng.uniform(-0.03, 0.05);
      const wave = rng.uniform(0, TAU);
      const dewDrops = [];
      if (outer) {
        for (let d = 0; d < CONST.DEW_PER_PETAL; d++) {
          dewDrops.push([rng.uniform(0.25, 0.85), rng.uniform(-0.7, 0.7), rng.uniform(0.026, 0.040)]);
        }
      }

      for (let ri = 0; ri < rows; ri++) {
        const s = rows === 1 ? 0 : ri / (rows - 1);
        const outline = Math.pow(Math.max(0, Math.sin(Math.PI * (0.15 + 0.62 * s))), 0.65)
                      * Math.pow(Math.max(0, 1 - Math.pow(s, 6)), 0.55);
        const pClosed = polyval4(polyClosed, s) * CONST.TULIP_WIDTH;
        const pOpened = polyval4(polyOpened, s) * CONST.TULIP_WIDTH;
        const sinPiS = Math.sin(Math.PI * s);
        const s2 = s * s, s5 = s2 * s2 * s, s6 = s5 * s;

        for (let ci = 0; ci < cols; ci++) {
          const u = cols === 1 ? 0 : -1 + (2 * ci) / (cols - 1);
          const absU = Math.abs(u);
          const angle = (TAU * petal) / 6 + turn + ((62 * Math.PI) / 180) * outline * u;
          const ca = Math.cos(angle), sa = Math.sin(angle);
          const widthScale = (outer ? 1.07 : 0.90) + 0.060 * u - 0.07 * u * u;
          const rib = 0.020 * Math.exp(-Math.pow(u / 0.10, 2)) * sinPiS;
          const ripple = 0.010 * Math.cos(u * 11) * sinPiS;
          const tipWave = 0.012 * Math.sin(5 * u + wave) * absU;

          // Closed coordinates
          const rc = pClosed * widthScale + rib + ripple + tipWave * s5;
          const hc = CONST.TULIP_HEIGHT * tall * s * (outer ? 1.0 : 1.04);
          const lc = mulFrame(rc * ca * size, hc * size, rc * sa * size, frame);

          // Opened coordinates
          const ro = pOpened * widthScale + lean * loose * s2 + rib + ripple + (tipWave + 0.05 * loose * (1 - u * u)) * s5;
          const ho = CONST.TULIP_HEIGHT * tall * s * (outer ? 1.0 : 1.04) - 0.035 * loose * s6;
          const lo = mulFrame(ro * ca * size, ho * size, ro * sa * size, frame);

          const k = (ri * cols + ci) * 3;
          gridClosed[k] = lc[0]; gridClosed[k + 1] = lc[1]; gridClosed[k + 2] = lc[2];
          gridOpened[k] = lo[0]; gridOpened[k + 1] = lo[1]; gridOpened[k + 2] = lo[2];

          // Exact petal shading pattern (flame, heart, veins, midrib, golden base, dew drops)
          const signU = u >= 0 ? 1 : -1;
          const border = 0.70 + 0.07 * Math.sin(17 * s + wave)
            + 0.05 * Math.sin(31 * s + 2 * wave * signU)
            - 0.30 * smoothstep(0.55, 1.0, s);
          const flame = smoothstep(border + 0.20, border - 0.22, absU);
          mixColor(paleCol, pinkCol, flame * (0.55 + 0.45 * smoothstep(1.0, 0.6, s)), cTmp);

          const heart = Math.exp(-Math.pow(u / (0.48 - 0.22 * s), 2)) * smoothstep(0.98, 0.40, s);
          mixColor(cTmp, deepCol, clamp(0.72 * heart + deep * 0.45 * flame, 0, 1), cTmp);

          const vein = Math.pow(0.5 + 0.5 * Math.cos(u * 14 * (1 - 0.2 * s) + 0.5 * Math.sin(5 * s + wave)), 3);
          mixColor(cTmp, deepCol, 0.30 * vein * flame, cTmp);

          const mid = 0.35 * Math.exp(-Math.pow(u / 0.07, 2)) * smoothstep(0.95, 0.5, s) * smoothstep(0.1, 0.3, s);
          mixColor(cTmp, paleCol, mid, cTmp);

          const baseMix = 0.85 * smoothstep(0.22, 0.02, s);
          mixColor(cTmp, baseCol, baseMix, cTmp);

          if (!outer) {
            const innerShade = 0.92 - 0.34 * smoothstep(0.35, 0.95, absU) * smoothstep(0.98, 0.70, s);
            cTmp[0] *= innerShade; cTmp[1] *= innerShade; cTmp[2] *= innerShade;
          }

          for (let d = 0; d < dewDrops.length; d++) {
            const ds = (s - dewDrops[d][0]) * CONST.TULIP_HEIGHT;
            const du = (u - dewDrops[d][1]) * 0.42;
            const drop = dewDrops[d][2];
            const shadowD = 1.0 - 0.30 * Math.exp(-((ds + 0.9 * drop) ** 2 + du * du) / (drop * drop));
            cTmp[0] *= shadowD; cTmp[1] *= shadowD; cTmp[2] *= shadowD;
            const hi = 0.92 * Math.exp(-(ds * ds + du * du) / ((0.75 * drop) ** 2));
            mixColor(cTmp, [255, 255, 255], hi, cTmp);
          }

          colGrid[k] = cTmp[0]; colGrid[k + 1] = cTmp[1]; colGrid[k + 2] = cTmp[2];
        }
      }

      const nrmClosed = computeGridNormals(gridClosed, rows, cols);
      const nrmOpened = computeGridNormals(gridOpened, rows, cols);

      for (let ri = 0; ri < rows; ri++) {
        const s = rows === 1 ? 0 : ri / (rows - 1);
        const st = stageBud + (stagePetalEnd - stageBud) * (0.25 + 0.75 * s);
        for (let ci = 0; ci < cols; ci++) {
          const k = (ri * cols + ci) * 3;
          builder.push(
            anchor[0], anchor[1], anchor[2],
            gridClosed[k], gridClosed[k + 1], gridClosed[k + 2],
            gridOpened[k], gridOpened[k + 1], gridOpened[k + 2],
            nrmClosed[k], nrmClosed[k + 1], nrmClosed[k + 2],
            nrmOpened[k], nrmOpened[k + 1], nrmOpened[k + 2],
            colGrid[k], colGrid[k + 1], colGrid[k + 2],
            TULIP_M, itemId, st
          );
        }
      }
    }

    // Center pistil & 6 stamens
    for (let j = 0; j < 7; j++) {
      const isPistil = j === 6;
      const rad = isPistil ? 0 : 0.13;
      const ox = Math.cos((TAU * j) / 6) * rad;
      const oz = Math.sin((TAU * j) / 6) * rad;
      const tall = isPistil ? 0.46 : 0.50;
      const p0 = mulFrame(ox * 0.4 * size, 0, oz * 0.4 * size, frame);
      const p1 = mulFrame(ox * size, tall * 0.5 * size, oz * size, frame);
      const p2 = mulFrame(ox * 1.15 * size, tall * size, oz * 1.15 * size, frame);
      const line = [p0, p1, p2];
      const n = Math.max(4, Math.floor(pathLength(line) / spacing));
      const ctr = resample(line, n);
      const m = 6;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : i / (n - 1);
        const r = isPistil
          ? (t < 0.5 ? 0.05 : 0.05 + 0.02 * ((t - 0.5) * 2))
          : (t < 0.5 ? 0.014 + 0.004 * (t * 2) : 0.018 + 0.018 * ((t - 0.5) * 2));
        const col = isPistil || t <= 0.45 ? CONST.PISTIL_COLOR : CONST.ANTHER_COLOR;
        for (let k = 0; k < m; k++) {
          const a = (TAU * k) / m;
          const nx = Math.cos(a), nz = Math.sin(a);
          const lx = ctr[i][0] + nx * r, ly = ctr[i][1], lz = ctr[i][2] + nz * r;
          builder.push(
            anchor[0], anchor[1], anchor[2],
            lx, ly, lz, lx, ly, lz,
            nx, 0.1, nz, nx, 0.1, nz,
            col[0], col[1], col[2],
            STEM_M, itemId, stageBud + 0.04
          );
        }
      }
    }
  }

  /* -------------------------------------------------------------------
   *  Bouquet Builder (exact port of Python `Bouquet`)
   * ------------------------------------------------------------------- */
  function buildBouquet(spacing) {
    const rng = new SeededRNG(CONST.SEED);
    const grain = new SeededRNG(CONST.SEED + 2);
    const b = new PointBuilder();
    const knot = CONST.KNOT;
    const cTmp = [0, 0, 0];

    // 1. Wrapping Paper (double pleated cone + lower skirt)
    {
      const itemId = b.newItem(PAPER_M);
      const layers = [[5, 0.5], [7, 0.1]];
      for (let layer = 0; layer < 2; layer++) {
        const [corners, turn] = layers[layer];
        const cols = Math.max(16, Math.floor((TAU * 2.6) / spacing));
        const rows = Math.max(12, Math.floor(5.8 / spacing));
        const grid = new Float32Array(rows * cols * 3);
        const colGrid = new Float32Array(rows * cols * 3);
        const keep = new Uint8Array(rows * cols);
        const stageGrid = new Float32Array(rows * cols);

        for (let ri = 0; ri < rows; ri++) {
          const s = ri / (rows - 1);
          for (let ci = 0; ci < cols; ci++) {
            const a = -Math.PI + (TAU * ci) / cols;
            const side = Math.abs(a) / Math.PI;
            const rawMod = (((a / TAU) * corners + turn) % 1 + 1) % 1;
            const wedge = Math.abs(rawMod * 2 - 1);
            const limit = 0.35 + 0.50 * smoothstep(0.0, 0.55, side) + 0.10 * smoothstep(0.5, 1.0, side);
            const q = s * (limit + 0.12 * wedge * smoothstep(0.05, 0.3, side) - 0.05 * layer);
            const fold = Math.sin(a * 9 + 1.4 * layer) + 0.5 * Math.sin(a * 16 + 2.0);
            const lip = smoothstep(0.80, 1.0, s) * (1.0 - smoothstep(0.35, 0.75, side));
            let r = 0.30 + 2.35 * Math.pow(Math.max(0, q), 0.80) + 0.10 * layer * smoothstep(0.1, 0.5, q) + 0.14 * lip;
            r += 0.055 * fold * smoothstep(0.0, 0.2, q) * (1 - 0.6 * q);
            const y = 5.0 * q - 0.16 * lip * lip;
            const k = (ri * cols + ci) * 3;
            grid[k] = r * Math.sin(a);
            grid[k + 1] = y;
            grid[k + 2] = r * Math.cos(a);
            const tone = clamp(0.66 + 0.16 * fold * (1 - 0.6 * q) + 0.10 * s - 0.35 * Math.exp(-Math.pow(q / 0.07, 2)), 0, 1);
            mixColor(CONST.PAPER_DARK, CONST.PAPER_LIGHT, tone, cTmp);
            mixColor(cTmp, CONST.PAPER_EDGE, 0.8 * smoothstep(0.975, 0.99, s), cTmp);
            colGrid[k] = cTmp[0]; colGrid[k + 1] = cTmp[1]; colGrid[k + 2] = cTmp[2];
            const hidden = layer === 1 && side > 0.62 && s < 0.80;
            keep[ri * cols + ci] = hidden ? 0 : 1;
            stageGrid[ri * cols + ci] = 0.02 + 0.24 * s;
          }
        }
        const nrm = computeGridNormals(grid, rows, cols);
        for (let idx = 0; idx < rows * cols; idx++) {
          if (!keep[idx]) continue;
          const k = idx * 3;
          b.push(grid[k], grid[k + 1], grid[k + 2], 0, 0, 0, 0, 0, 0,
            nrm[k], nrm[k + 1], nrm[k + 2], nrm[k], nrm[k + 1], nrm[k + 2],
            colGrid[k], colGrid[k + 1], colGrid[k + 2], PAPER_M, itemId, stageGrid[idx]);
        }
      }

      // Lower cone skirt
      const cols = Math.max(14, Math.floor((TAU * 1.4) / spacing));
      const rows = Math.max(8, Math.floor(2.5 / spacing));
      const grid = new Float32Array(rows * cols * 3);
      const colGrid = new Float32Array(rows * cols * 3);
      const keep = new Uint8Array(rows * cols);
      for (let ri = 0; ri < rows; ri++) {
        const s = ri / (rows - 1);
        for (let ci = 0; ci < cols; ci++) {
          const a = (TAU * ci) / cols;
          const fold = Math.sin(a * 7) + 0.5 * Math.sin(a * 12 + 1.0);
          const r = (0.30 + 0.72 * Math.sin((Math.PI / 2) * Math.pow(s, 0.8))) * (1 + 0.10 * fold * (1 - 0.4 * s));
          const k = (ri * cols + ci) * 3;
          grid[k] = r * Math.sin(a);
          grid[k + 1] = -1.75 * s + 0.05 * fold * s;
          grid[k + 2] = r * Math.cos(a);
          mixColor(CONST.PAPER_DARK, CONST.PAPER_LIGHT, clamp(0.55 + 0.26 * fold + 0.15 * s, 0, 1), cTmp);
          colGrid[k] = cTmp[0]; colGrid[k + 1] = cTmp[1]; colGrid[k + 2] = cTmp[2];
          keep[ri * cols + ci] = Math.cos(a) > -0.55 ? 1 : 0;
        }
      }
      const nrm = computeGridNormals(grid, rows, cols);
      for (let idx = 0; idx < rows * cols; idx++) {
        if (!keep[idx]) continue;
        const k = idx * 3;
        b.push(grid[k], grid[k + 1], grid[k + 2], 0, 0, 0, 0, 0, 0,
          nrm[k], nrm[k + 1], nrm[k + 2], nrm[k], nrm[k + 1], nrm[k + 2],
          colGrid[k], colGrid[k + 1], colGrid[k + 2], PAPER_M, itemId, 0.05 + 0.16 * (idx / (rows * cols)));
      }
    }

    // 2. Satin Ribbon (waist band + two bow loops + two flowing tails + center knot ball)
    {
      const itemId = b.newItem(RIBBON_M);
      const cols = Math.max(12, Math.floor((TAU * 0.5) / spacing));
      const rows = Math.max(6, Math.floor(0.30 / spacing));
      const band = new Float32Array(rows * cols * 3);
      for (let ri = 0; ri < rows; ri++) {
        const h = -1 + (2 * ri) / (rows - 1);
        for (let ci = 0; ci < cols; ci++) {
          const a = (TAU * ci) / cols;
          const k = (ri * cols + ci) * 3;
          band[k] = 0.40 * Math.sin(a);
          band[k + 1] = 0.13 * h;
          band[k + 2] = 0.40 * Math.cos(a);
        }
      }
      const bn = computeGridNormals(band, rows, cols);
      for (let ri = 0; ri < rows; ri++) {
        const h = -1 + (2 * ri) / (rows - 1);
        const tone = clamp(0.6 + 0.3 * Math.cos(h * 7), 0, 1);
        mixColor(CONST.RIBBON_DARK, CONST.RIBBON_LIGHT, tone, cTmp);
        for (let ci = 0; ci < cols; ci++) {
          const k = (ri * cols + ci) * 3;
          b.push(0, 0, 0, band[k], band[k + 1], band[k + 2], band[k], band[k + 1], band[k + 2],
            bn[k], bn[k + 1], bn[k + 2], bn[k], bn[k + 1], bn[k + 2],
            cTmp[0], cTmp[1], cTmp[2], RIBBON_M, itemId, 0.25 + 0.08 * (ci / cols));
        }
      }

      const front = [0.0, 0.02, 0.46];
      for (const sign of [-1, 1]) {
        const loop = bezier([0, 0, 0], [sign * 1.25, 0.95, 0.20], [sign * 1.75, -0.70, 0.34], [0, 0, 0.10], 56);
        const tail = bezier([0, 0, 0.05], [sign * 0.35, -0.50, 0.42], [sign * 0.50, -1.15, 0.75], [sign * 1.05, -2.05, 0.80], 44);
        for (const [path, width, isTail] of [[loop, 0.14, false], [tail, 0.15, true]]) {
          const n = Math.max(12, Math.floor((pathLength(path) / spacing) * 1.15));
          const ctr = resample(path, n);
          const m = Math.max(7, Math.floor(((2 * width) / spacing) * 1.15));
          const grid = new Float32Array(n * m * 3);
          const colGrid = new Float32Array(n * m * 3);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
            const flat = normalize3(...cross3([ctr[i1][0] - ctr[i0][0], ctr[i1][1] - ctr[i0][1], ctr[i1][2] - ctr[i0][2]], [0, 0, 1]));
            const across = normalize3(0.8 * flat[0], 0.8 * flat[1], 0.8 * flat[2] + 0.5);
            const w = width * (0.35 + 0.65 * smoothstep(0, 0.2, t));
            for (let j = 0; j < m; j++) {
              const v = -1 + (2 * j) / (m - 1);
              const k = (i * m + j) * 3;
              grid[k] = front[0] + ctr[i][0] + across[0] * w * v;
              grid[k + 1] = front[1] + ctr[i][1] + across[1] * w * v;
              grid[k + 2] = front[2] + ctr[i][2] + across[2] * w * v;
              const tone = clamp(0.55 + 0.35 * Math.sin(9 * t + sign) + 0.25 * Math.pow(Math.abs(v), 4), 0, 1);
              mixColor(CONST.RIBBON_DARK, CONST.RIBBON_LIGHT, tone, cTmp);
              colGrid[k] = cTmp[0]; colGrid[k + 1] = cTmp[1]; colGrid[k + 2] = cTmp[2];
            }
          }
          const gn = computeGridNormals(grid, n, m);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1);
            const st = isTail ? 0.34 + 0.16 * t : 0.28 + 0.12 * t;
            for (let j = 0; j < m; j++) {
              const k = (i * m + j) * 3;
              b.push(0, 0, 0, grid[k], grid[k + 1], grid[k + 2], grid[k], grid[k + 1], grid[k + 2],
                gn[k], gn[k + 1], gn[k + 2], gn[k], gn[k + 1], gn[k + 2],
                colGrid[k], colGrid[k + 1], colGrid[k + 2], RIBBON_M, itemId, st);
            }
          }
        }
      }

      // Center ribbon knot ball
      const ballPts = Math.floor(480 * Math.min(1.4, 0.06 / spacing));
      for (let i = 0; i < ballPts; i++) {
        const [nx, ny, nz] = normalize3(grain.normal(), grain.normal(), grain.normal());
        b.push(0, 0, 0,
          front[0] + nx * 0.15, front[1] + ny * 0.14, front[2] + 0.08 + nz * 0.10,
          front[0] + nx * 0.15, front[1] + ny * 0.14, front[2] + 0.08 + nz * 0.10,
          nx, ny, nz, nx, ny, nz,
          CONST.RIBBON_LIGHT[0], CONST.RIBBON_LIGHT[1], CONST.RIBBON_LIGHT[2],
          RIBBON_M, itemId, 0.30);
      }
    }

    // 3. Twelve Exact Tulips on Dome
    for (let ti = 0; ti < CONST.TULIPS.length; ti++) {
      const [tx, tz] = CONST.TULIPS[ti];
      const base = [tx, domeHeight(tx, tz), tz];
      const itemId = b.newItem(TULIP_M);
      const size = rng.uniform(0.88, 1.10);
      const deep = rng.uniform(0.0, 0.55);
      const loose = rng.uniform(0.35, 1.0);
      const tulipStagger = (ti / CONST.TULIPS.length) * 0.16;

      const stemPath = addStem(b, base, 0.055, CONST.STEM_COLOR, STEM_M, spacing, itemId, knot, 0.06, 0.36 + tulipStagger * 0.4);
      const pEnd = stemPath[stemPath.length - 1];
      const pPrev = stemPath[Math.max(0, stemPath.length - 6)];
      const stemDir = normalize3(pEnd[0] - pPrev[0], pEnd[1] - pPrev[1], pEnd[2] - pPrev[2]);
      const axis = normalize3(
        stemDir[0] + rng.uniform(-0.20, 0.20),
        stemDir[1] + rng.uniform(-0.20, 0.20),
        stemDir[2] + rng.uniform(-0.20, 0.20) + 0.12
      );
      const spin = rng.uniform(0, TAU);
      addTulipHead(b, rng, pEnd, axis, spin, size, deep, loose, spacing, itemId, 0.36 + tulipStagger, 0.58 + tulipStagger, null);
    }

    // 4. Twenty Phyllotaxis Leaves
    for (let k = 0; k < CONST.LEAF_COUNT; k++) {
      const azimuth = TAU * k * 0.618;
      const reach = rng.uniform(0.7, 1.75);
      const x = reach * Math.sin(azimuth);
      const z = reach * Math.cos(azimuth) * 0.8;
      const end = [x - knot[0], domeHeight(x, z) - rng.uniform(0.0, 0.55) - knot[1], z - knot[2]];
      const itemId = b.newItem(LEAF_M);
      const path = resample(
        bezier([0, 0, 0], [end[0] * 0.2, end[1] * 0.35, end[2] * 0.2], [end[0] * 0.6, end[1] * 0.75, end[2] * 0.6], end, 44),
        Math.max(12, Math.floor(5.0 / spacing))
      );
      const outDir = normalize3(x + 1e-6, 0, z + 1e-6);
      const crossU = cross3([0, 1, 0], outDir);
      const side = normalize3(
        crossU[0] + rng.uniform(-0.5, 0.5) * outDir[0],
        crossU[1] + rng.uniform(-0.5, 0.5) * outDir[1],
        crossU[2] + rng.uniform(-0.5, 0.5) * outDir[2]
      );
      const maxW = rng.uniform(0.17, 0.25);
      const cols = Math.max(5, Math.floor(0.55 / spacing));
      const rows = path.length;
      const grid = new Float32Array(rows * cols * 3);
      const colGrid = new Float32Array(rows * cols * 3);
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        const w = maxW * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.5))), 0.8);
        for (let ci = 0; ci < cols; ci++) {
          const v = -1 + (2 * ci) / (cols - 1);
          const idx = (ri * cols + ci) * 3;
          grid[idx] = path[ri][0] + side[0] * w * v + outDir[0] * 0.10 * v * v;
          grid[idx + 1] = path[ri][1] + side[1] * w * v + outDir[1] * 0.10 * v * v;
          grid[idx + 2] = path[ri][2] + side[2] * w * v + outDir[2] * 0.10 * v * v;
          const tone = clamp(0.20 + 0.60 * t - 0.30 * Math.exp(-Math.pow(v / 0.16, 2)) + 0.12 * Math.cos(v * 16), 0, 1);
          mixColor(CONST.LEAF_DARK, CONST.LEAF_LIGHT, tone, cTmp);
          colGrid[idx] = cTmp[0]; colGrid[idx + 1] = cTmp[1]; colGrid[idx + 2] = cTmp[2];
        }
      }
      const gn = computeGridNormals(grid, rows, cols);
      const leafOffset = (k / CONST.LEAF_COUNT) * 0.14;
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        for (let ci = 0; ci < cols; ci++) {
          const idx = (ri * cols + ci) * 3;
          b.push(grid[idx], grid[idx + 1], grid[idx + 2], 0, 0, 0, 0, 0, 0,
            gn[idx], gn[idx + 1], gn[idx + 2], gn[idx], gn[idx + 1], gn[idx + 2],
            colGrid[idx], colGrid[idx + 1], colGrid[idx + 2], LEAF_M, itemId, 0.16 + leafOffset + 0.22 * t);
        }
      }
    }

    // 5. Forty Baby's Breath Sprays
    const ballCount = Math.max(18, Math.floor(0.08 / (spacing * spacing)));
    const unitBall = [];
    for (let i = 0; i < ballCount; i++) {
      unitBall.push(normalize3(grain.normal(), grain.normal(), grain.normal()));
    }
    for (let k = 0; k < CONST.SPRAY_COUNT; k++) {
      const azimuth = TAU * k * 0.618;
      const reach = 1.85 * Math.sqrt((k + 0.5) / CONST.SPRAY_COUNT);
      let x = reach * Math.sin(azimuth);
      const z = reach * Math.cos(azimuth) * (Math.cos(azimuth) > 0 ? 0.55 : 0.85);
      if (z > 0) x *= 0.82;
      const lift = z < -0.3 ? 0.75 + 0.35 * rng.random() : 0.30 * rng.random() + 0.42;
      const end = [x, domeHeight(x, z) + lift, z];
      const itemId = b.newItem(BLOSSOM_M);
      const spraySt = 0.34 + (k / CONST.SPRAY_COUNT) * 0.22;
      const stemPath = addStem(b, end, 0.014, CONST.TWIG_COLOR, STEM_M, spacing * 1.45, itemId, knot, spraySt - 0.12, spraySt);
      const baseColor = CONST.BLOSSOM_COLORS[rng.int(CONST.BLOSSOM_COLORS.length)];
      for (let j = 0; j < CONST.BLOSSOMS_PER_SPRAY; j++) {
        const rootIdx = Math.min(stemPath.length - 1, Math.floor(stemPath.length * rng.uniform(0.80, 0.99)));
        const root = stemPath[rootIdx];
        const dir = normalize3(rng.normal(), rng.normal() + 0.9, rng.normal());
        const dist = rng.uniform(0.16, 0.44);
        const tip = [root[0] + dir[0] * dist, root[1] + dir[1] * dist, root[2] + dir[2] * dist];
        const twigN = Math.max(3, Math.floor(0.45 / spacing));
        for (let ti = 0; ti < twigN; ti++) {
          const tt = ti / Math.max(1, twigN - 1);
          b.push(
            root[0] + (tip[0] - root[0]) * tt, root[1] + (tip[1] - root[1]) * tt, root[2] + (tip[2] - root[2]) * tt,
            0, 0, 0, 0, 0, 0, 0, 0.5, 0.8, 0, 0.5, 0.8,
            CONST.TWIG_COLOR[0] * 0.9, CONST.TWIG_COLOR[1] * 0.9, CONST.TWIG_COLOR[2] * 0.9,
            STEM_M, itemId, spraySt
          );
        }
        const rad = rng.uniform(0.032, 0.054);
        const mul = rng.uniform(0.85, 1.05);
        for (let bi = 0; bi < unitBall.length; bi++) {
          const n = unitBall[bi];
          b.push(
            tip[0] + n[0] * rad, tip[1] + n[1] * rad, tip[2] + n[2] * rad,
            0, 0, 0, 0, 0, 0, n[0], n[1], n[2], n[0], n[1], n[2],
            baseColor[0] * mul, baseColor[1] * mul, baseColor[2] * mul,
            BLOSSOM_M, itemId, spraySt + 0.05
          );
        }
      }
    }

    const data = b.finalize();

    // Per-item sway & breathing offsets (exact Python logic)
    const numItems = data.kind.length;
    const itemAngle = new Float32Array(numItems);
    const itemBaseOpen = new Float32Array(numItems);
    const itemLeanX = new Float32Array(numItems);
    const itemLeanZ = new Float32Array(numItems);
    const itemPhase = new Float32Array(numItems);
    for (let i = 0; i < numItems; i++) {
      const a = rng.uniform(0, TAU);
      itemAngle[i] = a;
      itemPhase[i] = a;
      itemBaseOpen[i] = 1.0 - CONST.BREATH * (0.5 - 0.5 * Math.cos(CONST.LEAN + a * 0.3));
      itemLeanX[i] = CONST.SWAY * Math.sin(2 * CONST.LEAN + a);
      itemLeanZ[i] = CONST.SWAY * Math.cos(CONST.LEAN + a);
    }

    return Object.assign(data, { numItems, itemAngle, itemBaseOpen, itemLeanX, itemLeanZ, itemPhase });
  }

  /* -------------------------------------------------------------------
   *  Single Hero Tulip Builder (for Final Surprise Section)
   * ------------------------------------------------------------------- */
  function buildSingleTulip(spacing) {
    const rng = new SeededRNG(CONST.SEED + 17);
    const b = new PointBuilder();
    const knot = [0, -1.9, 0];
    const itemId = b.newItem(TULIP_M);

    // Gracefully curved stem
    const stemPath = bezier([0, 0, 0], [-0.14, 0.72, 0.08], [0.16, 1.48, -0.05], [0.02, 2.15, 0.0], 42);
    addTube(b, stemPath, 0.068, 0.060, 0.054, spacing, (t, out) => {
      mixColor([68, 108, 46], CONST.STEM_COLOR, t, out);
    }, STEM_M, itemId, 0.0, 0.32);

    // Two sculptural arching tulip leaves embracing the stem
    const leafSpecs = [
      { end: [-1.18, 1.55, 0.28], c1: [-0.22, 0.45, 0.14], c2: [-0.88, 1.02, 0.26], maxW: 0.28, twist: 0.28 },
      { end: [1.05, 1.82, -0.22], c1: [0.24, 0.62, -0.08], c2: [0.85, 1.24, -0.18], maxW: 0.25, twist: -0.22 },
    ];
    const cTmp = [0, 0, 0];
    for (let li = 0; li < leafSpecs.length; li++) {
      const spec = leafSpecs[li];
      const leafItem = b.newItem(LEAF_M);
      const path = resample(bezier([0, 0.08 + li * 0.14, 0], spec.c1, spec.c2, spec.end, 44), Math.max(18, Math.floor(3.4 / spacing)));
      const outDir = normalize3(spec.end[0], 0, spec.end[2]);
      const side = normalize3(...cross3([0, 1, 0], outDir));
      const cols = Math.max(7, Math.floor(0.65 / spacing));
      const rows = path.length;
      const grid = new Float32Array(rows * cols * 3);
      const colGrid = new Float32Array(rows * cols * 3);
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        const w = spec.maxW * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.15))), 0.72);
        for (let ci = 0; ci < cols; ci++) {
          const v = -1 + (2 * ci) / (cols - 1);
          const idx = (ri * cols + ci) * 3;
          const cup = 0.11 * v * v;
          grid[idx] = path[ri][0] + side[0] * w * v + outDir[0] * cup;
          grid[idx + 1] = path[ri][1] + side[1] * w * v + 0.06 * v * Math.sin(t * Math.PI) * spec.twist;
          grid[idx + 2] = path[ri][2] + side[2] * w * v + outDir[2] * cup;
          const tone = clamp(0.18 + 0.65 * t - 0.28 * Math.exp(-Math.pow(v / 0.16, 2)) + 0.12 * Math.cos(v * 16), 0, 1);
          mixColor(CONST.LEAF_DARK, CONST.LEAF_LIGHT, tone, cTmp);
          colGrid[idx] = cTmp[0]; colGrid[idx + 1] = cTmp[1]; colGrid[idx + 2] = cTmp[2];
        }
      }
      const gn = computeGridNormals(grid, rows, cols);
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        for (let ci = 0; ci < cols; ci++) {
          const idx = (ri * cols + ci) * 3;
          b.push(grid[idx], grid[idx + 1], grid[idx + 2], 0, 0, 0, 0, 0, 0,
            gn[idx], gn[idx + 1], gn[idx + 2], gn[idx], gn[idx + 1], gn[idx + 2],
            colGrid[idx], colGrid[idx + 1], colGrid[idx + 2], LEAF_M, leafItem, 0.12 + 0.28 * t);
        }
      }
    }

    const pEnd = stemPath[stemPath.length - 1];
    addTulipHead(b, rng, pEnd, normalize3(0.06, 0.99, 0.08), 0.35, 1.38, 0.38, 0.85, spacing, itemId, 0.28, 0.68, {
      pink: [248, 118, 152],
      deep: [212, 34, 90],
      pale: [255, 234, 228],
      base: [246, 228, 174],
    });

    const data = b.finalize();
    // Shift so tulip floats centered in camera view
    for (let i = 0; i < data.count; i++) {
      data.oy[i] += knot[1] + 0.25;
      data.bend[i] = Math.pow(clamp((data.oy[i] - knot[1]) / 2.6, 0, 1.2), 2);
    }

    return Object.assign(data, {
      numItems: data.kind.length,
      itemBaseOpen: new Float32Array(data.kind.length).fill(0.88),
      itemLeanX: new Float32Array(data.kind.length).fill(0.03),
      itemLeanZ: new Float32Array(data.kind.length).fill(0.03),
      itemPhase: new Float32Array(data.kind.length).fill(0.4),
    });
  }

  /* -------------------------------------------------------------------
   *  Floating 3D Petals System (exact Python `Petals`)
   * ------------------------------------------------------------------- */
  class FloatingPetals {
    constructor(count = CONST.PETAL_COUNT, viewWidth = CONST.VIEW_WIDTH) {
      const rng = new SeededRNG(CONST.SEED + 3);
      this.n = count;
      this.rows = 8;
      this.cols = 6;
      const shapeN = this.rows * this.cols;
      this.shapeN = shapeN;
      this.shape = new Float32Array(shapeN * 3);
      this.color = new Float32Array(shapeN * 3);
      const cTmp = [0, 0, 0];

      for (let ri = 0; ri < this.rows; ri++) {
        const s = ri / (this.rows - 1);
        const w = 0.40 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.10 + 0.82 * s))), 0.7);
        for (let ci = 0; ci < this.cols; ci++) {
          const u = -1 + (2 * ci) / (this.cols - 1);
          const k = (ri * this.cols + ci) * 3;
          this.shape[k] = w * u;
          this.shape[k + 1] = 0.16 * u * u + 0.22 * (s - 0.5) * (s - 0.5);
          this.shape[k + 2] = s - 0.5;
          mixColor(CONST.PETAL_BASE, CONST.PETAL_PINK, smoothstep(0.0, 0.35, s), cTmp);
          mixColor(cTmp, CONST.PETAL_PALE, 0.7 * u * u, cTmp);
          this.color[k] = cTmp[0]; this.color[k + 1] = cTmp[1]; this.color[k + 2] = cTmp[2];
        }
      }
      this.normal = computeGridNormals(this.shape, this.rows, this.cols);

      this.size = new Float32Array(count);
      this.axis = new Float32Array(count * 3);
      this.angle = new Float32Array(count);
      this.speed = new Float32Array(count);
      this.level = new Float32Array(count);
      this.home = new Float32Array(count);
      this.depth = new Float32Array(count);
      this.tint = new Float32Array(count);
      this.swayPhase = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        this.size[i] = rng.uniform(CONST.PETAL_SIZE[0], CONST.PETAL_SIZE[1]);
        const ax = normalize3(rng.normal(), rng.normal(), rng.normal());
        this.axis[i * 3] = ax[0]; this.axis[i * 3 + 1] = ax[1]; this.axis[i * 3 + 2] = ax[2];
        this.angle[i] = rng.uniform(0, TAU);
        this.speed[i] = rng.uniform(0.032, 0.068);
        this.level[i] = (i * 0.618) % 1.0;
        const side = i % 2 === 0 ? 1.0 : -1.0;
        this.home[i] = side * Math.pow(rng.uniform(0.2, 1.0), 0.6) * viewWidth * 0.56;
        this.depth[i] = i % 4 === 0 ? 2.5 : -2.8;
        this.tint[i] = rng.uniform(0.84, 1.06);
        this.swayPhase[i] = rng.uniform(0, TAU);
      }
    }
  }

  /* -------------------------------------------------------------------
   *  Fast Bitmap Glyph Atlas for Exact ASCII Rendering
   * ------------------------------------------------------------------- */
  function buildGlyphAtlas(cellW, cellH, fontSize) {
    const set = new Set();
    for (const grp of CONST.TOKENS) {
      for (const tok of grp) {
        for (const ch of tok) set.add(ch);
      }
    }
    const chars = Array.from(set).sort();
    const blank = chars.indexOf(" ");
    const masks = chars.map((ch) => {
      const off = document.createElement("canvas");
      off.width = cellW;
      off.height = cellH;
      const octx = off.getContext("2d");
      octx.fillStyle = "#000";
      octx.fillRect(0, 0, cellW, cellH);
      octx.fillStyle = "#fff";
      octx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, "Courier New", monospace`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillText(ch, cellW / 2, cellH / 2 + 0.5);
      const data = octx.getImageData(0, 0, cellW, cellH).data;
      const out = new Float32Array(cellW * cellH);
      const outClear = new Float32Array(cellW * cellH);
      for (let i = 0; i < out.length; i++) {
        const ink = data[i * 4] / 255.0;
        out[i] = CONST.CELL_FILL + (1.0 - CONST.CELL_FILL) * ink;
        outClear[i] = ink;
      }
      return { filled: out, clear: outClear };
    });

    const tokenIdx = [];
    for (const grp of CONST.TOKENS) {
      for (const tok of grp) {
        tokenIdx.push(Array.from(tok).map((c) => chars.indexOf(c)));
      }
    }
    return {
      chars,
      blank,
      masks: masks.map((m) => m.filled),
      masksClear: masks.map((m) => m.clear),
      tokenIdx,
    };
  }

  /* -------------------------------------------------------------------
   *  Simple Box Blur (matching Python `box_blur`)
   * ------------------------------------------------------------------- */
  function boxBlur(src, dst, rows, cols, radiusX, radiusY) {
    const tmp = new Float32Array(rows * cols);
    // Horizontal pass
    const rx = Math.max(1, radiusX);
    for (let r = 0; r < rows; r++) {
      const off = r * cols;
      let sum = 0;
      for (let k = -rx; k <= rx; k++) sum += src[off + clamp(k, 0, cols - 1)];
      const span = 2 * rx + 1;
      for (let c = 0; c < cols; c++) {
        tmp[off + c] = sum / span;
        const add = clamp(c + rx + 1, 0, cols - 1);
        const sub = clamp(c - rx, 0, cols - 1);
        sum += src[off + add] - src[off + sub];
      }
    }
    // Vertical pass
    const ry = Math.max(1, radiusY);
    const spanY = 2 * ry + 1;
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let k = -ry; k <= ry; k++) sum += tmp[clamp(k, 0, rows - 1) * cols + c];
      for (let r = 0; r < rows; r++) {
        dst[r * cols + c] = sum / spanY;
        const add = clamp(r + ry + 1, 0, rows - 1);
        const sub = clamp(r - ry, 0, rows - 1);
        sum += tmp[add * cols + c] - tmp[sub * cols + c];
      }
    }
  }

  /* -------------------------------------------------------------------
   *  Main Interactive 3D Renderer (Shared by Bouquet & Single Tulip)
   * ------------------------------------------------------------------- */
  function createRenderer(canvas, options) {
    const ctx = canvas.getContext("2d", { alpha: false });
    const isSingle = Boolean(options.single);
    let signature = options.signature || "";
    const viewWidth = isSingle ? 3.55 : CONST.VIEW_WIDTH;
    const centerHeight = isSingle ? -0.18 : -0.45;
    const cameraDist = isSingle ? 13.5 : CONST.CAMERA_DISTANCE;
    const cameraTilt = isSingle ? 12.0 : CONST.CAMERA_TILT;
    const baseTurn = isSingle ? -18.0 : CONST.TURN_ANGLE;
    const introDuration = options.introDuration || 5.2;

    let mode = options.mode || "ascii"; // "ascii" | "soft"
    let userYawOffset = 0;
    let targetYawOffset = 0;
    let bloomOverride = null; // null = natural animated bloom; 0..1 = slider
    let introTime = 0;
    let isPlayingIntro = true;
    let running = false;
    let rafId = null;
    let lastTs = 0;
    let elapsed = 0;
    let visible = true;
    let onStageChange = options.onStageChange || null;
    let lastStageText = "";

    // Scene buffers (allocated on resize — zero per-frame allocations)
    let W = 0, H = 0, cellW = 6, cellH = 8, cols = 0, rows = 0, focal = 1;
    let atlas = null;
    let imageData = null;
    let pixels = null;
    let pixels32 = null;
    let bgU32 = null; // Precomputed volumetric sun ray background (packed RGBA32)
    let nearBuf, sumR, sumG, sumB, sumN, matBuf, filledBuf, blurBuf, softMask;
    let projCell, projD, wxArr, wyArr, wzArr, visList, itemOpen;
    let pwWx, pwWy, pwWz, pwNx, pwNy, pwNz, pwR, pwG, pwB, pwCell, pwD;
    let bouquetData = null;
    let petals = null;
    let dust = [];
    let currentSpacing = 0.085;

    // Seed dust particles matching Python DUST_COUNT
    const dustRng = new SeededRNG(CONST.SEED + 1);
    const dustCount = isSingle ? 34 : CONST.DUST_COUNT;
    for (let i = 0; i < dustCount; i++) {
      dust.push({
        x: dustRng.random(),
        y: dustRng.random(),
        phase: dustRng.random(),
        glyph: [".", "+", "*"][Math.floor(dustRng.random() * 3)],
        speed: dustRng.uniform(0.18, 0.42),
      });
    }

    function setupSize() {
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.min(1180, Math.round(rect.width || window.innerWidth)));
      const targetH = Math.max(420, Math.min(860, Math.round(rect.height || window.innerHeight)));
      if (targetW === W && targetH === H && bouquetData) return;

      W = targetW;
      H = targetH;
      canvas.width = W;
      canvas.height = H;

      // Crisp ASCII cell grid sized cleanly from the shorter viewport side
      const refDim = Math.min(W, H);
      const fontSize = Math.max(6, Math.min(8, Math.round(refDim / 88)));
      cellW = Math.max(4, Math.round(fontSize * 0.62));
      cellH = Math.max(5, Math.round(fontSize * 0.94));
      cols = Math.ceil(W / cellW);
      rows = Math.ceil(H / cellH);

      // Fit full bouquet height & width comfortably BETWEEN top name header and bottom controls
      const safeW = W * 0.78;
      const safeH = H * 0.70;
      const fitW = safeW / (viewWidth * 1.12);
      const fitH = safeH / (isSingle ? 5.6 : 9.4);
      focal = Math.min(fitW, fitH) * cameraDist;

      atlas = buildGlyphAtlas(cellW, cellH, fontSize);
      imageData = ctx.createImageData(W, H);
      pixels = imageData.data;
      pixels32 = new Uint32Array(pixels.buffer);

      const total = rows * cols;
      nearBuf = new Float32Array(total);
      sumR = new Float32Array(total);
      sumG = new Float32Array(total);
      sumB = new Float32Array(total);
      sumN = new Uint16Array(total);
      matBuf = new Uint8Array(total);
      filledBuf = new Float32Array(total);
      blurBuf = new Float32Array(total);
      softMask = new Float32Array(total);

      // Balanced 3D sampling density for silky smooth detail + fast 60fps
      const desiredSpacing = Math.max(isSingle ? 0.048 : 0.072, (1.22 * cellW / focal) * cameraDist);
      const petalSpread = Math.max(viewWidth, (W / focal) * cameraDist * 0.85);
      if (!bouquetData || Math.abs(desiredSpacing - currentSpacing) > 0.015) {
        currentSpacing = desiredSpacing;
        bouquetData = isSingle ? buildSingleTulip(currentSpacing) : buildBouquet(currentSpacing);
        petals = new FloatingPetals(isSingle ? 14 : CONST.PETAL_COUNT, petalSpread);
        const cnt = bouquetData.count;
        projCell = new Int32Array(cnt);
        projD = new Float32Array(cnt);
        wxArr = new Float32Array(cnt);
        wyArr = new Float32Array(cnt);
        wzArr = new Float32Array(cnt);
        visList = new Int32Array(cnt);
        itemOpen = new Float32Array(bouquetData.numItems);
        const maxPw = petals.n * petals.shapeN;
        pwWx = new Float32Array(maxPw); pwWy = new Float32Array(maxPw); pwWz = new Float32Array(maxPw);
        pwNx = new Float32Array(maxPw); pwNy = new Float32Array(maxPw); pwNz = new Float32Array(maxPw);
        pwR = new Float32Array(maxPw); pwG = new Float32Array(maxPw); pwB = new Float32Array(maxPw);
        pwCell = new Int32Array(maxPw); pwD = new Float32Array(maxPw);
      }

      // Precompute soft amber diagonal sunbeam rays fading cleanly into pure #050505 black
      bgU32 = new Uint32Array(W * H);
      const grainRng = new SeededRNG(CONST.SEED + 1);
      const aspect = H / W;
      for (let y = 0; y < H; y++) {
        const ny = (y / H) * aspect;
        const rowOff = y * W;
        const vyNorm = y / H - 0.5;
        for (let x = 0; x < W; x++) {
          const nx = x / W;
          const vxNorm = nx - 0.5;
          const ang = Math.atan2(ny + 0.16, nx + 0.18);
          const dist = Math.sqrt((nx + 0.18) * (nx + 0.18) + (ny + 0.16) * (ny + 0.16));
          const fade = smoothstep(1.9, 0.22, dist);
          const halo = Math.exp(-((vxNorm * vxNorm) / 0.11 + (vyNorm * vyNorm) / 0.22));
          const shafts = 0.5 + 0.28 * Math.sin(ang * 23 - 0.891) + 0.22 * Math.sin(ang * 41 + 0.851);
          const beams = Math.pow(clamp(shafts, 0, 1), 2) * fade * Math.exp(-(vxNorm * vxNorm) / 0.28);
          const glow = CONST.RAY_LIGHT * 0.68 * (0.68 * beams + 0.50 * halo);
          const g = grainRng.random() * 1.4;
          const r = clamp(Math.max(glow * CONST.RAY_COLOR[0], CONST.BACKGROUND[0]) + g, 0, 255) | 0;
          const gr = clamp(Math.max(glow * CONST.RAY_COLOR[1], CONST.BACKGROUND[1]) + g, 0, 255) | 0;
          const bl = clamp(Math.max(glow * CONST.RAY_COLOR[2], CONST.BACKGROUND[2]) + g, 0, 255) | 0;
          bgU32[rowOff + x] = (255 << 24) | (bl << 16) | (gr << 8) | r;
        }
      }
    }

    function computeViewMatrix(yawDeg) {
      const yaw = (yawDeg * Math.PI) / 180;
      const tilt = (cameraTilt * Math.PI) / 180;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cx = Math.cos(tilt), sx = Math.sin(tilt);
      // Matches Python `pitch @ rotY`, applied as row-vec @ turn (i.e. transpose)
      const r00 = cy, r01 = 0, r02 = sy;
      const r10 = -sx * -sy, r11 = cx, r12 = -sx * cy;
      const r20 = cx * -sy, r21 = sx, r22 = cx * cy;
      return [
        r00, r10, r20,
        r01, r11, r21,
        r02, r12, r22,
      ];
    }

    function renderFrame(dt) {
      if (!bouquetData || W === 0) return;

      elapsed += dt;
      if (isPlayingIntro) {
        introTime += dt;
        if (introTime >= introDuration) {
          introTime = introDuration;
          isPlayingIntro = false;
        }
      }

      const introP = clamp(introTime / introDuration, 0, 1);
      const revealCut = easeOutCubic(Math.min(1, introP * 1.12));

      // Report friendly stage label
      if (onStageChange) {
        let stageText = "";
        if (introP < 0.28) stageText = "Wrapping the kraft paper & growing stems…";
        else if (introP < 0.50) stageText = "Tying the blush satin ribbon…";
        else if (introP < 0.72) stageText = "Unfurling leaves & baby's breath…";
        else if (introP < 0.99) stageText = "Tulip petals gently blooming…";
        else stageText = isSingle ? "One tulip, always yours" : "Forever in bloom · drag to turn";
        if (stageText !== lastStageText) {
          lastStageText = stageText;
          onStageChange(stageText, introP);
        }
      }

      // Smooth orbit damping
      userYawOffset += (targetYawOffset - userYawOffset) * Math.min(1, dt * 8);
      const idleYaw = isSingle ? Math.sin(elapsed * 0.42) * 26 : Math.sin(elapsed * 0.24) * 5.2;
      const M = computeViewMatrix(baseTurn + userYawOffset + idleYaw);
      const cxScreen = W * 0.5;
      const cyScreen = H * 0.518;
      const totalCells = rows * cols;

      // Clear Z & color buffers
      nearBuf.fill(Infinity);
      sumR.fill(0); sumG.fill(0); sumB.fill(0);
      sumN.fill(0); matBuf.fill(0);

      // Compute bloom openness for this frame
      const bloomEase = bloomOverride !== null ? 1.0 : easeInOutSine(smoothstep(0.50, 0.98, introP));
      const breathWave = Math.sin(elapsed * 0.85) * 0.08;
      const swayX = Math.sin(elapsed * 0.78) * 0.85;
      const swayZ = Math.cos(elapsed * 0.62) * 0.75;

      const d = bouquetData;
      const count = d.count;
      const knot = isSingle ? [0, 0, 0] : CONST.KNOT;
      const kX = knot[0], kY = knot[1], kZ = knot[2];

      // Precompute view-space shade scalars per item
      const numItems = d.numItems;
      for (let i = 0; i < numItems; i++) {
        const target = bloomOverride !== null ? bloomOverride : clamp(d.itemBaseOpen[i] + breathWave, 0.05, 1.0);
        itemOpen[i] = bloomEase * target;
      }

      const KLX = KEY_LIGHT[0], KLY = KEY_LIGHT[1], KLZ = KEY_LIGHT[2];
      const shR = CONST.SHADE_COLOR[0], shG = CONST.SHADE_COLOR[1], shB = CONST.SHADE_COLOR[2];
      const dSunR = (CONST.SUN_COLOR[0] - shR) / 255.0;
      const dSunG = (CONST.SUN_COLOR[1] - shG) / 255.0;
      const dSunB = (CONST.SUN_COLOR[2] - shB) / 255.0;
      const invShR = shR / 255.0, invShG = shG / 255.0, invShB = shB / 255.0;
      const sunShiftWave = CONST.SUN_SHIFT + Math.sin(elapsed * 0.32) * 0.14;
      const shineArr = CONST.SHINE, ambientArr = CONST.AMBIENT;

      // Pass 1: Determine nearest depth per cell (Bouquet) & compact visible list
      const m0 = M[0], m1 = M[1], m2 = M[2];
      const m3 = M[3], m4 = M[4], m5 = M[5];
      const m6 = M[6], m7 = M[7], m8 = M[8];
      const oxA = d.ox, oyA = d.oy, ozA = d.oz;
      const lxA = d.lx, lyA = d.ly, lzA = d.lz;
      const dxA = d.dx, dyA = d.dy, dzA = d.dz;
      const nxA = d.nx, nyA = d.ny, nzA = d.nz;
      const dnxA = d.dnx, dnyA = d.dny, dnzA = d.dnz;
      const crA = d.cr, cgA = d.cg, cbA = d.cb;
      const matA = d.mat, itemA = d.item, stageA = d.stage, bendA = d.bend;
      const leanXA = d.itemLeanX, leanZA = d.itemLeanZ;

      let visCount = 0;
      for (let i = 0; i < count; i++) {
        if (stageA[i] > revealCut) continue;
        const item = itemA[i];
        const op = itemOpen[item];
        const bd = bendA[i];
        const px = kX + oxA[i] + lxA[i] + dxA[i] * op + leanXA[item] * bd * swayX;
        const py = kY + oyA[i] + lyA[i] + dyA[i] * op;
        const pz = kZ + ozA[i] + lzA[i] + dzA[i] * op + leanZA[item] * bd * swayZ;

        const wx = px * m0 + py * m3 + pz * m6;
        const wy = px * m1 + py * m4 + pz * m7;
        const wz = px * m2 + py * m5 + pz * m8;
        const depth = cameraDist - wz;
        if (depth <= 1.0) continue;

        const sc = focal / depth;
        const col = Math.floor((cxScreen + sc * wx) / cellW);
        const row = Math.floor((cyScreen - sc * (wy - centerHeight)) / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;

        const cellIdx = row * cols + col;
        visList[visCount++] = i;
        projCell[i] = cellIdx;
        projD[i] = depth;
        wxArr[i] = wx; wyArr[i] = wy; wzArr[i] = wz;
        if (depth < nearBuf[cellIdx]) nearBuf[cellIdx] = depth;
      }

      // Pass 1b: Drifting 3D Floating Petals (zero-allocation typed arrays)
      const pSys = petals;
      const pCount = pSys.n;
      const pShapeN = pSys.shapeN;
      const pAlive = introP > 0.25 ? smoothstep(0.25, 0.72, introP) : 0;
      let pwCount = 0;

      if (pAlive > 0.01) {
        const ps = pSys.shape, pn = pSys.normal, pc = pSys.color;
        for (let pi = 0; pi < pCount; pi++) {
          const lv = (pSys.level[pi] + elapsed * pSys.speed[pi]) % 1.0;
          const fadeSize = smoothstep(0.0, 0.05, lv) * smoothstep(1.0, 0.94, lv) * pAlive;
          const scPetal = pSys.size[pi] * fadeSize;
          if (scPetal < 0.012) continue;

          const px0 = pSys.home[pi] + Math.sin(elapsed * 0.75 + pSys.swayPhase[pi]) * 0.38;
          const py0 = 4.9 - 9.8 * lv;
          const pz0 = pSys.depth[pi];
          const ang = pSys.angle[pi] + elapsed * (0.6 + (pi % 5) * 0.14);
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const ax = pSys.axis[pi * 3], ay = pSys.axis[pi * 3 + 1], az = pSys.axis[pi * 3 + 2];
          const omc = 1 - ca;

          const r00 = ca + ax * ax * omc, r01 = ax * ay * omc - az * sa, r02 = ax * az * omc + ay * sa;
          const r10 = ay * ax * omc + az * sa, r11 = ca + ay * ay * omc, r12 = ay * az * omc - ax * sa;
          const r20 = az * ax * omc - ay * sa, r21 = az * ay * omc + ax * sa, r22 = ca + az * az * omc;
          const tint = pSys.tint[pi];

          for (let s = 0; s < pShapeN; s++) {
            const k = s * 3;
            const sx = ps[k], sy = ps[k + 1], sz = ps[k + 2];
            const wx = px0 + (sx * r00 + sy * r01 + sz * r02) * scPetal;
            const wy = py0 + (sx * r10 + sy * r11 + sz * r12) * scPetal;
            const wz = pz0 + (sx * r20 + sy * r21 + sz * r22) * scPetal;
            const depth = cameraDist - wz;
            if (depth <= 1.0) continue;
            const sc = focal / depth;
            const col = Math.floor((cxScreen + sc * wx) / cellW);
            const row = Math.floor((cyScreen - sc * (wy - centerHeight)) / cellH);
            if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
            const cellIdx = row * cols + col;
            if (depth < nearBuf[cellIdx]) nearBuf[cellIdx] = depth;
            const nx0 = pn[k], ny0 = pn[k + 1], nz0 = pn[k + 2];
            pwWx[pwCount] = wx; pwWy[pwCount] = wy; pwWz[pwCount] = wz;
            pwNx[pwCount] = nx0 * r00 + ny0 * r01 + nz0 * r02;
            pwNy[pwCount] = nx0 * r10 + ny0 * r11 + nz0 * r12;
            pwNz[pwCount] = nx0 * r20 + ny0 * r21 + nz0 * r22;
            pwR[pwCount] = pc[k] * tint; pwG[pwCount] = pc[k + 1] * tint; pwB[pwCount] = pc[k + 2] * tint;
            pwCell[pwCount] = cellIdx; pwD[pwCount] = depth;
            pwCount++;
          }
        }
      }

      // Pass 2: Shade front-most visible points for Bouquet (inlined for speed)
      for (let vi = 0; vi < visCount; vi++) {
        const i = visList[vi];
        const cellIdx = projCell[i];
        const depth = projD[i];
        if (depth > nearBuf[cellIdx] + 0.045) continue;

        const wx = wxArr[i], wy = wyArr[i], wz = wzArr[i];
        const op = itemOpen[itemA[i]];
        const lnx = nxA[i] + dnxA[i] * op;
        const lny = nyA[i] + dnyA[i] * op;
        const lnz = nzA[i] + dnzA[i] * op;
        let nx = lnx * m0 + lny * m3 + lnz * m6;
        let ny = lnx * m1 + lny * m4 + lnz * m7;
        let nz = lnx * m2 + lny * m5 + lnz * m8;
        const invN = 1.0 / Math.max(Math.sqrt(nx * nx + ny * ny + nz * nz), 1e-6);
        nx *= invN; ny *= invN; nz *= invN;

        let vx = -wx, vy = -wy, vz = cameraDist - wz;
        const invV = 1.0 / Math.max(Math.sqrt(vx * vx + vy * vy + vz * vz), 1e-6);
        vx *= invV; vy *= invV; vz *= invV;
        if (nx * vx + ny * vy + nz * vz < 0) { nx = -nx; ny = -ny; nz = -nz; }

        const nDotL = nx * KLX + ny * KLY + nz * KLZ;
        const diffuse = nDotL > -0.30 ? (nDotL + 0.30) * 0.7692308 : 0;

        const hx = KLX + vx, hy = KLY + vy, hz = KLZ + vz;
        const invH = 1.0 / Math.max(Math.sqrt(hx * hx + hy * hy + hz * hz), 1e-6);
        let mir = (nx * hx + ny * hy + nz * hz) * invH;
        if (mir < 0) mir = 0;
        const m2v = mir * mir, m4v = m2v * m2v, m8v = m4v * m4v;
        const m20v = m8v * m8v * m4v;

        const mat = matA[i];
        const shine = shineArr[mat];
        const ambient = ambientArr[mat];
        const across = wx * 0.80 + wy * 0.60 - wz * 0.25 + sunShiftWave;
        let st = (Math.sin(across * 1.55 + 0.9) + 0.80) * 1.4285714;
        st = st < 0 ? 0 : st > 1 ? 1 : st;
        const sun = st * st * (3 - 2 * st);
        const isTrans = mat === TULIP_M || mat === LEAF_M ? 1 : 0;
        const through = nDotL < 0 ? -nDotL * isTrans : 0;
        const light = (ambient + (1.12 - ambient) * diffuse + CONST.TRANSLUCENCY * through) * (1.0 - CONST.SUN_SHADOW * (1.0 - sun));
        const spec = 255.0 * shine * sun * m20v;

        sumR[cellIdx] += crA[i] * light * (invShR + dSunR * sun) + spec;
        sumG[cellIdx] += cgA[i] * light * (invShG + dSunG * sun) + spec;
        sumB[cellIdx] += cbA[i] * light * (invShB + dSunB * sun) + spec;
        sumN[cellIdx]++;
        if (depth <= nearBuf[cellIdx] + 0.001) {
          nearBuf[cellIdx] = depth;
          matBuf[cellIdx] = mat;
        }
      }

      // Shade drifting petals
      for (let i = 0; i < pwCount; i++) {
        const cellIdx = pwCell[i];
        const depth = pwD[i];
        if (depth > nearBuf[cellIdx] + 0.055) continue;
        const wx = pwWx[i], wy = pwWy[i], wz = pwWz[i];
        let nx = pwNx[i], ny = pwNy[i], nz = pwNz[i];
        let vx = -wx, vy = -wy, vz = cameraDist - wz;
        const invV = 1.0 / Math.max(Math.sqrt(vx * vx + vy * vy + vz * vz), 1e-6);
        vx *= invV; vy *= invV; vz *= invV;
        if (nx * vx + ny * vy + nz * vz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const nDotL = nx * KLX + ny * KLY + nz * KLZ;
        const diffuse = nDotL > -0.30 ? (nDotL + 0.30) * 0.7692308 : 0;
        const hx = KLX + vx, hy = KLY + vy, hz = KLZ + vz;
        const invH = 1.0 / Math.max(Math.sqrt(hx * hx + hy * hy + hz * hz), 1e-6);
        let mir = (nx * hx + ny * hy + nz * hz) * invH;
        if (mir < 0) mir = 0;
        const m2v = mir * mir, m4v = m2v * m2v, m8v = m4v * m4v;
        const m20v = m8v * m8v * m4v;
        const across = wx * 0.80 + wy * 0.60 - wz * 0.25 + sunShiftWave;
        let st = (Math.sin(across * 1.55 + 0.9) + 0.80) * 1.4285714;
        st = st < 0 ? 0 : st > 1 ? 1 : st;
        const sun = st * st * (3 - 2 * st);
        const through = nDotL < 0 ? -nDotL : 0;
        const light = (0.60 + 0.52 * diffuse + CONST.TRANSLUCENCY * through) * (1.0 - CONST.SUN_SHADOW * (1.0 - sun));
        const spec = 255.0 * 0.10 * sun * m20v;
        sumR[cellIdx] += pwR[i] * light * (invShR + dSunR * sun) + spec;
        sumG[cellIdx] += pwG[i] * light * (invShG + dSunG * sun) + spec;
        sumB[cellIdx] += pwB[i] * light * (invShB + dSunB * sun) + spec;
        sumN[cellIdx]++;
        if (depth <= nearBuf[cellIdx] + 0.001) {
          nearBuf[cellIdx] = depth;
          matBuf[cellIdx] = PETAL_M;
        }
      }

      // Pass 3: Contact Occlusion & Crisp Silhouette Outline (exact Python `_contact`)
      for (let i = 0; i < totalCells; i++) {
        const isLoose = matBuf[i] === PETAL_M;
        const fin = Number.isFinite(nearBuf[i]) && !isLoose;
        filledBuf[i] = fin ? nearBuf[i] : 99.0;
        softMask[i] = Math.min(filledBuf[i], cameraDist + 3.0);
      }
      const radX = Math.max(2, Math.round((0.16 / viewWidth) * cols));
      const radY = Math.max(1, Math.round((radX * cellW) / cellH));
      boxBlur(softMask, blurBuf, rows, cols, radX, radY);

      // Pass 4: Fast 32-bit copy of sun-ray background + ASCII/Soft composite
      pixels32.set(bgU32);
      const masks = atlas.masks;
      const masksClear = atlas.masksClear;
      const tokenIdx = atlas.tokenIdx;
      const blankIdx = atlas.blank;
      let litChars = 0;

      const useAscii = mode === "ascii";
      for (let r = 0; r < rows; r++) {
        const py0 = r * cellH;
        const pyEnd = Math.min(H, py0 + cellH);
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const cnt = sumN[idx];
          if (cnt === 0) continue;

          const mat = matBuf[idx];
          let contact = 1.0;
          if (mat !== PETAL_M) {
            const fVal = filledBuf[idx];
            const up = r > 0 ? filledBuf[idx - cols] : 99;
            const dn = r < rows - 1 ? filledBuf[idx + cols] : 99;
            const lf = c > 0 ? filledBuf[idx - 1] : 99;
            const rt = c < cols - 1 ? filledBuf[idx + 1] : 99;
            const closest = Math.min(up, dn, lf, rt);
            const ao = 1.0 - CONST.OCCLUSION * smoothstep(0.02, 0.85, softMask[idx] - blurBuf[idx]);
            const outl = 1.0 - CONST.OUTLINE * smoothstep(0.06, 0.35, fVal - closest);
            contact = ao * outl;
          }

          let cr = (sumR[idx] / cnt) * contact * CONST.BRIGHTNESS;
          let cg = (sumG[idx] / cnt) * contact * CONST.BRIGHTNESS;
          let cb = (sumB[idx] / cnt) * contact * CONST.BRIGHTNESS;
          const maxCh = Math.max(cr, cg, cb, 255);
          const norm = 255.0 / maxCh;
          cr = clamp(cr * norm, 0, 255);
          cg = clamp(cg * norm, 0, 255);
          cb = clamp(cb * norm, 0, 255);

          const lum = 0.30 * cr + 0.59 * cg + 0.11 * cb;
          if (lum < 6) continue;

          const px0 = c * cellW;
          const pxEnd = Math.min(W, px0 + cellW);

          if (useAscii) {
            const tier = mat * 3 + (lum > 52 ? 1 : 0) + (lum > 118 ? 1 : 0);
            const tok = tokenIdx[tier];
            const chIdx = tok[(c + 5 * r) % tok.length];
            if (chIdx === blankIdx) continue;
            litChars++;
            // Use transparent-backed glyph mask for floating petals so they look delicate, never blocky
            const glyph = mat === PETAL_M ? masksClear[chIdx] : masks[chIdx];
            for (let y = py0; y < pyEnd; y++) {
              const gRow = (y - py0) * cellW;
              let pOff = (y * W + px0) * 4;
              for (let x = px0; x < pxEnd; x++) {
                const gVal = glyph[gRow + (x - px0)];
                if (gVal <= 0.01) { pOff += 4; continue; }
                const rr = cr * gVal, gg = cg * gVal, bb = cb * gVal;
                if (rr > pixels[pOff]) pixels[pOff] = rr;
                if (gg > pixels[pOff + 1]) pixels[pOff + 1] = gg;
                if (bb > pixels[pOff + 2]) pixels[pOff + 2] = bb;
                pOff += 4;
              }
            }
          } else {
            // Soft luminous botanical cell fill (exact same 3D bouquet geometry)
            litChars++;
            const halfW = cellW * 0.5, halfH = cellH * 0.5;
            for (let y = py0; y < pyEnd; y++) {
              const dy = (y - py0 + 0.5 - halfH) / halfH;
              let pOff = (y * W + px0) * 4;
              for (let x = px0; x < pxEnd; x++) {
                const dx = (x - px0 + 0.5 - halfW) / halfW;
                const d2 = dx * dx + dy * dy;
                const fall = clamp(1.06 - 0.16 * d2, 0.72, 1.0);
                const rr = cr * fall, gg = cg * fall, bb = cb * fall;
                if (rr > pixels[pOff]) pixels[pOff] = rr;
                if (gg > pixels[pOff + 1]) pixels[pOff + 1] = gg;
                if (bb > pixels[pOff + 2]) pixels[pOff + 2] = bb;
                pOff += 4;
              }
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Draw twinkling amber dust glyphs (`.` `+` `*`) in empty air around the bouquet
      ctx.save();
      ctx.font = `600 ${Math.max(9, Math.round(W / 44))}px "JetBrains Mono", Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < dust.length; i++) {
        const pt = dust[i];
        const px = pt.x * W;
        const py = pt.y * H;
        const r = Math.floor(py / cellH);
        const c = Math.floor(px / cellW);
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        if (matBuf[r * cols + c] !== EMPTY_M) continue;
        const shine = Math.pow(0.5 + 0.5 * Math.sin(TAU * (pt.phase + elapsed * pt.speed)), 2) * Math.sin(Math.PI * pt.y);
        if (shine < 0.08) continue;
        ctx.fillStyle = `rgba(255, 206, 130, ${(shine * 0.85).toFixed(3)})`;
        ctx.fillText(pt.glyph, px, py);
      }
      ctx.restore();
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (visible) {
        renderFrame(dt);
      }
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      setupSize();
      if (running) return;
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    }

    function replay() {
      introTime = 0;
      isPlayingIntro = true;
    }

    function setMode(nextMode) {
      mode = nextMode === "soft" ? "soft" : "ascii";
    }

    function setBloom(val) {
      bloomOverride = val === null ? null : clamp(val, 0, 1);
    }

    function addYaw(deltaDeg) {
      targetYawOffset = clamp(targetYawOffset + deltaDeg, -75, 75);
    }

    function resetYaw() {
      targetYawOffset = 0;
    }

    function setVisible(isVis) {
      visible = isVis;
    }

    function setSignature(nextSig) {
      signature = String(nextSig || "");
    }

    function resize() {
      setupSize();
    }

    return {
      start, stop, replay, setMode, setBloom, addYaw, resetYaw, setVisible, setSignature, resize,
      getMode: () => mode,
    };
  }

  global.TulipEngine = {
    createBouquetRenderer: (canvas, opts = {}) => createRenderer(canvas, Object.assign({ single: false }, opts)),
    createSingleTulipRenderer: (canvas, opts = {}) => createRenderer(canvas, Object.assign({ single: true }, opts)),
  };
})(window);
