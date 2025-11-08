// ---------------- ShaadiPath Final Build: Day 3 + Manual Map Drag ----------------
console.log("✅ ShaadiPath interactive map build loaded", new Date().toLocaleTimeString());

const STORAGE_KEY = "shaadi_weddings";
const MAX_WEDDINGS = 5;

// -------- DOM Elements --------
const form = document.getElementById("weddingForm");
const nameInput = document.getElementById("name");
const latInput = document.getElementById("lat");
const lngInput = document.getElementById("lng");
const prioInput = document.getElementById("priority");
const prioDisplay = document.getElementById("prioDisplay");
const listEl = document.getElementById("list");
const clearBtn = document.getElementById("clearBtn");
const limitDisplay = document.getElementById("limitDisplay");
const optBtn = document.getElementById("optBtn");
const homeLatInput = document.getElementById("homeLat");
const homeLngInput = document.getElementById("homeLng");

// Errors
const nameError = document.getElementById("nameError");
const latError = document.getElementById("latError");
const lngError = document.getElementById("lngError");
const priorityError = document.getElementById("priorityError");
const homeLatError = document.getElementById("homeLatError");
const homeLngError = document.getElementById("homeLngError");

limitDisplay.textContent = MAX_WEDDINGS;
prioDisplay.textContent = prioInput.value;

// -------- State --------
let weddings = loadWeddings();
let currentRoute = [];

// -------- Initialization --------
renderList();

// -------- Events --------
prioInput.addEventListener("input", () => (prioDisplay.textContent = prioInput.value));
form.addEventListener("submit", (e) => {
  e.preventDefault();
  addWedding();
});
clearBtn.addEventListener("click", () => {
  weddings = [];
  saveWeddings();
  renderList();
  showToast("All weddings cleared.");
});
optBtn.addEventListener("click", optimizeRoute);

// -------- Helpers --------
function loadWeddings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}
function saveWeddings() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(weddings));
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

// -------- Add / Remove Weddings --------
function addWedding() {
  [nameError, latError, lngError, priorityError].forEach((el) => (el.textContent = ""));
  if (weddings.length >= MAX_WEDDINGS) {
    nameError.textContent = `Limit reached (${MAX_WEDDINGS}).`;
    return;
  }

  const name = nameInput.value.trim();
  const lat = parseFloat(latInput.value);
  const lng = parseFloat(lngInput.value);
  const priority = parseInt(prioInput.value, 10);
  let hasError = false;

  if (!name) {
    nameError.textContent = "Enter a wedding name.";
    hasError = true;
  }
  if (isNaN(lat) || isNaN(lng)) {
    latError.textContent = "Invalid latitude/longitude.";
    hasError = true;
  }
  if (weddings.some((w) => w.priority === priority)) {
    priorityError.textContent = `Priority ${priority} already used.`;
    hasError = true;
  }

  if (hasError) return;

  weddings.push({ id: uid(), name, lat, lng, priority });
  saveWeddings();
  renderList();
  showToast("✅ Wedding added!");
  form.reset();
  prioInput.value = 3;
  prioDisplay.textContent = 3;
}

function renderList() {
  listEl.innerHTML = "";
  if (weddings.length === 0) {
    listEl.innerHTML = `<div class="small">No weddings yet.</div>`;
    return;
  }
  weddings.forEach((w) => {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = `
      <div>
        <div style="font-weight:700">${escapeHtml(w.name)}</div>
        <div class="meta small">${w.lat.toFixed(4)}, ${w.lng.toFixed(4)} • P:${w.priority}</div>
      </div>
      <button class="btn danger" onclick="removeWedding('${w.id}')">Remove</button>
    `;
    listEl.appendChild(div);
  });
}

function removeWedding(id) {
  weddings = weddings.filter((w) => w.id !== id);
  saveWeddings();
  renderList();
  showToast("Wedding removed.");
}

function showToast(msg) {
  const t = document.createElement("div");
  Object.assign(t.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    background: "#4caf50",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: "8px",
    fontSize: "14px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
    zIndex: 9999,
  });
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

// -------- Math / Optimization --------
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1),
    dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function optimizeRoute() {
  const homeLat = parseFloat(homeLatInput.value);
  const homeLng = parseFloat(homeLngInput.value);
  if (isNaN(homeLat) || isNaN(homeLng)) {
    homeLatError.textContent = "Enter valid home coordinates.";
    return;
  }
  if (!weddings.length) {
    showToast("Add weddings first!");
    return;
  }

  let current = { name: "Home", lat: homeLat, lng: homeLng };
  let unvisited = [...weddings];
  const route = [current];
  let totalDist = 0;

  while (unvisited.length) {
    let nearest = null,
      minD = Infinity;
    for (const w of unvisited) {
      const d = haversine(current.lat, current.lng, w.lat, w.lng);
      if (d < minD) {
        minD = d;
        nearest = w;
      }
    }
    totalDist += minD;
    route.push(nearest);
    current = nearest;
    unvisited = unvisited.filter((w) => w.id !== nearest.id);
  }

  totalDist += haversine(current.lat, current.lng, homeLat, homeLng);
  route.push({ name: "Home", lat: homeLat, lng: homeLng });

  displayRoute(route, totalDist);
}

// -------- Display Route --------
function displayRoute(route, total) {
  currentRoute = route;
  const res = document.querySelector(".route-result");
  if (res) res.remove();
  let html = "";
  for (let i = 0; i < route.length - 1; i++) {
    const d = haversine(route[i].lat, route[i].lng, route[i + 1].lat, route[i + 1].lng);
    html += `<li>${route[i].name} → ${route[i + 1].name}
             <span style="color:#777;font-size:13px;">(${d.toFixed(2)} km)</span></li>`;
  }
  const div = document.createElement("div");
  div.className = "route-result";
  div.innerHTML = `<h3>Optimized Route</h3><ol>${html}</ol>
                   <p><strong>Total Distance:</strong> ${total.toFixed(2)} km</p>`;
  document.querySelector(".list-area").appendChild(div);
  drawRoute(currentRoute);
}

// -------- Canvas + Map + Drag Pan --------
const canvas = document.getElementById("routeMap");
let ctx = canvas.getContext("2d");
const bgImage = new Image();
bgImage.src = "Map.jpg"; // ensure this exists
let bgLoaded = false;
bgImage.onload = () => {
  bgLoaded = true;
  drawRoute(currentRoute);
};

let pan = { x: 0, y: 0 };
let drag = { active: false, startX: 0, startY: 0 };

// --- Mouse Drag Controls ---
canvas.addEventListener("mousedown", (e) => {
  drag.active = true;
  drag.startX = e.clientX - pan.x;
  drag.startY = e.clientY - pan.y;
});
window.addEventListener("mouseup", () => (drag.active = false));
window.addEventListener("mousemove", (e) => {
  if (!drag.active) return;
  pan.x = e.clientX - drag.startX;
  pan.y = e.clientY - drag.startY;
  drawRoute(currentRoute);
});

// --- Main draw function ---
function drawRoute(route) {
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(pan.x, pan.y); // 🧭 Move entire scene

  // Draw background
  if (bgLoaded) {
    ctx.globalAlpha = 0.4;
    ctx.drawImage(bgImage, 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = "#fefbf9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (!route || route.length === 0) {
    ctx.restore();
    return;
  }

  // Normalize coords
  const lats = route.map((p) => p.lat);
  const lngs = route.map((p) => p.lng);
  const minLat = Math.min(...lats),
    maxLat = Math.max(...lats),
    minLng = Math.min(...lngs),
    maxLng = Math.max(...lngs);

  const padding = 50;
  const scaleX = (canvas.width - padding * 2) / (maxLng - minLng || 1);
  const scaleY = (canvas.height - padding * 2) / (maxLat - minLat || 1);
  const offsetX = 25,
    offsetY = 0;

  function toCanvas(lat, lng) {
    const x = offsetX + padding + (lng - minLng) * scaleX;
    const y = offsetY + canvas.height - (padding + (lat - minLat) * scaleY);
    return { x, y };
  }

  // Lines
  ctx.strokeStyle = "#b85c6e";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < route.length; i++) {
    const { x, y } = toCanvas(route[i].lat, route[i].lng);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Points
  route.forEach((p, i) => {
    const { x, y } = toCanvas(p.lat, p.lng);
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? "#4caf50" : i === route.length - 1 ? "#3f51b5" : "#b85c6e";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#222";
    ctx.font = "13px Inter, Arial";
    ctx.fillText(p.name, x + 8, y - 6);
  });

  ctx.restore();
}
