const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Role configuration mapping
const ROLES = {
  "CEO": { canEdit: true, seeInternal: true, label: "CEO / Super Admin" },
  "Head of Sales": { canEdit: true, seeInternal: true, label: "Head of Sales" },
  "Sales Consultant": { canEdit: false, seeInternal: true, label: "Sales Consultant" },
  "Marketing": { canEdit: true, seeInternal: false, label: "Marketing" },
  "Viewer": { canEdit: false, seeInternal: false, label: "Viewer" }
};

let currentRole = "Sales Consultant";

// Base Seed Data
const seed = [
  {
    id: "elora-court",
    name: "Elora Court Residences",
    location: "East Legon Hills",
    type: "House",
    status: "Available",
    price: 115000,
    bedrooms: 4,
    bathrooms: 4,
    developer: "Elyon Real Estate",
    commissionPct: 5,
    negotiationFloor: 105000,
    internalNotes: "Developer flexible on 12-month installment plan.",
    tags: ["luxury", "gated community", "off-plan", "pool", "gym"],
    description: "A premium gated residential development comprising modern 4-bedroom residences with landscaped communal areas, security, visitor parking, pool and gym.",
    cover: "",
    video: "",
    resources: [
      { name: "Site Plan.pdf", type: "Site Plan", data: "data:text/plain;base64,U2l0ZSBQbGFuIERvY3VtZW50" },
      { name: "Brochure.pdf", type: "Brochure", data: "data:text/plain;base64,QnJvY2h1cmUgRG9jdW1lbnQ=" },
      { name: "Payment Plan.pdf", type: "Payment Plan", data: "data:text/plain;base64,UGF5bWVudCBQbGFuIERvY3VtZW50" },
      { name: "Floor Plan.pdf", type: "Floor Plan", data: "data:text/plain;base64,Rmxvb3IgUGxhbiBEb2N1bWVudA==" }
    ]
  },
  {
    id: "east-legon-villa",
    name: "East Legon Executive Villa",
    location: "East Legon",
    type: "House",
    status: "Available",
    price: 850000,
    bedrooms: 5,
    bathrooms: 6,
    developer: "Partner Developer",
    commissionPct: 5,
    negotiationFloor: 780000,
    internalNotes: "Direct owner line available upon formal LOI.",
    tags: ["executive", "luxury", "pool", "east legon"],
    description: "Executive residential property suitable for corporate executives, investors and private buyers.",
    cover: "",
    video: "",
    resources: [
      { name: "Site Plan.pdf", type: "Site Plan", data: "data:text/plain;base64,U2l0ZSBQbGFu" },
      { name: "Brochure.pdf", type: "Brochure", data: "data:text/plain;base64,QnJvY2h1cmU=" },
      { name: "Payment Plan.pdf", type: "Payment Plan", data: "data:text/plain;base64,UGF5bWVudCBQbGFu" },
      { name: "Floor Plan.pdf", type: "Floor Plan", data: "data:text/plain;base64,Rmxvb3IgUGxhbg==" }
    ]
  },
  {
    id: "airport-residence",
    name: "Airport Residential Residence",
    location: "Airport Residential Area",
    type: "Apartment",
    status: "Available",
    price: 650000,
    bedrooms: 3,
    bathrooms: 4,
    developer: "Partner Developer",
    commissionPct: 4,
    negotiationFloor: 610000,
    internalNotes: "Rental yield projected at 9% p.a.",
    tags: ["airport", "luxury apartment", "investment"],
    description: "Premium apartment opportunity in a high-demand residential and diplomatic district.",
    cover: "",
    video: "",
    resources: []
  },
  {
    id: "cantonments-residence",
    name: "Cantonments Signature Residence",
    location: "Cantonments",
    type: "House",
    status: "Reserved",
    price: 1200000,
    bedrooms: 5,
    bathrooms: 6,
    developer: "Partner Developer",
    commissionPct: 6,
    negotiationFloor: 1100000,
    internalNotes: "Currently reserved under 14-day hold.",
    tags: ["cantonments", "signature", "luxury", "pool", "furnished"],
    description: "High-value residence positioned for discerning private and executive buyers.",
    cover: "",
    video: "",
    resources: []
  }
];

let properties = JSON.parse(localStorage.getItem("elyon_inventory") || "null") || seed;
let favorites = JSON.parse(localStorage.getItem("elyon_favorites") || "[]");

// Mock Real-time Sync across browser tabs using BroadcastChannel
const syncChannel = new BroadcastChannel("elyon_inventory_sync");
syncChannel.onmessage = (event) => {
  if (event.data && event.data.type === "UPDATE") {
    properties = event.data.properties;
    render();
    showToast(`Inventory updated: Property statuses synchronized.`);
  }
};

function saveState(notify = true) {
  localStorage.setItem("elyon_inventory", JSON.stringify(properties));
  localStorage.setItem("elyon_favorites", JSON.stringify(favorites));
  if (notify) {
    syncChannel.postMessage({ type: "UPDATE", properties });
  }
}

function showToast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3000);
}

function money(v) {
  if (!v) return "Price on request";
  return "$" + Number(v).toLocaleString("en-US");
}

function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
}

function refreshLocations() {
  const current = $("#locationFilter").value;
  const locations = [...new Set(properties.map(p => p.location).filter(Boolean))].sort();
  $("#locationFilter").innerHTML = '<option value="">All locations</option>' + locations.map(x => `<option>${escapeHtml(x)}</option>`).join("");
  $("#locationFilter").value = locations.includes(current) ? current : "";
}

// 2. Advanced Search Query Parser (Supports: "East Legon 4 bedroom under $900k", "Cantonments furnished pool")
function matches(p) {
  const query = $("#searchInput").value.trim().toLowerCase();
  const loc = $("#locationFilter").value;
  const type = $("#typeFilter").value;
  const status = $("#statusFilter").value;

  if (loc && p.location !== loc) return false;
  if (type && p.type !== type) return false;
  if (status && p.status !== status) return false;

  if (!query) return true;

  // Natural language query extraction logic
  let priceMax = null;
  let bedReq = null;
  let cleanedQuery = query;

  // Extract 'under $900k' or 'under 900000'
  const priceMatch = cleanedQuery.match(/under\s+\$?(\d+)(k)?/i);
  if (priceMatch) {
    priceMax = Number(priceMatch[1]) * (priceMatch[2] ? 1000 : 1);
    cleanedQuery = cleanedQuery.replace(priceMatch[0], "");
  }

  // Extract '4 bedroom' or '4 bed'
  const bedMatch = cleanedQuery.match(/(\d+)\s*(bedroom|bed|br)/i);
  if (bedMatch) {
    bedReq = Number(bedMatch[1]);
    cleanedQuery = cleanedQuery.replace(bedMatch[0], "");
  }

  if (priceMax !== null && p.price > priceMax) return false;
  if (bedReq !== null && p.bedrooms < bedReq) return false;

  const tokens = cleanedQuery.split(/\s+/).filter(Boolean);
  const haystack = [p.name, p.location, p.type, p.status, p.developer, p.description, ...(p.tags || [])].join(" ").toLowerCase();

  return tokens.every(token => haystack.includes(token));
}

function filtered() {
  let list = properties.filter(matches);
  const sort = $("#sortFilter").value;
  if (sort === "priceLow") list.sort((a, b) => (a.price || 0) - (b.price || 0));
  if (sort === "priceHigh") list.sort((a, b) => (b.price || 0) - (a.price || 0));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function card(p) {
  const saved = favorites.includes(p.id);
  const cover = p.cover ? `<img src="${p.cover}" alt="${escapeHtml(p.name)}">` : `<div class="cover-placeholder">Elyon Real Estate</div>`;
  
  return `<article class="property-card">
    <div class="cover">${cover}
      <span class="badge ${p.status.toLowerCase()}">${escapeHtml(p.status)}</span>
      <button class="save ${saved ? 'saved' : ''}" onclick="toggleFavorite('${p.id}')" title="Save">${saved ? '★' : '☆'}</button>
    </div>
    <div class="card-body">
      <h3>${escapeHtml(p.name)}</h3>
      <div class="location">${escapeHtml(p.location)} · ${escapeHtml(p.type)}</div>
      <div class="meta"><span>🛏 ${p.bedrooms || '—'} beds</span><span>◉ ${p.bathrooms || '—'} baths</span></div>
      <div class="price">${money(p.price)}</div>
      <div class="card-actions">
        <button class="ghost" onclick="openProperty('${p.id}')">View Details & Assets</button>
      </div>
    </div>
  </article>`;
}

function render() {
  refreshLocations();
  const list = filtered();
  $("#propertyGrid").innerHTML = list.map(card).join("");
  $("#resultCount").textContent = `${list.length} ${list.length === 1 ? 'property' : 'properties'}`;
  $("#emptyState").classList.toggle("hidden", list.length !== 0);
  
  $("#statTotal").textContent = properties.length;
  $("#statAvailable").textContent = properties.filter(p => p.status === "Available").length;
  $("#statLocations").textContent = new Set(properties.map(p => p.location)).size;
  $("#statSaved").textContent = favorites.length;

  applyRolePermissions();
}

function applyRolePermissions() {
  const roleConfig = ROLES[currentRole] || ROLES["Sales Consultant"];
  $$(".admin-only").forEach(el => el.classList.toggle("hidden", !roleConfig.canEdit));
  
  $("#userAvatar").textContent = currentRole.split(" ").map(w => w[0]).join("").substring(0, 2);
  $("#userName").textContent = currentRole;
  $("#userRoleBadge").textContent = roleConfig.label;
}

// 3. Consultant-specific Login / Role Switcher
$("#roleSelect").addEventListener("change", (e) => {
  currentRole = e.target.value;
  render();
  showToast(`Switched active context role to: ${currentRole}`);
});

window.toggleFavorite = (id) => {
  favorites = favorites.includes(id) ? favorites.filter(x => x !== id) : [...favorites, id];
  saveState(false);
  render();
  if (!$("#favoritesView").classList.contains("hidden")) renderFavorites();
};

function renderFavorites() {
  const list = properties.filter(p => favorites.includes(p.id));
  $("#favoritesGrid").innerHTML = list.length ? list.map(card).join("") : `<div class="empty"><h3>No saved properties</h3><p>Save properties from inventory to build your presentation shortlist.</p></div>`;
}

// 4. Real-time Status Updates by Management
window.updatePropertyStatus = (id, newStatus) => {
  const p = properties.find(x => x.id === id);
  if (p) {
    p.status = newStatus;
    saveState(true);
    render();
    openProperty(id); // Refresh active view
    showToast(`Status updated to "${newStatus}" for ${p.name}`);
  }
};

// 1. "Download Property Pack" - Package all files & details into ZIP file
window.downloadPropertyPack = async (id) => {
  const p = properties.find(x => x.id === id);
  if (!p) return;

  if (typeof JSZip === "undefined") {
    alert("ZIP utility is loading. Please try again in a few seconds.");
    return;
  }

  showToast(`Compiling Property Pack for ${p.name}...`);
  const zip = new JSZip();
  const folder = zip.folder(p.name);

  // Property Information Sheet
  const infoSheet = `==================================================
PROPERTY INFORMATION SHEET
==================================================
Name: ${p.name}
Location: ${p.location}
Type: ${p.type}
Status: ${p.status}
Price: ${money(p.price)}
Bedrooms: ${p.bedrooms}
Bathrooms: ${p.bathrooms}
Developer: ${p.developer || "N/A"}

Description:
${p.description || "N/A"}

Tags: ${(p.tags || []).join(", ")}
==================================================
Generated via Elyon Real Estate Internal Portal
`;

  folder.file("Property Information Sheet.txt", infoSheet);

  // Add attached resources
  (p.resources || []).forEach(r => {
    if (r.data && r.data.includes("base64,")) {
      const base64Data = r.data.split("base64,")[1];
      folder.file(r.name || `${r.type}.pdf`, base64Data, { base64: true });
    }
  });

  const content = await zip.generateAsync({ type: "blob" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(content);
  a.download = `${p.name.replace(/[^a-z0-9]/gi, '_')}_Property_Pack.zip`;
  a.click();
};

// 7. Client Share Link Generation (Excludes internal financials)
window.shareProperty = (id) => {
  const shareUrl = `${window.location.origin}${window.location.pathname}?view_client=${id}`;
  navigator.clipboard.writeText(shareUrl).then(() => {
    showToast("Client-safe share link copied to clipboard!");
  }).catch(() => {
    prompt("Copy client link below:", shareUrl);
  });
};

// Render Property Detail Modal with Public vs. Internal Data Controls
window.openProperty = (id) => {
  const p = properties.find(x => x.id === id);
  if (!p) return;

  const roleConfig = ROLES[currentRole] || ROLES["Sales Consultant"];
  const hero = p.cover ? `<img src="${p.cover}" alt="${escapeHtml(p.name)}">` : `<div class="cover-placeholder">Elyon Real Estate</div>`;
  const video = p.video ? `<div style="margin-top:20px"><h3>Property Video</h3><video controls style="width:100%;border-radius:8px" src="${p.video}"></video></div>` : "";
  const resources = (p.resources || []).map(r => `<div class="resource"><span><strong>${escapeHtml(r.type || 'Doc')}:</strong> ${escapeHtml(r.name)}</span><a href="${r.data}" download="${escapeHtml(r.name)}">Download</a></div>`).join("");
  const tags = (p.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join("");

  // 6. Public vs Internal Information Breakdown
  let internalPanel = "";
  if (roleConfig.seeInternal) {
    const netCommission = p.price && p.commissionPct ? (p.price * (p.commissionPct / 100)) : 0;
    internalPanel = `
      <div class="internal-badge-panel">
        <h4>🔒 Internal Management Data</h4>
        <p><strong>Developer Commission Rate:</strong> ${p.commissionPct ? p.commissionPct + '%' : 'N/A'}</p>
        <p><strong>Estimated Net Commission:</strong> ${netCommission ? money(netCommission) : 'N/A'}</p>
        <p><strong>Negotiation Floor:</strong> ${p.negotiationFloor ? money(p.negotiationFloor) : 'N/A'}</p>
        ${p.internalNotes ? `<p><strong>Notes:</strong> ${escapeHtml(p.internalNotes)}</p>` : ''}
      </div>`;
  }

  // Management controls for changing availability status
  let statusControls = "";
  if (roleConfig.canEdit) {
    statusControls = `
      <div class="status-change-box">
        <label>Update Real-Time Availability:</label>
        <select onchange="updatePropertyStatus('${p.id}', this.value)">
          <option value="Available" ${p.status === 'Available' ? 'selected' : ''}>Available</option>
          <option value="Reserved" ${p.status === 'Reserved' ? 'selected' : ''}>Reserved</option>
          <option value="Sold" ${p.status === 'Sold' ? 'selected' : ''}>Sold</option>
        </select>
      </div>`;
  }

  $("#modalContent").innerHTML = `
    <div class="detail-hero">${hero}</div>
    <div class="detail-grid">
      <div>
        <p class="eyebrow">${escapeHtml(p.type)} · ${escapeHtml(p.status)}</p>
        <h2 class="detail-title">${escapeHtml(p.name)}</h2>
        <p class="muted">${escapeHtml(p.location)}${p.developer ? ' · ' + escapeHtml(p.developer) : ''}</p>
        <p>${escapeHtml(p.description || "")}</p>
        <div>${tags}</div>
        ${video}
      </div>
      <aside>
        <div class="detail-price">${money(p.price)}</div>
        <p class="muted">${p.bedrooms || "—"} bedrooms · ${p.bathrooms || "—"} bathrooms</p>
        
        ${internalPanel}
        ${statusControls}

        <button class="pack-btn" onclick="downloadPropertyPack('${p.id}')">📁 Download Property Pack</button>
        <button class="share-btn" onclick="shareProperty('${p.id}')">🔗 Share Client-Safe Link</button>

        <h3 style="margin-top:20px;">Central Document Vault</h3>
        <div class="resource-list">${resources || '<p class="muted">No documents attached.</p>'}</div>
      </aside>
    </div>`;

  $("#modal").classList.remove("hidden");
};

function showView(view) {
  $("#inventoryView").classList.toggle("hidden", view !== "inventory");
  $("#favoritesView").classList.toggle("hidden", view !== "favorites");
  $("#adminView").classList.toggle("hidden", view !== "admin");
  $$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  if (view === "favorites") renderFavorites();
}

$$(".nav-item").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
$("#addTopBtn").onclick = () => showView("admin");
$("#cancelAdd").onclick = () => showView("inventory");
$("#modalClose").onclick = () => $("#modal").classList.add("hidden");
$("#modalBackdrop").onclick = () => $("#modal").classList.add("hidden");

["searchInput", "locationFilter", "typeFilter", "statusFilter", "sortFilter"].forEach(id => $("#" + id).addEventListener("input", render));
$("#clearFilters").onclick = () => {
  $("#searchInput").value = ""; $("#locationFilter").value = ""; $("#typeFilter").value = ""; $("#statusFilter").value = ""; $("#sortFilter").value = "newest"; render();
};

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    if (!file) { resolve(""); return; }
    const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file);
  });
}

// Admin / Management Property Creation Handler
$("#propertyForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(e.target);

  const cover = await fileToDataURL(f.get("cover"));
  const video = await fileToDataURL(f.get("video"));
  
  const siteplan = await fileToDataURL(f.get("siteplan"));
  const floorplan = await fileToDataURL(f.get("floorplan"));
  const brochure = await fileToDataURL(f.get("brochure"));
  const paymentplan = await fileToDataURL(f.get("paymentplan"));

  const resources = [];
  if (siteplan) resources.push({ name: "Site Plan.pdf", type: "Site Plan", data: siteplan });
  if (floorplan) resources.push({ name: "Floor Plan.pdf", type: "Floor Plan", data: floorplan });
  if (brochure) resources.push({ name: "Brochure.pdf", type: "Brochure", data: brochure });
  if (paymentplan) resources.push({ name: "Payment Plan.pdf", type: "Payment Plan", data: paymentplan });

  const extraDocs = f.getAll("docs");
  for (const file of extraDocs) {
    if (file && file.name) {
      resources.push({ name: file.name, type: "Document", data: await fileToDataURL(file) });
    }
  }

  const p = {
    id: "p-" + Date.now(),
    name: f.get("name"),
    location: f.get("location"),
    type: f.get("type"),
    status: f.get("status"),
    price: Number(f.get("price")) || 0,
    bedrooms: Number(f.get("bedrooms")) || 0,
    bathrooms: Number(f.get("bathrooms")) || 0,
    developer: f.get("developer"),
    commissionPct: Number(f.get("commissionPct")) || 0,
    negotiationFloor: Number(f.get("negotiationFloor")) || 0,
    internalNotes: f.get("internalNotes"),
    tags: (f.get("tags") || "").split(",").map(x => x.trim()).filter(Boolean),
    description: f.get("description"),
    cover,
    video,
    resources
  };

  properties.unshift(p);
  saveState(true);
  e.target.reset();
  render();
  showView("inventory");
  openProperty(p.id);
  showToast("New property uploaded to central storage.");
});

// Check if loaded via public client URL parameter
function checkClientViewUrl() {
  const params = new URLSearchParams(window.location.search);
  const clientId = params.get("view_client");
  if (clientId) {
    currentRole = "Viewer";
    $("#roleSelect").value = "Viewer";
    render();
    openProperty(clientId);
  } else {
    render();
  }
}

checkClientViewUrl();