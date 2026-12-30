const canvas = document.getElementById("graph");
const ctx = canvas.getContext("2d");

const state = {
  curve: "parabola", a: 2.0, b: 1.5, e: 1.0, t: 1.0,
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
  params.set("t", state.t.toFixed(2));
  params.set("f", state.foci ? "1" : "0");
  params.set("tan", state.tangent ? "1" : "0");
  params.set("n", state.normal ? "1" : "0");
  params.set("aux", state.aux ? "1" : "0");
  const newUrl = window.location.pathname + "?" + params.toString();
  window.history.replaceState(null, "", newUrl);
}

function loadFromURL() {
  const params = new URLSearchParams(window.location.search);
  const c = params.get("c");
  if (c === "parabola" || c === "ellipse" || c === "hyperbola" || c === "circle") {
    setActiveTab(c);
  }
  if (params.has("a")) state.a = Math.max(0.05, parseFloat(params.get("a")) || 2.0);
  if (params.has("b")) state.b = Math.max(0.05, parseFloat(params.get("b")) || 1.5);
  syncEccentricityBounds();
  if (params.has("t")) state.t = parseFloat(params.get("t")) || state.t;
  if (params.has("f")) state.foci = params.get("f") === "1";
  if (params.has("tan")) state.tangent = params.get("tan") === "1";
  if (params.has("n")) state.normal = params.get("n") === "1";
  if (params.has("aux")) state.aux = params.get("aux") === "1";

  const sA = document.getElementById("sliderA");
  const sB = document.getElementById("sliderB");
  if (state.a > parseFloat(sA.max)) sA.max = Math.ceil(state.a * 1.5);
  if (state.b > parseFloat(sB.max)) sB.max = Math.ceil(state.b * 1.5);

  document.getElementById("chkFoci").checked = state.foci;
  document.getElementById("chkTangent").checked = state.tangent;
  document.getElementById("chkNormal").checked = state.normal;
  document.getElementById("chkAux").checked = state.aux;
  updateUIValues();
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
  document.querySelectorAll(".curve-tabs button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.curve === curve);
  });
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
  document.getElementById("sliderE").value = state.e;
  document.getElementById("valE").textContent = state.e.toFixed(2);
  document.getElementById("sliderT").value = state.t;
  document.getElementById("valT").textContent = state.t.toFixed(2);
}

function parseEquation() {
  const raw = document.getElementById("eqInput").value.replace(/\s+/g, "").toLowerCase();
  const msg = document.getElementById("parseMsg");
  msg.textContent = "";
  const pMatch = raw.match(/^y\^2=([0-9.]+)x$/);
  const eMatch = raw.match(/^x\^2\/([0-9.]+)\+y\^2\/([0-9.]+)=1$/);
  const hMatch = raw.match(/^x\^2\/([0-9.]+)-y\^2\/([0-9.]+)=1$/);
  const cMatch = raw.match(/^x\^2\+y\^2=([0-9.]+)$/);

  if (pMatch) {
    setActiveTab("parabola");
    state.a = Math.max(0.05, parseFloat(pMatch.at(1)) / 4);
  } else if (eMatch) {
    setActiveTab("ellipse");
    state.a = Math.max(0.05, Math.sqrt(parseFloat(eMatch.at(1))));
    state.b = Math.max(0.05, Math.sqrt(parseFloat(eMatch.at(2))));
  } else if (hMatch) {
    setActiveTab("hyperbola");
    state.a = Math.max(0.05, Math.sqrt(parseFloat(hMatch.at(1))));
    state.b = Math.max(0.05, Math.sqrt(parseFloat(hMatch.at(2))));
  } else if (cMatch) {
    setActiveTab("circle");
    state.a = Math.max(0.05, Math.sqrt(parseFloat(cMatch.at(1))));
  } else {
    msg.textContent = "Try: y^2=12x, x^2/25+y^2/9=1, x^2/16-y^2/9=1, x^2+y^2=16";
    return;
  }

  const sA = document.getElementById("sliderA");
  const sB = document.getElementById("sliderB");
  if (state.a > parseFloat(sA.max)) sA.max = Math.ceil(state.a * 1.5);
  if (state.b > parseFloat(sB.max)) sB.max = Math.ceil(state.b * 1.5);

  syncEccentricityBounds();
  draw();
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
  const raw = 55 / scale;
  const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow10;
  if (norm < 1.5) return 1 * pow10;
  if (norm < 3.5) return 2 * pow10;
  if (norm < 7.5) return 5 * pow10;
  return 10 * pow10;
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

function drawHyperbolaBranch(sign, a, b, uMax, cx, cy) {
  ctx.beginPath();
  const du = Math.max(0.02, uMax / 150);
  for (let u = -uMax; u <= uMax; u += du) {
    const p = toCanvas(sign * a * Math.cosh(u), b * Math.sinh(u), cx, cy);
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

  const { a, b, e, t, scale: s } = state;
  const maxX = Math.max(Math.abs(-cx / s), Math.abs((w - cx) / s)) + 5;
  const maxY = Math.max(Math.abs(-(h - cy) / s), Math.abs(cy / s)) + 5;
  let px = 0, py = 0, tanA = 0, tanB = 0, tanC = 0, normA = 0, normB = 0, normC = 0, eqText = "", statsHTML = "";
  ctx.strokeStyle = "#1E293B"; ctx.lineWidth = 2.4;

  if (state.curve === "parabola") {
    eqText = `y² = ${(4 * a).toFixed(1)}x`;
    const yBound = Math.max(maxY, Math.sqrt(4 * a * maxX));
    const dy = Math.max(0.05, yBound / 200);
    ctx.beginPath();
    for (let ty = -yBound; ty <= yBound; ty += dy) {
      const p = toCanvas((ty * ty) / (4 * a), ty, cx, cy);
      ty === -yBound ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    px = a * t * t; py = 2 * a * t; tanA = 1; tanB = -t; tanC = a * t * t; normA = t; normB = 1; normC = -(2 * a * t + a * t * t * t);
    if (state.foci) { drawDot(a, 0, cx, cy, "#DC2626", `S(${a.toFixed(1)},0)`); drawInfiniteLine(1, 0, a, w, h, cx, cy, "#DC2626", 1.5, true); }
    if (state.aux) drawInfiniteLine(1, 0, 0, w, h, cx, cy, "#059669", 1.5, true);
    statsHTML = `<strong>Focus:</strong> (${a.toFixed(1)}, 0) • <strong>e:</strong> 1.00<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "ellipse") {
    eqText = `x²/${(a*a).toFixed(1)} + y²/${(b*b).toFixed(1)} = 1`;
    ctx.beginPath();
    for (let ang = 0; ang <= 6.32; ang += 0.03) { const p = toCanvas(a * Math.cos(ang), b * Math.sin(ang), cx, cy); ang === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    px = a * Math.cos(t); py = b * Math.sin(t); tanA = Math.cos(t) / a; tanB = Math.sin(t) / b; tanC = -1; normA = a * Math.sin(t); normB = -b * Math.cos(t); normC = -(a*a - b*b) * Math.sin(t) * Math.cos(t);
    const c = a >= b ? a * e : b * e;
    if (state.foci) { a >= b ? (drawDot(c, 0, cx, cy, "#DC2626", "S₁"), drawDot(-c, 0, cx, cy, "#DC2626", "S₂")) : (drawDot(0, c, cx, cy, "#DC2626", "S₁"), drawDot(0, -c, cx, cy, "#DC2626", "S₂")); }
    if (state.aux) { ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cx, cy, Math.max(a, b) * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Eccentricity (e):</strong> ${e.toFixed(3)}<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "hyperbola") {
    eqText = `x²/${(a*a).toFixed(1)} - y²/${(b*b).toFixed(1)} = 1`;
    const uMax = Math.max(3.2, Math.acosh(Math.max(1.5, maxX / a)) + 0.5);
    drawHyperbolaBranch(1, a, b, uMax, cx, cy); drawHyperbolaBranch(-1, a, b, uMax, cx, cy);
    const safeT = Math.abs(Math.cos(t)) < 0.12 ? t + 0.15 : t;
    px = a / Math.cos(safeT); py = b * Math.tan(safeT); tanA = 1 / (a * Math.cos(safeT)); tanB = -Math.tan(safeT) / b; tanC = -1; normA = a * Math.sin(safeT); normB = b; normC = -(a*a + b*b) * Math.tan(safeT);
    if (state.foci) { drawDot(a * e, 0, cx, cy, "#DC2626", "S₁"); drawDot(-a * e, 0, cx, cy, "#DC2626", "S₂"); drawInfiniteLine(b, -a, 0, w, h, cx, cy, "#9CA3AF", 1.2, true); drawInfiniteLine(b, a, 0, w, h, cx, cy, "#9CA3AF", 1.2, true); }
    if (state.aux) { ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cx, cy, a * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Eccentricity (e):</strong> ${e.toFixed(3)}<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  } else if (state.curve === "circle") {
    eqText = `x² + y² = ${(a*a).toFixed(1)}`;
    ctx.beginPath(); ctx.arc(cx, cy, a * s, 0, Math.PI * 2); ctx.stroke();
    px = a * Math.cos(t); py = a * Math.sin(t); tanA = Math.cos(t); tanB = Math.sin(t); tanC = -a; normA = Math.sin(t); normB = -Math.cos(t); normC = 0;
    if (state.foci) drawDot(0, 0, cx, cy, "#DC2626", "Center");
    if (state.aux) { ctx.save(); ctx.strokeStyle = "#059669"; ctx.setLineDash(new Array(4, 4)); ctx.beginPath(); ctx.arc(cx, cy, a * Math.SQRT2 * s, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    statsHTML = `<strong>Radius:</strong> ${a.toFixed(1)} • <strong>e:</strong> 0.00<br><strong>Point P:</strong> (${px.toFixed(2)}, ${py.toFixed(2)})`;
  }

  if (state.tangent) drawInfiniteLine(tanA, tanB, tanC, w, h, cx, cy, "#D97757", 2.0, false);
  if (state.normal) drawInfiniteLine(normA, normB, normC, w, h, cx, cy, "#2563EB", 1.8, false);
  drawDot(px, py, cx, cy, "#D97757", "P");
  document.getElementById("eqDisplay").textContent = eqText;
  document.getElementById("statsBox").innerHTML = statsHTML;
}

syncEccentricityBounds();
loadFromURL();
resize();


