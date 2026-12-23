/*! fflate
MIT License

Copyright (c) 2026 Arjun Barrett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function tt(e, t) {
  const n = [0];
  for (let a = 1; a < e.length; a++) n.push(n.at(-1) + Math.hypot(e[a][0] - e[a - 1][0], e[a][1] - e[a - 1][1]));
  const o = Math.max(0, Math.min(1, t)) * n.at(-1);
  let r = 1;
  for (; r < e.length - 1 && n[r] < o; ) r++;
  const s = (o - n[r - 1]) / Math.max(1e-9, n[r] - n[r - 1]);
  return e[r - 1].map((a, h) => a + (e[r][h] - a) * s);
}
const Qt = (e) => e.slice(1).reduce((t, n, o) => t + Math.hypot(n[0] - e[o][0], n[1] - e[o][1]), 0);
function yo(e, t) {
  let n = 0;
  const o = Qt(e), r = [];
  for (let a = 1; a < e.length; a++) {
    const h = e[a - 1], v = e[a], g = v[0] - h[0], m = v[1] - h[1], l = Math.hypot(g, m);
    for (let u = 1; u < t.length; u++) {
      const f = t[u - 1], c = t[u], d = c[0] - f[0], p = c[1] - f[1], b = g * p - m * d;
      if (Math.abs(b) < 1e-9) continue;
      const i = ((f[0] - h[0]) * p - (f[1] - h[1]) * d) / b, y = ((f[0] - h[0]) * m - (f[1] - h[1]) * g) / b;
      i >= -1e-8 && i <= 1 + 1e-8 && y >= -1e-8 && y <= 1 + 1e-8 && r.push((n + i * l) / o);
    }
    n += l;
  }
  const s = r.filter((a, h) => r.findIndex((v) => Math.abs(a - v) < 1e-7) === h);
  if (s.length !== 1) throw new RangeError("Each tier must cross every column exactly once");
  return s[0];
}
function Vn(e) {
  const t = !!(e.seams?.length || e.tiers?.length), n = e.seams?.length || (e.columns ?? 8), o = e.seams?.length ? e.seams : Array.from({ length: n }, (m, l) => [tt(e.waist, l / (n - 1)), tt(e.hem, l / (n - 1))]);
  if (t && o.some((m) => Qt(m) < 1)) throw new RangeError("Columns must have nonzero source length");
  const r = o.map((m) => [0, ...e.tiers?.length ? e.tiers.map((l) => yo(m, l)) : [0.5], 1]);
  for (const m of r) if (m.some((l, u) => u > 0 && l - m[u - 1] < 1e-3)) throw new RangeError("Tier intersections must be ordered from waist to hem, with nonzero links");
  const s = r[0].length - 1, a = t ? Math.max(2, Math.ceil(((e.rows ?? 5) - 1) / s)) : 0, h = t ? s * a + 1 : e.rows ?? 5, v = new Float64Array(h * n * 2), g = [];
  for (let m = 0; m < n; m++) {
    g[m] = [];
    for (let l = 0; l < h; l++) {
      const u = t ? Math.min(s - 1, Math.floor(l / a)) : 0, f = t ? (l - u * a) / a : l / (h - 1), c = t ? r[m][u] + (r[m][u + 1] - r[m][u]) * f : f;
      g[m].push(c), v.set(tt(o[m], c), (l * n + m) * 2);
    }
  }
  if (t) for (let m = 0; m < h - 1; m++) for (let l = 0; l < n - 1; l++) {
    const u = (m * n + l) * 2, f = u + 2, c = u + n * 2, d = c + 2, p = (b, i, y) => (v[i] - v[b]) * (v[y + 1] - v[b + 1]) - (v[i + 1] - v[b + 1]) * (v[y] - v[b]);
    if (p(u, f, d) <= 1e-6 || p(u, d, c) <= 1e-6) throw new RangeError("Columns must be ordered left to right without crossing");
  }
  return { custom: t, cols: n, rows: h, rest: v, seams: o, joints: r, fractions: g, lengths: o.map(Qt), top: o.map((m) => m[0]) };
}
const de = (e, t, n) => {
  (typeof e != "number" || !Number.isFinite(e)) && n.push(`${t}: expected a finite number`);
}, Me = (e, t, n) => {
  de(e, t, n), typeof e == "number" && e <= 0 && n.push(`${t}: must be positive`);
}, Ve = (e, t, n) => {
  de(e, t, n), typeof e == "number" && e < 0 && n.push(`${t}: must be nonnegative`);
}, vo = (e, t, n) => {
  Ve(e, t, n), typeof e == "number" && (!Number.isInteger(e) || e > 8) && n.push(`${t}: expected an integer from 0 to 8`);
}, _e = (e, t, n) => {
  Me(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, ut = (e, t, n) => {
  de(e, t, n), typeof e == "number" && !Number.isInteger(e) && n.push(`${t}: expected an integer`);
}, Et = (e, t, n) => {
  (typeof e != "string" || !e.trim()) && n.push(`${t}: expected a non-empty string`);
}, Re = (e, t = 0, n = 1 / 0) => (o, r, s) => {
  if (!Array.isArray(o)) {
    s.push(`${r}: expected an array`);
    return;
  }
  (o.length < t || o.length > n) && s.push(`${r}: expected ${t}..${n} items`), o.forEach((a, h) => e(a, `${r}[${h}]`, s));
}, be = Re(de, 2, 2), Te = (e, t, n) => {
  be(e, t, n), Array.isArray(e) && e.length === 2 && e[0] >= e[1] && n.push(`${t}: start must be less than end`);
}, ge = (e, t = []) => (n, o, r) => {
  if (!n || typeof n != "object" || Array.isArray(n)) {
    r.push(`${o}: expected an object`);
    return;
  }
  const s = n;
  for (const [a, h] of Object.entries(e))
    s[a] === void 0 && t.includes(a) || h(s[a], `${o}.${a}`, r);
}, wt = { cx: de, cy: de, rx: Me, ry: Me }, Ne = ge(wt), ot = Re(be, 3), Ce = Re(be, 2), rt = (e, t, n) => {
  de(e, t, n), typeof e == "number" && (e < 0 || e > 1) && n.push(`${t}: must be between 0 and 1`);
}, bo = (e) => ge({
  version: (t, n, o) => {
    t !== 1 && o.push(`${n}: only version 1 is supported`);
  },
  image: ge({ width: _e, height: _e }),
  head: ge({
    ...wt,
    shiftX: de,
    shiftY: de,
    pivotX: de,
    pivotY: de,
    maxRoll: de,
    weightBand: Te,
    turnBand: Te,
    weightOutline: ot,
    weightFeather: Me
  }, ["weightOutline", "weightFeather"]),
  body: ge({
    pivotX: de,
    pivotY: de,
    maxRoll: de,
    breathBand: Te,
    rollBand: Te,
    chest: Ne,
    shoulders: Re(Ne),
    hip: ge({ shift: de, band: Te })
  }, ["hip"]),
  face: ge({
    nose: Ne,
    mouth: Ne,
    eyeA: Ne,
    eyeB: Ne,
    earL: Ne,
    earR: Ne,
    brow: ge({ ...wt, band: Te }),
    jaw: ge({ ...wt, band: Te })
  }),
  buns: ge({ bunL: Ne, bunR: Ne }, ["bunL", "bunR"]),
  eyes: Re(ge({
    opening: ot,
    roi: ot,
    x0: de,
    x1: de,
    top: Re(de, 24, 24),
    bot: Re(de, 24, 24)
  }, e ? ["x0", "x1", "top", "bot"] : []), 2, 2),
  mouth: ge({
    cx: de,
    cy: de,
    angle: de,
    halfLen: Me,
    bow: de,
    area: ge({ ...wt, angle: de })
  }),
  cheeks: Re(be, 2, 2),
  strands: Re(ge({ name: Et, nodes: Ce, sigma: Me, k: Me, max: Me })),
  accessories: Re(ge({
    name: Et,
    pivot: be,
    tip: be,
    split: rt,
    box: Re(ut, 4, 4),
    color: ge({ redness: rt, minRed: de })
  })),
  hand: ge({
    outline: ot,
    jaw: Ce,
    jawRange: Te,
    background: ot,
    elbow: be,
    wrist: be,
    knuckle: be,
    contact: be,
    forearmShare: rt,
    armBand: Te,
    wristBand: Te,
    handBand: Te,
    fingerXBand: Te,
    fingerYBand: Te,
    pinBand: Te
  }),
  cloth: Re(ge({
    name: Et,
    outline: ot,
    waist: Ce,
    hem: Ce,
    columns: _e,
    rows: _e,
    stiffness: Me,
    damping: Me,
    max: Me,
    tierGain: Me,
    highModeDamping: Me,
    responseGain: Me,
    swing: Me,
    follow: rt,
    cohesion: vo,
    wind: Ve,
    behind: (t, n, o) => {
      typeof t != "boolean" && o.push(`${n}: expected a boolean`);
    },
    parent: Et,
    scale: Me,
    seams: Re(Ce, 0, 64),
    tiers: Re(Ce, 0, 8)
  }, ["tierGain", "highModeDamping", "seams", "tiers", "responseGain", "columns", "rows", "stiffness", "damping", "max", "swing", "follow", "cohesion", "wind", "behind", "parent", "scale"])),
  legs: ge({
    spine: rt,
    bob: Ve,
    twist: Ve,
    pelvis: be,
    shift: Ve,
    tilt: Ve,
    bend: Ve,
    band: Te,
    split: Ce,
    left: ge({ hip: be, knee: be, ankle: be }),
    right: ge({ hip: be, knee: be, ankle: be })
  }, ["spine", "bob", "twist"]),
  arms: ge({
    swing: Ve,
    bend: Ve,
    inward: rt,
    left: ge({ shoulder: be, elbow: be, wrist: be, split: Ce }),
    right: ge({ shoulder: be, elbow: be, wrist: be, split: Ce })
  }, ["swing", "bend", "inward"]),
  mesh: ge({
    baseCell: _e,
    fine: ge({
      x0: ut,
      x1: ut,
      y0: ut,
      y1: ut,
      cell: _e
    }),
    handCell: _e,
    tasselCell: _e,
    eyeBallCell: _e,
    eyeCell: _e,
    spriteCell: _e,
    clothCell: _e
  }, ["clothCell"]),
  view: ge({ padTop: de, padSide: de, gazeCenter: be, irisTravel: Me }, ["gazeCenter", "irisTravel"])
}, ["buns", "strands", "accessories", "hand", "cloth", "legs", "arms"]);
function Hn(e, t = {}) {
  const n = [];
  if (bo(t.draft ?? !1)(e, "rig", n), n.length) return n;
  const o = e;
  o.eyes.forEach((s, a) => {
    const h = ["x0", "x1", "top", "bot"];
    if (!(t.draft && h.every((v) => s[v] === void 0))) {
      if (h.some((v) => s[v] === void 0)) {
        n.push(`rig.eyes[${a}]: supply all x0/x1/top/bot fields or omit all in a draft`);
        return;
      }
      s.x0 >= s.x1 && n.push(`rig.eyes[${a}].x1: must exceed x0`), s.top.some((v, g) => v > s.bot[g]) && n.push(`rig.eyes[${a}].top: must not exceed bottom curve`);
    }
  }), (o.mesh.fine.x0 >= o.mesh.fine.x1 || o.mesh.fine.y0 >= o.mesh.fine.y1) && n.push("rig.mesh.fine: rectangle must have positive area"), (o.view.padTop <= -1 || o.view.padTop >= 1 || o.view.padSide <= -0.5) && n.push("rig.view: margins must leave a positive viewport");
  for (const [s, a] of (o.strands ?? []).entries())
    a.nodes.some((h, v) => v > 0 && h[0] === a.nodes[v - 1][0] && h[1] === a.nodes[v - 1][1]) && n.push(`rig.strands[${s}].nodes: consecutive nodes must differ`);
  for (const [s, a] of (o.accessories ?? []).entries())
    (a.box[0] < 0 || a.box[1] < 0 || a.box[2] > o.image.width || a.box[3] > o.image.height) && n.push(`rig.accessories[${s}].box: rectangle must stay inside the image`), (a.split <= 0 || a.split >= 1) && n.push(`rig.accessories[${s}].split: must be strictly between 0 and 1`), a.pivot.every((h, v) => h === a.tip[v]) && n.push(`rig.accessories[${s}].tip: must differ from pivot`), (a.box[0] >= a.box[2] || a.box[1] >= a.box[3]) && n.push(`rig.accessories[${s}].box: rectangle must have positive area`);
  const r = /* @__PURE__ */ new Set();
  if (o.legs) {
    (o.legs.twist ?? 0) > 15 && n.push("rig.legs.twist: must be between 0 and 15 degrees");
    const s = o.legs;
    for (const a of ["left", "right"]) {
      const h = s[a];
      s.band[0] < h.hip[1] && h.hip[1] < h.knee[1] && h.knee[1] < h.ankle[1] || n.push(`rig.legs.${a}: require band start < hip y < knee y < ankle y`);
    }
    s.split.some((a, h) => h > 0 && a[1] <= s.split[h - 1][1]) && n.push("rig.legs.split: y coordinates must increase");
  }
  if (o.arms) {
    (o.arms.swing ?? 4) > 10 && n.push("rig.arms.swing: must be between 0 and 10 degrees"), (o.arms.bend ?? 6) > 12 && n.push("rig.arms.bend: must be between 0 and 12 degrees");
    for (const s of ["left", "right"]) {
      const a = o.arms[s], h = `rig.arms.${s}`;
      a.shoulder[1] < a.elbow[1] && a.elbow[1] < a.wrist[1] || n.push(`${h}: require shoulder y < elbow y < wrist y`);
      for (const [v, g] of Object.entries({ shoulder: [a.shoulder], elbow: [a.elbow], wrist: [a.wrist], split: a.split }))
        g.some(([m, l]) => m < 0 || l < 0 || m >= o.image.width || l >= o.image.height) && n.push(`${h}.${v}: points must stay inside the image`);
      if (a.split.some((v, g) => g > 0 && v[1] <= a.split[g - 1][1]))
        n.push(`${h}.split: y coordinates must increase`);
      else {
        const v = (g) => {
          let m = 0;
          for (; m < a.split.length - 2 && g > a.split[m + 1][1]; ) m++;
          const l = a.split[m], u = a.split[m + 1], f = Math.max(0, Math.min(1, (g - l[1]) / (u[1] - l[1])));
          return l[0] + (u[0] - l[0]) * f;
        };
        [a.elbow, a.wrist].some(([g, m]) => s === "left" ? v(m) <= g : v(m) >= g) && n.push(`${h}.split: must lie on the body side of elbow and wrist`);
      }
    }
  }
  for (const [s, a] of (o.cloth ?? []).entries()) {
    if ((!/^[A-Za-z0-9_-]+$/.test(a.name) || r.has(a.name)) && n.push(`rig.cloth[${s}].name: must be a unique layer-safe name`), a.parent !== void 0 && !r.has(a.parent) && n.push(`rig.cloth[${s}].parent: must name an earlier cloth entry`), ((a.columns ?? 2) < 2 || (a.rows ?? 2) < 2) && n.push(`rig.cloth[${s}]: columns and rows must be at least 2`), a.seams?.length === 1 && n.push(`rig.cloth[${s}].seams: at least two columns required`), a.seams?.length || a.tiers?.length) {
      a.seams?.some((h) => h.some((v, g) => g > 0 && v[1] <= h[g - 1][1])) && n.push(`rig.cloth[${s}].seams: y must increase from waist to hem`);
      try {
        Vn(a);
      } catch (h) {
        n.push(`rig.cloth[${s}]: ${h instanceof Error ? h.message : String(h)}`);
      }
    }
    r.add(a.name);
  }
  return n;
}
function hn(e) {
  const t = Hn(e);
  if (t.length) throw new Error(`Invalid rig:
${t.join(`
`)}`);
  return structuredClone(e);
}
const wo = (e, t, n) => {
  const o = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return o * o * (3 - 2 * o);
}, xo = 16;
function Zn(e) {
  const t = e?.weightOutline;
  if (!Array.isArray(t) || t.length < 3) return null;
  const n = Number.isFinite(e.weightFeather) && e.weightFeather > 0 ? e.weightFeather : xo;
  function o(r, s) {
    let a = !1, h = 1 / 0;
    for (let v = 0, g = t.length - 1; v < t.length; g = v++) {
      const [m, l] = t[g], [u, f] = t[v];
      l > s != f > s && r < m + (s - l) * (u - m) / (f - l) && (a = !a);
      const c = u - m, d = f - l, p = Math.min(1, Math.max(0, ((r - m) * c + (s - l) * d) / (c * c + d * d || 1)));
      h = Math.min(h, Math.hypot(r - m - c * p, s - l - d * p));
    }
    return a ? 0 : h;
  }
  return (r, s) => 1 - wo(0, n, o(r, s));
}
const st = (e, t, n) => Math.max(t, Math.min(n, e)), Be = (e, t, n) => {
  const o = st((n - e) / (t - e), 0, 1);
  return o * o * (3 - 2 * o);
}, Ft = (e, t) => Math.hypot(e[0] - t[0], e[1] - t[1]), St = (e, t, n) => {
  const o = e[0] - t[0], r = e[1] - t[1], s = Math.cos(n), a = Math.sin(n);
  return [t[0] + o * s - r * a, t[1] + o * a + r * s];
};
function wn(e, t, n, o) {
  const r = Ft(e, t), s = Ft(n, o), a = (t[0] - e[0]) / r, h = (t[1] - e[1]) / r, v = (o[0] - n[0]) / s, g = (o[1] - n[1]) / s, m = s / r, l = [
    v * m * a + g * h,
    v * m * h - g * a,
    g * m * a - v * h,
    g * m * h + v * a
  ];
  return [...l, n[0] - l[0] * e[0] - l[1] * e[1], n[1] - l[2] * e[0] - l[3] * e[1]];
}
const xn = (e, t) => [t[0] * e[0] + t[1] * e[1] + t[4], t[2] * e[0] + t[3] * e[1] + t[5]], Nt = Object.freeze({ spine: 0.7, bob: 2, twist: 0 });
function Mo(e, t, n = null) {
  if (!e) return null;
  const o = [e.left, e.right].map((Y, C) => {
    const L = Ft(Y.hip, Y.knee), E = Ft(Y.knee, Y.ankle), R = Math.min(L, E) * 0.05, T = Math.hypot(L, R), U = Math.hypot(E, R), I = Y.ankle[0] - Y.hip[0], k = Y.ankle[1] - Y.hip[1], q = I * (Y.knee[1] - Y.hip[1]) - k * (Y.knee[0] - Y.hip[0]);
    return { ...Y, u: T, v: U, depth: R, lateral: q / Math.hypot(I, k), side: Math.sign(q) || (C ? 1 : -1) };
  }), r = Zn(n), s = (e.twist ?? 0) > 0, a = (e.twist ?? 0) * Math.PI / 180, h = Math.max(1, ...o.map((Y) => Math.abs(Y.hip[0] - e.pelvis[0]) * 1.35)), v = Math.max(t.chest.rx, ...t.shoulders.map((Y) => Math.abs(Y.cx - t.chest.cx) + Y.rx)), g = [0, 0], m = [0, 0];
  let l = 0;
  const u = (Y, C, L, E) => {
    const R = Y - C, T = Math.max(0, 1 - (R / L) ** 2);
    return R * (Math.cos(E) - 1) + L * 0.75 * T * T * Math.sin(E);
  }, f = [0, 0, 0], c = [0, 0, 0];
  let d = 0, p = 0, b = 0, i = 0, y;
  function w(Y, C) {
    const L = st(Y.weightShift ?? 0, -1, 1), E = Math.min(Math.max(C, 0), 0.05), R = m[0], T = s ? a * st(0.4 * L + (E ? 0.6 * Math.tanh((L - b) / E) : 0), -1, 1) : 0;
    if (!E)
      s && (g.fill(T), m.fill(0), l = 0), f.fill(L), c.fill(0), d = 0, p = 0;
    else {
      const U = (e.bob ?? Nt.bob) * Math.min(1, Math.abs(L - b) / E / 1.5), I = Math.ceil(E * 240), k = E / I;
      for (let q = 0; q < I; q++) {
        for (let J = 0; J < 3; J++) {
          const K = J ? f[J - 1] : L;
          c[J] += (576 * (K - f[J]) - 2 * 0.9 * 24 * c[J]) * k, f[J] += c[J] * k;
        }
        if (s) for (let J = 0; J < 2; J++) {
          const K = J ? g[0] : T;
          m[J] += (196 * (K - g[J]) - 2 * 0.95 * 14 * m[J]) * k, g[J] += m[J] * k;
        }
        p += (576 * (U - d) - 2 * 0.9 * 24 * p) * k, d += p * k;
      }
    }
    s && E && (l = (m[0] - R) / E), b = L, i++;
  }
  const x = Math.min(...o.map((Y) => Y.ankle[1]));
  let A, F, P;
  function G(Y) {
    const C = st(Y.weightShift ?? 0, -1, 1), L = st(Y.bodyAngleX ?? 0, -10, 10);
    if (C === A && L === F && i === y) return P;
    A = C, F = L, y = i;
    const E = -e.tilt * C, R = e.shift * C + L / 10 * (t.hip?.shift ?? e.shift), T = s ? i ? g[0] : a * 0.4 * C : 0, U = s ? -(1 - (e.spine ?? Nt.spine)) * (i ? g[1] : T) : 0, I = (z) => {
      const re = St(z, e.pelvis, E);
      return s && (re[0] += u(z[0], e.pelvis[0], h, T)), re[0] += R, re;
    }, k = o.map((z) => I(z.hip)), q = o.map((z, re) => z.lateral + z.side * e.bend * Math.max(0, re ? -C : C) ** 2), J = C * C + (L / 10) ** 2, K = e.bend ** 2 / Math.min(...o.map((z) => z.u + z.v)) * J, W = (z) => (z + Math.hypot(z, K)) / 2;
    let ne = d + e.bend ** 2 / Math.min(...o.map((z) => z.u + z.v)) * C * C;
    for (let z = 0; z < o.length; z++) {
      const re = o[z], M = k[z], S = M[0] - re.ankle[0], O = Math.sqrt(Math.max(0, re.u * re.u - q[z] ** 2)) + Math.sqrt(Math.max(0, re.v * re.v - q[z] ** 2)), B = re.ankle[1] - Math.sqrt(Math.max(0, O * O - S * S)) - M[1];
      ne += W(B - ne);
    }
    const se = o.map((z, re) => {
      const M = [k[re][0], k[re][1] + ne], S = z.ankle;
      if (!C && !L && !d && !T) return {
        hip: z.hip,
        knee: z.knee,
        ankle: S,
        hip3: [...z.hip, 0],
        knee3: [...z.knee, z.depth],
        ankle3: [...S, 0],
        upper: [1, 0, 0, 1, 0, 0],
        lower: [1, 0, 0, 1, 0, 0]
      };
      const O = S[0] - M[0], B = S[1] - M[1], V = Math.hypot(O, B), D = (z.u * z.u - z.v * z.v + V * V) / (2 * V), X = Math.sqrt(Math.max(0, z.u * z.u - D * D)), ee = [
        M[0] + O / V * D - B / V * q[re],
        M[1] + B / V * D + O / V * q[re]
      ], Q = Math.sqrt(Math.max(0, X * X - q[re] ** 2));
      return {
        hip: M,
        knee: ee,
        ankle: S,
        hip3: [...M, 0],
        knee3: [...ee, Q],
        ankle3: [...S, 0],
        upper: wn(z.hip, z.knee, M, ee),
        lower: wn(z.knee, z.ankle, ee, S)
      };
    });
    return P = {
      ws: C,
      bx: L,
      angle: E,
      shift: R,
      drop: ne,
      bones: se,
      ...s && { twist: { pelvis: T, shoulder: U, head: 0, acceleration: l } },
      trunk: { spine: f[0], chest: f[1], head: f[2], bob: d }
    }, P;
  }
  function j(Y) {
    const C = e.split;
    let L = 0;
    for (; L < C.length - 2 && Y > C[L + 1][1]; ) L++;
    const E = C[L], R = C[L + 1], T = st((Y - E[1]) / (R[1] - E[1]), 0, 1);
    return E[0] + (R[0] - E[0]) * T;
  }
  function Z(Y, C) {
    const L = C >= e.split[0][1] ? +(Y >= j(C)) : Be(j(C) - 4, j(C) + 4, Y), E = o.map((R) => ({
      leg: Be(e.band[0], R.hip[1], C),
      shin: Be(R.knee[1] - 45, R.knee[1] + 45, C),
      pin: 1 - Be(R.ankle[1] - 55, R.ankle[1], C)
    }));
    return r ? { right: L, perBone: E, headSide: r(Y, C) } : { right: L, perBone: E };
  }
  function $(Y, C, L, E, R) {
    const T = G(R);
    if (!T.ws && !T.bx && !T.trunk.chest && !T.trunk.head && !d && !T.twist?.pelvis && !T.twist?.shoulder) return;
    const U = [e.pelvis[0] + T.shift, e.pelvis[1] + T.drop], I = 1 - Be(Math.min(t.chest.cy, e.pelvis[1] - 1), e.pelvis[1], L), k = 1 - Be(...e.band, L), q = e.spine ?? Nt.spine, J = e.tilt * (1 - q) * T.trunk.chest, K = e.shift * (1.12 * T.trunk.chest - T.ws) + Math.sin(J) * Math.max(0, e.pelvis[1] - t.chest.cy), W = (M) => {
      const S = St(M, e.pelvis, T.angle);
      S[0] += T.shift, S[1] += T.drop;
      const O = St(S, U, (J - T.angle) * k);
      return O[0] += K * I, O;
    }, ne = W(Y), se = E.headSide ?? 1;
    if (n) {
      const M = (1 - Be(...n.weightBand, L)) * se, S = W([n.pivotX, n.pivotY]), O = -e.tilt * (1 - q) * T.trunk.head * M, B = St(ne, S, O);
      ne[0] = B[0] + e.shift * 1.12 * (T.trunk.head - T.trunk.chest) * M, ne[1] = B[1];
    }
    if (s) {
      const M = t.chest.cy + Math.max(40, (e.pelvis[1] - t.chest.cy) * 0.5), S = Be(t.chest.cy, M, L), O = T.twist.shoulder + (T.twist.pelvis - T.twist.shoulder) * S, B = t.chest.cx + (e.pelvis[0] - t.chest.cx) * S, V = v + (h - v) * S, D = n ? se === 1 ? Be(...n.weightBand, L) : 1 - (1 - Be(...n.weightBand, L)) * se : 1;
      ne[0] += u(C, B, V, O) * D;
    }
    let z = 0, re = 0;
    o.forEach((M, S) => {
      const O = T.bones[S], B = E.perBone[S], V = xn(Y, O.upper), D = xn(Y, O.lower), X = V[0] + (D[0] - V[0]) * B.shin, ee = V[1] + (D[1] - V[1]) * B.shin, Q = S ? E.right : 1 - E.right;
      z += ((ne[0] - Y[0]) * (1 - B.leg) + (X - Y[0]) * B.leg) * B.pin * Q, re += ((ne[1] - Y[1]) * (1 - B.leg) + (ee - Y[1]) * B.leg) * B.pin * Q;
    }), Y[0] += z, Y[1] += re;
  }
  function H(Y) {
    return 1 - Be(x - 55, x, Y);
  }
  return { frame: G, weights: Z, apply: $, pin: H, step: w };
}
const et = (e, t, n) => Math.max(t, Math.min(n, e)), ft = (e, t = 0) => Number.isFinite(e) ? e : t, mt = (e, t, n) => {
  const o = et((n - e) / Math.max(1e-6, t - e), 0, 1);
  return o * o * (3 - 2 * o);
}, Yt = (e, t, n) => {
  const o = e[0] - t[0], r = e[1] - t[1], s = Math.cos(n), a = Math.sin(n);
  return [t[0] + o * s - r * a, t[1] + o * a + r * s];
}, xt = Object.freeze({ swing: 4, bend: 6, inward: 0.4 });
function Ao(e, t, n = null) {
  if (!e) return null;
  const o = et(ft(e.swing, xt.swing), 0, 10) * Math.PI / 180, r = et(ft(e.bend, xt.bend), 0, 12) * Math.PI / 180, s = et(ft(e.inward, xt.inward), 0, 1), a = [e.left, e.right];
  function h(l, u) {
    let f = 0;
    for (; f < l.length - 2 && u > l[f + 1][1]; ) f++;
    const c = l[f], d = l[f + 1], p = et((u - c[1]) / Math.max(1e-6, d[1] - c[1]), 0, 1);
    return c[0] + (d[0] - c[0]) * p;
  }
  function v(l, u) {
    return a.map((f, c) => {
      const d = Math.max(1, f.elbow[1] - f.shoulder[1]), p = Math.max(1, f.wrist[1] - f.elbow[1]), b = Math.max(1, Math.min(d, p, t.chest.ry) * 0.2), i = h(f.split, u), y = c ? l - i : i - l, w = +(y >= 0), x = mt(-b, b, y), A = mt(f.split[0][1] - b, f.split[0][1], u);
      return {
        arm: (x + (w - x) * A) * mt(f.shoulder[1], f.shoulder[1] + d * 0.55, u) * (1 - mt(f.split.at(-1)[1], f.split.at(-1)[1] + b, u)),
        forearm: mt(f.elbow[1] - b, f.elbow[1] + b, u)
      };
    });
  }
  function g(l, u = (f) => [...f]) {
    return a.map((f, c) => {
      const d = c ? "R" : "L", p = c ? -1 : 1, b = et(ft(l[`armSwing${d}`]), -1, 1);
      return {
        shoulder: u(f.shoulder),
        elbow: u(f.elbow),
        swing: p * o * b * (b < 0 ? s : 1),
        // Flex inward; negative values never hyper-extend the elbow.
        bend: -p * r * et(ft(l[`elbowBend${d}`]), 0, 1)
      };
    });
  }
  function m(l, u, f, c, d, p = g(d)) {
    const b = [...l];
    p.forEach((i, y) => {
      if (!c[y].arm || !i.swing && !i.bend) return;
      const w = i.swing ? Yt(b, i.shoulder, i.swing) : b, x = i.swing ? Yt(i.elbow, i.shoulder, i.swing) : i.elbow, A = i.bend ? Yt(w, x, i.bend) : w;
      l[0] += (w[0] - b[0] + (A[0] - w[0]) * c[y].forearm) * c[y].arm, l[1] += (w[1] - b[1] + (A[1] - w[1]) * c[y].forearm) * c[y].arm;
    });
  }
  return { weights: v, frame: g, apply: m };
}
const Ot = [
  { id: "angleX", label: "Face angle X", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleY", label: "Face angle Y", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "angleZ", label: "Face roll", min: -30, max: 30, def: 0, group: "Head and body" },
  { id: "bodyAngleX", label: "Body angle X", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "bodyAngleZ", label: "Body roll", min: -10, max: 10, def: 0, group: "Head and body" },
  { id: "breath", label: "Breath", min: 0, max: 1, def: 0, group: "Head and body" },
  { id: "eyeLOpen", label: "Left eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeROpen", label: "Right eye open", min: 0, max: 1.25, def: 1, group: "Eyes and brows" },
  { id: "eyeSmile", label: "Eye smile", min: 0, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeX", label: "Gaze X", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "gazeY", label: "Gaze Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browY", label: "Brow Y", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "browAngle", label: "Brow angle", min: -1, max: 1, def: 0, group: "Eyes and brows" },
  { id: "mouthOpen", label: "Mouth open", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "mouthForm", label: "Mouth form (i to o)", min: -1, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "blush", label: "Blush", min: 0, max: 1, def: 0, group: "Mouth and cheeks" },
  { id: "armAngle", label: "Arm angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "handAngle", label: "Wrist angle", min: -10, max: 10, def: 0, group: "Hand" },
  { id: "fingerTap", label: "Finger tap", min: 0, max: 1, def: 0, group: "Hand" },
  { id: "weightShift", label: "Weight shift", min: -1, max: 1, def: 0, group: "Legs" },
  ...["L", "R"].flatMap((e) => [
    { id: `armSwing${e}`, label: `Arm swing ${e}`, min: -1, max: 1, def: 0, group: "Arms" },
    { id: `elbowBend${e}`, label: `Elbow bend ${e}`, min: 0, max: 1, def: 0, group: "Arms" }
  ])
];
function Eo(e) {
  const t = { w: e.image.width, h: e.image.height }, n = (M, S, O) => O ? Math.exp(-(((M - O.cx) / O.rx) ** 2 + ((S - O.cy) / O.ry) ** 2)) : 0, o = 24, r = e.eyes;
  function s(M, S) {
    const O = Math.min(1, Math.max(0, S)) * (o - 1), B = Math.min(Math.floor(O), o - 2), V = O - B;
    return M[B] + (M[B + 1] - M[B]) * V;
  }
  function a(M, S, O, B) {
    S = Math.min(1, Math.max(0, S));
    const V = s(M.top, S), D = s(M.bot, S), X = 1 - O, ee = 4 * S * (1 - S), Q = s(M.bot, 0.5) - s(M.top, 0.5), ae = M.top[0] + (M.top[o - 1] - M.top[0]) * S - 0.3 * Q * ee, te = Math.max(V, D + 1 + (ae - D - 1) * B);
    return [(te - V) * Math.max(X, -0.07), X > 0 ? (te - D) * X * B : 0];
  }
  const h = [[-2, 1], [-1, 2], [0, 3], [1, 2], [2, 1]], v = 5;
  function g(M, S, O, B) {
    let V = 0, D = 0;
    for (const [ae, te] of h) {
      const [oe, le] = a(M, (S + ae * v - M.x0) / (M.x1 - M.x0), O, B);
      V += oe * te / 9, D += le * te / 9;
    }
    const X = Math.min(1, Math.max(0, (S - M.x0) / (M.x1 - M.x0))), ee = s(M.top, X), Q = s(M.bot, X);
    return { top: ee, bot: Q, b: 1 - O, lid: ee + V, bc: Q + D };
  }
  function m(M, S, O, B, V, D) {
    const X = g(M, O, V, D);
    return S === "lash" ? X.lid - (X.top - B) * (1 - 0.3 * Math.min(1, Math.max(0, X.b))) : S === "low" ? B + (X.bc - X.bot) : S === "crease" ? B + (X.lid - X.top) * 0.22 : B;
  }
  function l(M, S, O) {
    const B = Math.min(1, Math.max(0, 1 - S));
    return M === "low" ? 1 - Math.min(1, B * O * 1.2) : M === "crease" ? 1 - 0.45 * B : 1;
  }
  const u = e.mouth, f = e.cheeks, c = e.head, d = e.body, p = Mo(e.legs, d, c), b = Ao(e.arms, d, e.legs), i = (M, S, O) => {
    const B = Math.min(1, Math.max(0, (O - M) / (S - M)));
    return B * B * (3 - 2 * B);
  }, y = Zn(c) ?? (() => 1);
  function w(M, S) {
    return (1 - i(...c.weightBand, S)) * y(M, S);
  }
  function x(M, S) {
    return (1 - i(...c.turnBand, S)) * y(M, S);
  }
  const A = e.strands ?? [];
  function F(M, S, O) {
    let B = 1 / 0, V = 0;
    const D = O.length - 1;
    for (let X = 0; X < D; X++) {
      const [ee, Q] = O[X], [ae, te] = O[X + 1], oe = ae - ee, le = te - Q, he = Math.min(1, Math.max(0, ((M - ee) * oe + (S - Q) * le) / (oe * oe + le * le))), _ = Math.hypot(M - ee - oe * he, S - Q - le * he);
      _ < B && (B = _, V = (X + he) / D);
    }
    return [B, V];
  }
  function P(M, S, O) {
    if (O < 0.02) return [];
    const B = [];
    let V = 0;
    A.forEach((X, ee) => {
      const [Q, ae] = F(M, S, X.nodes), te = Math.exp(-((Q / X.sigma) ** 2));
      te < 0.02 || (B.push([ee, te, ae]), V += te);
    });
    const D = Math.max(1, V);
    return B.map(([X, ee, Q]) => [X, O * ee / D * i(0.04, 0.55, Q), Q]);
  }
  function G(M, S, O = 1) {
    return {
      tsWeights: e.tsZones?.map((B) => n(M, S, B)),
      head: w(M, S),
      turn: x(M, S),
      strands: P(M, S, O),
      bunL: n(M, S, e.buns?.bunL),
      bunR: n(M, S, e.buns?.bunR),
      brow: n(M, S, e.face.brow) * (1 - i(...e.face.brow.band, S)),
      // chin below the mouth line drops a little when the mouth opens
      jaw: n(M, S, e.face.jaw) * i(...e.face.jaw.band, S),
      // per-feature depth for head turns (nose sticks out most, ears sit at the back)
      nose: n(M, S, e.face.nose),
      mouth: n(M, S, e.face.mouth),
      eyeA: n(M, S, e.face.eyeA),
      eyeB: n(M, S, e.face.eyeB),
      earR: n(M, S, e.face.earR),
      earL: n(M, S, e.face.earL),
      chest: n(M, S, d.chest),
      breath: 1 - i(...d.breathBand, S),
      shoulder: d.shoulders.reduce((B, V) => B + n(M, S, V), 0),
      ...p && { legs: p.weights(M, S) },
      ...b && { arms: b.weights(M, S) }
    };
  }
  function j(M, S, O, B) {
    const V = (M - c.cx) / c.rx, D = (S - c.cy) / c.ry, X = 1 - V * V - D * D;
    if (X <= 0) return [0, 0];
    const ee = i(0, 0.84, X);
    return [O * c.shiftX * ee, -B * c.shiftY * ee];
  }
  function Z(M, S, O, B) {
    const V = Math.cos(B), D = Math.sin(B), X = M[0] - S, ee = M[1] - O;
    M[0] = S + X * V - ee * D, M[1] = O + X * D + ee * V;
  }
  function $(M, S, O, B = S) {
    const V = j(M[0], M[1], O.angleX / 30, O.angleY / 30);
    M[0] += V[0] * B, M[1] += V[1] * B, !(S <= 0) && Z(M, c.pivotX, c.pivotY, -O.angleZ / 30 * c.maxRoll * S);
  }
  function H(M, S, O, B = 0, V = 1, D = 0, X) {
    p && p.apply(M, M[0], S, X ?? p.weights(M[0], S), O);
    const ee = M[0], Q = M[1], ae = O.breath;
    M[1] -= ae * (5 * V + 4 * D), M[0] += (M[0] - d.chest.cx) * 0.012 * ae * B;
    const te = d.hip;
    if (p || (M[0] += O.bodyAngleX / 10 * (te ? te.shift * (1 - i(...te.band, S)) : 7 + 9 * B)), Z(M, d.pivotX, d.pivotY, -O.bodyAngleZ / 10 * d.maxRoll * (1 - i(...d.rollBand, S))), p) {
      const oe = p.pin(S);
      M[0] = ee + (M[0] - ee) * oe, M[1] = Q + (M[1] - Q) * oe;
    }
  }
  let Y, C;
  function L(M) {
    const S = p?.frame(M);
    Y && Y[0] === M.angleX && Y[1] === M.angleY && Y[2] === M.angleZ && Y[3] === M.bodyAngleX && Y[4] === M.bodyAngleZ && Y[5] === M.breath && Y[6] === M.armSwingL && Y[7] === M.armSwingR && Y[8] === M.elbowBendL && Y[9] === M.elbowBendR && Y[10] === S || (Y = [
      M.angleX,
      M.angleY,
      M.angleZ,
      M.bodyAngleX,
      M.bodyAngleZ,
      M.breath,
      M.armSwingL,
      M.armSwingR,
      M.elbowBendL,
      M.elbowBendR,
      S
    ], C = b.frame(M, (O) => {
      const B = [0.5, 0.5], V = G(O[0], O[1], 0);
      return B[0] = O[0], B[1] = O[1], $(B, V.head, M, V.turn), H(B, O[1], M, V.chest, V.breath, V.shoulder, V.legs), B;
    }));
  }
  function E(M, S, O, B, V, D) {
    const X = D;
    if (X[0] = M, X[1] = S, p && !p.pin(S)) return X;
    if (O.tsWeights) for (let te = 0; te < O.tsWeights.length; te++) {
      const oe = e.tsZones[te], le = (B["zone" + te] || 0) * O.tsWeights[te];
      if(B.plumeRig && oe.name.endsWith(' ear')){
        const right=oe.name.startsWith('Right'),unit=e.image.width/1230
        const ax=(right?780:411)*unit,ay=(right?219:281)*unit
        const rise=i(0,175*unit,ay-S),side=1-i(95*unit,161*unit,Math.abs(M-ax))
        const theta=(right?1:-1)*(B['zone'+te]||0)*rise*side*.20
        X[0]+=(M-ax)*(Math.cos(theta)-1)-(S-ay)*Math.sin(theta)
        X[1]+=(M-ax)*Math.sin(theta)+(S-ay)*(Math.cos(theta)-1)
      }else{X[0] += le * oe.dx; X[1] += le * oe.dy}
    }
    const ee = V.gain;
    for (const [te, oe, le] of O.strands) {
      const he = V.strands?.[te];
      if (!he) continue;
      const _ = le * 3, N = Math.min(2, Math.floor(_)), ie = _ - N;
      X[0] += (he[N][0] + (he[N + 1][0] - he[N][0]) * ie) * oe * ee, X[1] += (he[N][1] + (he[N + 1][1] - he[N][1]) * ie) * oe * ee;
    }
    if (X[0] += (V.bunL[0] * O.bunL + V.bunR[0] * O.bunR) * ee, X[1] += (V.bunL[1] * O.bunL + V.bunR[1] * O.bunR) * ee, X[1] -= B.browY * 7 * O.brow, O.brow > 0.01) {
      const te = B.browAngle * 0.12 * O.brow;
      X[1] += (Math.abs(e.face.eyeB.cx-e.face.eyeA.cx)*.5-Math.abs(M-e.face.brow.cx)) * Math.sin(te);
    }
    // A speaking mouth may deform the lower lip, never the collar or hands.
    X[1] += B.mouthOpen * (B.plumeRig ? .7*(1-i(e.mouth.cy+10,e.mouth.cy+41,S)):3.5) * O.jaw;
    const Q = B.angleX / 30, ae = B.angleY / 30;
    return X[0] += Q * (8 * O.nose + 5 * O.mouth) + (M - e.face.eyeA.cx) * 0.12 * Q * O.eyeA - (M - e.face.eyeB.cx) * 0.12 * Q * O.eyeB - Q * 9 * O.earR + Q * 4 * O.earL - Q * 10 * (O.bunL + O.bunR), X[1] -= ae * (6 * O.nose + 3 * O.mouth), X[1] += (S - e.face.eyeA.cy) * -0.06 * Math.abs(ae) * O.eyeA + (S - e.face.eyeB.cy) * -0.06 * Math.abs(ae) * O.eyeB, $(X, O.head, B, O.turn), H(X, S, B, O.chest, O.breath, O.shoulder, O.legs), b && O.arms.some((te) => te.arm > 0) && (L(B), b.apply(X, M, S, O.arms, B, C)), stabilize(X,M,S,O,B);
  }
  const basketAnchor=e.tsZones?.find(zone=>zone.name==='Basket'||zone.name==='Book'||zone.name==='Teacup')
  const pen=e.tsZones?.find(zone=>zone.name==='Pen')
  function stabilize(out,x,y,weights,pose){
    if(pen){
      const u=(x-pen.cx)/pen.rx,v=(y-pen.cy)/pen.ry
      const shaft=(1-i(.08,.37,Math.abs(v-u)))*(1-i(.92,1.25,Math.abs(u)))
      const hand=1-i(.54,1.17,Math.hypot(u+.22,v-.62))
      const fixed=Math.max(shaft,hand)*Math.min(1,Math.max(0,pen.power))
      out[0]+=(x-out[0])*fixed;out[1]+=(y-out[1])*fixed
    }
    if(pen && pose.penStroke){
      const u=(x-pen.cx)/pen.rx,v=(y-pen.cy)/pen.ry
      const contact=(1-i(.14,.66,Math.abs(v-u)))*(1-i(.99,1.42,Math.abs(u)))
      const rad=pose.penStroke*.016*contact
      out[0]-=(y-pen.cy)*rad
      out[1]+=(x-pen.cx)*rad
    }
    if(basketAnchor){
      const {cy,ry,power}=basketAnchor
      const amount=i(cy-1.95*ry,cy-.92*ry,y)*Math.min(1,Math.max(0,power))
      out[0]+=(x-out[0])*amount
      out[1]+=(y-out[1])*amount
      if(basketAnchor.name==='Teacup' && pose.teaLift){
        const hands=1-i(1,1.52,Math.abs((x-basketAnchor.cx)/basketAnchor.rx))
        out[1]-=pose.teaLift*ry*.045*hands*amount
      }
    }
    // Fall off smoothly outside each shoulder. Preserve the full face and mouth rig.
    const strength=pose.shoulderGuard??.88
    if(strength>0 && weights.shoulder>.018 && y>e.mouth.cy){
      const fade=i(e.mouth.cy,e.mouth.cy+Math.max(1,e.mouth.halfLen*2.4),y)
      const lock=strength*fade*i(.018,.72,weights.shoulder)
      out[0]+=(x-out[0])*lock
      out[1]+=(y-out[1])*lock
    }
    return out
  }
  const R = e.hand, T = R?.elbow ?? [0, 0], U = R?.wrist ?? [0, 0], I = R?.knuckle ?? [0, 0], k = R?.contact ?? [0, 0], q = R?.forearmShare ?? 0;
  function J(M, S) {
    return R ? {
      arm: 1 - i(...R.armBand, S),
      wrist: 1 - i(...R.wristBand, S),
      hand: 1 - i(...R.handBand, S),
      finger: i(...R.fingerXBand, M) * (1 - i(...R.fingerYBand, S)),
      pinBottom: i(...R.pinBand, S)
    } : { arm: 0, wrist: 0, hand: 0, finger: 0, pinBottom: 0 };
  }
  const K = (M, S, O, B) => {
    const V = M[0] - S[0], D = M[1] - S[1];
    return [S[0] + V * O - D * B, S[1] + V * B + D * O];
  }, W = (M) => Math.atan2(M[1], M[0]);
  function ne(M) {
    const S = [...k];
    $(S, w(...k), M, x(...k)), H(S, k[1], M, 0, 1, 0);
    const O = [...T];
    H(O, T[1], M, 0, 0, 0);
    const V = (W([S[0] - O[0], S[1] - O[1]]) - W([k[0] - T[0], k[1] - T[1]])) * q, D = Math.cos(V), X = Math.sin(V), ee = (le) => {
      const he = K(le, T, D, X);
      return [he[0] + O[0] - T[0], he[1] + O[1] - T[1]];
    }, Q = ee(U), ae = ee(k), te = W([S[0] - Q[0], S[1] - Q[1]]) - W([ae[0] - Q[0], ae[1] - Q[1]]), oe = Math.min(1.03, Math.max(0.97, Math.hypot(S[0] - Q[0], S[1] - Q[1]) / Math.hypot(ae[0] - Q[0], ae[1] - Q[1])));
    return { tr: ee, w: Q, b: te, k: oe };
  }
  function se(M, S, O, B, V, D) {
    let X = [M, S];
    X = K(X, I, Math.cos(B.fingerTap * 0.07 * O.finger), Math.sin(B.fingerTap * 0.07 * O.finger));
    const ee = -B.handAngle / 10 * 0.045 * O.wrist, Q = -B.armAngle / 10 * 0.015 * O.arm;
    X = K(X, U, Math.cos(ee), Math.sin(ee)), X = K(X, T, Math.cos(Q), Math.sin(Q)), X = V.tr(X);
    const ae = V.b * O.hand, te = 1 + (V.k - 1) * O.hand;
    return X = K(X, V.w, Math.cos(ae) * te, Math.sin(ae) * te), X[1] += (S - X[1]) * O.pinBottom, D[0] = X[0], D[1] = X[1], D;
  }
  const z = e.accessories ?? [];
  function re(M, S, O, B) {
    const V = G(M.pivot[0], M.pivot[1]);
    return E(M.pivot[0], M.pivot[1], V, S, O, B);
  }
  return { legs: p, stepBody: (M, S) => p?.step(M, S), IMG: t, EYES: r, MOUTH: u, CHEEKS: f, STRANDS: A, TASSELS: z, headWeight: w, turnWeight: x, baseWeights: G, deformBase: E, applyHead: $, applyBody: H, handWeights: J, handFrame: ne, deformHand: se, eyePartY: m, eyePartAlpha: l, tasselAnchor: re };
}
function So(e, t, n, o = !1) {
  const r = o ? Math.max(t, n) * 2 : 1, s = new Float32Array(e.length), a = Math.SQRT2;
  for (let h = 0; h < n; h++) for (let v = 0; v < t; v++) {
    const g = h * t + v;
    e[g] <= 3 || (s[g] = Math.min(
      v ? s[g - 1] + 1 : r,
      h ? s[g - t] + 1 : r,
      v && h ? s[g - t - 1] + a : r,
      h && v + 1 < t ? s[g - t + 1] + a : r
    ));
  }
  for (let h = n - 1; h >= 0; h--) for (let v = t - 1; v >= 0; v--) {
    const g = h * t + v;
    !e[g] || e[g] <= 3 || (s[g] = Math.min(
      s[g],
      v + 1 < t ? s[g + 1] + 1 : r,
      h + 1 < n ? s[g + t] + 1 : r,
      v && h + 1 < n ? s[g + t - 1] + a : r,
      v + 1 < t && h + 1 < n ? s[g + t + 1] + a : r
    ));
  }
  return s;
}
function zt(e, t, n) {
  return Math.exp(-(((e - n.cx) / n.rx) ** 2 + ((t - n.cy) / n.ry) ** 2));
}
function Oo(e, t, n) {
  const o = ((e - n.head.cx) / n.head.rx) ** 2 + ((t - n.head.cy) / n.head.ry) ** 2;
  let r = n.head.rx * 0.8 * Math.sqrt(Math.max(0, 1 - o)) + n.body.chest.rx * 0.23 * zt(e, t, n.body.chest);
  r += n.face.nose.rx * 0.2 * zt(e, t, n.face.nose);
  for (const [s, a] of n.cheeks) r += n.head.rx * 0.012 * zt(e, t, { cx: s, cy: a, rx: n.head.rx * 0.3, ry: n.head.ry * 0.16 });
  return r;
}
function jt(e, t, n, o) {
  const r = new Float32Array(e.length), s = new Float32Array(e.length), a = (h, v, g, m, l, u) => {
    for (let f = 0; f < m; f++) {
      const c = f * u;
      let d = 0, p = 0;
      for (let b = 0; b < Math.min(o, g - 1) + 1; b++)
        d += h[c + b * l], p++;
      for (let b = 0; b < g; b++) {
        v[c + b * l] = d / p;
        const i = b + o + 1, y = b - o;
        i < g && (d += h[c + i * l], p++), y >= 0 && (d -= h[c + y * l], p--);
      }
    }
  };
  return a(e, r, t, n, 1, t), a(r, s, n, t, t, 1), s;
}
function To(e, t, n, o) {
  const r = jt(e, n, o, 1), s = jt(e, n, o, 6), a = new Float32Array(e.length);
  for (let g = 0; g < a.length; g++) a[g] = t[g] > 128 ? r[g] - s[g] : 0;
  const h = new Float32Array(e.length * 2), v = (g, m) => a[Math.max(0, Math.min(o - 1, m)) * n + Math.max(0, Math.min(n - 1, g))];
  for (let g = 0; g < o; g++) for (let m = 0; m < n; m++) {
    const l = g * n + m;
    t[l] <= 128 || (h[2 * l] = Math.max(-1, Math.min(1, -(v(m + 1, g) - v(m - 1, g)) * 4)), h[2 * l + 1] = Math.max(-1, Math.min(1, -(v(m, g + 1) - v(m, g - 1)) * 4)));
  }
  return h;
}
function ko(e, t, n, o, r, s = !0, a) {
  const h = !!r && o[0] === 0 && o[1] === 0 && o[2] === r.image.width && o[3] === r.image.height, v = So(e, t, n, h), g = new Float32Array(e.length), m = o[2] / t, l = o[3] / n, u = Math.min(m, l), f = Math.min(o[2], o[3]) * 0.08;
  for (let i = 0; i < n; i++) for (let y = 0; y < t; y++) {
    const w = i * t + y;
    g[w] = (s ? Math.sqrt(v[w] * u * f) * 0.55 : 0) + (r ? Oo(o[0] + (y + 0.5) * m, o[1] + (i + 0.5) * l, r) : 0);
  }
  const c = Math.max(1, Math.round(Math.min(t, n) * 0.02));
  g.set(jt(jt(g, t, n, c), t, n, c));
  const d = a ? To(a, e, t, n) : null, p = new Uint8Array(t * n * 4), b = (i, y) => g[Math.max(0, Math.min(n - 1, y)) * t + Math.max(0, Math.min(t - 1, i))];
  for (let i = 0; i < n; i++) for (let y = 0; y < t; y++) {
    const w = -(b(y + 2, i) - b(y - 2, i)) / (4 * m), x = -(b(y, i + 2) - b(y, i - 2)) / (4 * l), A = Math.hypot(w, x, 1), F = (i * t + y) * 4, P = i * t + y;
    p[F] = Math.round((w / A * 0.5 + 0.5) * 255), p[F + 1] = Math.round((x / A * 0.5 + 0.5) * 255), p[F + 2] = Math.round(((d?.[2 * P] ?? 0) * 0.5 + 0.5) * 255), p[F + 3] = Math.round(((d?.[2 * P + 1] ?? 0) * 0.5 + 0.5) * 255);
  }
  return p;
}
const Mn = /* @__PURE__ */ new WeakMap();
function Ro(e, t, n, o) {
  const r = JSON.stringify([t, n.head, n.body.chest, n.face.nose, n.cheeks, o]), s = Mn.get(e);
  if (s?.key === r) return { ...s, computed: !1, ms: 0 };
  const a = performance.now(), h = Math.min(1, 512 / Math.max(e.width, e.height)), v = Math.max(1, Math.round(e.width * h)), g = Math.max(1, Math.round(e.height * h)), m = document.createElement("canvas");
  m.width = v, m.height = g;
  const l = m.getContext("2d", { willReadFrequently: !0 });
  l.drawImage(e, 0, 0, v, g);
  const u = l.getImageData(0, 0, v, g).data, f = new Uint8Array(v * g), c = new Float32Array(v * g);
  for (let p = 0; p < f.length; p++)
    f[p] = u[4 * p + 3], c[p] = (0.2126 * u[4 * p] + 0.7152 * u[4 * p + 1] + 0.0722 * u[4 * p + 2]) / 255;
  const d = { key: r, data: ko(f, v, g, t, n, o, o ? c : void 0), width: v, height: g };
  return Mn.set(e, d), { ...d, computed: !0, ms: performance.now() - a };
}
const ct = Object.freeze({
  enabled: !1,
  x: 0.2,
  y: 0.2,
  z: 0.45,
  color: 16777215,
  strength: 0.8,
  intensity: 0.8,
  ambient: 0.4,
  mode: "soft",
  shadow: !1,
  reach: 1.2,
  ambientColor: 15659256,
  softness: 0.45,
  specular: 0.12,
  rim: 0.3,
  detail: 0.4
}), An = {
  x: [0, 1],
  y: [0, 1],
  z: [0.1, 2],
  color: [0, 16777215],
  strength: [0, 1],
  intensity: [0, 2],
  ambient: [0, 1],
  reach: [0.2, 3],
  ambientColor: [0, 16777215],
  softness: [0, 1],
  specular: [0, 1],
  rim: [0, 1],
  detail: [0, 1]
}, Lo = /* @__PURE__ */ new Set(["color", "ambientColor"]);
function _o(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return null;
  const t = e;
  if (Object.keys(t).length !== Object.keys(ct).length || Object.keys(t).some((o) => !(o in ct)) || ![!0, !1].includes(t.enabled) || ![!0, !1].includes(t.shadow) || !["soft", "cel"].includes(t.mode)) return null;
  const n = { ...ct, enabled: t.enabled, shadow: t.shadow, mode: t.mode };
  for (const o of Object.keys(An)) {
    const r = t[o], [s, a] = An[o];
    if (typeof r != "number" || !Number.isFinite(r) || Lo.has(o) && !Number.isInteger(r)) return null;
    n[o] = Math.max(s, Math.min(a, r));
  }
  return n;
}
function ns(e) {
  return `#${e.toString(16).padStart(6, "0")}`;
}
const Tt = -0.1, Fo = 0.9, jo = 1, $o = 1.06;
function Uo(e, t) {
  return [(0.5 - e) * 0.12, (0.5 - t) * 0.12];
}
function Bo(e, t, n, o) {
  const r = e * Math.PI / 180, s = t * Math.PI / 180, a = -n / 30 * o, h = Math.cos(r), v = Math.sin(r), g = Math.cos(s), m = Math.sin(s), l = Math.cos(a), u = Math.sin(a);
  return [
    l * h,
    u * h,
    -v,
    l * v * m - u * g,
    u * v * m + l * g,
    h * m,
    l * v * g + u * m,
    u * v * g - l * m,
    h * g
  ];
}
class Io {
  constructor(t, n) {
    this.gl = t, this.program = n(t, `#version 300 es
      out vec2 vUv;
      void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`, `#version 300 es
      precision highp float; in vec2 vUv; out vec4 o;
      uniform sampler2D uTex; uniform vec2 uStep; uniform vec2 uShift; uniform int uPass;
      float alphaAt(vec2 p) { if (any(lessThan(p, vec2(0))) || any(greaterThan(p, vec2(1)))) return 0.0; return texture(uTex, p).a; }
      void main() {
        if (uPass == 2) { o = texture(uTex, vUv); return; }
        vec2 p = vUv - uShift;
        float a = alphaAt(p) * 0.227027;
        a += (alphaAt(p + uStep * 1.384615) + alphaAt(p - uStep * 1.384615)) * 0.316216;
        a += (alphaAt(p + uStep * 3.230769) + alphaAt(p - uStep * 3.230769)) * 0.070270;
        o = uPass == 0 ? vec4(0, 0, 0, a) : vec4(vec3(0.035, 0.045, 0.065) * a * 0.28, a * 0.28);
      }`), this.vao = t.createVertexArray(), this.targets = [];
  }
  target(t, n) {
    const o = this.gl, r = o.createTexture(), s = o.createFramebuffer();
    if (o.bindTexture(o.TEXTURE_2D, r), o.texImage2D(o.TEXTURE_2D, 0, o.RGBA, t, n, 0, o.RGBA, o.UNSIGNED_BYTE, null), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MIN_FILTER, o.LINEAR), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_MAG_FILTER, o.LINEAR), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_WRAP_S, o.CLAMP_TO_EDGE), o.texParameteri(o.TEXTURE_2D, o.TEXTURE_WRAP_T, o.CLAMP_TO_EDGE), o.bindFramebuffer(o.FRAMEBUFFER, s), o.framebufferTexture2D(o.FRAMEBUFFER, o.COLOR_ATTACHMENT0, o.TEXTURE_2D, r, 0), o.checkFramebufferStatus(o.FRAMEBUFFER) !== o.FRAMEBUFFER_COMPLETE) throw new Error("Shadow framebuffer unavailable");
    return { texture: r, framebuffer: s };
  }
  begin(t, n) {
    const o = this.gl;
    (this.width !== t || this.height !== n) && (this.clearTargets(), this.width = t, this.height = n, this.targets = [this.target(t, n), this.target(Math.ceil(t / 2), Math.ceil(n / 2))]), o.bindFramebuffer(o.FRAMEBUFFER, this.targets[0].framebuffer), o.viewport(0, 0, t, n), o.clearColor(0, 0, 0, 0), o.clear(o.COLOR_BUFFER_BIT);
  }
  composite(t) {
    const n = this.gl, { prog: o, u: r } = this.program, s = this.width, a = this.height;
    n.useProgram(o), n.bindVertexArray(this.vao), n.activeTexture(n.TEXTURE0), n.uniform1i(r.uTex, 0), n.disable(n.BLEND), n.bindFramebuffer(n.FRAMEBUFFER, this.targets[1].framebuffer), n.viewport(0, 0, Math.ceil(s / 2), Math.ceil(a / 2)), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(r.uPass, 0), n.uniform2f(r.uShift, 0, 0), n.uniform2f(r.uStep, 3 / s, 0), n.drawArrays(n.TRIANGLES, 0, 3), n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, s, a), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.enable(n.BLEND), n.bindTexture(n.TEXTURE_2D, this.targets[1].texture);
    const h = Uo(t.x, t.y);
    n.uniform1i(r.uPass, 1), n.uniform2f(r.uShift, h[0], -h[1]), n.uniform2f(r.uStep, 0, 3 / a), n.drawArrays(n.TRIANGLES, 0, 3), n.bindTexture(n.TEXTURE_2D, this.targets[0].texture), n.uniform1i(r.uPass, 2), n.drawArrays(n.TRIANGLES, 0, 3), n.bindVertexArray(null);
  }
  clearTargets() {
    for (const t of this.targets)
      this.gl.deleteTexture(t.texture), this.gl.deleteFramebuffer(t.framebuffer);
    this.targets = [];
  }
  destroy() {
    this.clearTargets(), this.gl.deleteProgram(this.program.prog), this.gl.deleteVertexArray(this.vao);
  }
}
function En(e) {
  if (e == null) return null;
  if (typeof e != "object") throw new Error("viewport must be an object with scale, x and y, or null");
  const { scale: t, x: n, y: o } = (
    /** @type {Record<string, unknown>} */
    e
  );
  if (typeof t != "number" || !Number.isFinite(t) || t <= 0) throw new Error("viewport.scale must be a positive finite number");
  if (typeof n != "number" || !Number.isFinite(n) || typeof o != "number" || !Number.isFinite(o)) throw new Error("viewport.x and viewport.y must be finite numbers");
  return { scale: t, x: n, y: o };
}
function No(e, t, n, o, r, s, a) {
  if (a) {
    const m = n > 0 ? e / n : 1, l = a.scale * m;
    return { s: l, ox: -a.x * l, oy: -a.y * l };
  }
  const h = (s === "cover" ? Math.max : Math.min)(e / (o.w * (1 + 2 * r.side)), t / (o.h * (1 + r.top))), v = (e - o.w * h) / 2, g = (t - o.h * h) / (s === "cover" ? 2 : 1);
  return { s: h, ox: v, oy: g };
}
function Yo(e, t) {
  const { IMG: n, EYES: o, MOUTH: r, CHEEKS: s } = e, a = `#version 300 es
  in vec2 aPos; in vec2 aUv;
  uniform vec2 uScale; uniform vec2 uOffset;
  out vec2 vUv;
  void main() { vUv = aUv; gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); }`, h = `#version 300 es
  precision highp float;
  in vec2 vUv; out vec4 outColor;
  uniform sampler2D uTex;
  uniform vec4 uRect;        // layer rect in source px
  uniform int uFace;
  uniform float uAlpha;
  uniform vec4 uEyeBox[2];   // x0, x1, -, -
  uniform float uEyeTop[48]; // 2 eyes x EYE_N samples
  uniform float uEyeBot[48];
  uniform vec4 uEyeState[2]; // open, smile, ballX(px), ballY(px)
  uniform vec4 uMouth;       // cx, cy, angle, halfLen
  uniform vec4 uMouthState;  // open, form, bow, -
  uniform vec4 uCheeks;      // x0, y0, x1, y1
  uniform float uCheek;
  uniform vec4 uFeeling;
  uniform vec4 uEar[2];

  const int EYE_N = 24;
  float crv(int e, bool top, float u) {
    float f = clamp(u, 0.0, 1.0) * float(EYE_N - 1);
    int i = min(int(floor(f)), EYE_N - 2);
    float t = f - float(i);
    int k = e * EYE_N + i;
    return top ? mix(uEyeTop[k], uEyeTop[k + 1], t) : mix(uEyeBot[k], uEyeBot[k + 1], t);
  }

  // Upper lid line and lower lid line of eye e at column u, for the current open/smile state.
  // Must match eyeLids() in rig.js, which moves the lash meshes to the same lines.
  // Must match eyeLidsRaw() / eyeLids() in rig.js.
  vec2 eyeLidsRaw(int e, float u) {
    u = clamp(u, 0.0, 1.0);
    vec4 st = uEyeState[e];
    float top = crv(e, true, u), bot = crv(e, false, u);
    float b = 1.0 - st.x, smile = st.y, hump = 4.0 * u * (1.0 - u);
    float H = crv(e, false, 0.5) - crv(e, true, 0.5);
    float arc = mix(uEyeTop[e * EYE_N], uEyeTop[e * EYE_N + EYE_N - 1], u) - 0.3 * H * hump;
    float closed = max(top, bot + 1.0 + (arc - bot - 1.0) * smile);
    return vec2((closed - top) * max(b, -0.07), b > 0.0 ? (closed - bot) * b * smile : 0.0);
  }

  vec2 eyeLids(int e, float u, float top, float bot) {
    vec4 box = uEyeBox[e];
    float du = 5.0 / (box.y - box.x);
    vec2 raw = eyeLidsRaw(e, u);
    vec2 d = (eyeLidsRaw(e, u - 2.0 * du) + 2.0 * eyeLidsRaw(e, u - du) + 3.0 * raw
            + 2.0 * eyeLidsRaw(e, u + du) + eyeLidsRaw(e, u + 2.0 * du)) / 9.0;
    // for hiding the ball take whichever closes more: the smoothed lash can sit a little
    // above the raw lid near the corners, and the gap must show lid skin, not eye white
    return vec2(top + max(d.x, raw.x), bot + min(d.y, raw.y));
  }

  vec4 texAt(vec2 p) { return texture(uTex, (p - uRect.xy) / uRect.zw); }

  uniform sampler2D uIris;
  uniform vec4 uIrisRect;
  vec4 irisPane(vec2 uv,float n){
    vec2 clipped=clamp(uv,vec2(.002),vec2(.998));
    return texture(uIris,vec2((clipped.x+n)/3.,clipped.y));
  }
  vec4 eyeBall(int e,vec2 p,bool painted){
    vec4 original=texAt(p);
    vec2 shift=uEyeState[e].zw;
    vec4 box=uEyeBox[e];
    float u=(p.x-box.x)/max(1.,box.y-box.x);
    if(u<=0.||u>=1.)return painted?original:vec4(0.);
    vec2 lids=eyeLids(e,u,crv(e,true,u),crv(e,false,u));
    float aperture=smoothstep(lids.x+.15,lids.x+1.35,p.y)*(1.-smoothstep(lids.y-1.15,lids.y+.15,p.y));
    if(uIrisRect.z<1.||length(shift)<.001)return painted?original:original*aperture;
    vec2 q=(p-uIrisRect.xy)/uIrisRect.z;
    vec4 ref=irisPane(q,1.);
    vec4 white=irisPane(q,2.);
    vec4 disk=irisPane(q-shift/uIrisRect.z,0.);

    float radius=uIrisRect.w;
    float footprint=length((q-.5)*uIrisRect.z);
    float oldMask=radius<0.?clamp((white.a*255.-128.)/127.,0.,1.):1.-smoothstep(radius*1.17,radius*1.34,footprint);
    float region=max(disk.a,oldMask);
    white.rgb/=max(.5,white.a);
    // A painted lid occludes the eye. Keep strokes and closed sprites fixed.
    if(painted){
      float delta=length(original.rgb/max(.01,original.a)-ref.rgb/max(.01,ref.a));
      aperture*=1.-smoothstep(.045,.19,delta);
    }
    float strength=aperture*region*smoothstep(0.,1.2,length(shift));
    vec4 layer=vec4(disk.rgb+white.rgb*(1.-disk.a),1.);
    if(painted)return mix(original,layer*original.a,strength);
    // The source may still contain the complete eye under this transparent
    // layer. Only replace the two disk footprints, never the entire opening.
    return mix(original*aperture,layer,strength);
  }

  vec4 mouth(vec2 p, vec4 base) {
    float open = uMouthState.x;
    if (open < 0.01) return base;
    vec2 d = vec2(cos(uMouth.z), sin(uMouth.z)), n = vec2(-d.y, d.x);
    vec2 r = p - uMouth.xy;
    float s = dot(r, d) / uMouth.w, t = dot(r, n);
    float form = uMouthState.y;                       // -1 wide "i" .. +1 round "o"
    float wf = mix(0.78, 0.46, clamp(form * 0.5 + 0.5, 0.0, 1.0));
    float k = 1.0 - (s / wf) * (s / wf);
    if (k <= 0.0) return base;
    float line = uMouthState.z * (1.0 - s * s);
    float hk = pow(k, mix(0.55, 0.85, clamp(form, 0.0, 1.0)));
    float H = mix(20.0, 26.0, clamp(form, 0.0, 1.0));
    float up = line - 0.6 - open * 2.5 * hk;
    float lo = line + open * H * hk;
    float cov = smoothstep(-0.7, 0.7, t - up) * smoothstep(-0.7, 0.7, lo - t);
    if (cov <= 0.0) return base;
    float tv = clamp((t - up) / max(lo - up, 1.0), 0.0, 1.0);
    vec3 col = mix(vec3(0.24, 0.05, 0.08), vec3(0.48, 0.15, 0.19), tv);
    float tongue = smoothstep(0.5, 0.78, tv) * (1.0 - smoothstep(0.45, 0.8, abs(s) / wf));
    col = mix(col, vec3(0.86, 0.44, 0.47), tongue * 0.9);
    float teeth = (1.0 - smoothstep(0.12, 0.22, tv)) * smoothstep(0.25, 0.45, open) * (1.0 - smoothstep(0.55, 0.85, abs(s) / wf));
    col = mix(col, vec3(0.99, 0.96, 0.94), teeth);
    float rim = 1.0 - smoothstep(0.6, 1.8, lo - t);
    col = mix(col, vec3(0.36, 0.09, 0.11), rim * 0.85);
    return vec4(mix(base.rgb, col, cov), 1.0);
  }

  void main() {
    vec2 p = uRect.xy + vUv * uRect.zw;
    vec2 materialUv = vUv;
    vec4 c;
    if (uFace == 1) {
      c = mouth(p, texAt(p));
      float blush = exp(-dot((p - uCheeks.xy) / vec2(48.0, 22.0), (p - uCheeks.xy) / vec2(48.0, 22.0)))
                  + exp(-dot((p - uCheeks.zw) / vec2(40.0, 20.0), (p - uCheeks.zw) / vec2(40.0, 20.0)));
      c.rgb = mix(c.rgb, c.rgb * vec3(1.0, 0.62, 0.64) , clamp(blush * uCheek * 0.55, 0.0, 1.0) * c.a);
    } else if (uFace >= 4) {
      c = eyeBall(uFace - 4, p, true);
    } else if (uFace >= 2) {
      c = eyeBall(uFace - 2, p, false);
    } else {
      c = texAt(p);
    }
    // Paint in rest coordinates so the waterline and flush ride the mesh.
    if(c.a>.001 && uFeeling.y>.001 && uFace==1){
      for(int e=0;e<2;e++){
        vec2 r=(p-uEar[e].xy)/max(vec2(1.),uEar[e].zw);
        float heat=max(0.,1.-dot(r,r))*step(1.,uEar[e].z);
        c.rgb=mix(c.rgb,vec3(c.a,c.g*.31,c.b*.4),uFeeling.y*heat*.58);
      }
    }
    if(c.a>.001 && uFeeling.x>.001){
      int e=p.x<(uEyeBox[0].y+uEyeBox[1].x)*.5?0:1;
      float w=max(1.,uEyeBox[e].y-uEyeBox[e].x);
      float x=(p.x-uEyeBox[e].x)/w;
      if(x>0. && x<1.){
        float h=max(.05,(crv(e,false,.5)-crv(e,true,.5))/w);
        float y=(p.y-crv(e,false,x))/w;
        float m=uFeeling.x, a=uFeeling.z, side=e==0?1.:-1.;
        float rim=4.*x*(1.-x);
        float width=min(.063,h*.15)*rim*m;
        float sheen=(1.-smoothstep(.003,.017,abs(y+width*.7)-width*.61))*rim;
        float peak=exp(-pow(abs(x-.5-side*.18-.025*sin(a*3.))*17.,2.));
        float gloss=1.-smoothstep(.002,.015,abs(y+width*1.18));
        float water=sheen*.54;
        float white=gloss*(.42+peak*.58)*rim;
        float anchor=e==0?.345:.725;
        float travel=smoothstep(1.38,3.6,a)*.435;
        float dx=x-anchor-side*travel*.18;
        float dy=(p.y-crv(e,false,anchor))/w;
        float drop=smoothstep(.72,1.42,a)*(e==0?1.:.63);
        if(e==1) travel=0.;
        if(e==1) dx=x-anchor;
        vec2 v=vec2(dx,(dy-travel-.014)*.77);
        float r=length(v);
        float radius=.054*drop;
        float bead=(1.-smoothstep(radius-.007,radius+.007,r))*drop;
        float trail=(1.-smoothstep(.003,.019,abs(dx)))*smoothstep(0.,.04,dy)*(1.-smoothstep(travel,travel+.01,dy));
        water=max(water,bead*.6+trail*.23);
        white=max(white,bead*(1.-smoothstep(.003,.019,length(v-vec2(-.012,-.016))))+bead*.6*smoothstep(radius*.54,radius+.001,r));
        c.rgb=mix(c.rgb,vec3(.47,.81,.95)*c.a,water*m);
        c.rgb=mix(c.rgb,vec3(c.a),clamp(white*m,0.,1.));
      }
    }
    outColor = c * uAlpha;
  }`, v = a.replace("out vec2 vUv;", "in float aHeadWeight; out float vHeadWeight; out vec2 vScreen; out vec2 vUv;").replace("vUv = aUv;", "vHeadWeight = aHeadWeight; vScreen = vec2((aPos.x * uScale.x + uOffset.x + 1.0) * 0.5, (1.0 - aPos.y * uScale.y - uOffset.y) * 0.5); vUv = aUv;"), g = h.replace("uniform sampler2D uTex;", `uniform sampler2D uTex;
    uniform sampler2D uNormal; in float vHeadWeight; in vec2 vScreen;
    uniform mat3 uHeadRotation; uniform vec3 uLight; uniform vec3 uLightColor; uniform vec3 uAmbientColor;
    uniform vec4 uLighting; uniform vec4 uSurface; uniform float uAspect; uniform int uCel;`).replace("outColor = c * uAlpha;", `
      // RG hold the smooth surface normal, BA the painting's relief (see lighting/normals.ts).
      vec4 encoded = texture(uNormal, materialUv);
      vec2 base = encoded.rg * 2.0 - 1.0;
      vec3 n = vec3(base, sqrt(max(0.0, 1.0 - dot(base, base))));
      n = normalize(n + vec3((encoded.ba * 2.0 - 1.0) * uSurface.w * ${Fo.toFixed(3)}, 0.0));
      n = normalize(mix(n, uHeadRotation * n, vHeadWeight));
      vec2 toLight = (uLight.xy - vScreen) * vec2(uAspect, 1.0);
      vec3 light = normalize(vec3(toLight, uLight.z));
      float ndl = dot(n, light);
      float diffuse;
      if (uCel == 1) {
        float w = 0.01 + uSurface.x * 0.08;
        diffuse = 0.2 + 0.45 * smoothstep(${Tt.toFixed(3)} - w, ${Tt.toFixed(3)} + w, ndl) + 0.35 * smoothstep(0.55 - w, 0.55 + w, ndl);
      } else {
        float s = 0.05 + uSurface.x * 0.5;
        diffuse = smoothstep(${Tt.toFixed(3)} - s, ${Tt.toFixed(3)} + s, ndl) * (0.35 + 0.65 * max(0.0, ndl));
      }
      float reach = dot(toLight, toLight) / (uLighting.w * uLighting.w);
      float attenuation = 1.0 / (1.0 + reach);
      vec3 radiance = uLightColor * uLighting.y * attenuation;
      // A light close to the surface may brighten a little, but must not bleach painted colours.
      vec3 irradiance = min(uAmbientColor * uLighting.z + radiance * diffuse, vec3(${$o.toFixed(3)}));
      // Painted shadows are deeper versions of the base colour, not grey: multiply by the colour
      // itself as the surface turns away from the light.
      vec3 albedo = c.rgb / max(c.a, 1e-4);
      float dark = 1.0 - clamp(dot(irradiance, vec3(0.3333)), 0.0, 1.0);
      vec3 shaded = c.rgb * mix(vec3(1.0), albedo, dark * ${jo.toFixed(3)}) * irradiance;
      float specular = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 60.0) * uSurface.y;
      if (uCel == 1) specular = smoothstep(0.3, 0.35, specular) * uSurface.y;
      vec2 side = length(n.xy) > 0.001 ? normalize(n.xy) : vec2(0.0);
      float rim = pow(1.0 - max(n.z, 0.0), 4.0) * smoothstep(-0.2, 0.7, dot(side, normalize(toLight + vec2(1e-4)))) * uSurface.z;
      shaded += radiance * (specular * max(0.0, ndl) + rim) * c.a;
      // Strength blends between the original painting and the relit result; alpha is unchanged.
      c.rgb = clamp(mix(c.rgb, shaded, uLighting.x), vec3(0.0), vec3(c.a));
      outColor = c * uAlpha;`), m = `#version 300 es
  in vec2 aPos; uniform vec2 uScale; uniform vec2 uOffset;
  void main() { gl_Position = vec4(aPos * uScale + uOffset, 0.0, 1.0); gl_PointSize = 7.0; }`, l = `#version 300 es
  precision mediump float; uniform vec4 uColor; out vec4 o; void main() { o = uColor; }`;
  function u(p, b, i) {
    const y = p.createProgram();
    for (const [A, F] of [[p.VERTEX_SHADER, b], [p.FRAGMENT_SHADER, i]]) {
      const P = p.createShader(A);
      if (p.shaderSource(P, F), p.compileShader(P), !p.getShaderParameter(P, p.COMPILE_STATUS)) throw new Error(p.getShaderInfoLog(P));
      p.attachShader(y, P), p.deleteShader(P);
    }
    if (p.bindAttribLocation(y, 0, "aPos"), p.bindAttribLocation(y, 1, "aUv"), p.bindAttribLocation(y, 2, "aHeadWeight"), p.linkProgram(y), !p.getProgramParameter(y, p.LINK_STATUS)) throw new Error(p.getProgramInfoLog(y));
    const w = {}, x = p.getProgramParameter(y, p.ACTIVE_UNIFORMS);
    for (let A = 0; A < x; A++) {
      const F = p.getActiveUniform(y, A).name.replace("[0]", "");
      w[F] = p.getUniformLocation(y, F);
    }
    return { prog: y, u: w };
  }
  function f(p, b, i, y) {
    const w = [p];
    let x = p;
    for (; x < p + b - 0.5; ) {
      const A = y && x >= y.from && x < y.to ? y.cell : i;
      x = Math.min(p + b, x + A), w.push(x);
    }
    return w;
  }
  function c(p, b, i, y, w = null) {
    const [x, A, F, P] = p, G = f(x, F, b, w && { from: w.x0, to: w.x1, cell: w.cell }), j = f(A, P, b, w && { from: w.y0, to: w.y1, cell: w.cell }), Z = G.length - 1, $ = j.length - 1, H = (Z + 1) * ($ + 1), Y = new Float32Array(H * 2), C = new Float32Array(H * 2);
    for (let U = 0; U <= $; U++) for (let I = 0; I <= Z; I++) {
      const k = U * (Z + 1) + I;
      Y[k * 2] = G[I], Y[k * 2 + 1] = j[U], C[k * 2] = (G[I] - x) / F, C[k * 2 + 1] = (j[U] - A) / P;
    }
    const L = [], E = [], R = i.length / y, T = y === 1 ? 0 : 1;
    for (let U = 0; U < $; U++) for (let I = 0; I < Z; I++) {
      const k = Math.floor(G[I] - x) * T - 2, q = Math.ceil(G[I + 1] - x) * T + 2, J = Math.floor(j[U] - A) * T - 2, K = Math.ceil(j[U + 1] - A) * T + 2;
      let W = !1;
      for (let M = Math.max(0, J); M < Math.min(R, K) && !W; M += 1)
        for (let S = Math.max(0, k); S < Math.min(y, q); S += 1)
          if (i[M * y + S] > 3) {
            W = !0;
            break;
          }
      if (!W) continue;
      const ne = U * (Z + 1) + I, se = ne + 1, z = ne + Z + 1, re = z + 1;
      L.push(ne, se, z, se, re, z), E.push(ne, se, ne, z, se, z), I === Z - 1 && E.push(se, re), U === $ - 1 && E.push(z, re);
    }
    return { rect: p, cols: Z, rows: $, rest: Y, uv: C, pos: new Float32Array(Y), tris: new Uint32Array(L), lines: new Uint32Array(E) };
  }
  class d {
    // padTop / padSide: margin around the image, as a share of its height / width. A negative
    // padTop pushes the top of the image above the canvas (hides a cut-off top edge).
    // viewport: { scale, x, y } shows that part of the source image instead (see view.js).
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{ padTop?: number, padSide?: number, fit?: 'contain' | 'cover', viewport?: import('./view.js').Viewport | null }} [options]
     */
    constructor(b, { padTop: i = 0, padSide: y = 0, fit: w = "contain", viewport: x = null } = {}) {
      this.pad = { top: i, side: y }, this.fit = w, this.viewport = En(x);
      const A = b.getContext("webgl2", { premultipliedAlpha: !0, antialias: !0, alpha: !0, preserveDrawingBuffer: !0 });
      if (!A) throw new Error("WebGL2 is not available");
      this.gl = A, this.canvas = b, this.main = u(A, a, h), this.line = u(A, m, l), this.layers = [], this.lighting = ct, this.lightingStats = { normalMs: 0, computedLayers: 0, cachedLayers: 0 }, A.enable(A.BLEND), A.blendFunc(A.ONE, A.ONE_MINUS_SRC_ALPHA);
    }
    texture(b) {
      const i = this.gl, y = i.createTexture();
      return i.bindTexture(i.TEXTURE_2D, y), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0), i.texImage2D(i.TEXTURE_2D, 0, i.RGBA, i.RGBA, i.UNSIGNED_BYTE, b), i.generateMipmap(i.TEXTURE_2D), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.LINEAR_MIPMAP_LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE), y;
    }
    addLayer(b, i, y, w = {}) {
      const x = this.gl, A = x.createVertexArray();
      x.bindVertexArray(A);
      const F = x.createBuffer();
      x.bindBuffer(x.ARRAY_BUFFER, F), x.bufferData(x.ARRAY_BUFFER, y.pos, x.DYNAMIC_DRAW);
      for (const Y of [this.main, this.line]) {
        const C = x.getAttribLocation(Y.prog, "aPos");
        x.enableVertexAttribArray(C), x.vertexAttribPointer(C, 2, x.FLOAT, !1, 0, 0);
      }
      const P = x.createBuffer();
      x.bindBuffer(x.ARRAY_BUFFER, P), x.bufferData(x.ARRAY_BUFFER, y.uv, x.STATIC_DRAW);
      const G = x.getAttribLocation(this.main.prog, "aUv");
      x.enableVertexAttribArray(G), x.vertexAttribPointer(G, 2, x.FLOAT, !1, 0, 0);
      const j = x.createBuffer();
      x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, j), x.bufferData(x.ELEMENT_ARRAY_BUFFER, y.tris, x.STATIC_DRAW), x.bindVertexArray(null);
      const Z = x.createBuffer();
      x.bindBuffer(x.ELEMENT_ARRAY_BUFFER, Z), x.bufferData(x.ELEMENT_ARRAY_BUFFER, y.lines, x.STATIC_DRAW);
      let $ = w.face ? 1 : 0;
      w.eyeBall !== void 0 && ($ = 2 + w.eyeBall), w.halfEye !== void 0 && ($ = 4 + w.halfEye);
      const H = { name: b, image: i, mesh: y, tex: this.texture(i), vao: A, posBuf: F, uvBuf: P, triBuf: j, lineBuf: Z, visible: !0, faceMode: $, color: w.color || [1, 1, 1, 1] };
      return this.layers.push(H), H;
    }
    destroy() {
      const b = this.gl;
      for(const eye of this.irises||[])if(eye)b.deleteTexture(eye.tex);
      for (const i of this.layers) {
        b.deleteTexture(i.tex), i.normal && b.deleteTexture(i.normal), i.headBuf && b.deleteBuffer(i.headBuf), b.deleteVertexArray(i.vao);
        for (const y of [i.posBuf, i.uvBuf, i.triBuf, i.lineBuf]) b.deleteBuffer(y);
      }
      b.deleteProgram(this.main.prog), b.deleteProgram(this.line.prog), this.lit && b.deleteProgram(this.lit.prog), this.shadow?.destroy(), this.layers.length = 0;
    }
    setLighting(b) {
      if (this.lighting = _o({ ...ct, ...b }) ?? ct, !this.lighting.enabled) return;
      const i = this.gl;
      this.lit || (this.lit = u(i, v, g));
      for (const y of this.layers) {
        if (y.normal || y.overlay) continue;
        const w = Ro(y.image, y.mesh.rect, t, !/^(eye|mouth)/.test(y.name));
        this.lightingStats.normalMs += w.ms, this.lightingStats[w.computed ? "computedLayers" : "cachedLayers"]++, y.normal = i.createTexture(), i.activeTexture(i.TEXTURE0), i.bindTexture(i.TEXTURE_2D, y.normal), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), i.texImage2D(i.TEXTURE_2D, 0, i.RGBA, w.width, w.height, 0, i.RGBA, i.UNSIGNED_BYTE, w.data), i.generateMipmap(i.TEXTURE_2D), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.LINEAR_MIPMAP_LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE);
        const x = new Float32Array(y.mesh.rest.length / 2);
        for (let A = 0; A < x.length; A++) x[A] = e.headWeight(y.mesh.rest[A * 2], y.mesh.rest[A * 2 + 1]);
        y.headBuf = i.createBuffer(), i.bindVertexArray(y.vao), i.bindBuffer(i.ARRAY_BUFFER, y.headBuf), i.bufferData(i.ARRAY_BUFFER, x, i.STATIC_DRAW), i.enableVertexAttribArray(2), i.vertexAttribPointer(2, 1, i.FLOAT, !1, 0, 0);
      }
      i.bindVertexArray(null), this.lighting.shadow && !this.shadow && (this.shadow = new Io(i, u));
    }
    resize() {
      if(this.canvas.filmSize){const size=this.canvas.filmSize;if(this.canvas.width!==size||this.canvas.height!==size)this.canvas.width=this.canvas.height=size;const {scale,x,y}=this.canvas.filmView;this.scale=[2*scale/size,-2*scale/size];this.offset=[-1+2*x/size,1-2*y/size];return}
      const b = this.canvas, i = Math.min(window.devicePixelRatio || 1, 2, Math.max(.72, 1320 / Math.max(b.clientWidth,b.clientHeight,1))), y = Math.round(b.clientWidth * i), w = Math.round(b.clientHeight * i);
      (b.width !== y || b.height !== w) && (b.width = y, b.height = w);
      const { s: x, ox: A, oy: F } = No(y, w, b.clientWidth, n, this.pad, this.fit, this.viewport);
      this.scale = [2 * x / y, -2 * x / w], this.offset = [-1 + 2 * A / y, 1 - 2 * F / w], this.pxScale = x, this.pxOff = [A, F];
    }
    // Takes effect from the next draw; null restores the configured fit and padding.
    setViewport(b) {
      this.viewport = En(b);
    }
    draw(b) {
      const i = this.gl;
      this.resize(), i.viewport(0, 0, this.canvas.width, this.canvas.height), i.clearColor(0, 0, 0, 0), i.clear(i.COLOR_BUFFER_BIT);
      const y = this.lighting.enabled, w = y && this.lighting.shadow;
      w && this.shadow.begin(this.canvas.width, this.canvas.height);
      const x = y ? this.lit : this.main;
      if (this.current = x, i.useProgram(x.prog), y) {
        const A = this.lighting;
        i.uniform1i(x.u.uNormal, 1), i.uniform3f(x.u.uLight, A.x, A.y, A.z), i.uniform3f(x.u.uLightColor, (A.color >> 16 & 255) / 255, (A.color >> 8 & 255) / 255, (A.color & 255) / 255), i.uniform3f(x.u.uAmbientColor, (A.ambientColor >> 16 & 255) / 255, (A.ambientColor >> 8 & 255) / 255, (A.ambientColor & 255) / 255), i.uniform4f(x.u.uLighting, A.strength, A.intensity, A.ambient, A.reach), i.uniform4f(x.u.uSurface, A.softness, A.specular, A.rim, A.detail), i.uniform1f(x.u.uAspect, this.canvas.width / this.canvas.height), i.uniform1i(x.u.uCel, A.mode === "cel" ? 1 : 0), i.uniformMatrix3fv(x.u.uHeadRotation, !1, Bo(b.angleX ?? 0, b.angleY ?? 0, b.angleZ ?? 0, t.head.maxRoll));
      }
      i.uniform4fv(x.u.uFeeling,b.feeling);
      i.uniform4fv(x.u.uEar,b.ears);
      i.uniform2fv(x.u.uScale, this.scale), i.uniform2fv(x.u.uOffset, this.offset), i.uniform1i(x.u.uTex, 0), i.uniform4fv(x.u.uEyeBox, o.flatMap((A) => [A.x0, A.x1, 0, 0])), i.uniform1fv(x.u.uEyeTop, o.flatMap((A) => A.top)), i.uniform1fv(x.u.uEyeBot, o.flatMap((A) => A.bot)), i.uniform4fv(x.u.uEyeState, b.eyes), i.uniform4f(x.u.uMouth, r.cx, r.cy, r.angle, r.halfLen), i.uniform4f(x.u.uMouthState, b.mouthOpen, b.mouthForm, r.bow, 0), i.uniform4f(x.u.uCheeks, s[0][0], s[0][1], s[1][0], s[1][1]), i.uniform1f(x.u.uCheek, b.cheek), i.activeTexture(i.TEXTURE0);
      for (const A of this.layers)
        !A.visible || A.overlay || A.alpha===0 || this.drawLayer(A, A.alpha ?? 1);
      if (this.original && b.originalAlpha > 0 && this.drawLayer(this.original, b.originalAlpha), w && this.shadow.composite(this.lighting), b.showMesh) {
        const A = this.line;
        i.useProgram(A.prog), i.uniform2fv(A.u.uScale, this.scale), i.uniform2fv(A.u.uOffset, this.offset);
        for (const F of this.layers)
          !F.visible || F.overlay || (i.bindVertexArray(F.vao), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, F.lineBuf), i.uniform4fv(A.u.uColor, F.color), i.drawElements(i.LINES, F.mesh.lines.length, i.UNSIGNED_INT, 0), i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, F.triBuf));
        b.joints?.length && this.drawPoints(b.joints), i.bindVertexArray(null);
      }
    }
    drawLayer(b, i) {
      const y = this.gl, w = this.current;
      y.useProgram(w.prog)
      if(b.faceMode>=2){
        const eye=this.irises?.[b.faceMode%2]
        y.uniform4fv(w.u.uIrisRect,eye?.rect??[0,0,0,0])
        y.uniform1i(w.u.uIris,2)
        y.activeTexture(y.TEXTURE2);y.bindTexture(y.TEXTURE_2D,eye?.tex??b.tex);y.activeTexture(y.TEXTURE0)
      }
      y.bindVertexArray(b.vao), y.bindBuffer(y.ARRAY_BUFFER, b.posBuf), y.bufferSubData(y.ARRAY_BUFFER, 0, b.mesh.pos), this.lighting.enabled && (y.activeTexture(y.TEXTURE1), y.bindTexture(y.TEXTURE_2D, b.normal), y.activeTexture(y.TEXTURE0)), y.bindTexture(y.TEXTURE_2D, b.tex), y.uniform4fv(w.u.uRect, b.mesh.rect), y.uniform1i(w.u.uFace, b.faceMode), y.uniform1f(w.u.uAlpha, i), y.drawElements(y.TRIANGLES, b.mesh.tris.length, y.UNSIGNED_INT, 0);
    }
    drawPoints(b) {
      const i = this.gl, y = this.line;
      if (!this.pointBuf) {
        this.pointBuf = i.createBuffer(), this.pointVao = i.createVertexArray(), i.bindVertexArray(this.pointVao), i.bindBuffer(i.ARRAY_BUFFER, this.pointBuf);
        const w = i.getAttribLocation(y.prog, "aPos");
        i.enableVertexAttribArray(w), i.vertexAttribPointer(w, 2, i.FLOAT, !1, 0, 0);
      }
      i.bindVertexArray(this.pointVao), i.bindBuffer(i.ARRAY_BUFFER, this.pointBuf), i.bufferData(i.ARRAY_BUFFER, new Float32Array(b.flat()), i.DYNAMIC_DRAW), i.uniform4f(y.u.uColor, 1, 0.85, 0.2, 1), i.drawArrays(i.POINTS, 0, b.length);
    }
    // canvas CSS px -> source image px
    toImage(b, i) {
      if (!this.pxOff) return null;
      const y = this.canvas.width / this.canvas.clientWidth;
      return [(b * y - this.pxOff[0]) / this.pxScale, (i * y - this.pxOff[1]) / this.pxScale];
    }
  }
  return { Renderer: d, buildGrid: c };
}
function zo(e, t) {
  const { applyHead: n, applyBody: o, TASSELS: r, tasselAnchor: s } = e, a = (t.strands ?? []).map((i) => {
    if (i.nodes.length === 4) return i;
    const y = Array.from({ length: 4 }, (w, x) => {
      const A = x / 3 * (i.nodes.length - 1), F = Math.min(i.nodes.length - 2, Math.floor(A)), P = A - F;
      return [0, 1].map((G) => i.nodes[F][G] + (i.nodes[F + 1][G] - i.nodes[F][G]) * P);
    });
    return { ...i, nodes: y };
  }), h = [0, 300, 200, 140], v = 0.9, g = 7, m = { stiff: 1.7, damp: 1.6, couple: 0.85, reach: 0.9, bind: 4 }, l = Math.min(6, a.filter((i) => i.name.startsWith("bang")).length), u = { freq: 0.7, zeta: 0.22, hang: 0.85, inertia: 0.32, wind: 0.03, max: 0.55, smooth: 6 }, f = (i, y) => [i[0] * Math.cos(y) - i[1] * Math.sin(y), i[0] * Math.sin(y) + i[1] * Math.cos(y)], c = (i, y) => {
    const w = Math.hypot(i[0], i[1]);
    if (w < 1e-6) return i;
    const x = y * Math.tanh(w / y) / w;
    return [i[0] * x, i[1] * x];
  }, d = Object.fromEntries(Object.entries(t.buns ?? {}).map(([i, y]) => [i, { at: [y.cx, y.cy], k: 260, c: 11, hang: 3, max: 4 }])), p = (i, y) => {
    const w = Math.hypot(i[0], i[1]);
    w > y && (i[0] *= y / w, i[1] *= y / w);
  };
  class b {
    constructor() {
      this.gain = 1, this.out = { gain: 1, bunL: [0, 0], bunR: [0, 0] }, this.hair = {};
      for (const y of Object.keys(d))
        this.hair[y] = { p: null, v: [0, 0] }, this.out[y] = [0, 0];
      this.strands = a.map(() => ({ p: null, v: [[0, 0], [0, 0], [0, 0], [0, 0]] })), this.out.strands = a.map(() => [[0, 0], [0, 0], [0, 0], [0, 0]]), this.chains = r.map((y) => {
        const w = y.tip[0] - y.pivot[0], x = y.tip[1] - y.pivot[1], A = Math.hypot(w, x), F = [w / A, x / A];
        return { t: y, dir: F, L1: A * y.split, L2: A * (1 - y.split), pts: null, prev: null, phi: [0, 0], anchor: [0, 0] };
      }), this.time = 0;
    }
    hairAnchor(y, w) {
      const x = [y[0], y[1]];
      return n(x, 1, w), o(x, y[1], w), x;
    }
    step(y, w) {
      e.stepBody?.(y, w);
      const x = Math.max(1, Math.ceil(w / (1 / 240))), A = Math.min(w, 0.05) / x, F = -y.angleZ / 30 * t.head.maxRoll - y.bodyAngleZ / 10 * t.body.maxRoll, P = this.gain;
      a.forEach((j, Z) => {
        const $ = this.strands[Z], H = this.out.strands[Z], Y = j.nodes.map((L) => this.hairAnchor(L, y));
        $.p || ($.p = Y.map((L) => [...L]));
        const C = Z * 1.7;
        for (let L = 0; L < x; L++) {
          const E = this.time + L * A;
          for (let R = 1; R < 4; R++) {
            const T = Math.hypot(j.nodes[R][0] - j.nodes[0][0], j.nodes[R][1] - j.nodes[0][1]), U = (Math.sin(E * 1.3) * 0.5 + Math.sin(E * 3.1) * 0.3 + Math.sin(E * 4.7 + C) * 0.2) * j.max * 0.1 * R / 3, I = [$.p[R - 1][0] - Y[R - 1][0], $.p[R - 1][1] - Y[R - 1][1]], k = Y[R][0] + I[0] * v * m.couple - Math.sin(F) * T * 0.12 + U, q = Y[R][1] + I[1] * v * m.couple, J = h[R] * j.k * m.stiff / Math.max(0.35, P), K = g * m.damp * Math.sqrt(m.stiff) / Math.max(0.5, Math.sqrt(P)), W = $.v[R], ne = $.p[R];
            W[0] += (J * (k - ne[0]) - K * W[0]) * A, W[1] += (J * (q - ne[1]) - K * W[1]) * A, ne[0] += W[0] * A, ne[1] += W[1] * A;
          }
          $.p[0] = [...Y[0]];
        }
        for (let L = 0; L < 4; L++) {
          const E = [$.p[L][0] - Y[L][0], $.p[L][1] - Y[L][1]];
          H[L] = c(E, Math.max(0.5, j.max * m.reach * Math.max(1, P) * L / 3));
        }
      });
      for (const [j, Z] of Object.entries(d)) {
        const $ = this.hair[j], H = this.hairAnchor(Z.at, y), Y = Math.sin(this.time * 1.3 + Z.at[0] * 0.01) * 0.6 + Math.sin(this.time * 2.9 + Z.at[1] * 0.02) * 0.4, C = H[0] - Math.sin(F) * Z.hang + Y * Z.max * 0.12, L = H[1];
        $.p || ($.p = [C, L]);
        const E = Z.k / Math.max(0.35, P), R = Z.c / Math.max(0.5, Math.sqrt(P));
        for (let U = 0; U < x; U++)
          $.v[0] += (E * (C - $.p[0]) - R * $.v[0]) * A, $.v[1] += (E * (L - $.p[1]) - R * $.v[1]) * A, $.p[0] += $.v[0] * A, $.p[1] += $.v[1] * A;
        const T = [$.p[0] - H[0], $.p[1] - H[1]];
        p(T, Z.max * Math.max(1, P)), this.out[j] = T;
      }
      this.out.gain = 1;
      const G = this.out.strands;
      for (let j = 0; j < m.bind; j++) for (let Z = 1; Z < 4; Z++) {
        const $ = G.slice(0, l).map((H) => [...H[Z]]);
        for (let H = 0; H < l; H++) {
          const Y = $[Math.max(0, H - 1)], C = $[Math.min(l - 1, H + 1)];
          for (const L of [0, 1]) G[H][Z][L] = $[H][L] * 0.5 + (Y[L] + C[L]) * 0.25;
        }
      }
      for (const j of this.chains) {
        const Z = s(j.t, y, this.out, [0, 0]);
        j.st || (j.st = { th: [0, 0], w: [0, 0], pos: [...Z], vel: [0, 0], acc: [0, 0] });
        const $ = j.st, H = u, Y = [(Z[0] - $.pos[0]) / Math.max(w, 1e-3), (Z[1] - $.pos[1]) / Math.max(w, 1e-3)], C = 1 - Math.exp(-w * H.smooth), L = [(Y[0] - $.vel[0]) / Math.max(w, 1e-3), (Y[1] - $.vel[1]) / Math.max(w, 1e-3)];
        $.acc = [$.acc[0] + (L[0] - $.acc[0]) * C, $.acc[1] + (L[1] - $.acc[1]) * C], $.vel = [$.vel[0] + (Y[0] - $.vel[0]) * C, $.vel[1] + (Y[1] - $.vel[1]) * C], $.pos = [...Z];
        const E = [-j.dir[1], j.dir[0]], R = -($.acc[0] * E[0] + $.acc[1] * E[1]) / (j.L1 + j.L2) * H.inertia, T = (Math.sin(this.time * 0.9 + j.t.pivot[0]) * 0.6 + Math.sin(this.time * 0.37 + j.t.pivot[1]) * 0.4) * H.wind, U = -F * H.hang + T, I = 2 * Math.PI * H.freq / Math.sqrt(Math.max(0.4, P)), k = I * 1.35;
        for (let W = 0; W < x; W++) {
          const ne = -I * I * ($.th[0] - U) - 2 * H.zeta * I * $.w[0] + R;
          $.w[0] += ne * A, $.th[0] += $.w[0] * A;
          const se = -k * k * ($.th[1] - $.th[0]) - 2 * H.zeta * k * $.w[1] + R * 0.4 + ne * 0.5;
          $.w[1] += se * A, $.th[1] += $.w[1] * A;
        }
        $.th[0] = Math.max(-0.55, Math.min(H.max, $.th[0])), $.th[1] = Math.max(-0.55 * 1.4, Math.min(H.max * 1.4, $.th[1])), j.phi = [$.th[0], $.th[1]];
        const q = f(j.dir, $.th[0]), J = f(j.dir, $.th[1]), K = [Z[0] + q[0] * j.L1, Z[1] + q[1] * j.L1];
        j.pts = [[...Z], K, [K[0] + J[0] * j.L2, K[1] + J[1] * j.L2]], j.anchor = Z;
      }
      return this.time += w, this.out;
    }
  }
  return { Physics: b };
}
const Wn = (e, t) => e.reduce((n, o, r) => n + o * t[r], 0);
function Xo(e, t) {
  const n = t.length, o = Array.from({ length: n }, () => Array(n).fill(0));
  for (let a = 0; a < n; a++) for (let h = 0; h <= a; h++) {
    let v = e[a][h];
    for (let g = 0; g < h; g++) v -= o[a][g] * o[h][g];
    o[a][h] = a === h ? Math.sqrt(Math.max(1e-18, v)) : v / o[h][h];
  }
  const r = [], s = [];
  for (let a = 0; a < n; a++) r[a] = (t[a] - Wn(o[a].slice(0, a), r)) / o[a][a];
  for (let a = n - 1; a >= 0; a--) {
    let h = r[a];
    for (let v = a + 1; v < n; v++) h -= o[v][a] * s[v];
    s[a] = h / o[a][a];
  }
  return s;
}
function Co(e) {
  const t = e.map((r) => [...r]), n = t.length, o = t.map((r, s) => t.map((a, h) => +(s === h)));
  for (let r = 0; r < 100 * n * n; r++) {
    let s = 0, a = 1, h = 0;
    for (let c = 0; c < n; c++) for (let d = c + 1; d < n; d++) Math.abs(t[c][d]) > h && (h = Math.abs(t[c][d]), s = c, a = d);
    if (h < 1e-12) break;
    const v = 0.5 * Math.atan2(2 * t[s][a], t[a][a] - t[s][s]), g = Math.cos(v), m = Math.sin(v), l = t[s][s], u = t[a][a], f = t[s][a];
    for (let c = 0; c < n; c++) if (c !== s && c !== a) {
      const d = t[c][s], p = t[c][a];
      t[c][s] = t[s][c] = g * d - m * p, t[c][a] = t[a][c] = m * d + g * p;
    }
    t[s][s] = g * g * l - 2 * m * g * f + m * m * u, t[a][a] = m * m * l + 2 * m * g * f + g * g * u, t[s][a] = t[a][s] = 0;
    for (let c = 0; c < n; c++) {
      const d = o[c][s], p = o[c][a];
      o[c][s] = g * d - m * p, o[c][a] = m * d + g * p;
    }
  }
  return { values: t.map((r, s) => r[s]), vectors: o };
}
function Do(e, t, n, o = 1) {
  const r = e.map((l, u) => e.slice(u).reduce((f, c) => f + c, 0)), s = e.map((l, u) => e.map((f, c) => r[Math.max(u, c)] * l * f)), a = e.map((l, u) => t * r[u] * l), h = a.map(Math.sqrt), v = Co(s.map((l, u) => l.map((f, c) => f / h[u] / h[c]))), g = v.values.indexOf(Math.max(...v.values)), m = e.map((l, u) => e.map((f, c) => h[u] * h[c] * v.values.reduce((d, p, b) => d + v.vectors[u][b] * v.vectors[c][b] * 2 * n * Math.sqrt(p) * (b === g ? 1 : o), 0)));
  return { lengths: e, mass: r, coefficient: s, stiffness: a, damping: m, frequencies: v.values.map((l) => 1 / Math.sqrt(l) / (2 * Math.PI)).sort((l, u) => l - u), angles: e.map(() => 0), velocities: e.map(() => 0) };
}
function Xt(e, t = e.angles, n = e.velocities) {
  let o = e.stiffness.reduce((r, s, a) => r + s * (1 - Math.cos(t[a])), 0);
  for (let r = 0; r < t.length; r++) for (let s = 0; s < t.length; s++) o += 0.5 * e.coefficient[r][s] * Math.cos(t[r] - t[s]) * n[r] * n[s];
  return o;
}
function Po(e, t, n = 0, o = 1) {
  const r = e.angles, s = e.velocities, a = e.coefficient.map((m, l) => m.map((u, f) => u * Math.cos(r[l] - r[f]))), h = r.map((m, l) => Wn(a[l], s) + t * (-e.stiffness[l] * o * Math.sin(m) - n * e.mass[l] * e.lengths[l] * Math.cos(m) - e.coefficient[l].reduce((u, f, c) => u + f * Math.sin(m - r[c]) * s[c] * s[c], 0)));
  let v = Xo(a.map((m, l) => m.map((u, f) => u + t * e.damping[l][f])), h), g = r.map((m, l) => m + t * v[l]);
  if (n === 0 && o === 1) {
    const m = Xt(e), l = Xt(e, g, v.map(() => 0)), u = Xt(e, g, v);
    if (u > m)
      if (l > m)
        g = [...r], v = s.map((f) => f * 0.999);
      else {
        const f = Math.sqrt(Math.max(0, (m - l) / Math.max(1e-30, u - l)));
        v = v.map((c) => c * f);
      }
  }
  e.angles = g, e.velocities = v;
}
const Gn = Object.freeze({
  responseGain: 1,
  swing: 1,
  stiffness: 1,
  damping: 1,
  follow: 0.85,
  cohesion: 3,
  wind: 0.05,
  max: 20
}), qn = Object.freeze({ tierGain: 1, highModeDamping: 1 });
function Vo(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("Expected cloth tuning");
  for (const [t, n] of Object.entries(e)) {
    if (!Object.hasOwn(Gn, t) && !Object.hasOwn(qn, t)) throw new RangeError(`Unknown cloth tuning: ${t}`);
    if (typeof n != "number" || !Number.isFinite(n)) throw new RangeError(`${t}: expected a finite number`);
    if (["tierGain", "highModeDamping", "responseGain", "swing", "stiffness", "damping", "max"].includes(t) && n <= 0) throw new RangeError(`${t}: must be positive`);
    if (["follow", "wind"].includes(t) && (n < 0 || t === "follow" && n > 1)) throw new RangeError(`${t}: out of range`);
    if (t === "cohesion" && (!Number.isInteger(n) || n < 0 || n > 8)) throw new RangeError("cohesion: expected an integer from 0 to 8");
  }
}
function Sn(e, t) {
  const n = [0];
  for (let r = 1; r < e.length; r++)
    n.push(n[r - 1] + Math.hypot(e[r][0] - e[r - 1][0], e[r][1] - e[r - 1][1]));
  const o = n.at(-1);
  return Array.from({ length: t }, (r, s) => {
    const a = o * s / (t - 1);
    let h = 1;
    for (; h < e.length - 1 && n[h] < a; ) h++;
    const v = (a - n[h - 1]) / Math.max(1e-9, n[h] - n[h - 1]);
    return [0, 1].map((g) => e[h - 1][g] + (e[h][g] - e[h - 1][g]) * v);
  });
}
function Ho(e, t) {
  const { baseWeights: n, deformBase: o } = e, r = { bounceHz: 2.6, zeta: 0.25 }, s = t.legs ? 0.8 / ((Math.hypot(...t.legs.left.ankle.map((u, f) => u - t.legs.left.hip[f])) + Math.hypot(...t.legs.right.ankle.map((u, f) => u - t.legs.right.hip[f]))) / 2) : 1.6 / t.image.height, a = 0.8, h = (t.cloth ?? []).map((u) => {
    const f = Vn(u), c = f.custom ? f.cols : u.columns ?? 8, d = f.custom ? f.rows : u.rows ?? 5, p = Sn(u.waist, c), b = Sn(u.hem, c), i = new Float64Array(d * c * 2);
    for (let w = 0; w < d; w++) for (let x = 0; x < c; x++) {
      const A = w / (d - 1), F = (w * c + x) * 2;
      i[F] = p[x][0] + (b[x][0] - p[x][0]) * A, i[F + 1] = p[x][1] + (b[x][1] - p[x][1]) * A;
    }
    f.custom && i.set(f.rest);
    const y = Array.from({ length: c }, (w, x) => {
      const A = x * 2, F = ((d - 1) * c + x) * 2;
      return !f.custom && Math.hypot(i[F] - i[A], i[F + 1] - i[A + 1]) <= 1;
    });
    return {
      grid: f,
      pinned: y,
      pendulums: (
        /** @type {ReturnType<typeof pendulumSystem>[]} */
        []
      ),
      systemKey: null,
      c: u,
      gravity: 9.80665 / (u.scale === void 0 ? s : u.scale / 1e3),
      tuning: Object.fromEntries(Object.entries({ ...Gn, ...qn }).map(([w, x]) => [w, u[w] ?? x])),
      cols: c,
      rows: d,
      rest: i,
      top: f.custom ? f.top : p,
      weights: (f.custom ? f.top : p).map(([w, x]) => n(w, x, 0)),
      target: new Float64Array(i.length),
      previous: null,
      pivotVelocity: new Float64Array(c * 2),
      angle: new Float64Array(c),
      angularVelocity: new Float64Array(c),
      lowerAngle: new Float64Array(c),
      lowerAngularVelocity: new Float64Array(c),
      bounce: new Float64Array(c),
      bounceVelocity: new Float64Array(c),
      out: Float64Array.from(i),
      physicalOut: Float64Array.from(i),
      parent: null,
      parentLoc: null,
      meshes: []
    };
  }), v = Object.fromEntries(h.map((u) => [u.c.name, u]));
  function g(u, f, c) {
    const d = u.grid.custom || u.pinned.some(Boolean);
    let p = null;
    for (let b = 0; b < u.rows - 1; b++) for (let i = 0; i < u.cols - 1; i++) {
      const y = [(b * u.cols + i) * 2, (b * u.cols + i + 1) * 2, ((b + 1) * u.cols + i + 1) * 2, ((b + 1) * u.cols + i) * 2], [w, x, A, F, P, G, j, Z] = y.flatMap((C) => [u.rest[C], u.rest[C + 1]]);
      let $ = 0.5, H = 0.5;
      for (let C = 0; C < 10; C++) {
        const L = w * (1 - $) * (1 - H) + A * $ * (1 - H) + P * $ * H + j * (1 - $) * H - f, E = x * (1 - $) * (1 - H) + F * $ * (1 - H) + G * $ * H + Z * (1 - $) * H - c, R = (A - w) * (1 - H) + (P - j) * H, T = (F - x) * (1 - H) + (G - Z) * H, U = (j - w) * (1 - $) + (P - A) * $, I = (Z - x) * (1 - $) + (G - F) * $, k = R * I - T * U;
        if (Math.abs(k) < 1e-9) break;
        $ -= (L * I - E * U) / k, H -= (R * E - T * L) / k;
      }
      let Y = Math.max(0, -$, $ - 1) + Math.max(0, -H, H - 1);
      if (d) {
        const C = Math.max(0, Math.min(1, $)), L = Math.max(0, Math.min(1, H)), E = w * (1 - C) * (1 - L) + A * C * (1 - L) + P * C * L + j * (1 - C) * L, R = x * (1 - C) * (1 - L) + F * C * (1 - L) + G * C * L + Z * (1 - C) * L;
        Y = Math.hypot(E - f, R - c);
      }
      (!p || Y < p.miss) && (p = { q: y, s: $, t: H, miss: Y });
    }
    if (p.s = Math.min(d ? 1 : 4, Math.max(d ? 0 : -3, p.s)), p.t = Math.min(d ? 1 : 4, Math.max(d ? 0 : -3, p.t)), d) {
      const b = [0, 0];
      m(u.rest, p, b), p.offset = [f - b[0], c - b[1]];
    }
    return p;
  }
  function m(u, f, c) {
    const { q: d, s: p, t: b } = f, i = [(1 - p) * (1 - b), p * (1 - b), p * b, (1 - p) * b];
    c[0] = f.offset?.[0] ?? 0, c[1] = f.offset?.[1] ?? 0;
    for (let y = 0; y < 4; y++)
      c[0] += u[d[y]] * i[y], c[1] += u[d[y] + 1] * i[y];
    return c;
  }
  for (const u of h) u.c.parent && (u.parent = v[u.c.parent], u.parentLoc = u.top.map(([f, c]) => g(u.parent, f, c)));
  class l {
    constructor() {
      this.gain = 1, this.time = 0;
    }
    setTuning(f, c) {
      if (Vo(c), f !== null && !Object.hasOwn(v, f)) throw new RangeError(`Unknown cloth: ${f}`);
      for (const d of h) (f === null || d.c.name === f) && Object.assign(d.tuning, c);
    }
    /** Skin a layer mesh (rest/pos arrays in source px) to the named garment. */
    attach(f, c) {
      const d = v[f], p = [];
      for (let b = 0; b < c.rest.length; b += 2) p.push(g(d, c.rest[b], c.rest[b + 1]));
      d.meshes.push({ mesh: c, locs: p });
    }
    step(f, c, d) {
      if (c < 0) return;
      const p = Math.min(c, 0.05), b = Math.max(1, Math.ceil(p * 240)), i = p / b, y = [0, 0];
      for (const w of h) {
        const { cols: x, rows: A, rest: F, target: P, out: G, angle: j, angularVelocity: Z, lowerAngle: $, lowerAngularVelocity: H, bounce: Y, bounceVelocity: C } = w, { stiffness: L, damping: E, max: R, swing: T, follow: U, cohesion: I, wind: k, responseGain: q, tierGain: J, highModeDamping: K } = w.tuning, W = this.gain * (q ?? 1), ne = new Float64Array(x * 2), se = new Float64Array(x * 2), z = new Float64Array(x * 2);
        for (let O = 0; O < x; O++) {
          w.parent ? m(w.parent.physicalOut, w.parentLoc[O], y) : o(w.top[O][0], w.top[O][1], w.weights[O], f, d, y), ne[O * 2] = y[0], ne[O * 2 + 1] = y[1], w.parent && m(w.parent.out, w.parentLoc[O], y), se[O * 2] = y[0], se[O * 2 + 1] = y[1];
          for (let B = 0; B < 2; B++) {
            const V = O * 2 + B, D = w.previous && p > 0 ? (ne[V] - w.previous[V]) / p : 0;
            z[V] = p > 0 ? (D - w.pivotVelocity[V]) / p : 0, w.pivotVelocity[V] = D;
          }
          for (let B = 0; B < A; B++) {
            const V = (B * x + O) * 2;
            P[V] = F[V] + y[0] - w.top[O][0], P[V + 1] = F[V + 1] + y[1] - w.top[O][1];
          }
        }
        w.previous = ne;
        const re = T * Math.sqrt(L), M = 2 * Math.PI * r.bounceHz;
        if (w.grid.custom) {
          const O = `${re}:${E}:${K}`;
          if (w.systemKey !== O) {
            const ee = w.pendulums;
            w.pendulums = w.grid.lengths.map((Q, ae) => {
              const te = w.grid.joints[ae], oe = Do(te.slice(1).map((le, he) => (le - te[he]) * Q * a), w.gravity * re ** 2, r.zeta * E, K);
              return ee[ae] && (oe.angles = ee[ae].angles, oe.velocities = ee[ae].velocities), oe;
            }), w.systemKey = O;
          }
          const B = Math.max(...w.pendulums.flatMap((ee) => ee.frequencies)), V = Math.max(b, Math.ceil(p * B * 32)), D = p / V;
          for (let ee = 0; ee < V; ee++) {
            const Q = this.time + (ee + 1) * D, ae = (Math.sin(Q * 1.1) * 0.6 + Math.sin(Q * 2.3) * 0.4) * R * k;
            for (let te = 0; te < x; te++) {
              const oe = z[te * 2 + 1], le = Math.max(w.gravity * 0.1, w.gravity - oe), he = Math.max(-8 * w.gravity, Math.min(8 * w.gravity, z[te * 2])) - le * ae / w.grid.lengths[te];
              Po(w.pendulums[te], D, he, le / w.gravity), C[te] += (-(M ** 2) * Y[te] - 2 * M * C[te] - oe * 0.15) * D, Y[te] += C[te] * D;
            }
          }
          for (let ee = 0; p > 0 && ee < I; ee++) for (const Q of ["angles", "velocities"]) {
            const ae = w.pendulums.map((te) => [...te[Q]]);
            w.pendulums.forEach((te, oe) => {
              te[Q] = ae[oe].map((le, he) => 0.5 * le + 0.25 * (ae[Math.max(0, oe - 1)][he] + ae[Math.min(x - 1, oe + 1)][he]));
            });
          }
          const X = (ee, Q, ae, te = 1) => {
            for (let oe = 0; oe < x; oe++) {
              const le = w.grid.joints[oe], he = w.grid.seams[oe], _ = w.grid.lengths[oe], N = R * 0.1 * Math.tanh(Y[oe] * ae / (R * 0.1)), ie = 2 * Math.asin(Math.min(0.95, (R - Math.abs(N)) / (2 * _))), we = w.pendulums[oe].angles[0], ue = w.pendulums[oe].angles.map((me) => {
                const pe = te === 1 ? me : we + (me - we) * te;
                return ie * Math.tanh(pe * ae / ie);
              }), fe = [Array.from(Q.slice(oe * 2, oe * 2 + 2))];
              for (let me = 0; me < ue.length; me++) {
                const pe = tt(he, le[me]), ye = tt(he, le[me + 1]), $e = ye[0] - pe[0], Ee = ye[1] - pe[1], ce = ue[me];
                fe.push([fe[me][0] + $e * Math.cos(ce) + Ee * Math.sin(ce), fe[me][1] - $e * Math.sin(ce) + Ee * Math.cos(ce)]);
              }
              for (let me = 0; me < A; me++) {
                const pe = w.grid.fractions[oe][me];
                let ye = 0;
                for (; ye < ue.length - 1 && pe > le[ye + 1] + 1e-9; ) ye++;
                const $e = tt(he, le[ye]), Ee = tt(he, pe), ce = (pe - le[ye]) / (le[ye + 1] - le[ye]), Se = ue[ye] * (1 - 0.1 * (1 - U) * (1 - ce)), Ue = Ee[0] - $e[0], He = Ee[1] - $e[1], Ze = (me * x + oe) * 2;
                ee[Ze] = fe[ye][0] + Ue * Math.cos(Se) + He * Math.sin(Se), ee[Ze + 1] = fe[ye][1] - Ue * Math.sin(Se) + He * Math.cos(Se) + N * pe;
              }
            }
          };
          X(w.physicalOut, ne, 1), X(G, se, W, J);
          continue;
        }
        for (let O = 0; O < b; O++) {
          const B = this.time + (O + 1) * i, V = (Math.sin(B * 1.1) * 0.6 + Math.sin(B * 2.3) * 0.4) * R * k;
          for (let D = 0; D < x; D++) {
            if (w.pinned[D]) continue;
            const X = D * 2, ee = ((A - 1) * x + D) * 2, Q = Math.max(1, Math.hypot(F[ee] - F[X], F[ee + 1] - F[X + 1])), ae = Math.max(w.gravity * 0.1, w.gravity - z[X + 1]), te = a * Q / 2, oe = ae / te * re * re, le = Math.sqrt(oe), he = r.zeta * E, _ = le * Math.sqrt(2 - Math.SQRT2), N = le * Math.sqrt(2 + Math.SQRT2), ie = 2 * he * _ * N / (_ + N), we = 2 * he / (_ + N), ue = j[D] - $[D], fe = Math.cos(ue), me = Math.sin(ue), pe = Z[D], ye = H[D], Ee = (Math.max(-8 * w.gravity, Math.min(8 * w.gravity, z[X])) - ae * V / Q) / te, ce = ie * (2 * pe + fe * ye) + we * 2 * oe * pe, Se = ie * (fe * pe + ye) + we * oe * ye, Ue = -2 * oe * Math.sin(j[D]) - me * ye * ye - 2 * Ee * Math.cos(j[D]) - ce, He = -oe * Math.sin($[D]) + me * pe * pe - Ee * Math.cos($[D]) - Se, Ze = 2 - fe * fe;
            Z[D] += (Ue - fe * He) / Ze * i, H[D] += (2 * He - fe * Ue) / Ze * i, j[D] += Z[D] * i, $[D] += H[D] * i, C[D] += (-M * M * Y[D] - 2 * M * C[D] - z[X + 1] * 0.15) * i, Y[D] += C[D] * i;
          }
        }
        for (let O = 0; p > 0 && O < I; O++) for (const B of [j, Z, $, H]) {
          const V = B.slice();
          for (let D = 0; D < x; D++) B[D] = w.pinned[D] ? 0 : V[D] * 0.5 + (V[Math.max(0, D - 1)] + V[Math.min(x - 1, D + 1)]) * 0.25;
        }
        const S = (O, B, V) => {
          for (let D = 0; D < x; D++) {
            const X = D * 2, ee = ((A - 1) * x + D) * 2;
            if (w.pinned[D]) {
              for (let ue = 0; ue < A; ue++) {
                const fe = (ue * x + D) * 2;
                O[fe] = F[fe] + B[X] - F[X], O[fe + 1] = F[fe + 1] + B[X + 1] - F[X + 1];
              }
              continue;
            }
            const Q = Math.max(1, Math.hypot(F[ee] - F[X], F[ee + 1] - F[X + 1])), ae = R * 0.1 * Math.tanh(Y[D] * V / (R * 0.1)), te = 2 * Math.asin(Math.min(0.95, (R - Math.abs(ae)) / (2 * Q))), oe = te * Math.tanh(j[D] * V / te), le = te * Math.tanh($[D] * V / te), he = 0.1 * (1 - U), _ = (F[ee] - F[X]) / 2, N = (F[ee + 1] - F[X + 1]) / 2, ie = B[X] + _ * Math.cos(oe) + N * Math.sin(oe), we = B[X + 1] - _ * Math.sin(oe) + N * Math.cos(oe);
            for (let ue = 0; ue < A; ue++) {
              const fe = ue / (A - 1), me = (ue * x + D) * 2, pe = fe <= 0.5, ye = pe ? fe * 2 : (fe - 0.5) * 2, $e = (pe ? oe : le) * (1 - he + he * ye), Ee = Math.cos($e), ce = Math.sin($e), Se = _ * ye, Ue = N * ye;
              O[me] = (pe ? B[X] : ie) + Se * Ee + Ue * ce, O[me + 1] = (pe ? B[X + 1] : we) - Se * ce + Ue * Ee + ae * fe;
            }
          }
        };
        S(w.physicalOut, ne, 1), S(G, se, W);
      }
      this.time += p;
    }
    deform() {
      const f = [0, 0];
      for (const c of h) for (const { mesh: d, locs: p } of c.meshes)
        for (let b = 0; b < p.length; b++)
          m(c.out, p[b], f), d.pos[b * 2] = f[0], d.pos[b * 2 + 1] = f[1];
    }
    /** Grid nodes per garment, for debug overlays. */
    get grids() {
      return h.map((f) => ({ name: f.c.name, cols: f.cols, rows: f.rows, nodes: f.out }));
    }
  }
  return { Cloth: l, garments: h };
}
const Zo = /* @__PURE__ */ new Set(["mouth_a", "mouth_a_half", "mouth_i", "mouth_o", "mouth_e", "mouth_u"]);
function Wo(e, t) {
  const { baseWeights: n, deformBase: o, MOUTH: r } = e, s = (x, A, F) => {
    const P = Math.min(1, Math.max(0, (F - x) / (A - x)));
    return P * P * (3 - 2 * P);
  }, a = t.mouth.area, h = {
    a: { sprite: "mouth_a", ref: 0.9, width: 1 },
    aHalf: { sprite: "mouth_a_half", ref: 0.55, width: 1 },
    i: { sprite: "mouth_i", ref: 0.55, width: 1 },
    e: { sprite: "mouth_a_half", ref: 0.65, width: 1.06 },
    o: { sprite: "mouth_o", ref: 0.75, width: 1 },
    u: { sprite: "mouth_o", ref: 0.75, width: 0.78 }
  }, v = 0.16, g = {
    angry: "mouth_angry",
    sad: "mouth_sad",
    smile: "mouth_smile",
    shy: "mouth_shy",
    halfLidded: "mouth_half_lidded"
  };
  function m(x, A) {
    const P = (Z, $, H) => Z >= $ - (A ? 0.07 : 0) && Z < H + (A ? 0.07 : 0), G = [["i", -9, -0.55], ["e", -0.55, -0.2], ["a", -0.2, 0.35], ["o", 0.35, 0.75], ["u", 0.75, 9]], j = A && G.find((Z) => Z[0] === A || A === "aHalf" && Z[0] === "a");
    return j && P(x, j[1], j[2]) ? j[0] : G.find((Z) => x >= Z[1] && x < Z[2])[0];
  }
  const l = 0.75, u = 0.3, f = 0.06, c = {
    sad: "eyes_sad",
    surprise: "eyes_surprise",
    angry: "eyes_angry",
    shy: "eyes_shy",
    halfLidded: "eyes_half_lidded"
  };
  function d(x, A, F = null) {
    return F && x >= u ? F : x >= l ? null : x < u ? A >= 0.5 ? "eyes_smile" : "eyes_closed" : "eyes_half";
  }
  function p(x, A, F = null) {
    if (x < v) return null;
    const P = m(A, F);
    return P === "a" ? x >= 0.6 ? "a" : "aHalf" : P;
  }
  function b(x) {
    return r.cy + (x - r.cx) * Math.tan(r.angle);
  }
  function i() {
    return a.cx;
  }
  function y(x, A) {
    const F = Math.cos(-a.angle), P = Math.sin(-a.angle), G = x - a.cx, j = A - a.cy, Z = (G * F - j * P) / a.rx, $ = (G * P + j * F) / a.ry;
    return 1 - s(0.55, 0.95, Math.hypot(Z, $));
  }
  function w(x, A, F, P, G) {
    const j = /* @__PURE__ */ Object.create(null), Z = (k) => /^eyes_(closed|smile)(?:_[01])?$/.test(k), $ = (k) => Z(k) ? 1 : k.startsWith("eyes_") ? 0 : Zo.has(k) ? 3 : 2, H = Object.entries(A.layers).sort((k, q) => $(k[0]) - $(q[0]));
    for (const [k, q] of H) {
      const J = P(q, t.mesh.spriteCell, G(F[k]), F[k].width), K = [], W = [];
      for (let z = 0; z < J.rest.length / 2; z++) {
        const re = J.rest[z * 2], M = J.rest[z * 2 + 1];
        K.push(n(re, M, 0)), W.push(k.startsWith("mouth") ? y(re, M) : 0);
      }
      const ne = /^eyes_(wide|quarter|half|angry|sad|eighth|three|five|seven)_[01]$/.test(k) ? Number(k.slice(-1)) : void 0, se = x.addLayer(k, F[k], J, { color: [0.4, 1, 0.8, 0.6], halfEye: ne });
      se.visible = !1, j[k] = { mesh: J, W: K, inner: W, layer: se };
    }
    const Y = [0, 1].map((k) => !!(j[`eyes_closed_${k}`] && j[`eyes_half_${k}`])), C = { ...h };
    j.mouth_e && (C.e = { sprite: "mouth_e", ref: 0.65, width: 1 }), j.mouth_u && (C.u = { sprite: "mouth_u", ref: 0.75, width: 1 });
    const L = Object.values(C).some((k) => j[k.sprite]), E = (k, q) => (k === "eyes_smile" && !j[`eyes_smile_${q}`] && (k = "eyes_closed"), k === "open" || j[`${k}_${q}`] ? k : "open"), R = [0, 0];
    let T = null;
    const U = [0, 1].map(() => ({ cur: "open", prev: "open", t: 1 }));
    function I(k, q, J, K, W = 1) {
      const ne = k.mesh.rest, se = k.mesh.pos;
      for (let z = 0; z < k.W.length; z++) {
        let re = ne[z * 2], M = ne[z * 2 + 1];
        const S = k.inner[z];
        if (S > 0) {
          const O = b(re);
          M = O + (M - O) * (1 + (K - 1) * S), re = i() + (re - i()) * (1 + (W - 1) * S);
        }
        o(re, M, k.W[z], q, J, R), se[z * 2] = R[0], se[z * 2 + 1] = R[1];
      }
    }
    return {
      /**
       * Show / hide and deform the sprites for this frame.
       * Returns which eyes are covered by a sprite, so the layered eye parts can be hidden, and
       * whether a drawing shows the mouth, so the shader mouth can be left out.
       * @param {string | { eyes?: string | null, blink?: boolean, mouth?: string | null } | null} mood
       * Built-in mood or explicit sprite names for a custom expression.
       */
      update(k, q, J = 1 / 60, K = null) {
        for (const D of Object.values(j)) D.layer.visible = !1;
        const W = typeof K == "string" ? { eyes: c[K], mouth: g[K] } : K, ne = [!1, !1];
        [
          [k.eyeROpen, k.eyeSmile],
          [k.eyeLOpen, k.eyeSmileL ?? k.eyeSmile]
        ].forEach(([D, X], ee) => {
          const Q = U[ee], ae = W?.eyes && j[`${W.eyes}_${ee}`] ? W.eyes : null, te = j['eyes_eighth_'+ee] ? (ae && D>=.625 ? ae :
            [X>.5?'eyes_smile':'eyes_closed','eyes_eighth','eyes_quarter','eyes_three','eyes_half','eyes_five','eyes_wide','eyes_seven','open'][Math.round(8*Math.max(0,Math.min(1,D)))]) : j['eyes_quarter_'+ee] ? (D<.13?(X>.5?'eyes_smile':'eyes_closed'):D<.38?'eyes_quarter':D<.63?'eyes_half':ae|| (D<.88?'eyes_wide':'open')) : E((ae && W.blink === !1 ? ae : d(D, X, ae)) ?? "open", ee);
          te !== Q.cur && (Q.prev = Q.cur, Q.cur = te, Q.t = 0), Q.t = j['eyes_quarter_'+ee] ? ((Q.cur==='open'||Q.prev==='open')&&[Q.cur,Q.prev].some(v=>v==='eyes_sad'||v==='eyes_angry')?Math.min(1,Q.t+J/.108):1) : J > 0 ? Math.min(1, Q.t + J / f) : 1;
          const oe = s(0, 1, Q.t), le = (_, N) => {
            if (_ === "open" || N <= 1e-3) return;
            const ie = j[`${_}_${ee}`];
            ie && (ie.layer.visible = !0, ie.layer.alpha = N, I(ie, k, q, 1));
          }, he = (_) => _ === "open" ? -1 : Z(_) ? 1 : 0;
          Q.t >= 1 ? le(Q.cur, 1) : he(Q.cur) > he(Q.prev) ? (le(Q.prev, 1), le(Q.cur, oe)) : (le(Q.cur, 1), le(Q.prev, 1 - oe)), ne[ee] = Q.cur !== "open" && oe >= 0.999;
        });
        const z = p(k.mouthOpen, k.mouthForm, T);
        T = z;
        const re = z && C[z], M = re && (j['mouth_'+z]||j[re.sprite]), S = W?.mouth && j[W.mouth], O = !!(S && (!M || k.mouthOpen < v + 0.04));
        if (O && (S.layer.visible = !0, S.layer.alpha = 1, I(S, k, q, 1)), M && !(O && M === S)) {
          M.layer.visible = !0, M.layer.alpha = s(v, v + 0.04, k.mouthOpen);
          const D = Math.min(1.1, Math.max(0.5, k.mouthOpen / re.ref));
          I(M, k, q, D, re.width);
        }
        return { eyes: ne, mouth: z, mouthDrawn: O && !(K === "angry" || K === "sad") || L && (!re || !!M) };
      },
      /** Whether each eye has the closed and half-closed drawings, so the layered eye stays open. */
      eyesDrawn: Y
    };
  }
  return { createSprites: w, mouthShape: p, eyeSprite: d };
}
const On = {
  angry: "angry",
  angryTalk: "angry",
  sad: "sad",
  sadTalk: "sad",
  surprise: "surprise",
  surprisedTalk: "surprise"
}, Tn = {
  halfLidded: "halfLidded",
  jito: "halfLidded",
  shy: "shy",
  smile: "smile",
  happyTalk: "smile"
};
function Go(e, t) {
  return e && e !== "neutral" ? On[e] ?? null : (t && On[t]) ?? null;
}
function qo(e, t, n) {
  if (e) return { eyes: e.eyes, blink: e.blink, mouth: e.mouth };
  const o = t && t !== "neutral" ? t : n;
  return Object.hasOwn(Tn, o) ? Tn[o] : Go(t, n);
}
function Jo(e, t, n, o = 6) {
  let r = t, s = n, a = -1, h = -1;
  for (let m = 0; m < n; m++) {
    const l = m * t;
    for (let u = 0; u < t; u++)
      e[l + u] > 3 && (u < r && (r = u), u > a && (a = u), m < s && (s = m), m > h && (h = m));
  }
  if (a < 0) return null;
  const v = Math.max(0, r - o), g = Math.max(0, s - o);
  return [v, g, Math.min(t, a + 1 + o) - v, Math.min(n, h + 1 + o) - g];
}
function Ko(e, t, n, o, r, s, a = 16, h, v, g) {
  const m = /* @__PURE__ */ new Map();
  for (const l of t.overlays) {
    const u = n[l.name];
    if (h !== void 0 && u.width !== h || v !== void 0 && u.height !== v)
      throw new Error(`overlay ${l.name}: image size does not match base.png`);
    const f = r(u), c = Jo(f, u.width, u.height);
    if (!c) continue;
    const [d, p, b, i] = c, y = new Uint8Array(b * i);
    for (let F = 0; F < i; F++) y.set(f.subarray((p + F) * u.width + d, (p + F) * u.width + d + b), F * b);
    const w = o(c, a, y, b), x = [];
    for (let F = 0; F < w.rest.length; F += 2) {
      const P = s(w.rest[F], w.rest[F + 1], 0);
      x.push({ ...P, brow: 0, jaw: 0 });
    }
    const A = e.addLayer(`overlay_${l.name}`, g(u, c), w);
    A.visible = !1, m.set(l.name, { mesh: w, weights: x, layer: A });
  }
  return {
    /** Shows the named overlays and hides the rest. Unknown names are ignored. */
    set(l) {
      const u = new Set(l);
      for (const [f, c] of m) c.layer.visible = u.has(f);
    },
    update(l, u, f, c) {
      for (const { mesh: d, weights: p, layer: b } of m.values())
        if (b.visible)
          for (let i = 0; i < p.length; i++)
            f(d.rest[i * 2], d.rest[i * 2 + 1], p[i], l, u, c), d.pos[i * 2] = c[0], d.pos[i * 2 + 1] = c[1];
    }
  };
}
function un(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError("lipSync: expected an object");
  const t = e, n = {};
  for (const o of ["granularity", "openness", "closeSpeed"]) {
    const r = t[o];
    if (r !== void 0) {
      if (typeof r != "number" || !Number.isFinite(r) || r < 0 || r > 1)
        throw new RangeError(`lipSync.${o}: expected 0–1`);
      n[o] = r;
    }
  }
  if (t.preset !== void 0) {
    if (!["calm", "default", "lively", "subtle", "big", "custom"].includes(t.preset))
      throw new RangeError("lipSync.preset: expected calm, default, lively, subtle, big or custom");
    n.preset = t.preset;
  }
  return n;
}
function kn(e = {}, t = {
  granularity: 0.5,
  openness: 0.5,
  closeSpeed: 0.5
}) {
  const n = un(e);
  return {
    granularity: n.granularity ?? t.granularity,
    openness: n.openness ?? t.openness,
    closeSpeed: n.closeSpeed ?? t.closeSpeed
  };
}
const We = (e, t, n, o) => e === 0.5 ? n : e < 0.5 ? t + (n - t) * e * 2 : n + (o - n) * (e - 0.5) * 2;
function Rn(e) {
  return {
    arm: We(e.granularity, 0.2, 0.6, 0.9),
    trigger: We(e.granularity, 0.65, 0.8, 0.95),
    relax: We(e.granularity, 1.5, 5, 12),
    range: We(e.granularity, 0.7, 0.3, 0.05),
    risePower: We(e.granularity, 0.05, 0.3, 0.8),
    openness: We(e.openness, 0.55, 1, 1.25),
    audioRelease: We(e.closeSpeed, 6, 32, 45),
    kanaRelease: We(e.closeSpeed, 6, 22, 45)
  };
}
const Qo = /* @__PURE__ */ new Set([
  "angleX",
  "angleY",
  "angleZ",
  "bodyAngleX",
  "bodyAngleZ",
  "armAngle",
  "handAngle",
  "gazeX",
  "gazeY"
]), fn = {
  nod: {
    label: "Nod",
    dur: 1.7,
    tracks: {
      angleY: [[0, 0], [0.32, -13], [0.62, 2], [0.95, -9], [1.3, 1], [1.7, 0]],
      angleZ: [[0, 0], [0.4, -2], [1, -1], [1.7, 0]],
      bodyAngleX: [[0, 0], [0.5, -1.5], [1.7, 0]],
      eyeSmile: [[0, 0], [0.3, 0.45], [1.3, 0.45], [1.7, 0]],
      eyeOpen: [[0, 1], [0.3, 0.72], [1.3, 0.72], [1.7, 1]],
      mouthOpen: [[0, 0], [0.3, 0.12], [1.3, 0.12], [1.7, 0]],
      mouthForm: [[0, 0], [0.3, -0.6], [1.7, -0.3]]
    }
  },
  tilt: {
    label: "Head tilt",
    dur: 2.6,
    tracks: {
      angleZ: [[0, 0], [0.55, 17], [2, 15], [2.6, 0]],
      angleX: [[0, 0], [0.6, 8], [2, 7], [2.6, 0]],
      angleY: [[0, 0], [0.6, 4], [2.6, 0]],
      bodyAngleZ: [[0, 0], [0.8, 3], [2, 3], [2.6, 0]],
      gazeX: [[0, 0], [0.4, 0.5], [2.1, 0.4], [2.6, 0]],
      gazeY: [[0, 0], [0.4, 0.35], [2.1, 0.3], [2.6, 0]],
      browAngle: [[0, 0], [0.5, -0.7], [2.1, -0.6], [2.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [2.1, 0.3], [2.6, 0]]
      // closed mouth: a barely open round mouth read as a squashed blob
    }
  },
  think: {
    label: "Thinking",
    dur: 3.6,
    tracks: {
      angleX: [[0, 0], [0.7, -11], [3, -9], [3.6, 0]],
      angleY: [[0, 0], [0.7, 9], [3, 8], [3.6, 0]],
      angleZ: [[0, 0], [0.8, 6], [3, 5], [3.6, 0]],
      gazeX: [[0, 0], [0.35, -0.8], [3.1, -0.7], [3.6, 0]],
      gazeY: [[0, 0], [0.35, 0.7], [3.1, 0.6], [3.6, 0]],
      handAngle: [[0, 0], [0.6, 3], [3, 3], [3.6, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.3, 0],
        [2.45, 1],
        [2.6, 0],
        [3.6, 0]
      ],
      browY: [[0, 0], [0.6, 0.25], [3, 0.2], [3.6, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3, -0.3], [3.6, 0]],
      mouthForm: [[0, 0], [0.6, 0.4], [3.6, 0]]
    }
  },
  giggle: {
    label: "Chuckle",
    dur: 2.2,
    tracks: {
      eyeOpen: [[0, 1], [0.2, 0], [1.8, 0], [2.2, 1]],
      eyeSmile: [[0, 0], [0.2, 1], [1.8, 1], [2.2, 0]],
      mouthOpen: [[0, 0], [0.2, 0.5], [0.45, 0.32], [0.7, 0.55], [0.95, 0.34], [1.2, 0.5], [1.8, 0.3], [2.1, 0]],
      mouthForm: [[0, 0], [0.2, -0.8], [2.2, -0.2]],
      blush: [[0, 0], [0.3, 0.7], [1.8, 0.7], [2.2, 0.1]],
      angleY: [[0, 0], [0.2, -5], [0.45, -1], [0.7, -6], [0.95, -2], [1.2, -5], [1.6, -2], [2.2, 0]],
      angleZ: [[0, 0], [0.3, -6], [1.8, -5], [2.2, 0]],
      bodyAngleZ: [[0, 0], [0.25, 2], [0.5, -1], [0.75, 2], [1, -1], [1.3, 1.5], [2.2, 0]],
      browY: [[0, 0], [0.3, 0.3], [1.8, 0.3], [2.2, 0]]
    }
  },
  surprise: {
    label: "Surprise",
    dur: 2,
    tracks: {
      angleY: [[0, 0], [0.12, 10], [0.5, 6], [1.5, 5], [2, 0]],
      angleX: [[0, 0], [0.12, -4], [2, 0]],
      bodyAngleX: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]],
      eyeOpen: [[0, 1], [0.1, 1.25], [1.5, 1.2], [2, 1]],
      browY: [[0, 0], [0.1, 1], [1.5, 0.9], [2, 0]],
      mouthOpen: [[0, 0], [0.12, 0.6], [1.4, 0.45], [2, 0]],
      mouthForm: [[0, 0], [0.12, 0.6], [1.5, 0.55], [2, 0]],
      // o
      armAngle: [[0, 0], [0.15, -4], [1.5, -3], [2, 0]]
    }
  },
  shy: {
    label: "Shy",
    dur: 3.2,
    tracks: {
      angleX: [[0, 0], [0.6, 14], [2.6, 12], [3.2, 0]],
      angleY: [[0, 0], [0.6, -9], [2.6, -8], [3.2, 0]],
      angleZ: [[0, 0], [0.7, -8], [2.6, -7], [3.2, 0]],
      gazeX: [[0, 0], [0.3, 0.8], [1.6, 0.8], [1.9, -0.3], [2.2, 0.8], [2.8, 0.6], [3.2, 0]],
      gazeY: [[0, 0], [0.3, -0.5], [2.8, -0.4], [3.2, 0]],
      eyeOpen: [[0, 1], [0.5, 0.75], [2.7, 0.75], [3.2, 1]],
      eyeSmile: [[0, 0], [0.5, 0.5], [2.7, 0.5], [3.2, 0]],
      blush: [[0, 0], [0.8, 1], [2.7, 1], [3.2, 0]],
      browAngle: [[0, 0], [0.5, -0.6], [2.7, -0.5], [3.2, 0]],
      mouthForm: [[0, 0], [0.5, -0.4], [3.2, 0]],
      handAngle: [[0, 0], [0.8, 4], [2.6, 4], [3.2, 0]]
    }
  },
  no: {
    label: "Shake head",
    dur: 1.9,
    tracks: {
      angleX: [[0, 0], [0.2, 13], [0.45, -13], [0.7, 12], [0.95, -10], [1.2, 5], [1.5, 0]],
      angleY: [[0, 0], [0.2, -3], [1.3, -3], [1.9, 0]],
      bodyAngleX: [[0, 0], [0.3, 1.5], [0.6, -1.5], [0.9, 1], [1.3, 0]],
      eyeOpen: [[0, 1], [0.15, 0], [1.4, 0], [1.9, 1]],
      eyeSmile: [[0, 0], [0.15, 1], [1.4, 1], [1.9, 0]],
      // closed mouth while shaking the head
      browAngle: [[0, 0], [0.2, -0.5], [1.4, -0.5], [1.9, 0]]
    }
  },
  wink: {
    label: "Wink",
    dur: 2,
    tracks: {
      angleZ: [[0, 0], [0.35, -13], [1.5, -12], [2, 0]],
      angleX: [[0, 0], [0.35, 9], [1.5, 8], [2, 0]],
      bodyAngleZ: [[0, 0], [0.5, -2], [1.5, -2], [2, 0]],
      eyeOpenL: [[0, 1], [0.25, 1], [0.4, 0], [1.4, 0], [1.6, 1]],
      eyeSmileL: [[0, 0], [0.3, 1], [1.5, 1], [1.7, 0]],
      mouthOpen: [[0, 0], [2, 0]],
      // wink with a closed smile
      mouthForm: [[0, 0], [0.35, -0.8], [2, 0]],
      blush: [[0, 0], [0.4, 0.5], [1.6, 0.5], [2, 0]]
    }
  },
  greet: {
    label: "Greeting",
    dur: 2.6,
    tracks: {
      angleY: [[0, 0], [0.7, -18], [1.2, -17], [1.9, 2], [2.6, 0]],
      bodyAngleX: [[0, 0], [0.8, 2], [1.8, 0]],
      bodyAngleZ: [[0, 0], [0.8, 1.5], [2, 0]],
      armAngle: [[0, 0], [0.8, 3], [2, 0]],
      eyeOpen: [[0, 1], [0.5, 0], [1.4, 0], [1.8, 1]],
      eyeSmile: [[0, 0], [0.5, 1], [1.6, 1], [2.3, 0.4], [2.6, 0]],
      mouthOpen: [[0, 0], [1.6, 0], [1.8, 0.3], [2.3, 0.2], [2.6, 0]],
      mouthForm: [[0, 0], [1.6, -0.8], [2.6, -0.3]],
      blush: [[0, 0], [1.6, 0.3], [2.6, 0]]
    }
  }
}, mn = {
  lookAround: {
    label: "Look around",
    dur: 5.2,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.25, -0.85], [1.5, -0.8], [1.8, 0.1], [2.1, 0.85], [3.4, 0.8], [3.7, 0], [5.2, 0]],
      gazeY: [[0, 0], [0.25, 0.15], [1.8, 0.25], [2.1, 0.1], [3.7, 0], [5.2, 0]],
      angleX: [[0, 0], [0.7, -20], [1.6, -18], [2.5, 19], [3.5, 17], [4.4, 0], [5.2, 0]],
      angleY: [[0, 0], [0.7, 3], [1.8, 5], [2.5, 3], [4.4, 0]],
      angleZ: [[0, 0], [0.8, 4], [1.8, 0], [2.6, -4], [4.4, 0]],
      bodyAngleX: [[0, 0], [1, -4], [2.8, 4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [1, 1.5], [2.8, -1.5], [4.6, 0]],
      handAngle: [[0, 0], [1, -2], [2.8, 2], [4.6, 0]],
      browY: [[0, 0], [0.5, 0.35], [3.6, 0.3], [4.4, 0]],
      // curious: a quick inhale, held while looking, let out at the end
      breath: [[0, 0.2], [0.6, 0.85], [3.6, 0.7], [4.6, 0], [5.2, 0.1]]
    }
  },
  glance: {
    label: "Side glance",
    dur: 4.6,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.18, 0.9], [2.6, 0.85], [2.9, 0.15], [3.2, 0], [4.6, 0]],
      gazeY: [[0, 0], [0.18, 0.4], [2.6, 0.35], [3.2, 0]],
      angleX: [[0, 0], [0.6, 13], [2.6, 11], [3.6, 0]],
      angleY: [[0, 0], [0.6, 6], [2.6, 5], [3.6, 0]],
      angleZ: [[0, 0], [0.7, -5], [2.6, -4], [3.6, 0]],
      bodyAngleX: [[0, 0], [1, 2.5], [2.8, 2], [4, 0]],
      eyeOpen: [[0, 1], [0.3, 1.06], [2.5, 1.05], [2.8, 0.85], [3.4, 1]],
      browY: [[0, 0], [0.4, 0.4], [2.5, 0.35], [3.4, 0]],
      browAngle: [[0, 0], [0.4, -0.2], [2.5, -0.2], [3.4, 0]],
      breath: [[0, 0], [0.5, 0.6], [2.6, 0.55], [3.8, 0], [4.6, 0.3]]
    }
  },
  sway: {
    label: "Sway",
    dur: 7,
    idle: !0,
    tracks: {
      bodyAngleZ: [[0, 0], [1.6, 6], [3.4, -6], [5.2, 5], [7, 0]],
      bodyAngleX: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2.5], [7, 0]],
      angleZ: [[0, 0], [1.8, -10], [3.6, 10], [5.4, -8], [7, 0]],
      angleX: [[0, 0], [1.8, 6], [3.6, -6], [5.4, 5], [7, 0]],
      angleY: [[0, 0], [0.9, 3], [1.8, 0], [2.7, 3], [3.6, 0], [4.5, 3], [5.4, 0], [7, 0]],
      armAngle: [[0, 0], [1.6, 3], [3.4, -3], [5.2, 2], [7, 0]],
      handAngle: [[0, 0], [1.8, -4], [3.6, 4], [5.4, -3], [7, 0]],
      gazeX: [[0, 0], [1.8, -0.3], [3.6, 0.3], [5.4, -0.2], [7, 0]],
      eyeOpen: [[0, 1], [0.8, 0.82], [6.2, 0.82], [7, 1]],
      eyeSmile: [[0, 0], [0.8, 0.35], [6.2, 0.35], [7, 0]],
      // slow, even breaths in time with the sway
      breath: [[0, 0], [0.9, 1], [1.8, 0], [2.7, 1], [3.6, 0], [4.5, 1], [5.4, 0], [6.3, 0.8], [7, 0]]
    }
  },
  sigh: {
    label: "Sigh",
    dur: 5.6,
    idle: !0,
    tracks: {
      breath: [[0, 0], [1.3, 1.25], [1.9, 1.25], [3.6, 0], [5.6, 0]],
      angleY: [[0, 0], [1.3, 9], [1.9, 9], [3.3, -9], [4.6, -6], [5.6, 0]],
      angleZ: [[0, 0], [1.3, -3], [3.3, 5], [5.6, 0]],
      bodyAngleX: [[0, 0], [1.3, -2.5], [3.3, 2.5], [5.6, 0]],
      bodyAngleZ: [[0, 0], [1.9, 1], [3.3, -1.5], [5.6, 0]],
      armAngle: [[0, 0], [1.3, -2.5], [3.3, 2], [5.6, 0]],
      gazeY: [[0, 0], [1.2, 0.4], [2, 0.3], [3.2, -0.4], [4.8, -0.2], [5.6, 0]],
      eyeOpen: [[0, 1], [1, 0.95], [1.9, 0.6], [3.4, 0.6], [4.6, 0.78], [5.6, 1]],
      browY: [[0, 0], [1.3, 0.35], [3.2, -0.2], [5.6, 0]],
      browAngle: [[0, 0], [1.9, -0.4], [4.6, -0.35], [5.6, 0]]
    }
  },
  doze: {
    label: "Drowsy",
    dur: 7.2,
    idle: !0,
    tracks: {
      eyeOpen: [[0, 1], [1.8, 0.78], [3.2, 0.62], [4.5, 0.55], [4.75, 1.1], [5.6, 1.05], [7.2, 1]],
      angleY: [[0, 0], [1.8, -6], [3.2, -9], [4.5, -17], [4.75, 5], [5.6, 2], [7.2, 0]],
      angleZ: [[0, 0], [2, 4], [4.5, 10], [4.75, -2], [7.2, 0]],
      angleX: [[0, 0], [4.5, -4], [4.75, 3], [5.4, -6], [6.2, 5], [7.2, 0]],
      bodyAngleZ: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      bodyAngleX: [[0, 0], [4.5, 2], [4.8, -1.5], [7.2, 0]],
      armAngle: [[0, 0], [4.5, 3], [4.8, -2], [7.2, 0]],
      handAngle: [[0, 0], [4.5, 5], [4.8, -1], [7.2, 0]],
      gazeY: [[0, 0], [4.5, -0.4], [4.75, 0.2], [7.2, 0]],
      gazeX: [[0, 0], [4.8, 0], [5.3, -0.6], [6.1, 0.6], [6.8, 0]],
      browY: [[0, 0], [4.5, -0.35], [4.75, 0.8], [5.8, 0.3], [7.2, 0]],
      // long, slow, deepening breaths; a sharp inhale on waking
      breath: [[0, 0], [1.1, 0.7], [2.6, 0], [3.8, 0.6], [4.5, 0.2], [4.8, 1.1], [6, 0.2], [7.2, 0]]
    }
  },
  stretch: {
    label: "Stretch",
    dur: 6.2,
    idle: !0,
    tracks: {
      angleZ: [[0, 0], [1.3, -22], [2.3, -21], [3.8, 20], [4.8, 19], [6.2, 0]],
      angleY: [[0, 0], [1.3, 5], [2.3, 7], [3.1, -3], [3.8, 5], [4.8, 6], [6.2, 0]],
      angleX: [[0, 0], [1.3, -5], [3.8, 5], [6.2, 0]],
      bodyAngleZ: [[0, 0], [1.3, 4], [3.8, -4], [6.2, 0]],
      bodyAngleX: [[0, 0], [1.3, -2], [3.8, 2], [6.2, 0]],
      armAngle: [[0, 0], [1.3, 2], [3.8, -2], [6.2, 0]],
      eyeOpen: [[0, 1], [0.8, 0.62], [4.9, 0.62], [5.6, 1]],
      browAngle: [[0, 0], [1, -0.3], [4.9, -0.3], [5.8, 0]],
      breath: [[0, 0], [1.3, 1.1], [2.3, 0.9], [3.1, 0.2], [3.8, 1.1], [4.8, 0.9], [6.2, 0]]
    }
  },
  lean: {
    label: "Peek",
    dur: 4.8,
    idle: !0,
    tracks: {
      bodyAngleX: [[0, 0], [0.9, 6], [3.4, 6], [4.4, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      angleX: [[0, 0], [0.9, 9], [2, 7], [2.6, 10], [3.4, 8], [4.4, 0]],
      angleY: [[0, 0], [0.9, -6], [3.4, -5], [4.4, 0]],
      angleZ: [[0, 0], [0.9, 10], [2.2, 12], [3.4, 9], [4.4, 0]],
      armAngle: [[0, 0], [0.9, -3], [3.4, -3], [4.4, 0]],
      handAngle: [[0, 0], [0.9, 3], [3.4, 3], [4.4, 0]],
      gazeY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      gazeX: [[0, 0], [1.5, 0], [1.8, -0.3], [2.3, 0.2], [2.8, 0], [4.2, 0]],
      eyeOpen: [[0, 1], [0.6, 1.1], [3.4, 1.08], [4.2, 1]],
      browY: [[0, 0], [0.6, 0.45], [3.4, 0.4], [4.2, 0]],
      browAngle: [[0, 0], [0.6, -0.3], [3.4, -0.3], [4.2, 0]],
      blush: [[0, 0], [1.2, 0.25], [3.4, 0.25], [4.4, 0]],
      breath: [[0, 0], [0.8, 0.8], [3.4, 0.6], [4.4, 0], [4.8, 0.2]]
    }
  },
  hum: {
    label: "Listen",
    dur: 5.6,
    idle: !0,
    tracks: {
      angleY: [[0, 0], [0.45, -5], [0.9, 2], [1.35, -5], [1.8, 2], [2.25, -5], [2.7, 2], [3.15, -5], [3.6, 2], [4.05, -4], [4.8, 0]],
      angleZ: [[0, 0], [0.9, 8], [1.8, -8], [2.7, 8], [3.6, -8], [4.6, 0]],
      angleX: [[0, 0], [0.9, 4], [1.8, -4], [2.7, 4], [3.6, -4], [4.6, 0]],
      bodyAngleZ: [[0, 0], [0.9, -3], [1.8, 3], [2.7, -3], [3.6, 3], [4.6, 0]],
      bodyAngleX: [[0, 0], [1.8, 2], [3.6, -2], [4.8, 0]],
      handAngle: [[0, 0], [0.9, 3], [1.8, -3], [2.7, 3], [3.6, -3], [4.6, 0]],
      fingerTap: [[0, 0], [0.45, 1], [0.9, 0], [1.35, 1], [1.8, 0], [2.25, 1], [2.7, 0], [3.15, 1], [3.6, 0], [5.6, 0]],
      gazeX: [[0, 0], [0.9, 0.3], [1.8, -0.3], [2.7, 0.3], [3.6, -0.3], [4.6, 0]],
      eyeOpen: [[0, 1], [0.4, 0.72], [4.6, 0.72], [5.3, 1]],
      eyeSmile: [[0, 0], [0.4, 0.55], [4.6, 0.55], [5.3, 0]],
      blush: [[0, 0], [0.8, 0.3], [4.6, 0.3], [5.6, 0]],
      browY: [[0, 0], [0.5, 0.25], [4.6, 0.25], [5.4, 0]],
      breath: [[0, 0], [0.9, 0.9], [1.8, 0.2], [2.7, 0.9], [3.6, 0.2], [4.6, 0.8], [5.6, 0]]
    }
  },
  tap: {
    label: "Tap",
    dur: 5,
    idle: !0,
    tracks: {
      gazeX: [[0, 0], [0.3, -0.6], [2.2, -0.5], [2.5, -0.1], [2.8, -0.6], [4.2, -0.5], [4.7, 0]],
      gazeY: [[0, 0], [0.3, 0.55], [4.2, 0.5], [4.7, 0]],
      angleX: [[0, 0], [0.8, -11], [2.4, -9], [3, -12], [4.2, -10], [5, 0]],
      angleY: [[0, 0], [0.8, 8], [4.2, 7], [5, 0]],
      angleZ: [[0, 0], [0.8, 6], [2.4, 4], [3, 7], [4.2, 5], [5, 0]],
      bodyAngleX: [[0, 0], [1, -2], [4.2, -2], [5, 0]],
      handAngle: [[0, 0], [0.8, 3], [4.2, 3], [5, 0]],
      fingerTap: [
        [0, 0],
        [0.9, 0],
        [1.05, 1],
        [1.2, 0],
        [1.4, 1],
        [1.55, 0],
        [1.75, 1],
        [1.9, 0],
        [2.6, 0],
        [2.75, 1],
        [2.9, 0],
        [3.1, 1],
        [3.25, 0],
        [5, 0]
      ],
      browY: [[0, 0], [0.6, 0.3], [4.2, 0.25], [5, 0]],
      browAngle: [[0, 0], [0.6, -0.35], [4.2, -0.3], [5, 0]],
      eyeOpen: [[0, 1], [0.6, 0.9], [4.2, 0.9], [5, 1]],
      breath: [[0, 0], [0.8, 0.7], [2.2, 0.4], [3.2, 0.8], [4.4, 0], [5, 0.2]]
    }
  },
  readNote: {
    label: "Read script",
    dur: 2.6,
    idle: !0,
    tracks: {
      // a quick look down at the notes on the desk and back to the camera
      gazeY: [[0, 0], [0.2, -0.85], [1.5, -0.8], [1.75, 0], [2.6, 0]],
      gazeX: [[0, 0], [0.2, -0.15], [1.5, -0.1], [1.75, 0]],
      angleY: [[0, 0], [0.45, -9], [1.5, -8], [2, 1], [2.6, 0]],
      angleZ: [[0, 0], [0.5, 2], [1.6, 2], [2.6, 0]],
      eyeOpen: [[0, 1], [0.3, 0.78], [1.5, 0.78], [1.75, 1]],
      breath: [[0, 0.3], [0.8, 0.5], [1.8, 0.2], [2.6, 0.4]]
    }
  },
  waiting: {
    label: "Fidget",
    dur: 6.4,
    idle: !0,
    tracks: {
      // shifts her weight, checks the viewer, looks away, shifts back
      bodyAngleZ: [[0, 0], [0.9, 5], [2.4, 4], [3.3, -5], [5.2, -4], [6.4, 0]],
      bodyAngleX: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      angleZ: [[0, 0], [1, -6], [2.4, -4], [3.4, 6], [5.2, 5], [6.4, 0]],
      angleX: [[0, 0], [1.2, -8], [2.2, 2], [3.6, 12], [5, 10], [6.2, 0]],
      angleY: [[0, 0], [1.2, -3], [2.2, 2], [3.6, -2], [6.2, 0]],
      armAngle: [[0, 0], [0.9, 3], [3.3, -3], [5.2, -2], [6.4, 0]],
      handAngle: [[0, 0], [1.2, 3], [3.4, -3], [6.4, 0]],
      fingerTap: [[0, 0], [4.2, 0], [4.35, 1], [4.5, 0], [4.7, 1], [4.85, 0], [6.4, 0]],
      gazeX: [[0, 0], [0.9, -0.7], [1.9, -0.6], [2.1, 0], [2.7, 0], [2.9, 0.8], [5, 0.7], [5.4, 0], [6.4, 0]],
      gazeY: [[0, 0], [0.9, -0.2], [2.1, 0], [2.9, 0.3], [5.4, 0]],
      eyeOpen: [[0, 1], [2, 1], [2.2, 1.06], [2.8, 1.05], [3.1, 0.85], [5.4, 0.85], [6.2, 1]],
      browAngle: [[0, 0], [0.9, -0.35], [2, -0.35], [2.3, 0], [3.1, -0.4], [5.4, -0.35], [6.4, 0]],
      browY: [[0, 0], [2.2, 0.4], [2.8, 0.35], [3.2, 0], [6.4, 0]],
      breath: [[0, 0.3], [0.9, 0.8], [2, 0.3], [2.6, 0.9], [3.4, 0.2], [4.4, 0.8], [5.6, 0], [6.4, 0.2]]
    }
  },
  spaceOut: {
    label: "Daydream",
    dur: 7.4,
    idle: !0,
    tracks: {
      // gaze drifts up and away, breaths get slow and long, one slow blink
      gazeX: [[0, 0], [1.4, -0.55], [4.8, -0.6], [5.6, 0.1], [7, 0]],
      gazeY: [[0, 0], [1.4, 0.6], [4.8, 0.55], [5.6, 0], [7, 0]],
      angleX: [[0, 0], [2, -9], [4.8, -10], [6, 2], [7.4, 0]],
      angleY: [[0, 0], [2, 7], [4.8, 8], [6, -2], [7.4, 0]],
      angleZ: [[0, 0], [2, 9], [4.8, 11], [6, 2], [7.4, 0]],
      bodyAngleZ: [[0, 0], [2.2, 3], [4.8, 3.5], [6.4, 0]],
      bodyAngleX: [[0, 0], [2.2, -2], [4.8, -2], [6.4, 0]],
      handAngle: [[0, 0], [2.2, 4], [4.8, 5], [6.4, 0]],
      armAngle: [[0, 0], [2.2, 2], [4.8, 2], [6.4, 0]],
      eyeOpen: [[0, 1], [1.4, 0.8], [3, 0.8], [3.35, 0.56], [3.8, 0.8], [4.8, 0.8], [5.6, 1.04], [6.4, 1]],
      browY: [[0, 0], [1.6, 0.15], [4.8, 0.15], [5.6, 0.35], [6.6, 0]],
      breath: [[0, 0], [1.6, 0.9], [3.4, 0], [5, 0.9], [6.2, 0.1], [7.4, 0]]
    }
  }
};
function er(e, t) {
  if (t <= e[0][0]) return e[0][1];
  const n = e.length - 1;
  if (t >= e[n][0]) return e[n][1];
  let o = 0;
  for (; t > e[o + 1][0]; ) o++;
  const [r, s] = e[o], [a, h] = e[o + 1], v = (d) => d <= 0 || d >= n ? 0 : (e[d + 1][1] - e[d - 1][1]) / (e[d + 1][0] - e[d - 1][0]), g = a - r, m = (t - r) / g, l = v(o) * g, u = v(o + 1) * g, f = m * m, c = f * m;
  return (2 * c - 3 * f + 1) * s + (c - 2 * f + m) * l + (-2 * c + 3 * f) * h + (c - f) * u;
}
const it = {
  a: { open: 0.9, form: 0, label: "あ" },
  i: { open: 0.5, form: -0.85, label: "い" },
  u: { open: 0.4, form: 0.9, label: "う" },
  e: { open: 0.62, form: -0.4, label: "え" },
  o: { open: 0.75, form: 0.6, label: "お" },
  n: { open: 0, form: null, label: "ん" }
  // closes with the previous shape
}, tr = {
  a: "あかさたなはまやらわがざだばぱぁ",
  i: "いきしちにひみりぎじぢびぴぃ",
  u: "うくすつぬふむゆるぐずづぶぷぅゔ",
  e: "えけせてねへめれげぜでべぺぇ",
  o: "おこそとのほもよろをごぞどぼぽぉ"
}, Jn = {};
for (const [e, t] of Object.entries(tr)) for (const n of t) Jn[n] = e;
const nr = /* @__PURE__ */ new Set([..."まみむめもばびぶべぼぱぴぷぺぽ"]), or = /* @__PURE__ */ new Set([..."あいうえおぁぃぅぇぉ"]), Ln = { ゃ: "a", ゅ: "u", ょ: "o" }, rr = /* @__PURE__ */ new Set([..."、。，．,.！？!? 　…"]), sr = (e) => e.replace(/[ァ-ヶ]/g, (t) => String.fromCharCode(t.charCodeAt(0) - 96));
function ar(e, t = 0.14) {
  const n = [];
  for (const o of sr(e)) {
    const r = n[n.length - 1];
    if (Ln[o] && r) {
      r.vowel = Ln[o];
      continue;
    }
    if (o === "ー" && r) {
      r.dur += t;
      continue;
    }
    if (o === "っ") {
      n.push({ vowel: "n", dur: t * 0.8, onset: null });
      continue;
    }
    if (o === "ん") {
      n.push({ vowel: "n", dur: t, onset: null });
      continue;
    }
    if (rr.has(o)) {
      n.push({ vowel: "n", dur: t * 2.2, onset: null });
      continue;
    }
    const s = Jn[o];
    s && n.push({ vowel: s, dur: t, onset: nr.has(o) ? "lips" : or.has(o) ? null : "consonant" });
  }
  return n;
}
function ir(e, t, n = 0.5) {
  if (n !== 0.5) return lr(e, t, n);
  let o = 0;
  for (const r of e) {
    if (t < o + r.dur) {
      const s = (t - o) / r.dur, a = it[r.vowel], h = r.onset === "lips" ? 0.05 : r.onset === "consonant" ? 0.45 : 1, v = s < 0.35 ? h + (1 - h) * (s / 0.35) : 1;
      return { open: a.open * v, form: a.form, vowel: r.vowel };
    }
    o += r.dur;
  }
  return null;
}
function lr(e, t, n) {
  const o = n < 0.5 ? (0.5 - n) * 0.72 : 0;
  let r = 0, s = 0, a = null;
  for (const h of e) {
    let v = h.vowel;
    if (h.vowel === "n" ? o && h.dur <= 0.2 && a ? v = a : (s = 0, a = null) : ((!a || s >= o) && (a = h.vowel, s = 0), s += h.dur, o && (v = a)), t < r + h.dur) {
      const g = it[v], m = h.onset === "lips" ? 0.05 : h.onset === "consonant" ? 0.45 : 1, l = n < 0.5 ? 1 - (1 - m) * n * 2 : m * (2 - n * 2), u = Math.min(h.dur * 0.35, 0.05), f = (t - r) / u;
      return { open: g.open * (f < 1 ? l + (1 - l) * f : 1), form: g.form, vowel: v };
    }
    r += h.dur;
  }
  return null;
}
const Ct = { ...fn, ...mn }, _n = { amp: 1, stiff: 1.8 }, cr = /^(angle|bodyAngle|armAngle|handAngle)/, hr = /* @__PURE__ */ new Set([
  "eyeOpen",
  "eyeOpenL",
  "eyeSmileL",
  "eyeSmile",
  "mouthOpen",
  "mouthForm",
  "blush",
  "browY",
  "browAngle"
]), kt = (e, t, n) => {
  const o = Math.min(1, Math.max(0, (n - e) / (t - e)));
  return o * o * (3 - 2 * o);
};
function Fn(e, t) {
  const n = Math.floor(e), o = e - n, r = (a) => {
    const h = Math.sin((a + t * 57.3) * 127.1) * 43758.5453;
    return h - Math.floor(h);
  }, s = o * o * (3 - 2 * o);
  return (r(n) * (1 - s) + r(n + 1) * s) * 2 - 1;
}
const De = (e, t) => Fn(e, t) * 0.7 + Fn(e * 2.3, t + 9) * 0.3, ke = (e, t, n) => Math.max(t, Math.min(n, e));
function lt(e) {
  e.switchVowel = null, e.switchTime = e.switchWeight = e.switchGap = 0;
}
function ur(e, t) {
  const { sample: n, confidence: o } = e;
  if (n && n === e.locked && o >= 0.55) {
    lt(e);
    return;
  }
  if (!n || n === e.locked) {
    e.switchVowel && (e.switchGap += t) > 0.05 && lt(e);
    return;
  }
  n !== e.switchVowel && (lt(e), e.switchVowel = n), e.switchGap = 0, e.switchTime += t, e.switchWeight += t * o, e.switchTime >= 0.15 && e.switchWeight >= 0.45 * e.switchTime && (e.locked = n, lt(e));
}
const pn = {
  normal: { label: "Neutral", p: {} },
  smile: { label: "Smile", p: { eyeOpen: 0, eyeSmile: 1, blush: 0.35, browY: 0.2 } },
  shy: { label: "Blush", p: { eyeOpen: 0.78, eyeSmile: 0.5, blush: 1, browAngle: -0.5, browY: -0.1, glance: [0.7, 0.35] } },
  jito: { label: "Half-lidded", p: { eyeOpen: 0.5, browY: -0.5, browAngle: 0.6 } },
  surprise: { label: "Surprise", p: { eyeOpen: 1.22, browY: 1, mouthOpen: 0.6, mouthForm: 0.6 } },
  wink: { label: "Wink", p: { eyeOpenL: 0, eyeSmileL: 1, blush: 0.3 } },
  // talking faces for AITuber OnAir emotion tags: eyes stay mostly open (closed / ^^ eyes are
  // what a single image fakes worst, and they would stay shut for a whole sentence)
  happyTalk: { label: "happy", p: { eyeOpen: 0.91, eyeSmile: 0.45, blush: 0.35, browY: 0.25, mouthForm: -0.5 } },
  sadTalk: { label: "sad", p: { eyeOpen: 0.78, browAngle: -0.8, browY: -0.2, mouthForm: 0.3, glance: [0, -0.35] } },
  angryTalk: { label: "angry", p: { eyeOpen: 0.72, browAngle: 0.85, browY: -0.55, mouthForm: 0.2 } },
  surprisedTalk: { label: "surprised", p: { eyeOpen: 1.18, browY: 0.9, mouthForm: 0.9 } },
  relaxedTalk: { label: "relaxed", p: { eyeOpen: 0.82, eyeSmile: 0.35, blush: 0.15, browY: 0.1 } }
}, jn = {
  happy: ["happyTalk", "nod"],
  sad: ["sadTalk", "sigh"],
  angry: ["angryTalk", "no"],
  surprised: ["surprisedTalk", "surprise"],
  relaxed: ["relaxedTalk", "sway"],
  neutral: ["normal", null]
}, fr = {
  gazeX: [260, 0.9],
  gazeY: [260, 0.9],
  angleX: [55, 0.72],
  angleY: [55, 0.72],
  angleZ: [45, 0.75],
  bodyAngleX: [14, 0.9],
  bodyAngleZ: [12, 0.9],
  weightShift: [14, 0.9],
  armAngle: [20, 0.85],
  handAngle: [30, 0.8]
};
function mr(e) {
  const n = (e + 0.45) % 5, o = n < 2.5 ? -0.7 : 0.7, r = -o, s = n % 2.5;
  if (s >= 0.9) return r;
  const a = s / 0.9, h = a * a * a * (10 + a * (-15 + 6 * a));
  return o + (r - o) * h;
}
class pr {
  /** @param {number[]} gazeCenter @param {boolean} [planted] @param {import('../rig/types').Rig|null} [armRig] */
  constructor(t, n = !1, o = null) {
    this.armRig = o, this.armFollow = 0, this.armVelocity = 0, this.planted = n, this.mode = "auto", this.P = Object.fromEntries(Ot.map((r) => [r.id, r.def])), this.manual = { ...this.P }, this.cur = { ...this.P }, this.vel = Object.fromEntries(Ot.map((r) => [r.id, 0])), this.expr = "normal", this.exprMix = {}, this.t = 0, this.blink = { t: 0, start: 1.5, double: !1 }, this.gaze = { x: 0, y: 0, next: 0 }, this.tap = { next: 4, until: -1 }, this.pointer = null, this.faceCenter = [...t], this.lipOpen = null, this.lipForm = 0, this.speaking = !1, this.voice = 0, this.mouth = 0, this.vowel = "a", this.vowelForm = 0, this.lipSync = kn(), this.lipMotion = Rn(this.lipSync), this.syllableArmed = !0, this.vowelVoteTime = 0, this.voiceHints = null, this.voicePeak = 0, this.voiceTrough = 0, this.kana = null, this.lipHold = null, this.emotionUntil = 0, this.talkGain = 1, this.play = null, this.autoMotion = !0, this.nextAuto = 14, this.autoIdle = !0, this.nextIdle = 3, this.lastAuto = null, this.onMotion = null;
  }
  setExpression(t) {
    this.expr = t;
  }
  hasMotion(t) {
    return t in Ct;
  }
  // ---- speech (driven from outside, e.g. by the TTS audio analyser) ----
  setVoiceLevel(t) {
    this.voice = Math.min(1, Math.max(0, Number(t) || 0));
  }
  /** @param {VoiceVowel | null} vowel */
  setVoiceVowel(t, n = 1) {
    if (t === null) {
      this.voiceHints && !this.kana && !this.lipHold && (this.vowelForm = it[this.vowel].form), this.voiceHints = null;
      return;
    }
    if (t !== "a" && t !== "i" && t !== "u" && t !== "e" && t !== "o") return;
    const o = this.voiceHints ??= {
      sample: null,
      confidence: 0,
      locked: null,
      votes: { a: 0, i: 0, u: 0, e: 0, o: 0 },
      switchVowel: null,
      switchTime: 0,
      switchWeight: 0,
      switchGap: 0
    };
    o.confidence = Number.isNaN(n) ? 0 : ke(n, 0, 1), o.sample = o.confidence >= 0.25 ? t : null;
  }
  getVoiceVowel() {
    return this.speaking && this.voice >= 0.035 && !this.kana && !this.lipHold ? this.voiceHints?.locked ?? null : null;
  }
  setLipSync(t) {
    this.lipSync = kn(t, this.lipSync), this.lipMotion = Rn(this.lipSync);
  }
  setSpeaking(t) {
    t !== this.speaking && (this.speaking = !!t, t || (this.emotionUntil = this.t + 1.2, this.voice = 0));
  }
  /** `playMotion: false` changes only the face (a caller that picks motions itself). */
  setEmotion(t, { playMotion: n = !0 } = {}) {
    const o = jn[t] ?? jn.neutral;
    this.expr = o[0], this.emotionUntil = 1 / 0, o[1] && n && this.playMotion(o[1]);
  }
  /** Mouth shapes from kana text, without audio (preview / tuning). */
  /** @param {string} text @param {{ speed?: number, loop?: boolean }} [options] */
  speakKana(t, { speed: n, loop: o = !1 } = {}) {
    this.lipHold = null;
    const r = ar(t, n === void 0 ? 0.14 : 1 / ke(Number(n) || 7, 4, 12));
    this.kana = r.length ? { moras: r, t: 0, loop: o, duration: r.reduce((s, a) => s + a.dur, 0) } : null;
  }
  holdMouth(t) {
    this.kana = null, this.lipHold = Object.hasOwn(it, t) ? t : null;
  }
  stopLipSync() {
    this.kana = null, this.lipHold = null, this.lipOpen = null, this.mouth = 0;
  }
  getLipSyncState() {
    return { active: this.kana !== null || this.lipHold !== null, open: this.P.mouthOpen, form: this.P.mouthForm };
  }
  // Mouth from the TTS loudness. A volume signal has no vowel information, so each syllable
  // (the voice dipping and rising again) gets one vowel at random, weighted towards a, and
  // keeps it until the next syllable: the drawn mouths must not change shape mid-syllable.
  // Syllables are found relative to the recent peak (not an absolute level), and the mouth
  // is scaled by where the voice sits between the recent trough and peak, so it closes in
  // the dip before each mora even when a loud voice never gets quiet.
  speechMouth(t) {
    if (this.kana || this.lipHold) {
      let f;
      if (this.lipHold ? f = it[this.lipHold] : (this.kana.t += t, this.kana.loop && (this.kana.t %= this.kana.duration), f = ir(this.kana.moras, this.kana.t, this.lipSync.granularity)), !f)
        return this.kana = null, this.mouth > 0.01 ? [this.mouth *= this.lipSync.closeSpeed === 0.5 ? 0.6 : Math.exp(-t * this.lipMotion.kanaRelease), this.vowelForm] : null;
      const c = this.lipMotion.openness === 1 ? f.open : Math.min(1, f.open * this.lipMotion.openness), d = c > this.mouth ? 1 - Math.exp(-t * 30) : 1 - Math.exp(-t * this.lipMotion.kanaRelease);
      return this.mouth += (c - this.mouth) * d, f.form !== null && (this.vowelForm = f.form), [this.mouth, this.vowelForm];
    }
    const n = this.speaking ? this.voice : 0, o = 1 - Math.exp(-t * this.lipMotion.relax);
    this.voicePeak = n > this.voicePeak ? n : this.voicePeak + (n - this.voicePeak) * o, this.voiceTrough = n < this.voiceTrough ? n : this.voiceTrough + (n - this.voiceTrough) * o;
    const r = Math.max(this.voicePeak, 0.05), s = this.voiceHints;
    if (n < r * this.lipMotion.arm)
      this.syllableArmed = !0, this.vowelVoteTime = 0, s && n <= 0.075 && lt(s);
    else if (this.syllableArmed && n > r * this.lipMotion.trigger && n > 0.1) {
      this.syllableArmed = !1;
      const f = Math.random();
      this.vowel = f < 0.4 ? "a" : f < 0.58 ? "o" : f < 0.74 ? "e" : f < 0.88 ? "i" : "u", this.vowelVoteTime = 0.12, s && (s.votes = { a: 0, i: 0, u: 0, e: 0, o: 0 }, lt(s));
    }
    if (this.vowelVoteTime > 0) {
      if (this.vowelVoteTime = Math.max(0, this.vowelVoteTime - t), s) {
        s.sample && (s.votes[s.sample] += s.confidence);
        const [[f, c], [, d]] = Object.entries(s.votes).sort((p, b) => b[1] - p[1]);
        c > 0 && (this.vowelVoteTime === 0 || c >= 1.45 && c - d >= 0.45) && (s.locked = /** @type {VoiceVowel} */
        f, this.vowelVoteTime = 0);
      }
    } else s && n > 0.075 && ur(s, t);
    s && (s.sample = null);
    const a = this.voicePeak - this.voiceTrough, h = a < r * this.lipMotion.range ? 1 : Math.max(0, (n - this.voiceTrough) / a), v = it[s?.locked ?? this.vowel ?? "a"], g = Math.min(1, Math.pow(n, 0.7) * 1.15) * Math.pow(h, this.lipMotion.risePower), m = this.speaking ? Math.min(0.95, g) * (0.45 + 0.55 * v.open / 0.9) : 0, l = this.lipMotion.openness === 1 ? m : Math.min(1, m * this.lipMotion.openness), u = l > this.mouth ? 1 - Math.exp(-t * 40) : 1 - Math.exp(-t * this.lipMotion.audioRelease);
    return this.mouth += (l - this.mouth) * u, this.speaking && (this.vowelForm = v.form), this.speaking || this.mouth > 0.01 ? [this.mouth, this.vowelForm] : null;
  }
  // Breathing: inhale ~40% of the cycle, a slower exhale, a short pause at the bottom,
  // and a period that drifts between ~3.2 and 4.6 s so it never looks metronomic.
  breathValue(t) {
    this.breathPhase = (this.breathPhase ?? 0) + t / (this.breathPeriod ?? 3.8), this.breathPhase >= 1 && (this.breathPhase -= 1, this.breathPeriod = 3.2 + Math.random() * 1.4);
    const n = this.breathPhase;
    return n < 0.4 ? kt(0, 0.4, n) : n < 0.88 ? 1 - kt(0.4, 0.88, n) : 0;
  }
  // pick one at random, never the one that just played
  playRandom(t) {
    const n = t.filter((o) => o !== this.lastAuto);
    this.playMotion(n[Math.floor(Math.random() * n.length)]);
  }
  playMotion(t) {
    this.lastAuto = t, this.play = { id: t, t: 0 }, this.onMotion?.(t);
  }
  blinkValue(t) {
    const n = this.blink;
    if (n.t += t, n.t < n.start) return 1;
    const o = (n.t - n.start) / 0.17;
    return o >= 1 ? (n.double ? (n.double = !1, n.start = n.t + 0.07) : (n.start = n.t + 1.8 + Math.random() * 4.2, n.double = Math.random() < 0.18), 1) : o < 0.45 ? 1 - o / 0.45 : (o - 0.45) / 0.55;
  }
  update(t) {
    this.t += t;
    const n = this.t, o = {};
    for (const c of Ot) o[c.id] = c.def;
    if (this.mode === "manual")
      Object.assign(o, this.manual);
    else if (this.mode === "auto") {
      if (o.angleX = De(n * 0.18, 1) * 10 + this.gaze.x * 11, o.angleY = De(n * 0.15, 2) * 6 - 1 + this.gaze.y * 7, o.angleZ = De(n * 0.12, 3) * 10, o.bodyAngleX = De(n * 0.1, 4) * 5 * (this.planted ? 0.35 : 1), o.bodyAngleZ = De(n * 0.09, 5) * 4 * (this.planted ? 0.35 : 1), o.weightShift = this.planted ? mr(n) : 0.7 * Math.sin(n * Math.PI * 2 / 5), o.armAngle = De(n * 0.14, 6) * 5, o.handAngle = De(n * 0.21, 7) * 5, n > this.gaze.next) {
        const c = Math.random();
        this.gaze.x = c < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.8, this.gaze.y = c < 0.45 ? 0 : (Math.random() * 2 - 1) * 0.5, this.gaze.next = n + 0.8 + Math.random() * 2.5;
      }
      if (o.gazeX = this.gaze.x + o.angleX / 60, o.gazeY = this.gaze.y + o.angleY / 60, n > this.tap.next && (this.tap.until = n + 1.1, this.tap.next = n + 5 + Math.random() * 6), this.speaking) {
        this.nextIdle = Math.max(this.nextIdle, n + 2.5), this.nextAuto = Math.max(this.nextAuto, n + 6);
        const c = this.talkGain;
        this.talkNod = (this.talkNod ?? 0) + (this.voice * 7 * c - (this.talkNod ?? 0)) * Math.min(1, t * 6), o.angleY -= this.talkNod, o.angleX += De(n * 0.6, 11) * 5 * c, o.angleZ += De(n * 0.5, 12) * 4 * c;
      }
      !this.speaking && n > this.emotionUntil && (this.expr = "normal", this.emotionUntil = 1 / 0), this.speaking || (!this.play && this.autoMotion && n > this.nextAuto ? (this.playRandom(Object.keys(fn).filter((c) => c !== "surprise")), this.nextAuto = n + 15 + Math.random() * 10, this.nextIdle = Math.max(this.nextIdle, n + 5)) : !this.play && this.autoIdle && n > this.nextIdle && (this.playRandom(Object.keys(mn)), this.nextIdle = n + 5 + Math.random() * 5));
    } else if (this.mode === "mouse" && this.pointer) {
      const c = (this.pointer[0] - this.faceCenter[0]) / 500, d = (this.pointer[1] - this.faceCenter[1]) / 500;
      o.angleX = ke(c * 30, -30, 30), o.angleY = ke(-d * 30, -30, 30), o.angleZ = ke(-c * d * 25, -12, 12), o.bodyAngleX = ke(c * 10, -10, 10) * 0.6, o.gazeX = ke(c * 1.4, -1, 1), o.gazeY = ke(-d * 1.4, -1, 1), o.handAngle = ke(c * 4, -5, 5);
    }
    this.mode !== "manual" && (o.breath = this.breathValue(t), n < this.tap.until && (o.fingerTap = Math.max(0, Math.sin((this.tap.until - n) * Math.PI * 3.6)) ** 2));
    let r = null, s = 0;
    if (this.play) {
      const c = Ct[this.play.id];
      if (this.play.t += t, this.play.t >= c.dur)
        this.play = null, this.onMotion?.(null);
      else {
        r = {};
        for (const [d, p] of Object.entries(c.tracks))
          r[d] = er(p, this.play.t) * (c.idle && cr.test(d) ? _n.amp : 1);
        s = kt(0, 0.15, this.play.t) * (1 - kt(c.dur - 0.25, c.dur, this.play.t));
        for (const [d, p] of Object.entries(r))
          Qo.has(d) ? o[d] += p : d === "breath" ? o[d] += (p - o[d]) * s : hr.has(d) || (o[d] = Math.max(o[d], Math.max(0, p)));
      }
    }
    if (this.mode !== "manual" && (o.angleY += o.breath * 1.6), this.armRig?.arms && this.mode !== "manual") {
      const { arms: c, body: d, legs: p } = this.armRig, b = -o.bodyAngleZ / 10 * d.maxRoll + (p ? p.tilt * (1 - (p.spine ?? 0.7)) * o.weightShift : 0), i = ke(t, 0, 0.05), y = Math.ceil(i * 240);
      for (let A = 0; A < y; A++) {
        const F = i / y;
        this.armVelocity += (100 * (-b * 0.65 - this.armFollow) - 18 * this.armVelocity) * F, this.armFollow += this.armVelocity * F;
      }
      const w = (c.swing ?? xt.swing) * Math.PI / 180, x = c.inward ?? xt.inward;
      for (const [A, F] of [["L", 1], ["R", -1]]) {
        const P = F * this.armFollow, G = w * (P < 0 ? x : 1);
        o[`armSwing${A}`] = ke((G > 0 ? P / G : 0) + (o.breath - 0.5) * 0.06, -1, 1), o[`elbowBend${A}`] = o.breath * 0.025;
      }
    }
    const a = pn[this.expr].p, h = ["eyeOpen", "eyeOpenL", "eyeSmileL", "eyeSmile", "mouthOpen", "mouthForm", "blush", "browY", "browAngle", "gx", "gy"], v = {
      eyeOpen: a.eyeOpen ?? 1,
      eyeOpenL: a.eyeOpenL ?? a.eyeOpen ?? 1,
      eyeSmileL: a.eyeSmileL ?? a.eyeSmile ?? 0,
      eyeSmile: a.eyeSmile ?? 0,
      mouthOpen: a.mouthOpen ?? 0,
      mouthForm: a.mouthForm ?? 0,
      blush: a.blush ?? 0,
      browY: a.browY ?? 0,
      browAngle: a.browAngle ?? 0,
      gx: a.glance?.[0] ?? 0,
      gy: a.glance?.[1] ?? 0
    }, g = 1 - Math.exp(-t * 9);
    for (const c of h)
      this.exprMix[c] === void 0 && (this.exprMix[c] = v[c]), this.exprMix[c] += (v[c] - this.exprMix[c]) * g;
    const m = this.exprMix, l = {};
    for (const c of Ot) {
      const d = c.id;
      if (this.mode === "manual" && !r) {
        l[d] = o[d], this.cur[d] = o[d], this.vel[d] = 0;
        continue;
      }
      let [p, b] = fr[d] ?? [120, 0.95];
      r && /^angle|^body/.test(d) && (Ct[this.play?.id ?? ""]?.idle ? (p *= _n.stiff, b = 0.8) : /^angle/.test(d) && (p *= 4.5, b = 0.75));
      const i = 2 * Math.sqrt(p) * b;
      this.vel[d] += (p * (o[d] - this.cur[d]) - i * this.vel[d]) * t, this.cur[d] += this.vel[d] * t, l[d] = this.cur[d];
    }
    let u = 1;
    if (this.mode !== "manual" ? (u = this.blinkValue(t), l.eyeROpen = m.eyeOpen * u, l.eyeLOpen = m.eyeOpenL * u, l.eyeSmile = m.eyeSmile, l.eyeSmileL = m.eyeSmileL, l.mouthOpen = m.mouthOpen, l.mouthForm = m.mouthForm, l.blush = m.blush, l.browY = m.browY + (l.angleY > 0 ? l.angleY / 60 : 0) - (1 - u) * 0.18, l.browAngle = m.browAngle, l.gazeX = ke(l.gazeX + m.gx, -1, 1), l.gazeY = ke(l.gazeY + m.gy, -1, 1)) : l.eyeSmileL = l.eyeSmile, r) {
      const c = (p, b) => {
        l[p] += (b - l[p]) * s;
      }, d = (p) => Math.min(1.3, Math.max(0, p));
      "eyeOpen" in r && (c("eyeROpen", d(r.eyeOpen) * u), "eyeOpenL" in r || c("eyeLOpen", d(r.eyeOpen) * u)), "eyeOpenL" in r && c("eyeLOpen", d(r.eyeOpenL) * u), "eyeSmile" in r && (c("eyeSmile", r.eyeSmile), "eyeSmileL" in r || c("eyeSmileL", r.eyeSmile)), "eyeSmileL" in r && c("eyeSmileL", r.eyeSmileL);
      for (const p of ["mouthOpen", "mouthForm", "blush", "browY", "browAngle"])
        p in r && c(p, p === "mouthOpen" || p === "blush" ? Math.max(0, r[p]) : r[p]);
    }
    const f = this.speechMouth(t);
    return f ? (this.lipOpen = f[0], this.lipForm = f[1]) : this.lipOpen !== null && !this.speaking && !this.kana && (this.lipOpen = null), this.lipOpen !== null && (l.mouthOpen = Math.max(l.mouthOpen * 0.3, this.lipOpen), l.mouthForm = ke(this.lipForm, -1, 1)), this.P = l, l;
  }
}
const nt = {
  happyTalk:"happyTalk",
  neutral: "normal",
  smile: "smile",
  shy: "shy",
  surprise: "surprise",
  halfLidded: "jito",
  angry: "angryTalk",
  sad: "sadTalk",
  wink: "wink"
}, dr = { sad: { pitch: -6, gy: -0.45 } }, pt = (e, t, n) => Math.max(t, Math.min(n, e)), dt = Object.freeze({ eyeOpen: 1, eyeOpenL: 1, eyeSmile: 0, eyeSmileL: 0, blush: 0, browY: 0, browAngle: 0, mouthOpen: 0, mouthForm: 0, gx: 0, gy: 0, pitch: 0 });
function gr(e, t = {}, n = []) {
  const o = n instanceof Map ? n.get(e) : n.find((h) => h.name === e);
  if (o && !Object.hasOwn(nt, e)) {
    const h = o.parameters ?? {};
    return {
      eyeOpen: h.eyeOpen ?? 1,
      eyeOpenL: h.eyeOpenL ?? h.eyeOpen ?? 1,
      eyeSmile: h.eyeSmile ?? 0,
      eyeSmileL: h.eyeSmileL ?? h.eyeSmile ?? 0,
      blush: h.blush ?? 0,
      browY: h.browY ?? 0,
      browAngle: h.browAngle ?? 0,
      mouthOpen: h.mouthOpen ?? 0,
      mouthForm: h.mouthForm ?? 0,
      gx: h.gazeX ?? 0,
      gy: h.gazeY ?? 0,
      pitch: h.pitch ?? 0
    };
  }
  const r = pn[nt[e]]?.p ?? {}, s = dr[e] ?? {}, a = e === "neutral" ? void 0 : t[e]?.mouthOpen;
  return {
    eyeOpen: r.eyeOpen ?? 1,
    eyeOpenL: r.eyeOpenL ?? r.eyeOpen ?? 1,
    eyeSmile: r.eyeSmile ?? 0,
    eyeSmileL: r.eyeSmileL ?? r.eyeSmile ?? 0,
    blush: r.blush ?? 0,
    browY: r.browY ?? 0,
    browAngle: r.browAngle ?? 0,
    mouthOpen: a ?? r.mouthOpen ?? 0,
    mouthForm: r.mouthForm ?? 0,
    gx: r.glance?.[0] ?? 0,
    gy: s.gy ?? r.glance?.[1] ?? 0,
    pitch: s.pitch ?? 0
  };
}
function yr(e, t) {
  const n = { ...e };
  return n.eyeROpen = (e.eyeROpen ?? 1) * t.eyeOpen, n.eyeLOpen = (e.eyeLOpen ?? 1) * t.eyeOpenL, n.eyeSmile = Math.max(e.eyeSmile ?? 0, t.eyeSmile), n.eyeSmileL = Math.max(e.eyeSmileL ?? e.eyeSmile ?? 0, t.eyeSmileL), n.blush = Math.max(e.blush ?? 0, t.blush), n.browY = pt((e.browY ?? 0) + t.browY, -1, 1), n.browAngle = pt((e.browAngle ?? 0) + t.browAngle, -1, 1), n.mouthOpen = Math.max(e.mouthOpen ?? 0, t.mouthOpen), t.mouthOpen > (e.mouthOpen ?? 0) && (n.mouthForm = t.mouthForm), n.gazeX = pt((e.gazeX ?? 0) + t.gx, -1, 1), n.gazeY = pt((e.gazeY ?? 0) + t.gy, -1, 1), n.angleY = pt((e.angleY ?? 0) + t.pitch, -30, 30), n;
}
class vr {
  /** @type {string} */
  name = "neutral";
  mix = { ...dt };
  /**
   * @param {Record<string, { mouthOpen?: number }>} [settings] parsed per-expression settings
   * @param {import('./custom-expressions').CustomExpression[]} [customExpressions]
   */
  constructor(t = {}, n = []) {
    this.settings = t, this.customExpressions = new Map(n.map((o) => [o.name, o]));
  }
  /** @param {string} name */
  set(t) {
    this.name = Object.hasOwn(nt, t) || this.customExpressions.has(t) ? t : "neutral";
  }
  get activeCustom() {
    return this.customExpressions.get(this.name) ?? null;
  }
  /** True while an expression is shown or still fading out. */
  get active() {
    return this.name !== "neutral" || Object.keys(dt).some((t) => Math.abs(this.mix[t] - dt[t]) > 1e-3);
  }
  apply(t, n) {
    if (!this.active)
      return this.mix = { ...dt }, t;
    const o = gr(this.name, this.settings, this.customExpressions), r = 1 - Math.exp(-Math.max(0, n) * 12);
    for (const s of Object.keys(dt)) this.mix[s] += (o[s] - this.mix[s]) * r;
    return yr(t, this.mix);
  }
}
const br = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/, wr = /^eyes_[A-Za-z0-9_-]{1,58}$/, xr = /^mouth_[A-Za-z0-9_-]{1,58}$/, $n = 64, Un = {
  eyeOpen: [0, 1.3],
  eyeOpenL: [0, 1.3],
  eyeSmile: [0, 1],
  eyeSmileL: [0, 1],
  blush: [0, 1],
  browY: [-1, 1],
  browAngle: [-1, 1],
  mouthOpen: [0, 1],
  mouthForm: [-1, 1],
  gazeX: [-1, 1],
  gazeY: [-1, 1],
  pitch: [-30, 30]
};
function Mr(e) {
  return typeof e == "string" && br.test(e) && !Object.hasOwn(nt, e) && !Object.hasOwn(Object.prototype, e) && e !== "prototype";
}
function Kn(e, t) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new TypeError(`${t}: expected an object`);
  const n = Object.getPrototypeOf(e);
  if (n !== Object.prototype && n !== null) throw new TypeError(`${t}: expected a plain object`);
  return e;
}
function Ar(e, t) {
  const n = Kn(e, t), o = {};
  for (const r of Object.keys(Un)) {
    if (!Object.hasOwn(n, r)) continue;
    const s = n[r], [a, h] = Un[r];
    if (typeof s != "number" || !Number.isFinite(s) || s < a || s > h)
      throw new RangeError(`${t}.${r}: expected a number from ${a} to ${h}`);
    o[r] = s;
  }
  return o;
}
function Qn(e) {
  if (!Array.isArray(e) || e.length > $n)
    throw new TypeError(`expected an array of up to ${$n} expressions`);
  const t = /* @__PURE__ */ new Set();
  return Array.from(e, (n, o) => {
    const r = `[${o}]`, { name: s, label: a, eyes: h, blink: v, mouth: g, parameters: m, overlays: l } = Kn(n, r);
    if (!Mr(s)) throw new TypeError(`${r}.name: invalid or reserved expression ID`);
    if (t.has(s)) throw new TypeError(`${r}.name: duplicate expression ID "${s}"`);
    t.add(s);
    const u = { name: s };
    if (a !== void 0) {
      if (typeof a != "string" || !a.trim() || a.trim().length > 64)
        throw new TypeError(`${r}.label: expected 1–64 characters`);
      u.label = a.trim();
    }
    if (h !== void 0) {
      if (typeof h != "string" || !wr.test(h)) throw new TypeError(`${r}.eyes: invalid eye sprite name`);
      u.eyes = h;
    }
    if (v !== void 0) {
      if (typeof v != "boolean") throw new TypeError(`${r}.blink: expected a boolean`);
      u.blink = v;
    }
    if (g !== void 0) {
      if (typeof g != "string" || !xr.test(g)) throw new TypeError(`${r}.mouth: invalid mouth sprite name`);
      u.mouth = g;
    }
    if (m !== void 0 && (u.parameters = Ar(m, `${r}.parameters`)), l !== void 0) {
      if (!Array.isArray(l) || l.length > 16)
        throw new TypeError(`${r}.overlays: expected an array of up to 16 overlay names`);
      const f = Array.from(l, (c) => {
        if (typeof c != "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(c))
          throw new TypeError(`${r}.overlays: invalid overlay name`);
        return c;
      });
      if (new Set(f).size !== f.length) throw new TypeError(`${r}.overlays: duplicate overlay name`);
      u.overlays = f;
    }
    return u;
  });
}
const Bn = (e) => !!e && typeof e == "object" && !Array.isArray(e);
function dn(e) {
  if (!Bn(e)) throw new TypeError("expressions: expected an object");
  const t = {};
  for (const [n, o] of Object.entries(e)) {
    if (n === "neutral" || !Object.hasOwn(nt, n)) continue;
    if (!Bn(o)) throw new TypeError(`expressions.${n}: expected an object`);
    const r = {}, s = o.mouthOpen;
    if (s !== void 0) {
      if (typeof s != "number" || !Number.isFinite(s) || s < 0 || s > 1)
        throw new RangeError(`expressions.${n}.mouthOpen: expected 0–1`);
      r.mouthOpen = s;
    }
    t[n] = r;
  }
  return t;
}
function Er(e = {}, t = {}) {
  const n = {};
  for (const o of /* @__PURE__ */ new Set([...Object.keys(e), ...Object.keys(t)]))
    n[o] = { ...e[o], ...t[o] };
  return n;
}
const In = ["ball", "low", "crease", "lash"], Dt = /* @__PURE__ */ new Map(), Pt = /* @__PURE__ */ new Map();
async function Vt(e) {
  if(e?.previewData)return e.previewData;
  return Pt.has(e) || Pt.set(e, fetch(e).then((t) => {
    if (!t.ok) throw new Error(`failed to load ${e}`);
    return t.json();
  })), Pt.get(e);
}
function Ht(e) {
  if(e instanceof HTMLCanvasElement)return e;
  if (Dt.has(e)) return Dt.get(e);
  const t = new Promise((n, o) => {
    const r = new Image();
    r.onload = () => n(r), r.onerror = () => o(new Error(`failed to load ${e}`)), r.src = e;
  });
  return Dt.set(e, t), t;
}
function eo(e, t) {
  const n = document.createElement("canvas");
  n.width = e.width, n.height = e.height;
  const o = n.getContext("2d");
  o.drawImage(e, 0, 0);
  const r = o.getImageData(0, 0, n.width, n.height).data, s = new Uint8Array(n.width * n.height);
  for (let a = 0; a < s.length; a++) s[a] = r[a * 4 + t];
  return s;
}
const Ke = (e) => eo(e, 3);
function Sr(e, [t, n, o, r]) {
  const s = document.createElement("canvas");
  return s.width = o, s.height = r, s.getContext("2d").drawImage(e, t, n, o, r, 0, 0, o, r), s;
}
function Or(e, t) {
  const [n, o] = e.t.pivot, r = e.dir, s = e.pts, a = (f, c, d) => {
    const p = Math.min(1, Math.max(0, (d - f) / (c - f)));
    return p * p * (3 - 2 * p);
  }, h = Math.cos(e.phi[0]), v = Math.sin(e.phi[0]), g = Math.cos(e.phi[1]), m = Math.sin(e.phi[1]), l = t.rest, u = t.pos;
  for (let f = 0; f < l.length; f += 2) {
    const c = l[f] - n, d = l[f + 1] - o, p = c * r[0] + d * r[1], b = s[0][0] + c * h - d * v, i = s[0][1] + c * v + d * h, y = c - r[0] * e.L1, w = d - r[1] * e.L1, x = s[1][0] + y * g - w * m, A = s[1][1] + y * m + w * g, F = a(e.L1 * 0.55, e.L1 * 1.35, p);
    u[f] = b + (x - b) * F, u[f + 1] = i + (A - i) * F;
  }
}
async function Tr(e, t) {
  if (!t.assets && t.assetsBase === void 0)
    throw new Error("createMeshAvatar requires assets or assetsBase.");
  const n = t.customExpressions === void 0 ? [] : Qn(t.customExpressions), o = t.rig, r = Eo(o), {
    IMG: s,
    EYES: a,
    baseWeights: h,
    deformBase: v,
    eyePartY: g,
    eyePartAlpha: m,
    handWeights: l,
    handFrame: u,
    deformHand: f,
    TASSELS: c
  } = r, { Renderer: d, buildGrid: p } = Yo(r, o), { Physics: b } = zo(r, o), { Cloth: i } = Ho(r, o), y = o.cloth ?? [], { createSprites: w } = Wo(r, o), x = (t.assetsBase ?? "").replace(/\/?$/, "/"), A = (_, N) => {
    if (t.assets) {
      if (!t.assets[_]) throw new Error(`Missing project asset: ${_}`);
      return t.assets[_];
    }
    return `${x}${_}${N === void 0 ? "" : `?b=${N}`}`;
  }, F = await Vt(A("layers.json")), G = [...(F.layers.petalTail?["petalTail"]:[]),y.length ? "base_cloth" : "base", ...o.hand ? ["hand"] : [], ...c.map((_) => _.name), ...y.map((_) => `cloth_${_.name}`), ...[0, 1].flatMap((_) => In.map((N) => `eye${_}_${N}`)), "hairmask"], j = Object.fromEntries(await Promise.all(G.map(async (_) => [_, await Ht(A(`${_}.png`, F.build))])));
  y.length && (j.base = j.base_cloth);
  const Z = eo(j.hairmask, 0), $ = (_, N) => Z[Math.min(s.h - 1, Math.max(0, Math.round(N))) * s.w + Math.min(s.w - 1, Math.max(0, Math.round(_)))] / 255, H = new d(e, { padTop: t.padTop ?? o.view.padTop, padSide: t.padSide ?? o.view.padSide, fit: t.fit, viewport: t.viewport }), Y = { base: [0, 0, s.w, s.h], ...F.layers }, C = new i(), L = (_) => {
    const N = `cloth_${_.name}`, ie = p(Y[N], o.mesh.clothCell ?? 8, Ke(j[N]), j[N].width);
    C.attach(_.name, ie), H.addLayer(N, j[N], ie);
  };
  y.filter((_) => _.behind).forEach(L);
  // The root stays tucked behind the skirt. Integrate successive rotations
  // along the spine with a delayed tip and rotate each cross-section with it.
  const tail=j.petalTail?p([0,0,310,465],10,new Uint8Array([255]),1):null
  if(tail)H.addLayer('petalTail',j.petalTail,tail)
  function tailPose(pose){
    const unit=s.w/1230,amp=pose.tailWave||0,phase=pose.tailPhase||0
    let dx=0,dy=0,prev=0,theta=0
    for(let row=tail.rows;row>=0;row--){
      const start=row*(tail.cols+1)*2,t=1-tail.uv[start+1]
      const bend=amp*(.79*Math.sin(phase-t*1.45)+.21*Math.sin(phase*2-2.1*t))+(pose.tailRest||0)
      const angle=t*(.6+.4*t)*bend
      const mid=(theta+angle)*.5
      dx+=Math.sin(mid)*(t-prev)*736;dy+=(1-Math.cos(mid))*(t-prev)*736
      for(let col=0;col<=tail.cols;col++){
        const k=start+col*2,U=tail.uv[k],V=tail.uv[k+1]
        const offset=436*(U-.5)
        tail.pos[k]=unit*(216+offset*Math.cos(angle)+dx)
        tail.pos[k+1]=unit*(188+736*V+offset*Math.sin(angle)+dy)
      }
      theta=angle;prev=t
    }
  }
  const E = p(Y.base, o.mesh.baseCell, Ke(j.base), j.base.width, o.mesh.fine), R = [];
  for (let _ = 0; _ < E.rest.length / 2; _++) {
    const N = E.rest[_ * 2], ie = E.rest[_ * 2 + 1];
    R.push(h(N, ie, $(N, ie)));
  }
  H.addLayer("base", j.base, E, { face: !0 });
  const makeIris=(index,hint,edge,soft=F.eyes?.[index]?.irisSoft)=>{
    const key='eye'+index+'_ball'
    const fit=prepareIris(j[key],Y[key],a[index],hint,edge,false,soft)
    if(!fit)return null
    const {canvas,...geometry}=fit
    const tex=H.texture(canvas)
    canvas.width=canvas.height=1
    return {...geometry,tex}
  }
  H.irises=a.map((_,index)=>makeIris(index,F.eyes?.[index]?.iris,F.eyes?.[index]?.irisEdge))
  const T = [];
  a.forEach((_, N) => {
    for (const ie of In) {
      const we = `eye${N}_${ie}`, ue = p(Y[we], ie === "ball" ? o.mesh.eyeBallCell : o.mesh.eyeCell, ie==="ball"?new Uint8Array([255]):Ke(j[we]), ie==="ball"?1:j[we].width), fe = [];
      for (let pe = 0; pe < ue.rest.length / 2; pe++) fe.push(h(ue.rest[pe * 2], ue.rest[pe * 2 + 1], 0));
      const me = H.addLayer(we, j[we], ue, { eyeBall: ie === "ball" ? N : void 0 });
      T.push({ e: _, eye: N, part: ie, mesh: ue, W: fe, layer: me });
    }
  });
  let U = null;
  try {
    {
      const _ = await Vt(A("sprites/sprites.json")), N = Object.fromEntries(await Promise.all(Object.keys(_.layers).map(async (ie) => [ie, await Ht(A(`sprites/${ie}.png`, _.build))])));
      U = w(H, _, N, p, Ke);
    }
  } catch (_) {
    console.warn("eye / mouth sprites not loaded:", _);
  }
  y.filter((_) => !_.behind).forEach(L);
  let I = null;
  try {
    const _ = await Vt(A("overlays/overlays.json")), N = Object.fromEntries(await Promise.all(_.overlays.map(async (ie) => [ie.name, await Ht(A(`overlays/${ie.file}`))])));
    I = Ko(H, _, N, p, Ke, h, o.mesh.spriteCell, s.w, s.h, Sr);
  } catch (_) {
    t.assets?.["overlays/overlays.json"] && console.warn("overlay layers not loaded:", _);
  }
  const k = c.map((_) => {
    const N = p(Y[_.name], o.mesh.tasselCell, Ke(j[_.name]), j[_.name].width);
    return H.addLayer(_.name, j[_.name], N);
  }), q = o.hand ? p(Y.hand, o.mesh.handCell, Ke(j.hand), j.hand.width) : { rest: [], pos: [] }, J = [];
  for (let _ = 0; _ < q.rest.length / 2; _++) J.push(l(q.rest[_ * 2], q.rest[_ * 2 + 1]));
  o.hand && H.addLayer("hand", j.hand, q);
  const K = new b(), W = new pr(o.view.gazeCenter ?? [o.head.cx, o.head.cy], !!o.legs, o.arms ? o : null);
  t.lipSync !== void 0 && W.setLipSync(t.lipSync);
  const ne = /* @__PURE__ */ new Set();
  W.onMotion = (_) => {
    for (const N of ne) N(_);
  };
  let se = {}, z = 1, re = {}, M = {};
  const S = new vr(
    t.expressions === void 0 ? void 0 : dn(t.expressions),
    n
  ), O = Object.freeze([
    ...Object.entries(nt).map(([_, N]) => ({
      id: _,
      label: pn[N].label.replace(/^[a-z]/, (ie) => ie.toUpperCase()),
      custom: !1
    })),
    ...n.map(({ name: _, label: N }) => ({ id: _, label: N ?? _, custom: !0 }))
  ]);
  let B = [];
  const V = () => I?.set([.../* @__PURE__ */ new Set([...B, ...S.activeCustom?.overlays ?? []])]);
  let D = !0;
  const X = [0, 0];
  function ee(_) {
    const N = { ...W.update(_) };
    for (const [ue, fe] of Object.entries(se)) {
      const me = z * (re[ue] ?? 1);
      N[ue] = me === 1 ? fe : (N[ue] ?? 0) + (fe - (N[ue] ?? 0)) * me;
    }
    W.lipOpen !== null && (N.mouthOpen = W.P.mouthOpen, (!t.preserveMouthForm || se.mouthForm === void 0 || W.speaking && W.voiceHints?.locked) && (N.mouthForm = W.P.mouthForm));
    const ie = S.apply(N, _), we = D ? ie : N;
    if(we.motionScale!==undefined){
      we.angleY=N.angleY+(we.angleY-N.angleY)*we.motionScale
    }
    return D && S.activeCustom && W.lipOpen !== null && (we.mouthOpen = N.mouthOpen, we.mouthForm = N.mouthForm), M = we, we;
  }
  function Q(_) {
    const N = ee(_), ie = K.step(N, _), we = E.pos, ue = E.rest;
    for (let ce = 0; ce < R.length; ce++)
      v(ue[ce * 2], ue[ce * 2 + 1], R[ce], N, ie, X), we[ce * 2] = X[0], we[ce * 2 + 1] = X[1];
    const fe = (ce, Se) => U?.eyesDrawn[Se] ? 1 : ce;
    for (const ce of T) {
      const Se = fe(ce.eye === 0 ? N.eyeROpen : N.eyeLOpen, ce.eye), Ue = ce.eye === 0 ? N.eyeSmile : N.eyeSmileL ?? N.eyeSmile;
      ce.layer.alpha = m(ce.part, Se, Ue);
      const He = ce.mesh.rest, Ze = ce.mesh.pos;
      for (let Je = 0; Je < ce.W.length; Je++) {
        const bn = He[Je * 2], go = He[Je * 2 + 1];
        v(bn, g(ce.e, ce.part, bn, go, Se, Ue), ce.W[Je], N, ie, X), Ze[Je * 2] = X[0], Ze[Je * 2 + 1] = X[1];
      }
    }
    if(tail)tailPose(N)
    const me = U?.update(N, ie, _, qo(S.activeCustom, S.name, W.mode === "manual" ? null : W.expr));
    if (me) for (const ce of T) me.eyes[ce.eye] && (ce.layer.alpha = 0);
    I?.update(N, ie, v, X);
    const pe = q.pos, ye = q.rest, $e = u(N);
    for (let ce = 0; ce < J.length; ce++)
      f(ye[ce * 2], ye[ce * 2 + 1], J[ce], N, $e, X), pe[ce * 2] = X[0], pe[ce * 2 + 1] = X[1];
    K.chains.forEach((ce, Se) => Or(ce, k[Se].mesh)), y.length && (C.step(N, _, ie), C.deform());
    const [irisDX,irisDY]=irisShift(H.irises,N,o.view.irisTravel??7);
    H.draw({
      angleX: N.angleX,
      angleY: N.angleY,
      angleZ: N.angleZ,
      eyes: [
        fe(N.eyeROpen, 0),
        N.eyeSmile,
        irisDX,irisDY,
        fe(N.eyeLOpen, 1),
        N.eyeSmileL ?? N.eyeSmile,
        irisDX,irisDY
      ],
      // with sprites the drawn mouths replace the shader-painted one
      mouthOpen: me?.mouthDrawn ? 0 : N.mouthOpen,
      mouthForm: N.mouthForm,
      cheek: N.blush,
      feeling:[N.wet||0,N.heat||0,N.tearAge||0,0],
      ears:[0,1].flatMap(j=>{const z=o.tsZones?.filter(z=>z.name.endsWith(' ear')&&z.power)[j];return z?[z.cx,z.cy,z.rx,z.ry]:[0,0,0,0]}),
      showMesh: !1,
      originalAlpha: 0,
      joints: []
    });
  }
  let ae = 0, te = performance.now(), oe = !1;
  const le = (_) => {
    const N = Math.min(0.05, (_ - te) / 1e3);
    te = _, Q(N), ae = requestAnimationFrame(le);
  };
  return t.manual || (ae = requestAnimationFrame(le)), {
    motions: [
      ...Object.entries(fn).map(([_, N]) => ({ id: _, label: N.label, idle: !1 })),
      ...Object.entries(mn).map(([_, N]) => ({ id: _, label: N.label, idle: !0 }))
    ],
    expressions: O,
    setParameters(_, N = 1, ie = {}) {
      se = { ..._ }, z = Math.min(1, Math.max(0, Number(N) || 0)), re = Object.fromEntries(Object.entries(ie ?? {}).map(([we, ue]) => [we, Math.min(1, Math.max(0, Number(ue) || 0))]));
    },
    // During a drag, rebuild only this eye's small texture. The final
    // export passes the same coordinates through the regular load path.
    setIrisFit(index,hint,edge,soft){
      if(oe||!(index===0||index===1))return false
      const next=makeIris(index,hint,edge,soft)
      if(!next)return false
      const old=H.irises[index]
      H.irises[index]=next
      if(old)H.gl.deleteTexture(old.tex)
      return true
    },
    setIrisSoftness(value){
      if(!Number.isFinite(value))return
      for(let i=0;i<2;i++){
        const eye=F.eyes?.[i]
        this.setIrisFit(i,eye?.iris,eye?.irisEdge,value<0?eye?.irisSoft:value)
      }
    },
    getIrisState(){
      return {offset:irisShift(H.irises,M,o.view.irisTravel??7),eyes:H.irises.map(i=>i&&[i.cx,i.cy,i.r])}
    },
    getParameters() {
      return { ...M };
    },
    /** 0..1 loudness of the voice being played (e.g. normalised RMS). */
    setVoiceLevel(_) {
      W.setVoiceLevel(_);
    },
    setVoiceVowel(_, N) {
      W.setVoiceVowel(_, N);
    },
    getVoiceVowel() {
      return W.getVoiceVowel();
    },
    /** Partial mouth-movement settings; omitted fields retain their current values. */
    setLipSync(_) {
      W.setLipSync(_);
    },
    /** true while TTS audio is playing: idle motions pause and the head nods along. */
    setSpeaking(_) {
      W.setSpeaking(_);
    },
    /** AITuber OnAir emotion tag: happy / sad / angry / surprised / relaxed / neutral (or null). */
    setEmotion(_, N) {
      W.setEmotion(_, N);
    },
    /** Live expression layered over tracking (see OVERLAY_EXPRESSIONS); 'neutral' clears it. */
    // parameters:false selects drawn expression sprites without changing numeric parameters.
    setExpression(_, { parameters: N = !0 } = {}) {
      S.set(_), D = N, n.length && V();
    },
    /** Show the named overlay layers (built/overlays/overlays.json) and hide the others. */
    setOverlays(_) {
      if (!n.length) {
        I?.set(_);
        return;
      }
      B = [..._], V();
    },
    /**
     * @overload
     * @param {{ includeCustom: true }} options
     * @returns {{ name: string, active: boolean }}
     */
    /**
     * @overload
     * @returns {{ name: keyof typeof OVERLAY_EXPRESSIONS, active: boolean }}
     */
    /** @param {{ includeCustom?: boolean }} [options] */
    getExpression({ includeCustom: _ = !1 } = {}) {
      return { name: _ || !S.activeCustom ? S.name : "neutral", active: S.active };
    },
    /** How much the head moves with the voice while speaking (1 = default, calmer below). */
    setTalkGain(_) {
      W.talkGain = Math.max(0, Number(_) || 0);
    },
    /** Play a motion or idle motion by id (see `motions`). */
    play(_) {
      W.hasMotion(_) && W.playMotion(_);
    },
    /** Move the mouth through the vowels of kana text (no audio; for previews). */
    speakKana(_, N) {
      W.speakKana(String(_ ?? ""), N);
    },
    holdMouth(_) {
      W.holdMouth(_);
    },
    stopLipSync() {
      W.stopLipSync();
    },
    getLipSyncState() {
      return W.getLipSyncState();
    },
    setAutoIdle(_) {
      W.autoIdle = !!_;
    },
    setLighting(_) {
      H.setLighting(_);
    },
    /** Show { scale, x, y } of the source image from the next frame; null restores the configured fit and padding. */
    setViewport(_) {
      H.setViewport(_);
    },
    getLightingStats() {
      return { ...H.lightingStats };
    },
    setAutoMotion(_) {
      W.autoMotion = !!_;
    },
    /** Hair / tassel sway multiplier (1 = default). */
    setSwayGain(_) {
      K.gain = _, C.gain = _;
    },
    setClothTuning(_, N) {
      C.setTuning(_, N);
    },
    /** Called with the motion id when a motion starts and with null when it ends. */
    onMotion(_) {
      return ne.add(_), () => ne.delete(_);
    },
    /** Advance the simulation by `sec` and draw (for tests / hidden tabs). */
    filmMode(active){cancelAnimationFrame(ae);if(!active&&!oe){te=performance.now();ae=requestAnimationFrame(le)}},
    advance(_, N = 60) {
      if (!oe)
        if (_ === 0) Q(0);
        else for (let ie = 0; ie < Math.round(_ * N); ie++) Q(1 / N);
    },
    /** Update motion and lip sync without drawing a hidden preview. */
    advanceParameters(_) {
      oe || ee(_);
    },
    destroy() {
      oe || (oe = !0, cancelAnimationFrame(ae), ne.clear(), H.destroy());
    }
  };
}
const os = Object.keys(nt);
async function kr(e, t) {
  return Tr(e, { ...t, rig: hn(t.rig) });
}
const $t = (e, t = 0, n = 1) => Math.min(n, Math.max(t, e)), gt = 512, Fe = 10, Rt = 125, Lt = 25, Ye = 135, yt = (e) => ({ level: e, vowel: null, confidence: 0 });
function to(e, t = 1) {
  if (!e.length) return 0;
  let n = 0;
  for (const r of e) n += r * r;
  const o = (Math.sqrt(n / e.length) - 8e-3) * $t(Number.isFinite(t) ? t : 0, 0, 10) * 5;
  return Number.isFinite(o) ? $t(o) : 0;
}
function Rr({ gain: e = 1 } = {}) {
  const t = new Float64Array(gt), n = new Float64Array(gt), o = new Float64Array(gt), r = new Float64Array(gt), s = new Float64Array(Fe + 1), a = new Float64Array(Fe + 1), h = new Float64Array(Ye * Fe), v = new Float64Array(Ye * Fe), g = new Float64Array(Ye), m = new Float64Array(Ye), l = new Float64Array(Ye + 1);
  let u = new Float64Array(0), f = 1, c = 0, d = 0, p = 0, b = 0, i = 0, y = !1;
  function w(L) {
    d = L, f = Math.max(1, Math.min(Math.round(L / 8e3), Math.floor(L / 7200))), c = L / f;
    const E = 6 * f;
    u = new Float64Array(2 * E + 1);
    const R = 0.43 / f;
    let T = 0;
    for (let U = -E; U <= E; U++) {
      const k = (U === 0 ? 2 * R : Math.sin(2 * Math.PI * R * U) / (Math.PI * U)) * (0.5 + 0.5 * Math.cos(Math.PI * U / E));
      u[U + E] = k, T += k;
    }
    for (let U = 0; U < u.length; U++) u[U] /= T;
    for (let U = 0; U < Ye; U++) {
      const I = 2 * Math.PI * (Rt + U * Lt) / c;
      g[U] = 2 * Math.cos(I);
      for (let k = 0; k < Fe; k++)
        h[U * Fe + k] = Math.cos(I * (k + 1)), v[U * Fe + k] = Math.sin(I * (k + 1));
    }
  }
  function x(L) {
    const E = Math.min(gt, Math.floor((L.length - u.length) / f) + 1);
    if (E < 105) return 0;
    let R = 0;
    const T = L.length - u.length - (E - 1) * f;
    for (let U = 0; U < E; U++) {
      let I = 0;
      const k = T + U * f;
      for (let q = 0; q < u.length; q++) I += L[k + q] * u[q];
      t[U] = I, R += I;
    }
    R /= E;
    for (let U = 0; U < E; U++) t[U] -= R;
    return E;
  }
  function A(L, E) {
    const R = Math.max(2, Math.floor(c / 425)), T = Math.min(Math.floor(c / 55), Math.floor(E * 0.52));
    let U = 0, I = 0, k = 0, q = 0;
    for (let J = R; J <= T; J++) {
      let K = 0, W = 0, ne = 0;
      for (let z = J; z < E; z++) {
        const re = L[z], M = L[z - J];
        K += re * M, W += re * re, ne += M * M;
      }
      const se = K / (Math.sqrt(W * ne) || 1);
      if (U > I && U >= se && U > k) {
        k = U;
        const z = 0.5 * (I - se) / (I - 2 * U + se);
        if (q = J - 1 + z, k >= 0.84) break;
      }
      I = U, U = se;
    }
    return i = k, q;
  }
  function F(L) {
    const E = A(t, L);
    if (i >= 0.48) return c / E;
    let R = t[0];
    const T = 1 - Math.exp(-2 * Math.PI * 680 / c);
    for (let I = 0; I < L; I++)
      R += T * (t[I] - R), o[I] = R;
    const U = A(o, L);
    return i < 0.66 ? 0 : P(U, L) >= 0.32 ? c / U : 0;
  }
  function P(L, E) {
    let R = 0, T = 0, U = 0;
    const I = Math.ceil(L), k = I - L;
    for (let q = I; q < E; q++) {
      const J = t[q - I], K = t[q - I + 1], W = t[q], ne = J + (K - J) * k;
      R += W * ne, T += W * W, U += ne * ne;
    }
    return R / (Math.sqrt(T * U) || 1);
  }
  function G(L) {
    if (p !== L) {
      p = L;
      for (let T = 0; T < L; T++) n[T] = 0.5 - 0.5 * Math.cos(2 * Math.PI * T / (L - 1));
    }
    let E = t[0];
    for (let T = 0; T < L; T++) {
      const U = t[T];
      o[T] = U * n[T], r[T] = (U - 0.7 * E) * n[T], E = U;
    }
    for (let T = 0; T <= Fe; T++) {
      let U = 0;
      for (let I = T; I < L; I++) U += r[I] * r[I - T];
      s[T] = U;
    }
    a.fill(0);
    let R = s[0] * 1.0001;
    if (R < 1e-9) return !1;
    for (let T = 1; T <= Fe; T++) {
      let U = s[T];
      for (let k = 1; k < T; k++) U += a[k] * s[T - k];
      const I = $t(-U / R, -0.999, 0.999);
      for (let k = 1; k * 2 <= T; k++) {
        const q = T - k, J = a[k], K = a[q];
        a[k] = J + I * K, a[q] = K + I * J;
      }
      if (a[T] = I, R *= 1 - I * I, T === 2 && R < 1e-3 * s[0]) return !1;
    }
    for (let T = 0; T < Ye; T++) {
      let U = 1, I = 0;
      for (let k = 0; k < Fe; k++)
        U += a[k + 1] * h[T * Fe + k], I += a[k + 1] * v[T * Fe + k];
      m[T] = -Math.log(U * U + I * I + 1e-12);
    }
    return !0;
  }
  function j(L, E) {
    let R = 0, T = 0;
    for (let U = 0; U < E; U++) {
      const I = o[U] + L * R - T;
      T = R, R = I;
    }
    return Math.max(0, R * R + T * T - L * R * T);
  }
  function Z(L, E) {
    const R = c / L, T = P(R, E), U = P(2 * R, E), I = 2 * Math.PI * L / c;
    let k = 0, q = 0, J = 0, K = 0, W = j(2 * Math.cos(I * 0.5), E);
    for (let se = 1; se * L < 2900; se++) {
      const z = j(2 * Math.cos(I * se), E), re = j(2 * Math.cos(I * (se + 0.5)), E);
      k += z, q += 0.5 * (W + re);
      const M = z - Math.max(W, re);
      M > J ? (K = J, J = M) : K = Math.max(K, M), W = re;
    }
    const ne = T >= 0.65 ? T >= 0.82 || U >= 0.33 : T >= 0.52 && U >= 0.75;
    return y = k > 2.55 * q && ne, T >= 0.44 && k > 1.35 * q && K > 4e-3 * J;
  }
  function $(L) {
    for (let E = 0; E < Ye; E++)
      l[E + 1] = l[E] + j(g[E], L);
  }
  function H(L, E) {
    const R = Math.max(0, Math.ceil((L * b - Rt) / Lt)), T = Math.min(Ye, Math.ceil((E * b - Rt) / Lt));
    return 10 * Math.log10(Math.max(0, l[T] - l[R]) / Math.max(1, T - R) + 1e-15);
  }
  function Y(L, E) {
    let R = -1 / 0;
    for (let T = L + 60; T <= E - 60; T += 30) R = Math.max(R, H(T - 60, T + 60));
    return R;
  }
  function C(L) {
    let E = 0, R = 0, T = !1;
    for (let te = 1; te < Ye - 1; te++) {
      const oe = m[te - 1], le = m[te], he = m[te + 1];
      if (le <= oe || le < he) continue;
      const _ = 0.5 * (oe - he) / (oe - 2 * le + he), N = (Rt + (te + _) * Lt) / b;
      !E && N >= 155 && N <= 1080 ? E = N : !R && N >= Math.max(680, E + 180) && N <= 1810 && (R = N), N >= 1700 && N <= 3300 && (T = !0);
    }
    const U = H(0, 430), I = H(430, 700) - U, k = H(700, 1050) - U, q = H(1050, 1550) - U, J = H(1550, 2150) - U, K = H(2150, 3300) - U, W = Y(1850, 3130) - U, ne = Y(730, 1550) - U, se = W - (H(1480, 1800) - U), z = ne - W, re = E >= 650 && E <= 1050 && R > 1130 && R < 1665 && k > -12, M = E >= 390 && E < 630 && R >= 690 && R <= 1140 && z > 7, S = E >= 180 && E < 445 && R >= 1050 && (R < 1670 && q > k - 1 || R >= 1600 && J > k + 3 && J > K + 3), O = T && E <= 620 && se > 8 && z < 0;
    if (!y && !re && !M && !S && !O) return yt(L);
    if (E >= 645 && k > -15 && (R > 1075 || k > 2 || z > 8 && k > I + 3) || k > -12 && z > 13 && k > I + 1.5 && (E >= 540 || R > 680 && R < 885 || !E))
      return { level: L, vowel: "a", confidence: 0.85 };
    const B = R >= 1050 && R < 1665 && (q > Math.max(I - 4, J + 2) && z > -1 || q > k - 3 && z > 2 && se < 7), V = R >= 1590 && E <= 407 && k < -20 && J > k + 2 && J > K + 2 && se < 7;
    if ((B || V) && E > 0 && E < 445) return { level: L, vowel: "u", confidence: 0.82 };
    const X = se >= 5.2 && (W > -28.4 || se > 7.5), ee = W > -26.5 && se >= 2.8 && z < 2.4 && E > 0 && E <= 300;
    if (T && (X || ee) && z < 5 && (E > 0 && E <= 333 && (I < -8.5 || z < -13 && se > 16) || E <= 385 && z < -15 && se > 13 && k < -11))
      return { level: L, vowel: "i", confidence: ee && !X ? 0.68 : 0.84 };
    if (E >= 350 && E < 650 && R > 0 && R < 1150 && z > 4.7 && (I > -10 || k - q > 5)) return { level: L, vowel: "o", confidence: 0.82 };
    if (E >= 315 && E <= 395 && k < -22 && I < -9 && W < -20 && se < 9.5 && z > -7.5) return { level: L, vowel: "u", confidence: 0.74 };
    if (T && E >= 325 && E < 640 && I > -13 && k < I - 3 && z < 10.5 && (se > 5 || I - k > 11 && W > -24 || z < -1 && W > -10))
      return { level: L, vowel: "e", confidence: 0.78 };
    const ae = E >= 340 && (!R || R < 1060 || I > -6) || !E && I > -15 || R > 0 && R < 845 || I > -12 && k - q > 6.5 && k > -23 && E >= 307;
    return z > 5 && (I > -17 || k > -18) && k - q > 3.7 && ae ? { level: L, vowel: "o", confidence: 0.74 } : E > 0 && E < 451 && I > -17 && (z > 4.9 && (ne > -26 || R > 0) || R >= 1050 && se < 6) ? { level: L, vowel: "u", confidence: 0.7 } : yt(L);
  }
  return {
    reset() {
      b = 0;
    },
    analyze(L, E) {
      const R = to(L, e);
      if (!(R > 0.025) || !Number.isFinite(E) || E < 8e3) return yt(R);
      d !== E && w(E);
      const T = x(L);
      if (!T) return yt(R);
      const U = F(T);
      if (!U || !G(T) || !Z(U, T)) return yt(R);
      const I = $t(1 + (U - 145) * 85e-5, 0.93, 1.12);
      return b = b ? b + 0.06 * (I - b) : I, $(T), C(R);
    }
  };
}
const Nn = /* @__PURE__ */ new WeakMap();
function rs(e, t, n = {}) {
  const o = "context" in t ? t : void 0, r = "getAudioTracks" in t ? t : void 0, s = !o && !r ? t : void 0, a = s ? Nn.get(s) : void 0, h = o?.context ?? a?.input.context;
  if (n.context && h && n.context !== h)
    throw new TypeError("The source belongs to a different audio context.");
  const v = !h && !n.context ? new AudioContext() : void 0, g = h ?? n.context ?? v, m = n.connectToDestination ?? !!s, l = {};
  let u = a, f, c, d = !1;
  try {
    if (c = g.createAnalyser(), c.fftSize = 2048, s && !u && (u = { input: g.createMediaElementSource(s), monitoring: !1, users: /* @__PURE__ */ new Set(), audible: /* @__PURE__ */ new Set() }, Nn.set(s, u)), f = o ?? u?.input ?? g.createMediaStreamSource(r), f.connect(c), d = !0, u) {
      const j = m || u.audible.size > 0;
      j !== u.monitoring && (j ? f.connect(g.destination) : f.disconnect(g.destination), u.monitoring = j), u.users.add(l), m && u.audible.add(l);
    } else m && c.connect(g.destination);
  } catch (j) {
    throw d && f?.disconnect(c), c?.disconnect(), (!s || !u) && v?.close().catch(() => {
    }), j;
  }
  let p = n.gain ?? 1, b = n.detectVowels ?? !0, i, y = !1, w = -1 / 0;
  const x = new Float32Array(c.fftSize), A = Rr(), F = () => {
    i !== void 0 && cancelAnimationFrame(i), i = void 0, w = -1 / 0, A.reset(), e.setSpeaking(!1), e.setVoiceLevel(0), e.setVoiceVowel(null);
  }, P = (j) => {
    if (i = void 0, y || s && (s.paused || s.ended)) return;
    c.getFloatTimeDomainData(x);
    const Z = to(x, p);
    if (Z >= (j < w ? 0.035 : 0.075) && (w = j + 180), e.setSpeaking(j < w), e.setVoiceLevel(Z), b && Z > 0.025) {
      const $ = A.analyze(x, g.sampleRate);
      $.vowel !== null && e.setVoiceVowel($.vowel, $.confidence);
    }
    !y && (!s || !s.paused && !s.ended) && (i = requestAnimationFrame(P));
  }, G = () => {
    y || (!o && g.state === "suspended" && g.resume().catch(() => {
    }), i === void 0 && (i = requestAnimationFrame(P)));
  };
  return s?.addEventListener("play", G), s?.addEventListener("pause", F), s?.addEventListener("ended", F), b || e.setVoiceVowel(null), (!s || !s.paused && !s.ended) && G(), {
    setGain(j) {
      p = j;
    },
    setDetectVowels(j) {
      y || b === j || (b = j, A.reset(), j || e.setVoiceVowel(null));
    },
    disconnect() {
      if (!y) {
        y = !0, s?.removeEventListener("play", G), s?.removeEventListener("pause", F), s?.removeEventListener("ended", F);
        try {
          try {
            f.disconnect(c);
          } catch {
          }
          c.disconnect(), u ? (u.users.delete(l), u.audible.delete(l), u.users.size && !u.audible.size && u.monitoring && (f.disconnect(g.destination), u.monitoring = !1)) : v?.state !== "closed" && v?.close().catch(() => {
          });
        } finally {
          F();
        }
      }
    }
  };
}
function ht(e) {
  if (!e || typeof e != "object" || Array.isArray(e))
    throw new Error("avatar.json: expected an object");
  const t = e, n = [];
  t.format !== "mesh-avatar" && n.push('avatar.json.format: expected "mesh-avatar"'), t.version !== 1 && n.push(`avatar.json.version: unsupported version ${JSON.stringify(t.version) ?? "missing"} (expected 1)`), (typeof t.name != "string" || !t.name.trim()) && n.push("avatar.json.name: expected a non-empty string");
  const o = { format: "mesh-avatar", version: 1, name: t.name };
  if(Array.isArray(t.motion)&&t.motion.length<=16&&t.motion.every(row=>Array.isArray(row)&&row.length===7&&typeof row[0]==="string"&&row[0].length<64&&row.slice(1).every(x=>Number.isFinite(x)&&Math.abs(x)<16384)&&row[3]>0&&row[4]>0))o.motion=t.motion
  for (const r of ["author", "license", "thumbnail", "source"])
    t[r] !== void 0 && (typeof t[r] != "string" ? n.push(`avatar.json.${r}: expected a string`) : o[r] = t[r]);
  if (t.studio !== void 0) {
    const r = t.studio;
    !r || typeof r != "object" || Array.isArray(r) || !("version" in r) || typeof r.version != "string" || !r.version.trim() ? n.push("avatar.json.studio.version: expected a non-empty string") : o.studio = { version: r.version };
  }
  if (t.lipSync !== void 0)
    try {
      o.lipSync = un(t.lipSync);
    } catch (r) {
      n.push(`avatar.json.lipSync: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (t.expressions !== void 0)
    try {
      o.expressions = dn(t.expressions);
    } catch (r) {
      n.push(`avatar.json.expressions: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (t.customExpressions !== void 0)
    try {
      o.customExpressions = Qn(t.customExpressions);
    } catch (r) {
      n.push(`avatar.json.customExpressions: ${r instanceof Error ? r.message : String(r)}`);
    }
  if (n.length) throw new Error(n.join(`
`));
  return o;
}
function no(e) {
  return ht({ format: "mesh-avatar", version: 1, name: e });
}
const _t = (e) => !!e && typeof e == "object" && !Array.isArray(e), Qe = (e, t) => Array.isArray(e) && e.length === t && e.every((n) => typeof n == "number" && Number.isFinite(n)), Zt = (e, t) => Object.hasOwn(e, t);
function oo(e) {
  const t = [];
  function n(f, c = !0) {
    if (!Zt(e, f)) {
      c && t.push(`${f}: missing file`);
      return;
    }
    const d = e[f];
    if (!(d instanceof Uint8Array)) {
      t.push(`${f}: JSON bytes are required`);
      return;
    }
    let p;
    try {
      p = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(d));
    } catch {
      t.push(`${f}: invalid UTF-8 JSON`);
      return;
    }
    if (!_t(p)) {
      t.push(`${f}: expected an object`);
      return;
    }
    return p;
  }
  function o(f, c, d = !0) {
    return f.version === 1 || d && f.version === void 0 ? !0 : (t.push(`${c}.version: unsupported version ${JSON.stringify(f.version) ?? "missing"} (expected 1)`), !1);
  }
  function r(f) {
    if (!Zt(e, f)) {
      t.push(`${f}: missing file`);
      return;
    }
    const c = e[f], d = c instanceof Uint8Array ? c.byteLength : c?.size;
    (!Number.isSafeInteger(d) || d <= 0) && t.push(`${f}: expected a non-empty file`);
  }
  function s(f, c, d, p) {
    if (!_t(f)) {
      t.push(`${c}.layers: expected a layer rectangle map`);
      return;
    }
    for (const [b, i] of Object.entries(f)) {
      const y = `${c}.layers.${b}`;
      if (!/^[A-Za-z0-9_-]+$/.test(b)) {
        t.push(`${y}: expected a safe layer name (letters, digits, hyphens or underscores)`);
        continue;
      }
      !Qe(i, 4) || !i.every(Number.isInteger) || i[0] < 0 || i[1] < 0 || i[2] <= 0 || i[3] <= 0 ? t.push(`${y}: expected [x, y, width, height] with non-negative integer origins and positive integer dimensions`) : p && (i[0] + i[2] > p[0] || i[1] + i[3] > p[1]) && t.push(`${y}: rectangle must stay inside the image`), r(`${d}/${b}.png`);
    }
    return f;
  }
  function a(f, c) {
    (typeof f.build != "string" || !f.build.trim()) && t.push(`${c}.build: expected a non-empty string`);
  }
  const h = n("avatar.json", !1);
  if (h)
    try {
      ht(h);
    } catch (f) {
      t.push(f.message);
    }
  const v = n("rig.json");
  let g;
  if (v && o(v, "rig.json", !1)) {
    const f = Hn(v);
    t.push(...f.map((c) => `rig.json: ${c}`)), f.length || (g = v);
  }
  r("built/base.png"), r("built/hairmask.png"), g?.cloth?.length && r("built/base_cloth.png");
  const m = n("built/layers.json");
  if (m && o(m, "built/layers.json")) {
    a(m, "built/layers.json");
    let f;
    !Qe(m.size, 2) || !m.size.every((d) => Number.isInteger(d) && d > 0) ? t.push("built/layers.json.size: expected [width, height] with positive integer dimensions") : (f = m.size, g && (f[0] !== g.image.width || f[1] !== g.image.height) && t.push("built/layers.json.size: must match rig.json.image"));
    const c = s(m.layers, "built/layers.json", "built", f);
    if (g && c) {
      const d = [
        ...g.eyes.flatMap((p, b) => ["ball", "low", "crease", "lash"].map((i) => `eye${b}_${i}`)),
        ...g.hand ? ["hand"] : [],
        ...(g.accessories ?? []).map((p) => p.name),
        ...(g.cloth ?? []).map((p) => `cloth_${p.name}`)
      ];
      for (const p of d) Zt(c, p) || t.push(`built/layers.json.layers.${p}: missing required layer`);
    }
    !Array.isArray(m.eyes) || m.eyes.length !== 2 ? t.push("built/layers.json.eyes: expected two eye curves") : m.eyes.forEach((d, p) => {
      const b = `built/layers.json.eyes[${p}]`;
      if (!_t(d)) {
        t.push(`${b}: expected an object`);
        return;
      }
      if(d.irisEdge!==undefined&&(!Qe(d.irisEdge,12)||d.irisEdge.some(val=>val<.42||val>1.65)||!Qe(d.iris,3)))t.push(b+'.irisEdge: invalid iris boundary')
      Qe([d.x0, d.x1], 2) && d.x0 < d.x1 || t.push(`${b}: expected finite x0 < x1`);
      for (const y of ["top", "bot"])
        Qe(d[y], 24) || t.push(`${b}.${y}: expected 24 finite numbers`);
      if (Qe(d.top, 24) && Qe(d.bot, 24) && d.top.some((y, w) => y > d.bot[w]) && t.push(`${b}.top: must not exceed bottom curve`), g) for (const y of ["x0", "x1", "top", "bot"]) {
        const w = d[y], x = g.eyes[p][y];
        (Array.isArray(x) ? Qe(w, x.length) && w.every((F, P) => F === x[P]) : w === x) || t.push(`${b}.${y}: must match rig.json.eyes[${p}].${y}`);
      }
    });
  }
  const l = n("built/sprites/sprites.json", !1);
  l && o(l, "built/sprites/sprites.json") && (a(l, "built/sprites/sprites.json"), s(l.layers, "built/sprites/sprites.json", "built/sprites", g ? [g.image.width, g.image.height] : void 0));
  const u = n("built/overlays/overlays.json", !1);
  if (u && o(u, "built/overlays/overlays.json"))
    if (!Array.isArray(u.overlays)) t.push("built/overlays/overlays.json.overlays: expected an array");
    else {
      const f = /* @__PURE__ */ new Set();
      for (const [c, d] of u.overlays.entries()) {
        const p = `built/overlays/overlays.json.overlays[${c}]`;
        if (!_t(d) || typeof d.name != "string" || !/^[A-Za-z0-9_-]+$/.test(d.name) || typeof d.file != "string" || !/^[A-Za-z0-9_-]+\.png$/.test(d.file)) {
          t.push(`${p}: expected { name, file } with safe names`);
          continue;
        }
        f.has(d.name) && t.push(`${p}.name: duplicate overlay name`), f.add(d.name), r(`built/overlays/${d.file}`);
      }
    }
  return t;
}
var xe = Uint8Array, Le = Uint16Array, gn = Int32Array, Bt = new xe([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]), It = new xe([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]), en = new xe([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]), ro = function(e, t) {
  for (var n = new Le(31), o = 0; o < 31; ++o)
    n[o] = t += 1 << e[o - 1];
  for (var r = new gn(n[30]), o = 1; o < 30; ++o)
    for (var s = n[o]; s < n[o + 1]; ++s)
      r[s] = s - n[o] << 5 | o;
  return { b: n, r };
}, so = ro(Bt, 2), ao = so.b, tn = so.r;
ao[28] = 258, tn[258] = 28;
var io = ro(It, 0), Lr = io.b, Yn = io.r, nn = new Le(32768);
for (var ve = 0; ve < 32768; ++ve) {
  var Ge = (ve & 43690) >> 1 | (ve & 21845) << 1;
  Ge = (Ge & 52428) >> 2 | (Ge & 13107) << 2, Ge = (Ge & 61680) >> 4 | (Ge & 3855) << 4, nn[ve] = ((Ge & 65280) >> 8 | (Ge & 255) << 8) >> 1;
}
var Xe = (function(e, t, n) {
  for (var o = e.length, r = 0, s = new Le(t); r < o; ++r)
    e[r] && ++s[e[r] - 1];
  var a = new Le(t);
  for (r = 1; r < t; ++r)
    a[r] = a[r - 1] + s[r - 1] << 1;
  var h;
  if (n) {
    h = new Le(1 << t);
    var v = 15 - t;
    for (r = 0; r < o; ++r)
      if (e[r])
        for (var g = r << 4 | e[r], m = t - e[r], l = a[e[r] - 1]++ << m, u = l | (1 << m) - 1; l <= u; ++l)
          h[nn[l] >> v] = g;
  } else
    for (h = new Le(o), r = 0; r < o; ++r)
      e[r] && (h[r] = nn[a[e[r] - 1]++] >> 15 - e[r]);
  return h;
}), qe = new xe(288);
for (var ve = 0; ve < 144; ++ve)
  qe[ve] = 8;
for (var ve = 144; ve < 256; ++ve)
  qe[ve] = 9;
for (var ve = 256; ve < 280; ++ve)
  qe[ve] = 7;
for (var ve = 280; ve < 288; ++ve)
  qe[ve] = 8;
var Mt = new xe(32);
for (var ve = 0; ve < 32; ++ve)
  Mt[ve] = 5;
var _r = /* @__PURE__ */ Xe(qe, 9, 0), Fr = /* @__PURE__ */ Xe(qe, 9, 1), jr = /* @__PURE__ */ Xe(Mt, 5, 0), $r = /* @__PURE__ */ Xe(Mt, 5, 1), Wt = function(e) {
  for (var t = e[0], n = 1; n < e.length; ++n)
    e[n] > t && (t = e[n]);
  return t;
}, Ie = function(e, t, n) {
  var o = t / 8 | 0;
  return (e[o] | e[o + 1] << 8) >> (t & 7) & n;
}, Gt = function(e, t) {
  var n = t / 8 | 0;
  return (e[n] | e[n + 1] << 8 | e[n + 2] << 16) >> (t & 7);
}, yn = function(e) {
  return (e + 7) / 8 | 0;
}, At = function(e, t, n) {
  return (t == null || t < 0) && (t = 0), (n == null || n > e.length) && (n = e.length), new xe(e.subarray(t, n));
}, Ur = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
  // determined by unknown compression method
], Oe = function(e, t, n) {
  var o = new Error(t || Ur[e]);
  if (o.code = e, Error.captureStackTrace && Error.captureStackTrace(o, Oe), !n)
    throw o;
  return o;
}, Br = function(e, t, n, o) {
  var r = e.length, s = o ? o.length : 0;
  if (!r || t.f && !t.l)
    return n || new xe(0);
  var a = !n, h = a || t.i != 2, v = t.i;
  a && (n = new xe(r * 3));
  var g = function(M) {
    var S = n.length;
    if (M > S) {
      var O = new xe(Math.max(S * 2, M));
      O.set(n), n = O;
    }
  }, m = t.f || 0, l = t.p || 0, u = t.b || 0, f = t.l, c = t.d, d = t.m, p = t.n, b = r * 8;
  do {
    if (!f) {
      m = Ie(e, l, 1);
      var i = Ie(e, l + 1, 3);
      if (l += 3, i)
        if (i == 1)
          f = Fr, c = $r, d = 9, p = 5;
        else if (i == 2) {
          var A = Ie(e, l, 31) + 257, F = Ie(e, l + 10, 15) + 4, P = A + Ie(e, l + 5, 31) + 1;
          l += 14;
          for (var G = new xe(P), j = new xe(19), Z = 0; Z < F; ++Z)
            j[en[Z]] = Ie(e, l + Z * 3, 7);
          l += F * 3;
          for (var $ = Wt(j), H = (1 << $) - 1, Y = Xe(j, $, 1), Z = 0; Z < P; ) {
            var C = Y[Ie(e, l, H)];
            l += C & 15;
            var y = C >> 4;
            if (y < 16)
              G[Z++] = y;
            else {
              var L = 0, E = 0;
              for (y == 16 ? (E = 3 + Ie(e, l, 3), l += 2, L = G[Z - 1]) : y == 17 ? (E = 3 + Ie(e, l, 7), l += 3) : y == 18 && (E = 11 + Ie(e, l, 127), l += 7); E--; )
                G[Z++] = L;
            }
          }
          var R = G.subarray(0, A), T = G.subarray(A);
          d = Wt(R), p = Wt(T), f = Xe(R, d, 1), c = Xe(T, p, 1);
        } else
          Oe(1);
      else {
        var y = yn(l) + 4, w = e[y - 4] | e[y - 3] << 8, x = y + w;
        if (x > r) {
          v && Oe(0);
          break;
        }
        h && g(u + w), n.set(e.subarray(y, x), u), t.b = u += w, t.p = l = x * 8, t.f = m;
        continue;
      }
      if (l > b) {
        v && Oe(0);
        break;
      }
    }
    h && g(u + 131072);
    for (var U = (1 << d) - 1, I = (1 << p) - 1, k = l; ; k = l) {
      var L = f[Gt(e, l) & U], q = L >> 4;
      if (l += L & 15, l > b) {
        v && Oe(0);
        break;
      }
      if (L || Oe(2), q < 256)
        n[u++] = q;
      else if (q == 256) {
        k = l, f = null;
        break;
      } else {
        var J = q - 254;
        if (q > 264) {
          var Z = q - 257, K = Bt[Z];
          J = Ie(e, l, (1 << K) - 1) + ao[Z], l += K;
        }
        var W = c[Gt(e, l) & I], ne = W >> 4;
        W || Oe(3), l += W & 15;
        var T = Lr[ne];
        if (ne > 3) {
          var K = It[ne];
          T += Gt(e, l) & (1 << K) - 1, l += K;
        }
        if (l > b) {
          v && Oe(0);
          break;
        }
        h && g(u + 131072);
        var se = u + J;
        if (u < T) {
          var z = s - T, re = Math.min(T, se);
          for (z + u < 0 && Oe(3); u < re; ++u)
            n[u] = o[z + u];
        }
        for (; u < se; ++u)
          n[u] = n[u - T];
      }
    }
    t.l = f, t.p = k, t.b = u, t.f = m, f && (m = 1, t.m = d, t.d = c, t.n = p);
  } while (!m);
  return u != n.length && a ? At(n, 0, u) : n.subarray(0, u);
}, Pe = function(e, t, n) {
  n <<= t & 7;
  var o = t / 8 | 0;
  e[o] |= n, e[o + 1] |= n >> 8;
}, vt = function(e, t, n) {
  n <<= t & 7;
  var o = t / 8 | 0;
  e[o] |= n, e[o + 1] |= n >> 8, e[o + 2] |= n >> 16;
}, qt = function(e, t) {
  for (var n = [], o = 0; o < e.length; ++o)
    e[o] && n.push({ s: o, f: e[o] });
  var r = n.length, s = n.slice();
  if (!r)
    return { t: co, l: 0 };
  if (r == 1) {
    var a = new xe(n[0].s + 1);
    return a[n[0].s] = 1, { t: a, l: 1 };
  }
  n.sort(function(x, A) {
    return x.f - A.f;
  }), n.push({ s: -1, f: 25001 });
  var h = n[0], v = n[1], g = 0, m = 1, l = 2;
  for (n[0] = { s: -1, f: h.f + v.f, l: h, r: v }; m != r - 1; )
    h = n[n[g].f < n[l].f ? g++ : l++], v = n[g != m && n[g].f < n[l].f ? g++ : l++], n[m++] = { s: -1, f: h.f + v.f, l: h, r: v };
  for (var u = s[0].s, o = 1; o < r; ++o)
    s[o].s > u && (u = s[o].s);
  var f = new Le(u + 1), c = on(n[m - 1], f, 0);
  if (c > t) {
    var o = 0, d = 0, p = c - t, b = 1 << p;
    for (s.sort(function(A, F) {
      return f[F.s] - f[A.s] || A.f - F.f;
    }); o < r; ++o) {
      var i = s[o].s;
      if (f[i] > t)
        d += b - (1 << c - f[i]), f[i] = t;
      else
        break;
    }
    for (d >>= p; d > 0; ) {
      var y = s[o].s;
      f[y] < t ? d -= 1 << t - f[y]++ - 1 : ++o;
    }
    for (; o >= 0 && d; --o) {
      var w = s[o].s;
      f[w] == t && (--f[w], ++d);
    }
    c = t;
  }
  return { t: new xe(f), l: c };
}, on = function(e, t, n) {
  return e.s == -1 ? Math.max(on(e.l, t, n + 1), on(e.r, t, n + 1)) : t[e.s] = n;
}, zn = function(e) {
  for (var t = e.length; t && !e[--t]; )
    ;
  for (var n = new Le(++t), o = 0, r = e[0], s = 1, a = function(v) {
    n[o++] = v;
  }, h = 1; h <= t; ++h)
    if (e[h] == r && h != t)
      ++s;
    else {
      if (!r && s > 2) {
        for (; s > 138; s -= 138)
          a(32754);
        s > 2 && (a(s > 10 ? s - 11 << 5 | 28690 : s - 3 << 5 | 12305), s = 0);
      } else if (s > 3) {
        for (a(r), --s; s > 6; s -= 6)
          a(8304);
        s > 2 && (a(s - 3 << 5 | 8208), s = 0);
      }
      for (; s--; )
        a(r);
      s = 1, r = e[h];
    }
  return { c: n.subarray(0, o), n: t };
}, bt = function(e, t) {
  for (var n = 0, o = 0; o < t.length; ++o)
    n += e[o] * t[o];
  return n;
}, lo = function(e, t, n) {
  var o = n.length, r = yn(t + 2);
  e[r] = o & 255, e[r + 1] = o >> 8, e[r + 2] = e[r] ^ 255, e[r + 3] = e[r + 1] ^ 255;
  for (var s = 0; s < o; ++s)
    e[r + s + 4] = n[s];
  return (r + 4 + o) * 8;
}, Xn = function(e, t, n, o, r, s, a, h, v, g, m) {
  Pe(t, m++, n), ++r[256];
  for (var l = qt(r, 15), u = l.t, f = l.l, c = qt(s, 15), d = c.t, p = c.l, b = zn(u), i = b.c, y = b.n, w = zn(d), x = w.c, A = w.n, F = new Le(19), P = 0; P < i.length; ++P)
    ++F[i[P] & 31];
  for (var P = 0; P < x.length; ++P)
    ++F[x[P] & 31];
  for (var G = qt(F, 7), j = G.t, Z = G.l, $ = 19; $ > 4 && !j[en[$ - 1]]; --$)
    ;
  var H = g + 5 << 3, Y = bt(r, qe) + bt(s, Mt) + a, C = bt(r, u) + bt(s, d) + a + 14 + 3 * $ + bt(F, j) + 2 * F[16] + 3 * F[17] + 7 * F[18];
  if (v >= 0 && H <= Y && H <= C)
    return lo(t, m, e.subarray(v, v + g));
  var L, E, R, T;
  if (Pe(t, m, 1 + (C < Y)), m += 2, C < Y) {
    L = Xe(u, f, 0), E = u, R = Xe(d, p, 0), T = d;
    var U = Xe(j, Z, 0);
    Pe(t, m, y - 257), Pe(t, m + 5, A - 1), Pe(t, m + 10, $ - 4), m += 14;
    for (var P = 0; P < $; ++P)
      Pe(t, m + 3 * P, j[en[P]]);
    m += 3 * $;
    for (var I = [i, x], k = 0; k < 2; ++k)
      for (var q = I[k], P = 0; P < q.length; ++P) {
        var J = q[P] & 31;
        Pe(t, m, U[J]), m += j[J], J > 15 && (Pe(t, m, q[P] >> 5 & 127), m += q[P] >> 12);
      }
  } else
    L = _r, E = qe, R = jr, T = Mt;
  for (var P = 0; P < h; ++P) {
    var K = o[P];
    if (K > 255) {
      var J = K >> 18 & 31;
      vt(t, m, L[J + 257]), m += E[J + 257], J > 7 && (Pe(t, m, K >> 23 & 31), m += Bt[J]);
      var W = K & 31;
      vt(t, m, R[W]), m += T[W], W > 3 && (vt(t, m, K >> 5 & 8191), m += It[W]);
    } else
      vt(t, m, L[K]), m += E[K];
  }
  return vt(t, m, L[256]), m + E[256];
}, Ir = /* @__PURE__ */ new gn([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]), co = /* @__PURE__ */ new xe(0), Nr = function(e, t, n, o, r, s) {
  var a = s.z || e.length, h = new xe(o + a + 5 * (1 + Math.ceil(a / 7e3)) + r), v = h.subarray(o, h.length - r), g = s.l, m = (s.r || 0) & 7;
  if (t) {
    m && (v[0] = s.r >> 3);
    for (var l = Ir[t - 1], u = l >> 13, f = l & 8191, c = (1 << n) - 1, d = s.p || new Le(32768), p = s.h || new Le(c + 1), b = Math.ceil(n / 3), i = 2 * b, y = function(B) {
      return (e[B] ^ e[B + 1] << b ^ e[B + 2] << i) & c;
    }, w = new gn(25e3), x = new Le(288), A = new Le(32), F = 0, P = 0, G = s.i || 0, j = 0, Z = s.w || 0, $ = 0; G + 2 < a; ++G) {
      var H = y(G), Y = G & 32767, C = p[H];
      if (d[Y] = C, p[H] = Y, Z <= G) {
        var L = a - G;
        if ((F > 7e3 || j > 24576) && (L > 423 || !g)) {
          m = Xn(e, v, 0, w, x, A, P, j, $, G - $, m), j = F = P = 0, $ = G;
          for (var E = 0; E < 286; ++E)
            x[E] = 0;
          for (var E = 0; E < 30; ++E)
            A[E] = 0;
        }
        var R = 2, T = 0, U = f, I = Y - C & 32767;
        if (L > 2 && H == y(G - I))
          for (var k = Math.min(u, L) - 1, q = Math.min(32767, G), J = Math.min(258, L); I <= q && --U && Y != C; ) {
            if (e[G + R] == e[G + R - I]) {
              for (var K = 0; K < J && e[G + K] == e[G + K - I]; ++K)
                ;
              if (K > R) {
                if (R = K, T = I, K > k)
                  break;
                for (var W = Math.min(I, K - 2), ne = 0, E = 0; E < W; ++E) {
                  var se = G - I + E & 32767, z = d[se], re = se - z & 32767;
                  re > ne && (ne = re, C = se);
                }
              }
            }
            Y = C, C = d[Y], I += Y - C & 32767;
          }
        if (T) {
          w[j++] = 268435456 | tn[R] << 18 | Yn[T];
          var M = tn[R] & 31, S = Yn[T] & 31;
          P += Bt[M] + It[S], ++x[257 + M], ++A[S], Z = G + R, ++F;
        } else
          w[j++] = e[G], ++x[e[G]];
      }
    }
    for (G = Math.max(G, Z); G < a; ++G)
      w[j++] = e[G], ++x[e[G]];
    m = Xn(e, v, g, w, x, A, P, j, $, G - $, m), g || (s.r = m & 7 | v[m / 8 | 0] << 3, m -= 7, s.h = p, s.p = d, s.i = G, s.w = Z);
  } else {
    for (var G = s.w || 0; G < a + g; G += 65535) {
      var O = G + 65535;
      O >= a && (v[m / 8 | 0] = g, O = a), m = lo(v, m + 1, e.subarray(G, O));
    }
    s.i = a;
  }
  return At(h, 0, o + yn(m) + r);
}, Yr = /* @__PURE__ */ (function() {
  for (var e = new Int32Array(256), t = 0; t < 256; ++t) {
    for (var n = t, o = 9; --o; )
      n = (n & 1 && -306674912) ^ n >>> 1;
    e[t] = n;
  }
  return e;
})(), zr = function() {
  var e = -1;
  return {
    p: function(t) {
      for (var n = e, o = 0; o < t.length; ++o)
        n = Yr[n & 255 ^ t[o]] ^ n >>> 8;
      e = n;
    },
    d: function() {
      return ~e;
    }
  };
}, Xr = function(e, t, n, o, r) {
  if (!r && (r = { l: 1 }, t.dictionary)) {
    var s = t.dictionary.subarray(-32768), a = new xe(s.length + e.length);
    a.set(s), a.set(e, s.length), e = a, r.w = s.length;
  }
  return Nr(e, t.level == null ? 6 : t.level, t.mem == null ? r.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(e.length))) * 1.5) : 20 : 12 + t.mem, n, o, r);
}, ho = function(e, t) {
  var n = {};
  for (var o in e)
    n[o] = e[o];
  for (var o in t)
    n[o] = t[o];
  return n;
}, ze = function(e, t) {
  return e[t] | e[t + 1] << 8;
}, je = function(e, t) {
  return (e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24) >>> 0;
}, Jt = function(e, t) {
  return je(e, t) + je(e, t + 4) * 4294967296;
}, Ae = function(e, t, n) {
  for (; n; ++t)
    e[t] = n, n >>>= 8;
};
function Cr(e, t) {
  return Xr(e, t || {}, 0, 0);
}
function Dr(e, t) {
  return Br(e, { i: 2 }, t && t.out, t && t.dictionary);
}
var uo = function(e, t, n, o) {
  for (var r in e) {
    var s = e[r], a = t + r, h = o;
    Array.isArray(s) && (h = ho(o, s[1]), s = s[0]), ArrayBuffer.isView(s) ? n[a] = [s, h] : (n[a += "/"] = [new xe(0), h], uo(s, a, n, o));
  }
}, Cn = typeof TextEncoder < "u" && /* @__PURE__ */ new TextEncoder(), rn = typeof TextDecoder < "u" && /* @__PURE__ */ new TextDecoder(), Pr = 0;
try {
  rn.decode(co, { stream: !0 }), Pr = 1;
} catch {
}
var Vr = function(e) {
  for (var t = "", n = 0; ; ) {
    var o = e[n++], r = (o > 127) + (o > 223) + (o > 239);
    if (n + r > e.length)
      return { s: t, r: At(e, n - 1) };
    r ? r == 3 ? (o = ((o & 15) << 18 | (e[n++] & 63) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) - 65536, t += String.fromCharCode(55296 | o >> 10, 56320 | o & 1023)) : r & 1 ? t += String.fromCharCode((o & 31) << 6 | e[n++] & 63) : t += String.fromCharCode((o & 15) << 12 | (e[n++] & 63) << 6 | e[n++] & 63) : t += String.fromCharCode(o);
  }
};
function Dn(e, t) {
  var n;
  if (Cn)
    return Cn.encode(e);
  for (var o = e.length, r = new xe(e.length + (e.length >> 1)), s = 0, a = function(g) {
    r[s++] = g;
  }, n = 0; n < o; ++n) {
    if (s + 5 > r.length) {
      var h = new xe(s + 8 + (o - n << 1));
      h.set(r), r = h;
    }
    var v = e.charCodeAt(n);
    v < 128 || t ? a(v) : v < 2048 ? (a(192 | v >> 6), a(128 | v & 63)) : v > 55295 && v < 57344 ? (v = 65536 + (v & 1047552) | e.charCodeAt(++n) & 1023, a(240 | v >> 18), a(128 | v >> 12 & 63), a(128 | v >> 6 & 63), a(128 | v & 63)) : (a(224 | v >> 12), a(128 | v >> 6 & 63), a(128 | v & 63));
  }
  return At(r, 0, s);
}
function Hr(e, t) {
  if (t) {
    for (var n = "", o = 0; o < e.length; o += 16384)
      n += String.fromCharCode.apply(null, e.subarray(o, o + 16384));
    return n;
  } else {
    if (rn)
      return rn.decode(e);
    var r = Vr(e), s = r.s, n = r.r;
    return n.length && Oe(8), s;
  }
}
var Zr = function(e, t) {
  return t + 30 + ze(e, t + 26) + ze(e, t + 28);
}, Wr = function(e, t, n) {
  var o = ze(e, t + 28), r = ze(e, t + 30), s = Hr(e.subarray(t + 46, t + 46 + o), !(ze(e, t + 8) & 2048)), a = t + 46 + o, h = Gr(e, a, r, n, je(e, t + 20), je(e, t + 24), je(e, t + 42)), v = h[0], g = h[1], m = h[2];
  return [ze(e, t + 10), v, g, s, a + r + ze(e, t + 32), m];
}, Gr = function(e, t, n, o, r, s, a) {
  var h = r == 4294967295, v = s == 4294967295, g = a == 4294967295, m = t + n, l = h + v + g;
  if (o && l) {
    for (; t + 4 < m; t += 4 + ze(e, t + 2))
      if (ze(e, t) == 1)
        return [
          h ? Jt(e, t + 4 + 8 * v) : r,
          v ? Jt(e, t + 4) : s,
          g ? Jt(e, t + 4 + 8 * (v + h)) : a,
          1
        ];
    o < 2 && Oe(13);
  }
  return [r, s, a, 0];
}, sn = function(e) {
  var t = 0;
  if (e)
    for (var n in e) {
      var o = e[n].length;
      o > 65535 && Oe(9), t += o + 4;
    }
  return t;
}, Pn = function(e, t, n, o, r, s, a, h) {
  var v = o.length, g = n.extra, m = h && h.length, l = sn(g);
  Ae(e, t, a != null ? 33639248 : 67324752), t += 4, a != null && (e[t++] = 20, e[t++] = n.os), e[t] = 20, t += 2, e[t++] = n.flag << 1 | (s < 0 && 8), e[t++] = r && 8, e[t++] = n.compression & 255, e[t++] = n.compression >> 8;
  var u = new Date(n.mtime == null ? Date.now() : n.mtime), f = u.getFullYear() - 1980;
  if ((f < 0 || f > 119) && Oe(10), Ae(e, t, f << 25 | u.getMonth() + 1 << 21 | u.getDate() << 16 | u.getHours() << 11 | u.getMinutes() << 5 | u.getSeconds() >> 1), t += 4, s != -1 && (Ae(e, t, n.crc), Ae(e, t + 4, s < 0 ? -s - 2 : s), Ae(e, t + 8, n.size)), Ae(e, t + 12, v), Ae(e, t + 14, l), t += 16, a != null && (Ae(e, t, m), Ae(e, t + 6, n.attrs), Ae(e, t + 10, a), t += 14), e.set(o, t), t += v, l)
    for (var c in g) {
      var d = g[c], p = d.length;
      Ae(e, t, +c), Ae(e, t + 2, p), e.set(d, t + 4), t += 4 + p;
    }
  return m && (e.set(h, t), t += m), t;
}, qr = function(e, t, n, o, r) {
  Ae(e, t, 101010256), Ae(e, t + 8, n), Ae(e, t + 10, n), Ae(e, t + 12, o), Ae(e, t + 16, r);
};
function Jr(e, t) {
  t || (t = {});
  var n = {}, o = [];
  uo(e, "", n, t);
  var r = 0, s = 0;
  for (var a in n) {
    var h = n[a], v = h[0], g = h[1], m = g.level == 0 ? 0 : 8, l = Dn(a), u = l.length, f = g.comment, c = f && Dn(f), d = c && c.length, p = sn(g.extra);
    u > 65535 && Oe(11);
    var b = m ? Cr(v, g) : v, i = b.length, y = zr();
    y.p(v), o.push(ho(g, {
      size: v.length,
      crc: y.d(),
      c: b,
      f: l,
      m: c,
      u: u != a.length || c && f.length != d,
      o: r,
      compression: m
    })), r += 30 + u + p + i, s += 76 + 2 * (u + p) + (d || 0) + i;
  }
  for (var w = new xe(s + 22), x = r, A = s - r, F = 0; F < o.length; ++F) {
    var l = o[F];
    Pn(w, l.o, l, l.f, l.u, l.c.length);
    var P = 30 + l.f.length + sn(l.extra);
    w.set(l.c, l.o + P), Pn(w, r, l, l.f, l.u, l.c.length, l.o, l.m), r += 16 + P + (l.m ? l.m.length : 0);
  }
  return qr(w, r, o.length, A, x), w;
}
function Kr(e, t) {
  for (var n = {}, o = e.length - 22; je(e, o) != 101010256; --o)
    (!o || e.length - o > 65558) && Oe(13);
  var r = ze(e, o + 8);
  if (!r)
    return {};
  var s = je(e, o + 16), a = je(e, o - 20) == 117853008;
  if (a) {
    var h = je(e, o - 12);
    a = je(e, h) == 101075792, a && (r = je(e, h + 32), s = je(e, h + 48));
  }
  for (var v = t && t.filter, g = 0; g < r; ++g) {
    var m = Wr(e, s, a), l = m[0], u = m[1], f = m[2], c = m[3], d = m[4], p = m[5], b = Zr(e, p);
    s = d, (!v || v({
      name: c,
      size: u,
      originalSize: f,
      compression: l
    })) && (l ? l == 8 ? n[c] = Dr(e.subarray(b, b + u), { out: new xe(f) }) : Oe(14, "unknown compression type " + l) : n[c] = At(e, b, b + u));
  }
  return n;
}
const Ut = 200, an = 64 * 1024 * 1024, ln = new TextDecoder("utf-8", { fatal: !0 });
function vn(e) {
  if (!e || e.startsWith("/") || /^[A-Za-z]:/.test(e) || e.includes("\\") || e.includes("\0") || e.split("/").includes(".."))
    throw new Error(`ZIP entry ${JSON.stringify(e)}: path must be relative, without .. or backslashes`);
}
function cn(e) {
  const t = new DataView(e.buffer, e.byteOffset, e.byteLength), n = (u = "(archive)") => {
    throw new Error(`ZIP entry ${JSON.stringify(u)}: invalid or truncated ZIP`);
  }, o = (u) => u >= 0 && u + 2 <= e.length ? t.getUint16(u, !0) : n(), r = (u) => u >= 0 && u + 4 <= e.length ? t.getUint32(u, !0) : n();
  let s = e.length - 22;
  for (; s >= Math.max(0, e.length - 65557) && !(r(s) === 101010256 && s + 22 + o(s + 20) === e.length); s--)
    ;
  (s < 0 || s < e.length - 65557) && n(), (o(s + 4) || o(s + 6) || o(s + 8) !== o(s + 10)) && n();
  const a = o(s + 10), h = r(s + 16), v = h + r(s + 12);
  v !== s && n();
  const g = [], m = /* @__PURE__ */ new Set();
  let l = h;
  for (let u = 0; u < a; u++) {
    (l + 46 > v || r(l) !== 33639248) && n();
    const f = o(l + 28), c = l + 46 + f + o(l + 30) + o(l + 32);
    c > v && n();
    let d;
    try {
      d = ln.decode(e.subarray(l + 46, l + 46 + f));
    } catch {
      throw new Error("ZIP entry (invalid UTF-8 name): invalid filename");
    }
    if (vn(d), u >= Ut) throw new Error(`ZIP entry ${JSON.stringify(d)}: more than ${Ut} entries`);
    if (m.has(d)) throw new Error(`ZIP entry ${JSON.stringify(d)}: duplicate entry`);
    m.add(d);
    const p = r(l + 24), b = r(l + 20), i = r(l + 42);
    if (p > an || b > an) throw new Error(`ZIP entry ${JSON.stringify(d)}: exceeds 64 MB`);
    if (o(l + 10) !== 0) throw new Error(`ZIP entry ${JSON.stringify(d)}: expected stored compression (method 0)`);
    if (o(l + 8) & 1) throw new Error(`ZIP entry ${JSON.stringify(d)}: encrypted entries are not supported`);
    (b !== p || i + 30 > h || r(i) !== 67324752) && n(d);
    const y = i + 30 + o(i + 26) + o(i + 28);
    (y + p > h || o(i + 8) !== 0 || o(i + 6) !== o(l + 8)) && n(d);
    let w;
    try {
      w = ln.decode(e.subarray(i + 30, i + 30 + o(i + 26)));
    } catch {
      n(d);
    }
    w !== d && n(d), g.push({ name: d, offset: i, start: y, size: p, central: l }), l = c;
  }
  // Disallow aliased data ranges before allocating entry buffers.
  let end=0
  for(const file of [...g].sort((a,b)=>a.offset-b.offset)){
    if(file.offset<end)n(file.name)
    end=file.start+file.size
  }
  return l !== v && n(), { files: g };
}
function Qr(e) {
  const t = e instanceof Uint8Array ? e : new Uint8Array(e), n = cn(t), o = Kr(t, { filter: (s) => s.name !== "__proto__" }), r = /* @__PURE__ */ Object.create(null);
  for (const s of n.files) {
    const a = s.name === "__proto__" ? t.slice(s.start, s.start + s.size) : o[s.name];
    if (!(a instanceof Uint8Array) || a.length !== s.size) throw new Error(`ZIP entry ${JSON.stringify(s.name)}: invalid size`);
    r[s.name] = a;
  }
  return r;
}
function ss(e, t = {}) {
  const n = Object.hasOwn(e, "avatar.json") ? e["avatar.json"] : void 0, o = n ? ht(JSON.parse(ln.decode(n))) : no("Avatar"), r = n && !t.manifest ? n : new TextEncoder().encode(JSON.stringify(ht({ ...o, ...t.manifest }), null, 2) + `
`), s = /* @__PURE__ */ Object.create(null);
  s["avatar.json"] = r;
  for (const [u, f] of Object.entries(e)) u !== "avatar.json" && (s[u] = f);
  for (const [u, [f, c]] of Object.entries(s).entries()) {
    if (vn(f), u >= Ut) throw new Error(`ZIP entry ${JSON.stringify(f)}: more than ${Ut} entries`);
    if (c.byteLength > an) throw new Error(`ZIP entry ${JSON.stringify(f)}: exceeds 64 MB`);
  }
  const a = oo(s);
  if (a.length) throw new Error(a.join(`
`));
  let h = "proto0000";
  for (let u = 0; Object.hasOwn(s, h); u++) h = `proto${String(u + 1).padStart(4, "0")}`;
  const v = Object.fromEntries(Object.entries(s).map(([u, f]) => [u === "__proto__" ? h : u, f])), g = Jr(v, { level: 0 });
  if (Object.hasOwn(s, "__proto__")) {
    const u = cn(g).files.find((c) => c.name === h), f = new TextEncoder().encode("__proto__");
    g.set(f, u.offset + 30), g.set(f, u.central + 46);
  }
  const m = cn(g), l = m.files.find((u) => u.name === "avatar.json");
  if (l.offset !== 0) {
    const u = l.start + l.size - l.offset, f = new Uint8Array(g.length);
    f.set(g.subarray(l.offset, l.offset + u)), f.set(g.subarray(0, l.offset), u), f.set(g.subarray(l.offset + u), l.offset + u);
    const c = new DataView(f.buffer);
    for (const d of m.files) c.setUint32(d.central + 42, d === l ? 0 : d.offset < l.offset ? d.offset + u : d.offset, !0);
    return f;
  }
  return g;
}
const es = (e) => JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(e));
function at(e, t) {
  try {
    return es(e);
  } catch {
    throw new Error(`${t}: invalid UTF-8 JSON`);
  }
}
function fo(e, t, n, o) {
  return [
    "layers.json",
    "base.png",
    "hairmask.png",
    ...o?.cloth?.length ? ["base_cloth.png"] : [],
    ...Object.keys(e?.layers ?? {}).map((r) => `${r}.png`),
    ...t ? ["sprites/sprites.json", ...Object.keys(t.layers ?? {}).map((r) => `sprites/${r}.png`)] : [],
    // malformed entries are left to validateAvatarFiles, which reports them
    ...n ? ["overlays/overlays.json", ...(Array.isArray(n.overlays) ? n.overlays : []).flatMap((r) => typeof r?.file == "string" ? [`overlays/${r.file}`] : [])] : []
  ];
}
function mo(e) {
  const t = oo(e);
  if (t.length) throw new Error(t.join(`
`));
}
function po(e) {
  return !!e && typeof e == "object" && "manifest" in e && "rig" in e && "assets" in e && "release" in e;
}
function Kt(e) {
  const t = Qr(e);
  if (!Object.hasOwn(t, "avatar.json")) throw new Error("avatar.json: missing file in .mavatar archive");
  mo(t);
  const n = ht(at(t["avatar.json"], "avatar.json")), o = hn(at(t["rig.json"], "rig.json")), r = t["built/overlays/overlays.json"] ? at(t["built/overlays/overlays.json"], "built/overlays/overlays.json") : void 0, s = fo(
    at(t["built/layers.json"], "built/layers.json"),
    t["built/sprites/sprites.json"] ? at(t["built/sprites/sprites.json"], "built/sprites/sprites.json") : void 0,
    r,
    o
  ), a = {}, h = [], v = () => {
    h.splice(0).forEach((g) => URL.revokeObjectURL(g));
  };
  try {
    for (const g of new Set(s)) {
      const m = URL.createObjectURL(new Blob([new Uint8Array(t[`built/${g}`])], { type: g.endsWith(".json") ? "application/json" : "image/png" }));
      h.push(m), a[g] = m;
    }
  } catch (g) {
    throw v(), g;
  }
  return { manifest: n, rig: o, assets: a, release: v };
}
async function ts(e, t = {}) {
  if (po(e)) return e;
  if (e instanceof Blob) return Kt(await e.arrayBuffer());
  if (e instanceof ArrayBuffer || e instanceof Uint8Array) return Kt(e);
  const n = new URL(e, typeof location > "u" ? void 0 : location.href);
  if (/\.mavatar$/i.test(n.pathname)) {
    const p = await fetch(n);
    if (!p.ok) throw new Error(`.mavatar: could not load (${p.status})`);
    return Kt(await p.arrayBuffer());
  }
  n.pathname.endsWith("/") || (n.pathname += "/");
  const o = (p) => {
    const b = new URL(n);
    return b.pathname += p.split("/").map(encodeURIComponent).join("/"), t.version !== void 0 && b.searchParams.set("v", String(t.version)), b.href;
  }, r = {};
  async function s(p, b = !1) {
    const i = await fetch(o(p));
    if (b && (i.status === 404 || i.ok && i.headers.get("content-type")?.includes("text/html"))) return;
    if (!i.ok) throw new Error(`${p}: could not load (${i.status})`);
    const y = new Uint8Array(await i.arrayBuffer());
    return r[p] = y, at(y, p);
  }
  const a = t.rigFile ?? "rig.json";
  vn(a);
  const [h, v, g, m, l] = await Promise.all([
    s(a),
    s("built/layers.json"),
    s("avatar.json", !0),
    s("built/sprites/sprites.json", !0),
    s("built/overlays/overlays.json", !0)
  ]);
  Array.isArray(h?.eyes) && Array.isArray(v?.eyes) && (h.eyes = h.eyes.map((p, b) => {
    if (!p || typeof p != "object") return p;
    const i = { ...p };
    for (const y of ["x0", "x1", "top", "bot"]) i[y] === void 0 && (i[y] = v.eyes[b]?.[y]);
    return i;
  })), r["rig.json"] = new TextEncoder().encode(JSON.stringify(h));
  const u = fo(v, m, l, h);
  for (const p of u) p.endsWith(".png") && (r[`built/${p}`] = { size: 1 });
  mo(r);
  const f = hn(h), c = Object.fromEntries(u.map((p) => [p, o(`built/${p}`)])), d = decodeURIComponent(n.pathname.split("/").filter(Boolean).at(-1) ?? "Avatar");
  return { manifest: g === void 0 ? no(d) : ht(g), rig: f, assets: c, release() {
  } };
}
async function as(e, t, n = {}) {
  const o = !po(t), r = await ts(t);
  try {
    const s = n.lipSync === void 0 ? r.manifest.lipSync : { ...r.manifest.lipSync, ...un(n.lipSync) }, a = n.expressions === void 0 ? r.manifest.expressions : Er(r.manifest.expressions, dn(n.expressions)), h = await kr(e, {
      ...n,
      ...s === void 0 ? {} : { lipSync: s },
      ...a === void 0 ? {} : { expressions: a },
      customExpressions: n.customExpressions ?? r.manifest.customExpressions,
      rig: r.rig,
      assets: r.assets
    }), v = h.destroy.bind(h);
    let g = !1;
    return Object.assign(h, { package: r, destroy() {
      if (!g) {
        g = !0;
        try {
          v();
        } finally {
          o && r.release();
        }
      }
    } });
  } catch (s) {
    throw o && r.release(), s;
  }
}
export {
  xt as ARM_DEFAULTS,
  br as CUSTOM_EXPRESSION_NAME_RE,
  Un as CUSTOM_EXPRESSION_PARAMETER_RANGES,
  wr as CUSTOM_EYE_SPRITE_RE,
  xr as CUSTOM_MOUTH_SPRITE_RE,
  ct as DEFAULT_LIGHTING,
  os as LIVE_EXPRESSIONS,
  $n as MAX_CUSTOM_EXPRESSIONS,
  Ot as PARAMS,
  rs as attachAudioLipSync,
  ns as colorHex,
  kr as createMeshAvatar,
  Rr as createVowelDetector,
  Mr as isCustomExpressionName,
  as as loadMeshAvatar,
  ts as openAvatar,
  ss as packAvatar,
  Qn as parseCustomExpressions,
  _o as parseLighting,
  ht as parseManifest,
  hn as parseRig,
  Qr as unpackAvatar,
  oo as validateAvatarFiles,
  Hn as validateRig
};

// Shared by Creator and Live. Screen Y is positive down, rig Y positive up.
export const gazeLimits={gazeLeft:[0,100,75],gazeRight:[0,100,75],gazeUp:[0,100,65],gazeDown:[0,100,65],deadZone:[0,20,3],gazeDrift:[0,100,0],rangeX:[0,2,1.45],rangeY:[0,2,1.2],response:[.25,2,1],sensitivity:[.25,3,1.35],returnAfter:[0,8,0]}
export function gazeParameters(s){
 const {rangeX,rangeY,gazeLeft,gazeRight,gazeUp,gazeDown}=s
 return {rangeX,rangeY,gazeLeft,gazeRight,gazeUp,gazeDown}
}
export function gazeResponse(v,s){
 const dz=s.deadZone*.01
 const x=Math.min(1,Math.max(0,Math.abs(v)-dz)/(1-dz))
 return Math.sign(v)*Math.tanh(s.sensitivity*x)/Math.tanh(s.sensitivity)
}
export function gazeAxis(pointer,origin,size){
 const d=pointer-origin
 return Math.max(-1,Math.min(1,d/Math.max(1,size*.2,d<0?origin:size-origin)))
}
export function gazePanel(host,s,change){
 const box=document.createElement('details')
 box.style.cssText='margin:12px 0;padding:12px;border:1px solid #81709a66;border-radius:14px;background:#a38eee09'
 box.innerHTML='<summary style="cursor:pointer;font-weight:600">Eye tracking · Iris</summary><label><input type="checkbox"> Mouse follow</label><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px"></div><button style="width:100%;margin:6px 0">Resume automatic gaze</button><small>Tap an arrow to hold a pose. Limits follow screen directions. Return delay 0 keeps the last position.</small>'
 host.prepend(box)
 const follow=box.querySelector('input'),grid=box.querySelector('div'),resume=box.querySelector('button')
 const stationary=document.getElementById('eyesOnly')
 if(stationary){
  const l=stationary.closest('label');l.lastChild.textContent=' Iris only · no head tracking'
  grid.before(l)
 }
 const api={box,test:null,sync(){follow.checked=s.follow;for(const i of box.querySelectorAll('[data-axis]')){i.value=s[i.dataset.axis];i.previousSibling.value=i.value}},
 clear(){api.test=null;for(const b of grid.children)b.setAttribute('aria-pressed','false')}}
 follow.onchange=()=>{api.clear();s.pageFollow=s.follow=follow.checked;change()}
 resume.onclick=api.clear
 ;[...'↖↑↗←◎→↙↓↘'].forEach((arrow,n)=>{
 const b=document.createElement('button');b.type='button';b.style.cssText='display:grid;place-items:center;padding:7px'
 const angle=Math.atan2(Math.floor(n/3)-1,n%3-1)*180/Math.PI
 const symbol=n===4?'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>':'<path d="M4 12H20M13 5L20 12L13 19" transform="rotate('+angle+' 12 12)"/>'
 b.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" style="position:static;width:19px;height:19px;display:block" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbol+'</svg>' 
 b.title=['Up left','Up','Up right','Left','Center','Right','Down left','Down','Down right'][n]
 b.setAttribute('aria-label',b.title)
 b.onclick=()=>{api.clear();api.test=[n%3-1,1-Math.floor(n/3)];b.setAttribute('aria-pressed','true')}
 grid.append(b)
 })
 const presets=document.createElement('div')
 presets.style.cssText='display:flex;gap:4px;margin:12px 0 4px;flex-wrap:wrap'
 for(const [name,x,y,rX,rY] of [['Subtle',48,38,1.45,1.2],['Natural',75,65,1.45,1.2],['Wide',100,100,2,2]]){
  const b=document.createElement('button')
  b.type='button';b.textContent=name;b.style.flex='1'
  b.onclick=()=>{Object.assign(s,{gazeLeft:x,gazeRight:x,gazeUp:y,gazeDown:y,rangeX:rX,rangeY:rY});api.sync();change()}
  presets.append(b)
 }
 box.append(presets)
 for(const [key,title] of Object.entries({gazeLeft:'Left limit (%)',gazeRight:'Right limit (%)',gazeUp:'Up limit (%)',gazeDown:'Down limit (%)',deadZone:'Center dead zone (%)',gazeDrift:'Idle glances (%)',rangeX:'Horizontal travel',rangeY:'Vertical travel',response:'Response speed',sensitivity:'Mouse sensitivity',returnAfter:'Return delay (s)'})){
 const [min,max,def]=gazeLimits[key];s[key]??=def
 const l=document.createElement('label'),o=document.createElement('output'),i=document.createElement('input')
 Object.assign(i,{type:'range',min,max,step:max>=20?1:.05});i.dataset.axis=key;i.style.width='100%'
 i.oninput=()=>{o.value=i.value;s[key]=+i.value;change()}
 l.style.cssText='display:grid;grid-template-columns:1fr auto;gap:5px;margin:12px 0';i.style.gridColumn='1 / -1';i.setAttribute('aria-label',title);l.append(title,o,i);box.append(l)
 }
 api.sync();return api
}

// Eye art is split once at load time. Atlas panes: the rigid disk, the
// source aperture and a stationary sclera plate underneath the disk.
// Twelve radial segments give a smooth editable boundary without self-crossings.
export function irisFactor(edge,angle){
 if(!edge)return 1
 const pos=(angle*6/Math.PI+12)%12,i=Math.floor(pos),t=pos-i
 const a=edge[i],b=edge[(i+1)%12],u=edge[(i+11)%12],v=edge[(i+2)%12]
 const curve=a+(b-a)*t*t*(3-2*t)+.5*t*(1-t)*((1-t)*(b-u)-t*(v-a))
 return Math.max(.42,Math.min(1.65,curve))
}
export function scanIris(source,curve){
 const {x0,x1,top,bot}=curve
 if(x1-x0<6||x1-x0>1600||![x0,x1,...top,...bot].every(Number.isFinite))return null
 const x=Math.floor(x0)-1,y=Math.floor(Math.min(...top))-1
 const w=Math.ceil(x1)-x+2,h=Math.ceil(Math.max(...bot))-y+2
 if(h<5||h>1800)return null
 return prepareIris(source,[x,y,w,h],curve,null,null,true)
}
function prepareIris(image,rect,curve,hint,edge,scan=false,soft){
 if(!Array.isArray(edge)||edge.length!==12||!edge.every(v=>Number.isFinite(v)&&v>=.42&&v<=1.65))edge=null
 const [x,y,w,h]=rect,span=curve.x1-curve.x0
 if(!(span>2&&span<1800&&w>0&&h>0&&w<=1800&&h<=1800))return null
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 if(scan)ctx.drawImage(image,-x,-y);else ctx.drawImage(image,0,0,w,h)
 const src=ctx.getImageData(0,0,w,h).data
 const clip=(v,a,b)=>Math.min(b,Math.max(a,v))
 const at=(i,j)=>4*(clip(Math.floor(i),0,w-1)+w*clip(Math.floor(j),0,h-1))
 const sample=(line,t)=>{
  const n=clip((t+x-curve.x0)*23/span,0,23),a=Math.min(22,Math.floor(n))
  return line[a]+(line[a+1]-line[a])*(n-a)-y
 }
 const top=t=>sample(curve.top,t),bot=t=>sample(curve.bot,t)
 const mid=(curve.x0+curve.x1)*.5-x,height=Math.max(2,bot(mid)-top(mid))
 let cx=mid,cy=(top(mid)+bot(mid))*.5,r=clip(height*.57,span*.24,span*.40)
 // Legacy ZIPs lack the center/radius. Fit a disk to the colored area rather
 // than assuming the iris sits in the middle of a tilted eye opening.
 if(Array.isArray(hint)&&hint.length===3&&hint.every(Number.isFinite)&&hint[0]>curve.x0&&hint[0]<curve.x1&&hint[1]>=y&&hint[1]<y+h&&hint[2]>=span*.1&&hint[2]<=span*.75){
  cx=hint[0]-x;cy=hint[1]-y;r=hint[2]
 }else{
  const pts=[],step=Math.max(1,Math.round(span/59))
  for(let i=Math.ceil(curve.x0-x);i<curve.x1-x;i+=step){
   const t=top(i),b=bot(i)
   const inset=scan?Math.max(1,(b-t)*.10):1
   for(let j=Math.ceil(t+inset);j<b-inset;j+=step){
    const k=at(i,j),rgb=src.subarray(k,k+3)
    const lo=Math.min(...rgb),hi=Math.max(...rgb),alpha=src[k+3]/255
    const color=Math.max(clip((185-lo)/80,0,1),clip((hi-lo-35)/62,0,1))
    pts.push([i+.5,j+.5,alpha*(color*1.65-.65)-.6*(1-alpha)])
   }
  }
  if(scan&&(pts.length<10||pts.filter(p=>p[2]>.2).length<pts.length*.1))return null
  const seed=r,centerY=cy
  for(const q of [.055,.018,.006]){
   const start=[cx,cy,r],count=q>.05?4:2
   let best=-Infinity
   for(let a=-count;a<=count;a++)for(let b=-count;b<=count;b++)for(let c=-2;c<=2;c++){
    const u=start[0]+a*q*span,v=start[1]+b*q*span,radius=start[2]+c*q*span
    if(radius<.17*span||radius>.47*span||Math.abs(u-mid)>.27*span||v<top(u)||v>bot(u))continue
    let score=-pts.length*(.19*((radius-seed)/span)**2+.20*((v-centerY)/span)**2)
    const rr=radius*radius
    for(let p=0;p<pts.length;p++){
     const t=pts[p]
     if((t[0]-u)**2+(t[1]-v)**2<rr)score+=t[2]
    }
    if(score>best){best=score;cx=u;cy=v;r=radius}
   }
  }
 }
 if(scan)return [cx+x,cy+y,r]
 const side=Math.min(1536,Math.ceil(Math.max(span*.78,r*(edge?Math.max(...edge)+.15:1.25),height*.75))+3)*2
 if(side>1536)return null
 const ox=Math.floor(cx-side/2),oy=Math.floor(cy-side/2)
 canvas.width=side*3;canvas.height=side
 const pixels=ctx.createImageData(canvas.width,side),out=pixels.data
 const colors=[0,0,0];let sum=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=at(i,j)
  if(src[k+3]<35||Math.hypot(i+.5-cx,j+.5-cy)<r+1)continue
  const lo=Math.min(src[k],src[k+1],src[k+2]),hi=Math.max(src[k],src[k+1],src[k+2])
  if(lo<172||hi-lo>58)continue
  for(let a=0;a<3;a++)colors[a]+=src[k+a]
  sum++
 }
 const white=[255,239,240].map((c,a)=>sum?colors[a]/sum*.72+c*.28:c)
 const left=curve.x0-x,right=curve.x1-x
 for(let i=0;i<side;i++){
  const u=i+ox+.5,xs=clip(u,left+1,right-1)
  const t=top(xs),b=bot(xs)
  for(let j=0;j<side;j++){
   const v=j+oy+.5,dist=Math.hypot(u-cx,v-cy)
   const radius=edge?r*irisFactor(edge,Math.atan2(v-cy,u-cx)):r
   const k=4*(j*canvas.width+i),ref=k+side*4,plate=ref+side*4,srcK=at(u,v)
   if(u>=left-2&&u<=right+2&&v>=t-3&&v<=b+3){
    const z=clip((v-t)/Math.max(1,b-t),0,1)
    for(let m=0;m<3;m++){
     out[ref+m]=src[srcK+m]
     out[plate+m]=white[m]*(1-.16*(1-z)**3)
    }
    out[ref+3]=src[srcK+3]
    // Use the spare plate channel to encode the stationary footprint.
    out[plate+3]=edge?128+127*clip((radius+1.8-dist)/1.8,0,1):255
   }
   const falloff=Number.isFinite(soft)?Math.max(.65,r*clip(soft,0,30)*.01):Math.max(1.1,r*.045)
   if(dist>radius+Math.max(1.2,falloff*.5))continue
   // Extrapolate short arcs hidden beneath the lash. Never translate a lash
   // or stretch the central pupil, texture and catchlights.
   let sx=xs,sy=v
   const gap=Math.max(0,t+1-v,v-b+1)
   if(gap>0||u!==xs||src[srcK+3]<10){
    // Continue the pigment under the lid from the nearest intact column.
    // Fold the texture inward, shading the occluded arc to a thin limbal rim.
    for(let k=0;k<=24;k++){
     sx=xs+(cx-xs)*k/24
     const low=top(sx)+1.6,high=bot(sx)-1.6
     if(high<=low)continue
     sy=clip(v<low?low+(low-v)*.52:v>high?high-(v-high)*.52:v,low,high)
     if(src[at(sx,sy)+3]>65)break
    }
   }
   const a=at(sx,sy),extend=clip(gap/Math.max(1,r*.18),0,1)
   const rim=clip(1-(radius-dist)/Math.max(1.5,r*.11),0,1)
   const shade=1-.22*clip((t-v)/Math.max(1,r*.35),0,1)-extend*rim*.38
   for(let m=0;m<3;m++)out[k+m]=shade*src[a+m]
   out[k+3]=255*clip(.5+(radius-dist)/falloff,0,1)
  }
 }
 ctx.putImageData(pixels,0,0)
 return {canvas,rect:[x+ox,y+oy,side,edge?-r:r],cx:cx+x,cy:cy+y,r,height:Math.max(2,bot(cx)-top(cx)),span,left:cx-left,right:right-cx}
}

// Equal conjugate movement in source pixels. The tighter eye limits the pair.
export function irisShift(eyes,n,travel){
 if(eyes.some(e=>!e))return [0,0]
 const min=fn=>Math.min(...eyes.map(fn))
 let gx=Math.max(-1,Math.min(1,n.gazeX||0)),gy=-Math.max(-1,Math.min(1,n.gazeY||0))

 const capX=min(e=>Math.max(0,Math.min(.68*e.r,e.span*.235,(gx<0?e.left:e.right)-.23*e.r)))
 const capY=min(e=>Math.min(.46*e.r,.31*e.height))
 const pct=key=>Math.min(1,Math.max(0,(n[key]??gazeLimits[key][2])/100))
 const dx=Math.min(capX,travel*(n.rangeX??1.45)*1.45)*pct(gx<0?'gazeLeft':'gazeRight')
 const dy=Math.min(capY,travel*(n.rangeY??1.2)*1.25)*pct(gy<0?'gazeUp':'gazeDown')
 // No attenuation on the remaining axis if an axis is disabled.
 const norm=Math.max(1,Math.hypot(dx>0?gx:0,dy>0?gy:0))
 return [gx*dx/norm,gy*dy/norm]
}
