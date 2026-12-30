const canvas = document.getElementById("graph");
const ctx = canvas.getContext("2d");

const state = {
  curve: "parabola", a: 2.0, b: 1.5, h: 0.0, k: 0.0, e: 1.0, t: 1.0,
  grid: true, foci: true, tangent: true, normal: true, aux: false,
  scale: 38, panX: 0, panY: 0
};

let isDragging = false, dragStartX = 0, dragStartY = 0;

function syncURL() {
  const params = new URLSearchParams();
  params.set("c", state.curve);
  params.set("a", state.a.toFixed(2));
  if (state.curve === "ellipse" || state.curve === "hyperbola") {
    params.set("b", state.b.toFixed(2));
  }
  if (state.h !== 0) params.set("h", state.h.toFixed(2));
  if (state.k !== 0) params.set("k", state.k.toFixed(2));
  params.set("t", state.t.toFixed(2));
  params.set("f", state.foci ? "1" : "0");
  params.set("tan", state.tangent ? "1" : "0");
  params.set("n", state.normal ? "1" : "0");
  params.set("aux", state.aux ? "1" : "0");
  window.history.replaceState(null, "", window.location.pathname + "?" + params.toString());
}

function loadFromURL() {
  const params = new URLSearchParams(window.location.search);
  const c = params.get("c");
  if (c === "parabola" || c === "ellipse" || c === "hyperbola" || c === "circle") setActiveTab(c);
  if (params.has("a")) state.a = Math.max(0.05, parseFloat(params.get("a")) || 2.0);
  if (params.has("b")) state.b = Math.max(0.05, parseFloat(params.get("b")) || 1.5);
  if (params.has("h")) state.h = parseFloat(params.get("h")) || 0;
  if (params.has("k")) state.k = parseFloat(params.get("k")) || 0;
  syncEccentricityBounds();
  if (params.has("t")) state.t = parseFloat(params.get("t")) || state.t;
  if (params.has("f")) state.foci = params.get("f") === "1";
  if (params.has("tan")) state.tangent = params.get("tan") === "1";
  if (params.has("n")) state.normal = params.get("n") === "1";
  if (params.has("aux")) state.aux = params.get("aux") === "1";

  expandSliderBounds();
  document.getElementById("chkFoci").checked = state.foci;
  document.getElementById("chkTangent").checked = state.tangent;
  document.getElementById("chkNormal").checked = state.normal;
  document.getElementById("chkAux").checked = state.aux;
  updateUIValues();
}

function expandSliderBounds() {
  const sA = document.getElementById("sliderA"), sB = document.getElementById("sliderB");
  const sH = document.getElementById("sliderH"), sK = document.getElementById("sliderK");
  if (state.a > parseFloat(sA.max)) sA.max = Math.ceil(state.a * 1.5);
  if (state.b > parseFloat(sB.max)) sB.max = Math.ceil(state.b * 1.5);
  if (Math.abs(state.h) > parseFloat(sH.max)) { sH.min = -Math.ceil(Math.abs(state.h) * 1.5); sH.max = Math.ceil(Math.abs(state.h) * 1.5); }
  if (Math.abs(state.k) > parseFloat(sK.max)) { sK.min = -Math.ceil(Math.abs(state.k) * 1.5); sK.max = Math.ceil(Math.abs(state.k) * 1.5); }
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
  draw();
}
window.addEventListener("resize", resize);

function setActiveTab(curve) {
  state.curve = curve;
  document.querySelectorAll(".curve-tabs button").forEach(btn => btn.classList.toggle("active", btn.dataset.curve === curve));
}
function syncEccentricityBounds() {
  const sE = document.getElementById("sliderE");
  const rowB = document.getElementById("rowB");
  const sT = document.getElementById("sliderT");
  const pName = document.getElementById("paramName");

  if (state.curve === "parabola") {
    rowB.style.display = "none"; sE.disabled = true; sE.min = 1; sE.max = 1; state.e = 1.0;
    pName.textContent = "Parametric t"; sT.min = -2.5; sT.max = 2.5; state.t = 1.0;
  } else if (state.curve === "circle") {
    rowB.style.display = "none"; sE.disabled = true; sE.min = 0; sE.max = 0; state.e = 0.0;
    pName.textContent = "Angle θ (rad)"; sT.min = 0; sT.max = 6.28; state.t = 0.8;
  } else if (state.curve === "ellipse") {
    rowB.style.display = "flex"; sE.disabled = false; sE.min = 0.00; sE.max = 0.98;
    state.e = state.a >= state.b ? Math.sqrt(1 - (state.b*state.b)/(state.a*state.a)) : Math.sqrt(1 - (state.a*state.a)/(state.b*state.b));
    pName.textContent = "Angle θ (rad)"; sT.min = 0; sT.max = 6.28; state.t = 0.8;
  } else if (state.curve === "hyperbola") {
    rowB.style.display = "flex"; sE.disabled = false; sE.min = 1.05; sE.max = 3.00;
    state.e = Math.sqrt(1 + (state.b*state.b)/(state.a*state.a));
    pName.textContent = "Angle θ (rad)"; sT.min = 0; sT.max = 6.28; state.t = 0.6;
  }
  updateUIValues();
}

function updateUIValues() {
  document.getElementById("sliderA").value = state.a;
  document.getElementById("valA").textContent = state.a.toFixed(1);
  document.getElementById("sliderB").value = state.b;
  document.getElementById("valB").textContent = state.b.toFixed(1);
  document.getElementById("sliderH").value = state.h;
  document.getElementById("valH").textContent = state.h.toFixed(1);
  document.getElementById("sliderK").value = state.k;
  document.getElementById("valK").textContent = state.k.toFixed(1);
  document.getElementById("sliderE").value = state.e;
  document.getElementById("valE").textContent = state.e.toFixed(2);
  document.getElementById("sliderT").value = state.t;
  document.getElementById("valT").textContent = state.t.toFixed(2);
}

function parseShiftTerm(str, variable) {
  if (str === variable) return 0;
  const m = str.match(new RegExp(`^\\(${variable}([+-][0-9.]+)\\)$`));
  return m ? -parseFloat(m.at(1)) : null;
}

function parseEquation() {
  const raw = document.getElementById("eqInput").value.replace(/\s+/g, "").toLowerCase();
  const msg = document.getElementById("parseMsg");
  msg.textContent = "";

  const pMatch = raw.match(/^(\(y[+-][0-9.]+\)|y)\^2=([0-9.]+)(\(x[+-][0-9.]+\)|x)$/);
  const eMatch = raw.match(/^(\(x[+-][0-9.]+\)|x)\^2\/([0-9.]+)\+(\(y[+-][0-9.]+\)|y)\^2\/([0-9.]+)=1$/);
  const hMatch = raw.match(/^(\(x[+-][0-9.]+\)|x)\^2\/([0-9.]+)-(\(y[+-][0-9.]+\)|y)\^2\/([0-9.]+)=1$/);
  const cMatch = raw.match(/^(\(x[+-][0-9.]+\)|x)\^2\+(\(y[+-][0-9.]+\)|y)\^2=([0-9.]+)$/);

  if (pMatch) {
    const kVal = parseShiftTerm(pMatch.at(1), "y"), hVal = parseShiftTerm(pMatch.at(3), "x");
    if (kVal !== null && hVal !== null) {
      setActiveTab("parabola"); state.k = kVal; state.h = hVal;
      state.a = Math.max(0.05, parseFloat(pMatch.at(2)) / 4);
      expandSliderBounds(); syncEccentricityBounds(); draw(); return;
    }
  } else if (eMatch) {
    const hVal = parseShiftTerm(eMatch.at(1), "x"), kVal = parseShiftTerm(eMatch.at(3), "y");
    if (hVal !== null && kVal !== null) {
      setActiveTab("ellipse"); state.h = hVal; state.k = kVal;
      state.a = Math.max(0.05, Math.sqrt(parseFloat(eMatch.at(2))));
      state.b = Math.max(0.05, Math.sqrt(parseFloat(eMatch.at(4))));
      expandSliderBounds(); syncEccentricityBounds(); draw(); return;
    }
  } else if (hMatch) {
    const hVal = parseShiftTerm(hMatch.at(1), "x"), kVal = parseShiftTerm(hMatch.at(3), "y");
    if (hVal !== null && kVal !== null) {
      setActiveTab("hyperbola"); state.h = hVal; state.k = kVal;
      state.a = Math.max(0.05, Math.sqrt(parseFloat(hMatch.at(2))));
      state.b = Math.max(0.05, Math.sqrt(parseFloat(hMatch.at(4))));
      expandSliderBounds(); syncEccentricityBounds(); draw(); return;
    }
  } else if (cMatch) {
    const hVal = parseShiftTerm(cMatch.at(1), "x"), kVal = parseShiftTerm(cMatch.at(2), "y");
    if (hVal !== null && kVal !== null) {
      setActiveTab("circle"); state.h = hVal; state.k = kVal;
      state.a = Math.max(0.05, Math.sqrt(parseFloat(cMatch.at(3))));
      expandSliderBounds(); syncEccentricityBounds(); draw(); return;
    }
  }
  msg.textContent = "Try: (y-2)^2=12(x+1), (x-1)^2/25+(y+2)^2/9=1, x^2+y^2=16";
}
document.getElementById("shareBtn").addEventListener("click", () => {
  syncURL();
  const btn = document.getElementById("shareBtn");
  navigator.clipboard.writeText(window.location.href).then(() => {
    btn.textContent = "✓ Copied!";
    setTimeout(() => { btn.textContent = "🔗 Copy Link"; }, 1800);
  });
});

document.getElementById("plotBtn").addEventListener("click", parseEquation);
document.getElementById("eqInput").addEventListener("keydown", e => { if (e.key === "Enter") parseEquation(); });

document.querySelectorAll(".curve-tabs button").forEach(btn => {
  btn.addEventListener("click", () => { setActiveTab(btn.dataset.curve); syncEccentricityBounds(); draw(); });
});

document.getElementById("sliderA").addEventListener("input", e => {
  state.a = parseFloat(e.target.value);
  if (state.curve === "ellipse") state.b = parseFloat((state.a * Math.sqrt(1 - state.e * state.e)).toFixed(2));
  if (state.curve === "hyperbola") state.b = parseFloat((state.a * Math.sqrt(state.e * state.e - 1)).toFixed(2));
  updateUIValues(); draw();
});

document.getElementById("sliderB").addEventListener("input", e => {
  state.b = parseFloat(e.target.value);
  if (state.curve === "ellipse") state.e = state.a >= state.b ? Math.sqrt(1 - (state.b*state.b)/(state.a*state.a)) : Math.sqrt(1 - (state.a*state.a)/(state.b*state.b));
  else if (state.curve === "hyperbola") state.e = Math.sqrt(1 + (state.b*state.b)/(state.a*state.a));
  updateUIValues(); draw();
});

document.getElementById("sliderH").addEventListener("input", e => { state.h = parseFloat(e.target.value); updateUIValues(); draw(); });
document.getElementById("sliderK").addEventListener("input", e => { state.k = parseFloat(e.target.value); updateUIValues(); draw(); });

document.getElementById("sliderE").addEventListener("input", e => {
  state.e = parseFloat(e.target.value);
  if (state.curve === "ellipse") state.b = Math.max(0.05, state.a * Math.sqrt(1 - state.e * state.e));
  if (state.curve === "hyperbola") state.b = Math.max(0.05, state.a * Math.sqrt(state.e * state.e - 1));
  updateUIValues(); draw();
});

document.getElementById("sliderT").addEventListener("input", e => { state.t = parseFloat(e.target.value); updateUIValues(); draw(); });
document.getElementById("chkGrid").addEventListener("change", e => { state.grid = e.target.checked; draw(); });
document.getElementById("chkFoci").addEventListener("change", e => { state.foci = e.target.checked; draw(); });
document.getElementById("chkTangent").addEventListener("change", e => { state.tangent = e.target.checked; draw(); });
document.getElementById("chkNormal").addEventListener("change", e => { state.normal = e.target.checked; draw(); });
document.getElementById("chkAux").addEventListener("change", e => { state.aux = e.target.checked; draw(); });

document.getElementById("toggleSidebarBtn").addEventListener("click", () => {
  const sidebar = document.getElementById("sidebar");
  sidebar.classList.toggle("hidden");
  document.getElementById("toggleSidebarBtn").textContent = sidebar.classList.contains("hidden") ? "☰ Show Controls" : "✕ Hide Controls";
  resize();
});

function applyZoom(factor, pivotX, pivotY) {
  const newScale = Math.min(250, Math.max(2, state.scale * factor));
  const ratio = newScale / state.scale;
  state.panX = pivotX - (pivotX - state.panX) * ratio;
  state.panY = pivotY - (pivotY - state.panY) * ratio;
  state.scale = newScale; draw();
}

canvas.addEventListener("wheel", e => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  applyZoom(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2);
}, { passive: false });

canvas.addEventListener("pointerdown", e => { isDragging = true; dragStartX = e.clientX - state.panX; dragStartY = e.clientY - state.panY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => { if (!isDragging) return; state.panX = e.clientX - dragStartX; state.panY = e.clientY - dragStartY; draw(); });
canvas.addEventListener("pointerup", () => { isDragging = false; });

document.getElementById("zoomInBtn").addEventListener("click", () => applyZoom(1.25, 0, 0));
document.getElementById("zoomOutBtn").addEventListener("click", () => applyZoom(0.8, 0, 0));
document.getElementById("resetViewBtn").addEventListener("click", () => { state.scale = 38; state.panX = 0; state.panY = 0; draw(); });
function toCanvas(x, y, cx, cy) { return { x: cx + x * state.scale, y: cy - y * state.scale }; }

function fmtTerm(v, val) {
  if (Math.abs(val) < 0.01) return v;
  return val > 0 ? `(${v} - ${val.toFixed(1)})` : `(${v} + ${Math.abs(val).toFixed(1)})`;
}

function drawInfiniteLine(A, B, C, w, h, cx, cy, color, width, dashed) {
  const s = state.scale;
  const minX = -cx / s - 2, maxX = (w - cx) / s + 2;
  const minY = -(h - cy) / s - 2, maxY = cy / s + 2;
  const p1 = Math.abs(B) > Math.abs(A) ? toCanvas(minX, (-C - A * minX) / B, cx, cy) : toCanvas((-C - B * minY) / A, minY, cx, cy);
  const p2 = Math.abs(B) > Math.abs(A) ? toCanvas(maxX, (-C - A * maxX) / B, cx, cy) : toCanvas((-C - B * maxY) / A, maxY, cx, cy);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width;
  if (dashed) ctx.setLineDash(new Array(5, 5));
  ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); ctx.restore();
}

function drawDot(x, y, cx, cy, color, label) {
  const p = toCanvas(x, y, cx, cy);
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
  if (label) { ctx.fillStyle = "#18181A"; ctx.font = "600 12px sans-serif"; ctx.fillText(label, p.x + 7, p.y - 7); }
}

function getNiceStep(scale) {
  const raw = 55 / scale, pow10 = Math.pow(10, Math.floor(Math.log10(raw))), norm = raw / pow10;
  return norm < 1.5 ? 1 * pow10 : (norm < 3.5 ? 2 * pow10 : (norm < 7.5 ? 5 * pow10 : 10 * pow10));
}

function drawGridAndAxes(w, h, cx, cy) {
  const s = state.scale, step = getNiceStep(s), pxStep = step * s;
  ctx.strokeStyle = "#E6E4DD"; ctx.lineWidth = 1;
  for (let x = cx % pxStep; x < w; x += pxStep) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = cy % pxStep; y < h; y += pxStep) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.strokeStyle = "#9CA3AF"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();

  ctx.fillStyle = "#6B7280"; ctx.font = "11px monospace";
  const fmt = n => Math.abs(n) >= 1000 ? n.toExponential(0) : (Number.isInteger(n) ? n : Number(n.toFixed(2)));
  for (let gx = Math.floor(-cx / pxStep) * step; gx <= Math.ceil((w - cx) / pxStep) * step; gx += step) {
    if (Math.abs(gx) < step * 0.1) continue;
    ctx.fillText(fmt(gx), cx + gx * s - 8, Math.min(Math.max(cy + 14, 14), h - 6));
  }
  for (let gy = Math.floor(-(h - cy) / pxStep) * step; gy <= Math.ceil(cy / pxStep) * step; gy += step) {
    if (Math.abs(gy) < step * 0.1) continue;
    ctx.fillText(fmt(gy), Math.min(Math.max(cx + 6, 6), w - 34), cy - gy * s + 4);
  }
}

function drawHyperbolaBranch(sign, a, b, hShift, kShift, uMax, cx, cy) {
  ctx.beginPath();
  const du = Math.max(0.02, uMax / 150);
  for (let u = -uMax; u <= uMax; u += du) {
    const p = toCanvas(hShift + sign * a * Math.cosh(u), kShift + b * Math.sinh(u), cx, cy);
    u === -uMax ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function draw() {
  syncURL();
  const w = canvas.parentElement.clientWidth, h = canvas.parentElement.clientHeight;
  const cx = w / 2 + state.panX, cy = h / 2 + state.panY;
  ctx.clearRect(0, 0, w, h);
  if (state.grid) drawGridAndAxes(w, h, cx, cy);

  const { a, b, h: h0, k: k0, e, t, scale: s } = state;
  const xStr = fmtTerm("x", h0), yStr = fmtTerm("y", k0);
  const maxX = Math.max(Math.abs(-cx / s - h0), Math.abs((w - cx) / s - h0)) + 5;
  const maxY = Math.max(Math.abs(-(h - cy) / s - k0), Math.abs(cy / s - k0)) + 5;
  let px = 0, py = 0, tanA = 0, tanB = 0, tanC0 = 0, normA = 0, normB = 0, normC0 = 0, eqText = "", statsHTML = "";
  ctx.strokeStyle = "#1E293B"; ctx.lineWidth = 2.4;

  if (state.curve === "parabola") {
    eqText = `${yStr}² = ${(4 * a).toFixed(1)}${xStr}`;
    const yBound = Math.max(maxY, Math.sqrt(4 * a * maxX));
    const dy = Math.max(0.05, yBound / 200);
    ctx.beginPath();
    for (let ty = -yBound; ty <= yBound; ty += dy) {
      const p = toCanvas(h0 + (ty * ty) / (4 * a), k0 + ty, cx, cy);
      ty === -yBound ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    px = h0 + a * t * t; py = k0 + 2 * a * t;
    tanA = 1; tanB = -t; tanC0 = a * t * t;
    normA = t; normB = 1; normC0 = -(2 * a * t + a * t * t * t);
    if (state.foci) { drawDot(h0 + a, k0, cx, cy, "#DC2626", `S(${(h0+a).toFixed(1)},${k0.toFixed(1)})`); drawInfiniteLine(1, 0, a - h0, w, h, cx, cy, "#DC2626", 1.5, true); }
    if (state.aux) drawInfiniteLine(1, 0, -h0, w, h, cx, cy, "#059669", 1.5, true);
    statsHTML = `<strong>Vertex:</strong> (${h0.toFixed(1)}, ${k0.toFixed(1)}) • <strong>Focus:</strong> (${(h0+a).toFixed(1)}, ${k0.toFixed(1)})<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "ellipse") {
    eqText = `${xStr}²/${(a*a).toFixed(1)} + ${yStr}²/${(b*b).toFixed(1)} = 1`;
    ctx.beginPath();
    for (let ang = 0; ang <= 6.32; ang += 0.03) { const p = toCanvas(h0 + a * Math.cos(ang), k0 + b * Math.sin(ang), cx, cy); ang === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    px = h0 + a * Math.cos(t); py = k0 + b * Math.sin(t);
    tanA = Math.cos(t) / a; tanB = Math.sin(t) / b; tanC0 = -1;
    normA = a * Math.sin(t); normB = -b * Math.cos(t); normC0 = -(a*a - b*b) * Math.sin(t) * Math.cos(t);
    const c = a >= b ? a * e : b * e;
    if (state.foci) { a >= b ? (drawDot(h0 + c, k0, cx, cy, "#DC2626", "S₁"), drawDot(h0 - c, k0, cx, cy, "#DC2626", "S₂")) : (drawDot(h0, k0 + c, cx, cy, "#DC2626", "S₁"), drawDot(h0, k0 - c, cx, cy, "#DC2626", "S₂")); }
    if (state.aux) { const cp = toCanvas(h0, k0, cx, cy); ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cp.x, cp.y, Math.max(a, b) * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Center:</strong> (${h0.toFixed(1)}, ${k0.toFixed(1)}) • <strong>e:</strong> ${e.toFixed(3)}<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "hyperbola") {
    eqText = `${xStr}²/${(a*a).toFixed(1)} - ${yStr}²/${(b*b).toFixed(1)} = 1`;
    const uMax = Math.max(3.2, Math.acosh(Math.max(1.5, maxX / a)) + 0.5);
    drawHyperbolaBranch(1, a, b, h0, k0, uMax, cx, cy); drawHyperbolaBranch(-1, a, b, h0, k0, uMax, cx, cy);
    const safeT = Math.abs(Math.cos(t)) < 0.12 ? t + 0.15 : t;
    px = h0 + a / Math.cos(safeT); py = k0 + b * Math.tan(safeT);
    tanA = 1 / (a * Math.cos(safeT)); tanB = -Math.tan(safeT) / b; tanC0 = -1;
    normA = a * Math.sin(safeT); normB = b; normC0 = -(a*a + b*b) * Math.tan(safeT);
    if (state.foci) { drawDot(h0 + a * e, k0, cx, cy, "#DC2626", "S₁"); drawDot(h0 - a * e, k0, cx, cy, "#DC2626", "S₂"); drawInfiniteLine(b, -a, a*k0 - b*h0, w, h, cx, cy, "#9CA3AF", 1.2, true); drawInfiniteLine(b, a, -a*k0 - b*h0, w, h, cx, cy, "#9CA3AF", 1.2, true); }
    if (state.aux) { const cp = toCanvas(h0, k0, cx, cy); ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cp.x, cp.y, a * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Center:</strong> (${h0.toFixed(1)}, ${k0.toFixed(1)}) • <strong>e:</strong> ${e.toFixed(3)}<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "circle") {
    eqText = `${xStr}² + ${yStr}² = ${(a*a).toFixed(1)}`;
    const cp = toCanvas(h0, k0, cx, cy);
    ctx.beginPath(); ctx.arc(cp.x, cp.y, a * s, 0, Math.PI * 2); ctx.stroke();
    px = h0 + a * Math.cos(t); py = k0 + a * Math.sin(t);
    tanA = Math.cos(t); tanB = Math.sin(t); tanC0 = -a;
    normA = Math.sin(t); normB = -Math.cos(t); normC0 = 0;
    if (state.foci) drawDot(h0, k0, cx, cy, "#DC2626", `(${h0.toFixed(1)},${k0.toFixed(1)})`);
    if (state.aux) { ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cp.x, cp.y, a * Math.SQRT2 * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Center:</strong> (${h0.toFixed(1)}, ${k0.toFixed(1)}) • <strong>R:</strong> ${a.toFixed(1)}<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  }

  if (state.tangent) drawInfiniteLine(tanA, tanB, tanC0 - tanA * h0 - tanB * k0, w, h, cx, cy, "#D97757", 2.0, false);
  if (state.normal) drawInfiniteLine(normA, normB, normC0 - normA * h0 - normB * k0, w, h, cx, cy, "#2563EB", 1.8, false);
  if (h0 !== 0 || k0 !== 0) drawDot(h0, k0, cx, cy, "#6B7280", "");
  drawDot(px, py, cx, cy, "#D97757", "P");
  document.getElementById("eqDisplay").textContent = eqText;
  document.getElementById("statsBox").innerHTML = statsHTML;
}

syncEccentricityBounds();
loadFromURL();
resize();
