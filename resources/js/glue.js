/* ═══════════════════════════════════════════
   CE Glue Monitor v3 — glue.js
   Light theme · Gedung E · History
   Sidebar toggle · Modern trend chart (REMOVED)
═══════════════════════════════════════════ */
import PptxGenJS from "pptxgenjs";

("use strict");

/* ── Config ── */
const API_URL = "/api/tanks";
const HISTORY_API_URL = "/api/glue-data";
const POLL_MS = 5000;
const WARN_LVL = 30;
const ERR_LVL = 10;
const CIRC = 2 * Math.PI * 40;
const ARC_CIRC = 2 * Math.PI * 26;
const PPT_TEMPLATE_NAME = "GlueMonitorHistoryTemplate";

/* Building assignment – tambahkan GDG-E */
const BUILDING_MAP = {
    "PF-A01": "GDG-A",
    "PF-A02": "GDG-A",
    "PF-B01": "GDG-B",
    "PF-B02": "GDG-B",
    "PF-C01": "GDG-C",
    "PF-C02": "GDG-C",
    "PF-D01": "GDG-B",
    "PF-D02": "GDG-C",
    "PF-E01": "GDG-E",
    "PF-E02": "GDG-E",
    "PF-E03": "GDG-E",
    "PF-E04": "GDG-E",
};

function getCellBuilding(id) {
    const match = id.match(/^CELL-E-?(\d+)$/);
    if (!match) return null;

    const cellNo = Number.parseInt(match[1], 10);
    if (cellNo >= 1 && cellNo <= 16) return "GDG-E1";
    if (cellNo >= 51 && cellNo <= 74) return "GDG-E2";

    return "GDG-E";
}

function getBuilding(id) {
    const tankChannel = splitTankChannel(id);
    const baseId = tankChannel ? tankChannel.baseId : id;
    const explicit = BUILDING_MAP[baseId];
    if (explicit) return explicit;
    const cellBuilding = getCellBuilding(baseId);
    if (cellBuilding) return cellBuilding;
    const splitCellMatch = baseId.match(/^CELL-([A-Z][12])-\d+$/);
    if (splitCellMatch) return `GDG-${splitCellMatch[1]}`;
    const cellMatch = baseId.match(/^CELL-([A-Z])\d+$/);
    if (cellMatch) return `GDG-${cellMatch[1]}`;
    const match = baseId.match(/^ESP32-TANK-(\d+)$/);
    if (match) return "GDG-E";
    return "GDG-E";
}

function getBuildingCode(id) {
    const building = getBuilding(id);
    const match = building.match(/^GDG-([A-Z][12]?)$/);
    return match ? match[1] : "E";
}

function splitTankChannel(id) {
    const match = id.match(/^(.+)-([AB])$/);
    if (!match) return null;
    if (!/^(ESP32-TANK-\d+|CELL-[A-Z][12]?-?\d+)$/.test(match[1])) return null;

    return {
        baseId: match[1],
        tank: match[2],
    };
}

function getTankChannelLabel(id) {
    const channel = splitTankChannel(id);
    return channel
        ? `${getCellLabel(channel.baseId)} Tank ${channel.tank}`
        : null;
}

function getCellLabel(id) {
    const channel = splitTankChannel(id);
    if (channel) return getCellLabel(channel.baseId);

    const splitCellMatch = id.match(/^CELL-([A-Z][12])-(\d+)$/);
    if (splitCellMatch)
        return `CELL-${splitCellMatch[1]}-${splitCellMatch[2].padStart(2, "0")}`;

    const cellMatch = id.match(/^CELL-([A-Z])(\d+)$/);
    if (cellMatch)
        return `CELL-${cellMatch[1]}${cellMatch[2].padStart(2, "0")}`;

    const tankMatch = id.match(/^ESP32-TANK-(\d+)$/);
    if (tankMatch) {
        const code = getBuildingCode(id);
        return code.length > 1
            ? `CELL-${code}-${tankMatch[1].padStart(2, "0")}`
            : `CELL-${code}${tankMatch[1].padStart(2, "0")}`;
    }

    const pfMatch = id.match(/^PF-([A-Z])(\d+)$/);
    if (pfMatch) return `CELL-${pfMatch[1]}${pfMatch[2].padStart(2, "0")}`;

    return id;
}

function getDeviceLabel(id) {
    return getTankChannelLabel(id) || getCellLabel(id);
}

function matchesBuilding(item, building) {
    const itemBuilding = getBuilding(item.device_id);
    if (building === "all" || itemBuilding === building) return true;

    const parentMatch = building.match(/^GDG-([A-Z])$/);
    return parentMatch
        ? itemBuilding.startsWith(`GDG-${parentMatch[1]}`)
        : false;
}

function getVisibleData(data) {
    return data.filter((d) => matchesBuilding(d, currentBldg));
}

/* ── Mock data – include GDG-E devices ── */
const mockState = {};
const MOCK_IDS = ["PF-E01", "PF-E02", "PF-E03", "PF-E04", "PF-B01", "PF-C01"];
function getMock() {
    return MOCK_IDS.map((id) => {
        let lv = mockState[id];
        if (lv == null) lv = Math.floor(Math.random() * 75) + 15;
        else lv = Math.max(2, lv - Math.floor(Math.random() * 4));
        mockState[id] = lv;
        const level = lv;
        const level_ok =
            level <= ERR_LVL
                ? "HABIS"
                : level <= WARN_LVL
                  ? "WARNING"
                  : "NORMAL";
        return { device_id: id, level, level_ok };
    });
}

/* ── State ── */
let allData = [];
let currentFilter = "all";
let currentSort = "level-asc";
let currentBldg = localStorage.getItem("selectedBuilding") || "GDG-E";
let currentPage = "monitoring";
let history = [];
let sidebarCollapsed = false;
let lastLevelByDevice = {};

/* ── DOM ── */
const cardsGrid = document.getElementById("cardsGrid");
const alertBar = document.getElementById("alertBar");
const alertMsg = document.getElementById("alertMsg");
const lastUpd = document.getElementById("lastUpdated");
const sbLiveDot = document.getElementById("sbLiveDot");
const sbLiveLbl = document.getElementById("sbLiveLabel");
const sidebar = document.getElementById("sidebar");
const mainWrap = document.querySelector(".main-wrap");
const toggleBtn = document.getElementById("sidebarToggle");

/* ── Clock ── */
function tickClock() {
    const n = new Date();
    document.getElementById("clockTime").textContent = n.toLocaleTimeString(
        "id-ID",
        { hour: "2-digit", minute: "2-digit", second: "2-digit" },
    );
    document.getElementById("clockDate").textContent = n.toLocaleDateString(
        "id-ID",
        { weekday: "long", year: "numeric", month: "long", day: "numeric" },
    );
}
tickClock();
setInterval(tickClock, 1000);

/* ── Add tooltips for mini sidebar ── */
function addSidebarTooltips() {
    const links = document.querySelectorAll(".sb-link");
    const linkTexts = {
        monitoring: "Monitoring",
        history: "History",
    };

    links.forEach((link) => {
        const page = link.dataset.page;
        if (page && linkTexts[page]) {
            link.setAttribute("data-tooltip", linkTexts[page]);
        }
    });
}

/* ── Sidebar toggle ── */
function toggleSidebar() {
    sidebarCollapsed = !sidebarCollapsed;
    sidebar.classList.toggle("collapsed", sidebarCollapsed);
    mainWrap.classList.toggle("expanded", sidebarCollapsed);
    toggleBtn.classList.toggle("collapsed", sidebarCollapsed);

    // Animate toggle button icon
    if (sidebarCollapsed) {
        toggleBtn.style.left = "20px";
    } else {
        toggleBtn.style.left = "calc(var(--sb-w) - 12px)";
    }

    // Trigger resize event for any responsive elements
    if (window.dispatchEvent) {
        window.dispatchEvent(new Event("resize"));
    }
}

if (toggleBtn) {
    toggleBtn.addEventListener("click", toggleSidebar);
}

/* ── Status helpers ── */
function statusOf(level_ok) {
    if (level_ok === "HABIS")
        return {
            cardCls: "c-err",
            badge: "b-err",
            label: "Kritis",
            msg: "Segera isi ulang!",
            msgCls: "msg-err",
            color: "#dc2626",
        };
    if (level_ok === "WARNING")
        return {
            cardCls: "c-warn",
            badge: "b-warn",
            label: "Peringatan",
            msg: "Hampir habis",
            msgCls: "msg-warn",
            color: "#d97706",
        };
    return {
        cardCls: "c-ok",
        badge: "b-ok",
        label: "Normal",
        msg: "Operasi normal",
        msgCls: "msg-ok",
        color: "#16a34a",
    };
}
function levelStatus(level) {
    return level <= ERR_LVL
        ? "HABIS"
        : level <= WARN_LVL
          ? "WARNING"
          : "NORMAL";
}
function kondisiText(lo) {
    if (lo === "HABIS") return "Perlu isi ulang";
    if (lo === "WARNING") return "Hampir habis";
    return "Aman";
}

/* ── Gauge dashoffset ── */
function gaugeOffset(pct) {
    return CIRC - (pct / 100) * CIRC;
}

function tankRowsHtml(item) {
    return item.tanks
        .map((tank) => {
            const st = statusOf(tank.level_ok);
            return `
        <div class="dual-tank-row" data-tank="${tank.tank}">
          <div class="dual-tank-main">
            <div class="dual-tank-name">Tank ${tank.tank}</div>
            <div class="dual-tank-status" style="color:${st.color}">${kondisiText(tank.level_ok)}</div>
          </div>
          <div class="dual-tank-meter">
            <div class="mini-bar"><div class="mini-fill" style="width:${tank.level}%;background:${st.color}"></div></div>
            <div class="dual-tank-meta">
              <span class="tc-sv">${tank.level} / 100%</span>
              <span class="tc-badge ${st.badge}"><span class="bdot"></span>${st.label}</span>
            </div>
          </div>
        </div>`;
        })
        .join("");
}

/* ── Summary icons (modern SVG) ── */
const ICON_TOTAL = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <rect x="2" y="7" width="9" height="9" rx="2"/><rect x="13" y="7" width="9" height="9" rx="2"/>
  <rect x="2" y="2" width="9" height="3" rx="1"/><rect x="13" y="2" width="9" height="3" rx="1"/>
  <line x1="6.5" y1="16" x2="6.5" y2="22"/><line x1="17.5" y1="16" x2="17.5" y2="22"/>
</svg>`;

const ICON_OK = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>
</svg>`;

const ICON_WARN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M10.3 4.5L3.1 17a2 2 0 001.7 3h14.4a2 2 0 001.7-3L13.7 4.5a2 2 0 00-3.4 0z"/>
  <path d="M12 10v4"/><circle cx="12" cy="17.5" r=".8" fill="currentColor"/>
</svg>`;

const ICON_ERR = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="9"/>
  <path d="M15 9l-6 6M9 9l6 6"/>
</svg>`;

/* ── Render summary ── */
function renderSummary(data) {
    let ok = 0,
        warn = 0,
        err = 0,
        sum = 0;
    data.forEach((d) => {
        sum += d.level;
        if (d.level_ok === "NORMAL") ok++;
        else if (d.level_ok === "WARNING") warn++;
        else err++;
    });

    const n = data.length;
    const avg = n > 0 ? Math.round((sum / n) * 10) / 10 : 0;

    document.getElementById("s-total").textContent = n;
    document.getElementById("s-ok").textContent = ok;
    document.getElementById("s-warn").textContent = warn;
    document.getElementById("s-err").textContent = err;
    document.getElementById("s-avg-label").innerHTML = `${avg}<small>%</small>`;
    document.getElementById("s-avg").textContent = avg + "%";

    // Update icons
    const icons = {
        total: ICON_TOTAL,
        ok: ICON_OK,
        warn: ICON_WARN,
        err: ICON_ERR,
    };
    ["total", "ok", "warn", "err"].forEach((k) => {
        const el = document.querySelector(`.sum-icon-${k}`);
        if (el) el.innerHTML = icons[k];
    });

    /* Arc ring */
    const arc = document.getElementById("avgArc");
    if (arc) arc.style.strokeDashoffset = ARC_CIRC - (avg / 100) * ARC_CIRC;

    /* Alert */
    const crits = data
        .filter((d) => d.level_ok === "HABIS")
        .map((d) => getDeviceLabel(d.device_id));
    if (crits.length) {
        alertMsg.textContent = `PERHATIAN: ${crits.length} mesin kritis → ${crits.join(", ")} — segera isi ulang!`;
        alertBar.style.display = "flex";
    } else {
        alertBar.style.display = "none";
    }
}

function createCardHtml(item, idx, now) {
    const st = statusOf(item.level_ok);
    const off = gaugeOffset(item.level);
    const bld = getCellLabel(item.device_id);
    const urg =
        item.level_ok === "HABIS"
            ? `<div class="urg-banner">⚠ ISI ULANG SEGERA</div>`
            : "";
    const hasDualTanks = Array.isArray(item.tanks) && item.tanks.length > 0;
    const cardBody = hasDualTanks
        ? `
      <div class="dual-tank-list">
        ${tankRowsHtml(item)}
        <div class="tc-stat-row dual-summary">
          <span class="tc-sk">Gedung</span>
          <span class="tc-sv building-val">${bld}</span>
        </div>
      </div>`
        : `
      <div class="tc-body">
        <div class="tc-gauge">
          <svg width="90" height="90" viewBox="0 0 90 90">
            <circle class="gauge-track" cx="45" cy="45" r="40"/>
            <circle class="gauge-fill" cx="45" cy="45" r="40"
              stroke="${st.color}"
              stroke-dasharray="${CIRC}"
              stroke-dashoffset="${off}"
              stroke-linecap="round"/>
          </svg>
          <div class="gauge-center">
            <span class="gauge-pct" style="color:${st.color}">${item.level}</span>
            <span class="gauge-sym">%</span>
          </div>
        </div>

        <div class="tc-stats">
          <div class="mini-bar"><div class="mini-fill" style="width:${item.level}%;background:${st.color}"></div></div>
          <div class="tc-stat-row">
            <span class="tc-sk">Kondisi</span>
            <span class="tc-sv kondisi-text" style="color:${st.color}">${kondisiText(item.level_ok)}</span>
          </div>
          <div class="tc-stat-row">
            <span class="tc-sk">Status</span>
            <span class="tc-sv status-val">${item.level_ok}</span>
          </div>
          <div class="tc-stat-row">
            <span class="tc-sk">Level</span>
            <span class="tc-sv level-val">${item.level} / 100%</span>
          </div>
          <div class="tc-stat-row">
            <span class="tc-sk">Gedung</span>
            <span class="tc-sv building-val">${bld}</span>
          </div>
        </div>
      </div>`;

    return `
    <div class="tank-card ${st.cardCls}" data-device-id="${item.device_id}" style="animation-delay:${idx * 0.06}s">
      <div class="tc-head">
        <div>
          <div class="tc-id">${getDeviceLabel(item.device_id)}</div>
          <div class="tc-sub">Pressure-Feed</div>
        </div>
        <span class="tc-badge ${st.badge}"><span class="bdot"></span>${st.label}</span>
      </div>
      ${urg}

      ${cardBody}

      <div class="tc-foot">
        <span class="tc-time">⏱ ${now}</span>
        <span class="tc-msg ${st.msgCls}">${st.msg}</span>
      </div>
    </div>`;
}

function canReuseCards(filtered) {
    const existing = Array.from(
        cardsGrid.querySelectorAll(".tank-card[data-device-id]"),
    );
    if (existing.length !== filtered.length) return false;
    return existing.every(
        (card, index) => card.dataset.deviceId === filtered[index].device_id,
    );
}

function updateCard(card, item, idx, now) {
    const isDualCard = card.querySelector(".dual-tank-list");
    if (Array.isArray(item.tanks) || isDualCard) {
        card.outerHTML = createCardHtml(item, idx, now);
        return;
    }

    const st = statusOf(item.level_ok);
    const off = gaugeOffset(item.level);

    // Only update className if status changed (to preserve animation)
    const newCardCls = `tank-card ${st.cardCls}`;
    if (card.className !== newCardCls) {
        card.className = newCardCls;
    }
    card.dataset.deviceId = item.device_id;

    const badge = card.querySelector(".tc-badge");
    if (badge) {
        badge.className = `tc-badge ${st.badge}`;
        badge.innerHTML = `<span class="bdot"></span>${st.label}`;
    }

    const urg = card.querySelector(".urg-banner");
    if (item.level_ok === "HABIS") {
        if (!urg) {
            const tag = document.createElement("div");
            tag.className = "urg-banner";
            tag.innerHTML = `<i class="ti ti-alert-triangle"></i> ISI ULANG SEGERA`;
            const tcHead = card.querySelector(".tc-head");
            tcHead.insertAdjacentElement("afterend", tag);
        }
    } else if (urg) {
        urg.remove();
    }

    const gaugeFill = card.querySelector(".gauge-fill");
    if (gaugeFill) {
        gaugeFill.style.stroke = st.color;
        gaugeFill.style.strokeDashoffset = off;
    }

    const pct = card.querySelector(".gauge-pct");
    if (pct) {
        pct.textContent = item.level;
        pct.style.color = st.color;
    }

    const kondisi = card.querySelector(".kondisi-text");
    if (kondisi) {
        kondisi.textContent = kondisiText(item.level_ok);
        kondisi.style.color = st.color;
    }

    const statusVal = card.querySelector(".status-val");
    if (statusVal) statusVal.textContent = item.level_ok;

    const levelVal = card.querySelector(".level-val");
    if (levelVal) levelVal.textContent = `${item.level} / 100%`;

    const buildingVal = card.querySelector(".building-val");
    if (buildingVal) buildingVal.textContent = getCellLabel(item.device_id);

    const deviceIdVal = card.querySelector(".tc-id");
    if (deviceIdVal) deviceIdVal.textContent = getDeviceLabel(item.device_id);

    const miniFill = card.querySelector(".mini-fill");
    if (miniFill) {
        miniFill.style.width = `${item.level}%`;
        miniFill.style.background = st.color;
    }

    const msg = card.querySelector(".tc-msg");
    if (msg) {
        msg.className = `tc-msg ${st.msgCls}`;
        msg.textContent = st.msg;
    }

    const time = card.querySelector(".tc-time");
    if (time) time.textContent = `⏱ ${now}`;
}

function renderCards(data) {
    const now = new Date().toLocaleTimeString("id-ID");
    let filtered = [...data];
    if (currentFilter !== "all")
        filtered = filtered.filter((d) => d.level_ok === currentFilter);
    if (currentBldg !== "all")
        filtered = filtered.filter((d) => matchesBuilding(d, currentBldg));
    if (currentSort === "level-asc") filtered.sort((a, b) => a.level - b.level);
    if (currentSort === "level-desc")
        filtered.sort((a, b) => b.level - a.level);
    if (currentSort === "id-asc")
        filtered.sort((a, b) => a.device_id.localeCompare(b.device_id));

    if (!filtered.length) {
        cardsGrid.innerHTML =
            '<p class="grid-empty">Tidak ada mesin yang sesuai filter.</p>';
        return;
    }

    if (!canReuseCards(filtered)) {
        cardsGrid.innerHTML = filtered
            .map((item, idx) => createCardHtml(item, idx, now))
            .join("");
        return;
    }

    const cards = Array.from(
        cardsGrid.querySelectorAll(".tank-card[data-device-id]"),
    );
    cards.forEach((card, idx) => updateCard(card, filtered[idx], idx, now));
}

/* ── History log from database ── */
function formatHistoryTime(value) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
}

function getHistoryBaseId(id) {
    const channel = splitTankChannel(id);
    return channel ? channel.baseId : id;
}

function formatHistoryLevels(row) {
    if (!row.tank_levels) return `${row.level}%`;

    const parts = ["A", "B"]
        .filter((tank) => row.tank_levels[tank])
        .map((tank) => `Tank ${tank}: ${row.tank_levels[tank].level}%`);

    return parts.length ? parts.join(" | ") : `${row.level}%`;
}

function normalizeHistoryRows(data) {
    const grouped = new Map();

    sanitize(data)
        .filter((d) => d.level <= ERR_LVL)
        .forEach((d) => {
            const channel = splitTankChannel(d.device_id);
            const baseId = getHistoryBaseId(d.device_id);
            const ts = formatHistoryTime(d.created_at);
            const key = `${baseId}|${ts}`;

            if (!grouped.has(key)) {
                grouped.set(key, {
                    ts,
                    device_id: baseId,
                    level: d.level,
                    level_ok: d.level_ok || levelStatus(d.level),
                    building: getCellLabel(baseId),
                    tank_levels: {},
                });
            }

            const row = grouped.get(key);
            if (d.level < row.level) {
                row.level = d.level;
                row.level_ok = d.level_ok || levelStatus(d.level);
            }

            if (channel) {
                row.tank_levels[channel.tank] = {
                    level: d.level,
                    level_ok: d.level_ok || levelStatus(d.level),
                };
            }
        });

    return Array.from(grouped.values());
}

async function loadHistory() {
    const tbody = document.getElementById("histBody");
    if (tbody) {
        tbody.innerHTML =
            '<tr><td colspan="5" class="hist-empty">Memuat history...</td></tr>';
    }

    try {
        const res = await fetch(HISTORY_API_URL, {
            signal: AbortSignal.timeout(3500),
        });
        if (!res.ok) throw new Error(res.status);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("invalid");

        history = normalizeHistoryRows(data);
        populateDeviceSelects(history);
        renderHistoryTable();
    } catch {
        if (tbody) {
            tbody.innerHTML =
                '<tr><td colspan="5" class="hist-empty">Gagal memuat history dari server.</td></tr>';
        }
    }
}

function renderHistoryTable() {
    const sel = document.getElementById("histDevice")?.value || "all";
    const rows =
        sel === "all" ? history : history.filter((h) => h.device_id === sel);
    const tbody = document.getElementById("histBody");
    if (!tbody) return;
    if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="hist-empty">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:.3;margin-bottom:8px;display:block;margin-left:auto;margin-right:auto">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
      </svg>
      Belum ada alarm history (level 0-10%).
    </td></tr>`;
        return;
    }
    const status = (r) => levelStatus(r.level);
    const bCls = (lo) =>
        lo === "HABIS" ? "hb-err" : lo === "WARNING" ? "hb-warn" : "hb-ok";
    const histLabel = (lo) => lo;
    tbody.innerHTML = rows
        .slice(0, 100)
        .map((r) => {
            const st = status(r);
            return `
    <tr>
      <td>${r.ts}</td>
      <td>${getCellLabel(r.device_id)}</td>
      <td><strong style="color:var(--warn)">${formatHistoryLevels(r)}</strong></td>
      <td><span class="hist-badge ${bCls(st)}">${histLabel(st)}</span></td>
      <td>${r.building}</td>
    </tr>`;
        })
        .join("");
}

/* ── Populate device selects ── */
function populateDeviceSelects(data) {
    // Only for history device select
    const histEl = document.getElementById("histDevice");
    if (histEl) {
        const cur = histEl.value;
        const ids = [...new Set(data.map((d) => d.device_id))].sort();
        histEl.innerHTML =
            '<option value="all">Semua Mesin</option>' +
            ids
                .map(
                    (id) =>
                        `<option value="${id}">${getCellLabel(id)}</option>`,
                )
                .join("");
        if (ids.includes(cur)) histEl.value = cur;
    }
}

function chunkArray(arr, size) {
    const chunks = [];
    for (let i = 0; i < arr.length; i += size) {
        chunks.push(arr.slice(i, i + size));
    }
    return chunks;
}

function registerPptTemplate(pptx) {
    const objects = [];
    objects.push({
        rect: {
            x: 0,
            y: 0,
            w: "100%",
            h: 0.8,
            fill: { color: "FF5C3A" },
            line: { color: "FF5C3A" },
        },
    });
    objects.push({
        text: {
            text: "REPORT HISTORY GLUE",
            options: {
                x: 0.5,
                y: 0.15,
                w: 8.5,
                h: 0.5,
                fontSize: 20,
                bold: true,
                color: "FFFFFF",
            },
        },
    });
    objects.push({
        text: {
            text: "History Level Glue",
            options: {
                x: 0.5,
                y: 0.55,
                w: 8.5,
                h: 0.35,
                fontSize: 11,
                color: "FFFFFF",
            },
        },
    });

    // Footer / small credit
    objects.push({
        text: {
            text: "Generated by Glue Monitor",
            options: {
                x: 0.5,
                y: 6.9,
                w: 9,
                h: 0.25,
                fontSize: 9,
                color: "888888",
            },
        },
    });

    pptx.defineSlideMaster({
        title: PPT_TEMPLATE_NAME,
        background: { color: "F7F9FC" },
        objects,
    });
}

function buildHistoryPpt() {
    const sel = document.getElementById("histDevice")?.value || "all";
    const rows = (
        sel === "all" ? history : history.filter((h) => h.device_id === sel)
    ).slice(0, 200);
    const heading = sel === "all" ? "Semua Mesin" : `Mesin ${sel}`;
    const pptx = new PptxGenJS();

    registerPptTemplate(pptx);

    const tableHeader = [
        ["Waktu", "Device ID", "Level (%)", "Status", "Gedung"],
    ];
    const rowData = rows.map((r) => [
        r.ts,
        getCellLabel(r.device_id),
        formatHistoryLevels(r),
        r.level_ok,
        r.building,
    ]);
    const chunks = chunkArray(rowData, 20);

    if (!chunks.length || (chunks.length === 1 && chunks[0].length === 0)) {
        const slide = pptx.addSlide({ masterName: PPT_TEMPLATE_NAME });
        slide.addText("Tidak ada data history untuk diunduh.", {
            x: 0.5,
            y: 2.5,
            fontSize: 14,
            color: "999999",
        });
    } else {
        chunks.forEach((chunk) => {
            const slide = pptx.addSlide({ masterName: PPT_TEMPLATE_NAME });
            slide.addText(`REPORT HISTORY GLUE — ${heading}`, {
                x: 0.5,
                y: 1.0,
                w: 8.5,
                fontSize: 16,
                bold: true,
                color: "363636",
            });
            slide.addText(
                `Diunduh pada ${new Date().toLocaleString("id-ID")}`,
                {
                    x: 0.5,
                    y: 1.45,
                    w: 8.5,
                    fontSize: 10,
                    color: "666666",
                },
            );
            slide.addTable(tableHeader.concat(chunk), {
                x: 0.5,
                y: 1.9,
                w: 9,
                border: { pt: 1, color: "CCCCCC" },
                fill: "FFFFFF",
                fontSize: 10,
                color: "333333",
                valign: "middle",
                autoPage: false,
                rowH: 0.35,
                colW: [2.2, 2, 1.4, 1.8, 1.6],
                bandedRows: true,
                bandedColumns: false,
                fillCell: { color: "F8F8F8" },
                fillHeader: { color: "F4F4F4" },
            });
        });
    }

    const fileName = `history-glue-${sel === "all" ? "semua" : sel}.pptx`;
    return pptx.writeFile({ fileName });
}

function downloadHistoryPpt() {
    if (!history.length) {
        alert("Belum ada data history untuk diunduh.");
        return;
    }
    const btn = document.getElementById("downloadHistPptBtn");
    if (btn) btn.disabled = true;
    buildHistoryPpt().finally(() => {
        if (btn) btn.disabled = false;
    });
}

/* ── Sanitize raw API data ── */
function sanitize(data) {
    return data.map((d) => {
        const tanks = Array.isArray(d.tanks)
            ? d.tanks.map((tank) => {
                  const rawTankLevel = parseFloat(tank.level);
                  const level = isNaN(rawTankLevel)
                      ? 0
                      : Math.min(100, Math.max(0, Math.round(rawTankLevel)));

                  return {
                      ...tank,
                      tank: tank.tank || "-",
                      level,
                      level_ok: levelStatus(level),
                  };
              })
            : null;
        const raw = parseFloat(
            tanks && tanks.length
                ? Math.min(...tanks.map((tank) => tank.level))
                : d.level,
        );
        const level = isNaN(raw)
            ? 0
            : Math.min(100, Math.max(0, Math.round(raw)));
        return { ...d, level, level_ok: levelStatus(level), tanks };
    });
}

/* ── Main render ── */
function render(rawData) {
    const data = sanitize(rawData);
    allData = data;
    const now = new Date().toLocaleTimeString("id-ID");
    renderSummary(getVisibleData(data));
    renderCards(data);
    populateDeviceSelects(history.length ? history : data);
    if (currentPage === "history") loadHistory();
    lastUpd.textContent = "Diperbarui: " + now;
}

/* ── Fetch ── */
async function load() {
    try {
        const res = await fetch(API_URL, { signal: AbortSignal.timeout(3500) });
        if (!res.ok) throw new Error(res.status);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("invalid");
        setLive(true);
        render(data);
    } catch {
        setLive(true);
        render(getMock());
    }
}
function setLive(on) {
    sbLiveDot.className = "sb-live-dot" + (on ? "" : " off");
    sbLiveLbl.textContent = on ? "Live · 5s" : "Offline";
}

/* ── Page navigation ── */
function goPage(name) {
    currentPage = name;
    document
        .querySelectorAll(".page-content")
        .forEach((p) => p.classList.remove("active"));
    document.getElementById("page-" + name)?.classList.add("active");
    document.querySelectorAll(".sb-link").forEach((l) => {
        l.classList.toggle("active", l.dataset.page === name);
    });
    const labels = { monitoring: "Monitoring", history: "History" };
    document.getElementById("pageTitle").textContent = labels[name] || name;
    document.getElementById("breadSub").textContent = labels[name] || name;

    if (name === "history") loadHistory();
}

/* ── Event listeners ── */
document.querySelectorAll(".sb-link").forEach((l) =>
    l.addEventListener("click", (e) => {
        e.preventDefault();
        goPage(l.dataset.page);
    }),
);

document.querySelectorAll(".ftab").forEach((b) =>
    b.addEventListener("click", () => {
        document
            .querySelectorAll(".ftab")
            .forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        currentFilter = b.dataset.filter;
        renderCards(allData);
    }),
);

document.getElementById("sortSel").addEventListener("change", (e) => {
    currentSort = e.target.value;
    renderCards(allData);
});

/* ── Building dropdown ── */
const bldDropdown = document.getElementById("bldDropdown");
const bldTrigger = document.getElementById("bldTrigger");
const bldMenu = document.getElementById("bldMenu");
const bldTriggerLabel = document.getElementById("bldTriggerLabel");

if (bldTrigger) {
    bldTrigger.addEventListener("click", (e) => {
        e.stopPropagation();
        bldDropdown.classList.toggle("open");
    });
    document.addEventListener("click", () =>
        bldDropdown.classList.remove("open"),
    );
    if (bldMenu) bldMenu.addEventListener("click", (e) => e.stopPropagation());
}

document.querySelectorAll(".bld-opt").forEach((b) =>
    b.addEventListener("click", () => {
        document
            .querySelectorAll(".bld-opt")
            .forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        currentBldg = b.dataset.building;
        localStorage.setItem("selectedBuilding", currentBldg); // ← tambahkan ini
        bldTriggerLabel.textContent = b.dataset.label;
        bldDropdown.classList.remove("open");
        renderCards(allData);
        renderSummary(getVisibleData(allData));
    }),
);

if (document.getElementById("histDevice")) {
    document
        .getElementById("histDevice")
        .addEventListener("change", renderHistoryTable);
}
const downloadHistPptBtn = document.getElementById("downloadHistPptBtn");
if (downloadHistPptBtn) {
    downloadHistPptBtn.addEventListener("click", downloadHistoryPpt);
}
function syncBuildingUI() {
    const saved = currentBldg;
    const matchingOpt = document.querySelector(
        `.bld-opt[data-building="${saved}"]`,
    );
    if (matchingOpt) {
        document
            .querySelectorAll(".bld-opt")
            .forEach((x) => x.classList.remove("active"));
        matchingOpt.classList.add("active");
        if (bldTriggerLabel) {
            bldTriggerLabel.textContent = matchingOpt.dataset.label;
        }
    }
}

/* ── Initialize tooltips and boot ── */
addSidebarTooltips();
syncBuildingUI(); // ← TAMBAHKAN INI
load();
setInterval(load, POLL_MS);
