/**
 * =====================================================================
 *  LILY OF THE VALLEY ENGINE — Faithful JS Port from Python
 *  Preserves exact 39 hanging bells (6-point scalloped rims, glowing
 *  amber interior), 11 racemes + auto-routed pedicel arches, 10 folded
 *  arching leaves with midrib/veins, 5 satin ribbons + knot, diagonal
 *  golden sunbeam, 260 amber dust motes, shed pollen, 18 4-point star
 *  sparkles, ringing sway animation, and authentic ASCII token words.
 * =====================================================================
 */
(function (global) {
  "use strict";

  const TAU = Math.PI * 2;

  const CONST = {
    SEED: 11,
    DAYLIGHT: 0.3788,
    LANTERN_LIGHT: 1.10,
    RINGING: {
      0: [-0.328, 1.936], 1: [0.289, 1.610], 2: [0.384, 1.824], 3: [-0.033, 1.213],
      4: [0.339, 1.920], 5: [0.198, 1.819], 9: [-0.160, 1.688], 11: [0.062, 1.304],
    },
    STRUCK_BELL: 1,
    STRUCK_GLOW: 0.22,
    CAMERA_CENTER: [374.0, 745.0],
    KNOT: [376.0, 884.0, 30.0],
    BELLS: [
      [340, 438], [413, 428], [384, 466], [298, 467], [418, 496], [474, 503], [538, 494], [208, 510],
      [294, 512], [356, 514], [257, 530], [434, 540], [527, 546], [155, 546], [328, 552], [222, 566],
      [306, 588], [392, 572], [466, 584], [497, 566], [179, 597], [230, 620], [264, 596], [358, 606],
      [327, 628], [402, 634], [432, 612], [536, 616], [494, 634], [225, 670], [286, 660], [362, 654],
      [455, 656], [430, 688], [514, 690], [281, 702], [452, 728], [403, 728], [326, 704],
    ],
    BELL_SIZE: [28.0, 31.5],
    BELL_TALL: 0.90,
    BELL_TURN: 2.20,
    BELL_WAIST: 0.94,
    RIM_FLARE: 0.16,
    RIM_DROP: 0.44,
    RIM_CURL: 0.22,
    RIM_NOTCH: 0.80,
    BELL_RIDGE: 0.035,
    BELL_LEAN: 0.26,
    BELL_TILT: [-0.08, 0.34],

    RACEMES: [
      [13, [[318, 770], [250, 610], [190, 506]]],
      [7, [[326, 740], [278, 560], [246, 462]]],
      [3, [[346, 720], [326, 540], [330, 424]]],
      [0, [[358, 700], [330, 510], [304, 392]]],
      [1, [[376, 700], [374, 480], [378, 378]]],
      [5, [[396, 720], [430, 560], [440, 456]]],
      [6, [[412, 740], [470, 560], [500, 446]]],
      [27, [[420, 770], [488, 650], [500, 568]]],
      [34, [[424, 800], [464, 712], [482, 642]]],
      [20, [[310, 800], [244, 650], [212, 556]]],
      [29, [[332, 820], [276, 714], [258, 630]]],
    ],
    RACEME_FEET: [292, 306, 330, 344, 360, 378, 392, 406, 420, 318, 368],
    FOOT_HEIGHT: [1092, 1150],
    STEM_RADIUS: 3.5,
    PEDICEL_RADIUS: 1.9,
    PEDICEL_ARCH: 26.0,

    LEAVES: [
      [[[370, 874], [322, 740], [276, 630], [228, 530], [178, 430]], 46, -70, 10, 0.1],
      [[[384, 874], [436, 770], [506, 630], [570, 520], [617, 444]], 40, -74, -10, -0.1],
      [[[386, 876], [452, 786], [532, 680], [596, 590], [622, 498]], 36, -58, -8, 0.2],
      [[[384, 878], [450, 806], [526, 734], [600, 650], [664, 606]], 46, -40, -10, 0.1],
      [[[380, 866], [376, 800], [366, 720], [352, 600]], 36, -28, 6, 0.0],
      [[[410, 868], [420, 800], [440, 730], [452, 640]], 34, -32, -6, 0.1],
      [[[368, 878], [312, 826], [230, 778], [160, 790], [160, 884]], 24, -20, 12, 0.9],
      [[[372, 872], [286, 800], [170, 694], [34, 637]], 48, 4, 12, 0.0],
      [[[374, 876], [330, 846], [286, 806], [236, 778]], 40, 16, 8, 0.1],
      [[[378, 876], [470, 806], [600, 734], [728, 746]], 42, 22, -14, 0.5],
    ],
    LEAF_FOLD: 0.42,
    LEAF_VEIN: 0.10,

    RIBBONS: [
      [[[376, 886, 34], [408, 872, 44], [440, 894, 54], [450, 932, 52], [424, 936, 46], [398, 908, 44], [380, 888, 46]], 10.0, [0.5, 1.5, 2.4], true],
      [[[374, 886, 34], [346, 864, 44], [310, 876, 54], [297, 914, 56], [318, 940, 50], [352, 922, 46], [372, 890, 46]], 10.5, [0.4, 1.4, 2.6], true],
      [[[382, 884, 36], [430, 884, 46], [470, 930, 42], [489, 990, 36], [468, 1068, 34]], 12.0, [0.6, 0.1, -0.5], false],
      [[[372, 890, 36], [356, 968, 46], [306, 1076, 44], [212, 1146, 40]], 7.5, [0.3, -0.4, 0.6], false],
      [[[380, 890, 40], [405, 960, 54], [400, 1042, 52], [350, 1122, 50], [322, 1212, 48]], 15.0, [0.2, 0.5, -0.2], false],
    ],
    RIBBON_FOLD: 0.12,
    KNOT_SIZE: [14.0, 11.0, 12.0],

    BEAM_TOP: [64.0, -120.0],
    BEAM_AIM: [306.35, 520.0],
    BEAM_WIDTH: 92.0,
    BEAM_SPREAD: 0.085,
    BEAM_REACH: 640.0,
    BEAM_LIGHT: 0.62,
    BEAM_SHAFTS: 0.12,
    BEAM_COLOR: [238, 176, 104],

    LIGHT: [-0.559, -0.70, 0.56],
    KEY_COLOR: [255, 233, 172],
    FILL_DIR: [0.70, 0.05, 0.70],
    FILL_COLOR: [170, 194, 220],
    AMBIENT_COLOR: [206, 220, 206],

    BELL_COLOR: [250, 247, 230],
    BELL_CROWN: [214, 222, 150],
    BELL_INSIDE: [196, 190, 140],
    STEM_COLOR: [112, 148, 52],
    PEDICEL_COLOR: [168, 190, 78],
    FOOT_COLOR: [70, 104, 56],
    LEAF_COLOR: [86, 122, 54],
    LEAF_RIB: [146, 168, 90],
    SATIN_COLOR: [190, 184, 174],
    SATIN_SHINE: [255, 240, 214],
    GLOW_COLOR: [255, 196, 100],
    DUST_COLOR: [255, 196, 96],
    SPARKLE_COLOR: [255, 240, 206],

    SHED_GRAINS: [
      [413.5, 450.6, 2.2, 0.98], [417.3, 456.4, 2.0, 1.14], [415.2, 454.5, 1.4, 1.14],
      [384.2, 488.1, 1.8, 0.35], [417.9, 516.0, 2.0, 0.25],
    ],
    SPARKLES: [
      [207.2, 626.4, 16.24, 0.631], [297.5, 903.9, 13.61, 0.28], [289.5, 672.7, 23.83, 0.22],
      [319.2, 475.0, 22.27, 0.42], [526.1, 594.8, 13.41, 0.24], [387.2, 489.0, 27.95, 0.72],
      [335.8, 536.0, 28.94, 0.26], [321.1, 1053.4, 17.68, 0.68], [305.7, 681.2, 12.09, 0.65],
      [382.8, 716.5, 23.07, 0.22], [484.9, 522.3, 21.69, 0.25], [398.7, 908.7, 23.98, 0.22],
      [406.7, 693.0, 14.91, 0.32], [203.1, 553.4, 12.00, 0.46], [214.4, 688.4, 13.59, 0.70],
      [461.2, 697.4, 27.51, 0.28], [338.7, 1152.3, 16.09, 0.38], [374.4, 648.4, 20.71, 0.24],
    ],

    WORDS: [
      " ",
      "lightfalls",
      "lilyofthevalleybell",
      "stem",
      "leaf",
      "satinribbon",
    ],
    CELL_FILL: 0.44,
    HUD_COLOR: "rgba(232, 230, 234, 0.88)",
    HUD_DIM: "rgba(156, 142, 120, 0.74)",
  };

  const NONE_M = 0, BEAM_M = 1, BELL_M = 2, STEM_M = 3, LEAF_M = 4, SATIN_M = 5;

  /* -------------------------------------------------------------------
   *  Deterministic PRNG & Helpers
   * ------------------------------------------------------------------- */
  class SeededRNG {
    constructor(seed) {
      this.state = (seed >>> 0) || 1;
      this._spare = null;
    }
    random() {
      let t = (this.state += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    uniform(lo, hi) { return lo + (hi - lo) * this.random(); }
    normal() {
      if (this._spare !== null) { const v = this._spare; this._spare = null; return v; }
      let u = 0, v = 0;
      while (u === 0) u = this.random();
      while (v === 0) v = this.random();
      const mag = Math.sqrt(-2 * Math.log(u));
      this._spare = mag * Math.sin(TAU * v);
      return mag * Math.cos(TAU * v);
    }
  }

  function clamp(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }
  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function unit3(x, y, z) {
    const len = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-6);
    return [x / len, y / len, z / len];
  }
  function mixRgb(a, b, t, out) {
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }

  // Catmull-Rom spline matching Python `spline()`
  function spline(points, n) {
    const m = points.length;
    const dim = points[0].length;
    const padded = [];
    const first = [], last = [];
    for (let d = 0; d < dim; d++) {
      first.push(2 * points[0][d] - points[1][d]);
      last.push(2 * points[m - 1][d] - points[m - 2][d]);
    }
    padded.push(first, ...points, last);

    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const place = clamp(t, 0, 1) * (m - 1);
      const idx = Math.min(Math.floor(place), m - 2);
      const f = place - idx;
      const f2 = f * f, f3 = f2 * f;
      const a = padded[idx], b = padded[idx + 1], c = padded[idx + 2], d = padded[idx + 3];
      const pt = new Array(dim);
      for (let k = 0; k < dim; k++) {
        pt[k] = 0.5 * (
          2 * b[k] +
          (c[k] - a[k]) * f +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3
        );
      }
      out[i] = pt;
    }
    return out;
  }

  const LIGHT_U = unit3(...CONST.LIGHT);
  const FILL_U = unit3(...CONST.FILL_DIR);
  const HALF_U = unit3(LIGHT_U[0], LIGHT_U[1], LIGHT_U[2] + 1.0);
  const BEAM_DIR = (() => {
    const dx = CONST.BEAM_AIM[0] - CONST.BEAM_TOP[0];
    const dy = CONST.BEAM_AIM[1] - CONST.BEAM_TOP[1];
    const l = Math.hypot(dx, dy);
    return [dx / l, dy / l];
  })();

  /* -------------------------------------------------------------------
   *  Geometry Builder (Static greens, leaves, ribbons + 39 animated bells)
   * ------------------------------------------------------------------- */
  function buildLilyScene() {
    const rngTop = new SeededRNG(CONST.SEED + 100);
    const bellList = [];

    // 1. Precompute 39 bells (exact Python `Bell` geometry)
    for (let bi = 0; bi < CONST.BELLS.length; bi++) {
      const brng = new SeededRNG(CONST.SEED * 97 + bi * 13 + 7);
      const center2 = CONST.BELLS[bi];
      const size = brng.uniform(CONST.BELL_SIZE[0], CONST.BELL_SIZE[1]);
      const outward = (center2[0] - CONST.KNOT[0]) / 200;
      const lean = CONST.BELL_LEAN * clamp(outward, -1, 1) + brng.normal() * 0.06;
      const depth = 14 + 0.17 * (center2[1] - 560) - 22 * outward * outward + brng.uniform(-9, 9);
      const tiltA = brng.uniform(CONST.BELL_TILT[0], CONST.BELL_TILT[1]);
      const yawA = brng.uniform(0, TAU);

      // Build rest rotation matrix: rotY(yaw) @ rotX(-tilt) @ rotZ(lean)
      const cy = Math.cos(yawA), sy = Math.sin(yawA);
      const ct = Math.cos(-tiltA), st = Math.sin(-tiltA);
      const cl = Math.cos(lean), sl = Math.sin(lean);

      // Apply rotZ(lean) then rotX(-tilt) then rotY(yaw) to row vector (matches Python @ order)
      const xf = (x, y, z) => {
        // Z roll
        const x1 = x * cl + y * sl;
        const y1 = -x * sl + y * cl;
        const z1 = z;
        // X tilt
        const x2 = x1;
        const y2 = y1 * ct + z1 * st;
        const z2 = -y1 * st + z1 * ct;
        // Y yaw
        return [x2 * cy - z2 * sy, y2, x2 * sy + z2 * cy];
      };

      const crown = xf(0, -CONST.BELL_TALL * size, 0);
      const top = [center2[0] + crown[0], center2[1] + crown[1], depth + crown[2]];
      const ringSpec = CONST.RINGING[bi];
      const baseSwing = ringSpec ? ringSpec[0] : 0;
      const baseGlow = ringSpec ? ringSpec[1] : CONST.LANTERN_LIGHT;

      // Bell surface points (rows x cols)
      const rows = 20, cols = 22;
      const pts = [];
      const colTmp = [0, 0, 0];
      for (let ri = 0; ri < rows; ri++) {
        const t = ri / (rows - 1);
        const bend = CONST.BELL_TURN * Math.min(t / 0.80, 1);
        const rim = clamp((t - 0.80) / 0.20, 0, 1);
        const sinB = Math.sin(bend);
        const tall = -CONST.BELL_TALL * Math.cos(bend);
        for (let ci = 0; ci < cols; ci++) {
          const ang = (TAU * ci) / cols;
          const mod = ((6 * ang) / TAU) % 1.0;
          const point = Math.pow(1 - Math.abs(2 * mod - 1), 1.2);
          const radius = CONST.BELL_WAIST * Math.pow(Math.max(0, sinB), 0.88)
            * (1 + CONST.BELL_RIDGE * (Math.abs(Math.sin(3 * ang)) - 0.5) * sinB);
          const notch = 1 - CONST.RIM_NOTCH + CONST.RIM_NOTCH * point;
          const opened = radius + (CONST.RIM_FLARE * rim + CONST.RIM_CURL * Math.pow(rim, 4)) * notch;
          const drop = tall + CONST.RIM_DROP * rim * notch;
          const lx = opened * Math.cos(ang);
          const lz = opened * Math.sin(ang);

          const pW = xf(lx, drop, lz);
          const nRaw = xf(Math.cos(ang) * (0.75 + 0.25 * rim), -0.45 * (1 - 0.35 * t) + 0.3 * rim, Math.sin(ang) * (0.75 + 0.25 * rim));
          const nW = unit3(nRaw[0], nRaw[1], nRaw[2]);

          const seam = (1 - 0.10 * Math.exp(-Math.pow(Math.sin(3 * ang) / 0.16, 2)) * smoothstep(0.15, 0.5, t))
            * (1 - 0.42 * Math.exp(-Math.pow((t - 0.80) / 0.035, 2)))
            * (1 - 0.30 * rim * (1 - point));
          mixRgb(CONST.BELL_CROWN, CONST.BELL_COLOR, smoothstep(0.04, 0.26, t), colTmp);
          const glow = (0.16 + 0.95 * Math.pow(smoothstep(0.10, 0.85, t), 1.3)) * Math.pow(seam, 1.6);

          pts.push({
            rx: pW[0] * size - crown[0],
            ry: pW[1] * size - crown[1],
            rz: pW[2] * size - crown[2],
            nx: nW[0], ny: nW[1], nz: nW[2],
            r: (colTmp[0] * seam) / 255,
            g: (colTmp[1] * seam) / 255,
            b: (colTmp[2] * seam) / 255,
            glow,
            gloss: 0.20,
            inner: false,
          });

          // Warm glowing bell interior visible at mouth
          if (t >= 0.48 && nW[2] < 0.25) {
            pts.push({
              rx: pW[0] * size * 0.94 - crown[0],
              ry: pW[1] * size * 0.94 - crown[1],
              rz: pW[2] * size * 0.94 - crown[2],
              nx: -nW[0], ny: -nW[1], nz: -nW[2],
              r: CONST.BELL_INSIDE[0] / 255,
              g: CONST.BELL_INSIDE[1] / 255,
              b: CONST.BELL_INSIDE[2] / 255,
              glow: 1.48 * glow,
              gloss: 0.0,
              inner: true,
            });
          }
        }
      }

      bellList.push({
        index: bi,
        top,
        baseSwing,
        baseGlow,
        isRinging: Boolean(ringSpec),
        phase: bi * 0.73,
        stage: 0.36 + (bi / CONST.BELLS.length) * 0.28,
        pts,
      });
    }

    // Static point collector for racemes, pedicels, leaves, and ribbons
    const stat = [];
    const pushStat = (x, y, z, nx, ny, nz, r, g, b, mat, gloss, thin, stage) => {
      stat.push([x, y, z, nx, ny, nz, r / 255, g / 255, b / 255, mat, gloss, thin, stage]);
    };
    const colTmp = [0, 0, 0];

    // 2. Racemes (11 stems curving from feet through knot to apex bell)
    const racemes = [];
    for (let ri = 0; ri < CONST.RACEMES.length; ri++) {
      const [tip, path2] = CONST.RACEMES[ri];
      const foot = CONST.RACEME_FEET[ri];
      const top = bellList[tip].top;
      const ctrl = [];
      const base = [foot, rngTop.uniform(CONST.FOOT_HEIGHT[0], CONST.FOOT_HEIGHT[1]), rngTop.uniform(-8, 12)];
      const tie = [CONST.KNOT[0] + 0.07 * (path2[1][0] - CONST.KNOT[0]), CONST.KNOT[1], rngTop.uniform(-6, 10)];
      const middle = [0.5 * (base[0] + tie[0]), 0.5 * (base[1] + tie[1]), 0.5 * (base[2] + tie[2])];
      ctrl.push(base, middle, tie);
      for (let k = 0; k < path2.length; k++) {
        const dz = -6 + ((top[2] - 4 + 6) * (k + 1)) / path2.length;
        ctrl.push([path2[k][0], path2[k][1], dz]);
      }
      const apex = path2[path2.length - 1];
      ctrl.push([0.22 * apex[0] + 0.78 * top[0], 0.72 * apex[1] + 0.28 * top[1], top[2]], top);
      const line = spline(ctrl, 110);
      racemes.push(line);

      for (let i = 0; i < line.length; i++) {
        const t = i / (line.length - 1);
        mixRgb(CONST.FOOT_COLOR, CONST.STEM_COLOR, smoothstep(0.36, 0.62, t), colTmp);
        mixRgb(colTmp, CONST.PEDICEL_COLOR, smoothstep(0.70, 1.0, t), colTmp);
        const rad = CONST.STEM_RADIUS * (1.06 - 0.50 * t);
        const p0 = line[Math.max(0, i - 1)], p1 = line[Math.min(line.length - 1, i + 1)];
        const tang = unit3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
        const sx = -tang[1], sy = tang[0];
        const sLen = Math.max(Math.hypot(sx, sy), 1e-4);
        const sideX = sx / sLen, sideY = sy / sLen;
        for (let k = -2; k <= 2; k++) {
          const v = k / 2;
          const nz = Math.sqrt(Math.max(0, 1 - v * v));
          pushStat(
            line[i][0] + sideX * v * rad, line[i][1] + sideY * v * rad, line[i][2] + nz * rad,
            sideX * v, sideY * v, nz,
            colTmp[0], colTmp[1], colTmp[2], STEM_M, 0.20, 0.5, 0.02 + 0.34 * t
          );
        }
      }
    }

    // 3. Auto-routed Pedicel Arches connecting every bell to nearest raceme
    const tipSet = new Set(CONST.RACEMES.map((r) => r[0]));
    for (let bi = 0; bi < bellList.length; bi++) {
      if (tipSet.has(bi)) continue;
      const top = bellList[bi].top;
      let bestCost = Infinity, bestR = 0, bestIdx = 48;
      for (let ri = 0; ri < racemes.length; ri++) {
        const line = racemes[ri];
        for (let i = 48; i < line.length; i++) {
          const dx = line[i][0] - top[0];
          const dy = line[i][1] - top[1] - 16;
          const cost = Math.hypot(dx, dy) + (Math.abs(dx) < 12 ? 60 : 0);
          if (cost < bestCost) { bestCost = cost; bestR = ri; bestIdx = i; }
        }
      }
      const start = racemes[bestR][bestIdx];
      const high = Math.min(start[1], top[1]) - CONST.PEDICEL_ARCH * rngTop.uniform(0.8, 1.3);
      const p1 = [0.85 * start[0] + 0.15 * top[0], high, start[2]];
      const p2 = [top[0], high, top[2]];
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, u = 1 - t;
        const x = u * u * u * start[0] + 3 * t * u * u * p1[0] + 3 * t * t * u * p2[0] + t * t * t * top[0];
        const y = u * u * u * start[1] + 3 * t * u * u * p1[1] + 3 * t * t * u * p2[1] + t * t * t * top[1];
        const z = u * u * u * start[2] + 3 * t * u * u * p1[2] + 3 * t * t * u * p2[2] + t * t * t * top[2];
        for (let k = -1; k <= 1; k++) {
          pushStat(
            x + k * 1.4, y, z + 1.5, k * 0.4, -0.2, 0.9,
            CONST.PEDICEL_COLOR[0], CONST.PEDICEL_COLOR[1], CONST.PEDICEL_COLOR[2],
            STEM_M, 0.16, 0.5, 0.28 + 0.16 * t
          );
        }
      }
    }

    // 4. Ten Sculpted Arching Folded Leaves
    for (let li = 0; li < CONST.LEAVES.length; li++) {
      const [path2, width, depth, arch, twist] = CONST.LEAVES[li];
      const lrng = new SeededRNG(CONST.SEED * 31 + 200 + li);
      const phase1 = lrng.uniform(0, TAU), phase2 = lrng.uniform(0, TAU);
      const ctrl = path2.map((pt, k) => [pt[0], pt[1], depth + 10 * k]);
      const rows = 58, cols = 15;
      const line = spline(ctrl, rows);

      for (let ri = 0; ri < rows; ri++) {
        const u = ri / (rows - 1);
        const p0 = line[Math.max(0, ri - 1)], p1 = line[Math.min(rows - 1, ri + 1)];
        const tang = unit3(p1[0] - p0[0], p1[1] - p0[1], 0);
        const sideX = -tang[1], sideY = tang[0];
        const halfBase = width * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(0.10 + 0.90 * u, 0.92))), 0.85)
          + 2.2 * Math.sin(7 * u + phase1) * Math.sin(Math.PI * u);
        const roll = twist * smoothstep(0.35, 1.0, u) * 1.2;
        const cosR = Math.cos(roll), sinR = Math.sin(roll);
        const archZ = arch * Math.sin(Math.PI * u);

        for (let ci = 0; ci < cols; ci++) {
          const v = -1 + (2 * ci) / (cols - 1);
          const fold = CONST.LEAF_FOLD * Math.abs(v) - 0.20 * v * v;
          const x = line[ri][0] + sideX * halfBase * cosR * v;
          const y = line[ri][1] + sideY * halfBase * cosR * v;
          const z = line[ri][2] + halfBase * (fold * cosR + 0.7 * v * sinR) + archZ;

          const rib = Math.exp(-Math.pow(v / 0.05, 2)) * (1 - 0.6 * u);
          const vein = 1 + CONST.LEAF_VEIN * Math.cos(v * 17 + phase2) * (1 - Math.abs(v)) + 0.06 * Math.sin(5 * u + 3 * v);
          mixRgb(CONST.LEAF_COLOR, CONST.LEAF_RIB, clamp(0.75 * rib + 0.10, 0, 1), colTmp);
          const nx = sideX * (v >= 0 ? -0.35 : 0.35);
          const ny = sideY * (v >= 0 ? -0.35 : 0.35);
          const nU = unit3(nx, ny, 0.88);
          pushStat(x, y, z, nU[0], nU[1], nU[2], colTmp[0] * vein, colTmp[1] * vein, colTmp[2] * vein, LEAF_M, 0.16, 0.6, 0.10 + (li / CONST.LEAVES.length) * 0.12 + 0.24 * u);
        }
      }
    }

    // 5. Satin Ribbon Loops, Tails & Knot
    for (let rbi = 0; rbi < CONST.RIBBONS.length; rbi++) {
      const [line3, width, twist, isLoop] = CONST.RIBBONS[rbi];
      const rows = isLoop ? 48 : 56;
      const cols = 11;
      const spot = spline(line3, rows);
      const rollArr = spline(twist.map((w) => [w]), rows);
      for (let ri = 0; ri < rows; ri++) {
        const u = ri / (rows - 1);
        const p0 = spot[Math.max(0, ri - 1)], p1 = spot[Math.min(rows - 1, ri + 1)];
        const tang = unit3(p1[0] - p0[0], p1[1] - p0[1], 0);
        const sideX = -tang[1], sideY = tang[0];
        const roll = rollArr[ri][0];
        let half = width * (0.35 + 0.65 * smoothstep(0, 0.16, u));
        if (isLoop) half *= 0.35 + 0.65 * smoothstep(0, 0.16, 1 - u);
        const wide = half * Math.max(Math.abs(Math.cos(roll)), 0.34);
        const notch = isLoop ? 0 : smoothstep(0.93, 1.0, u) * width * 0.8;

        for (let ci = 0; ci < cols; ci++) {
          const v = -1 + (2 * ci) / (cols - 1);
          const x = spot[ri][0] + sideX * wide * v + tang[0] * notch * (v - 0.2);
          const y = spot[ri][1] + sideY * wide * v + tang[1] * notch * (v - 0.2);
          const z = spot[ri][2] + half * Math.sin(roll) * v + CONST.RIBBON_FOLD * width * Math.sin(4.2 * v + 9 * u) + 3 * Math.sin(7 * u);
          const hem = 1 - 0.28 * Math.exp(-Math.pow((Math.abs(v) - 0.84) / 0.07, 2));
          const shade = hem * (0.55 + 0.45 * smoothstep(0, 0.12, u));
          const nU = unit3(sideX * Math.cos(4.2 * v + 9 * u) * 0.45, sideY * 0.25, 0.9);
          pushStat(
            x, y, z, nU[0], nU[1], nU[2],
            CONST.SATIN_COLOR[0] * shade, CONST.SATIN_COLOR[1] * shade, CONST.SATIN_COLOR[2] * shade,
            SATIN_M, 1.0, 0.5, 0.22 + (isLoop ? 0.14 : 0.24) * u
          );
        }
      }
    }

    // Center Ribbon Knot
    for (let ri = 0; ri < 14; ri++) {
      const tall = -1 + (2 * ri) / 13;
      const ringBase = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(tall), 2.6)));
      for (let ci = 0; ci < 18; ci++) {
        const turn = (Math.PI * ci) / 17;
        const ring = ringBase * (1 + 0.06 * Math.sin(8 * tall + 1.6 * Math.cos(turn)));
        const nx = ring * Math.cos(turn), ny = tall * 0.75, nz = ring * Math.sin(turn);
        const nU = unit3(nx, ny, nz);
        pushStat(
          CONST.KNOT[0] + CONST.KNOT_SIZE[0] * ring * Math.cos(turn),
          CONST.KNOT[1] + CONST.KNOT_SIZE[1] * tall,
          54.0 + CONST.KNOT_SIZE[2] * ring * Math.sin(turn),
          nU[0], nU[1], nU[2],
          CONST.SATIN_COLOR[0], CONST.SATIN_COLOR[1], CONST.SATIN_COLOR[2],
          SATIN_M, 1.0, 0.0, 0.24
        );
      }
    }

    // Pack static points into flat TypedArrays for ultra-fast rendering
    const sn = stat.length;
    const sx = new Float32Array(sn), sy = new Float32Array(sn), sz = new Float32Array(sn);
    const snx = new Float32Array(sn), sny = new Float32Array(sn), snz = new Float32Array(sn);
    const sr = new Float32Array(sn), sg = new Float32Array(sn), sb = new Float32Array(sn);
    const smat = new Uint8Array(sn);
    const sgloss = new Float32Array(sn), sthin = new Float32Array(sn), sstage = new Float32Array(sn);
    for (let i = 0; i < sn; i++) {
      const p = stat[i];
      sx[i] = p[0]; sy[i] = p[1]; sz[i] = p[2];
      snx[i] = p[3]; sny[i] = p[4]; snz[i] = p[5];
      sr[i] = p[6]; sg[i] = p[7]; sb[i] = p[8];
      smat[i] = p[9]; sgloss[i] = p[10]; sthin[i] = p[11]; sstage[i] = p[12];
    }

    // Dust motes along golden diagonal sunbeam
    const drng = new SeededRNG(CONST.SEED + 101);
    const dust = [];
    for (let i = 0; i < 140; i++) {
      const along = drng.random();
      const across = clamp(drng.normal() * 0.78, -2.1, 2.1);
      const far = 150 + 740 * along;
      const wave = across * 1.35 * (CONST.BEAM_WIDTH + CONST.BEAM_SPREAD * far);
      dust.push({
        x: CONST.BEAM_TOP[0] + BEAM_DIR[0] * far + BEAM_DIR[1] * wave,
        y: CONST.BEAM_TOP[1] + BEAM_DIR[1] * far - BEAM_DIR[0] * wave,
        size: 1.0 + 2.2 * Math.pow(drng.random(), 2.4),
        phase: drng.random(),
        speed: drng.uniform(0.18, 0.45),
        base: Math.pow(Math.sin(Math.PI * along), 0.6) * Math.exp(-0.25 * across * across),
      });
    }

    return {
      bells: bellList,
      stat: { count: sn, sx, sy, sz, snx, sny, snz, sr, sg, sb, smat, sgloss, sthin, sstage },
      dust,
    };
  }

  /* -------------------------------------------------------------------
   *  Glyph Atlas for Crisp ASCII Lily of the Valley Words
   * ------------------------------------------------------------------- */
  function buildAtlas(cellW, cellH, fontSize) {
    const set = new Set([" "]);
    for (const w of CONST.WORDS) for (const ch of w) set.add(ch);
    const chars = Array.from(set).sort();
    const blank = chars.indexOf(" ");
    const masks = chars.map((ch) => {
      const off = document.createElement("canvas");
      off.width = cellW; off.height = cellH;
      const octx = off.getContext("2d");
      octx.fillStyle = "#000"; octx.fillRect(0, 0, cellW, cellH);
      octx.fillStyle = "#fff";
      octx.font = `700 ${fontSize}px "JetBrains Mono", Consolas, "Courier New", monospace`;
      octx.textAlign = "center"; octx.textBaseline = "middle";
      octx.fillText(ch, cellW / 2, cellH / 2 + 0.5);
      const data = octx.getImageData(0, 0, cellW, cellH).data;
      const out = new Float32Array(cellW * cellH);
      for (let i = 0; i < out.length; i++) out[i] = data[i * 4] / 255.0;
      return out;
    });
    const wordCodes = CONST.WORDS.map((w) => Array.from(w).map((ch) => chars.indexOf(ch)));
    return { chars, blank, masks, wordCodes };
  }

  /* -------------------------------------------------------------------
   *  Main Lily of the Valley Renderer
   * ------------------------------------------------------------------- */
  function createLilyRenderer(canvas, options = {}) {
    const ctx = canvas.getContext("2d", { alpha: false });
    let signature = options.signature || "";
    const introDuration = options.introDuration || 4.8;
    let bloomLevel = null; // null = natural 100% golden glow; 0..1 = slider!
    let userOffsetX = 0, targetOffsetX = 0;
    let introTime = 0, isPlayingIntro = true;
    let running = false, rafId = null, lastTs = 0, elapsed = 0, visible = true;

    let W = 0, H = 0, cellW = 5, cellH = 7, cols = 0, rows = 0, k = 1, shiftX = 0, shiftY = 0;
    let atlas = null, imageData = null, pixels = null, pixels32 = null, bgU32 = null;
    let depthBuf, rBuf, gBuf, bBuf, matBuf, beamBuf;
    let sceneData = buildLilyScene();

    function setupSize() {
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.min(1180, Math.round(rect.width || window.innerWidth)));
      const targetH = Math.max(420, Math.min(860, Math.round(rect.height || window.innerHeight)));
      if (targetW === W && targetH === H && atlas) return;

      W = targetW; H = targetH;
      canvas.width = W; canvas.height = H;

      // Crisp high-density ASCII grid matching the delicate Lily of the Valley aesthetic
      const refDim = Math.min(W, H);
      const fontSize = Math.max(6, Math.min(8, Math.round(refDim / 92)));
      cellW = Math.max(4, Math.round(fontSize * 0.62));
      cellH = Math.max(5, Math.round(fontSize * 0.94));
      cols = Math.ceil(W / cellW);
      rows = Math.ceil(H / cellH);

      // Fit full bouquet height (378..1212) nicely between top name and bottom controls
      const safeH = H * 0.72;
      const safeW = W * 0.78;
      k = Math.min(safeW / 760, safeH / 880);
      shiftX = W * 0.5 - CONST.CAMERA_CENTER[0] * k;
      shiftY = H * 0.505 - 790 * k;

      atlas = buildAtlas(cellW, cellH, fontSize);
      imageData = ctx.createImageData(W, H);
      pixels = imageData.data;
      pixels32 = new Uint32Array(pixels.buffer);

      const total = rows * cols;
      depthBuf = new Float32Array(total);
      rBuf = new Float32Array(total);
      gBuf = new Float32Array(total);
      bBuf = new Float32Array(total);
      matBuf = new Uint8Array(total);
      beamBuf = new Float32Array(total);

      // Precompute soft golden diagonal sunbeam on pure #000000 black
      bgU32 = new Uint32Array(W * H);
      for (let r = 0; r < rows; r++) {
        const yWorld = ((r + 0.5) * cellH - shiftY) / k;
        for (let c = 0; c < cols; c++) {
          const xWorld = ((c + 0.5) * cellW - shiftX) / k;
          const dx = xWorld - CONST.BEAM_TOP[0];
          const dy = yWorld - CONST.BEAM_TOP[1];
          const along = Math.max(0, dx * BEAM_DIR[0] + dy * BEAM_DIR[1]);
          const across = dx * BEAM_DIR[1] - dy * BEAM_DIR[0];
          const share = across / (CONST.BEAM_WIDTH + CONST.BEAM_SPREAD * along);
          const shafts = 1 + CONST.BEAM_SHAFTS * (Math.sin(5.2 * share + 4.570) + 0.6 * Math.sin(9.4 * share - 3.270));
          const haze = Math.exp(-share * share) * shafts / (1 + Math.pow(along / CONST.BEAM_REACH, 5)) * CONST.BEAM_LIGHT * CONST.DAYLIGHT;
          beamBuf[r * cols + c] = haze;
        }
      }

      // Smooth pixel-level diagonal glow backdrop
      for (let y = 0; y < H; y++) {
        const yWorld = (y - shiftY) / k;
        const rowOff = y * W;
        for (let x = 0; x < W; x++) {
          const xWorld = (x - shiftX) / k;
          const dx = xWorld - CONST.BEAM_TOP[0];
          const dy = yWorld - CONST.BEAM_TOP[1];
          const along = Math.max(0, dx * BEAM_DIR[0] + dy * BEAM_DIR[1]);
          const across = dx * BEAM_DIR[1] - dy * BEAM_DIR[0];
          const share = across / (CONST.BEAM_WIDTH + CONST.BEAM_SPREAD * along);
          const haze = Math.exp(-share * share) / (1 + Math.pow(along / CONST.BEAM_REACH, 5)) * 0.14;
          const r = clamp(haze * CONST.BEAM_COLOR[0], 0, 255) | 0;
          const g = clamp(haze * CONST.BEAM_COLOR[1], 0, 255) | 0;
          const b = clamp(haze * CONST.BEAM_COLOR[2], 0, 255) | 0;
          bgU32[rowOff + x] = (255 << 24) | (b << 16) | (g << 8) | r;
        }
      }
    }

    function shadeCell(cellIdx, z, nx, ny, nz, ar, ag, ab, mat, gloss, thin, bellGlow, xWorld, yWorld, glowScale, daylight) {
      if (z < depthBuf[cellIdx] - 0.1) return;

      const facing = nx * LIGHT_U[0] + ny * LIGHT_U[1] + nz * LIGHT_U[2];
      const lit = clamp((facing + 0.16) / 1.16, 0, 1) + 0.42 * thin * clamp(0.45 - facing, 0, 1);

      const dx = xWorld - CONST.BEAM_TOP[0];
      const dy = yWorld - CONST.BEAM_TOP[1];
      const along = Math.max(0, dx * BEAM_DIR[0] + dy * BEAM_DIR[1]);
      const across = dx * BEAM_DIR[1] - dy * BEAM_DIR[0];
      const pool = Math.exp(-Math.pow((across + 70) / 215, 2)) / (1 + Math.pow(along / 790, 7));
      const power = 1.80 * daylight * (0.20 + 0.80 * pool);

      const shine = clamp(nx * HALF_U[0] + ny * HALF_U[1] + nz * HALF_U[2], 0, 1);
      const isSatin = mat === SATIN_M;
      const gleam = isSatin
        ? 0.60 * Math.pow(shine, 24) + 0.20 * Math.pow(shine, 4)
        : gloss * Math.pow(shine, 16);
      const limb = mat === BELL_M ? 1 - 0.46 * Math.pow(1 - clamp(nz, 0, 1), 1.5) : 1.0;
      const fill = Math.max(0, nx * FILL_U[0] + ny * FILL_U[1] + nz * FILL_U[2]) * 0.17 * (0.5 + 0.5 * daylight);

      // Warm lantern ember cast onto surrounding stems & leaves
      const ex = (xWorld - 350) / 230, ey = (yWorld - 620) / 190;
      const ember = mat !== BELL_M ? 0.62 * glowScale * Math.exp(-ex * ex - ey * ey) : 0;

      const lR = lit * power * (CONST.KEY_COLOR[0] / 255) + 0.18 * (CONST.AMBIENT_COLOR[0] / 255) + fill * (CONST.FILL_COLOR[0] / 255) + ember * (CONST.GLOW_COLOR[0] / 255);
      const lG = lit * power * (CONST.KEY_COLOR[1] / 255) + 0.18 * (CONST.AMBIENT_COLOR[1] / 255) + fill * (CONST.FILL_COLOR[1] / 255) + ember * (CONST.GLOW_COLOR[1] / 255);
      const lB = lit * power * (CONST.KEY_COLOR[2] / 255) + 0.18 * (CONST.AMBIENT_COLOR[2] / 255) + fill * (CONST.FILL_COLOR[2] / 255) + ember * (CONST.GLOW_COLOR[2] / 255);

      const spR = gleam * (power + 0.10) * (isSatin ? CONST.SATIN_SHINE[0] : CONST.KEY_COLOR[0]) / 255;
      const spG = gleam * (power + 0.10) * (isSatin ? CONST.SATIN_SHINE[1] : CONST.KEY_COLOR[1]) / 255;
      const spB = gleam * (power + 0.10) * (isSatin ? CONST.SATIN_SHINE[2] : CONST.KEY_COLOR[2]) / 255;

      const gm = bellGlow * limb;
      const cr = ar * lR * limb + spR + gm * (CONST.GLOW_COLOR[0] / 255) * (0.35 + 0.65 * ar);
      const cg = ag * lG * limb + spG + gm * (CONST.GLOW_COLOR[1] / 255) * (0.35 + 0.65 * ag);
      const cb = ab * lB * limb + spB + gm * (CONST.GLOW_COLOR[2] / 255) * (0.35 + 0.65 * ab);

      depthBuf[cellIdx] = z;
      rBuf[cellIdx] = cr;
      gBuf[cellIdx] = cg;
      bBuf[cellIdx] = cb;
      matBuf[cellIdx] = mat;
    }

    function renderFrame(dt) {
      if (!atlas || W === 0) return;
      elapsed += dt;
      if (isPlayingIntro) {
        introTime += dt;
        if (introTime >= introDuration) { introTime = introDuration; isPlayingIntro = false; }
      }

      const introP = clamp(introTime / introDuration, 0, 1);
      const revealCut = easeOutCubic(Math.min(1, introP * 1.15));
      const bloomCtrl = bloomLevel !== null ? bloomLevel : 0.78;
      // Slider controls lantern glow, bell openness/swing, and warm daylight!
      const glowRamp = smoothstep(0.45, 0.98, introP) * (0.28 + 1.15 * bloomCtrl);
      const daylight = CONST.DAYLIGHT * (0.55 + 0.90 * bloomCtrl);
      const swayStrength = 0.35 + 0.95 * bloomCtrl;

      userOffsetX += (targetOffsetX - userOffsetX) * Math.min(1, dt * 8);
      const windGlobal = Math.sin(elapsed * 0.9) * 5.2 * swayStrength + userOffsetX * 0.45;

      depthBuf.fill(-9999);
      rBuf.fill(0); gBuf.fill(0); bBuf.fill(0);
      matBuf.fill(NONE_M);

      // Draw static racemes, pedicels, leaves & ribbons
      const st = sceneData.stat;
      for (let i = 0; i < st.count; i++) {
        if (st.sstage[i] > revealCut) continue;
        const xW = st.sx[i];
        const yW = st.sy[i];
        // Gentle upper sway anchored around knot / feet
        const swayFactor = clamp((CONST.KNOT[1] - yW) / 420, 0, 1);
        const px = xW + windGlobal * swayFactor;
        const col = Math.floor((px * k + shiftX) / cellW);
        const row = Math.floor((yW * k + shiftY) / cellH);
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
        shadeCell(
          row * cols + col, st.sz[i],
          st.snx[i], st.sny[i], st.snz[i],
          st.sr[i], st.sg[i], st.sb[i],
          st.smat[i], st.sgloss[i], st.sthin[i], 0,
          xW, yW, glowRamp, daylight
        );
      }

      // Draw 39 swinging glowing lantern bells
      const bells = sceneData.bells;
      for (let bi = 0; bi < bells.length; bi++) {
        const bell = bells[bi];
        if (bell.stage > revealCut) continue;
        const popScale = smoothstep(bell.stage, Math.min(1, bell.stage + 0.14), revealCut);
        const top = bell.top;
        const swayFactor = clamp((CONST.KNOT[1] - top[1]) / 420, 0, 1);
        const chime = bell.isRinging
          ? Math.sin(elapsed * 2.1 + bell.phase) * 0.22 * swayStrength
          : Math.sin(elapsed * 1.1 + bell.phase) * 0.05 * swayStrength;
        const swing = bell.baseSwing * (0.4 + 0.8 * bloomCtrl) + chime;
        const cs = Math.cos(swing), sn = Math.sin(swing);
        const bellGlow = bell.baseGlow * glowRamp * (0.85 + 0.18 * Math.sin(elapsed * 2.4 + bell.phase));
        const anchorX = top[0] + windGlobal * swayFactor;
        const anchorY = top[1];
        const anchorZ = top[2];

        const pts = bell.pts;
        for (let pi = 0; pi < pts.length; pi++) {
          const p = pts[pi];
          const rx = (p.rx * cs - p.ry * sn) * popScale;
          const ry = (p.rx * sn + p.ry * cs) * popScale;
          const px = anchorX + rx;
          const py = anchorY + ry;
          const pz = anchorZ + p.rz * popScale;
          const col = Math.floor((px * k + shiftX) / cellW);
          const row = Math.floor((py * k + shiftY) / cellH);
          if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
          const nx = p.nx * cs - p.ny * sn;
          const ny = p.nx * sn + p.ny * cs;
          shadeCell(
            row * cols + col, pz,
            nx, ny, p.nz,
            p.r, p.g, p.b,
            BELL_M, p.gloss, 1.0, p.glow * bellGlow,
            px, py, glowRamp, daylight
          );
        }
      }

      // Copy smooth sunbeam backdrop & composite crisp ASCII words
      pixels32.set(bgU32);
      const masks = atlas.masks;
      const wordCodes = atlas.wordCodes;
      const blank = atlas.blank;
      const fillAmt = CONST.CELL_FILL;
      let litCount = 0;

      for (let r = 0; r < rows; r++) {
        const py0 = r * cellH;
        const pyEnd = Math.min(H, py0 + cellH);
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          let mat = matBuf[idx];
          let cr = rBuf[idx], cg = gBuf[idx], cb = bBuf[idx];

          // Add diagonal lightfall ASCII characters in empty air inside the sunbeam
          if (mat === NONE_M) {
            const hz = beamBuf[idx] * (0.6 + 0.65 * bloomCtrl);
            if (hz < 0.025) continue;
            mat = BEAM_M;
            cr = hz * (CONST.BEAM_COLOR[0] / 255);
            cg = hz * (CONST.BEAM_COLOR[1] / 255);
            cb = hz * (CONST.BEAM_COLOR[2] / 255);
          }

          // Filmic tone-mapping matching Python `_expose`
          const lum = 0.30 * cr + 0.59 * cg + 0.11 * cb;
          cr = Math.max(lum + (cr - lum) * 1.12, 0) * 1.32;
          cg = Math.max(lum + (cg - lum) * 1.12, 0) * 1.32;
          cb = Math.max(lum + (cb - lum) * 1.12, 0) * 1.32;
          const peak = Math.max(cr, cg, cb, 1e-6);
          const shown = peak > 0.72 ? 1 - 0.28 * Math.exp(-(peak - 0.72) / 0.28) : peak;
          const sc = (shown / peak) * 255;
          cr = clamp(cr * sc, 0, 255);
          cg = clamp(cg * sc, 0, 255);
          cb = clamp(cb * sc, 0, 255);

          if (Math.max(cr, cg, cb) < 10) continue;

          const tok = wordCodes[mat];
          const chIdx = tok[(c + 5 * r) % tok.length];
          if (chIdx === blank) continue;
          litCount++;

          const glyph = masks[chIdx];
          const px0 = c * cellW;
          const pxEnd = Math.min(W, px0 + cellW);
          const isBeam = mat === BEAM_M;
          const bgFill = isBeam ? 0.0 : fillAmt;

          for (let y = py0; y < pyEnd; y++) {
            const gRow = (y - py0) * cellW;
            let pOff = (y * W + px0) * 4;
            for (let x = px0; x < pxEnd; x++) {
              const ink = glyph[gRow + (x - px0)];
              const gVal = bgFill + (1 - bgFill) * ink;
              if (gVal <= 0.01) { pOff += 4; continue; }
              const rr = cr * gVal, gg = cg * gVal, bb = cb * gVal;
              if (rr > pixels[pOff]) pixels[pOff] = rr;
              if (gg > pixels[pOff + 1]) pixels[pOff + 1] = gg;
              if (bb > pixels[pOff + 2]) pixels[pOff + 2] = bb;
              pOff += 4;
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Draw warm golden dust motes & shed pollen
      ctx.save();
      const dustAlphaScale = smoothstep(0.25, 0.85, introP) * (0.4 + 0.8 * bloomCtrl);
      if (dustAlphaScale > 0.02) {
        for (let i = 0; i < sceneData.dust.length; i++) {
          const d = sceneData.dust[i];
          const px = (d.x + Math.sin(elapsed * 0.4 + d.phase * TAU) * 10) * k + shiftX;
          const py = ((d.y - elapsed * 8 * d.speed) % 1200 + 1200) % 1200 * k + shiftY - 120 * k;
          if (px < 0 || px >= W || py < 0 || py >= H) continue;
          const twinkle = (0.45 + 0.55 * Math.sin(TAU * (d.phase + elapsed * d.speed))) * d.base * dustAlphaScale;
          if (twinkle < 0.08) continue;
          ctx.fillStyle = `rgba(255, 196, 96, ${(twinkle * 0.85).toFixed(3)})`;
          const rad = Math.max(0.8, d.size * k * 0.8);
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, TAU);
          ctx.fill();
        }
        for (let i = 0; i < CONST.SHED_GRAINS.length; i++) {
          const [gx, gy, gs, gl] = CONST.SHED_GRAINS[i];
          const px = (gx + windGlobal * 0.6) * k + shiftX;
          const py = (gy + ((elapsed * 12 + i * 7) % 36)) * k + shiftY;
          ctx.fillStyle = `rgba(255, 206, 118, ${clamp(gl * 0.55 * dustAlphaScale, 0, 0.95).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.0, gs * k * 0.9), 0, TAU);
          ctx.fill();
        }
      }

      // Draw 18 4-point star sparkles + struck bell flash
      const drawStar = (sx, sy, armPx, alpha) => {
        if (alpha < 0.05) return;
        ctx.save();
        ctx.translate(sx, sy);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, armPx * 0.45);
        grad.addColorStop(0, `rgba(255, 244, 214, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 204, 120, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, armPx * 0.45, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 240, 206, ${(alpha * 0.92).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 1.0 * k);
        ctx.beginPath();
        ctx.moveTo(-armPx, 0); ctx.lineTo(armPx, 0);
        ctx.moveTo(0, -armPx); ctx.lineTo(0, armPx);
        ctx.stroke();
        ctx.restore();
      };

      const starGate = smoothstep(0.58, 0.98, introP) * (0.35 + 0.95 * bloomCtrl);
      for (let i = 0; i < CONST.SPARKLES.length; i++) {
        const [sx, sy, reach, lgt] = CONST.SPARKLES[i];
        const pulse = 0.45 + 0.55 * Math.pow(Math.sin(elapsed * 1.45 + i * 1.7) * 0.5 + 0.5, 2);
        const swayFactor = clamp((CONST.KNOT[1] - sy) / 420, 0, 1);
        drawStar((sx + windGlobal * swayFactor) * k + shiftX, sy * k + shiftY, reach * k * 0.85, clamp(lgt * pulse * 1.5 * starGate, 0, 0.95));
      }
      // Struck bell main sparkle
      const struck = bells[CONST.STRUCK_BELL];
      const struckSway = clamp((CONST.KNOT[1] - struck.top[1]) / 420, 0, 1);
      drawStar((struck.top[0] + windGlobal * struckSway) * k + shiftX, struck.top[1] * k + shiftY, 34 * k, clamp(0.75 * starGate * (0.65 + 0.35 * Math.sin(elapsed * 2.2)), 0, 0.95));
      ctx.restore();
    }

    function loop(ts) {
      if (!running) return;
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (visible) renderFrame(dt);
      rafId = requestAnimationFrame(loop);
    }

    return {
      start() {
        setupSize();
        if (running) return;
        running = true; lastTs = 0;
        rafId = requestAnimationFrame(loop);
      },
      stop() {
        running = false;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
      },
      replay() { introTime = 0; isPlayingIntro = true; },
      setBloom(val) { bloomLevel = val === null ? null : clamp(val, 0, 1); },
      addYaw(delta) { targetOffsetX = clamp(targetOffsetX + delta * 1.4, -120, 120); },
      resetYaw() { targetOffsetX = 0; },
      setSignature(s) { signature = String(s || ""); },
      setVisible(v) { visible = v; },
      resize() { setupSize(); },
    };
  }

  global.LilyEngine = { createLilyRenderer };
})(window);
