import * as x from "three";
import { OrbitControls as St } from "three/addons/controls/OrbitControls.js";
import { TrackballControls as Et } from "three/addons/controls/TrackballControls.js";
import { TransformControls as Ct } from "three/addons/controls/TransformControls.js";
import { LineMaterial as zt } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 as Lt } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry as je } from "three/addons/lines/LineSegmentsGeometry.js";
const xe = ["circle", "square", "rectangle", "diamond", "hexagon", "triangle", "card"], At = 1;
class st {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  map = /* @__PURE__ */ new Map();
  on(e, t) {
    let s = this.map.get(e);
    return s || (s = /* @__PURE__ */ new Set(), this.map.set(e, s)), s.add(t), () => this.off(e, t);
  }
  off(e, t) {
    this.map.get(e)?.delete(t);
  }
  emit(e, t) {
    const s = this.map.get(e);
    if (s) for (const i of [...s]) i(t);
  }
  clear() {
    this.map.clear();
  }
}
const oe = (o) => JSON.parse(JSON.stringify(o));
class ve {
  directed = !1;
  meta = {};
  events = new st();
  nodeMap = /* @__PURE__ */ new Map();
  edgeMap = /* @__PURE__ */ new Map();
  seq = 0;
  nodeList = null;
  edgeList = null;
  constructor(e) {
    e && this.load(e, !1);
  }
  get nodes() {
    return this.nodeList ??= [...this.nodeMap.values()];
  }
  get edges() {
    return this.edgeList ??= [...this.edgeMap.values()];
  }
  hasNode(e) {
    return this.nodeMap.has(e);
  }
  getNode(e) {
    return this.nodeMap.get(e);
  }
  getEdge(e) {
    return this.edgeMap.get(e);
  }
  /** Replace the whole content. Throws if an edge references an unknown node. */
  load(e, t = !0) {
    this.nodeMap.clear(), this.edgeMap.clear(), this.invalidate(), this.directed = !!e.directed, this.meta = oe(e.meta ?? {});
    for (const s of e.nodes ?? []) {
      const i = oe(s);
      i.id = String(i.id), this.nodeMap.set(i.id, i);
    }
    for (const s of e.edges ?? []) {
      const i = oe(s);
      if (i.source = String(i.source), i.target = String(i.target), i.id = i.id ? String(i.id) : this.freeId("e", this.edgeMap), !this.nodeMap.has(i.source) || !this.nodeMap.has(i.target))
        throw new Error(`Edge "${i.id}" references an unknown node`);
      this.edgeMap.set(i.id, i);
    }
    t && this.emit("structure");
  }
  clear() {
    this.load({ directed: this.directed, nodes: [], edges: [] });
  }
  addNode(e = {}) {
    const t = e.id !== void 0 ? String(e.id) : this.freeId("n", this.nodeMap);
    if (this.nodeMap.has(t)) throw new Error(`Node "${t}" already exists`);
    const s = { ...oe(e), id: t };
    return this.nodeMap.set(t, s), this.emit("structure"), s;
  }
  /** Patch a node. A value of `undefined` removes the field. */
  updateNode(e, t) {
    const s = this.nodeMap.get(e);
    if (!s) throw new Error(`Unknown node "${e}"`);
    return Ue(s, t), this.emit("structure"), s;
  }
  /** Removes a node and all incident edges. Returns the ids of the removed edges. */
  removeNode(e) {
    if (!this.nodeMap.delete(e)) return [];
    const t = [];
    for (const s of this.edgeMap.values())
      (s.source === e || s.target === e) && t.push(s.id);
    for (const s of t) this.edgeMap.delete(s);
    return this.emit("structure"), t;
  }
  addEdge(e) {
    const t = String(e.source), s = String(e.target);
    if (!this.nodeMap.has(t) || !this.nodeMap.has(s)) throw new Error("Edge endpoints must be existing nodes");
    const i = e.id !== void 0 ? String(e.id) : this.freeId("e", this.edgeMap);
    if (this.edgeMap.has(i)) throw new Error(`Edge "${i}" already exists`);
    const n = { ...oe(e), id: i, source: t, target: s };
    return this.edgeMap.set(i, n), this.emit("structure"), n;
  }
  updateEdge(e, t) {
    const s = this.edgeMap.get(e);
    if (!s) throw new Error(`Unknown edge "${e}"`);
    if (t.source !== void 0 && !this.nodeMap.has(t.source)) throw new Error("Unknown source node");
    if (t.target !== void 0 && !this.nodeMap.has(t.target)) throw new Error("Unknown target node");
    return Ue(s, t), this.emit("structure"), s;
  }
  removeEdge(e) {
    const t = this.edgeMap.delete(e);
    return t && this.emit("structure"), t;
  }
  setDirected(e) {
    this.directed = e, this.emit("structure");
  }
  edgesOf(e) {
    return this.edges.filter((t) => t.source === e || t.target === e);
  }
  degree(e) {
    let t = 0;
    for (const s of this.edges)
      s.source === e && t++, s.target === e && t++;
    return t;
  }
  weightOf(e) {
    return typeof e.weight == "number" && Number.isFinite(e.weight) ? e.weight : At;
  }
  isDirected(e) {
    return e.directed ?? this.directed;
  }
  /** Sets positions of many nodes and emits a single `position` event. */
  setPositions(e) {
    for (const [t, s] of e) {
      const i = this.nodeMap.get(t);
      i && (i.x = s[0], i.y = s[1], i.z = s[2]);
    }
    this.events.emit("change", { kind: "position" });
  }
  toData() {
    return oe({ directed: this.directed, meta: this.meta, nodes: this.nodes, edges: this.edges });
  }
  emit(e) {
    this.invalidate(), this.events.emit("change", { kind: e });
  }
  invalidate() {
    this.nodeList = null, this.edgeList = null;
  }
  freeId(e, t) {
    let s;
    do
      s = e + ++this.seq;
    while (t.has(s));
    return s;
  }
}
function Ue(o, e) {
  const t = o;
  for (const [s, i] of Object.entries(e))
    i === void 0 ? delete t[s] : t[s] = i;
}
const ue = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', ee = {
  theme: "light",
  dimension: "2d",
  background: { color: "#f7f8fa", gradientTo: null, transparent: !1 },
  node: { color: "#4e79a7", shape: "circle", size: 14, aspect: 1.6, opacity: 1, borderColor: "auto", borderWidth: 1, labelColor: "#1f2933" },
  edge: {
    color: "#8b95a1",
    width: 1.5,
    dashed: !1,
    opacity: 0.9,
    arrows: !0,
    arrowSize: 7,
    curveSpacing: 16,
    loopSize: 2,
    dashSize: 5,
    gapSize: 3,
    widthByWeight: { enabled: !1, min: 1, max: 6 }
  },
  label: { show: !0, font: ue, size: 6, color: "#1f2933", subSize: 4.6, subColor: "#5f6b76", background: null, padding: 1, maxCount: 1500, maxChars: 40, mode: "world", resolution: 4, gap: 1.5 },
  weight: { show: "auto", font: ue, size: 5, color: "#3b4652", background: "rgba(255,255,255,0.85)", padding: 1, maxCount: 3e3, decimals: 2 },
  card: { background: "#ffffff", border: "#2b3a4a", headerBackground: null, headerColor: "#ffffff", textColor: "#1f2933", font: ue, size: 4.5, padding: 2 },
  selection: { color: "#e8590c", hoverColor: "#f59f00", width: 2.5 },
  gizmo: { size: 0.9, space: "world", snapTranslate: 10, snapRotate: 15, snapScale: 0.1 },
  groups: { palette: ["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc948", "#b07aa1", "#ff9da7", "#9c755f", "#bab0ac"], colors: {} },
  rules: [],
  camera: { fov: 50, zoomMin: 0.02, zoomMax: 60, fitPadding: 1.25, autoFit: !0, damping: !1, useSavedView: !0, rotation: "orbit" },
  layout: { name: "force", idealLength: 60, spacing: 40, gap: 14, weightMode: "ignore", gravity: 0.05, direction: "TB", seed: 1, autoRun: !0, animate: !0 },
  search: { minChars: 2, fields: ["label", "sublabel", "id", "group", "tags", "props"], fitOnEnter: !0 },
  interaction: { dragNodes: !0, select: !0, multiSelect: !0, hover: !0, tooltip: !0, gizmo: !1, cameraKeys: !0, axisLock: !0, openLinks: "ctrl-click", pickLimit: 2e4 },
  links: { baseUrl: "", target: "self", allowAbsolute: !1, panelSandbox: "allow-same-origin allow-scripts allow-popups allow-forms", badge: !0, badgeColor: "#1c7ed6", badgeSize: 5, hint: !0, chip: !0, chipLabel: "Open page" },
  ui: {
    controls: !0,
    views: !0,
    viewHash: !0,
    search: !0,
    legend: !0,
    stats: !1,
    help: !0,
    fullscreen: !0,
    injectStyles: !0,
    cssVars: {
      font: ue,
      "panel-bg": "rgba(255,255,255,0.96)",
      "panel-fg": "#1f2933",
      "panel-border": "#cfd6de",
      accent: "#e8590c",
      radius: "4px"
    }
  },
  render: { antialias: !0, pixelRatio: null, trueColors: !1 }
}, De = {
  light: {},
  dark: {
    background: { color: "#14181d", gradientTo: null },
    node: { color: "#6aa6d9", labelColor: "#e6ebf0" },
    edge: { color: "#7d8996" },
    label: { color: "#e6ebf0", subColor: "#a9b4bf" },
    weight: { color: "#d3dae1", background: "rgba(20,24,29,0.85)" },
    card: { background: "#1d242c", border: "#6b7886", textColor: "#e6ebf0" },
    selection: { color: "#ffa94d", hoverColor: "#ffd43b" },
    groups: { palette: ["#6aa6d9", "#ffa94d", "#ff7b7b", "#63d2c6", "#8fd36b", "#f2d45c", "#c9a0dc", "#ffb3c1", "#c4a07a", "#aab4bd"] },
    links: { badgeColor: "#4dabf7" },
    ui: { cssVars: { "panel-bg": "rgba(29,36,44,0.96)", "panel-fg": "#e6ebf0", "panel-border": "#3a4652", accent: "#ffa94d" } }
  },
  blueprint: {
    background: { color: "#0d3b66", gradientTo: "#0a2c4d" },
    node: { color: "#faf0ca", borderColor: "#f4d35e", labelColor: "#faf0ca" },
    edge: { color: "#a9c7e8" },
    label: { color: "#faf0ca", subColor: "#a9c7e8" },
    weight: { color: "#0d3b66", background: "rgba(250,240,202,0.92)" },
    card: { background: "#0a2c4d", border: "#f4d35e", headerBackground: "#f4d35e", headerColor: "#0d3b66", textColor: "#faf0ca" },
    selection: { color: "#ee964b", hoverColor: "#f95738" },
    groups: { palette: ["#faf0ca", "#f4d35e", "#ee964b", "#f95738", "#a9c7e8", "#7fb7be", "#d3f3ee", "#e3b5a4"] },
    links: { badgeColor: "#f4d35e" },
    ui: { cssVars: { "panel-bg": "rgba(10,44,77,0.96)", "panel-fg": "#faf0ca", "panel-border": "#2f5d8a", accent: "#f4d35e" } }
  }
};
function ni(o, e) {
  De[o] = e;
}
function pe(o) {
  return typeof o == "object" && o !== null && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
}
function te(o, e) {
  if (!pe(o) || !pe(e)) return e === void 0 ? o : e;
  const t = { ...o };
  for (const [s, i] of Object.entries(e))
    i !== void 0 && (t[s] = pe(i) && pe(t[s]) ? te(t[s], i) : Array.isArray(i) ? [...i] : i);
  return t;
}
function me(o = {}) {
  const e = o.theme ?? ee.theme, t = De[e] ?? {};
  return te(te(ee, t), o);
}
function ri(o) {
  return o;
}
const q = (o) => typeof o == "object" && o !== null && !Array.isArray(o), $t = {
  dimension: ["2d", "3d"],
  "node.shape": xe,
  "label.mode": ["world", "screen"],
  "weight.show": ["auto", "always", "never"],
  "gizmo.space": ["world", "local"],
  "camera.rotation": ["orbit", "free"],
  "layout.name": ["force", "tree", "layered", "circle", "grid", "sphere", "random"],
  "layout.weightMode": ["ignore", "closer", "longer"],
  "layout.direction": ["TB", "LR"],
  "interaction.openLinks": ["ctrl-click", "click", "dblclick", "never"],
  "links.target": ["self", "blank", "panel", "event"]
}, Be = ["label", "sublabel", "id", "group", "tags", "url", "props"], ke = {
  "background.gradientTo": "string",
  "label.background": "string",
  "weight.background": "string",
  "card.headerBackground": "string",
  "render.pixelRatio": "number"
}, Nt = /* @__PURE__ */ new Set(["groups.colors", "ui.cssVars"]), It = ["color", "shape", "size", "borderColor", "borderWidth", "labelColor"], Tt = ["color", "width", "dashed"];
function Dt(o, e) {
  const t = Array.from({ length: e.length + 1 }, (s, i) => i);
  for (let s = 1; s <= o.length; s++) {
    let i = t[0];
    t[0] = s;
    for (let n = 1; n <= e.length; n++) {
      const r = t[n];
      t[n] = Math.min(t[n] + 1, t[n - 1] + 1, i + (o[s - 1] === e[n - 1] ? 0 : 1)), i = r;
    }
  }
  return t[e.length];
}
function Le(o, e) {
  const t = (a) => a.toLowerCase().replace(/[^a-z0-9-]/g, ""), s = t(o), i = e.find((a) => t(a) === s);
  if (i) return i;
  let n, r = 3;
  for (const a of e) {
    const l = Dt(s, t(a));
    l < r && (n = a, r = l);
  }
  return n;
}
const j = (o) => typeof o == "string" ? `"${o}"` : typeof o == "function" ? "a function" : JSON.stringify(o) ?? String(o);
function Ft(o, e, t) {
  const s = (r) => {
    t.push({ path: e, message: `${e}: ${r} The rule is ignored.` });
  };
  if (!q(o)) return s("a rule must be an object with target, match and style.");
  if (o.target !== "node" && o.target !== "edge") return s(`target ${j(o.target)} is not valid, use "node" or "edge".`);
  if (!q(o.match) && typeof o.match != "function") return s('match must be an object such as { "group": "Sales" } or a function.');
  if (!q(o.style)) return s('style must be an object such as { "color": "#ff0000" }.');
  const i = o.target === "node" ? It : Tt, n = Object.keys(o.style).filter((r) => !i.includes(r));
  return n.length && t.push({ path: e, message: `${e}: style key ${n.map((r) => `"${r}"`).join(", ")} does not exist for ${o.target}s (valid: ${i.join(", ")}).` }), o;
}
function Ot(o, e, t, s) {
  const i = (r) => (s.push({ path: t, message: `${t}: ${r}` }), { ok: !1 }), n = $t[t];
  if (t === "theme") {
    const r = Object.keys(De);
    if (typeof o == "string" && r.includes(o)) return { ok: !0, value: o };
    const a = typeof o == "string" ? Le(o, r) : void 0;
    return i(`unknown theme ${j(o)}.${a ? ` Did you mean "${a}"?` : ""} Available: ${r.join(", ")}. Ignored.`);
  }
  if (n) {
    if (typeof o == "string" && n.includes(o)) return { ok: !0, value: o };
    const r = typeof o == "string" ? Le(o, n) : void 0;
    return i(`${j(o)} is not valid.${r ? ` Did you mean "${r}"?` : ""} Valid: ${n.join(", ")}. Ignored, the default is used.`);
  }
  if (t === "search.fields") {
    if (!Array.isArray(o)) return i('expected a list such as ["label", "group"]. Ignored.');
    const r = o.filter((a) => typeof a == "string" && Be.includes(a));
    for (const a of o) r.includes(a) || s.push({ path: t, message: `${t}: ${j(a)} is not a field. Valid: ${Be.join(", ")}. Skipped.` });
    return { ok: !0, value: r };
  }
  if (t === "groups.palette")
    return Array.isArray(o) ? { ok: !0, value: o.filter((r) => typeof r == "string") } : i('expected a list of colors such as ["#4e79a7", "#f28e2b"]. Ignored.');
  if (t === "rules")
    return Array.isArray(o) ? { ok: !0, value: o.map((r, a) => Ft(r, `rules[${a}]`, s)).filter((r) => r !== void 0) } : i("expected a list of rules. Ignored.");
  if (Nt.has(t)) {
    if (!q(o)) return i("expected an object of text values. Ignored.");
    const r = {};
    for (const [a, l] of Object.entries(o))
      typeof l == "string" ? r[a] = l : s.push({ path: `${t}.${a}`, message: `${t}.${a}: expected text, got ${j(l)}. Skipped.` });
    return { ok: !0, value: r };
  }
  return t in ke ? o === null || typeof o === ke[t] ? { ok: !0, value: o } : i(`expected ${ke[t] === "number" ? "a number" : "text"} or null, got ${j(o)}. Ignored.`) : q(e) ? q(o) ? { ok: !0, value: it(o, e, t, s) } : i(`expected an object with the options of this section, got ${j(o)}. Ignored.`) : typeof e == "boolean" ? typeof o == "boolean" ? { ok: !0, value: o } : i(`expected true or false, got ${j(o)}. Ignored.`) : typeof e == "number" ? typeof o == "number" && Number.isFinite(o) ? { ok: !0, value: o } : i(`expected a number, got ${j(o)}. Ignored.`) : typeof e == "string" ? typeof o == "string" ? { ok: !0, value: o } : i(`expected text, got ${j(o)}. Ignored.`) : { ok: !0, value: o };
}
function it(o, e, t, s) {
  const i = {};
  for (const [n, r] of Object.entries(o)) {
    if (!(n in e)) {
      i[n] = r;
      continue;
    }
    const a = Ot(r, e[n], t ? `${t}.${n}` : n, s);
    a.ok && (i[n] = a.value);
  }
  return i;
}
function Pt(o) {
  const e = [];
  return q(o) ? { config: it(o, ee, "", e), problems: e } : { config: o, problems: e };
}
const Rt = (o) => Pt(o).problems;
function ot(o, e = ee, t = "") {
  const s = [];
  if (!q(o) || !q(e)) return s;
  for (const [i, n] of Object.entries(o)) {
    const r = t ? `${t}.${i}` : i;
    if (i in e)
      q(n) && r !== "groups.colors" && r !== "ui.cssVars" && s.push(...ot(n, e[i], r));
    else {
      const a = Le(i, Object.keys(e));
      s.push(`${r} is not an option.${a ? ` Did you mean "${t ? `${t}.` : ""}${a}"?` : ""} Ignored.`);
    }
  }
  return s;
}
const Vt = ["label", "sublabel", "id", "group", "tags", "props"], Gt = {
  label: "label",
  name: "label",
  sublabel: "sublabel",
  sub: "sublabel",
  id: "id",
  group: "group",
  tag: "tags",
  tags: "tags",
  url: "url",
  prop: "props",
  props: "props"
};
function Ht(o) {
  const e = [], t = /(?:([A-Za-z]+):)?(?:"([^"]*)"|(\S+))/g;
  let s;
  for (; (s = t.exec(o)) !== null; ) {
    const i = s[1] ? Gt[s[1].toLowerCase()] : void 0, n = (i ? s[2] ?? s[3] ?? "" : s[0].replace(/^"|"$/g, "")).trim().toLowerCase();
    n && e.push({ field: i, term: n });
  }
  return e;
}
class nt {
  entries;
  constructor(e) {
    this.entries = e.nodes.map((t) => ({
      id: t.id,
      text: {
        label: (t.label ?? "").toLowerCase(),
        sublabel: (t.sublabel ?? "").toLowerCase(),
        id: t.id.toLowerCase(),
        group: (t.group ?? "").toLowerCase(),
        tags: (t.tags ?? []).join(`
`).toLowerCase(),
        url: (t.url ?? "").toLowerCase(),
        props: Object.values(t.props ?? {}).join(`
`).toLowerCase()
      }
    }));
  }
  search(e, t = {}) {
    const s = t.minChars ?? 2, i = t.fields ?? Vt, n = Ht(e), r = n.filter((l) => l.term.length >= s);
    if (r.length === 0) return { query: e, ids: [], tooShort: n.length > 0 };
    const a = [];
    for (const l of this.entries) {
      let c = !0;
      for (const d of r)
        if (!(d.field ? l.text[d.field].includes(d.term) : i.some((u) => l.text[u].includes(d.term)))) {
          c = !1;
          break;
        }
      c && a.push(l.id);
    }
    return { query: e, ids: a, tooShort: !1 };
  }
}
function ai(o, e, t) {
  return new nt(o).search(e, t);
}
const jt = /^[a-z][a-z0-9+.-]*:/i;
function ne(o, e) {
  if (!o) return null;
  const t = o.replace(/[\u0000-\u001f\u007f\s]+/g, (s) => s.includes(" ") ? " " : "").trim();
  return t === "" ? null : t.startsWith("//") ? e.allowAbsolute && /^\/\/[^/]/.test(t) ? t : null : jt.test(t) ? e.allowAbsolute && /^(https?|mailto):/i.test(t) ? t : null : t.startsWith("/") || t.startsWith("#") || t.startsWith("?") || !e.baseUrl ? t : e.baseUrl.replace(/\/+$/, "") + "/" + t.replace(/^\.\//, "");
}
function rt(o, e = !1) {
  switch (o) {
    case "click":
      return "Click";
    case "dblclick":
      return "Double-click";
    case "ctrl-click":
      return e ? "Cmd+click" : "Ctrl+click";
    default:
      return "";
  }
}
function Ut(o, e = !1, t = {}) {
  const s = o.interaction, i = o.dimension === "3d", n = [];
  if (n.push({ keys: "Drag background", text: i ? o.camera.rotation === "free" ? "Rotate freely" : "Rotate" : "Pan" }), i && n.push({ keys: "Right-drag", text: "Pan" }), n.push({ keys: "Mouse wheel, pinch", text: "Zoom" }), s.select && n.push({ keys: "Click", text: "Select a node or edge" }), s.select && s.multiSelect && n.push({ keys: "Shift+click, Shift+drag", text: "Add to the selection, box select" }), s.dragNodes && n.push({ keys: "Drag a node", text: "Move it (the whole selection moves together)" }), s.dragNodes && s.axisLock && n.push({ keys: i ? "X, Y or Z while dragging" : "X or Y while dragging", text: "Lock the movement to that axis" }), s.gizmo && n.push({ keys: "Select, then use the handles", text: "Move, rotate or scale the selection (Ctrl snaps)" }), s.openLinks !== "never") {
    const r = rt(s.openLinks, e);
    n.push({ keys: `${r} on a badge item`, text: "Open the linked page" }), o.links.chip && n.push({ keys: `Select it, then "${o.links.chipLabel}"`, text: "Open the page without a modifier key" });
  }
  return o.ui.legend && n.push({ keys: "Group legend", text: "Click selects a group, Shift+click adds it, the eye hides or shows it" }), o.interaction.cameraKeys && (n.push({ keys: "Arrow keys", text: i ? "Turn the view in steps (Shift+arrows pan)" : "Pan (the pointer must be over the view)" }), n.push({ keys: "+  −  or  PageUp, PageDown", text: "Zoom" }), n.push({ keys: ".  (period)", text: "Frame the selected nodes, or everything" }), n.push({ keys: "Hold Space, then W A S D", text: i ? "Fly: forward, left, back, right; Q down, E up; arrows look; Shift faster, Ctrl slower" : "Pan with W A S D; Q zooms out, E in" })), t.hasViews && o.ui.views && n.push({ keys: "Views button", text: "Jump to a saved camera position of this graph" }), o.ui.search && n.push({ keys: "Search box", text: "Find and select nodes while typing; Enter zooms to them. group:Sales, tag:x, id:n1 search one field" }), o.ui.controls && n.push({ keys: "+  −  Fit  2D/3D", text: "Zoom in, zoom out, fit the graph, switch 2D / 3D" }), o.ui.fullscreen && n.push({ keys: "Full screen button", text: "Full screen; Esc leaves it" }), n;
}
const Bt = (o) => Math.max(0, Math.min(255, Math.round(o)));
function qt(o, e, t) {
  return "#" + [o, e, t].map((s) => Bt(s).toString(16).padStart(2, "0")).join("").toUpperCase();
}
function li(o) {
  const e = /^#([0-9a-f]{6})$/i.exec(o.trim());
  if (!e) return null;
  const t = parseInt(e[1], 16);
  return [t >> 16 & 255, t >> 8 & 255, t & 255];
}
function di(o) {
  const e = o.trim();
  let t = /^#?([0-9a-f]{3})$/i.exec(e);
  return t ? "#" + [...t[1]].map((s) => s + s).join("").toUpperCase() : (t = /^#?([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(e), t ? "#" + t[1].toUpperCase() : (t = /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/i.exec(e), t ? qt(Number(t[1]), Number(t[2]), Number(t[3])) : null));
}
const Ae = (o) => typeof o == "number" && Number.isFinite(o), Me = (o) => Array.isArray(o) && o.length === 3 && o.every(Ae), Z = (o) => Math.round(o * 1e3) / 1e3, be = (o) => [Z(o[0]), Z(o[1]), Z(o[2])];
function at(o) {
  if (typeof o != "object" || o === null) return;
  const e = o;
  if (e.dimension !== "2d" && e.dimension !== "3d" || !Me(e.target) || !Ae(e.halfHeight) || e.halfHeight <= 0 || !Ae(e.aspect) || e.aspect <= 0) return;
  const t = { dimension: e.dimension, target: be(e.target), halfHeight: Z(e.halfHeight), aspect: Z(e.aspect) };
  if (e.dimension === "3d") {
    if (!Me(e.direction) || Math.hypot(...e.direction) < 1e-6) return;
    t.direction = e.direction, Me(e.up) && (t.up = e.up);
  }
  return Array.isArray(e.hiddenGroups) && (t.hiddenGroups = e.hiddenGroups.filter((s) => s === null || typeof s == "string")), t;
}
function ye(o) {
  return { ...o, target: be(o.target), halfHeight: Z(o.halfHeight), aspect: Z(o.aspect), ...o.direction ? { direction: be(o.direction) } : {}, ...o.up ? { up: be(o.up) } : {} };
}
function _t(o, e) {
  return Math.max(o.halfHeight, o.halfHeight * o.aspect / Math.max(e, 1e-6));
}
function Kt(o) {
  const e = [];
  let t = 0;
  if (!Array.isArray(o)) return { views: e, dropped: o === void 0 ? 0 : 1 };
  for (const s of o) {
    const i = typeof s?.name == "string" ? s.name.trim().slice(0, 80) : "", n = at(s?.view);
    !i || !n || e.some((r) => r.name === i) ? t++ : e.push({ name: i, view: n });
  }
  return { views: e, dropped: t };
}
function Wt(o, e) {
  return !!o && !!e && JSON.stringify(ye(o)) === JSON.stringify(ye(e));
}
function qe(o) {
  return o.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function Xt(o, e) {
  const t = e.trim();
  if (!t) return;
  const s = qe(t);
  return o.find((i) => i.name === t) ?? o.find((i) => i.name.toLowerCase() === t.toLowerCase()) ?? (s ? o.find((i) => qe(i.name) === s) : void 0);
}
function Se(o) {
  const e = [];
  o?.view && e.push({ label: "Start view", view: o.view, start: !0 });
  for (const t of o?.views ?? []) e.push({ label: t.name, view: t.view, start: !1 });
  return e;
}
function ce(o) {
  let e = o >>> 0;
  return () => {
    e = e + 1831565813 >>> 0;
    let t = e;
    return t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61), ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function ci(o) {
  const e = Math.max(1, Math.floor(o.nodes)), t = Math.max(1, Math.min(o.clusters ?? Math.ceil(Math.sqrt(e) / 2), e)), s = ce(o.seed ?? 1), i = [], n = Array.from({ length: t }, () => []);
  for (let d = 0; d < e; d++) {
    const h = d % t;
    n[h].push(d), i.push({ id: `n${d + 1}`, label: `N${d + 1}`, group: `Group ${h + 1}` });
  }
  const r = Math.floor(e * (o.avgDegree ?? 4) / 2), a = o.crossRatio ?? 0.08, l = /* @__PURE__ */ new Set(), c = [];
  for (let d = 0; c.length < r && d < r * 20; d++) {
    const h = Math.floor(s() * e);
    let u;
    if (s() < a) u = Math.floor(s() * e);
    else {
      const m = n[h % t];
      u = m[Math.floor(s() * m.length)];
    }
    if (h === u) continue;
    const p = h < u ? `${h}-${u}` : `${u}-${h}`;
    if (l.has(p)) continue;
    l.add(p);
    const f = { id: `e${c.length + 1}`, source: i[h].id, target: i[u].id };
    o.weighted && (f.weight = 1 + Math.floor(s() * 5)), c.push(f);
  }
  return { directed: !!o.directed, nodes: i, edges: c };
}
function hi(o) {
  const e = Math.max(20, Math.floor(o.nodes)), t = ce(o.seed ?? 1), s = [], i = [], n = /* @__PURE__ */ new Set(), r = (g) => g[Math.floor(t() * g.length)], a = (g, b) => {
    const v = `n${s.length + 1}`;
    return s.push({ id: v, label: `${g[0]}${s.length + 1}`, group: g, props: b }), v;
  }, l = (g, b, v = {}, y = !1) => {
    const k = g < b ? `${g}|${b}` : `${b}|${g}`;
    if (!y && (g === b || n.has(k))) return;
    n.add(k);
    const E = { id: `e${i.length + 1}`, source: g, target: b, ...v };
    !("weight" in v) && t() < 0.25 && (E.weight = 1 + Math.floor(t() * 4)), i.push(E);
  }, c = (g) => Math.floor(e * g), d = c(0.04), h = c(0.3), u = c(0.32), p = c(0.14), f = [];
  for (; s.length < h; ) {
    const g = Math.min(3 + Math.floor(t() * 7), h - s.length);
    if (g < 2) break;
    const b = Array.from({ length: g }, () => a("Cliques", { clique: f.length + 1 }));
    for (let v = 0; v < g; v++) for (let y = v + 1; y < g; y++) l(b[v], b[y]);
    f.push(b);
  }
  const m = [], w = Math.min(5, u - s.length), S = Array.from({ length: Math.max(w, 2) }, () => a("Hubs"));
  for (let g = 0; g < S.length; g++) for (let b = g + 1; b < S.length; b++)
    l(S[g], S[b]), m.push(S[g], S[b]);
  for (f.length && l(S[0], r(r(f))); s.length < h + u; ) {
    const g = a("Hubs"), b = 1 + Math.floor(t() * 3);
    for (let v = 0; v < b; v++) {
      const y = r(m);
      l(g, y), m.push(g, y);
    }
  }
  for (; s.length < h + u + p; ) {
    const g = Math.min(3 + Math.floor(t() * 10), h + u + p - s.length), b = Array.from({ length: g }, () => a("Chains"));
    l(b[0], r(s.slice(0, s.length - g)).id);
    for (let v = 1; v < g; v++) l(b[v - 1], b[v]);
    g > 4 && t() < 0.3 && l(b[g - 1], b[0]);
  }
  for (; s.length < e - d; ) {
    const g = a("Leaves");
    l(g, t() < 0.5 ? r(m) : r(s.slice(0, s.length - 1)).id);
  }
  for (; s.length < e; ) a("Isolated");
  for (let g = 0; g < Math.ceil(e / 80); g++) l(r(s.filter((b) => b.group !== "Isolated")).id, r(s.filter((b) => b.group !== "Isolated")).id);
  for (let g = 0; g < 4 && i.length; g++) {
    const b = r(i);
    l(b.source, b.target, { weight: 2 + g, label: `parallel ${g + 1}` }, !0);
  }
  for (let g = 0; g < 3; g++) {
    const b = r(s.filter((v) => v.group !== "Isolated")).id;
    l(b, b, { label: "self" }, !0);
  }
  return { directed: !!o.directed, meta: { title: `Mixed network, ${e} nodes` }, nodes: s, edges: i };
}
const $e = {
  theme: 'Base look. Built in: "light", "dark", "blueprint"; more can be added with registerTheme(). Everything below overrides the theme.',
  dimension: '"2d" (flat, orthographic) or "3d" (perspective). A graph file can store its own dimension in meta.dimension.',
  background: "Canvas background.",
  "background.color": "CSS color of the background (top color when gradientTo is set).",
  "background.gradientTo": "CSS color for a vertical gradient from color to this one, or null for a solid background.",
  "background.transparent": "true: no background at all, the page behind the view shows through.",
  node: "Default look of nodes. A node can override color, shape and size itself; group colors and rules sit in between.",
  "node.color": "Fill color when the node has neither its own color nor a group color.",
  "node.shape": "circle, square, rectangle, diamond, hexagon, triangle or card (title plus lines, e.g. UML classes). 2D: flat polygons, 3D: solids.",
  "node.size": "Diameter in world units.",
  "node.aspect": 'Width / height of the "rectangle" shape.',
  "node.opacity": "Opacity of all nodes, 0 to 1.",
  "node.borderColor": `Outline color: a CSS color, or "auto" for a darker shade of each node's own color (lighter for very dark nodes). Set node.borderWidth to 0 for no outline.`,
  "node.borderWidth": "Outline width in world units.",
  "node.labelColor": "Text color of the node label.",
  edge: "Default look of edges. An edge can override color, width and dashed itself; rules sit in between.",
  "edge.color": "Line color.",
  "edge.width": "Line width in CSS pixels.",
  "edge.dashed": "true: dashed lines.",
  "edge.opacity": "Opacity of all edges, 0 to 1.",
  "edge.arrows": "Draw arrow heads on directed edges.",
  "edge.arrowSize": "Arrow head length in world units.",
  "edge.curveSpacing": "Distance between parallel edges of the same node pair, in world units.",
  "edge.loopSize": "Diameter of self loops as a multiple of the node size (2 = twice as wide as a round node). The default leaves room for the edge text, which sits just outside the loop, and stays clear of neighbors at the usual layout distance. Several loops on one node grow and turn around it.",
  "edge.dashSize": "Length of a dash in world units (dashed edges).",
  "edge.gapSize": "Length of a gap in world units (dashed edges).",
  "edge.widthByWeight": "Map the weights of the graph to line widths.",
  "edge.widthByWeight.enabled": "true: width depends on the weight (lowest weight = min, highest = max).",
  "edge.widthByWeight.min": "Line width in pixels for the lowest weight.",
  "edge.widthByWeight.max": "Line width in pixels for the highest weight.",
  label: "Node labels. A label may contain line breaks, and a node can have a smaller sublabel below it.",
  "label.show": "Show labels at all.",
  "label.font": "CSS font family of labels and sublabels.",
  "label.size": 'Font size: world units in "world" mode, CSS pixels in "screen" mode.',
  "label.color": "Default label color (a node style can override it with labelColor).",
  "label.subSize": "Font size of the sublabel.",
  "label.subColor": "Color of the sublabel.",
  "label.background": "CSS color of a box behind the label, or null for none.",
  "label.padding": "Space between text and label box edge.",
  "label.maxCount": "Labels are skipped above this node count (tooltips still work).",
  "label.maxChars": "Longer lines are cut off with an ellipsis.",
  "label.mode": '"world": labels scale with the zoom. "screen": constant pixel size.',
  "label.resolution": "Texture pixels per label unit. Higher is sharper and needs more memory.",
  "label.gap": "Distance between node and label, in world units.",
  weight: "Text on edges: label and weight.",
  "weight.show": '"auto": show weights other than 1. "always" or "never".',
  "weight.font": "CSS font family of edge texts.",
  "weight.size": "Font size of edge texts.",
  "weight.color": "Text color of edge texts.",
  "weight.background": "CSS color of the box behind edge texts, or null.",
  "weight.padding": "Space between text and box edge.",
  "weight.maxCount": "Edge texts are skipped above this edge count.",
  "weight.decimals": "Maximum number of decimals shown for weights.",
  card: 'Look of nodes with the "card" shape (title in a header band, lines below; "---" is a separator).',
  "card.background": "Card body color.",
  "card.border": "Border and separator color.",
  "card.headerBackground": "Header band color, or null to use the node color.",
  "card.headerColor": "Title text color.",
  "card.textColor": "Body text color.",
  "card.font": "CSS font family.",
  "card.size": "Font size in world units.",
  "card.padding": "Inner padding in world units.",
  selection: "Highlighting of selected and hovered items.",
  "selection.color": "Outline color of selected nodes and color of selected edges.",
  "selection.hoverColor": "Outline color of the hovered node and color of the hovered edge.",
  "selection.width": "Outline width of selected nodes, in world units.",
  gizmo: "Transform gizmo of the selection (needs interaction.gizmo). Snapping is active while Ctrl or Cmd is held.",
  "gizmo.size": "Size of the gizmo.",
  "gizmo.space": '"world" or "local" axes.',
  "gizmo.snapTranslate": "Snap distance for moving, in world units.",
  "gizmo.snapRotate": "Snap angle for rotating, in degrees.",
  "gizmo.snapScale": "Snap step for scaling.",
  groups: "Colors by node group.",
  "groups.palette": "Colors handed out to groups in order of first appearance, then repeated.",
  "groups.colors": 'Fixed colors per group name, for example { "Sales": "#e0b872" }.',
  rules: `Style rules, applied in order after the group color and before the values stored on the node or edge.
Example: { "target": "node", "match": { "group": "Design" }, "style": { "shape": "diamond" } }
match keys: id, group, tag, prop [key, value]. Node style keys: color, shape, size, borderColor, borderWidth, labelColor. Edge: color, width, dashed.`,
  camera: "Camera and view fitting.",
  "camera.fov": "3D field of view in degrees.",
  "camera.zoomMin": "Smallest 2D zoom.",
  "camera.zoomMax": "Largest 2D zoom.",
  "camera.fitPadding": "Margin factor when the graph is fitted into the view (1 = tight).",
  "camera.autoFit": "Fit the graph into the view after loading and after a layout.",
  "camera.damping": "Smooth camera motion (orbit mode).",
  "camera.useSavedView": "Start with the camera position saved in the graph file (meta.view, set in the editor), if there is one. The saved area is kept visible in any window shape. false: always fit the whole graph.",
  "camera.rotation": '3D only. "orbit": horizon stays level, tilt stops at the poles. "free": trackball, unlimited rotation around every axis.',
  layout: "Automatic placement of nodes.",
  "layout.name": "force (general networks), tree (clean hierarchy), layered (DAG with cross links), circle, grid, sphere or random.",
  "layout.idealLength": "Spring length of the force layout, in world units.",
  "layout.spacing": "Minimum node distance when node sizes are unknown.",
  "layout.gap": "Free space kept between node boxes (node plus label) by tree, layered, circle, grid and sphere.",
  "layout.weightMode": 'Edge weights in the force layout. "ignore": no effect. "closer": heavier edge = shorter (similarity, strength of a tie). "longer": heavier edge = longer (distance, cost, duration). Lengths are relative to the median weight and limited to 0.25x to 4x of layout.idealLength.',
  "layout.gravity": "Pull towards the center in the force layout, keeps separate parts together.",
  "layout.direction": '"TB" (top to bottom) or "LR" (left to right) for tree and layered.',
  "layout.seed": "Seed of the random start positions, so layouts are reproducible.",
  "layout.animate": "true: the force layout is shown while it is calculated. false: it is calculated first and the graph appears when it is finished (Esc stops it and keeps the result so far).",
  "layout.autoRun": "Run the layout when a loaded graph has nodes without coordinates.",
  search: 'Search box (ui.search): finds nodes while typing and selects them. Terms are case-insensitive substrings, several terms must all match. field:term searches one field: group:Sales, tag:team, id:n12, label:"New York", url:pages/, prop:2019.',
  "search.minChars": "Terms shorter than this are ignored, so typing the first letter does not select half the graph.",
  "search.fields": "Fields searched by plain terms: label, sublabel, id, group, tags, url, props.",
  "search.fitOnEnter": "Enter in the search box zooms to the matches.",
  interaction: "What visitors can do.",
  "interaction.dragNodes": "Nodes can be dragged.",
  "interaction.select": "Nodes and edges can be selected.",
  "interaction.multiSelect": "Shift-click and Shift-drag select several.",
  "interaction.hover": "Highlight the item under the pointer.",
  "interaction.tooltip": "Show a tooltip with details for the hovered item.",
  "interaction.gizmo": "Show the transform gizmo (move, rotate, scale) for the selected nodes.",
  "interaction.cameraKeys": "Keyboard camera control while the pointer is over the view: arrow keys turn (3D) or pan, Shift+arrows pan, + and - zoom, period frames the selection, and Space+W A S D Q E flies.",
  "interaction.axisLock": "Holding X, Y or Z while dragging a node locks the movement to that axis.",
  "interaction.openLinks": 'Gesture that opens the url of a node or edge: "ctrl-click" (default, keeps plain clicks for selecting), "click", "dblclick" or "never" (no links at all).',
  "interaction.pickLimit": "Edges are not hit-tested above this edge count (speed).",
  links: "Website content behind node and edge urls.",
  "links.baseUrl": 'Prefix for relative urls, for example "content/".',
  "links.target": '"self" (navigate), "blank" (new tab), "panel" (sandboxed iframe inside the view) or "event" (your code decides, listen to the link event).',
  "links.allowAbsolute": "Allow absolute http(s) and mailto links. Relative paths are always allowed; javascript: and data: never.",
  "links.panelSandbox": 'sandbox attribute of the iframe used by target "panel".',
  "links.badge": "Draw a small link badge on every node and edge that has a url, so visitors see what is clickable.",
  "links.badgeColor": "Color of the link badge.",
  "links.badgeSize": "Size of the link badge in world units.",
  "links.hint": 'Tooltips of linked items say how to open the page (for example "Ctrl+click to open the page").',
  "links.chip": 'Show an "Open page" chip next to a single selected node or edge that has a url. Works with touch and needs no modifier key.',
  "links.chipLabel": "Text of that chip (translate it here).",
  ui: "Buttons, tooltip and panel around the canvas.",
  "ui.controls": "Zoom, fit and 2D/3D buttons.",
  "ui.views": "Button with a menu of the views saved in the graph: the start view first, then the named views (meta.views). It appears only when the graph has some.",
  "ui.viewHash": 'A page address that ends in #name opens the saved view of that name, for example graph.html#overview. The name is matched exactly, then ignoring case, then in URL form ("Café Overview" is cafe-overview). It wins over the start view.',
  "ui.search": "Search box in the corner: finds and selects nodes and whole groups while you type (see search).",
  "ui.legend": "Legend of the node groups in the bottom left corner (shown with two or more groups). Click a group to select it, Shift+click to add it, the eye hides or shows it.",
  "ui.stats": "Performance overlay in the top right corner: frames per second while rendering, CPU time per frame, draw calls, triangles, layout and rebuild times, and a benchmark button. For measuring changes.",
  "ui.help": "Help button (question mark) that lists the controls of this view, including the link gesture and full screen.",
  "ui.fullscreen": "Full screen / back button (the usual corner icon). Set false to remove it.",
  "ui.injectStyles": 'Inject the default CSS once. Set false to ship your own (the class names start with "gs-").',
  "ui.cssVars": "CSS custom properties set on the view as --gs-<name>; they style tooltip, buttons and panel.",
  "ui.cssVars.font": "Font family of the DOM parts.",
  "ui.cssVars.panel-bg": "Background of tooltip, buttons and panel.",
  "ui.cssVars.panel-fg": "Text color of tooltip, buttons and panel.",
  "ui.cssVars.panel-border": "Border color of tooltip, buttons and panel.",
  "ui.cssVars.accent": "Highlight color (button hover, selection box).",
  "ui.cssVars.radius": "Corner radius of buttons and tooltip.",
  render: "Renderer settings.",
  "render.antialias": "Smooth edges (needs a reload of the view to change).",
  "render.trueColors": "3D only. true: nodes are drawn without lighting, so the color you see (for example with a screen color picker) is exactly the node color. false: lit solids that look more three-dimensional but are shaded. 2D is always exact.",
  "render.pixelRatio": "Device pixel ratio to render at, or null for the screen default (maximum 2)."
}, K = (o) => typeof o == "object" && o !== null && !Array.isArray(o), lt = /* @__PURE__ */ new Set(["groups.colors", "ui.cssVars"]);
function Yt(o, e) {
  const t = [];
  for (const s of o.split(`
`)) {
    let i = "";
    for (const n of s.split(" "))
      i && i.length + 1 + n.length > e ? (t.push(i), i = n) : i = i ? `${i} ${n}` : n;
    t.push(i);
  }
  return t;
}
const Jt = `// Graphscape configuration: JSON with comments.
// Comments (// and /* */) and trailing commas are allowed here and are ignored when applying.
// Values that equal the default are fine to keep, they are dropped when the configuration is saved.
`;
function ui(o, e = !0) {
  const t = (i, n) => {
    const r = $e[i];
    return r ? Yt(r, Math.max(40, 100 - n.length)).map((a) => `${n}// ${a}`.trimEnd()).join(`
`) + `
` : "";
  }, s = (i, n, r) => {
    if (K(i)) {
      const a = Object.keys(i);
      if (a.length === 0) return "{}";
      const l = r + "  ";
      return `{
${a.map((d) => {
        const h = n ? `${n}.${d}` : d;
        return `${t(h, l)}${l}${JSON.stringify(d)}: ${s(i[d], h, l)}`;
      }).join(`,
`)}
${r}}`;
    }
    if (Array.isArray(i)) {
      if (i.length === 0) return "[]";
      if (i.every((l) => typeof l != "object" || l === null)) return `[${i.map((l) => JSON.stringify(l)).join(", ")}]`;
      const a = r + "  ";
      return `[
${i.map((l) => a + JSON.stringify(l)).join(`,
`)}
${r}]`;
    }
    return JSON.stringify(i) ?? "null";
  };
  return (e ? Jt : "") + s(o, "", "") + `
`;
}
function Qt(o) {
  let e = "", t = 0;
  const s = o.length;
  let i = !1;
  for (; t < s; ) {
    const n = o[t];
    if (i) {
      if (e += n, n === "\\") {
        e += o[t + 1] ?? "", t += 2;
        continue;
      }
      n === '"' && (i = !1), t++;
    } else if (n === '"')
      i = !0, e += n, t++;
    else if (n === "/" && o[t + 1] === "/")
      for (; t < s && o[t] !== `
`; ) t++;
    else if (n === "/" && o[t + 1] === "*") {
      const r = o.indexOf("*/", t + 2);
      t = r < 0 ? s : r + 2;
    } else
      (n === "}" || n === "]") && (e = e.replace(/,\s*$/, "")), e += n, t++;
  }
  return e;
}
function pi(o) {
  return JSON.parse(Qt(o.replace(/^\uFEFF/, "")));
}
function dt(o, e) {
  const t = {};
  if (!K(e)) return t;
  for (const [s, i] of Object.entries(e)) {
    const n = K(o) ? o[s] : void 0;
    if (K(i) && K(n)) {
      const r = dt(n, i);
      Object.keys(r).length && (t[s] = r);
    } else JSON.stringify(i) !== JSON.stringify(n) && (t[s] = i);
  }
  return t;
}
function fi(o, e = {}) {
  const t = typeof o.theme == "string" ? o.theme : void 0, s = me(te(e, { theme: t })), i = dt(s, o);
  return t !== void 0 && (i.theme = t), te(e, i);
}
function Zt(o, e = ee, t = "") {
  const s = [];
  if (!K(o) || !K(e)) return s;
  for (const [i, n] of Object.entries(o)) {
    const r = t ? `${t}.${i}` : i;
    i in e ? K(n) && !lt.has(r) && s.push(...Zt(n, e[i], r)) : s.push(r);
  }
  return s;
}
function gi() {
  const o = [], e = (t, s) => {
    if (K(t))
      for (const [i, n] of Object.entries(t)) {
        const r = s ? `${s}.${i}` : i;
        r in $e || o.push(r), lt.has(r) || e(n, r);
      }
  };
  e(ee, "");
  for (const t of Object.keys(ee.ui.cssVars)) `ui.cssVars.${t}` in $e || o.push(`ui.cssVars.${t}`);
  return o;
}
function ct(o, e) {
  const t = o.match;
  return typeof t == "function" ? t(e) : !(t.id !== void 0 && e.id !== t.id || t.group !== void 0 && e.group !== t.group || t.tag !== void 0 && !e.tags?.includes(t.tag) || t.prop && e.props?.[t.prop[0]] !== t.prop[1]);
}
function Ne(o) {
  const e = /* @__PURE__ */ new Map();
  for (const t of o.nodes) t.group !== void 0 && !e.has(t.group) && e.set(t.group, e.size);
  return e;
}
function Ie(o, e, t) {
  const { aspect: s, opacity: i, ...n } = e.node, r = { ...n };
  if (o.group !== void 0) {
    const a = e.groups.palette, l = e.groups.colors[o.group] ?? (a.length ? a[(t.get(o.group) ?? 0) % a.length] : void 0);
    l && (r.color = l);
  }
  for (const a of e.rules) a.target === "node" && ct(a, o) && Object.assign(r, a.style);
  return o.color && (r.color = o.color), o.shape && (r.shape = o.shape), o.size && o.size > 0 && (r.size = o.size), r;
}
function es(o, e, t, s) {
  const { color: i, width: n, dashed: r } = t.edge, a = { color: i, width: n, dashed: r }, l = t.edge.widthByWeight;
  if (l.enabled) {
    const c = s.max > s.min ? (e - s.min) / (s.max - s.min) : 0;
    a.width = l.min + (l.max - l.min) * Math.max(0, Math.min(1, c));
  }
  for (const c of t.rules) c.target === "edge" && ct(c, o) && Object.assign(a, c.style);
  return o.color && (a.color = o.color), o.width && o.width > 0 && (a.width = o.width), o.dashed !== void 0 && (a.dashed = o.dashed), a.width = Math.round(a.width * 2) / 2, a;
}
function Ee(o) {
  const e = {};
  for (const [t, s] of Object.entries(o)) s !== void 0 && (e[t] = s);
  return e;
}
class he {
  directed = !1;
  meta = {};
  warnings = [];
  nodes = /* @__PURE__ */ new Map();
  edges = [];
  edgeIds = /* @__PURE__ */ new Set();
  hasNode(e) {
    return this.nodes.has(e);
  }
  node(e) {
    return this.nodes.get(e);
  }
  addNode(e, t = {}) {
    const s = this.nodes.get(e);
    if (s)
      return Object.assign(s, Ee(t), { id: e }), s;
    const i = { ...Ee(t), id: e };
    return this.nodes.set(e, i), i;
  }
  ensureNode(e) {
    return this.nodes.get(e) ?? this.addNode(e);
  }
  addEdge(e, t, s = {}) {
    this.ensureNode(e), this.ensureNode(t);
    let i = s.id;
    if (!i || this.edgeIds.has(i)) {
      let r = this.edges.length + 1;
      for (; this.edgeIds.has(`e${r}`); ) r++;
      i = `e${r}`;
    }
    this.edgeIds.add(i);
    const n = { ...Ee(s), id: i, source: e, target: t };
    return this.edges.push(n), n;
  }
  build() {
    return { directed: this.directed, meta: this.meta, nodes: [...this.nodes.values()], edges: this.edges };
  }
}
function F(o) {
  if (typeof o == "number") return Number.isFinite(o) ? o : void 0;
  if (typeof o == "string" && o.trim() !== "") {
    const e = Number(o);
    return Number.isFinite(e) ? e : void 0;
  }
}
function se(o) {
  if (typeof o == "boolean") return o;
  if (typeof o == "number") return o !== 0;
  if (typeof o == "string") {
    const e = o.trim().toLowerCase();
    if (["true", "1", "yes"].includes(e)) return !0;
    if (["false", "0", "no"].includes(e)) return !1;
  }
}
function de(o) {
  if (!o) return;
  const e = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(o.trim());
  if (!e) return;
  let t = e[1];
  return t.length === 3 && (t = [...t].map((s) => s + s).join("")), "#" + t.slice(0, 6).toUpperCase();
}
function ts(o, e) {
  const t = [];
  let s = [], i = "", n = !1;
  for (let r = 0; r < o.length; r++) {
    const a = o[r];
    n ? a === '"' ? o[r + 1] === '"' ? (i += '"', r++) : n = !1 : i += a : a === '"' && i === "" ? n = !0 : a === e ? (s.push(i), i = "") : a === `
` || a === "\r" ? (a === "\r" && o[r + 1] === `
` && r++, s.push(i), i = "", s.some((l) => l.trim() !== "") && t.push(s), s = []) : i += a;
  }
  return s.push(i), s.some((r) => r.trim() !== "") && t.push(s), t;
}
const ss = {
  source: "source",
  from: "source",
  src: "source",
  target: "target",
  to: "target",
  dst: "target",
  dest: "target",
  weight: "weight",
  value: "weight",
  w: "weight",
  label: "label",
  url: "url",
  directed: "directed",
  group: "group"
};
function is(o, e = !1) {
  const t = o.split(/\r?\n/, 1)[0] ?? "", s = [",", ";", "	"].map((d) => ({ d, n: t.split(d).length })).sort((d, h) => h.n - d.n)[0].d, i = ts(o, s), n = new he();
  if (n.directed = e, i.length === 0) return { graph: n.build(), warnings: ["Empty file"], format: "csv" };
  const r = i[0].map((d) => ss[d.trim().toLowerCase()]), a = r.includes("source") && r.includes("target"), l = a ? r : ["source", "target", "weight", "label"];
  for (const d of a ? i.slice(1) : i) {
    const h = {};
    if (l.forEach((f, m) => {
      f && d[m] !== void 0 && (h[f] = d[m].trim());
    }), !h.source) continue;
    if (!h.target) {
      n.addNode(h.source, { label: h.label || void 0, url: h.url || void 0, group: h.group || void 0 });
      continue;
    }
    let u = F(h.weight), p = h.label || void 0;
    !a && u === void 0 && h.weight && (p = h.weight, u = void 0), n.addEdge(h.source, h.target, { weight: u, label: p, url: h.url || void 0, directed: se(h.directed) });
  }
  const c = n.build();
  for (const d of c.edges) d.directed === c.directed && delete d.directed;
  return { graph: c, warnings: n.warnings, format: "csv" };
}
const _e = (o) => {
  const e = o === void 0 ? "" : String(o);
  return /[",\n\r;]/.test(e) ? `"${e.replace(/"/g, '""')}"` : e;
};
function os(o) {
  const e = ["source,target,weight,label,url,directed"], t = /* @__PURE__ */ new Set();
  for (const s of o.edges)
    t.add(s.source), t.add(s.target), e.push([s.source, s.target, s.weight ?? 1, s.label, s.url, s.directed ?? o.directed].map(_e).join(","));
  for (const s of o.nodes) t.has(s.id) || e.push([s.id, "", "", s.label, s.url, ""].map(_e).join(","));
  return e.join(`
`) + `
`;
}
function ns(o) {
  const e = [], t = /-?(?:\d+\.?\d*|\.\d+)/y, s = /[A-Za-z_\u0080-\uffff][A-Za-z_0-9\u0080-\uffff]*/y, i = o.length;
  let n = 0;
  for (; n < i; ) {
    const r = o[n];
    if (/\s/.test(r)) n++;
    else if (r === "/" && o[n + 1] === "/") {
      const a = o.indexOf(`
`, n);
      n = a < 0 ? i : a + 1;
    } else if (r === "/" && o[n + 1] === "*") {
      const a = o.indexOf("*/", n + 2);
      n = a < 0 ? i : a + 2;
    } else if (r === "#" && (n === 0 || o[n - 1] === `
`)) {
      const a = o.indexOf(`
`, n);
      n = a < 0 ? i : a + 1;
    } else if (r === '"') {
      let a = n + 1, l = "";
      for (; a < i && o[a] !== '"'; )
        o[a] === "\\" && o[a + 1] === '"' ? (l += '"', a += 2) : o[a] === "\\" && o[a + 1] === `
` ? a += 2 : l += o[a++];
      e.push({ t: "str", v: l }), n = a + 1;
    } else if (r === "<") {
      let a = 0, l = n;
      for (; l < i; l++)
        if (o[l] === "<") a++;
        else if (o[l] === ">" && --a === 0) break;
      const c = o.slice(n + 1, l).replace(/<br\s*\/?>/gi, `
`).replace(/<[^>]*>/g, "");
      e.push({ t: "str", v: c.trim() }), n = l + 1;
    } else if (r === "-" && (o[n + 1] === ">" || o[n + 1] === "-"))
      e.push({ t: "sym", v: o.slice(n, n + 2) }), n += 2;
    else {
      t.lastIndex = n, s.lastIndex = n;
      const a = t.exec(o), l = s.exec(o);
      a ? (e.push({ t: "id", v: a[0] }), n += a[0].length) : l ? (e.push({ t: "id", v: l[0] }), n += l[0].length) : (e.push({ t: "sym", v: r }), n++);
    }
  }
  return e;
}
const rs = {
  box: "rectangle",
  rect: "rectangle",
  rectangle: "rectangle",
  plaintext: "rectangle",
  plain: "rectangle",
  none: "rectangle",
  square: "square",
  ellipse: "circle",
  oval: "circle",
  circle: "circle",
  doublecircle: "circle",
  point: "circle",
  diamond: "diamond",
  hexagon: "hexagon",
  octagon: "hexagon",
  triangle: "triangle",
  record: "card",
  mrecord: "card"
}, X = (o) => o.replace(/\\n|\\l|\\r/g, `
`);
function Ke(o) {
  const e = o.replace(/^\/[a-z0-9]+\//i, "");
  return e.startsWith("#") ? e.slice(0, 7) : e.split(":")[0];
}
class as {
  constructor(e) {
    this.toks = e;
  }
  p = 0;
  b = new he();
  warnedBoth = !1;
  peek(e = 0) {
    return this.toks[this.p + e];
  }
  next() {
    const e = this.toks[this.p++];
    if (!e) throw new Error("Unexpected end of DOT input");
    return e;
  }
  isSym(e, t = 0) {
    const s = this.peek(t);
    return !!s && s.t === "sym" && s.v === e;
  }
  parse() {
    this.peek()?.t === "id" && this.peek().v.toLowerCase() === "strict" && this.next();
    const e = this.next().v.toLowerCase();
    if (e !== "graph" && e !== "digraph") throw new Error('Expected "graph" or "digraph"');
    if (this.b.directed = e === "digraph", !this.isSym("{")) {
      const s = this.next().v;
      s && (this.b.meta.title = s);
    }
    if (!this.isSym("{")) throw new Error('Expected "{"');
    this.next();
    const t = { nodeDef: {}, edgeDef: {} };
    this.stmtList(t), t.label && !this.b.meta.title && (this.b.meta.title = X(t.label));
  }
  attrList() {
    const e = {};
    for (; this.isSym("["); ) {
      for (this.next(); !this.isSym("]"); ) {
        const t = this.next();
        if (t.t === "sym") continue;
        let s = "true";
        this.isSym("=") && (this.next(), s = this.next().v), e[t.v] = s;
      }
      this.next();
    }
    return e;
  }
  stmtList(e) {
    const t = /* @__PURE__ */ new Set();
    for (; this.peek(); ) {
      const s = this.peek();
      if (s.t === "sym" && (s.v === ";" || s.v === ",")) {
        this.next();
        continue;
      }
      if (s.t === "sym" && s.v === "}")
        return this.next(), t;
      const i = s.v.toLowerCase();
      if (s.t === "id" && (i === "node" || i === "edge" || i === "graph") && this.isSym("[", 1)) {
        this.next();
        const l = this.attrList();
        i === "node" ? Object.assign(e.nodeDef, l) : i === "edge" ? Object.assign(e.edgeDef, l) : l.label && (e.label = l.label);
        continue;
      }
      if ((s.t === "id" || s.t === "str") && this.isSym("=", 1)) {
        this.next(), this.next();
        const l = this.next().v;
        s.v === "label" && (e.label = l);
        continue;
      }
      const n = [this.operand(e, t)];
      let r = !1;
      for (; this.isSym("->") || this.isSym("--"); )
        this.next(), r = !0, n.push(this.operand(e, t));
      const a = this.attrList();
      if (r)
        for (let l = 0; l + 1 < n.length; l++)
          for (const c of n[l]) for (const d of n[l + 1]) this.addEdge(c, d, { ...e.edgeDef, ...a });
      else
        for (const l of n[0]) this.applyNode(l, a);
    }
    throw new Error('Unterminated DOT block (missing "}")');
  }
  operand(e, t) {
    const s = this.peek();
    if (!s) throw new Error("Unexpected end of DOT input");
    if (s.t === "id" && s.v.toLowerCase() === "subgraph" || s.t === "sym" && s.v === "{") {
      let n = "";
      if (s.t === "id" && (this.next(), this.isSym("{") || (n = this.next().v)), !this.isSym("{")) return [];
      this.next();
      const r = { nodeDef: { ...e.nodeDef }, edgeDef: { ...e.edgeDef } }, a = this.stmtList(r);
      if (/^cluster/i.test(n)) {
        const l = r.label ? X(r.label) : n.replace(/^cluster_?/i, "") || n;
        for (const c of a) {
          const d = this.b.node(c);
          d && d.group === void 0 && (d.group = l);
        }
      }
      return a.forEach((l) => t.add(l)), [...a];
    }
    const i = this.next().v;
    for (; this.isSym(":"); )
      this.next(), this.peek() && this.peek().t !== "sym" && this.next();
    return this.b.hasNode(i) || (this.b.addNode(i), this.applyNode(i, e.nodeDef)), t.add(i), [i];
  }
  applyNode(e, t) {
    const s = this.b.ensureNode(e), i = {};
    t.label !== void 0 && t.label !== "\\N" && (i.label = X(t.label));
    const n = t.fillcolor ?? (t.style?.includes("filled") ? t.color : void 0) ?? t.color;
    n && (i.color = Ke(n));
    const r = t.shape ? rs[t.shape.toLowerCase()] : void 0;
    r && (i.shape = r);
    const a = t.URL ?? t.href ?? t.url;
    a && (i.url = a), t.group && (i.group = t.group);
    const l = t.sublabel ?? t.xlabel;
    if (l && (i.sublabel = X(l)), Object.assign(s, i), s.shape === "card" && t.label !== void 0) {
      const c = t.label.replace(/[{}]/g, "").split("|");
      s.label = X(c[0]).trim() || e;
      const d = [];
      c.slice(1).forEach((h, u) => {
        u > 0 && d.push("---"), d.push(...X(h).split(`
`).map((p) => p.trim()).filter(Boolean));
      }), s.body = d;
    }
  }
  addEdge(e, t, s) {
    this.b.hasNode(e) || this.b.addNode(e), this.b.hasNode(t) || this.b.addNode(t);
    const i = s.dir?.toLowerCase();
    let n = this.b.directed, r = e, a = t;
    i === "none" ? n = !1 : i === "forward" ? n = !0 : i === "back" ? (n = !0, r = t, a = e) : i === "both" && (n = !1, this.warnedBoth || (this.b.warnings.push("Edges with dir=both were imported as undirected"), this.warnedBoth = !0));
    const l = {
      weight: F(s.weight),
      label: s.label ? X(s.label) : void 0,
      url: s.URL ?? s.href ?? s.url,
      color: s.color ? Ke(s.color) : void 0,
      dashed: s.style && /dashed|dotted/.test(s.style) ? !0 : void 0,
      width: F(s.penwidth)
    }, c = this.b.addEdge(r, a, l);
    n !== this.b.directed && (c.directed = n);
  }
}
function ls(o) {
  const e = new as(ns(o));
  return e.parse(), { graph: e.b.build(), warnings: e.b.warnings, format: "dot" };
}
const ds = {
  circle: "ellipse",
  square: "square",
  rectangle: "box",
  diamond: "diamond",
  hexagon: "hexagon",
  triangle: "triangle",
  card: "record"
}, V = (o) => `"${o.replace(/"/g, '\\"').replace(/\r?\n/g, "\\n")}"`;
function cs(o) {
  const e = [`${o.directed ? "digraph" : "graph"} ${V(o.meta?.title ?? "G")} {`];
  for (const s of o.nodes) {
    const i = [];
    if (s.shape === "card") {
      const n = s.body?.indexOf("---") ?? -1, r = n < 0 ? s.body ?? [] : (s.body ?? []).slice(0, n), a = n < 0 ? [] : (s.body ?? []).slice(n + 1), l = (c) => c.join("\\l") + (c.length ? "\\l" : "");
      i.push(`label=${V(`{${s.label ?? s.id}|${l(r)}|${l(a)}}`).replace(/\\\\l/g, "\\l")}`, "shape=record");
    } else
      s.label !== void 0 && i.push(`label=${V(s.label)}`), s.shape && i.push(`shape=${ds[s.shape]}`);
    s.sublabel && i.push(`sublabel=${V(s.sublabel)}`), s.color && i.push(`fillcolor=${V(s.color)}`, "style=filled"), s.url && i.push(`URL=${V(s.url)}`), s.group && i.push(`group=${V(s.group)}`), e.push(`  ${V(s.id)}${i.length ? ` [${i.join(", ")}]` : ""};`);
  }
  const t = o.directed ? "->" : "--";
  for (const s of o.edges) {
    const i = [];
    s.weight !== void 0 && i.push(`weight=${s.weight}`), s.label && i.push(`label=${V(s.label)}`), s.url && i.push(`URL=${V(s.url)}`), s.color && i.push(`color=${V(s.color)}`), s.dashed && i.push("style=dashed"), s.width && i.push(`penwidth=${s.width}`), s.directed !== void 0 && s.directed !== o.directed && i.push(`dir=${s.directed ? "forward" : "none"}`), e.push(`  ${V(s.source)} ${t} ${V(s.target)}${i.length ? ` [${i.join(", ")}]` : ""};`);
  }
  return e.push("}"), e.join(`
`) + `
`;
}
const hs = (o) => o.replace(/&quot;/g, '"').replace(/&amp;/g, "&"), us = (o) => o.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
function ps(o) {
  const e = o.replace(/^\s*#.*$/gm, ""), t = /\s*(\[|\]|"[^"]*"|[^\s[\]"]+)/y, s = [];
  let i;
  for (t.lastIndex = 0; (i = t.exec(e)) !== null; ) s.push(i[1]);
  return s;
}
function ht(o, e, t) {
  const s = [];
  for (; e.i < o.length; ) {
    const i = o[e.i++];
    if (i === "]") {
      if (t) throw new Error('Unexpected "]" in GML');
      return s;
    }
    const n = o[e.i++];
    if (n === void 0) throw new Error("Unexpected end of GML");
    n === "[" ? s.push([i, ht(o, e, !1)]) : n.startsWith('"') ? s.push([i, hs(n.slice(1, -1))]) : s.push([i, F(n) ?? n]);
  }
  if (!t) throw new Error("Unterminated list in GML");
  return s;
}
const Fe = (o, e) => o.find(([t]) => t === e)?.[1], O = (o, e) => {
  const t = Fe(o, e);
  return typeof t == "string" || typeof t == "number" ? String(t) : void 0;
}, W = (o, e) => {
  const t = Fe(o, e);
  return typeof t == "number" ? t : typeof t == "string" ? F(t) : void 0;
}, We = (o, e) => {
  const t = Fe(o, e);
  return Array.isArray(t) ? t : void 0;
};
function fs(o) {
  const e = ht(ps(o), { i: 0 }, !0), t = We(e, "graph");
  if (!t) throw new Error("GML document contains no graph [ ... ]");
  const s = new he();
  s.directed = W(t, "directed") === 1;
  const i = O(t, "label");
  i && (s.meta.title = i);
  for (const [a, l] of t) {
    if (a !== "node" || !Array.isArray(l)) continue;
    const c = O(l, "gsId"), d = c ?? O(l, "id");
    if (d === void 0) {
      s.warnings.push("Skipped a node without id");
      continue;
    }
    const h = We(l, "graphics"), u = O(l, "shape"), p = O(l, "body");
    s.addNode(d, {
      label: O(l, "label"),
      sublabel: O(l, "sublabel"),
      x: h ? W(h, "x") : void 0,
      y: h ? W(h, "y") : void 0,
      z: h ? W(h, "z") : void 0,
      group: O(l, "group"),
      url: O(l, "url"),
      color: O(l, "color") ?? (h ? O(h, "fill") : void 0),
      size: W(l, "size"),
      shape: u && xe.includes(u) ? u : void 0,
      body: p ? p.split(`
`) : void 0
    }), c !== void 0 && (s.node(d)._gml = O(l, "id"));
  }
  const n = /* @__PURE__ */ new Map();
  for (const a of s.build().nodes) {
    const l = a._gml;
    l !== void 0 && n.set(l, a.id), delete a._gml;
  }
  const r = (a) => a === void 0 ? void 0 : n.get(a) ?? a;
  for (const [a, l] of t) {
    if (a !== "edge" || !Array.isArray(l)) continue;
    const c = r(O(l, "source")), d = r(O(l, "target"));
    if (c === void 0 || d === void 0) {
      s.warnings.push("Skipped an edge without source/target");
      continue;
    }
    const h = {
      weight: W(l, "weight") ?? W(l, "value"),
      label: O(l, "label"),
      url: O(l, "url"),
      color: O(l, "color")
    }, u = W(l, "directed");
    u !== void 0 && u === 1 !== s.directed && (h.directed = u === 1), s.addEdge(c, d, h);
  }
  return { graph: s.build(), warnings: s.warnings, format: "gml" };
}
function gs(o) {
  const e = (i) => `"${us(i)}"`, t = /* @__PURE__ */ new Map();
  o.nodes.forEach((i, n) => t.set(i.id, n));
  const s = ["graph [", `  directed ${o.directed ? 1 : 0}`];
  o.meta?.title && s.push(`  label ${e(o.meta.title)}`);
  for (const i of o.nodes)
    s.push("  node [", `    id ${t.get(i.id)}`, `    gsId ${e(i.id)}`), i.label !== void 0 && s.push(`    label ${e(i.label)}`), i.sublabel && s.push(`    sublabel ${e(i.sublabel)}`), (i.x !== void 0 || i.y !== void 0) && s.push(`    graphics [ x ${i.x ?? 0} y ${i.y ?? 0}${i.z !== void 0 ? ` z ${i.z}` : ""} ]`), i.group && s.push(`    group ${e(i.group)}`), i.url && s.push(`    url ${e(i.url)}`), i.color && s.push(`    color ${e(i.color)}`), i.shape && s.push(`    shape ${e(i.shape)}`), i.size !== void 0 && s.push(`    size ${i.size}`), i.body?.length && s.push(`    body ${e(i.body.join(`
`))}`), s.push("  ]");
  for (const i of o.edges)
    s.push("  edge [", `    source ${t.get(i.source)}`, `    target ${t.get(i.target)}`), i.weight !== void 0 && s.push(`    weight ${i.weight}`), i.label && s.push(`    label ${e(i.label)}`), i.url && s.push(`    url ${e(i.url)}`), i.color && s.push(`    color ${e(i.color)}`), i.directed !== void 0 && i.directed !== o.directed && s.push(`    directed ${i.directed ? 1 : 0}`), s.push("  ]");
  return s.push("]"), s.join(`
`) + `
`;
}
const ms = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };
function Ce(o) {
  return o.includes("&") ? o.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (e, t) => {
    if (t[0] === "#") {
      const s = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
      return Number.isFinite(s) && s > 0 && s <= 1114111 ? String.fromCodePoint(s) : e;
    }
    return ms[t.toLowerCase()] ?? e;
  }) : o;
}
function P(o) {
  return o.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function bs(o) {
  const e = { name: "#root", attrs: {}, children: [], text: "" }, t = [e], s = /<(\/?)([^\s/>!?]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y, i = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, n = o.length;
  let r = o.charCodeAt(0) === 65279 ? 1 : 0;
  for (; r < n; ) {
    const a = t[t.length - 1], l = o.indexOf("<", r);
    if (l === -1) {
      a.text += Ce(o.slice(r));
      break;
    }
    if (l > r && (a.text += Ce(o.slice(r, l))), r = l, o.startsWith("<!--", r)) {
      const c = o.indexOf("-->", r + 4);
      if (c < 0) throw new Error("Unterminated XML comment");
      r = c + 3;
    } else if (o.startsWith("<![CDATA[", r)) {
      const c = o.indexOf("]]>", r);
      if (c < 0) throw new Error("Unterminated CDATA section");
      a.text += o.slice(r + 9, c), r = c + 3;
    } else if (o.startsWith("<?", r)) {
      const c = o.indexOf("?>", r);
      if (c < 0) throw new Error("Unterminated processing instruction");
      r = c + 2;
    } else if (o.startsWith("<!", r)) {
      let c = 0, d = r + 2;
      for (; d < n; d++) {
        const h = o[d];
        if (h === "[") c++;
        else if (h === "]") c--;
        else if (h === ">" && c <= 0) break;
      }
      r = d + 1;
    } else {
      s.lastIndex = r;
      const c = s.exec(o);
      if (!c) throw new Error(`Malformed XML near offset ${r}`);
      if (r = s.lastIndex, c[1]) {
        if (t.length < 2 || t[t.length - 1].name !== c[2]) throw new Error(`Unexpected closing tag </${c[2]}>`);
        t.pop();
      } else {
        const d = {};
        i.lastIndex = 0;
        let h;
        for (; (h = i.exec(c[3])) !== null; ) d[h[1]] = Ce(h[2] ?? h[3] ?? "");
        const u = { name: c[2], attrs: d, children: [], text: "" };
        a.children.push(u), c[4] || t.push(u);
      }
    }
  }
  if (t.length !== 1) throw new Error(`Unclosed XML element <${t[t.length - 1].name}>`);
  if (e.children.length === 0) throw new Error("Empty XML document");
  return e.children[0];
}
const Q = (o) => o.name.slice(o.name.indexOf(":") + 1);
function le(o, e) {
  return o.children.filter((t) => Q(t) === e);
}
function H(o, e) {
  for (const t of o.children) {
    if (e(t)) return t;
    const s = H(t, e);
    if (s) return s;
  }
}
const ws = /* @__PURE__ */ new Set(["ShapeNode", "GenericNode", "ImageNode", "SVGNode", "UMLClassNode", "GroupNode", "GenericGroupNode", "TableNode"]), ys = /* @__PURE__ */ new Set(["PolyLineEdge", "ArcEdge", "QuadCurveEdge", "SplineEdge", "BezierEdge", "GenericEdge", "ImageEdge"]), Xe = /* @__PURE__ */ new Set(["GroupNode", "GenericGroupNode"]), xs = {
  rectangle: "rectangle",
  rectangle3d: "rectangle",
  roundrectangle: "rectangle",
  parallelogram: "rectangle",
  ellipse: "circle",
  diamond: "diamond",
  hexagon: "hexagon",
  octagon: "hexagon",
  triangle: "triangle",
  trapezoid: "triangle",
  trapezoid2: "triangle",
  fatarrow: "triangle",
  fatarrow2: "triangle"
}, J = (o) => o ? (o.text + o.children.map((e) => J(e)).join("")).trim() : "", _ = (o) => (e) => Q(e) === o;
function vs(o, e) {
  return e === "boolean" ? o.trim().toLowerCase() === "true" : ["int", "long", "float", "double"].includes(e) ? F(o) ?? o : o;
}
function ze(o) {
  return Math.round(o * 100) / 100;
}
function ks(o, e = {}) {
  const t = bs(o);
  if (Q(t) !== "graphml") throw new Error("Not a GraphML document (missing <graphml> root)");
  const s = e.scale ?? 0.5, i = /* @__PURE__ */ new Map();
  for (const p of le(t, "key"))
    i.set(p.attrs.id, {
      id: p.attrs.id,
      name: p.attrs["attr.name"] ?? "",
      type: p.attrs["attr.type"] ?? "string",
      target: p.attrs.for ?? "all",
      yType: p.attrs["yfiles.type"]
    });
  const n = le(t, "graph")[0];
  if (!n) throw new Error("GraphML document contains no <graph>");
  const r = new he();
  r.directed = n.attrs.edgedefault === "directed";
  const a = [], l = (p, f) => {
    for (const m of p.children) {
      const w = Q(m);
      if (w === "node") {
        const S = r.addNode(m.attrs.id, { group: f });
        d(m, S);
        const g = le(m, "graph")[0];
        if (g) {
          const b = S.label?.split(`
`)[0] || S.id;
          S.tags?.includes("group") || (S.tags = [...S.tags ?? [], "group"]), l(g, b);
        }
      } else w === "edge" ? a.push(m) : w === "hyperedge" && r.warnings.push("Hyperedges are not supported and were skipped");
    }
  }, c = (p, f, m, w) => {
    const S = f.name.toLowerCase(), g = m.trim(), b = p;
    switch (S) {
      case "label":
        b.label === void 0 && g && (b.label = g);
        return;
      case "url":
      case "href":
      case "link":
        g && (b.url = g);
        return;
      case "color":
        g && (b.color = g);
        return;
      case "group":
        g && (b.group = g);
        return;
      case "sublabel":
        w && g && (b.sublabel = g);
        return;
      case "weight":
      case "value":
        w || (b.weight = F(g));
        return;
      case "x":
      case "y":
      case "z":
      case "size": {
        const v = F(g);
        w && v !== void 0 && (b[S] = v);
        return;
      }
      case "shape":
        w && xe.includes(g) && (b.shape = g);
        return;
      case "directed":
        w || (b.directed = se(g));
        return;
      default:
        f.name && g !== "" && ((p.props ??= {})[f.name] = vs(g, f.type));
    }
  }, d = (p, f) => {
    for (const m of le(p, "data")) {
      const w = i.get(m.attrs.key);
      w && (w.yType === "nodegraphics" ? h(m, f) : c(f, w, J(m), !0));
    }
  }, h = (p, f) => {
    const m = H(p, (k) => ws.has(Q(k)));
    if (!m) return;
    const w = Q(m), S = H(m, _("Geometry"));
    let g = "rectangle";
    if (S) {
      const k = F(S.attrs.width) ?? 30, E = F(S.attrs.height) ?? 30, z = F(S.attrs.x) ?? 0, A = F(S.attrs.y) ?? 0;
      f.x = ze((z + k / 2) * s), f.y = ze(-(A + E / 2) * s), Xe.has(w) || (f.size = ze(Math.max(Math.min(k, E), 1) * s));
    }
    const b = H(m, _("Fill"));
    if (b && b.attrs.transparent !== "true") {
      const k = de(b.attrs.color);
      k && (f.color = k);
    }
    const v = H(m, _("Shape"));
    v?.attrs.type && (g = xs[v.attrs.type.toLowerCase()] ?? g), f.shape = g;
    const y = J(H(m, _("NodeLabel")));
    if (y && (f.label = y), w === "UMLClassNode") {
      f.shape = "card";
      const k = J(H(m, _("AttributeLabel"))), E = J(H(m, _("MethodLabel"))), z = [];
      k && z.push(...k.split(/\r?\n/)), (k || E) && z.push("---"), E && z.push(...E.split(/\r?\n/)), f.body = z;
    } else Xe.has(w) && (f.shape = "rectangle", f.tags = [...f.tags ?? [], "group"]);
  }, u = (p) => {
    let f = p.attrs.source, m = p.attrs.target;
    (!r.hasNode(f) || !r.hasNode(m)) && r.warnings.push(`Edge ${f} -> ${m} references an undeclared node; it was created`);
    const w = { id: p.attrs.id };
    let g = se(p.attrs.directed);
    const b = { id: "", source: f, target: m };
    for (const k of le(p, "data")) {
      const E = i.get(k.attrs.key);
      if (E)
        if (E.yType === "edgegraphics") {
          const z = H(k, (T) => ys.has(Q(T)));
          if (!z) continue;
          const A = H(z, _("Arrows"));
          if (A) {
            const T = (A.attrs.source ?? "none") !== "none", M = (A.attrs.target ?? "none") !== "none";
            T && !M ? ([f, m] = [m, f], g = !0) : g = M && !T;
          }
          const $ = H(z, _("LineStyle"));
          if ($) {
            const T = de($.attrs.color);
            T && T !== "#000000" && (b.color = T), /dash|dot/i.test($.attrs.type ?? "") && (b.dashed = !0);
            const M = F($.attrs.width);
            M !== void 0 && Math.abs(M - 1) > 0.01 && (b.width = Math.min(8, Math.max(0.5, M)));
          }
          const D = J(H(z, _("EdgeLabel")));
          D && (b.label = D);
        } else c(b, E, J(k), !1);
    }
    e.numericLabelsAsWeights && b.label !== void 0 && b.weight === void 0 && /^-?\d+(\.\d+)?$/.test(b.label) && (b.weight = Number(b.label), delete b.label);
    const v = r.addEdge(f, m, { ...b, id: w.id, directed: void 0 }), y = g ?? r.directed;
    y !== r.directed && (v.directed = y);
  };
  l(n);
  for (const p of a) u(p);
  return { graph: r.build(), warnings: r.warnings, format: "graphml" };
}
const Ms = {
  circle: "ellipse",
  square: "rectangle",
  rectangle: "rectangle",
  diamond: "diamond",
  hexagon: "hexagon",
  triangle: "triangle",
  card: "rectangle"
};
function Ss(o, e = {}) {
  const t = e.scale ?? 0.5, s = e.defaultSize ?? 14, i = [], n = (d, h, u) => {
    let p = i.find((f) => f.target === d && f.name === h);
    return p || (p = { id: `k${i.length + 2}`, target: d, name: h, type: u }, i.push(p)), p.id;
  }, r = (d) => typeof d == "number" ? "double" : typeof d == "boolean" ? "boolean" : "string", a = [];
  for (const d of o.nodes) {
    const h = d.size ?? s, u = d.shape ?? "circle", p = (u === "rectangle" ? h * 1.6 : u === "card" ? Math.max(h * 3, 60) : h) / t, f = (u === "card" ? Math.max(h * 3, 40) : h) / t, m = (d.x ?? 0) / t - p / 2, w = -(d.y ?? 0) / t - f / 2, S = de(d.color) ?? "#CCCCFF", g = P(d.label ?? d.id);
    let b;
    if (u === "card") {
      const y = (d.body ?? []).indexOf("---"), k = (y < 0 ? d.body ?? [] : (d.body ?? []).slice(0, y)).join(`
`), E = y < 0 ? "" : (d.body ?? []).slice(y + 1).join(`
`);
      b = `<y:UMLClassNode><y:Geometry height="${f}" width="${p}" x="${m}" y="${w}"/><y:Fill color="${S}" transparent="false"/><y:BorderStyle color="#000000" type="line" width="1.0"/><y:NodeLabel>${g}</y:NodeLabel><y:UML clipContent="true" omitDetails="false" stereotype="" use3DEffect="false"><y:AttributeLabel>${P(k)}</y:AttributeLabel><y:MethodLabel>${P(E)}</y:MethodLabel></y:UML></y:UMLClassNode>`;
    } else
      b = `<y:ShapeNode><y:Geometry height="${f}" width="${p}" x="${m}" y="${w}"/><y:Fill color="${S}" transparent="false"/><y:BorderStyle color="#000000" type="line" width="1.0"/><y:NodeLabel>${g}</y:NodeLabel><y:Shape type="${Ms[u]}"/></y:ShapeNode>`;
    const v = [`<data key="d0">${b}</data>`];
    d.url && v.push(`<data key="${n("node", "url", "string")}">${P(d.url)}</data>`), d.group && v.push(`<data key="${n("node", "group", "string")}">${P(d.group)}</data>`), d.sublabel && v.push(`<data key="${n("node", "sublabel", "string")}">${P(d.sublabel)}</data>`), d.z !== void 0 && v.push(`<data key="${n("node", "z", "double")}">${d.z}</data>`), d.color && !de(d.color) && v.push(`<data key="${n("node", "color", "string")}">${P(d.color)}</data>`);
    for (const [y, k] of Object.entries(d.props ?? {})) v.push(`<data key="${n("node", y, r(k))}">${P(String(k))}</data>`);
    a.push(`    <node id="${P(d.id)}">
      ${v.join(`
      `)}
    </node>`);
  }
  const l = [];
  for (const d of o.edges) {
    const h = d.directed ?? o.directed, u = de(d.color) ?? "#000000", p = d.label ? `<y:EdgeLabel>${P(d.label)}</y:EdgeLabel>` : "", m = [`<data key="d1">${`<y:PolyLineEdge><y:Path sx="0.0" sy="0.0" tx="0.0" ty="0.0"/><y:LineStyle color="${u}" type="${d.dashed ? "dashed" : "line"}" width="${d.width ?? 1}"/><y:Arrows source="none" target="${h ? "standard" : "none"}"/>${p}</y:PolyLineEdge>`}</data>`];
    d.weight !== void 0 && m.push(`<data key="${n("edge", "weight", "double")}">${d.weight}</data>`), d.url && m.push(`<data key="${n("edge", "url", "string")}">${P(d.url)}</data>`), d.group && m.push(`<data key="${n("edge", "group", "string")}">${P(d.group)}</data>`);
    for (const [w, S] of Object.entries(d.props ?? {})) m.push(`<data key="${n("edge", w, r(S))}">${P(String(S))}</data>`);
    l.push(`    <edge id="${P(d.id)}" source="${P(d.source)}" target="${P(d.target)}">
      ${m.join(`
      `)}
    </edge>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphdrawing.org/xmlns" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:y="http://www.yworks.com/xml/graphml" xsi:schemaLocation="http://graphml.graphdrawing.org/xmlns http://www.yworks.com/xml/schema/graphml/1.1/ygraphml.xsd">
${[
    '  <key for="node" id="d0" yfiles.type="nodegraphics"/>',
    '  <key for="edge" id="d1" yfiles.type="edgegraphics"/>',
    ...i.map((d) => `  <key attr.name="${P(d.name)}" attr.type="${d.type}" for="${d.target}" id="${d.id}"/>`)
  ].join(`
`)}
  <graph id="G" edgedefault="${o.directed ? "directed" : "undirected"}">
${a.join(`
`)}
${l.join(`
`)}
  </graph>
</graphml>
`;
}
const U = (o) => typeof o == "object" && o !== null && !Array.isArray(o), R = (o) => o == null ? void 0 : String(o), Es = /* @__PURE__ */ new Set(["id", "name", "key", "index", "vx", "vy", "vz", "fx", "fy", "fz", "source", "target", "from", "to", "value", "w"]);
function ut(o, e) {
  const t = {};
  for (const [s, i] of Object.entries(o))
    e.has(s) || Es.has(s) || (typeof i == "string" || typeof i == "number" || typeof i == "boolean") && (t[s] = i);
  return Object.keys(t).length ? t : void 0;
}
const Cs = /* @__PURE__ */ new Set(["label", "sublabel", "x", "y", "z", "group", "tags", "url", "color", "shape", "size", "body", "pinned", "props"]), zs = /* @__PURE__ */ new Set(["weight", "directed", "label", "url", "color", "width", "dashed", "group", "props"]);
function Ls(o) {
  const e = R(o.shape);
  return {
    label: R(o.label ?? o.name),
    sublabel: R(o.sublabel),
    x: F(o.x),
    y: F(o.y),
    z: F(o.z),
    group: R(o.group),
    tags: Array.isArray(o.tags) ? o.tags.map(String) : void 0,
    url: R(o.url),
    color: R(o.color),
    shape: e && xe.includes(e) ? e : void 0,
    size: F(o.size),
    body: Array.isArray(o.body) ? o.body.map(String) : void 0,
    pinned: se(o.pinned),
    props: U(o.props) ? o.props : ut(o, Cs)
  };
}
function As(o) {
  return {
    id: R(o.id),
    weight: F(o.weight ?? o.value ?? o.w),
    directed: se(o.directed),
    label: R(o.label),
    url: R(o.url),
    color: R(o.color),
    width: F(o.width),
    dashed: se(o.dashed),
    group: R(o.group),
    props: U(o.props) ? o.props : ut(o, zs)
  };
}
function $s(o) {
  const e = JSON.parse(o);
  if (!U(e)) throw new Error("JSON graph must be an object");
  const t = new he();
  let s = [], i = [];
  if (U(e.elements)) {
    const a = (l) => Array.isArray(l) ? l.map((c) => U(c) && U(c.data) ? c.data : c) : [];
    s = a(e.elements.nodes), i = a(e.elements.edges);
  } else
    s = Array.isArray(e.nodes) ? e.nodes : [], i = Array.isArray(e.edges) ? e.edges : Array.isArray(e.links) ? e.links : [];
  if (t.directed = se(e.directed) ?? !1, U(e.meta)) {
    const a = R(e.meta.dimension);
    t.meta = { title: R(e.meta.title), description: R(e.meta.description), dimension: a === "3d" ? "3d" : a === "2d" ? "2d" : void 0 };
    const l = at(e.meta.view);
    if (l ? t.meta.view = l : e.meta.view !== void 0 && t.warnings.push("meta.view is not a valid saved view and was ignored"), e.meta.views !== void 0) {
      const c = Kt(e.meta.views);
      c.views.length && (t.meta.views = c.views), c.dropped && t.warnings.push(`${c.dropped} entr${c.dropped === 1 ? "y" : "ies"} of meta.views could not be used and ${c.dropped === 1 ? "was" : "were"} ignored`);
    }
  }
  const n = [];
  s.forEach((a, l) => {
    const c = U(a) ? a : { id: a }, d = R(c.id ?? c.name ?? c.key) ?? `n${l + 1}`;
    n.push(d), t.addNode(d, Ls(c));
  });
  const r = (a) => U(a) ? R(a.id ?? a.name ?? a.key) : typeof a == "number" && !t.hasNode(String(a)) && n[a] !== void 0 ? n[a] : R(a);
  for (const a of i) {
    if (!U(a)) continue;
    const l = r(a.source ?? a.from), c = r(a.target ?? a.to);
    if (l === void 0 || c === void 0) {
      t.warnings.push("Skipped an edge without source or target");
      continue;
    }
    (!t.hasNode(l) || !t.hasNode(c)) && t.warnings.push(`Edge ${l} -> ${c} referenced unknown nodes; they were created`), t.addEdge(l, c, As(a));
  }
  return { graph: t.build(), warnings: t.warnings, format: "json" };
}
function Ns(o) {
  return JSON.stringify({ format: "graphscape", version: 1, ...o }, null, 2);
}
const Is = [
  { id: "json", label: "Graphscape JSON (also D3 / Cytoscape)", extensions: ["json"], mime: "application/json" },
  { id: "graphml", label: "GraphML (yEd)", extensions: ["graphml", "xml"], mime: "application/xml" },
  { id: "gml", label: "GML", extensions: ["gml"], mime: "text/plain" },
  { id: "dot", label: "Graphviz DOT", extensions: ["dot", "gv"], mime: "text/vnd.graphviz" },
  { id: "csv", label: "CSV edge list", extensions: ["csv", "tsv", "txt"], mime: "text/csv" }
];
function Ts(o, e) {
  const t = e?.split(/[?#]/)[0].split(".").pop()?.toLowerCase();
  if (t) {
    for (const i of Is) if (i.id !== "csv" && i.extensions.includes(t)) return i.id;
  }
  const s = o.replace(/^\uFEFF/, "").trimStart();
  return s.startsWith("{") || s.startsWith("[") ? "json" : /^<\?xml|^<graphml/i.test(s) || /<graphml[\s>]/i.test(s.slice(0, 2e3)) ? "graphml" : /(^|\n)\s*graph\s*\[/.test(s.replace(/^\s*#.*$/gm, "")) ? "gml" : /^(strict\s+)?(di)?graph\b[^[{]*\{/i.test(s.replace(/^(\s*(\/\/.*|#.*|\/\*[\s\S]*?\*\/)\s*)+/, "")) ? "dot" : "csv";
}
function mi(o, e = {}) {
  const t = e.format ?? Ts(o, e.filename), s = o.replace(/^\uFEFF/, "");
  switch (t) {
    case "json":
      return $s(s);
    case "graphml":
      return ks(s, { scale: e.scale, numericLabelsAsWeights: e.numericLabelsAsWeights });
    case "gml":
      return fs(s);
    case "dot":
      return ls(s);
    case "csv":
      return is(s, e.directed ?? !1);
  }
}
function bi(o, e) {
  switch (e) {
    case "json":
      return Ns(o);
    case "graphml":
      return Ss(o);
    case "gml":
      return gs(o);
    case "dot":
      return cs(o);
    case "csv":
      return os(o);
  }
}
function pt(o) {
  return o === "circle" || o === "diamond" || o === "hexagon" || o === "triangle";
}
function Oe(o, e, t, s) {
  const i = e / 2;
  return { hw: o === "rectangle" ? i * t : i, hh: i };
}
function Te(o, e, t) {
  const s = o[0] - e.pos[0], i = o[1] - e.pos[1];
  if (t) {
    const n = o[2] - e.pos[2];
    return s * s + i * i + n * n < e.hw * e.hw;
  }
  return e.ellipse ? s * s / (e.hw * e.hw) + i * i / (e.hh * e.hh) < 1 : Math.abs(s) < e.hw && Math.abs(i) < e.hh;
}
const Pe = (o, e, t) => [o[0] + (e[0] - o[0]) * t, o[1] + (e[1] - o[1]) * t, o[2] + (e[2] - o[2]) * t], re = (o, e) => Math.hypot(o[0] - e[0], o[1] - e[1], o[2] - e[2]);
function ft(o, e, t, s) {
  const i = [];
  for (let n = 0; n <= s; n++) {
    const r = n / s, a = 1 - r;
    i.push([
      a * a * o[0] + 2 * a * r * e[0] + r * r * t[0],
      a * a * o[1] + 2 * a * r * e[1] + r * r * t[1],
      a * a * o[2] + 2 * a * r * e[2] + r * r * t[2]
    ]);
  }
  return i;
}
function gt(o, e, t) {
  let s = [e, -o, 0], i = Math.hypot(s[0], s[1], s[2]);
  return i < 1e-9 && (s = [-t, 0, o], i = Math.hypot(s[0], s[1], s[2])), i < 1e-9 ? [0, 1, 0] : [s[0] / i, s[1] / i, s[2] / i];
}
function Ds(o, e, t) {
  const s = Math.min(o.hw, o.hh), i = s * t.loopScale * (1 + 0.5 * e), n = e * (Math.PI / 3), r = i + s * 0.35, a = o.pos[0] - Math.sin(n) * r, l = o.pos[1] + Math.cos(n) * r, c = n - Math.PI / 2, d = 0.12, h = Math.max(12, t.segments * 2), u = [];
  for (let p = 0; p <= h; p++) {
    const f = c + d + p / h * (2 * Math.PI - 2 * d);
    u.push([a + i * Math.cos(f), l + i * Math.sin(f), o.pos[2]]);
  }
  return u;
}
function Re(o, e, t) {
  let s = 0;
  for (; s < o.length && Te(o[s], e, t); ) s++;
  if (s === 0 || s >= o.length) return o;
  let i = o[s - 1], n = o[s];
  for (let r = 0; r < 18; r++) {
    const a = Pe(i, n, 0.5);
    Te(a, e, t) ? i = a : n = a;
  }
  return [n, ...o.slice(s)];
}
function mt(o, e, t) {
  return Re([...o].reverse(), e, t).reverse();
}
function bt(o, e, t, s, i, n, r) {
  let a;
  if (n)
    a = Ds(o, t, r);
  else {
    const l = (t - (s - 1) / 2) * r.spacing * (i ? -1 : 1);
    if (Math.abs(l) < 1e-6) a = [o.pos, e.pos];
    else {
      const c = e.pos[0] - o.pos[0], d = e.pos[1] - o.pos[1], h = r.dim3 ? e.pos[2] - o.pos[2] : 0, u = gt(c, d, h), p = [(o.pos[0] + e.pos[0]) / 2, (o.pos[1] + e.pos[1]) / 2, (o.pos[2] + e.pos[2]) / 2], f = [p[0] + u[0] * 2 * l, p[1] + u[1] * 2 * l, p[2] + u[2] * 2 * l];
      a = ft(o.pos, f, e.pos, r.segments);
    }
  }
  return a = Re(a, o, r.dim3), a = mt(a, e, r.dim3), a;
}
function wt(o, e, t, s, i = 1) {
  let n = o[0], r = -1;
  for (const p of o) {
    const f = (p[0] - e[0]) ** 2 + (p[1] - e[1]) ** 2;
    f > r && (r = f, n = p);
  }
  const a = n[0] - e[0], l = n[1] - e[1], c = Math.hypot(a, l) || 1, d = a / c, h = l / c, u = (Math.abs(d) * t + Math.abs(h) * s) / 2 + i;
  return [n[0] + d * u, n[1] + h * u, n[2]];
}
function Ve(o) {
  let e = 0;
  for (let t = 1; t < o.length; t++) e += re(o[t - 1], o[t]);
  return e;
}
function yt(o, e) {
  if (o.length < 2 || Ve(o) <= e * 1.2) return o;
  const t = o.slice();
  let s = e;
  for (; t.length >= 2; ) {
    const i = t[t.length - 2], n = t[t.length - 1], r = re(i, n);
    if (r > s + 1e-9)
      return t[t.length - 1] = Pe(i, n, (r - s) / r), t;
    s -= r, t.pop();
  }
  return o;
}
function we(o, e) {
  const t = Ve(o);
  if (t === 0) return o[0];
  let s = t * e;
  for (let i = 1; i < o.length; i++) {
    const n = re(o[i - 1], o[i]);
    if (s <= n) return Pe(o[i - 1], o[i], n === 0 ? 0 : s / n);
    s -= n;
  }
  return o[o.length - 1];
}
function xt(o) {
  const e = o[o.length - 1];
  let t = o.length - 2;
  for (; t > 0 && re(o[t], e) < 1e-6; ) t--;
  const s = o[Math.max(0, t)], i = re(s, e) || 1;
  return { tip: e, dir: [(e[0] - s[0]) / i, (e[1] - s[1]) / i, (e[2] - s[2]) / i] };
}
function vt(o, e, t, s, i, n) {
  const r = i - t, a = n - s, l = r * r + a * a;
  let c = l === 0 ? 0 : ((o - t) * r + (e - s) * a) / l;
  return c = Math.max(0, Math.min(1, c)), Math.hypot(o - (t + c * r), e - (s + c * a));
}
const wi = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  dist3: re,
  distToSegment: vt,
  edgePath: bt,
  inside: Te,
  isEllipseShape: pt,
  loopLabelPoint: wt,
  nodeExtents: Oe,
  normalTo: gt,
  pathLength: Ve,
  pointAtFraction: we,
  quadratic: ft,
  shortenEnd: yt,
  tipOf: xt,
  trimEnd: mt,
  trimStart: Re
}, Symbol.toStringTag, { value: "Module" })), Fs = 0.58, Os = 1.25;
function fe(o, e, t) {
  const s = o.split(`
`).map((i) => Math.min(i.length, t));
  return { w: Math.max(0, ...s) * e * Fs, h: s.length * e * Os };
}
function B(o, e) {
  return o.boxes?.get(e) ?? { w: o.spacing, h: o.spacing };
}
function Ps(o, e, t = !1) {
  const s = Ne(o), i = e.label.show && o.nodes.length <= e.label.maxCount, n = /* @__PURE__ */ new Map();
  for (const r of o.nodes) {
    const a = Ie(r, e, s);
    if (a.shape === "card") {
      const h = fe(r.label ?? r.id, e.card.size, 80), u = fe((r.body ?? []).join(`
`), e.card.size, 80), p = e.card.padding;
      n.set(r.id, { w: Math.max(h.w, u.w) + p * 3, h: (h.h + u.h) * 1.12 + p * 3 });
      continue;
    }
    const l = Oe(a.shape, a.size, e.node.aspect);
    let c = l.hw * 2, d = l.hh * 2;
    if (i) {
      const h = fe(r.label ?? r.id, e.label.size, e.label.maxChars), u = r.sublabel ? fe(r.sublabel, e.label.subSize, e.label.maxChars) : { w: 0, h: 0 };
      c = Math.max(c, h.w, u.w), d += e.label.gap + h.h + u.h;
    }
    n.set(r.id, { w: c, h: d });
  }
  return n;
}
class kt {
  ids;
  pos;
  temperature;
  t0;
  n;
  k;
  dim3;
  disp;
  fixed;
  ea;
  eb;
  es;
  index = /* @__PURE__ */ new Map();
  rnd;
  gravity;
  constructor(e, t) {
    const s = e.nodes;
    this.n = s.length, this.k = t.idealLength, this.dim3 = t.dimension === "3d", this.gravity = t.gravity, this.rnd = ce(t.seed), this.ids = s.map((l) => l.id), this.pos = new Float64Array(this.n * 3), this.disp = new Float64Array(this.n * 3), this.fixed = new Uint8Array(this.n);
    const i = this.k * (this.dim3 ? Math.cbrt(this.n) : Math.sqrt(this.n)) * 0.6 + this.k;
    s.forEach((l, c) => {
      this.index.set(l.id, c), this.pos[3 * c] = l.x ?? (this.rnd() * 2 - 1) * i, this.pos[3 * c + 1] = l.y ?? (this.rnd() * 2 - 1) * i, this.pos[3 * c + 2] = this.dim3 ? l.z ?? (this.rnd() * 2 - 1) * i : l.z ?? 0, l.pinned && (this.fixed[c] = 1);
    }), this.dim3 && this.n > 1 && this.leaveFlatAxes();
    const n = e.edges.filter((l) => l.source !== l.target);
    this.ea = new Int32Array(n.length), this.eb = new Int32Array(n.length), this.es = new Float64Array(n.length);
    const r = n.map((l) => e.weightOf(l)).filter((l) => l > 0).sort((l, c) => l - c), a = r.length ? r[Math.floor(r.length / 2)] : 1;
    n.forEach((l, c) => {
      this.ea[c] = this.index.get(l.source), this.eb[c] = this.index.get(l.target);
      const d = Math.max(e.weightOf(l), 1e-6), h = t.weightMode === "closer" ? a / d : t.weightMode === "longer" ? d / a : 1, u = Math.min(4, Math.max(0.25, h));
      this.es[c] = 1 / (u * u * u);
    }), this.t0 = this.k * 2, this.temperature = this.t0;
  }
  /**
   * In 3D, a start that is flat along an axis (typically all z = 0 after a 2D layout) stays flat: all forces point within
   * the plane. A small seeded random push along such an axis lets the layout use the third dimension.
   */
  leaveFlatAxes() {
    for (let e = 0; e < 3; e++) {
      let t = 1 / 0, s = -1 / 0;
      for (let i = 0; i < this.n; i++)
        t = Math.min(t, this.pos[3 * i + e]), s = Math.max(s, this.pos[3 * i + e]);
      if (!(s - t >= this.k * 0.01))
        for (let i = 0; i < this.n; i++) this.fixed[i] || (this.pos[3 * i + e] += (this.rnd() * 2 - 1) * this.k * 0.25);
    }
  }
  /** 1 at the start, approaching 0 when the layout has settled. */
  get alpha() {
    return this.temperature / this.t0;
  }
  /** Fix a node at a position (e.g. while the user drags it). */
  pin(e, t) {
    const s = this.index.get(e);
    s !== void 0 && (this.pos[3 * s] = t[0], this.pos[3 * s + 1] = t[1], this.dim3 && (this.pos[3 * s + 2] = t[2]), this.fixed[s] = 1);
  }
  unpin(e, t = !1) {
    const s = this.index.get(e);
    s !== void 0 && !t && (this.fixed[s] = 0);
  }
  step() {
    const { n: e, k: t, dim3: s, pos: i, disp: n } = this, r = t * t;
    n.fill(0);
    const a = (c, d, h) => {
      let u = i[3 * c] - i[3 * d], p = i[3 * c + 1] - i[3 * d + 1], f = s ? i[3 * c + 2] - i[3 * d + 2] : 0, m = u * u + p * p + f * f;
      if (m > h) return;
      m < 1e-6 && (u = (this.rnd() - 0.5) * 0.1, p = (this.rnd() - 0.5) * 0.1, f = s ? (this.rnd() - 0.5) * 0.1 : 0, m = u * u + p * p + f * f + 1e-6);
      const w = r / m;
      n[3 * c] += u * w, n[3 * c + 1] += p * w, n[3 * c + 2] += f * w, n[3 * d] -= u * w, n[3 * d + 1] -= p * w, n[3 * d + 2] -= f * w;
    };
    if (e <= 400)
      for (let c = 0; c < e; c++) for (let d = c + 1; d < e; d++) a(c, d, 1 / 0);
    else {
      const c = t * 4, d = c * c, h = (g) => Math.max(-1e3, Math.min(1e3, Math.floor(g / c))), u = (g, b, v) => ((g + 1024) * 2048 + (b + 1024)) * 2048 + (v + 1024), p = /* @__PURE__ */ new Map(), f = new Int16Array(e), m = new Int16Array(e), w = new Int16Array(e);
      for (let g = 0; g < e; g++) {
        f[g] = h(i[3 * g]), m[g] = h(i[3 * g + 1]), w[g] = s ? h(i[3 * g + 2]) : 0;
        const b = u(f[g], m[g], w[g]), v = p.get(b);
        v ? v.push(g) : p.set(b, [g]);
      }
      const S = s ? 1 : 0;
      for (let g = 0; g < e; g++)
        for (let b = -1; b <= 1; b++)
          for (let v = -1; v <= 1; v++)
            for (let y = -S; y <= S; y++) {
              const k = p.get(u(f[g] + b, m[g] + v, w[g] + y));
              if (k)
                for (const E of k) E > g && a(g, E, d);
            }
    }
    for (let c = 0; c < this.ea.length; c++) {
      const d = this.ea[c], h = this.eb[c], u = i[3 * d] - i[3 * h], p = i[3 * d + 1] - i[3 * h + 1], f = s ? i[3 * d + 2] - i[3 * h + 2] : 0, w = Math.sqrt(u * u + p * p + f * f) / t * this.es[c];
      n[3 * d] -= u * w, n[3 * d + 1] -= p * w, n[3 * d + 2] -= f * w, n[3 * h] += u * w, n[3 * h + 1] += p * w, n[3 * h + 2] += f * w;
    }
    const l = this.temperature;
    for (let c = 0; c < e; c++) {
      if (this.fixed[c]) continue;
      n[3 * c] -= i[3 * c] * this.gravity, n[3 * c + 1] -= i[3 * c + 1] * this.gravity, s && (n[3 * c + 2] -= i[3 * c + 2] * this.gravity);
      const d = s ? n[3 * c + 2] : 0, h = Math.sqrt(n[3 * c] ** 2 + n[3 * c + 1] ** 2 + d * d);
      if (h < 1e-9) continue;
      const u = Math.min(h, l) / h;
      i[3 * c] += n[3 * c] * u, i[3 * c + 1] += n[3 * c + 1] * u, s && (i[3 * c + 2] += d * u);
    }
    this.temperature = Math.max(this.temperature * 0.985, this.t0 * 2e-3);
  }
  entries() {
    return this.ids.map((e, t) => [e, [this.pos[3 * t], this.pos[3 * t + 1], this.dim3 ? this.pos[3 * t + 2] : 0]]);
  }
  /** Writes the current positions into the graph (one `position` event). */
  commit(e) {
    e.setPositions(this.entries());
  }
}
function Rs(o, e) {
  const t = o.nodes.map((y) => y.id), s = new Map(t.map((y, k) => [y, k])), i = t.length, n = Array.from({ length: i }, () => []);
  for (const y of o.edges) {
    const k = s.get(y.source), E = s.get(y.target);
    k !== E && n[k].push(E);
  }
  const r = new Uint8Array(i), a = Array.from({ length: i }, () => []), l = [];
  for (let y = 0; y < i; y++) {
    if (r[y]) continue;
    const k = [[y, 0]];
    for (r[y] = 1, l.push(y); k.length; ) {
      const E = k[k.length - 1], z = E[0];
      if (E[1] < n[z].length) {
        const A = n[z][E[1]++];
        r[A] === 0 ? (r[A] = 1, l.push(A), a[z].push(A), k.push([A, 0])) : r[A] === 1 ? a[A].push(z) : a[z].push(A);
      } else
        r[z] = 2, k.pop();
    }
  }
  const c = new Int32Array(i);
  for (let y = 0; y < i; y++) for (const k of a[y]) c[k]++;
  const d = new Int32Array(i), h = [];
  for (let y = 0; y < i; y++) c[y] === 0 && h.push(y);
  for (let y = 0; y < h.length; y++) {
    const k = h[y];
    for (const E of a[k])
      d[E] = Math.max(d[E], d[k] + 1), --c[E] === 0 && h.push(E);
  }
  const u = [];
  for (const y of l) (u[d[y]] ??= []).push(y);
  const p = Array.from({ length: i }, () => []);
  for (let y = 0; y < i; y++) for (const k of a[y]) p[k].push(y);
  const f = new Float64Array(i);
  u.forEach((y) => y?.forEach((k, E) => f[k] = E));
  for (let y = 0; y < 8; y++) {
    const k = y % 2 === 0, E = u.map((z, A) => A);
    k || E.reverse();
    for (const z of E.slice(1)) {
      const A = u[z];
      if (!A) continue;
      const $ = /* @__PURE__ */ new Map();
      for (const D of A) {
        const T = k ? p[D] : a[D];
        $.set(D, T.length ? T.reduce((M, C) => M + f[C], 0) / T.length : f[D]);
      }
      A.sort((D, T) => $.get(D) - $.get(T)), A.forEach((D, T) => f[D] = T);
    }
  }
  const m = e.direction === "TB", w = (y) => m ? B(e, y).w : B(e, y).h, S = (y) => m ? B(e, y).h : B(e, y).w, g = /* @__PURE__ */ new Map();
  let b = 0, v = 0;
  return u.forEach((y, k) => {
    if (!y) return;
    const E = Math.max(...y.map(($) => S(t[$])));
    b += k === 0 ? E / 2 : v / 2 + e.gap * 2.2 + E / 2, v = E;
    let A = -(y.reduce(($, D) => $ + w(t[D]), 0) + e.gap * (y.length - 1)) / 2;
    for (const $ of y) {
      const D = w(t[$]), T = A + D / 2;
      A += D + e.gap, g.set(t[$], m ? [T, -b, 0] : [b, -T, 0]);
    }
  }), g;
}
function Ge(o) {
  const e = /* @__PURE__ */ new Map();
  for (const t of o.nodes) t.group !== void 0 && !e.has(t.group) && e.set(t.group, e.size);
  return o.nodes.map((t, s) => ({ id: t.id, g: t.group === void 0 ? -1 : e.get(t.group), i: s })).sort((t, s) => t.g - s.g || t.i - s.i).map((t) => t.id);
}
function He(o, e) {
  const t = B(o, e);
  return Math.hypot(t.w, t.h) * 0.75 + o.gap;
}
function Vs(o, e) {
  const t = Ge(o), s = t.map((l) => He(e, l)), i = s.reduce((l, c) => l + c, 0) || 1, n = Math.max(i / (2 * Math.PI), Math.max(0, ...s) * 0.5 || 1), r = /* @__PURE__ */ new Map();
  let a = 0;
  return t.forEach((l, c) => {
    const d = (a + s[c] / 2) / i * Math.PI * 2 - Math.PI / 2;
    a += s[c], r.set(l, [n * Math.cos(d), n * Math.sin(d), 0]);
  }), r;
}
function Gs(o, e) {
  const t = Ge(o), s = t.length;
  let i = 0, n = 0;
  for (const u of t) {
    const p = B(e, u);
    i = Math.max(i, p.w), n = Math.max(n, p.h);
  }
  i += e.gap, n += e.gap;
  const r = !!e.dim3, a = r ? Math.max(1, Math.ceil(Math.cbrt(s))) : Math.max(1, Math.round(Math.sqrt(s * n / i))), l = r ? a : Math.ceil(s / a), c = r ? Math.ceil(s / (a * l)) : 1, d = Math.max(i, n), h = /* @__PURE__ */ new Map();
  return t.forEach((u, p) => {
    const f = p % a, m = Math.floor(p / a) % l, w = r ? Math.floor(p / (a * l)) : 0;
    h.set(u, [(f - (a - 1) / 2) * i, ((l - 1) / 2 - m) * n, r ? (w - (c - 1) / 2) * d : 0]);
  }), h;
}
function Hs(o, e) {
  const t = Ge(o), s = t.length, i = t.reduce((l, c) => l + He(e, c), 0) / Math.max(s, 1) || 1, n = Math.max(i, i * Math.sqrt(s / (4 * Math.PI)) * 1.1), r = Math.PI * (3 - Math.sqrt(5)), a = /* @__PURE__ */ new Map();
  return t.forEach((l, c) => {
    const d = s === 1 ? 0 : 1 - c / (s - 1) * 2, h = Math.sqrt(Math.max(0, 1 - d * d)), u = r * c;
    a.set(l, [Math.cos(u) * h * n, d * n, Math.sin(u) * h * n]);
  }), a;
}
function js(o, e) {
  const t = ce(e.seed ?? 1), s = o.nodes.map((a) => a.id), n = (s.reduce((a, l) => a + He(e, l), 0) / Math.max(s.length, 1) || 1) * Math.sqrt(s.length) * 0.9, r = /* @__PURE__ */ new Map();
  for (const a of s) r.set(a, [(t() * 2 - 1) * n, (t() * 2 - 1) * n, e.dim3 ? (t() * 2 - 1) * n : 0]);
  return r;
}
function Us(o, e) {
  const t = o.nodes.map((M) => M.id), s = t.length, i = /* @__PURE__ */ new Map();
  if (s === 0) return i;
  const n = new Map(t.map((M, C) => [M, C])), r = Array.from({ length: s }, () => []), a = new Int32Array(s), l = new Int32Array(s);
  for (const M of o.edges) {
    const C = n.get(M.source), L = n.get(M.target);
    C !== L && (l[C]++, l[L]++, r[C].push(L), o.isDirected(M) ? a[L]++ : r[L].push(C));
  }
  const c = new Int32Array(s).fill(-1), d = new Int32Array(s).fill(-1), h = Array.from({ length: s }, () => []), u = [], p = (M) => {
    u.push(M), d[M] = 0;
    const C = [M];
    for (let L = 0; L < C.length; L++) {
      const N = C[L];
      for (const I of r[N])
        d[I] === -1 && (d[I] = d[N] + 1, c[I] = N, h[N].push(I), C.push(I));
    }
  }, f = [...Array(s).keys()].filter((M) => a[M] === 0);
  a.some((M) => M > 0) || f.sort((M, C) => l[C] - l[M] || M - C);
  for (const M of f) d[M] === -1 && p(M);
  const m = (M) => {
    const C = /* @__PURE__ */ new Map([[M, 0]]), L = [M];
    let N = 0;
    for (let I = 0; I < L.length; I++) {
      const ie = L[I];
      for (const ae of r[ie])
        d[ae] !== -1 || C.has(ae) || (C.set(ae, C.get(ie) + 1), N = Math.max(N, C.get(ae)), L.push(ae));
    }
    return { reach: L.length, height: N };
  };
  for (; ; ) {
    const M = [...Array(s).keys()].filter((N) => d[N] === -1).sort((N, I) => l[I] - l[N] || N - I);
    if (!M.length) break;
    let C = M[0], L = { reach: -1, height: 0 };
    for (const N of M.slice(0, 8)) {
      const I = m(N);
      (I.reach > L.reach || I.reach === L.reach && I.height < L.height) && (C = N, L = I);
    }
    p(C);
  }
  const w = e.direction === "TB", S = (M) => w ? B(e, t[M]).w : B(e, t[M]).h, g = (M) => w ? B(e, t[M]).h : B(e, t[M]).w, b = [];
  for (const M of u) {
    const C = [M];
    for (; C.length; ) {
      const L = C.pop();
      b.push(L);
      for (let N = h[L].length - 1; N >= 0; N--) C.push(h[L][N]);
    }
  }
  const v = new Float64Array(s);
  for (let M = b.length - 1; M >= 0; M--) {
    const C = b[M], L = h[C], N = L.reduce((I, ie) => I + v[ie], 0) + e.gap * Math.max(0, L.length - 1);
    v[C] = Math.max(S(C), N);
  }
  const y = new Float64Array(s);
  let k = 0;
  for (const M of u)
    y[M] = k, k += v[M] + e.gap * 2;
  const E = k - e.gap * 2;
  for (const M of b) {
    const C = h[M];
    if (!C.length) continue;
    const L = C.reduce((I, ie) => I + v[ie], 0) + e.gap * (C.length - 1);
    let N = y[M] + (v[M] - L) / 2;
    for (const I of C)
      y[I] = N, N += v[I] + e.gap;
  }
  const z = new Float64Array(s);
  for (let M = b.length - 1; M >= 0; M--) {
    const C = b[M], L = h[C];
    z[C] = L.length ? (z[L[0]] + z[L[L.length - 1]]) / 2 : y[C] + v[C] / 2;
  }
  const A = Math.max(...Array.from(d)), $ = new Float64Array(A + 1);
  for (let M = 0; M < s; M++) $[d[M]] = Math.max($[d[M]], g(M));
  const D = new Float64Array(A + 1);
  let T = 0;
  for (let M = 0; M <= A; M++)
    T += M === 0 ? $[0] / 2 : $[M - 1] / 2 + e.gap * 2.2 + $[M] / 2, D[M] = T;
  for (let M = 0; M < s; M++) {
    const C = z[M] - E / 2;
    i.set(t[M], w ? [C, -D[d[M]], 0] : [D[d[M]], -C, 0]);
  }
  return i;
}
const Mt = {
  dimension: "2d",
  spacing: 40,
  gap: 12,
  idealLength: 60,
  gravity: 0.05,
  weightMode: "ignore",
  direction: "TB",
  seed: 1,
  iterations: 300
}, yi = ["force", "tree", "layered", "circle", "grid", "sphere", "random"];
function Bs(o, e, t = {}) {
  const s = { ...Mt, ...t }, i = { spacing: s.spacing, gap: s.gap, boxes: s.boxes, dim3: s.dimension === "3d", seed: s.seed };
  switch (e) {
    case "circle":
      return Vs(o, i);
    case "grid":
      return Gs(o, i);
    case "sphere":
      return Hs(o, i);
    case "random":
      return js(o, i);
    case "layered":
      return Rs(o, { ...i, direction: s.direction });
    case "tree":
      return Us(o, { ...i, direction: s.direction });
    case "force": {
      const n = new kt(o, s);
      for (let r = 0; r < s.iterations && n.alpha > 0.02; r++) n.step();
      return new Map(n.entries());
    }
  }
}
function Ye(o, e, t, s) {
  const i = ce(s), n = e === "3d", r = (c) => c.x !== void 0 && c.y !== void 0, a = t * Math.sqrt(Math.max(o.nodes.length, 1)) * 0.6 + t;
  let l = 0;
  for (const c of o.nodes) {
    if (r(c)) {
      c.z === void 0 && (c.z = 0);
      continue;
    }
    let d;
    for (const u of o.edges) {
      const p = u.source === c.id ? o.getNode(u.target) : u.target === c.id ? o.getNode(u.source) : void 0;
      if (p && p !== c && r(p)) {
        d = { x: p.x, y: p.y, z: p.z ?? 0 };
        break;
      }
    }
    const h = d ? t * 0.6 : a;
    c.x = (d?.x ?? 0) + (i() * 2 - 1) * h, c.y = (d?.y ?? 0) + (i() * 2 - 1) * h, c.z = n ? (d?.z ?? 0) + (i() * 2 - 1) * h : d?.z ?? 0, l++;
  }
  return l;
}
const ge = 4096;
function qs(o, e, t, s, i, n) {
  o.beginPath(), typeof o.roundRect == "function" ? o.roundRect(e, t, s, i, n) : o.rect(e, t, s, i);
}
class _s {
  constructor(e = 4) {
    this.resolution = e;
  }
  map = /* @__PURE__ */ new Map();
  clear() {
    for (const e of this.map.values()) e.texture.dispose();
    this.map.clear();
  }
  make(e) {
    const t = new x.CanvasTexture(e);
    return t.colorSpace = x.SRGBColorSpace, t.anisotropy = 4, t;
  }
  /**
   * Label texture. `text` may contain line breaks; `sub` adds a smaller second block below
   * (its own size and color) that is also allowed to contain line breaks.
   */
  text(e, t, s) {
    const i = JSON.stringify(["t", e, t, s ?? null, this.resolution]), n = this.map.get(i);
    if (n) return n;
    const r = this.resolution, a = (w) => w.length > t.maxChars ? w.slice(0, Math.max(1, t.maxChars - 1)) + "…" : w, l = [
      ...e.split(`
`).map((w) => ({ t: a(w), px: t.size * r, color: t.color })),
      ...s?.text ? s.text.split(`
`).map((w) => ({ t: a(w), px: s.size * r, color: s.color })) : []
    ], c = t.padding * r, d = document.createElement("canvas");
    let h = d.getContext("2d"), u = 0, p = 0;
    for (const w of l)
      h.font = `${w.px}px ${t.font}`, u = Math.max(u, h.measureText(w.t).width), p += w.px * 1.25;
    d.width = Math.min(ge, Math.max(2, Math.ceil(u + c * 2))), d.height = Math.min(ge, Math.max(2, Math.ceil(p + c * 2))), h = d.getContext("2d"), h.textAlign = "center", h.textBaseline = "middle", t.background && (h.fillStyle = t.background, qs(h, 0, 0, d.width, d.height, t.size * r * 0.25), h.fill());
    let f = c;
    for (const w of l) {
      const S = w.px * 1.25;
      h.font = `${w.px}px ${t.font}`, h.fillStyle = w.color, h.fillText(w.t, d.width / 2, f + S / 2), f += S;
    }
    const m = { texture: this.make(d), w: d.width / r, h: d.height / r };
    return this.map.set(i, m), m;
  }
  /** Round badge with an arrow pointing to the upper right ("opens something"). One unit wide and high. */
  badge(e) {
    const t = JSON.stringify(["b", e]), s = this.map.get(t);
    if (s) return s;
    const i = 64, n = document.createElement("canvas");
    n.width = n.height = i;
    const r = n.getContext("2d");
    r.fillStyle = e, r.beginPath(), r.arc(i / 2, i / 2, i / 2 - 2, 0, Math.PI * 2), r.fill(), r.lineWidth = 3, r.strokeStyle = "#ffffff", r.stroke(), r.lineWidth = 6, r.lineCap = "round", r.lineJoin = "round", r.beginPath(), r.moveTo(22, 42), r.lineTo(42, 22), r.moveTo(26, 22), r.lineTo(42, 22), r.lineTo(42, 38), r.stroke();
    const a = { texture: this.make(n), w: 1, h: 1 };
    return this.map.set(t, a), a;
  }
  /** UML-like card: title in a header band, body lines below; a line `---` draws a separator. */
  card(e, t, s) {
    const i = s.card, n = e.label ?? e.id, r = e.body ?? [], a = JSON.stringify(["c", n, r, t.color, i, this.resolution]), l = this.map.get(a);
    if (l) return l;
    const c = this.resolution, d = i.size * c, h = d * 1.4, u = i.padding * c, p = document.createElement("canvas").getContext("2d"), f = n.split(`
`);
    p.font = `bold ${d}px ${i.font}`;
    const m = Math.max(...f.map((z) => p.measureText(z).width));
    p.font = `${d}px ${i.font}`;
    const w = r.length ? Math.max(...r.map((z) => z === "---" ? 0 : p.measureText(z).width)) : 0, S = Math.min(ge, Math.ceil(Math.max(m, w) + u * 3)), g = f.length * h + u * 1.5, b = r.length ? r.length * h + u * 1.5 : 0, v = Math.min(ge, Math.ceil(g + b)), y = document.createElement("canvas");
    y.width = Math.max(2, S), y.height = Math.max(2, v);
    const k = y.getContext("2d");
    k.fillStyle = i.background, k.fillRect(0, 0, y.width, y.height), k.fillStyle = i.headerBackground ?? t.color, k.fillRect(0, 0, y.width, g), k.textBaseline = "middle", k.textAlign = "center", k.font = `bold ${d}px ${i.font}`, k.fillStyle = i.headerColor, f.forEach((z, A) => k.fillText(z, y.width / 2, u * 0.75 + h * (A + 0.5))), k.textAlign = "left", k.font = `${d}px ${i.font}`, r.forEach((z, A) => {
      const $ = g + u * 0.75 + h * (A + 0.5);
      z === "---" ? (k.strokeStyle = i.border, k.lineWidth = Math.max(1, c * 0.3), k.beginPath(), k.moveTo(0, $), k.lineTo(y.width, $), k.stroke()) : (k.fillStyle = i.textColor, k.fillText(z, u * 1.5, $));
    }), k.strokeStyle = i.border, k.lineWidth = Math.max(2, c * 0.5), k.strokeRect(0, 0, y.width, y.height);
    const E = { texture: this.make(y), w: y.width / c, h: y.height / c };
    return this.map.set(a, E), E;
  }
}
const Ks = `
.gs-container{position:relative;overflow:hidden}
.gs-root{position:absolute;inset:0;overflow:hidden;font-family:var(--gs-font,system-ui,sans-serif);color:var(--gs-panel-fg,#1f2933);touch-action:none;user-select:none;-webkit-user-select:none}
.gs-root canvas{display:block;outline:none}
.gs-tooltip{position:absolute;z-index:3;pointer-events:none;max-width:260px;padding:6px 9px;font-size:12px;line-height:1.35;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px);box-shadow:0 2px 8px rgba(0,0,0,.18);white-space:pre-wrap;overflow-wrap:anywhere}
.gs-tooltip[hidden]{display:none}
.gs-search{position:absolute;z-index:2;left:10px;top:10px;display:flex;align-items:center;gap:6px;height:32px;padding:0 6px 0 9px;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px)}
.gs-search:focus-within{border-color:var(--gs-accent,#e8590c)}
.gs-search input{width:150px;max-width:38vw;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:13px}
.gs-search-count{font-size:12px;opacity:.7;white-space:nowrap}
.gs-search-clear{border:0;background:transparent;color:inherit;font-size:18px;line-height:1;cursor:pointer;padding:0 4px;opacity:.7}
.gs-search-clear:hover{opacity:1}
.gs-search-clear[hidden]{display:none}
.gs-legend{position:absolute;z-index:2;left:10px;bottom:10px;max-width:min(230px,45%);max-height:45%;display:flex;flex-direction:column;font-size:12px;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px)}
.gs-legend-head{border:0;background:transparent;color:inherit;font:600 12px var(--gs-font,system-ui,sans-serif);text-align:left;padding:6px 9px;cursor:pointer}
.gs-legend-list{overflow:auto;padding:0 4px 4px}
.gs-legend-list[hidden]{display:none}
.gs-legend-item{display:flex;align-items:center}
.gs-legend-row{flex:1;min-width:0;display:flex;align-items:center;gap:7px;border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;padding:3px 5px;cursor:pointer;text-align:left}
.gs-legend-row:hover{background:color-mix(in srgb,var(--gs-accent,#e8590c) 14%,transparent)}
.gs-legend-row.gs-on{outline:1.5px solid var(--gs-accent,#e8590c);outline-offset:-1.5px}
.gs-legend-row i{flex:none;width:11px;height:11px;border-radius:50%;border:1px solid rgba(0,0,0,.25)}
.gs-legend-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gs-legend-count{opacity:.65}
.gs-legend-row.gs-off .gs-legend-name{text-decoration:line-through;opacity:.55}
.gs-legend-row.gs-off i{opacity:.35}
.gs-legend-eye{flex:none;display:grid;place-items:center;width:24px;height:24px;border:0;border-radius:3px;background:transparent;color:inherit;opacity:.7;cursor:pointer}
.gs-legend-eye:hover{opacity:1;background:color-mix(in srgb,var(--gs-accent,#e8590c) 14%,transparent)}
.gs-stats{position:absolute;z-index:2;right:10px;top:10px;max-width:min(520px,90%);padding:8px 10px;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px)}
.gs-stats pre{margin:0 0 6px;font:11px/1.45 ui-monospace,Consolas,monospace;white-space:pre-wrap;user-select:text;-webkit-user-select:text}
.gs-stats .gs-btn{height:26px;font-size:12px}
.gs-viewmenu{position:absolute;z-index:4;right:52px;bottom:10px;display:flex;flex-direction:column;min-width:150px;max-width:min(260px,calc(100% - 70px));max-height:calc(100% - 20px);overflow:auto;padding:4px;background:var(--gs-panel-bg,rgba(255,255,255,.98));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px);box-shadow:0 4px 14px rgba(0,0,0,.22)}
.gs-viewmenu button{border:0;border-radius:3px;background:transparent;color:inherit;font:13px var(--gs-font,system-ui,sans-serif);text-align:left;padding:6px 9px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gs-viewmenu button:hover,.gs-viewmenu button:focus-visible{background:color-mix(in srgb,var(--gs-accent,#e8590c) 16%,transparent);outline:0}
.gs-busy{position:absolute;z-index:3;left:50%;top:14px;transform:translateX(-50%);max-width:calc(100% - 40px);padding:6px 12px;font-size:12px;text-align:center;pointer-events:none;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:14px}
.gs-flyhint{position:absolute;z-index:3;left:50%;bottom:14px;transform:translateX(-50%);max-width:calc(100% - 40px);padding:6px 12px;font-size:12px;text-align:center;pointer-events:none;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-accent,#e8590c);border-radius:14px}
.gs-help{position:absolute;z-index:4;right:52px;bottom:10px;width:min(360px,calc(100% - 70px));max-height:calc(100% - 20px);overflow:auto;padding:10px 12px;font-size:12px;line-height:1.4;background:var(--gs-panel-bg,rgba(255,255,255,.98));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px);box-shadow:0 4px 14px rgba(0,0,0,.22);user-select:text;-webkit-user-select:text}
.gs-help-title{font-weight:700;font-size:13px;margin-bottom:6px}
.gs-help-row{display:grid;grid-template-columns:42% 1fr;gap:8px;padding:3px 0;border-top:1px solid var(--gs-panel-border,#cfd6de)}
.gs-help-row b{font-weight:600}
.gs-tt-title{font-weight:600}
.gs-tt-muted{opacity:.7}
.gs-tt-hint{margin-top:3px;color:var(--gs-accent,#e8590c)}
.gs-chip{position:absolute;z-index:2;height:26px;padding:0 11px;font:600 12px var(--gs-font,system-ui,sans-serif);cursor:pointer;white-space:nowrap;background:var(--gs-panel-bg,#fff);color:var(--gs-panel-fg,#1f2933);border:1.5px solid var(--gs-accent,#e8590c);border-radius:13px;box-shadow:0 2px 6px rgba(0,0,0,.2)}
.gs-chip[hidden]{display:none}
.gs-chip:hover{background:var(--gs-accent,#e8590c);color:#fff}
.gs-chip:focus-visible{outline:2px solid var(--gs-accent,#e8590c);outline-offset:2px}
.gs-controls{position:absolute;z-index:2;right:10px;bottom:10px;display:flex;flex-direction:column;gap:4px}
.gs-btn{min-width:32px;height:32px;padding:0 8px;font:inherit;font-size:13px;cursor:pointer;background:var(--gs-panel-bg,rgba(255,255,255,.96));color:var(--gs-panel-fg,#1f2933);border:1px solid var(--gs-panel-border,#cfd6de);border-radius:var(--gs-radius,4px)}
.gs-btn:hover{border-color:var(--gs-accent,#e8590c)}
.gs-btn:focus-visible{outline:2px solid var(--gs-accent,#e8590c);outline-offset:1px}
.gs-pseudo-fullscreen{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;z-index:2147483000;margin:0!important;border-radius:0!important}
.gs-box{position:absolute;z-index:2;pointer-events:none;border:1px dashed var(--gs-accent,#e8590c);background:color-mix(in srgb,var(--gs-accent,#e8590c) 12%,transparent)}
.gs-panel{position:absolute;z-index:4;top:0;right:0;bottom:0;width:min(46%,520px);display:flex;flex-direction:column;background:var(--gs-panel-bg,#fff);border-left:1px solid var(--gs-panel-border,#cfd6de);box-shadow:-4px 0 14px rgba(0,0,0,.15)}
.gs-panel-head{display:flex;align-items:center;gap:8px;padding:6px 8px;border-bottom:1px solid var(--gs-panel-border,#cfd6de);font-size:13px}
.gs-panel-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gs-panel iframe{flex:1;border:0;width:100%;background:#fff}
.gs-error{padding:12px;font:13px system-ui,sans-serif;color:#b42318}
`;
function Ws() {
  if (typeof document > "u" || document.getElementById("gs-styles")) return;
  const o = document.createElement("style");
  o.id = "gs-styles", o.textContent = Ks, document.head.appendChild(o);
}
const Xs = ["front", "back", "right", "left", "top", "bottom"], G = "\0", Y = 400, Ys = new x.Vector3(1, 0, 0), Js = new x.Vector3(0, 1, 0), Je = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]), Qe = {
  front: new x.Vector3(0, 0, 1),
  back: new x.Vector3(0, 0, -1),
  right: new x.Vector3(1, 0, 0),
  left: new x.Vector3(-1, 0, 0),
  top: new x.Vector3(0, 1, 0),
  bottom: new x.Vector3(0, -1, 0)
}, Ze = { x: 0, y: 1, z: 2 }, et = { x: "#e03131", y: "#2f9e44", z: "#1c7ed6" }, tt = new x.Quaternion(), Qs = 4;
class xi {
  events = new st();
  config;
  _graph;
  userConfig;
  container;
  root;
  canvas;
  renderer;
  scene = new x.Scene();
  persp;
  ortho;
  camera;
  controls;
  orbit = null;
  disposeControls = () => {
  };
  pointerIsDown = !1;
  activeUntil = 0;
  ambient = new x.AmbientLight(16777215, 1.8);
  headlight = new x.DirectionalLight(16777215, 1.6);
  tex;
  width = 1;
  height = 1;
  ro = null;
  raf = 0;
  disposed = !1;
  unsubGraph = () => {
  };
  nodeInfo = /* @__PURE__ */ new Map();
  edgeInfo = /* @__PURE__ */ new Map();
  layers = /* @__PURE__ */ new Map();
  buckets = [];
  arrowMesh = null;
  geoms = /* @__PURE__ */ new Map();
  colors = /* @__PURE__ */ new Map();
  autoBorders = /* @__PURE__ */ new Map();
  selNodes = /* @__PURE__ */ new Set();
  selEdges = /* @__PURE__ */ new Set();
  hoverNode = null;
  hoverEdge = null;
  tool = "select";
  dirtyStructure = !0;
  dirtyPositions = !1;
  dirtyNodes = !1;
  dirtyEdges = !1;
  dirtyLabels = !1;
  pendingView = null;
  holdSavedView = !1;
  suppressFitOnce = !1;
  keepView = !1;
  freePose = null;
  camAnimRaf = 0;
  pendingFit = !0;
  pendingLayout = !1;
  sim = null;
  simResolve = null;
  dragIds = [];
  drag = null;
  down = null;
  lastPointer = { x: 0, y: 0 };
  hoverRaf = 0;
  rubber = null;
  guide = null;
  axisKeys = /* @__PURE__ */ new Set();
  appliedVars = [];
  tooltipEl;
  boxEl;
  controlsEl = null;
  dimButton = null;
  fsButton = null;
  warnedConfig = /* @__PURE__ */ new Set();
  silentSim = !1;
  silentTimer = 0;
  busyEl = null;
  hiddenGroups = /* @__PURE__ */ new Set();
  legendEl = null;
  legendRows = [];
  legendCollapsed = !1;
  statsEl = null;
  statsText = null;
  statsTimer = 0;
  benchText = "";
  benchmarking = !1;
  gpuName = null;
  perf = { n: 0, update: new Float32Array(120), render: new Float32Array(120), stamps: [], rebuildMs: 0, positionsMs: 0, stepMs: 0 };
  searchIndex = null;
  searchEl = null;
  searchInput = null;
  searchCount = null;
  searchText = "";
  searchActive = !1;
  helpEl = null;
  helpButton = null;
  pointerInside = !1;
  viewsButton = null;
  viewMenuEl = null;
  flyActive = !1;
  flyKeys = /* @__PURE__ */ new Set();
  flyRaf = 0;
  flyLast = 0;
  flyHint = null;
  chipEl;
  chipTarget = null;
  // transform gizmo: TransformControls attached to an invisible pivot at the center of the selection
  tc = null;
  tcHelper = null;
  pivot = new x.Object3D();
  gizmoMode = "translate";
  gizmoDragging = !1;
  gizmoStart = null;
  snapHeld = !1;
  panelEl = null;
  tmpM = new x.Matrix4();
  tmpV = new x.Vector3();
  tmpV2 = new x.Vector3();
  tmpQ = new x.Quaternion();
  tmpS = new x.Vector3();
  raycaster = new x.Raycaster();
  plane = new x.Plane();
  constructor(e, t = {}, s) {
    this.container = e, this.userConfig = t, this.config = me(t), this.checkConfig(), this._graph = s instanceof ve ? s : new ve(s), this.config.ui.injectStyles && Ws(), e.classList.add("gs-container"), this.root = document.createElement("div"), this.root.className = "gs-root", e.appendChild(this.root), this.renderer = new x.WebGLRenderer({ antialias: this.config.render.antialias, alpha: !0 }), this.renderer.setClearColor(0, 0), this.canvas = this.renderer.domElement, this.root.appendChild(this.canvas), this.tex = new _s(this.config.label.resolution), this.persp = new x.PerspectiveCamera(this.config.camera.fov, 1, 1, 1e5), this.ortho = new x.OrthographicCamera(-1, 1, 1, -1, 0.1, 1e4), this.camera = this.config.dimension === "3d" ? this.persp : this.ortho, this.scene.add(this.ambient, this.headlight, this.headlight.target, this.pivot), this.tooltipEl = document.createElement("div"), this.tooltipEl.className = "gs-tooltip gs-ui", this.tooltipEl.hidden = !0, this.boxEl = document.createElement("div"), this.boxEl.className = "gs-box", this.boxEl.hidden = !0, this.chipEl = document.createElement("button"), this.chipEl.type = "button", this.chipEl.className = "gs-chip gs-ui", this.chipEl.hidden = !0, this.chipEl.addEventListener("click", () => {
      this.chipTarget && this.openLink(this.chipTarget.kind, this.chipTarget.id);
    }), this.root.append(this.tooltipEl, this.boxEl, this.chipEl), this.setupCamera(), this.buildControls(), this.buildSearch(), this.buildStats(), this.applyAppearance(), this.events.on("selection", () => this.updateLegendSelection()), this.root.addEventListener("pointerdown", this.onPointerDown, !0), this.root.addEventListener("pointermove", this.onPointerMove), this.root.addEventListener("pointerup", this.onPointerUp), this.root.addEventListener("pointercancel", this.onPointerUp), this.root.addEventListener("pointerleave", this.onPointerLeave), this.root.addEventListener("pointerenter", () => {
      this.pointerInside = !0;
    }), this.root.addEventListener("dblclick", this.onDblClick), this.root.addEventListener("wheel", this.onWheel, { passive: !0 }), window.addEventListener("keydown", this.onKeyDown), window.addEventListener("keyup", this.onKeyUp), window.addEventListener("blur", this.onBlur), document.addEventListener("fullscreenchange", this.onFullscreenChange), window.addEventListener("hashchange", this.onHashChange), typeof ResizeObserver < "u" && (this.ro = new ResizeObserver(() => this.resize()), this.ro.observe(e)), this.subscribe(), this.resize(), this.afterLoad();
  }
  // ------------------------------------------------------------------ public API
  get graph() {
    return this._graph;
  }
  on(e, t) {
    return this.events.on(e, t);
  }
  /** Replaces the content with a graph (or graph data). The view adopts `meta.dimension` when present. */
  load(e) {
    this.stopLayout(), this.unsubGraph(), e instanceof ve ? this._graph = e : this._graph.load(e, !1), this.subscribe(), this.selNodes.clear(), this.selEdges.clear(), this.hoverNode = this.hoverEdge = null;
    const t = this._graph.meta.dimension;
    t && t !== this.config.dimension && this.setDimension(t), this.afterLoad();
  }
  /** Forces a full rebuild (e.g. after changing node data without going through the Graph API). */
  refresh() {
    this.dirtyStructure = !0, this.requestRender();
  }
  getConfig() {
    return this.config;
  }
  /** The partial config that was passed in / patched so far (what you would save as a config file). */
  getUserConfig() {
    return this.userConfig;
  }
  /** Deep-merges a patch into the user config and re-applies everything (theme, colors, labels, buttons, ...). */
  setConfig(e) {
    const { dimension: t, ...s } = e;
    this.applyUserConfig(te(this.userConfig, s)), t !== void 0 && this.setDimension(t);
  }
  /** Tells the page owner about typos and impossible values in the configuration (once each, in the browser console). */
  checkConfig() {
    const e = [...ot(this.userConfig), ...Rt(this.userConfig).map((t) => t.message)];
    for (const t of e)
      this.warnedConfig.has(t) || (this.warnedConfig.add(t), console.warn(`Graphscape configuration: ${t}`));
  }
  /**
   * Replaces the whole user config (instead of merging into it): keys that are missing fall back to the
   * theme and the defaults again. The current dimension is kept unless the new config names one.
   */
  setUserConfig(e) {
    const { dimension: t, ...s } = e;
    this.applyUserConfig({ ...s, dimension: this.config.dimension }), t !== void 0 && this.setDimension(t);
  }
  applyUserConfig(e) {
    const t = this.config.camera.rotation;
    this.userConfig = e, this.checkConfig(), this.config = me(this.userConfig), this.tex.resolution = this.config.label.resolution, this.tex.clear(), this.persp.fov = this.config.camera.fov, this.persp.updateProjectionMatrix(), this.config.dimension === "3d" && this.config.camera.rotation !== t && this.setupCamera(!0), this.orbit && (this.orbit.enableDamping = this.config.camera.damping), this.applyControlLimits(), this.applyAppearance(), this.buildControls(), this.buildSearch(), this.buildStats(), this.closeHelp(), this.setupGizmo(), this.dirtyStructure = !0, this.requestRender();
  }
  getDimension() {
    return this.config.dimension;
  }
  setDimension(e) {
    e !== this.config.dimension && (this.stopLayout(), this.userConfig = te(this.userConfig, { dimension: e }), this.config = me(this.userConfig), this.camera = e === "3d" ? this.persp : this.ortho, this.setupCamera(), this.resize(), this.dirtyStructure = !0, this.pendingFit = this.config.camera.autoFit, this.dimButton && (this.dimButton.textContent = e === "2d" ? "3D" : "2D"), this.events.emit("dimensionchange", { dimension: e }), this.requestRender());
  }
  /** True when all nodes lie in one plane (z = 0), e.g. right after switching a 2D graph to 3D. */
  isFlat() {
    return this._graph.nodes.every((e) => !e.z);
  }
  /**
   * Runs a layout. `force` is animated and resolves when the simulation has settled; the other layouts
   * apply immediately. Pinned nodes stay in place.
   */
  runLayout(e = this.config.layout.name, t = {}) {
    this.stopLayout();
    const s = this._graph;
    if (s.nodes.length === 0) return Promise.resolve();
    const i = this.config;
    Ye(s, i.dimension, i.layout.idealLength, i.layout.seed);
    const n = {
      ...Mt,
      dimension: i.dimension,
      spacing: i.layout.spacing,
      idealLength: i.layout.idealLength,
      gravity: i.layout.gravity,
      weightMode: i.layout.weightMode,
      direction: i.layout.direction,
      seed: i.layout.seed,
      gap: i.layout.gap,
      boxes: Ps(s, i, i.dimension === "3d"),
      ...t
    };
    if (this.keepView = this.suppressFitOnce, this.suppressFitOnce = !1, this.events.emit("layoutstart", { name: e }), e === "force")
      return this.sim = new kt(s, n), this.simName = e, i.layout.animate || (this.silentSim = !0, this.showBusy(), this.silentTimer = window.setTimeout(this.silentStep, 0)), this.requestRender(), new Promise((a) => {
        this.simResolve = a;
      });
    const r = Bs(s, e, n);
    return s.setPositions([...r].filter(([a]) => !s.getNode(a)?.pinned)), i.camera.autoFit && !this.keepView && (this.pendingFit = !0), this.events.emit("layoutend", { name: e, completed: !0 }), this.requestRender(), Promise.resolve();
  }
  simName = "force";
  stopLayout(e = !1) {
    if (!this.sim) return;
    this.silentSim && (window.clearTimeout(this.silentTimer), e || this.sim.commit(this._graph), this.silentSim = !1, this.hideBusy()), this.sim = null;
    const t = this.simResolve;
    this.simResolve = null, e && this.config.camera.autoFit && !this.keepView && (this.pendingFit = !0), this.events.emit("layoutend", { name: this.simName, completed: e }), t?.(), this.requestRender();
  }
  get isLayoutRunning() {
    return this.sim !== null;
  }
  /** Frames the whole graph, or only the given nodes. */
  fit(e) {
    const t = e ? e.map((v) => this.nodeInfo.get(v)).filter((v) => !!v) : [...this.nodeInfo.values()], s = !!e, i = this.camera, n = this.config.dimension === "3d";
    if (t.length === 0) {
      this.controls.target.set(0, 0, 0), n ? this.persp.position.set(0, 0, 300) : (this.ortho.zoom = 1, this.ortho.position.set(0, 0, 1e3)), this.ortho.updateProjectionMatrix(), this.controls.update(), this.requestRender();
      return;
    }
    let r = 1 / 0, a = 1 / 0, l = 1 / 0, c = -1 / 0, d = -1 / 0, h = -1 / 0;
    for (const v of t) {
      const [y, k, E] = v.body.pos;
      r = Math.min(r, y - v.body.hw), c = Math.max(c, y + v.body.hw), a = Math.min(a, k - v.body.hh), d = Math.max(d, k + v.body.hh), l = Math.min(l, E), h = Math.max(h, E);
    }
    const u = (r + c) / 2, p = (a + d) / 2, f = (l + h) / 2, m = this.config.camera.fitPadding, w = s ? 90 : 10, S = Math.max(c - r, w), g = Math.max(d - a, w), b = h - l;
    if (n) {
      const v = Math.max(0.5 * Math.hypot(S, g, b), w / 2), y = x.MathUtils.degToRad(this.persp.fov) / 2, k = Math.atan(Math.tan(y) * (this.width / this.height)), E = v / Math.sin(Math.min(y, k)) * m * 0.8, z = this.tmpV.copy(i.position).sub(this.controls.target);
      z.lengthSq() < 1e-9 && z.set(0, 0, 1), z.normalize(), this.controls.target.set(u, p, f), i.position.set(u, p, f).addScaledVector(z, E);
    } else {
      const v = this.width / this.height, y = Math.min(Y * v / S, Y / g) / m;
      this.ortho.zoom = Math.min(this.config.camera.zoomMax, Math.max(this.config.camera.zoomMin, y)), this.ortho.position.set(u, p, 1e3), this.controls.target.set(u, p, 0), this.ortho.updateProjectionMatrix();
    }
    this.controls.update(), this.requestRender();
  }
  zoomBy(e) {
    if (this.config.dimension === "2d") {
      const t = this.config.camera;
      this.ortho.zoom = Math.min(t.zoomMax, Math.max(t.zoomMin, this.ortho.zoom * e)), this.ortho.updateProjectionMatrix();
    } else {
      const t = this.tmpV.copy(this.persp.position).sub(this.controls.target).multiplyScalar(1 / e);
      this.persp.position.copy(this.controls.target).add(t);
    }
    this.controls.update(), this.requestRender();
  }
  setTool(e) {
    this.tool = e, this.canvas.style.cursor = e === "connect" ? "crosshair" : "", this.syncGizmo();
  }
  getTool() {
    return this.tool;
  }
  getSelection() {
    return { nodes: [...this.selNodes], edges: [...this.selEdges] };
  }
  setSelection(e) {
    this.selNodes = new Set((e.nodes ?? []).filter((t) => this._graph.hasNode(t))), this.selEdges = new Set((e.edges ?? []).filter((t) => !!this._graph.getEdge(t))), this.dirtyNodes = this.dirtyEdges = !0, this.events.emit("selection", this.getSelection()), this.requestRender();
  }
  selectAll() {
    this.setSelection({ nodes: this._graph.nodes.map((e) => e.id) });
  }
  clearSelection() {
    (this.selNodes.size || this.selEdges.size) && this.setSelection({});
  }
  getNodeStyle(e) {
    return this.nodeInfo.get(e)?.style;
  }
  getEdgeStyle(e) {
    return this.edgeInfo.get(e)?.style;
  }
  /** True while the view is shown full screen (native Fullscreen API or the CSS fallback). */
  get isFullscreen() {
    return document.fullscreenElement === this.container || this.container.classList.contains("gs-pseudo-fullscreen");
  }
  /**
   * Switches the whole view (container) in or out of full screen. Uses the Fullscreen API and falls back to a
   * fixed, viewport-filling container where it is unavailable (e.g. iPhone Safari). Must be called from a user gesture.
   * Esc leaves full screen in both variants.
   */
  async toggleFullscreen(e) {
    const t = e ?? !this.isFullscreen;
    if (t === this.isFullscreen) return;
    const s = this.container;
    if (t) {
      if (typeof s.requestFullscreen == "function")
        try {
          await s.requestFullscreen();
          return;
        } catch {
        }
      s.classList.add("gs-pseudo-fullscreen");
    } else if (document.fullscreenElement === s) {
      await document.exitFullscreen();
      return;
    } else s.classList.remove("gs-pseudo-fullscreen");
    this.onFullscreenChange();
  }
  /** Icon button like in video players: four corners pointing out (enter) or in (exit). */
  updateFullscreenButton() {
    const e = this.fsButton;
    if (!e) return;
    const t = this.isFullscreen, s = t ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5";
    e.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${s}"/></svg>`;
    const i = t ? "Exit full screen" : "Full screen";
    e.title = i, e.setAttribute("aria-label", i);
  }
  onFullscreenChange = () => {
    if (this.disposed) return;
    const e = this.isFullscreen;
    this.updateFullscreenButton(), this.resize(), this.events.emit("fullscreenchange", { fullscreen: e });
  };
  /** Opens the url of a node or edge according to `links` (self / blank / panel / event). */
  openLink(e, t) {
    const s = e === "node" ? this._graph.getNode(t) : this._graph.getEdge(t), i = ne(s?.url, this.config.links);
    if (!s || !s.url || !i) return !1;
    const n = { url: s.url, resolved: i, kind: e, id: t, handled: !1 };
    if (this.events.emit("link", n), n.handled || this.config.links.target === "event") return !0;
    switch (this.config.links.target) {
      case "blank":
        window.open(i, "_blank", "noopener");
        break;
      case "panel":
        this.openPanel(i, s.label ?? t);
        break;
      default:
        window.location.assign(i);
    }
    return !0;
  }
  closePanel() {
    this.panelEl?.remove(), this.panelEl = null;
  }
  /** PNG (or other) data URL of the current view including the background. */
  exportImage(e = "image/png", t) {
    this.frame();
    const s = document.createElement("canvas");
    s.width = this.canvas.width, s.height = this.canvas.height;
    const i = s.getContext("2d"), n = this.config.background;
    if (!n.transparent) {
      if (n.gradientTo) {
        const r = i.createLinearGradient(0, 0, 0, s.height);
        r.addColorStop(0, n.color), r.addColorStop(1, n.gradientTo), i.fillStyle = r;
      } else i.fillStyle = n.color;
      i.fillRect(0, 0, s.width, s.height);
    }
    return i.drawImage(this.canvas, 0, 0), s.toDataURL(e, t);
  }
  resize() {
    const e = Math.max(1, this.container.clientWidth), t = Math.max(1, this.container.clientHeight);
    this.width = e, this.height = t, this.renderer.setPixelRatio(this.config.render.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2)), this.renderer.setSize(e, t);
    const s = e / t;
    this.persp.aspect = s, this.persp.updateProjectionMatrix(), this.ortho.left = -Y * s / 2, this.ortho.right = Y * s / 2, this.ortho.top = Y / 2, this.ortho.bottom = -Y / 2, this.ortho.updateProjectionMatrix();
    for (const i of this.buckets) i.mesh.material.resolution.set(e, t);
    this.controls && !this.orbit && this.controls.handleResize(), this.dirtyLabels = !0, this.requestRender();
  }
  destroy() {
    this.disposed = !0, cancelAnimationFrame(this.raf), cancelAnimationFrame(this.hoverRaf), this.ro?.disconnect(), this.unsubGraph(), this.stopLayout(), this.root.removeEventListener("pointerdown", this.onPointerDown, !0), window.removeEventListener("keydown", this.onKeyDown), window.removeEventListener("keyup", this.onKeyUp), window.removeEventListener("blur", this.onBlur), document.removeEventListener("fullscreenchange", this.onFullscreenChange), window.removeEventListener("hashchange", this.onHashChange), window.clearTimeout(this.silentTimer), this.container.classList.remove("gs-pseudo-fullscreen"), this.setAxisGuide(null), window.clearInterval(this.statsTimer), cancelAnimationFrame(this.flyRaf), this.disposeGizmo(), this.disposeControls(), this.clearScene();
    for (const e of this.geoms.values()) e.dispose();
    this.tex.clear(), this.renderer.dispose(), this.root.remove(), this.container.classList.remove("gs-container"), this.events.clear();
  }
  // ------------------------------------------------------------------ setup helpers
  subscribe() {
    this.unsubGraph = this._graph.events.on("change", this.onGraphChange);
  }
  onGraphChange = (e) => {
    e.kind === "position" ? this.dirtyPositions = !0 : (this.sim && this.stopLayout(), this.searchIndex = null, this.dirtyStructure = !0), this.requestRender();
  };
  afterLoad() {
    const e = this._graph.nodes.some((i) => i.x === void 0 || i.y === void 0), s = this.requestedView()?.view ?? (this.config.camera.useSavedView ? this._graph.meta.view : void 0);
    s && s.dimension !== this.config.dimension && this.setDimension(s.dimension), this.pendingView = s ?? null, this.holdSavedView = !!s, this.pendingFit = this.config.camera.autoFit && !s, this.pendingLayout = e && this.config.layout.autoRun, this.dirtyStructure = !0, this.requestRender();
  }
  /** @param preserve keep the current camera pose (used when only the control scheme changes) */
  setupCamera(e = !1) {
    const t = this.config.dimension === "3d", s = t && this.config.camera.rotation === "free", i = this.controls ? this.controls.target.clone() : null;
    if (this.disposeControls(), this.camera = t ? this.persp : this.ortho, e || (t ? this.persp.position.set(0, 0, 300) : (this.ortho.position.set(0, 0, 1e3), this.ortho.zoom = 1)), t && this.persp.up.set(0, 1, 0), s) {
      const n = new Et(this.camera, this.canvas);
      n.rotateSpeed = 2.5, n.zoomSpeed = 1.2, n.panSpeed = 0.8, n.staticMoving = !1, n.dynamicDampingFactor = 0.12, n.keys = ["", "", ""], n.addEventListener("change", this.onCameraChange), this.disposeControls = () => {
        n.removeEventListener("change", this.onCameraChange), n.dispose();
      }, this.orbit = null, this.controls = n;
    } else {
      const n = new St(this.camera, this.canvas);
      n.enableDamping = this.config.camera.damping, n.zoomToCursor = !0, n.addEventListener("change", this.onCameraChange), t ? (n.mouseButtons = { LEFT: x.MOUSE.ROTATE, MIDDLE: x.MOUSE.DOLLY, RIGHT: x.MOUSE.PAN }, n.touches = { ONE: x.TOUCH.ROTATE, TWO: x.TOUCH.DOLLY_PAN }) : (n.enableRotate = !1, n.screenSpacePanning = !0, n.mouseButtons = { LEFT: x.MOUSE.PAN, MIDDLE: x.MOUSE.DOLLY, RIGHT: x.MOUSE.PAN }, n.touches = { ONE: x.TOUCH.PAN, TWO: x.TOUCH.DOLLY_PAN }), this.disposeControls = () => {
        n.removeEventListener("change", this.onCameraChange), n.dispose();
      }, this.orbit = n, this.controls = n;
    }
    e && i && this.controls.target.copy(i), this.applyControlLimits(), this.controls.update(), this.setupGizmo();
  }
  applyControlLimits() {
    const e = this.config.camera;
    this.orbit && (this.orbit.minZoom = e.zoomMin, this.orbit.maxZoom = e.zoomMax), this.controls.minDistance = 5, this.controls.maxDistance = 5e4;
  }
  /** Trackball controls only move the camera when `update()` runs, so keep frames coming while the user interacts. */
  get needsContinuousFrames() {
    return !this.orbit && this.config.dimension === "3d" && (this.pointerIsDown || performance.now() < this.activeUntil);
  }
  onCameraChange = () => {
    (this.config.label.mode === "screen" || this.config.dimension === "3d") && (this.dirtyLabels = !0), this.requestRender(), this.events.emit("camerachange", {});
  };
  applyAppearance() {
    const e = this.config, t = e.background;
    this.root.style.background = t.transparent ? "transparent" : t.gradientTo ? `linear-gradient(${t.color}, ${t.gradientTo})` : t.color;
    for (const s of this.appliedVars) this.root.style.removeProperty(`--gs-${s}`);
    this.appliedVars = Object.keys(e.ui.cssVars);
    for (const [s, i] of Object.entries(e.ui.cssVars)) this.root.style.setProperty(`--gs-${s}`, i);
    this.tooltipEl.hidden = !0;
  }
  buildControls() {
    if (this.controlsEl?.remove(), this.controlsEl = null, !this.config.ui.controls) return;
    const e = document.createElement("div");
    e.className = "gs-controls gs-ui";
    const t = (s, i, n) => {
      const r = document.createElement("button");
      return r.type = "button", r.className = "gs-btn", r.textContent = s, r.title = i, r.setAttribute("aria-label", i), r.addEventListener("click", n), e.appendChild(r), r;
    };
    t("+", "Zoom in", () => this.zoomBy(1.4)), t("−", "Zoom out", () => this.zoomBy(1 / 1.4)), t("Fit", "Fit graph to view", () => this.fit()), this.dimButton = t(this.config.dimension === "2d" ? "3D" : "2D", "Switch between 2D and 3D", () => {
      this.setDimension(this.config.dimension === "2d" ? "3d" : "2d");
    }), this.fsButton = null, this.config.ui.fullscreen && (this.fsButton = t("", "Full screen", () => {
      this.toggleFullscreen();
    }), this.updateFullscreenButton()), this.helpButton = null, this.config.ui.help && (this.helpButton = t("?", "Help: the controls of this view", () => this.toggleHelp()), this.helpButton.classList.add("gs-help-btn")), this.root.appendChild(e), this.controlsEl = e, this.updateViewsMenu();
  }
  // ------------------------------------------------------------------ render loop
  requestRender() {
    this.raf || this.disposed || (this.raf = requestAnimationFrame(this.tick));
  }
  tick = () => {
    this.raf = 0, !this.disposed && (this.frame(), (this.sim && !this.silentSim || this.needsContinuousFrames) && this.requestRender());
  };
  frame() {
    const e = performance.now();
    if (this.sim && this.stepSimulation(), this.dirtyStructure) {
      const s = performance.now();
      this.rebuildStructure(), this.perf.rebuildMs = performance.now() - s;
    }
    if (this.pendingView) {
      const s = this.pendingView;
      this.pendingView = null, this.pendingFit = !1, this.applySavedView(s);
    } else this.pendingFit && (this.pendingFit = !1, this.fit());
    if (this.pendingLayout && (this.pendingLayout = !1, this.suppressFitOnce = this.holdSavedView, this.runLayout()), this.dirtyPositions) {
      const s = performance.now();
      this.updatePositions(), this.perf.positionsMs = performance.now() - s;
    }
    this.dirtyNodes && (this.dirtyNodes = !1, this.updateNodeInstances()), this.dirtyEdges && (this.dirtyEdges = !1, this.writeEdges()), this.dirtyLabels && (this.dirtyLabels = !1, this.updateLabels()), this.controls.update(), this.updateChip(), this.config.dimension === "3d" && (this.headlight.position.copy(this.persp.position), this.headlight.target.position.copy(this.controls.target), this.headlight.target.updateMatrixWorld());
    const t = performance.now();
    this.renderer.render(this.scene, this.camera), this.recordFrame(e, t, performance.now());
  }
  recordFrame(e, t, s) {
    const i = this.perf, n = i.n % 120;
    for (i.update[n] = t - e, i.render[n] = s - t, i.n++, i.stamps.push(s); i.stamps.length && s - i.stamps[0] > 1e3; ) i.stamps.shift();
  }
  stepSimulation() {
    const e = this.sim;
    if (!e || this.silentSim) return;
    const t = this._graph.nodes.length, s = t <= 1500 ? 3 : t <= 5e3 ? 2 : 1;
    for (const n of this.dragIds) {
      const r = this._graph.getNode(n);
      r && e.pin(n, [r.x ?? 0, r.y ?? 0, r.z ?? 0]);
    }
    const i = performance.now();
    for (let n = 0; n < s; n++) e.step();
    e.commit(this._graph), this.perf.stepMs = performance.now() - i, e.alpha < 0.02 && this.stopLayout(!0);
  }
  // ------------------------------------------------------------------ scene construction
  color(e) {
    let t = this.colors.get(e);
    return t || (t = new x.Color(e), this.colors.set(e, t)), t;
  }
  /** Outline color of a node: the configured color, or for "auto" a darker (very dark nodes: lighter) shade of its own color. */
  borderColorOf(e) {
    if (e.borderColor !== "auto") return this.color(e.borderColor);
    let t = this.autoBorders.get(e.color);
    if (!t) {
      const s = { h: 0, s: 0, l: 0 };
      this.color(e.color).getHSL(s, x.SRGBColorSpace);
      const i = s.l > 0.2 ? s.l * 0.55 : Math.min(1, s.l + 0.3);
      t = new x.Color().setHSL(s.h, s.s, i, x.SRGBColorSpace), this.autoBorders.set(e.color, t);
    }
    return t;
  }
  geometryFor(e) {
    let t = this.geoms.get(e);
    if (t) return t;
    switch (e) {
      case "circle3d":
        t = new x.SphereGeometry(0.5, 24, 16);
        break;
      case "square3d":
      case "rectangle3d":
        t = new x.BoxGeometry(1, 1, 1);
        break;
      case "diamond3d":
        t = new x.OctahedronGeometry(0.62);
        break;
      case "hexagon3d":
        t = new x.CylinderGeometry(0.5, 0.5, 1, 6), t.rotateX(Math.PI / 2), t.rotateZ(Math.PI / 2);
        break;
      case "triangle3d":
        t = new x.CylinderGeometry(0.5, 0.5, 1, 3), t.rotateX(-Math.PI / 2);
        break;
      case "square":
      case "rectangle":
        t = new x.PlaneGeometry(1, 1);
        break;
      case "diamond":
        t = new x.CircleGeometry(0.5, 4);
        break;
      case "hexagon":
        t = new x.CircleGeometry(0.5, 6);
        break;
      case "triangle":
        t = new x.CircleGeometry(0.5, 3), t.rotateZ(Math.PI / 2);
        break;
      case "arrow":
        t = new x.ConeGeometry(0.5, 1, 14), t.rotateZ(-Math.PI / 2), t.translate(-0.5, 0, 0);
        break;
      default:
        t = new x.CircleGeometry(0.5, 40);
    }
    return this.geoms.set(e, t), t;
  }
  /** Material flags that differ between 2D (ordered by renderOrder) and 3D (depth buffer). */
  applyMode(e, t) {
    const s = this.config.dimension === "3d";
    e.transparent = s ? t < 1 : !0, e.opacity = t, e.depthTest = s, e.depthWrite = s;
  }
  clearScene() {
    for (const e of this.layers.values())
      this.scene.remove(e.body, e.outline), e.body.material.dispose(), e.outline.material.dispose(), e.body.dispose(), e.outline.dispose();
    this.layers.clear();
    for (const e of this.buckets)
      this.scene.remove(e.mesh), e.mesh.geometry.dispose(), e.mesh.material.dispose();
    this.buckets = [], this.arrowMesh && (this.scene.remove(this.arrowMesh), this.arrowMesh.material.dispose(), this.arrowMesh.dispose(), this.arrowMesh = null);
    for (const e of this.nodeInfo.values())
      e.sprite && this.dropSprite(e.sprite), e.badge && this.dropSprite(e.badge);
    for (const e of this.edgeInfo.values())
      e.sprite && this.dropSprite(e.sprite), e.badge && this.dropSprite(e.badge);
    this.nodeInfo.clear(), this.edgeInfo.clear();
  }
  dropSprite(e) {
    this.scene.remove(e), e.material.dispose();
  }
  makeSprite(e, t) {
    const s = this.config.dimension === "3d", i = new x.SpriteMaterial({ map: e.texture, transparent: !0, depthTest: s, depthWrite: !1 }), n = new x.Sprite(i);
    return n.renderOrder = t, n.frustumCulled = !1, this.scene.add(n), n;
  }
  rebuildStructure() {
    this.dirtyStructure = !1, this.clearScene();
    const e = this.config, t = this._graph, s = e.dimension === "3d";
    Ye(t, e.dimension, e.layout.idealLength, e.layout.seed);
    for (const h of [...this.selNodes]) t.hasNode(h) || this.selNodes.delete(h);
    for (const h of [...this.selEdges]) t.getEdge(h) || this.selEdges.delete(h);
    this.hoverNode && !t.hasNode(this.hoverNode) && (this.hoverNode = null), this.hoverEdge && !t.getEdge(this.hoverEdge) && (this.hoverEdge = null);
    const i = Ne(t), n = /* @__PURE__ */ new Map();
    for (const h of t.nodes) {
      if (this.hiddenGroups.has(h.group ?? G)) continue;
      const u = Ie(h, e, i), p = Oe(u.shape, u.size, e.node.aspect), f = {
        node: h,
        style: u,
        body: { pos: [0, 0, 0], hw: p.hw, hh: p.hh, ellipse: pt(u.shape) },
        layerKey: null,
        layer: null,
        slot: -1
      };
      if (u.shape === "card")
        f.card = this.tex.card(h, u, e), f.body.hw = f.card.w / 2, f.body.hh = f.card.h / 2, f.body.ellipse = !1, s && (f.body.hw = f.body.hh = Math.max(f.body.hw, f.body.hh)), f.sprite = this.makeSprite(f.card, 4);
      else {
        f.layerKey = s ? `${u.shape}3d` : u.shape;
        const m = n.get(f.layerKey) ?? [];
        m.push(f), n.set(f.layerKey, m);
      }
      this.nodeInfo.set(h.id, f);
    }
    for (const [h, u] of n) {
      const p = this.geometryFor(h), f = s && !e.render.trueColors ? new x.MeshLambertMaterial() : new x.MeshBasicMaterial();
      this.applyMode(f, e.node.opacity);
      const m = new x.MeshBasicMaterial({ side: s ? x.BackSide : x.FrontSide });
      this.applyMode(m, e.node.opacity);
      const w = new x.InstancedMesh(p, f, u.length), S = new x.InstancedMesh(p, m, u.length);
      for (const b of [w, S])
        b.frustumCulled = !1, b.instanceMatrix.setUsage(x.DynamicDrawUsage);
      S.renderOrder = 3, w.renderOrder = 4;
      const g = { key: h, body: w, outline: S };
      u.forEach((b, v) => {
        b.layer = g, b.slot = v, w.setColorAt(v, this.color(b.style.color)), S.setColorAt(v, this.borderColorOf(b.style));
      }), this.layers.set(h, g), this.scene.add(S, w);
    }
    if (e.label.show && t.nodes.length <= e.label.maxCount)
      for (const h of this.nodeInfo.values()) {
        if (h.card || (h.node.label ?? h.node.id) === "" && !h.node.sublabel) continue;
        const u = h.node.sublabel ? { text: h.node.sublabel, size: e.label.subSize, color: e.label.subColor } : void 0, p = this.tex.text(h.node.label ?? h.node.id, { ...e.label, color: h.style.labelColor }, u);
        h.sprite = this.makeSprite(p, 5);
      }
    let r = 1 / 0, a = -1 / 0;
    for (const h of t.edges) {
      const u = t.weightOf(h);
      r = Math.min(r, u), a = Math.max(a, u);
    }
    const l = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map();
    let d = 0;
    for (const h of t.edges) {
      if (!this.nodeInfo.has(h.source) || !this.nodeInfo.has(h.target)) continue;
      const u = t.weightOf(h), p = es(h, u, e, { min: r, max: a }), f = h.source === h.target, m = {
        edge: h,
        style: p,
        weight: u,
        directed: t.isDirected(h),
        index: 0,
        count: 1,
        flip: !f && h.source > h.target,
        self: f,
        path: [],
        arrowSlot: -1,
        bucketKey: `${p.width}|${p.dashed ? 1 : 0}`
      }, w = f ? `s\0${h.source}` : h.source < h.target ? `${h.source}\0${h.target}` : `${h.target}\0${h.source}`, S = l.get(w) ?? [];
      S.push(m), l.set(w, S), this.edgeInfo.set(h.id, m), m.directed && e.edge.arrows && (m.arrowSlot = d++);
      let g = c.get(m.bucketKey);
      if (!g) {
        const b = new zt({
          color: 16777215,
          linewidth: p.width,
          vertexColors: !0,
          dashed: p.dashed,
          dashSize: e.edge.dashSize,
          gapSize: e.edge.gapSize
        });
        b.resolution.set(this.width, this.height), this.applyMode(b, e.edge.opacity);
        const v = new Lt(new je(), b);
        v.frustumCulled = !1, v.renderOrder = 1, v.visible = !1, this.scene.add(v), g = { key: m.bucketKey, mesh: v, edges: [], dashed: p.dashed }, c.set(m.bucketKey, g);
      }
      g.edges.push(m);
    }
    for (const h of l.values()) h.forEach((u, p) => {
      u.index = p, u.count = h.length;
    });
    if (this.buckets = [...c.values()], d > 0) {
      const h = new x.MeshBasicMaterial();
      this.applyMode(h, e.edge.opacity);
      const u = new x.InstancedMesh(this.geometryFor("arrow"), h, d);
      u.frustumCulled = !1, u.renderOrder = 2, u.instanceMatrix.setUsage(x.DynamicDrawUsage);
      for (let p = 0; p < d; p++) u.setColorAt(p, this.color("#ffffff"));
      this.arrowMesh = u, this.scene.add(u);
    }
    if (t.edges.length <= e.weight.maxCount)
      for (const h of this.edgeInfo.values()) {
        const u = this.edgeText(h);
        u && (h.img = this.tex.text(u, { ...e.weight, maxChars: e.label.maxChars }), h.sprite = this.makeSprite(h.img, 5));
      }
    if (e.links.badge && e.interaction.openLinks !== "never") {
      const h = this.tex.badge(e.links.badgeColor);
      for (const u of this.nodeInfo.values()) ne(u.node.url, e.links) && (u.badge = this.makeSprite(h, 6));
      for (const u of this.edgeInfo.values()) ne(u.edge.url, e.links) && (u.badge = this.makeSprite(h, 6));
    }
    for (const h of [...this.selNodes]) this.nodeInfo.has(h) || this.selNodes.delete(h);
    for (const h of [...this.selEdges]) this.edgeInfo.has(h) || this.selEdges.delete(h);
    this.dirtyPositions = !1, this.dirtyNodes = this.dirtyEdges = !1, this.updatePositions(), this.updateLegend(), this.updateViewsMenu();
  }
  edgeText(e) {
    const t = this.config.weight, i = t.show === "always" || t.show === "auto" && e.weight !== 1 ? String(Number(e.weight.toFixed(t.decimals))) : "", n = e.edge.label ?? "";
    return n && i ? `${n} (${i})` : n || i;
  }
  // ------------------------------------------------------------------ per-frame updates
  updatePositions() {
    this.dirtyPositions = !1;
    const e = this.config.dimension === "3d";
    for (const t of this.nodeInfo.values()) {
      const s = t.node;
      t.body.pos[0] = s.x ?? 0, t.body.pos[1] = s.y ?? 0, t.body.pos[2] = e ? s.z ?? 0 : 0;
    }
    this.updateNodeInstances(), this.computePaths(), this.writeEdges(), this.updateLabels();
  }
  updateNodeInstances() {
    const e = this.config, t = e.dimension === "3d", s = this.tmpM;
    for (const [i, n] of this.nodeInfo) {
      const r = n.layer;
      if (!r) continue;
      const a = this.selNodes.has(i), l = i === this.hoverNode, c = a ? e.selection.width : l ? e.selection.width * 0.8 : n.style.borderWidth, d = n.body.hw * 2, h = n.body.hh * 2, [u, p, f] = n.body.pos;
      s.compose(this.tmpV.set(u, p, f), tt, this.tmpS.set(d, h, t ? h : 1)), r.body.setMatrixAt(n.slot, s), s.compose(this.tmpV.set(u, p, f), tt, this.tmpS.set(d + 2 * c, h + 2 * c, t ? h + 2 * c : 1)), r.outline.setMatrixAt(n.slot, s), r.outline.setColorAt(n.slot, a ? this.color(e.selection.color) : l ? this.color(e.selection.hoverColor) : this.borderColorOf(n.style));
    }
    for (const i of this.layers.values())
      i.body.instanceMatrix.needsUpdate = !0, i.outline.instanceMatrix.needsUpdate = !0, i.outline.instanceColor && (i.outline.instanceColor.needsUpdate = !0);
    this.syncGizmo();
  }
  computePaths() {
    const e = this.config, t = { spacing: e.edge.curveSpacing, segments: 16, dim3: e.dimension === "3d", loopScale: e.edge.loopSize };
    for (const s of this.edgeInfo.values()) {
      const i = this.nodeInfo.get(s.edge.source)?.body, n = this.nodeInfo.get(s.edge.target)?.body;
      if (!i || !n) {
        s.path = [];
        continue;
      }
      let r = bt(i, n, s.index, s.count, s.flip, s.self, t);
      s.tip = void 0, s.arrowSlot >= 0 && r.length >= 2 && (s.tip = xt(r), r = yt(r, e.edge.arrowSize * 0.9)), s.path = r;
    }
  }
  edgeColor(e) {
    const t = this.config.selection;
    return this.selEdges.has(e.edge.id) ? this.color(t.color) : e.edge.id === this.hoverEdge ? this.color(t.hoverColor) : this.color(e.style.color);
  }
  /** Writes line and arrow buffers from the cached paths. */
  writeEdges() {
    for (const e of this.buckets) {
      let t = 0;
      for (const a of e.edges) t += Math.max(0, a.path.length - 1);
      const s = new Float32Array(t * 6), i = new Float32Array(t * 6);
      let n = 0;
      for (const a of e.edges) {
        const l = this.edgeColor(a);
        for (let c = 1; c < a.path.length; c++) {
          const d = a.path[c - 1], h = a.path[c];
          s[n] = d[0], s[n + 1] = d[1], s[n + 2] = d[2], s[n + 3] = h[0], s[n + 4] = h[1], s[n + 5] = h[2], i[n] = i[n + 3] = l.r, i[n + 1] = i[n + 4] = l.g, i[n + 2] = i[n + 5] = l.b, n += 6;
        }
      }
      const r = new je();
      t > 0 && (r.setPositions(s), r.setColors(i)), e.mesh.geometry.dispose(), e.mesh.geometry = r, e.mesh.visible = t > 0, t > 0 && e.dashed && e.mesh.computeLineDistances();
    }
    if (this.arrowMesh) {
      const e = this.config.edge.arrowSize;
      for (const t of this.edgeInfo.values()) {
        if (t.arrowSlot < 0) continue;
        if (!t.tip) {
          this.arrowMesh.setMatrixAt(t.arrowSlot, this.tmpM.makeScale(0, 0, 0));
          continue;
        }
        const s = t.tip.dir;
        this.tmpQ.setFromUnitVectors(Ys, this.tmpV2.set(s[0], s[1], s[2])), this.tmpM.compose(this.tmpV.set(t.tip.tip[0], t.tip.tip[1], t.tip.tip[2]), this.tmpQ, this.tmpS.set(e, e * 0.8, e * 0.8)), this.arrowMesh.setMatrixAt(t.arrowSlot, this.tmpM), this.arrowMesh.setColorAt(t.arrowSlot, this.edgeColor(t));
      }
      this.arrowMesh.instanceMatrix.needsUpdate = !0, this.arrowMesh.instanceColor && (this.arrowMesh.instanceColor.needsUpdate = !0);
    }
  }
  updateLabels() {
    const e = this.config, t = e.label.mode === "screen", s = e.dimension === "3d";
    for (const i of this.nodeInfo.values()) {
      const n = i.sprite;
      if (!n) continue;
      const [r, a, l] = i.body.pos;
      if (i.card) {
        n.position.set(r, a, l), n.scale.set(i.card.w, i.card.h, 1);
        continue;
      }
      const c = n.material.map.image, d = this.tex.resolution, h = t ? 1 / this.pxPerUnitAt(r, a, l) : 1, u = c.width / d * h, p = c.height / d * h;
      n.scale.set(u, p, 1), n.position.set(r, a - i.body.hh - e.label.gap * h - p / 2, l), s && this.towardCamera(n.position, i.body.hw + 1);
    }
    for (const i of this.edgeInfo.values()) {
      const n = i.sprite;
      if (!n || !i.img || i.path.length < 2) {
        n && (n.visible = !1);
        continue;
      }
      let r = we(i.path, 0.5);
      const a = t ? 1 / this.pxPerUnitAt(r[0], r[1], r[2]) : 1, l = i.self ? this.nodeInfo.get(i.edge.source) : void 0;
      l && (r = wt(i.path, l.body.pos, i.img.w * a, i.img.h * a, a)), n.visible = !0, n.scale.set(i.img.w * a, i.img.h * a, 1), n.position.set(r[0], r[1], r[2]), s && this.towardCamera(n.position, 1.5);
    }
    this.updateBadges();
  }
  /** Link badges: top right of a node, beside the middle of an edge. */
  updateBadges() {
    const e = this.config.links.badgeSize, t = this.config.dimension === "3d";
    for (const s of this.nodeInfo.values()) {
      const i = s.badge;
      if (!i) continue;
      const [n, r, a] = s.body.pos;
      i.scale.set(e, e, 1), i.position.set(n + s.body.hw * 0.72, r + s.body.hh * 0.72, a), t && this.towardCamera(i.position, s.body.hw + 2);
    }
    for (const s of this.edgeInfo.values()) {
      const i = s.badge;
      if (!i) continue;
      if (s.path.length < 2) {
        i.visible = !1;
        continue;
      }
      const n = we(s.path, 0.5);
      i.visible = !0, i.scale.set(e, e, 1), i.position.set(n[0] + e * 0.9, n[1] + e * 0.9, n[2]), t && this.towardCamera(i.position, 2);
    }
  }
  /** The "Open page" chip next to a single selected node or edge that has a url. */
  updateChip() {
    const e = this.chipEl, t = this.config, s = this.dragIds.length > 0 || this.gizmoDragging || this.drag?.type === "nodes" && this.drag.moved;
    let i = null;
    if (t.links.chip && t.interaction.openLinks !== "never" && !s) {
      if (this.selNodes.size === 1 && this.selEdges.size === 0) {
        const c = [...this.selNodes][0], d = this.nodeInfo.get(c);
        if (d && ne(d.node.url, t.links)) {
          const h = this.pxPerUnitAt(d.body.pos[0], d.body.pos[1], d.body.pos[2]);
          i = { kind: "node", id: c, at: d.body.pos, dx: d.body.hw * h + 8, dy: -d.body.hh * h - 4 };
        }
      } else if (this.selEdges.size === 1 && this.selNodes.size === 0) {
        const c = [...this.selEdges][0], d = this.edgeInfo.get(c);
        d && d.path.length >= 2 && ne(d.edge.url, t.links) && (i = { kind: "edge", id: c, at: we(d.path, 0.5), dx: 12, dy: -12 });
      }
    }
    if (!i) {
      e.hidden || (e.hidden = !0), this.chipTarget = null;
      return;
    }
    this.camera.updateMatrixWorld();
    const n = this.tmpV.set(i.at[0], i.at[1], i.at[2]).project(this.camera);
    if (n.z < -1 || n.z > 1) {
      e.hidden = !0, this.chipTarget = null;
      return;
    }
    const r = `${t.links.chipLabel} ↗`;
    e.textContent !== r && (e.textContent = r), this.chipTarget = { kind: i.kind, id: i.id }, e.hidden = !1;
    const a = (n.x * 0.5 + 0.5) * this.width + i.dx, l = (-n.y * 0.5 + 0.5) * this.height + i.dy;
    e.style.left = `${Math.max(4, Math.min(a, this.width - e.offsetWidth - 4))}px`, e.style.top = `${Math.max(4, Math.min(l, this.height - e.offsetHeight - 4))}px`;
  }
  /** "Ctrl+click to open the page", or "" when the item has no usable link. */
  linkHint(e) {
    const t = this.config;
    if (!t.links.hint || t.interaction.openLinks === "never" || !ne(e, t.links)) return "";
    const s = typeof navigator < "u" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), i = rt(t.interaction.openLinks, s);
    return t.links.chip ? `${i} to open the page, or select it and use “${t.links.chipLabel}”` : `${i} to open the page`;
  }
  /** Moves a point toward the camera so a label always sits in front of the node it belongs to. */
  towardCamera(e, t) {
    const s = this.tmpV2.copy(this.persp.position).sub(e);
    s.lengthSq() < 1e-9 || e.addScaledVector(s.normalize(), t);
  }
  /** CSS pixels per world unit at a world position. */
  pxPerUnitAt(e, t, s) {
    if (this.camera === this.ortho) return this.height / ((this.ortho.top - this.ortho.bottom) / this.ortho.zoom);
    const i = this.tmpV2.set(e, t, s).applyMatrix4(this.persp.matrixWorldInverse), n = Math.max(1e-3, -i.z);
    return this.height / (2 * Math.tan(x.MathUtils.degToRad(this.persp.fov) / 2) * n);
  }
  // ------------------------------------------------------------------ transform gizmo
  getGizmoMode() {
    return this.gizmoMode;
  }
  /**
   * Move, rotate or scale. With one selected node only `translate` does something; rotating and scaling act on
   * the positions of two or more selected nodes around the center of the selection.
   */
  setGizmoMode(e) {
    this.gizmoMode = e, this.tc?.setMode(e), this.applyGizmoAxes(), this.syncGizmo(), this.events.emit("gizmomode", { mode: e }), this.requestRender();
  }
  disposeGizmo() {
    this.tc && (this.tc.detach(), this.tcHelper && this.scene.remove(this.tcHelper), this.tc.dispose(), this.tc = null, this.tcHelper = null, this.gizmoDragging = !1);
  }
  /** (Re)creates the gizmo for the current camera. Called whenever the camera or the configuration changes. */
  setupGizmo() {
    if (this.disposeGizmo(), !this.config.interaction.gizmo) return;
    const e = new Ct(this.camera, this.canvas);
    e.setMode(this.gizmoMode), e.setSpace(this.config.gizmo.space), e.setSize(this.config.gizmo.size), e.addEventListener("dragging-changed", (s) => {
      this.controls.enabled = !s.value, s.value ? this.beginGizmoDrag() : this.endGizmoDrag();
    }), e.addEventListener("objectChange", () => this.applyGizmoDrag()), e.addEventListener("change", () => this.requestRender());
    const t = typeof e.getHelper == "function" ? e.getHelper() : e;
    this.scene.add(t), this.tc = e, this.tcHelper = t, this.applyGizmoAxes(), this.applySnap(), this.syncGizmo();
  }
  /** 2D: arrows and planes for X/Y, and only the Z ring for rotation. 3D: everything. */
  applyGizmoAxes() {
    const e = this.tc;
    e && (this.config.dimension === "3d" ? e.showX = e.showY = e.showZ = !0 : this.gizmoMode === "rotate" ? (e.showX = !1, e.showY = !1, e.showZ = !0) : (e.showX = !0, e.showY = !0, e.showZ = !1));
  }
  setSnap(e) {
    e !== this.snapHeld && (this.snapHeld = e, this.applySnap());
  }
  applySnap() {
    const e = this.tc;
    if (!e) return;
    const t = this.config.gizmo;
    e.setTranslationSnap(this.snapHeld ? t.snapTranslate : null), e.setRotationSnap(this.snapHeld ? x.MathUtils.degToRad(t.snapRotate) : null), e.setScaleSnap(this.snapHeld ? t.snapScale : null);
  }
  /** Is the pointer over a gizmo handle? (TransformControls only updates its hover state on pointer moves.) */
  gizmoHovered(e) {
    const t = this.tc;
    if (!t || !t.object) return !1;
    const s = this.canvas.getBoundingClientRect();
    try {
      t.pointerHover({
        x: (e.clientX - s.left) / s.width * 2 - 1,
        y: -(e.clientY - s.top) / s.height * 2 + 1,
        button: e.button
      });
    } catch {
    }
    return !!t.axis;
  }
  /** Attaches the gizmo to the selection (or detaches it) and keeps the pivot at the selection center. */
  syncGizmo() {
    const e = this.tc;
    if (!e) return;
    const t = [...this.selNodes].filter((i) => this.nodeInfo.has(i));
    if (!(this.tool === "select" && t.length > 0 && (this.gizmoMode === "translate" || t.length >= 2))) {
      e.object && e.detach();
      return;
    }
    if (!this.gizmoDragging) {
      let i = 0, n = 0, r = 0;
      for (const a of t) {
        const l = this.nodeInfo.get(a).body.pos;
        i += l[0], n += l[1], r += l[2];
      }
      this.pivot.position.set(i / t.length, n / t.length, r / t.length), this.pivot.quaternion.identity(), this.pivot.scale.set(1, 1, 1), this.pivot.updateMatrixWorld(!0);
    }
    e.object !== this.pivot && e.attach(this.pivot);
  }
  beginGizmoDrag() {
    const e = [...this.selNodes].filter((s) => this.nodeInfo.has(s)), t = /* @__PURE__ */ new Map();
    for (const s of e) {
      const i = this.nodeInfo.get(s).body.pos;
      t.set(s, [i[0], i[1], i[2]]);
    }
    this.gizmoStart = { pivot: this.pivot.position.clone(), nodes: t }, this.gizmoDragging = !0, this.dragIds = e, this.events.emit("nodedragstart", { ids: e });
  }
  applyGizmoDrag() {
    const e = this.gizmoStart, t = this.tc;
    if (!e || !t || !this.gizmoDragging) return;
    const s = this.config.dimension === "3d", i = e.pivot, n = t.mode, r = this.pivot.position, a = [], l = new x.Vector3();
    for (const [c, d] of e.nodes) {
      const h = this._graph.getNode(c);
      if (!h) continue;
      let u;
      n === "translate" ? u = [d[0] + r.x - i.x, d[1] + r.y - i.y, d[2] + r.z - i.z] : (l.set(d[0] - i.x, d[1] - i.y, d[2] - i.z), n === "rotate" ? l.applyQuaternion(this.pivot.quaternion) : l.multiply(this.pivot.scale), u = [i.x + l.x, i.y + l.y, i.z + l.z]), a.push([c, [u[0], u[1], s ? u[2] : h.z ?? 0]]);
    }
    this._graph.setPositions(a);
  }
  endGizmoDrag() {
    const e = this.dragIds;
    this.gizmoDragging = !1, this.gizmoStart = null, this.dragIds = [];
    for (const t of e) this.sim?.unpin(t, !!this._graph.getNode(t)?.pinned);
    this.syncGizmo(), this.events.emit("nodedragend", { ids: e }), this.requestRender();
  }
  // ------------------------------------------------------------------ fixed views and the saved start view
  /** The fixed viewing direction the 3D camera is in right now, or null for any other (free) position. */
  getViewDirection() {
    if (this.config.dimension !== "3d") return null;
    const e = this.persp.position.clone().sub(this.controls.target);
    if (e.lengthSq() < 1e-12) return null;
    e.normalize();
    for (const t of Xs) if (e.dot(Qe[t]) > 0.9998) return t;
    return null;
  }
  /**
   * Looks at the graph along one axis, like the numpad views of 3D editors (front: along -Z, right: along -X,
   * top: along -Y; back, left and bottom are the opposite sides). The distance and the point looked at are kept.
   * The previous free camera is remembered for `restoreFreeView`. 3D only.
   */
  setViewDirection(e, t = !0) {
    if (this.config.dimension !== "3d") return;
    const s = this.persp, i = this.controls.target.clone();
    this.getViewDirection() === null && (this.freePose = { pos: s.position.clone(), target: i.clone(), up: s.up.clone() });
    const n = Math.max(s.position.distanceTo(i), 1), r = Qe[e].clone();
    this.orbit && (e === "top" || e === "bottom") && (r.z = 1e-3), r.normalize();
    const a = this.orbit || e !== "top" && e !== "bottom" ? new x.Vector3(0, 1, 0) : new x.Vector3(0, 0, e === "top" ? -1 : 1);
    this.animatePose(i.clone().addScaledVector(r, n), i, a, t ? 240 : 0);
  }
  /** Back to the free camera that was active before a fixed view was chosen (or a slanted default view). */
  restoreFreeView() {
    if (this.config.dimension !== "3d") return;
    const e = this.freePose;
    if (this.freePose = null, e) {
      this.animatePose(e.pos, e.target, e.up, 240);
      return;
    }
    const t = this.controls.target.clone(), s = Math.max(this.persp.position.distanceTo(t), 1);
    this.animatePose(t.clone().addScaledVector(new x.Vector3(0.55, 0.45, 0.7).normalize(), s), t, new x.Vector3(0, 1, 0), 240);
  }
  animatePose(e, t, s, i) {
    cancelAnimationFrame(this.camAnimRaf);
    const n = this.persp, r = this.controls.target.clone(), a = n.position.clone().sub(r), l = e.clone().sub(t), c = n.up.clone(), d = new x.Spherical().setFromVector3(a), h = new x.Spherical().setFromVector3(l), u = Math.PI * 2, p = ((h.theta - d.theta + Math.PI) % u + u) % u - Math.PI, f = new x.Quaternion().setFromUnitVectors(a.clone().normalize(), l.clone().normalize()), m = (g) => {
      const b = r.clone().lerp(t, g), v = new x.Vector3();
      this.orbit ? v.setFromSpherical(new x.Spherical(x.MathUtils.lerp(d.radius, h.radius, g), x.MathUtils.lerp(d.phi, h.phi, g), d.theta + p * g)) : (v.copy(a).applyQuaternion(new x.Quaternion().slerp(f, g)).setLength(x.MathUtils.lerp(a.length(), l.length(), g)), n.up.copy(c).lerp(s, g).normalize()), this.controls.target.copy(b), n.position.copy(b).add(v), this.controls.update(), this.requestRender();
    };
    if (i <= 0) {
      m(1);
      return;
    }
    const w = performance.now(), S = () => {
      const g = Math.min(1, (performance.now() - w) / i);
      m(g * g * (3 - 2 * g)), g < 1 && (this.camAnimRaf = requestAnimationFrame(S));
    };
    this.camAnimRaf = requestAnimationFrame(S);
  }
  /**
   * The current camera as a view to store with the graph (`graph.meta.view`). It records what is visible (the point
   * looked at, the visible height, the viewing direction) and the window shape, not raw camera numbers.
   */
  getSavedView() {
    const e = this.width / this.height;
    if (this.config.dimension === "2d")
      return ye({ dimension: "2d", target: [this.ortho.position.x, this.ortho.position.y, 0], halfHeight: (this.ortho.top - this.ortho.bottom) / this.ortho.zoom / 2, aspect: e, hiddenGroups: this.hiddenKeys() });
    const t = this.controls.target, s = this.persp.position.clone().sub(t), i = Math.max(s.length(), 1e-6), n = this.persp.up;
    return ye({
      dimension: "3d",
      target: [t.x, t.y, t.z],
      halfHeight: i * Math.tan(x.MathUtils.degToRad(this.persp.fov) / 2),
      aspect: e,
      direction: [s.x / i, s.y / i, s.z / i],
      up: this.orbit ? void 0 : [n.x, n.y, n.z],
      hiddenGroups: this.hiddenKeys()
    });
  }
  /**
   * Moves the camera to a saved view. Whatever was visible when it was saved stays visible in this window, however
   * its shape differs: a narrower window shows more height, a wider one shows the saved height.
   */
  applySavedView(e, t = !1) {
    e.hiddenGroups && this.setHiddenGroups(e.hiddenGroups), e.dimension !== this.config.dimension && (this.setDimension(e.dimension), this.pendingFit = !1);
    const s = _t(e, this.width / this.height), i = new x.Vector3(e.target[0], e.target[1], e.target[2]);
    if (e.dimension === "2d") {
      const l = this.config.camera;
      this.ortho.zoom = Math.min(l.zoomMax, Math.max(l.zoomMin, Y / 2 / s)), this.ortho.position.set(i.x, i.y, 1e3), this.controls.target.set(i.x, i.y, 0), this.ortho.updateProjectionMatrix(), this.controls.update(), this.requestRender();
      return;
    }
    const n = s / Math.tan(x.MathUtils.degToRad(this.persp.fov) / 2), r = new x.Vector3(...e.direction ?? [0, 0, 1]).normalize(), a = !this.orbit && e.up ? new x.Vector3(...e.up).normalize() : new x.Vector3(0, 1, 0);
    this.animatePose(i.clone().addScaledVector(r, n), i, a, t ? 300 : 0);
  }
  // ------------------------------------------------------------------ layout without animation, groups of a saved view, view from the page address
  /** Calculates the force layout in slices of about 12 ms so the page stays responsive, and draws only the end result. */
  silentStep = () => {
    const e = this.sim;
    if (!e || !this.silentSim || this.disposed) return;
    const t = performance.now();
    for (; e.alpha >= 0.02 && performance.now() - t < 12; ) for (let s = 0; s < 3; s++) e.step();
    this.updateBusy(e.alpha), e.alpha < 0.02 ? (e.commit(this._graph), this.stopLayout(!0)) : this.silentTimer = window.setTimeout(this.silentStep, 0);
  };
  showBusy() {
    if (!this.busyEl) {
      const e = document.createElement("div");
      e.className = "gs-busy gs-ui", e.setAttribute("role", "status"), this.root.appendChild(e), this.busyEl = e;
    }
    this.updateBusy(1);
  }
  updateBusy(e) {
    if (!this.busyEl) return;
    const t = Math.max(0, Math.min(99, Math.round(100 * Math.log(e) / Math.log(0.02))));
    this.busyEl.textContent = `Calculating layout … ${t} %   (Esc stops and keeps the result so far)`;
  }
  hideBusy() {
    this.busyEl?.remove(), this.busyEl = null;
  }
  hiddenKeys() {
    return [...this.hiddenGroups].map((e) => e === G ? null : e).sort((e, t) => String(e).localeCompare(String(t)));
  }
  /** Hides exactly these groups (`null`: nodes without a group) and shows all others. */
  setHiddenGroups(e) {
    const t = new Set(e.map((s) => s ?? G));
    t.size === this.hiddenGroups.size && [...t].every((s) => this.hiddenGroups.has(s)) || (this.hiddenGroups = t, this.dirtyStructure = !0, this.requestRender(), this.events.emit("groupvisibility", { hidden: this.hiddenKeys() }));
  }
  /** The saved view the page address asks for: the part after `#` (see `ui.viewHash`). */
  requestedView() {
    if (!this.config.ui.viewHash || typeof window > "u") return;
    const e = this.getNamedViews();
    if (!e.length) return;
    const s = ((i) => {
      try {
        return decodeURIComponent(i);
      } catch {
        return i;
      }
    })(window.location.hash.replace(/^#/, ""));
    return s ? Xt(e, s) : void 0;
  }
  onHashChange = () => {
    const e = this.requestedView();
    e && this.applySavedView(e.view, !0);
  };
  // ------------------------------------------------------------------ named views (menu)
  /** The named camera positions stored in the graph (`meta.views`). */
  getNamedViews() {
    return this._graph.meta.views ?? [];
  }
  /** Moves the camera to a named view; returns false when there is no view of that name. */
  goToNamedView(e, t = !0) {
    const s = this.getNamedViews().find((i) => i.name === e);
    return s ? (this.applySavedView(s.view, t), !0) : !1;
  }
  /** Rebuilds the views button and menu after `graph.meta.views` changed (done automatically when a graph is loaded). */
  updateViewsMenu() {
    if (this.closeViewMenu(), this.viewsButton?.remove(), this.viewsButton = null, !this.config.ui.views || !this.controlsEl || Se(this._graph.meta).length === 0) return;
    const e = document.createElement("button");
    e.type = "button", e.className = "gs-btn gs-views-btn", e.title = "Saved views of this graph", e.setAttribute("aria-label", "Saved views"), e.setAttribute("aria-haspopup", "menu"), e.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h3l2-3h8l2 3h3v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>', e.addEventListener("click", () => this.viewMenuEl ? this.closeViewMenu() : this.openViewMenu()), this.controlsEl.insertBefore(e, this.helpButton ?? null), this.viewsButton = e;
  }
  openViewMenu() {
    this.closeViewMenu(), this.closeHelp();
    const e = document.createElement("div");
    e.className = "gs-viewmenu gs-ui", e.setAttribute("role", "menu"), e.setAttribute("aria-label", "Saved views");
    const t = this._graph.meta.view;
    for (const s of Se(this._graph.meta)) {
      const i = s.start || Wt(s.view, t), n = document.createElement("button");
      n.type = "button", n.setAttribute("role", "menuitem"), n.textContent = (i ? "★ " : "") + s.label, n.title = s.start ? "Back to the start view of this graph" : i ? "Same as the start view of this graph" : `Go to ${s.label}`, n.addEventListener("click", () => {
        this.applySavedView(s.view, !0), this.closeViewMenu();
      }), e.appendChild(n);
    }
    this.root.appendChild(e), this.viewMenuEl = e, this.viewsButton?.setAttribute("aria-expanded", "true"), e.querySelector("button")?.focus();
  }
  closeViewMenu() {
    this.viewMenuEl?.remove(), this.viewMenuEl = null, this.viewsButton?.setAttribute("aria-expanded", "false");
  }
  // ------------------------------------------------------------------ keyboard camera control and fly mode
  /** Visible height of the view in world units at the point looked at. */
  visibleHeight() {
    return this.config.dimension === "2d" ? (this.ortho.top - this.ortho.bottom) / this.ortho.zoom : 2 * this.persp.position.distanceTo(this.controls.target) * Math.tan(x.MathUtils.degToRad(this.persp.fov) / 2);
  }
  /** Moves camera and target together along screen right (dx) and up (dy), in units of the visible height. */
  panBy(e, t) {
    const s = this.camera;
    s.updateMatrixWorld();
    const i = this.visibleHeight(), n = new x.Vector3().setFromMatrixColumn(s.matrixWorld, 0), r = new x.Vector3().setFromMatrixColumn(s.matrixWorld, 1), a = n.multiplyScalar(e * i).addScaledVector(r, t * i);
    s.position.add(a), this.controls.target.add(a), this.controls.update(), this.requestRender();
  }
  /** Turns the 3D view around the point looked at by the given angles (radians). */
  orbitBy(e, t, s) {
    const i = this.persp, n = this.controls.target.clone(), r = i.position.clone().sub(n), a = i.up.clone();
    if (this.orbit) {
      const l = new x.Spherical().setFromVector3(r);
      l.theta += e, l.phi = Math.min(Math.PI - 1e-3, Math.max(1e-3, l.phi + t)), r.setFromSpherical(l);
    } else {
      const l = new x.Vector3().crossVectors(r.clone().negate(), a).normalize(), c = new x.Quaternion().setFromAxisAngle(a.clone().normalize(), e).multiply(new x.Quaternion().setFromAxisAngle(l, t));
      r.applyQuaternion(c), a.applyQuaternion(c);
    }
    this.animatePose(n.clone().add(r), n, a, s ? 120 : 0);
  }
  /** Keys that move the camera while the pointer is over the view. Returns true when the key was used. */
  handleCameraKey(e) {
    if (!this.config.interaction.cameraKeys || !this.pointerInside || e.target?.matches?.("button, a, [contenteditable]") && e.code === "Space") return !1;
    const t = () => (e.preventDefault(), e.stopImmediatePropagation(), !0), s = this.config.dimension === "3d";
    if (e.ctrlKey || e.metaKey || e.altKey)
      return this.flyActive && (e.code === "ControlLeft" || e.code === "ControlRight") && this.flyKeys.add(e.code), !1;
    if (e.code === "Space")
      return this.flyActive || this.startFly(), t();
    if (this.flyActive) {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight")
        return this.flyKeys.add(e.code), !1;
      if (Je.has(e.code))
        return this.flyKeys.add(e.code), this.flyRaf || (this.flyRaf = requestAnimationFrame(this.tickFly)), t();
    }
    const i = e.repeat ? 0.02 : 0.12, n = x.MathUtils.degToRad(e.repeat ? 3 : 15);
    switch (e.code) {
      case "ArrowLeft":
      case "ArrowRight":
      case "ArrowUp":
      case "ArrowDown": {
        const r = e.code === "ArrowLeft" ? -1 : e.code === "ArrowRight" ? 1 : 0, a = e.code === "ArrowUp" ? 1 : e.code === "ArrowDown" ? -1 : 0;
        return e.shiftKey || !s ? this.panBy(r * i, a * i) : this.orbitBy(-r * n, -a * n, !e.repeat), t();
      }
      case "PageUp":
        return this.zoomBy(e.repeat ? 1.04 : 1.25), t();
      case "PageDown":
        return this.zoomBy(e.repeat ? 1 / 1.04 : 1 / 1.25), t();
      case "Period":
      case "NumpadDecimal": {
        const r = [...this.selNodes];
        return this.fit(r.length ? r : void 0), t();
      }
      default:
        return e.key === "+" || e.key === "=" || e.code === "NumpadAdd" ? (this.zoomBy(e.repeat ? 1.04 : 1.25), t()) : e.key === "-" || e.key === "_" || e.code === "NumpadSubtract" ? (this.zoomBy(e.repeat ? 1 / 1.04 : 1 / 1.25), t()) : !1;
    }
  }
  cameraKeyUp(e) {
    if (e.code === "Space" && this.flyActive) {
      this.stopFly();
      return;
    }
    this.flyKeys.delete(e.code);
  }
  startFly() {
    if (this.flyActive = !0, this.flyLast = 0, !this.flyHint) {
      const e = document.createElement("div");
      e.className = "gs-flyhint gs-ui", e.textContent = this.config.dimension === "3d" ? "Fly mode: W A S D move, Q down, E up, arrow keys look, Shift faster, Ctrl slower. Release Space to leave." : "Fly mode: W A S D pan, Q zoom out, E zoom in, Shift faster. Release Space to leave.", this.root.appendChild(e), this.flyHint = e;
    }
  }
  stopFly() {
    this.flyActive = !1, this.flyKeys.clear(), cancelAnimationFrame(this.flyRaf), this.flyRaf = 0, this.flyHint?.remove(), this.flyHint = null;
  }
  tickFly = (e) => {
    if (this.flyRaf = 0, !this.flyActive || this.disposed) return;
    if (![...this.flyKeys].some((p) => Je.has(p))) {
      this.flyLast = 0;
      return;
    }
    const s = Math.min(0.05, this.flyLast ? (e - this.flyLast) / 1e3 : 0.016);
    this.flyLast = e;
    const i = this.flyKeys, n = (i.has("ShiftLeft") || i.has("ShiftRight") ? 3 : 1) * (i.has("ControlLeft") || i.has("ControlRight") ? 0.25 : 1), r = (p, f) => (i.has(p) ? 1 : 0) - (i.has(f) ? 1 : 0), a = r("KeyW", "KeyS"), l = r("KeyD", "KeyA"), c = r("KeyE", "KeyQ"), d = r("ArrowLeft", "ArrowRight"), h = r("ArrowUp", "ArrowDown"), u = this.visibleHeight() * 0.9 * n * s;
    if (this.config.dimension === "2d") {
      if (this.panBy(l * u / this.visibleHeight(), a * u / this.visibleHeight()), c) {
        const p = this.config.camera;
        this.ortho.zoom = Math.min(p.zoomMax, Math.max(p.zoomMin, this.ortho.zoom * Math.pow(1.8, c * s * n))), this.ortho.updateProjectionMatrix(), this.controls.update(), this.requestRender();
      }
    } else {
      const p = this.persp, f = new x.Vector3();
      p.getWorldDirection(f);
      const m = p.up.clone().normalize(), w = new x.Vector3().crossVectors(f, m).normalize(), S = f.clone().multiplyScalar(a * u).addScaledVector(w, l * u).addScaledVector(m, c * u);
      if (p.position.add(S), this.controls.target.add(S), d || h) {
        const g = p.position.distanceTo(this.controls.target), b = f.clone();
        b.applyAxisAngle(m, d * 0.9 * s * n);
        const v = b.clone().applyAxisAngle(w, h * 0.9 * s * n);
        Math.abs(v.dot(m)) < 0.995 && b.copy(v), this.controls.target.copy(p.position).addScaledVector(b, g);
      }
      this.controls.update(), this.requestRender();
    }
    this.flyRaf = requestAnimationFrame(this.tickFly);
  };
  // ------------------------------------------------------------------ groups: legend, selection, visibility
  /** The node groups in order of first appearance; `name` is null for nodes without a group. */
  getGroups() {
    return this.groupList().map((e) => ({ name: e.key === G ? null : e.key, count: e.ids.length, color: e.color, visible: !this.hiddenGroups.has(e.key) }));
  }
  /** Selects all visible nodes of a group (null: nodes without a group). With `additive` the group is added or, if already selected, removed. */
  selectGroup(e, t = !1) {
    const s = e ?? G;
    if (this.searchActive = !1, this.hiddenGroups.has(s)) return;
    const i = this._graph.nodes.filter((a) => (a.group ?? G) === s).map((a) => a.id), n = new Set(this.selNodes), r = i.length > 0 && i.every((a) => n.has(a));
    if (t) {
      for (const a of i)
        r ? n.delete(a) : n.add(a);
      this.setSelection({ nodes: [...n] });
    } else r && n.size === i.length ? this.setSelection({}) : this.setSelection({ nodes: i });
  }
  setGroupVisible(e, t) {
    const s = e ?? G;
    t === this.hiddenGroups.has(s) && (t ? this.hiddenGroups.delete(s) : this.hiddenGroups.add(s), this.dirtyStructure = !0, this.requestRender(), this.events.emit("groupvisibility", { hidden: [...this.hiddenGroups].map((i) => i === G ? null : i) }));
  }
  groupList() {
    const e = this._graph, t = Ne(e), s = /* @__PURE__ */ new Map();
    for (const n of e.nodes) {
      const r = n.group ?? G;
      let a = s.get(r);
      a || (a = { key: r, name: n.group ?? "No group", ids: [], first: n }, s.set(r, a)), a.ids.push(n.id);
    }
    const i = [...s.values()];
    return i.sort((n, r) => (n.key === G ? 1 : 0) - (r.key === G ? 1 : 0)), i.map((n) => ({ key: n.key, name: n.name, ids: n.ids, color: Ie(n.first, this.config, t).color }));
  }
  updateLegend() {
    if (this.legendEl?.remove(), this.legendEl = null, this.legendRows = [], !this.config.ui.legend) return;
    const e = this.groupList();
    if (e.length < 2) return;
    const t = document.createElement("div");
    t.className = "gs-legend gs-ui";
    const s = document.createElement("button");
    s.type = "button", s.className = "gs-legend-head";
    const i = document.createElement("div");
    i.className = "gs-legend-list";
    const n = (r) => {
      this.legendCollapsed = r, i.hidden = r, s.textContent = `${r ? "▸" : "▾"} Groups (${e.length})`, s.setAttribute("aria-expanded", String(!r));
    };
    s.addEventListener("click", () => n(!this.legendCollapsed));
    for (const r of e) {
      const a = document.createElement("div");
      a.className = "gs-legend-item";
      const l = this.hiddenGroups.has(r.key), c = document.createElement("button");
      c.type = "button", c.className = "gs-legend-row" + (l ? " gs-off" : ""), c.title = l ? `${r.name} is hidden` : `Select ${r.name} (Shift+click adds)`;
      const d = document.createElement("i");
      d.style.background = r.color;
      const h = document.createElement("span");
      h.className = "gs-legend-name", h.textContent = r.name;
      const u = document.createElement("span");
      u.className = "gs-legend-count", u.textContent = String(r.ids.length), c.append(d, h, u), c.addEventListener("click", (S) => this.selectGroup(r.key === G ? null : r.key, S.shiftKey || S.ctrlKey || S.metaKey));
      const p = document.createElement("button");
      p.type = "button", p.className = "gs-legend-eye";
      const f = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z", m = "M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.6 7.6A17 17 0 002 12s4 7 10 7a9.4 9.4 0 004.4-1.1";
      p.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${l ? m : f}"/></svg>`;
      const w = l ? `Show ${r.name}` : `Hide ${r.name}`;
      p.title = w, p.setAttribute("aria-label", w), p.addEventListener("click", () => this.setGroupVisible(r.key === G ? null : r.key, l)), a.append(c, p), i.appendChild(a), this.legendRows.push({ key: r.key, ids: r.ids, row: c });
    }
    t.append(s, i), n(this.legendCollapsed), this.root.appendChild(t), this.legendEl = t, this.updateLegendSelection();
  }
  /** Marks the groups whose nodes are all selected. */
  updateLegendSelection() {
    for (const e of this.legendRows) {
      const t = !this.hiddenGroups.has(e.key) && e.ids.length > 0 && e.ids.every((s) => this.selNodes.has(s));
      e.row.classList.toggle("gs-on", t), e.row.setAttribute("aria-pressed", String(t));
    }
  }
  // ------------------------------------------------------------------ performance overlay and benchmark
  setStatsVisible(e) {
    this.setConfig({ ui: { stats: e } });
  }
  toggleStats() {
    this.setStatsVisible(!this.config.ui.stats);
  }
  buildStats() {
    if (window.clearInterval(this.statsTimer), this.statsEl?.remove(), this.statsEl = this.statsText = null, !this.config.ui.stats) return;
    const e = document.createElement("div");
    e.className = "gs-stats gs-ui";
    const t = document.createElement("pre"), s = document.createElement("button");
    s.type = "button", s.className = "gs-btn", s.textContent = "Run benchmark", s.title = "Moves the camera for a few seconds, first alone, then together with position updates every frame", s.addEventListener("click", () => {
      s.disabled = !0, this.benchText = "benchmark running ...", this.runBenchmark(4).then((i) => {
        const n = (r) => `${r.fps.toFixed(0)} fps (display capped), frame ${r.frameMsAvg.toFixed(1)} avg / ${r.frameMsP95.toFixed(1)} p95 / ${r.frameMsMax.toFixed(1)} max ms, CPU update ${r.updateMsAvg.toFixed(2)} + render ${r.renderMsAvg.toFixed(2)} ms`;
        this.benchText = `camera only:  ${n(i.camera)}
with updates: ${n(i.updates)}`, s.disabled = !1;
      });
    }), e.append(t, s), this.root.appendChild(e), this.statsEl = e, this.statsText = t, this.statsTimer = window.setInterval(() => this.renderStats(), 500), this.renderStats();
  }
  renderStats() {
    const e = this.statsText;
    if (!e) return;
    const t = this.perf, s = Math.min(t.n, 120);
    let i = 0, n = 0, r = 0;
    for (let u = 0; u < s; u++)
      i += t.update[u], n += t.render[u], r = Math.max(r, t.update[u] + t.render[u]);
    const a = performance.now(), l = t.stamps.length > 0 && a - t.stamps[t.stamps.length - 1] < 600, c = this.renderer.info;
    if (this.gpuName === null) {
      const u = this.renderer.getContext(), p = u.getExtension("WEBGL_debug_renderer_info");
      this.gpuName = p ? String(u.getParameter(p.UNMASKED_RENDERER_WEBGL)) : "unknown";
    }
    const d = (u) => u.toFixed(u < 10 ? 2 : 1), h = [
      l ? `${t.stamps.length} fps` : "idle (draws only when something changes)",
      `CPU per frame  ${d(s ? (i + n) / s : 0)} ms avg, ${d(r)} max`,
      `  update ${d(s ? i / s : 0)}   render ${d(s ? n / s : 0)}`,
      `draw calls ${c.render.calls}   triangles ${c.render.triangles.toLocaleString()}`,
      `nodes ${this.nodeInfo.size}   edges ${this.edgeInfo.size}   geometries ${c.memory.geometries}   textures ${c.memory.textures}`,
      `layout ${this.sim ? `running, step ${d(t.stepMs)} ms, alpha ${this.sim.alpha.toFixed(2)}` : "idle"}`,
      `last rebuild ${d(t.rebuildMs)} ms   last position update ${d(t.positionsMs)} ms`,
      `GPU ${this.gpuName}`
    ];
    this.benchText && h.push("", this.benchText), e.textContent = h.join(`
`);
  }
  /**
   * Moves the camera for `seconds` (half of it alone, half together with position updates every frame, which is what a
   * running layout costs) and reports frame times. The browser caps fps at the refresh rate; compare the CPU times.
   */
  async runBenchmark(e = 4) {
    if (this.benchmarking) throw new Error("A benchmark is already running");
    this.benchmarking = !0, this.stopLayout();
    const t = this.camera, s = { pos: t.position.clone(), zoom: this.ortho.zoom, target: this.controls.target.clone() };
    try {
      const i = await this.benchPhase(e * 1e3 / 2, !1), n = await this.benchPhase(e * 1e3 / 2, !0);
      return { camera: i, updates: n };
    } finally {
      t.position.copy(s.pos), this.ortho.zoom = s.zoom, this.ortho.updateProjectionMatrix(), this.controls.target.copy(s.target), this.controls.update(), this.benchmarking = !1, this.requestRender();
    }
  }
  benchPhase(e, t) {
    return new Promise((s) => {
      const i = [], n = [], r = [], a = this.ortho.zoom, l = performance.now();
      let c = 0, d = 0;
      const h = () => {
        const p = [...i].sort((w, S) => w - S), f = (w) => w.length ? w.reduce((S, g) => S + g, 0) / w.length : 0, m = f(i);
        s({
          frames: i.length,
          fps: m ? 1e3 / m : 0,
          frameMsAvg: m,
          frameMsP95: p.length ? p[Math.floor(p.length * 0.95)] : 0,
          frameMsMax: p.length ? p[p.length - 1] : 0,
          updateMsAvg: f(n),
          renderMsAvg: f(r)
        });
      }, u = (p) => {
        if (this.disposed) return h();
        if (c && i.push(p - c), c = p, d += 0.04, this.config.dimension === "2d")
          this.ortho.zoom = a * (1 + 0.15 * Math.sin(d)), this.ortho.updateProjectionMatrix();
        else {
          const m = this.tmpV.copy(this.persp.position).sub(this.controls.target);
          m.applyAxisAngle(Js, 0.02), this.persp.position.copy(this.controls.target).add(m);
        }
        this.dirtyLabels = !0, t && (this.dirtyPositions = !0), this.frame();
        const f = (this.perf.n - 1) % 120;
        n.push(this.perf.update[f]), r.push(this.perf.render[f]), performance.now() - l < e ? requestAnimationFrame(u) : h();
      };
      requestAnimationFrame(u);
    });
  }
  // ------------------------------------------------------------------ search and help
  /**
   * Finds nodes (see `search` in the configuration for the syntax) and, by default, selects them.
   * Returns the matches; terms shorter than `search.minChars` are ignored.
   */
  search(e, t = {}) {
    this.searchIndex || (this.searchIndex = new nt(this._graph));
    const s = this.searchIndex.search(e, { fields: this.config.search.fields, minChars: this.config.search.minChars });
    return (t.select ?? !0) && (s.ids.length || s.query.trim() !== "" && !s.tooShort ? (this.searchActive = !0, this.setSelection({ nodes: s.ids })) : this.searchActive && (this.searchActive = !1, this.setSelection({}))), t.fit && s.ids.length && this.fit(s.ids), this.events.emit("search", { query: e, ids: s.ids, tooShort: s.tooShort }), s;
  }
  /** Clears the search box and the selection it made. */
  clearSearch() {
    this.searchText = "", this.searchInput && (this.searchInput.value = ""), this.search(""), this.searchCount && (this.searchCount.textContent = "");
  }
  /** Puts the cursor into the search box (the editor binds this to Ctrl+F). */
  focusSearch() {
    this.searchInput?.focus(), this.searchInput?.select();
  }
  buildSearch() {
    if (this.searchEl?.remove(), this.searchEl = this.searchInput = this.searchCount = null, !this.config.ui.search) return;
    const e = document.createElement("div");
    e.className = "gs-search gs-ui", e.setAttribute("role", "search"), e.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
    const t = document.createElement("input");
    t.type = "text", t.placeholder = "Search…", t.setAttribute("aria-label", "Search nodes and groups"), t.title = "Find nodes while you type. group:Sales, tag:x, id:n1 search one field. Enter zooms to the matches, Esc clears.", t.autocomplete = "off", t.spellcheck = !1, t.value = this.searchText;
    const s = document.createElement("span");
    s.className = "gs-search-count", s.setAttribute("aria-live", "polite");
    const i = document.createElement("button");
    i.type = "button", i.className = "gs-search-clear", i.textContent = "×", i.title = "Clear search", i.setAttribute("aria-label", "Clear search");
    const n = (r) => {
      this.searchText = t.value;
      const a = this.search(t.value, { fit: r }), l = this.config.search.minChars;
      s.textContent = a.ids.length ? `${a.ids.length} found` : a.tooShort ? `${l}+ characters` : t.value.trim() ? "No match" : "", i.hidden = t.value === "";
    };
    t.addEventListener("input", () => n(!1)), t.addEventListener("keydown", (r) => {
      r.key === "Enter" ? (r.preventDefault(), n(this.config.search.fitOnEnter)) : r.key === "Escape" && (r.stopPropagation(), this.clearSearch(), i.hidden = !0, t.blur());
    }), i.addEventListener("click", () => {
      this.clearSearch(), i.hidden = !0, t.focus();
    }), i.hidden = t.value === "", e.append(t, s, i), this.root.appendChild(e), this.searchEl = e, this.searchInput = t, this.searchCount = s;
  }
  toggleHelp() {
    this.helpEl ? this.closeHelp() : this.openHelp();
  }
  openHelp() {
    this.closeHelp();
    const e = typeof navigator < "u" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), t = document.createElement("div");
    t.className = "gs-help gs-ui", t.setAttribute("role", "dialog"), t.setAttribute("aria-label", "Controls");
    const s = document.createElement("div");
    s.className = "gs-help-title", s.textContent = "Controls", t.appendChild(s);
    for (const i of Ut(this.config, e, { hasViews: Se(this._graph.meta).length > 0 })) {
      const n = document.createElement("div");
      n.className = "gs-help-row";
      const r = document.createElement("b");
      r.textContent = i.keys;
      const a = document.createElement("span");
      a.textContent = i.text, n.append(r, a), t.appendChild(n);
    }
    this.root.appendChild(t), this.helpEl = t, this.helpButton?.setAttribute("aria-expanded", "true");
  }
  closeHelp() {
    this.helpEl?.remove(), this.helpEl = null, this.helpButton?.setAttribute("aria-expanded", "false");
  }
  // ------------------------------------------------------------------ picking
  ndc = new x.Vector2();
  eventPoint(e) {
    const t = this.canvas.getBoundingClientRect();
    return { x: e.clientX - t.left, y: e.clientY - t.top };
  }
  /** World position of a screen point on the plane through `anchor` that faces the camera. */
  worldAt(e, t, s) {
    this.camera.updateMatrixWorld(), this.ndc.set(e / this.width * 2 - 1, -(t / this.height) * 2 + 1), this.raycaster.setFromCamera(this.ndc, this.camera);
    const i = this.camera.getWorldDirection(this.tmpV2);
    this.plane.setFromNormalAndCoplanarPoint(i, this.tmpV.set(s[0], s[1], s[2]));
    const n = this.raycaster.ray.intersectPlane(this.plane, this.tmpS);
    return n ? [n.x, n.y, n.z] : null;
  }
  pick(e, t) {
    this.camera.updateMatrixWorld();
    const s = this.config.dimension === "3d", i = this.tmpV;
    let n = null, r = 1 / 0;
    for (const [c, d] of this.nodeInfo) {
      const h = d.body.pos;
      if (i.set(h[0], h[1], h[2]).project(this.camera), i.z < -1 || i.z > 1) continue;
      const u = (i.x * 0.5 + 0.5) * this.width, p = (-i.y * 0.5 + 0.5) * this.height, f = this.pxPerUnitAt(h[0], h[1], h[2]), m = (e - u) / Math.max(d.body.hw * f, 4), w = (t - p) / Math.max(d.body.hh * f, 4);
      (d.body.ellipse || s ? m * m + w * w <= 1 : Math.abs(m) <= 1 && Math.abs(w) <= 1) && i.z <= r && (n = c, r = i.z);
    }
    if (n) return { kind: "node", id: n };
    if (this.edgeInfo.size > this.config.interaction.pickLimit) return { kind: null, id: null };
    let a = null, l = 6;
    for (const [c, d] of this.edgeInfo) {
      const h = d.path;
      if (h.length < 2) continue;
      let u = 0, p = 0;
      for (let f = 0; f < h.length; f++) {
        i.set(h[f][0], h[f][1], h[f][2]).project(this.camera);
        const m = (i.x * 0.5 + 0.5) * this.width, w = (-i.y * 0.5 + 0.5) * this.height;
        if (f > 0) {
          const S = vt(e, t, u, p, m, w);
          S < l && (l = S, a = c);
        }
        u = m, p = w;
      }
    }
    return a ? { kind: "edge", id: a } : { kind: null, id: null };
  }
  // ------------------------------------------------------------------ pointer interaction
  onWheel = () => {
    this.activeUntil = performance.now() + 700, this.requestRender();
  };
  onPointerDown = (e) => {
    if (cancelAnimationFrame(this.camAnimRaf), this.helpEl && !e.target.closest?.(".gs-help, .gs-help-btn") && this.closeHelp(), this.viewMenuEl && !e.target.closest?.(".gs-viewmenu, .gs-views-btn") && this.closeViewMenu(), e.target.closest?.(".gs-ui") || (this.pointerIsDown = !0, this.requestRender(), this.gizmoHovered(e)) || e.button !== 0) return;
    const t = this.eventPoint(e);
    this.lastPointer = t;
    const s = this.pick(t.x, t.y), i = e.shiftKey, n = this.config.interaction, r = s.kind === "node" && this.selNodes.has(s.id);
    if (this.down = { x: t.x, y: t.y, hit: s, additive: i, wasSelected: r, moved: !1, button: e.button }, this.hideTooltip(), s.kind === "node") {
      if (this.tool === "connect")
        this.drag = { type: "connect", from: s.id };
      else if (n.select && !r && (i && n.multiSelect ? this.selNodes.add(s.id) : (this.selNodes = /* @__PURE__ */ new Set([s.id]), this.selEdges.clear()), this.dirtyNodes = this.dirtyEdges = !0, this.events.emit("selection", this.getSelection()), this.requestRender()), n.dragNodes) {
        const a = this.selNodes.has(s.id) ? [...this.selNodes] : [s.id], l = this.nodeInfo.get(s.id).body.pos, c = this.worldAt(t.x, t.y, l);
        if (c) {
          const d = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map();
          for (const u of a) {
            const p = this.nodeInfo.get(u)?.body.pos;
            p && (d.set(u, [p[0] - c[0], p[1] - c[1], p[2] - c[2]]), h.set(u, [p[0], p[1], p[2]]));
          }
          this.drag = { type: "nodes", ids: a, primary: s.id, offsets: d, starts: h, anchor: [l[0], l[1], l[2]], px: t.x, py: t.y, moved: !1 };
        }
      }
    } else e.shiftKey && n.select && n.multiSelect && (this.drag = { type: "box", x0: t.x, y0: t.y });
    this.drag && (this.controls.enabled = !1, this.canvas.setPointerCapture(e.pointerId));
  };
  onPointerMove = (e) => {
    const t = this.eventPoint(e);
    this.lastPointer = t;
    const s = this.down;
    s && !s.moved && Math.hypot(t.x - s.x, t.y - s.y) > Qs && (s.moved = !0);
    const i = this.drag;
    if (!i) {
      !s && !(this.tc?.object && this.tc.axis) && this.scheduleHover(), this.moveTooltip(t);
      return;
    }
    if (i.type === "nodes") {
      if (!s?.moved) return;
      i.moved || (i.moved = !0, this.dragIds = i.ids, this.canvas.style.cursor = "grabbing", this.events.emit("nodedragstart", { ids: i.ids })), this.dragNodes(i, t);
    } else if (i.type === "connect") {
      this.updateRubber(i.from, t);
      const n = this.pick(t.x, t.y), r = n.kind === "node" ? n.id : null;
      r !== this.hoverNode && (this.hoverNode = r, this.dirtyNodes = !0, this.requestRender());
    } else if (s?.moved) {
      const n = Math.min(i.x0, t.x), r = Math.min(i.y0, t.y);
      this.boxEl.hidden = !1, Object.assign(this.boxEl.style, { left: `${n}px`, top: `${r}px`, width: `${Math.abs(t.x - i.x0)}px`, height: `${Math.abs(t.y - i.y0)}px` });
    }
  };
  onPointerUp = (e) => {
    this.pointerIsDown = !1, this.activeUntil = performance.now() + 1e3, this.requestRender();
    const t = this.down, s = this.drag;
    if (this.down = null, this.drag = null, this.controls.enabled = !0, this.canvas.hasPointerCapture?.(e.pointerId) && this.canvas.releasePointerCapture(e.pointerId), this.boxEl.hidden = !0, this.removeRubber(), this.setAxisGuide(null), this.canvas.style.cursor = this.tool === "connect" ? "crosshair" : "", s?.type === "nodes" && s.moved) {
      for (const n of s.ids) this.sim?.unpin(n, !!this._graph.getNode(n)?.pinned);
      this.dragIds = [], this.events.emit("nodedragend", { ids: s.ids });
      return;
    }
    if (!t || e.type === "pointercancel") return;
    const i = this.eventPoint(e);
    if (s?.type === "connect") {
      const n = this.pick(i.x, i.y);
      n.kind === "node" && this.events.emit("connect", { source: s.from, target: n.id });
      return;
    }
    if (s?.type === "box" && t.moved) {
      this.selectInBox(s.x0, s.y0, i.x, i.y, t.additive);
      return;
    }
    t.moved || this.handleClick(t.hit, t.additive, t.wasSelected, e);
  };
  handleClick(e, t, s, i) {
    const n = this.config.interaction, r = (l) => n.openLinks === "click" || n.openLinks === "ctrl-click" && l, a = i.ctrlKey || i.metaKey;
    if (e.kind === "node") {
      const l = this._graph.getNode(e.id);
      if (!l) return;
      n.select && s && (t ? this.selNodes.delete(e.id) : this.selNodes.size > 1 && (this.selNodes = /* @__PURE__ */ new Set([e.id])), this.dirtyNodes = this.dirtyEdges = !0, this.events.emit("selection", this.getSelection()), this.requestRender()), this.events.emit("nodeclick", { id: e.id, node: l, originalEvent: i }), r(a) && this.openLink("node", e.id);
    } else if (e.kind === "edge") {
      const l = this._graph.getEdge(e.id);
      if (!l) return;
      n.select && (t && n.multiSelect ? this.selEdges.delete(e.id) || this.selEdges.add(e.id) : (this.selNodes.clear(), this.selEdges = /* @__PURE__ */ new Set([e.id])), this.dirtyNodes = this.dirtyEdges = !0, this.events.emit("selection", this.getSelection()), this.requestRender()), this.events.emit("edgeclick", { id: e.id, edge: l, originalEvent: i }), r(a) && this.openLink("edge", e.id);
    } else {
      t || this.clearSelection();
      const l = this.eventPoint(i), c = this.worldAt(l.x, l.y, this.config.dimension === "3d" ? this.controls.target.toArray() : [0, 0, 0]) ?? [0, 0, 0];
      this.events.emit("backgroundclick", { position: c, originalEvent: i });
    }
  }
  onDblClick = (e) => {
    if (e.target.closest?.(".gs-ui")) return;
    const t = this.eventPoint(e), s = this.pick(t.x, t.y), i = this.config.interaction.openLinks === "dblclick";
    if (s.kind === "node") {
      const n = this._graph.getNode(s.id);
      n && this.events.emit("nodedblclick", { id: s.id, node: n, originalEvent: e }), i && this.openLink("node", s.id);
    } else if (s.kind === "edge")
      i && this.openLink("edge", s.id);
    else {
      const n = this.worldAt(t.x, t.y, this.config.dimension === "3d" ? this.controls.target.toArray() : [0, 0, 0]) ?? [0, 0, 0];
      this.events.emit("backgrounddblclick", { position: n, originalEvent: e });
    }
  };
  onPointerLeave = () => {
    this.pointerInside = !1, !this.drag && (this.hideTooltip(), (this.hoverNode || this.hoverEdge) && (this.hoverNode = this.hoverEdge = null, this.dirtyNodes = this.dirtyEdges = !0, this.events.emit("hover", { kind: null, id: null }), this.requestRender()));
  };
  /** Axes currently locked by the X / Y / Z keys (Z only exists in 3D). */
  activeAxes() {
    if (!this.config.interaction.axisLock) return [];
    const e = this.config.dimension === "3d";
    return [...this.axisKeys].filter((t) => e || t !== "z");
  }
  toScreen(e) {
    return this.camera.updateMatrixWorld(), this.tmpV.set(e[0], e[1], e[2]).project(this.camera), { x: (this.tmpV.x * 0.5 + 0.5) * this.width, y: (-this.tmpV.y * 0.5 + 0.5) * this.height };
  }
  /**
   * Moves the dragged nodes. Without axis keys they follow the pointer. With one held key (X, Y or Z) they move only
   * along that axis, measured by projecting the pointer motion onto the axis as it appears on screen. With two keys they
   * move within that plane.
   */
  dragNodes(e, t) {
    const s = this.config.dimension === "3d", i = this.activeAxes(), n = [];
    let r = null;
    if (i.length === 1) {
      const a = i[0], l = e.starts.get(e.primary);
      if (!l) return;
      const c = [0, 0, 0];
      c[Ze[a]] = 1;
      const d = 10, h = this.toScreen(l), u = this.toScreen([l[0] + c[0] * d, l[1] + c[1] * d, l[2] + c[2] * d]), p = u.x - h.x, f = u.y - h.y, m = p * p + f * f, w = m > 1e-6 ? ((t.x - e.px) * p + (t.y - e.py) * f) / m * d : 0;
      for (const S of e.ids) {
        const g = e.starts.get(S), b = this._graph.getNode(S);
        !g || !b || n.push([S, [g[0] + c[0] * w, g[1] + c[1] * w, s ? g[2] + c[2] * w : b.z ?? 0]]);
      }
      r = { origin: l, axis: a };
    } else {
      const a = this.worldAt(t.x, t.y, e.anchor);
      if (!a) return;
      const l = i.length === 0;
      for (const c of e.ids) {
        const d = e.offsets.get(c), h = e.starts.get(c), u = this._graph.getNode(c);
        if (!d || !h || !u) continue;
        const p = (f, m) => l || i.includes(m) ? a[f] + d[f] : h[f];
        n.push([c, [p(0, "x"), p(1, "y"), s ? p(2, "z") : u.z ?? 0]]);
      }
    }
    this.setAxisGuide(r), this._graph.setPositions(n);
  }
  setAxisGuide(e) {
    if (!e) {
      if (!this.guide) return;
      this.scene.remove(this.guide), this.guide.geometry.dispose(), this.guide.material.dispose(), this.guide = null, this.requestRender();
      return;
    }
    if (!this.guide) {
      const r = new x.BufferGeometry();
      r.setAttribute("position", new x.BufferAttribute(new Float32Array(6), 3)), this.guide = new x.Line(r, new x.LineBasicMaterial({ color: this.color(et[e.axis]), depthTest: !1, transparent: !0, opacity: 0.8 })), this.guide.renderOrder = 19, this.guide.frustumCulled = !1, this.scene.add(this.guide);
    }
    this.guide.material.color.copy(this.color(et[e.axis]));
    const t = this.guide.geometry.getAttribute("position"), s = Ze[e.axis], i = [e.origin[0], e.origin[1], e.origin[2]], n = [e.origin[0], e.origin[1], e.origin[2]];
    i[s] -= 5e4, n[s] += 5e4, t.setXYZ(0, i[0], i[1], i[2]), t.setXYZ(1, n[0], n[1], n[2]), t.needsUpdate = !0, this.requestRender();
  }
  onKeyDown = (e) => {
    this.setSnap(e.ctrlKey || e.metaKey);
    const t = !!e.target?.matches?.("input, textarea, select");
    if (e.key === "Escape" && this.helpEl && this.closeHelp(), e.key === "Escape" && this.silentSim && this.stopLayout(!1), e.key === "Escape" && this.viewMenuEl && this.closeViewMenu(), !t && this.handleCameraKey(e) || (e.key === "?" && this.pointerInside && !t && this.config.ui.help && (e.preventDefault(), this.toggleHelp()), e.key === "Escape" && this.container.classList.contains("gs-pseudo-fullscreen") && this.toggleFullscreen(!1), e.ctrlKey || e.metaKey || e.altKey) || e.target?.matches?.("input, textarea, select")) return;
    const i = e.key.toLowerCase();
    (i === "x" || i === "y" || i === "z") && !this.axisKeys.has(i) && (this.axisKeys.add(i), this.refreshAxisDrag());
  };
  onKeyUp = (e) => {
    this.setSnap(e.ctrlKey || e.metaKey), this.cameraKeyUp(e);
    const t = e.key.toLowerCase();
    (t === "x" || t === "y" || t === "z") && this.axisKeys.delete(t) && this.refreshAxisDrag();
  };
  onBlur = () => {
    this.stopFly(), this.axisKeys.size && (this.axisKeys.clear(), this.refreshAxisDrag());
  };
  /** Re-applies the running node drag after a key press or release so the constraint takes effect immediately. */
  refreshAxisDrag() {
    const e = this.drag;
    e?.type === "nodes" && e.moved && this.dragNodes(e, this.lastPointer);
  }
  selectInBox(e, t, s, i, n) {
    this.camera.updateMatrixWorld();
    const r = Math.min(e, s), a = Math.max(e, s), l = Math.min(t, i), c = Math.max(t, i), d = n ? new Set(this.selNodes) : /* @__PURE__ */ new Set();
    for (const [h, u] of this.nodeInfo) {
      const p = u.body.pos;
      this.tmpV.set(p[0], p[1], p[2]).project(this.camera);
      const f = (this.tmpV.x * 0.5 + 0.5) * this.width, m = (-this.tmpV.y * 0.5 + 0.5) * this.height;
      this.tmpV.z >= -1 && this.tmpV.z <= 1 && f >= r && f <= a && m >= l && m <= c && d.add(h);
    }
    this.setSelection({ nodes: [...d] });
  }
  scheduleHover() {
    !this.config.interaction.hover || this.hoverRaf || (this.hoverRaf = requestAnimationFrame(() => {
      this.hoverRaf = 0, this.updateHover();
    }));
  }
  updateHover() {
    if (this.drag || this.disposed) return;
    const e = this.pick(this.lastPointer.x, this.lastPointer.y), t = e.kind === "node" ? e.id : null, s = e.kind === "edge" ? e.id : null;
    t !== this.hoverNode && (this.dirtyNodes = !0), s !== this.hoverEdge && (this.dirtyEdges = !0), (t !== this.hoverNode || s !== this.hoverEdge) && (this.hoverNode = t, this.hoverEdge = s, this.events.emit("hover", { kind: e.kind, id: e.id }), this.showTooltip(e), this.requestRender());
    const i = e.kind === "node" ? this._graph.getNode(e.id) : e.kind === "edge" ? this._graph.getEdge(e.id) : void 0;
    this.canvas.style.cursor = this.tool === "connect" ? "crosshair" : i?.url ? "pointer" : "";
  }
  // ------------------------------------------------------------------ tooltip, rubber band, link panel
  hideTooltip() {
    this.tooltipEl.hidden = !0;
  }
  showTooltip(e) {
    const t = this.tooltipEl;
    if (!this.config.interaction.tooltip || e.kind === null) {
      t.hidden = !0;
      return;
    }
    t.replaceChildren();
    const s = (n, r) => {
      const a = document.createElement("div");
      r && (a.className = r), a.textContent = n, t.appendChild(a);
    }, i = this._graph;
    if (e.kind === "node") {
      const n = i.getNode(e.id);
      if (!n) return;
      s(n.label || n.id, "gs-tt-title"), n.sublabel && s(n.sublabel, "gs-tt-muted"), n.group && s(n.group, "gs-tt-muted"), n.url && s(n.url, "gs-tt-muted");
      const r = this.linkHint(n.url);
      r && s(r, "gs-tt-hint");
      for (const [a, l] of Object.entries(n.props ?? {})) s(`${a}: ${l}`, "gs-tt-muted");
    } else {
      const n = i.getEdge(e.id);
      if (!n) return;
      const r = (l) => i.getNode(l)?.label ?? l;
      s(`${r(n.source)} ${i.isDirected(n) ? "→" : "—"} ${r(n.target)}`, "gs-tt-title"), s(`weight ${i.weightOf(n)}`, "gs-tt-muted"), n.label && s(n.label), n.url && s(n.url, "gs-tt-muted");
      const a = this.linkHint(n.url);
      a && s(a, "gs-tt-hint");
    }
    t.hidden = !1, this.moveTooltip(this.lastPointer);
  }
  moveTooltip(e) {
    const t = this.tooltipEl;
    if (t.hidden) return;
    const s = 14;
    let i = e.x + s, n = e.y + s;
    i + t.offsetWidth > this.width && (i = Math.max(0, e.x - t.offsetWidth - s)), n + t.offsetHeight > this.height && (n = Math.max(0, e.y - t.offsetHeight - s)), t.style.left = `${i}px`, t.style.top = `${n}px`;
  }
  updateRubber(e, t) {
    const s = this.nodeInfo.get(e);
    if (!s) return;
    const i = this.worldAt(t.x, t.y, s.body.pos) ?? s.body.pos;
    if (!this.rubber) {
      const r = new x.BufferGeometry();
      r.setAttribute("position", new x.BufferAttribute(new Float32Array(6), 3));
      const a = new x.LineBasicMaterial({ color: this.color(this.config.selection.color), depthTest: !1, transparent: !0 });
      this.rubber = new x.Line(r, a), this.rubber.renderOrder = 20, this.rubber.frustumCulled = !1, this.scene.add(this.rubber);
    }
    const n = this.rubber.geometry.getAttribute("position");
    n.setXYZ(0, s.body.pos[0], s.body.pos[1], s.body.pos[2]), n.setXYZ(1, i[0], i[1], i[2]), n.needsUpdate = !0, this.requestRender();
  }
  removeRubber() {
    this.rubber && (this.scene.remove(this.rubber), this.rubber.geometry.dispose(), this.rubber.material.dispose(), this.rubber = null, this.requestRender());
  }
  openPanel(e, t) {
    this.closePanel();
    const s = document.createElement("div");
    s.className = "gs-panel gs-ui";
    const i = document.createElement("div");
    i.className = "gs-panel-head";
    const n = document.createElement("span");
    n.className = "gs-panel-title", n.textContent = t;
    const r = document.createElement("button");
    r.type = "button", r.className = "gs-btn", r.textContent = "×", r.title = "Close", r.setAttribute("aria-label", "Close panel"), r.addEventListener("click", () => this.closePanel()), i.append(n, r);
    const a = document.createElement("iframe");
    a.setAttribute("sandbox", this.config.links.panelSandbox), a.title = t, a.src = e, s.append(i, a), this.root.appendChild(s), this.panelEl = s;
  }
}
const vi = "0.1.0";
export {
  $e as CONFIG_DOCS,
  ee as DEFAULT_CONFIG,
  Mt as DEFAULT_LAYOUT_OPTIONS,
  At as DEFAULT_WEIGHT,
  st as Emitter,
  Is as FORMATS,
  kt as ForceSimulation,
  ve as Graph,
  xi as GraphView,
  yi as LAYOUT_NAMES,
  xe as NODE_SHAPES,
  nt as NodeSearchIndex,
  Ne as buildGroupIndex,
  Vs as circleLayout,
  Bs as computeLayout,
  ui as configToJsonc,
  me as createConfig,
  Ks as defaultCss,
  ri as defineConfig,
  rt as describeLinkGesture,
  ot as describeUnknownKeys,
  Ts as detectFormat,
  dt as diffConfig,
  fe as estimateTextBox,
  Rt as findInvalidValues,
  Zt as findUnknownKeys,
  Xt as findViewByUrlName,
  _t as framedHalfHeight,
  ci as generateClustered,
  hi as generateMixedNetwork,
  wi as geometry,
  Gs as gridLayout,
  Ut as helpLines,
  li as hexToRgb,
  Ws as injectStyles,
  Rs as layeredLayout,
  te as mergeConfig,
  fi as minimalUserConfig,
  Ps as nodeBoxes,
  di as normalizeColor,
  is as parseCsv,
  ls as parseDot,
  fs as parseGml,
  mi as parseGraph,
  ks as parseGraphML,
  $s as parseJson,
  pi as parseJsonc,
  Kt as parseNamedViews,
  Ht as parseQuery,
  at as parseSavedView,
  Ye as placeNewNodes,
  js as randomLayout,
  ni as registerTheme,
  es as resolveEdgeStyle,
  Ie as resolveNodeStyle,
  ne as resolveUrl,
  qt as rgbToHex,
  ye as roundSavedView,
  Wt as sameSavedView,
  Pt as sanitizeConfig,
  ai as searchNodes,
  os as serializeCsv,
  cs as serializeDot,
  gs as serializeGml,
  bi as serializeGraph,
  Ss as serializeGraphML,
  Ns as serializeJson,
  Hs as sphereLayout,
  Qt as stripJsonComments,
  Le as suggest,
  De as themes,
  Us as treeLayout,
  gi as undocumentedConfigPaths,
  vi as version,
  Se as viewMenuEntries,
  qe as viewSlug
};
//# sourceMappingURL=graphscape.js.map
