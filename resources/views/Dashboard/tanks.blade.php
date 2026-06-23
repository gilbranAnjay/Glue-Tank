<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>CE Glue Monitor · Gedung E</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet">
  @vite(['resources/css/glue.css', 'resources/js/glue.js'])
</head>
<body>

  <!-- ── SIDEBAR TOGGLE BUTTON ── -->
  <button class="sidebar-toggle" id="sidebarToggle" title="Buka/Tutup Sidebar">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1"/>
      <rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/>
      <rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  </button>

  <!-- ── SIDEBAR ── -->
  <aside class="sidebar" id="sidebar">

    <!-- Animated top stripe is in CSS ::before -->

    <div class="sb-logo">
      <div class="sb-logo-icon" id="sidebarLogoIcon" title="Toggle sidebar">
        <!-- Modern glue tank icon -->
        <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
          <!-- Tank body -->
          <rect x="6" y="10" width="16" height="13" rx="3" fill="rgba(255,255,255,.9)"/>
          <!-- Tank cap -->
          <rect x="9" y="7" width="10" height="4" rx="2" fill="rgba(255,255,255,.7)"/>
          <!-- Nozzle -->
          <rect x="11.5" y="4" width="5" height="4" rx="1.5" fill="rgba(255,255,255,.9)"/>
          <!-- Level indicator line -->
          <line x1="6" y1="18" x2="22" y2="18" stroke="rgba(255,92,58,.5)" stroke-width="1.5"/>
          <!-- Liquid fill (upper part is air) -->
          <rect x="7" y="18" width="14" height="4" rx="0 0 2 2" fill="rgba(255,92,58,.3)"/>
        </svg>
      </div>
      <div class="sb-logo-text">
        <span class="sb-app-name">GlueMonitor</span>
        <span class="sb-app-sub">Team CE · Gedung E</span>
      </div>
    </div>

    <nav class="sb-nav">
      <span class="sb-section-label">MENU</span>

      <a href="#" class="sb-link active" data-page="monitoring">
        <!-- Monitor icon -->
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2.5"/>
          <path d="M8 21h8M12 17v4"/>
          <path d="M7 10l3 2.5 2-2.5 3 3"/>
        </svg>
        <span>Monitoring</span>
      </a>

      <a href="#" class="sb-link" data-page="history">
        <!-- Clock history icon -->
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"/>
          <polyline points="12 7 12 12 15 15"/>
          <path d="M3.5 8.5A9 9 0 012 12"/>
        </svg>
        <span>History</span>
      </a>
    </nav>

    <div class="sb-bottom">
      <div class="sb-live">
        <span class="sb-live-dot" id="sbLiveDot"></span>
        <span id="sbLiveLabel">Live · 5s</span>
      </div>
    </div>
  </aside>

  <!-- ── MAIN ── -->
  <div class="main-wrap">

    <!-- TOPBAR -->
    <header class="topbar">
      <div class="topbar-left">
        <h2 class="page-title" id="pageTitle">Monitoring</h2>
        <div class="breadcrumb">
          Dashboard
          <svg class="breadcrumb-sep" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          <span id="breadSub">Monitoring</span>
        </div>
      </div>
      <div class="topbar-center">
        <!-- Building filter dropdown -->
        <div class="bld-dropdown" id="bldDropdown">
          <button class="bld-trigger" id="bldTrigger">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            <span id="bldTriggerLabel">Gedung E</span>
            <svg class="bld-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          <div class="bld-menu" id="bldMenu">
            <button class="bld-opt" data-building="all" data-label="Semua Gedung">
              <span class="bld-opt-dot" style="background:#9aa5b4"></span>Semua Gedung
            </button>
            <button class="bld-opt" data-building="GDG-A" data-label="Gedung A">
              <span class="bld-opt-dot" style="background:#2563eb"></span>Gedung A
            </button>
            <button class="bld-opt" data-building="GDG-B" data-label="Gedung B">
              <span class="bld-opt-dot" style="background:#7c3aed"></span>Gedung B
            </button>
            <button class="bld-opt" data-building="GDG-C" data-label="Gedung C">
              <span class="bld-opt-dot" style="background:#16a34a"></span>Gedung C
            </button>
            <button class="bld-opt" data-building="GDG-D" data-label="Gedung D">
              <span class="bld-opt-dot" style="background:#0891b2"></span>Gedung D
            </button>
            <button class="bld-opt bld-opt-sub" data-building="GDG-D1" data-label="Gedung D1">
              <span class="bld-opt-dot" style="background:#06b6d4"></span>Gedung D1
            </button>
            <button class="bld-opt bld-opt-sub" data-building="GDG-D2" data-label="Gedung D2">
              <span class="bld-opt-dot" style="background:#0e7490"></span>Gedung D2
            </button>
            <button class="bld-opt active" data-building="GDG-E" data-label="Gedung E">
              <span class="bld-opt-dot" style="background:#FF5C3A"></span>Gedung E
            </button>
            <button class="bld-opt bld-opt-sub" data-building="GDG-E1" data-label="Gedung E1">
              <span class="bld-opt-dot" style="background:#fb7185"></span>Gedung E1
            </button>
            <button class="bld-opt bld-opt-sub" data-building="GDG-E2" data-label="Gedung E2">
              <span class="bld-opt-dot" style="background:#f97316"></span>Gedung E2
            </button>
          </div>
        </div>
      </div>
      <div class="topbar-right">
        <div class="clock-wrap">
          <span class="clock-t" id="clockTime">--:--:--</span>
          <span class="clock-d" id="clockDate">--/--/----</span>
        </div>
      </div>
    </header>

    <!-- ══ PAGE: MONITORING ══ -->
    <div class="page-content active" id="page-monitoring">

      <!-- Summary strip -->
      <div class="summary-strip">
        <div class="sum-card">
          <div class="sum-icon sum-icon-total">
            <!-- Injected by JS -->
          </div>
          <div>
            <div class="sum-val" id="s-total">—</div>
            <div class="sum-lbl">Total Tangki</div>
          </div>
        </div>
        <div class="sum-card">
          <div class="sum-icon sum-icon-ok">
          </div>
          <div>
            <div class="sum-val ok-val" id="s-ok">—</div>
            <div class="sum-lbl">Normal</div>
          </div>
        </div>
        <div class="sum-card">
          <div class="sum-icon sum-icon-warn">
          </div>
          <div>
            <div class="sum-val warn-val" id="s-warn">—</div>
            <div class="sum-lbl">Peringatan</div>
          </div>
        </div>
        <div class="sum-card">
          <div class="sum-icon sum-icon-err">
          </div>
          <div>
            <div class="sum-val err-val" id="s-err">—</div>
            <div class="sum-lbl">Kritis</div>
          </div>
        </div>
        <div class="sum-card sum-card-avg">
          <div class="sum-avg-ring" id="avgRingWrap">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(0,0,0,.06)" stroke-width="6"/>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#FF5C3A" stroke-width="6"
                stroke-dasharray="163.4" stroke-dashoffset="163.4"
                stroke-linecap="round" transform="rotate(-90 32 32)"
                id="avgArc"
                style="transition: stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)"/>
            </svg>
            <span class="avg-center-val" id="s-avg">—</span>
          </div>
          <div>
            <div class="sum-val" id="s-avg-label">— <small>%</small></div>
            <div class="sum-lbl">Rata-rata Level</div>
          </div>
        </div>
      </div>

      <!-- Filter row -->
      <div class="filter-row">
        <div class="filter-tabs">
          <button class="ftab active" data-filter="all">Semua</button>
          <button class="ftab" data-filter="HABIS">
            <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--err);margin-right:5px;vertical-align:middle"></span>Kritis
          </button>
          <button class="ftab" data-filter="WARNING">
            <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--warn);margin-right:5px;vertical-align:middle"></span>Peringatan
          </button>
          <button class="ftab" data-filter="NORMAL">
            <span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--ok);margin-right:5px;vertical-align:middle"></span>Normal
          </button>
        </div>
        <div class="sort-wrap">
          <label for="sortSel">Urutkan</label>
          <select id="sortSel">
            <option value="level-asc">Level ↑ Terendah</option>
            <option value="level-desc">Level ↓ Tertinggi</option>
            <option value="id-asc">ID A–Z</option>
          </select>
        </div>
      </div>

      <!-- Alert banner -->
      <div class="alert-bar" id="alertBar" style="display:none">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10.3 4.5L3.1 17a2 2 0 001.7 3h14.4a2 2 0 001.7-3L13.7 4.5a2 2 0 00-3.4 0z"/>
          <path d="M12 10v4"/><circle cx="12" cy="17.5" r=".8" fill="currentColor"/>
        </svg>
        <span id="alertMsg"></span>
      </div>

      <!-- Cards grid -->
      <div class="cards-grid" id="cardsGrid">
        <div class="skel"></div><div class="skel"></div>
        <div class="skel"></div><div class="skel"></div>
      </div>

    </div><!-- /monitoring -->

    <!-- ══ PAGE: HISTORY ══ -->
    <div class="page-content" id="page-history">
      <div class="section-head">
        <h3>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="9"/>
            <polyline points="12 7 12 12 15 15"/>
          </svg>
          History Level Glue
        </h3>
        <div class="trend-controls">
          <select id="histDevice"><option value="all">Semua Mesin</option></select>
          <button id="downloadHistPptBtn" class="download-btn" type="button">Download PPT</button>
        </div>
      </div>

      <!-- Filter note -->
      <div class="hist-note">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><circle cx="12" cy="16" r="1" fill="currentColor"/></svg>
        Menampilkan hanya alarm dengan level
        <span class="hist-note-badge">0% - 10%</span>
      </div>

      <div class="hist-table-wrap">
        <table class="hist-table" id="histTable">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Device ID</th>
              <th>Level (%)</th>
              <th>Status</th>
              <th>Gedung</th>
            </tr>
          </thead>
          <tbody id="histBody">
            <tr><td colspan="5" class="hist-empty">Belum ada alarm history (level 0-10%).</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="main-footer">
      <span id="lastUpdated">Menunggu data…</span>
      <span>Auto-refresh 5 detik · Sensor ultrasonik</span>
    </div>

  </div><!-- /main-wrap -->

</body>
</html>
