import { names, chosen, review, bootstrapCSV, logsCSV } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  ns = "http://www.w3.org/2000/svg";
let index,
  group,
  row,
  serial = 0,
  timer = null,
  visiblePoints = 64,
  ready = false,
  initEpoch = 0,
  clearedNote = null;
const cache = new Map();
const fixed = (v) =>
  Number.isFinite(v) ? Number(v).toFixed(5) : "Unavailable";
function node(tag, attrs = {}, text) {
  const n = document.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
}
function svgStart(svg, title, description, w, h) {
  svg.replaceChildren(node("title", {}, title), node("desc", {}, description));
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("aria-label", `${title}. ${description}`);
}
async function verified(file, expected) {
  const response = await fetch(file, { cache: "no-cache" });
  if (!response.ok) throw Error(`Evidence request returned ${response.status}`);
  const body = await response.arrayBuffer();
  if (expected) {
    const digest = await crypto.subtle.digest("SHA-256", body),
      actual = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    if (actual !== expected) throw Error("Saved evidence hash does not match");
  }
  return JSON.parse(new TextDecoder().decode(body));
}
function lock(yes) {
  for (const e of document.querySelectorAll(
    ".workspace select,.workspace button,.workspace input,.workspace textarea",
  ))
    e.disabled = yes;
}
function fail(error) {
  ready = false;
  row = null;
  stop();
  lock(true);
  $("review").hidden = true;
  $("retry").hidden = false;
  $("loading").textContent =
    `Could not verify the evidence: ${error.message}. Review controls are unavailable until it loads.`;
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  $("play").textContent = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "Next bootstrap point"
    : "Reveal 64 resamples";
}
async function load() {
  const token = ++serial;
  ready = false;
  row = null;
  stop();
  lock(true);
  $("review").hidden = true;
  $("retry").hidden = true;
  $("loading").textContent = "Loading and verifying saved records…";
  try {
    const meta = index.groups.find(
      (g) =>
        g.model === Number($("model").value) &&
        g.n === Number($("n").value) &&
        g.overlap === Number($("overlap").value),
    );
    if (!cache.has(meta.file))
      cache.set(meta.file, await verified(meta.file, meta.sha256));
    if (token !== serial) return;
    group = cache.get(meta.file);
    ready = true;
    lock(false);
    $("review").hidden = false;
    $("loading").textContent = "Saved dataset and bootstrap records verified.";
    render();
  } catch (error) {
    if (token === serial) fail(error);
  }
}
function makeCell(tr, tag, value) {
  const e = document.createElement(tag);
  if (tag === "th") e.scope = "row";
  e.textContent = value;
  tr.append(e);
}
function tableRows(body, rows) {
  body.replaceChildren();
  for (const values of rows) {
    const tr = document.createElement("tr");
    values.forEach((v, i) => makeCell(tr, i ? "td" : "th", v));
    body.append(tr);
  }
}
function renderOverall() {
  const target = $("overall");
  target.replaceChildren();
  const mse = index.summary.overall.mse,
    max = Math.max(...Object.values(mse));
  for (const [m, name] of Object.entries(names)) {
    const line = document.createElement("div");
    line.className = "bar-row";
    const label = document.createElement("div");
    label.className = "bar-label";
    const title = document.createElement("span"),
      value = document.createElement("span");
    title.textContent = name;
    value.textContent = fixed(mse[m]);
    label.append(title, value);
    const track = document.createElement("div"),
      bar = document.createElement("div");
    track.className = "bar-track";
    bar.className = "bar-fill";
    bar.style.width = `${(mse[m] / max) * 100}%`;
    track.append(bar);
    line.append(label, track);
    target.append(line);
  }
  renderStrata();
}
function renderStrata() {
  if (!index) return;
  const key = $("stratum").value,
    groups =
      key === "overall"
        ? { "All 256": index.summary.overall }
        : index.summary.strata[key];
  tableRows(
    $("strata-rows"),
    Object.entries(groups).map(([label, s]) => [
      label,
      ...Object.keys(names).map((k) => fixed(s.mse[k])),
    ]),
  );
}
function estimatePlot(result) {
  const svg = $("estimate-plot"),
    w = Math.max(250, svg.clientWidth - 2),
    h = 215,
    left = w < 400 ? 82 : 115,
    right = w - 35;
  const vals = [row.truth, ...row.scores, result.score].filter(Number.isFinite),
    lo = Math.min(0, ...vals),
    hi = Math.max(1, ...vals),
    x = (v) => left + ((v - lo) / (hi - lo)) * (right - left);
  svgStart(
    svg,
    "Policy estimates and known authored truth",
    `Original IS ${fixed(row.scores[0])}; WIS ${fixed(row.scores[1])}; selected ${fixed(result.score)}; truth ${fixed(row.truth)}.`,
    w,
    h,
  );
  for (const [t, label] of [
    [lo, fixed(lo)],
    [hi, fixed(hi)],
  ])
    svg.append(
      node(
        "text",
        { x: x(t), y: 202, "text-anchor": t === lo ? "start" : "end" },
        label,
      ),
    );
  svg.append(
    node("line", {
      x1: x(row.truth),
      x2: x(row.truth),
      y1: 22,
      y2: 178,
      stroke: "#925815",
      "stroke-width": 2,
      "stroke-dasharray": "5 4",
    }),
  );
  [
    ["IS", row.scores[0], "#315c83"],
    ["WIS", row.scores[1], "#315c83"],
    ["Selected", result.score, "#713650"],
  ].forEach(([label, v, color], i) => {
    const y = 47 + i * 51;
    svg.append(
      node("text", { x: 12, y: y + 5 }, label),
      node("line", { x1: left, x2: right, y1: y, y2: y, stroke: "#d6ccc6" }),
    );
    if (Number.isFinite(v))
      svg.append(node("circle", { cx: x(v), cy: y, r: 6, fill: color }));
  });
  svg.append(
    node(
      "text",
      { x: right, y: 19, "text-anchor": "end", fill: "#925815" },
      "Dashed: known truth",
    ),
  );
}
function cloud() {
  if (!row) return;
  const svg = $("cloud"),
    w = Math.max(250, svg.clientWidth - 2),
    left = 58,
    right = w - 24,
    top = 25,
    bottom = top + right - left,
    h = bottom + 58;
  const a = row.bootstrap_scores[0],
    b = row.bootstrap_scores[1],
    low = Math.min(row.truth, ...a, ...b),
    high = Math.max(row.truth, ...a, ...b),
    pad = Math.max((high - low) * 0.08, 0.02),
    lo = low - pad,
    hi = high + pad,
    x = (v) => left + ((v - lo) / (hi - lo)) * (right - left),
    y = (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  svgStart(
    svg,
    "Shared bootstrap estimate pairs",
    `${visiblePoints} of 64 saved bootstrap pairs displayed. Horizontal IS; vertical WIS. Crossed dashed lines mark known authored truth ${fixed(row.truth)}.`,
    w,
    h,
  );
  for (const v of [lo, (lo + hi) / 2, hi]) {
    svg.append(
      node(
        "text",
        { x: x(v), y: bottom + 23, "text-anchor": "middle" },
        v.toFixed(2),
      ),
      node(
        "text",
        { x: left - 8, y: y(v) + 5, "text-anchor": "end" },
        v.toFixed(2),
      ),
    );
  }
  svg.append(
    node("line", {
      x1: left,
      x2: right,
      y1: bottom,
      y2: bottom,
      stroke: "#302a32",
    }),
    node("line", {
      x1: left,
      x2: left,
      y1: top,
      y2: bottom,
      stroke: "#302a32",
    }),
    node("line", {
      x1: x(row.truth),
      x2: x(row.truth),
      y1: top,
      y2: bottom,
      stroke: "#925815",
      "stroke-dasharray": "5 4",
    }),
    node("line", {
      x1: left,
      x2: right,
      y1: y(row.truth),
      y2: y(row.truth),
      stroke: "#925815",
      "stroke-dasharray": "5 4",
    }),
  );
  for (let i = 0; i < visiblePoints; i++)
    svg.append(
      node("circle", {
        cx: x(a[i]),
        cy: y(b[i]),
        r: 3.5,
        fill: "#315c83",
        opacity: 0.6,
      }),
    );
  svg.append(
    node(
      "text",
      { x: (left + right) / 2, y: h - 8, "text-anchor": "middle" },
      "Importance sampling (IS)",
    ),
    node("text", { x: 15, y: 16 }, "WIS"),
  );
  $("cloud-progress").textContent =
    `${visiblePoints} of 64 shared resamples. Dashed cross: known truth.`;
}
function render() {
  if (!ready || !group) return;
  stop();
  row = group[Number($("seed").value)];
  visiblePoints = 64;
  const method = $("method").value,
    probe = $("probe").value,
    result = chosen(row, method, probe);
  $("probe").disabled = method !== "native";
  $("undo-note").disabled = clearedNote === null;
  $("identity").textContent =
    `Dataset ${row.id + 1}/256 · model ${row.model + 1} · n=${row.n} · overlap ${row.overlap} · seed ${row.seed}`;
  $("estimate").textContent = fixed(result.score);
  $("truth").textContent = fixed(row.truth);
  $("error").textContent = result.error
    ? "Unavailable"
    : fixed((result.score - row.truth) ** 2);
  $("comparison").textContent = result.error
    ? `Original solver returned an error: ${result.error}`
    : `${names[method]}${method === "native" && probe !== "base" ? " · " + $("probe").selectedOptions[0].textContent : ""}. The bounded candidate tied the original estimate for this dataset.`;
  estimatePlot(result);
  $("weights").replaceChildren();
  const labels =
    result.weights?.length === 3 ? ["IS", "WIS", "Extra row"] : ["IS", "WIS"];
  for (let i = 0; i < (result.weights?.length || 0); i++) {
    const weight = result.weights[i],
      line = document.createElement("div"),
      label = document.createElement("span"),
      track = document.createElement("div"),
      bar = document.createElement("div"),
      value = document.createElement("span");
    line.className = "weight-line";
    label.textContent = labels[i];
    track.className = "weight-track";
    bar.className = "weight-fill";
    bar.style.left = `${(Math.min(0, weight) / 3) * 100 + 100 / 3}%`;
    bar.style.width = `${(Math.abs(weight) / 3) * 100}%`;
    value.textContent = weight.toFixed(4);
    track.append(bar);
    line.append(label, track, value);
    $("weights").append(line);
  }
  $("weight-note").textContent = result.weights
    ? `Weights sum to ${result.weights.reduce((a, b) => a + b, 0).toFixed(8)}. L1 norm ${result.weights.reduce((a, b) => a + Math.abs(b), 0).toFixed(5)}. Negative weights extrapolate; they are not negative probabilities.`
    : "No finite weights available.";
  tableRows(
    $("method-rows"),
    Object.entries(names).map(([key, name]) => [
      name,
      fixed(row[key].score),
      fixed((row[key].score - row.truth) ** 2),
      fixed(row[key].weights?.[0]),
      fixed(row[key].weights?.[1]),
    ]),
  );
  tableRows(
    $("probe-rows"),
    Object.entries(row.probes).map(([name, p]) => [
      name,
      p.error || fixed(p.score),
      p.error ? "Unavailable" : (p.score - row.native.score).toExponential(4),
      p.error
        ? "Unavailable"
        : fixed(p.weights.reduce((a, b) => a + Math.abs(b), 0)),
    ]),
  );
  $("matrix").textContent =
    `Bootstrap error matrix: [[${row.matrix[0].map(fixed).join(", ")}], [${row.matrix[1].map(fixed).join(", ")}]]. Each row is centred at its own full-dataset score.`;
  tableRows(
    $("bootstrap-rows"),
    row.bootstrap_scores[0].map((v, i) => [
      i + 1,
      String(v),
      String(row.bootstrap_scores[1][i]),
    ]),
  );
  manual();
  cloud();
  syncLink();
}
function manual() {
  if (!ready || !row) return;
  const a = Number($("manual").value),
    s = chosen(row, "manual", "base", a);
  $("manual-value").textContent = a.toFixed(2);
  $("manual").setAttribute(
    "aria-valuetext",
    `${a.toFixed(2)} IS weight; ${(1 - a).toFixed(2)} WIS weight`,
  );
  $("manual-result").textContent =
    `Manual estimate ${fixed(s.score)}; squared error ${fixed((s.score - row.truth) ** 2)}. WIS weight ${(1 - a).toFixed(2)}.`;
  syncLink();
}
function download(name, body, type) {
  if (!ready || !row) return;
  const url = URL.createObjectURL(new Blob([body], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
for (const id of ["model", "n", "overlap"])
  $(id).addEventListener("change", load);
for (const id of ["seed", "method", "probe"])
  $(id).addEventListener("change", render);
$("manual").addEventListener("input", manual);
$("stratum").addEventListener("change", renderStrata);
for (const [id, delta] of [
  ["previous", -1],
  ["next", 1],
])
  $(id).addEventListener("click", () => {
    $("seed").value = String((Number($("seed").value) + delta + 16) % 16);
    render();
  });
$("play").addEventListener("click", () => {
  if (!ready || !row) return;
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    visiblePoints = visiblePoints === 64 ? 1 : visiblePoints + 1;
    cloud();
    return;
  }
  visiblePoints = 0;
  cloud();
  $("play").textContent = "Pause resample reveal";
  timer = setInterval(() => {
    visiblePoints++;
    cloud();
    if (visiblePoints === 64) stop();
  }, 45);
});
$("step").addEventListener("click", () => {
  if (!ready || !row) return;
  stop();
  visiblePoints = visiblePoints === 64 ? 1 : visiblePoints + 1;
  cloud();
});
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", stop);
$("note").addEventListener("focus", stop);
$("manual").addEventListener("focus", stop);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver(
  (entries) => {
    if (!entries[0].isIntersecting) stop();
  },
  { threshold: 0 },
).observe($("cloud"));
try {
  $("note").value = localStorage.getItem("estimate-room-note") || "";
} catch {
  $("note-status").textContent =
    "Device storage unavailable; downloads still include your note.";
}
function saveNote() {
  try {
    localStorage.setItem("estimate-room-note", $("note").value);
    $("note-status").textContent = "Note saved on this device.";
  } catch {
    $("note-status").textContent =
      "Device storage is unavailable. This tab retains the note; download your review before closing it.";
  }
}
$("note").addEventListener("input", saveNote);
$("clear-note").addEventListener("click", () => {
  if (!ready) return;
  clearedNote = $("note").value;
  $("note").value = "";
  $("undo-note").disabled = false;
  saveNote();
  $("note").focus();
});
$("undo-note").addEventListener("click", () => {
  if (!ready || clearedNote === null) return;
  $("note").value = clearedNote;
  clearedNote = null;
  $("undo-note").disabled = true;
  saveNote();
  $("note").focus();
});
function syncLink() {
  if (!ready || !row) return;
  const q = new URLSearchParams();
  for (const id of [
    "model",
    "n",
    "overlap",
    "seed",
    "method",
    "probe",
    "manual",
  ])
    q.set(id, $(id).value);
  history.replaceState(null, "", location.pathname + "?" + q + location.hash);
}
function reviewRecord() {
  if (!ready || !row) return null;
  const method = $("method").value;
  const probe = method === "native" ? $("probe").value : "base";
  const a = Number($("manual").value);
  return {
    ...review(row, method, probe, a, $("note").value),
    manual_calculation: {
      ...chosen(row, "manual", "base", a),
      scope:
        "User calculation on saved scores, separate from the selected saved method and the registered study.",
    },
    displayed_bootstrap_points: visiblePoints,
    review_url: location.href,
  };
}
$("download").addEventListener("click", () =>
  download(
    "estimate-room-review.json",
    JSON.stringify(reviewRecord(), null, 2) + "\n",
    "application/json",
  ),
);
$("bootstrap-download").addEventListener(
  "click",
  () =>
    ready &&
    row &&
    download("estimate-room-bootstrap.csv", bootstrapCSV(row), "text/csv"),
);
$("logs-download").addEventListener(
  "click",
  () =>
    ready &&
    row &&
    download("estimate-room-logs.csv", logsCSV(row), "text/csv"),
);
async function init() {
  const token = ++initEpoch;
  ready = false;
  row = null;
  ++serial;
  lock(true);
  try {
    const pin = await verified("index-pin.json");
    const nextIndex = await verified("index.json", pin.sha256);
    if (token !== initEpoch) return;
    index = nextIndex;
    $("seed").replaceChildren();
    $("method").replaceChildren();
    for (let i = 0; i < 16; i++) {
      const o = document.createElement("option");
      o.value = i;
      o.textContent = `Seed ${i}`;
      $("seed").append(o);
    }
    for (const [k, v] of Object.entries(names)) {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = v;
      $("method").append(o);
    }
    const q = new URLSearchParams(location.search);
    for (const id of ["model", "n", "overlap", "seed", "method", "probe"]) {
      const e = $(id),
        value = q.get(id);
      if ([...e.options].some((o) => o.value === value)) e.value = value;
    }
    const manualWeight = Number(q.get("manual"));
    if (
      q.has("manual") &&
      Number.isFinite(manualWeight) &&
      manualWeight >= -1 &&
      manualWeight <= 2
    )
      $("manual").value = String(manualWeight);
    renderOverall();
    await load();
  } catch (error) {
    if (token === initEpoch) fail(error);
  }
}
$("retry").addEventListener("click", async () => {
  await (index ? load() : init());
  if (ready) $("identity").focus();
});
window.addEventListener("resize", () => {
  if (ready && row) {
    estimatePlot(chosen(row, $("method").value, $("probe").value));
    cloud();
  }
});
init();
