/* ==========================================================================
   Amecaji Map — Main Public Web Application Module
   Static GitHub Pages compatible (zero build step)
   ========================================================================== */
(function () {
  "use strict";

  // ── Public Web Configuration (외부 제보 폼 링크 연결용) ──
  const PUBLIC_CONFIG = {
    siteUrl: "https://hyper5401.github.io/amecaji-map/",
    // Google Form / Tally / Notion Form 등 외부 제보 링크가 준비되면 아래에 URL만 넣으면 바로 연결됩니다.
    reportUrl: "",
    githubIssuesUrl: "https://github.com/hyper5401/amecaji-map/issues/new"
  };

  const Search = window.AmecajiSearch;

  // Datasets (loaded asynchronously from data/*.json)
  let RAW_DATA = { shops: [], services: [] };
  let EMBEDDED_RAW_BACKUP = { shops: [], services: [] };
  let TREND_DATA = null;
  let EMBEDDED_TREND_BACKUP = null;
  let GEO_OFFLINE = null;
  let trendLoadingPromise = null;
  let trendFiltersReady = false;
  let appBooted = false;
  let suppressUrlSync = false;

  // Monotone SVG stencil/line icons (1.8px stroke, currentColor)
  function svgIcon(path, size) {
    const s = size || 14;
    return `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }

  const ICONS = {
    jacket: svgIcon('<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>', 14),
    clock: svgIcon('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 14),
    tag: svgIcon('<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>', 14),
    boot: svgIcon('<path d="M7 3h6v8l5 2.5a2 2 0 0 1 1 1.73V19H5v-2l2-2V3z"/><line x1="5" y1="19" x2="19" y2="19"/>', 14),
    military: svgIcon('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>', 14),
    cap: svgIcon('<path d="M4 15a8 8 0 0 1 16 0v2H4v-2z"/><path d="M2 17h20"/>', 14),
    outdoor: svgIcon('<path d="M3 20h18L12 4 3 20z"/><path d="M12 12l-3.5 8"/><path d="M12 12l3.5 8"/>', 14),
    lifestyle: svgIcon('<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="4" y1="10" x2="20" y2="10"/><line x1="10" y1="4" x2="10" y2="20"/>', 14),
    wrench: svgIcon('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>', 14),
    globe: svgIcon('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>', 14),
    pin: svgIcon('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>', 13),
    compass: svgIcon('<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>', 24),
    sun: svgIcon('<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>', 14),
    moon: svgIcon('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>', 14),
    share: svgIcon('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>', 12),
    flag: svgIcon('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>', 12)
  };

  const CATEGORY_META = {
    "아메카지·워크웨어": { icon: ICONS.jacket, color: "#4A5440" },
    "빈티지·구제": { icon: ICONS.clock, color: "#5E584B" },
    "편집숍·셀렉트": { icon: ICONS.tag, color: "#54614B" },
    "부츠·가죽·슈즈": { icon: ICONS.boot, color: "#7C623D" },
    "밀리터리·서플러스": { icon: ICONS.military, color: "#394432" },
    "모자·잡화·양말": { icon: ICONS.cap, color: "#616856" },
    "아웃도어·헤리티지": { icon: ICONS.outdoor, color: "#435643" },
    "라이프스타일·소품": { icon: ICONS.lifestyle, color: "#6F6452" },
    "수선·공방": { icon: ICONS.wrench, color: "#464B42" },
    "해외·방직소/브랜드": { icon: ICONS.globe, color: "#8C734B" }
  };

  function getCategoryMeta(cat) {
    if (CATEGORY_META[cat]) return CATEGORY_META[cat];
    if (cat && (cat.includes("수선") || cat.includes("공방") || cat.includes("리페어") || cat.includes("가죽"))) {
      return { icon: ICONS.wrench, color: "#464B42" };
    }
    return { icon: ICONS.pin, color: "#4A5440" };
  }

  function loadStoredSet(key) {
    try {
      const val = localStorage.getItem(key);
      return val ? new Set(JSON.parse(val)) : new Set();
    } catch (e) {
      return new Set();
    }
  }
  function saveStoredSet(key, setObj) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(setObj)));
    } catch (e) {}
  }

  const state = {
    activeView: "map",
    dataset: "shops",
    searchQuery: "",
    scope: "seoul",
    categoryFilter: "all",
    regionFilter: "all",
    sourceFilter: "all",
    personalFilter: "all",
    openNowOnly: false,
    sortBy: "region",
    selectedId: null,
    dark: false,
    sideMenuOpen: window.innerWidth >= 1024,
    favorites: loadStoredSet("amecaji_favs_v1"),
    visited: loadStoredSet("amecaji_visited_v1"),
    seenNew: loadStoredSet("amecaji_seen_new_v1"),
    memos: (() => {
      try { return JSON.parse(localStorage.getItem("amecaji_memos_v1") || "{}"); } catch (e) { return {}; }
    })(),
    trendSearch: "",
    trendWeek: "all",
    trendCat: "all",
    trendKeyword: "all"
  };

  // Apply initial responsive side-menu visibility (collapsed on mobile / Fold 7 cover & unfolded < 1024px)
  const sideMenuEl = document.getElementById("side-menu");
  if (sideMenuEl) {
    sideMenuEl.classList.toggle("hidden", !state.sideMenuOpen);
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Toast helper
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }
  window.showToast = showToast;

  // Legacy localStorage migration
  function migrateLegacyMiniAppStorage() {
    try {
      let changedF = false, changedV = false, changedS = false;
      [...(RAW_DATA.shops || []), ...(RAW_DATA.services || [])].forEach(item => {
        if (localStorage.getItem("amecaji.shop." + item.id + ".fav") === "1" && !state.favorites.has(item.id)) {
          state.favorites.add(item.id);
          changedF = true;
        }
        if (localStorage.getItem("amecaji.shop." + item.id + ".visited") === "1" && !state.visited.has(item.id)) {
          state.visited.add(item.id);
          changedV = true;
        }
      });
      const legacySeen = localStorage.getItem("amecaji_seen_new");
      if (legacySeen) {
        legacySeen.split(",").map(s => s.trim()).filter(Boolean).forEach(id => {
          if (!state.seenNew.has(id)) {
            state.seenNew.add(id);
            changedS = true;
          }
        });
      }
      if (changedF) saveStoredSet("amecaji_favs_v1", state.favorites);
      if (changedV) saveStoredSet("amecaji_visited_v1", state.visited);
      if (changedS) saveStoredSet("amecaji_seen_new_v1", state.seenNew);

      const legacyFont = parseFloat(localStorage.getItem("amecaji.fontsize") || "");
      if (legacyFont) {
        const mapped = legacyFont <= 13 ? "12.5px" : legacyFont <= 14.5 ? "14px" : legacyFont <= 16 ? "15.5px" : "17px";
        document.documentElement.style.setProperty("--base-font", mapped);
        document.querySelectorAll(".font-btn").forEach(b => b.classList.toggle("accent-soft-bg", b.dataset.font === mapped));
      }
    } catch (e) {}
  }

  // ── Leaflet Map & Tile Setup (한국 줌 14 이상 OSM 자동 전환 유지) ──
  const map = L.map("map", {
    center: [37.556, 126.972],
    zoom: 12,
    zoomControl: false
  });

  const lightTiles = L.tileLayer(
    "https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Tiles &copy; Esri" }
  );
  const darkTiles = L.tileLayer(
    "https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 16, attribution: "Tiles &copy; Esri" }
  );
  const osmTiles = L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }
  );
  const KOREA_TILE_BOUNDS = L.latLngBounds([33.0, 124.0], [39.7, 132.0]);
  const ESRI_KR_MAX_ZOOM = 13;

  let tileAvailable = false;
  let offlineBase = null;
  let lightLayerOnMap = null;

  function lightTileLayerForCurrentView() {
    if (map.getZoom() > ESRI_KR_MAX_ZOOM && KOREA_TILE_BOUNDS.contains(map.getCenter())) return osmTiles;
    return lightTiles;
  }

  function syncLightTiles() {
    if (!tileAvailable || state.dark) return;
    const want = lightTileLayerForCurrentView();
    if (lightLayerOnMap === want) return;
    if (lightLayerOnMap) map.removeLayer(lightLayerOnMap);
    lightLayerOnMap = want;
    want.addTo(map);
  }

  async function ensureGeoOffline() {
    if (GEO_OFFLINE) return GEO_OFFLINE;
    try {
      const res = await fetch("data/geo-offline.json");
      if (res.ok) GEO_OFFLINE = await res.json();
    } catch (e) {}
    return GEO_OFFLINE;
  }

  async function buildOfflineBase(isDark) {
    const geo = await ensureGeoOffline();
    if (!geo) return;
    if (offlineBase) {
      map.removeLayer(offlineBase.group);
      offlineBase = null;
    }
    const c = isDark ? {
      land: "#23281F", coast: "#3F4738", prov: "#343A2E", dist: "#23281F", distline: "#343A2E",
      gu: "#3F4738", river: "#3B5864", primary: "#3B4334", trunk: "#4A5440", motorway: "#6E6444", sec: "#2E3528"
    } : {
      land: "#F4F1EA", coast: "#C8C0AE", prov: "#D8D1C0", dist: "#F4F1EA", distline: "#E0D9C8",
      gu: "#CFC6B2", river: "#A9C3CF", primary: "#DCD3BE", trunk: "#D0C5A8", motorway: "#C8B78D", sec: "#E2DBC8"
    };
    const group = L.layerGroup();
    L.polygon(geo.outline.map(r => [r]), { color: c.coast, weight: 1, fillColor: c.land, fillOpacity: 1, interactive: false }).addTo(group);
    L.polyline(geo.provinces, { color: c.prov, weight: 1, interactive: false }).addTo(group);
    L.polyline(geo.dist, { color: c.distline, weight: 1, fillColor: c.dist, fillOpacity: 1, interactive: false }).addTo(group);
    L.polyline(geo.gu, { color: c.gu, weight: 1.1, interactive: false }).addTo(group);
    L.polyline(geo.river, { color: c.river, weight: 1.4, interactive: false }).addTo(group);
    const roads = L.layerGroup([
      L.polyline(geo.roads.primary, { color: c.primary, weight: 1.5, interactive: false }),
      L.polyline(geo.roads.trunk, { color: c.trunk, weight: 2.2, interactive: false }),
      L.polyline(geo.roads.motorway, { color: c.motorway, weight: 2.8, interactive: false })
    ]);
    const sec = L.polyline(geo.sec, { color: c.sec, weight: 1, interactive: false });
    roads.addTo(group);
    sec.addTo(group);
    group.addTo(map);
    offlineBase = { group, roads, sec };
    syncOfflineZoom();
  }

  function syncOfflineZoom() {
    if (!offlineBase) return;
    const z = map.getZoom();
    const wantRoads = z >= 10;
    const wantSec = z >= 14;
    if (wantRoads && !offlineBase.group.hasLayer(offlineBase.roads)) offlineBase.group.addLayer(offlineBase.roads);
    if (!wantRoads && offlineBase.group.hasLayer(offlineBase.roads)) offlineBase.group.removeLayer(offlineBase.roads);
    if (wantSec && !offlineBase.group.hasLayer(offlineBase.sec)) offlineBase.group.addLayer(offlineBase.sec);
    if (!wantSec && offlineBase.group.hasLayer(offlineBase.sec)) offlineBase.group.removeLayer(offlineBase.sec);
  }

  // Probe tile availability; only downloads data/geo-offline.json if offline
  (function probeTiles() {
    const probe = new Image();
    let settled = false;
    const finish = ok => {
      if (settled) return;
      settled = true;
      tileAvailable = ok;
      document.documentElement.classList.toggle("no-tiles", !ok);
      if (ok) {
        if (state.dark) darkTiles.addTo(map);
        else syncLightTiles();
      } else {
        map.attributionControl.addAttribution("기본 지도: OpenStreetMap 기여자 · Natural Earth");
        buildOfflineBase(state.dark);
      }
    };
    probe.onload = () => finish(true);
    probe.onerror = () => finish(false);
    setTimeout(() => finish(false), 1800);
    probe.src = "https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/12/1585/3492";
  })();

  const markersLayer = L.layerGroup().addTo(map);
  const markerById = new Map();

  function getCurrentList() {
    return RAW_DATA[state.dataset] || [];
  }

  // ── Deep-Link URL Builder & Sync ──
  function getBaseShareUrl() {
    if (location.protocol === "file:") return PUBLIC_CONFIG.siteUrl;
    return location.origin + location.pathname;
  }

  function buildStoreShareUrl(id, options) {
    const opts = options || {};
    const params = new URLSearchParams();
    if (opts.view && opts.view !== "map") params.set("view", opts.view);
    if (id) params.set("store", id);
    const qs = params.toString();
    return getBaseShareUrl() + (qs ? "?" + qs : "");
  }

  function syncUrlWithState() {
    if (suppressUrlSync || !appBooted) return;
    try {
      const params = new URLSearchParams();
      if (state.activeView !== "map") {
        params.set("view", state.activeView);
      }
      if (state.activeView === "map" || state.activeView === "services") {
        if (state.selectedId) params.set("store", state.selectedId);
        if (state.regionFilter && state.regionFilter !== "all") params.set("region", state.regionFilter);
        if (state.openNowOnly) params.set("open", "1");
        if (state.searchQuery.trim()) params.set("q", state.searchQuery.trim());
      }
      const qs = params.toString();
      const nextUrl = location.pathname + (qs ? "?" + qs : "");
      if (location.pathname + location.search !== nextUrl) {
        history.replaceState(null, "", nextUrl);
      }
      updateDocumentTitle();
    } catch (e) {}
  }

  window.syncMagazineUrl = function (shopId) {
    if (suppressUrlSync) return;
    try {
      const params = new URLSearchParams();
      params.set("view", "magazine");
      if (shopId) params.set("store", shopId);
      const nextUrl = location.pathname + "?" + params.toString();
      history.replaceState(null, "", nextUrl);
      updateDocumentTitle(shopId);
    } catch (e) {}
  };

  function updateDocumentTitle(overrideShopId) {
    const base = "아메카지 맵 — 대한민국 아메카지 · 빈티지 · 부츠 매장 지도";
    const id = overrideShopId !== undefined ? overrideShopId : state.selectedId;
    if (id && (state.activeView === "map" || state.activeView === "services" || state.activeView === "magazine")) {
      const item = findItemByIdOrName(id);
      if (item) {
        document.title = `${item.name} (${item.region}) — 아메카지 맵`;
        return;
      }
    }
    const labels = {
      services: "수선·공방 — 아메카지 맵",
      tracker: "방문 트래커 — 아메카지 맵",
      trend: "맨즈 패션 트렌드 — 아메카지 맵",
      magazine: "장소 매거진 — 아메카지 맵"
    };
    document.title = labels[state.activeView] || base;
  }

  // Clipboard copy helper with reliable fallback
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {}
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  async function shareStoreLink(id, triggerBtn, viewOverride) {
    const item = findItemByIdOrName(id);
    const url = buildStoreShareUrl(item ? item.id : id, { view: viewOverride });
    const ok = await copyTextToClipboard(url);
    const label = item ? item.name : id;
    if (ok) {
      showToast(`'${label}' 공유 링크가 복사되었습니다.`);
      if (triggerBtn) {
        const origHtml = triggerBtn.innerHTML;
        triggerBtn.classList.add("is-copied");
        triggerBtn.textContent = "✓ 복사됨";
        setTimeout(() => {
          triggerBtn.classList.remove("is-copied");
          triggerBtn.innerHTML = origHtml;
        }, 1800);
      }
    } else {
      window.prompt("아래 공유 링크를 복사해 주세요:", url);
    }
  }

  // ── Filter Dropdowns & 16-Region Chips ──
  function populateFilterDropdowns() {
    const list = getCurrentList();
    const catSel = document.getElementById("filter-category");
    const regSel = document.getElementById("filter-region");

    const catCounts = {};
    const regCounts = {};
    list.forEach(item => {
      catCounts[item.category] = (catCounts[item.category] || 0) + 1;
      regCounts[item.region] = (regCounts[item.region] || 0) + 1;
    });

    const prevCat = state.categoryFilter;
    catSel.innerHTML = `<option value="all">카테고리: 전체 (${list.length})</option>` +
      Object.keys(catCounts).sort().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)} (${catCounts[c]})</option>`).join("");
    catSel.value = catCounts[prevCat] ? prevCat : "all";
    state.categoryFilter = catSel.value;

    const prevReg = state.regionFilter;
    const zoneKeys = Object.keys(regCounts).sort((a, b) => regCounts[b] - regCounts[a] || a.localeCompare(b, "ko"));
    regSel.innerHTML = `<option value="all">지역: 전체 (${list.length})</option>` +
      zoneKeys.map(r => `<option value="${escapeHtml(r)}">${escapeHtml(r)} (${regCounts[r]})</option>`).join("");
    regSel.value = regCounts[prevReg] ? prevReg : "all";
    state.regionFilter = regSel.value;
    renderZoneChips();
  }

  function resolveRegionParam(rawRegion) {
    if (!rawRegion) return null;
    const list = getCurrentList();
    const regions = Array.from(new Set(list.map(x => x.region).filter(Boolean)));
    if (regions.includes(rawRegion)) return rawRegion;
    const norm = Search.compactText(rawRegion);
    return regions.find(r => Search.compactText(r).includes(norm)) || null;
  }

  // ── Filtering & Precision Search + Open-Now Evaluation ──
  function getFilteredItems() {
    const q = state.searchQuery.trim();
    const now = new Date();
    const scored = [];

    getCurrentList().forEach(item => {
      if (state.categoryFilter !== "all" && item.category !== state.categoryFilter) return;
      if (state.regionFilter !== "all" && item.region !== state.regionFilter) return;
      if (state.sourceFilter !== "all" && item.source !== state.sourceFilter) return;
      if (state.personalFilter === "fav" && !state.favorites.has(item.id)) return;
      if (state.personalFilter === "visited" && !state.visited.has(item.id)) return;
      if (state.openNowOnly) {
        const st = Search.getOpenStatus(item, now);
        if (!st.isOpen) return;
      }
      const score = q ? Search.scoreShopSearch(item, q) : 1;
      if (score <= 0) return;
      scored.push({ item, score });
    });

    if (q) {
      scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, "ko"));
    } else if (state.sortBy === "name") {
      scored.sort((a, b) => a.item.name.localeCompare(b.item.name, "ko"));
    } else if (state.sortBy === "fav") {
      scored.sort((a, b) => {
        const fa = state.favorites.has(a.item.id) ? 0 : 1;
        const fb = state.favorites.has(b.item.id) ? 0 : 1;
        if (fa !== fb) return fa - fb;
        return a.item.region.localeCompare(b.item.region, "ko") || a.item.name.localeCompare(b.item.name, "ko");
      });
    } else {
      scored.sort((a, b) => a.item.region.localeCompare(b.item.region, "ko") || a.item.name.localeCompare(b.item.name, "ko"));
    }
    return scored.map(x => x.item);
  }

  function renderStatusBadgeHtml(item, now) {
    const st = Search.getOpenStatus(item, now);
    if (st.code === "unknown") return "";
    const cls = st.code === "open" ? "status-open" : st.code === "soon" ? "status-soon" : "status-closed";
    const titleAttr = st.detail ? ` title="${escapeHtml(st.detail)}"` : "";
    return `<span class="status-pill ${cls}"${titleAttr}><span class="status-dot"></span>${escapeHtml(st.label)}${st.code !== "closed" && st.detail ? " · " + escapeHtml(st.detail) : ""}</span>`;
  }

  function updateOpenNowCounter() {
    const countEl = document.getElementById("stat-open-now");
    const btnEl = document.getElementById("open-now-btn");
    if (!countEl && !btnEl) return;
    const now = new Date();
    const openCount = getCurrentList().filter(item => Search.getOpenStatus(item, now).isOpen).length;
    if (countEl) countEl.textContent = openCount;
    if (btnEl) {
      btnEl.classList.toggle("is-active", state.openNowOnly);
      btnEl.setAttribute("aria-pressed", state.openNowOnly ? "true" : "false");
    }
  }

  // ── Map Popup (with Share Link Copy + Naver/Google Rule + Open Status + Report) ──
  function buildPopupHtml(item) {
    const meta = getCategoryMeta(item.category);
    const isFav = state.favorites.has(item.id);
    const isVis = state.visited.has(item.id);
    const mapLink = Search.getMapLink(item);
    const statusHtml = renderStatusBadgeHtml(item, new Date());

    return `
      <div class="min-w-[235px] max-w-[285px] space-y-2 text-xs">
        <div class="flex items-start gap-2">
          <span class="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[#F4F1EA] mt-0.5" style="background:${meta.color}">${meta.icon}</span>
          <div class="min-w-0">
            <div class="font-bold text-sm leading-snug">${escapeHtml(item.name)}</div>
            <div class="text-[11px] opacity-75">${escapeHtml(item.category)} · ${escapeHtml(item.region)}</div>
          </div>
        </div>
        ${statusHtml ? `<div class="flex flex-wrap items-center gap-1">${statusHtml}</div>` : ""}
        <p class="text-[11px] leading-relaxed opacity-90">${escapeHtml(item.summary || item.address)}</p>
        <div class="text-[11px] opacity-75 flex items-start gap-1">
          <span class="mt-0.5">${ICONS.pin}</span>
          <span>${escapeHtml(item.address)}</span>
        </div>
        ${item.hours ? `<div class="text-[11px] opacity-80 flex items-start gap-1"><span class="shrink-0 font-semibold">영업</span><span class="min-w-0">${escapeHtml(item.hours)}</span></div>` : ""}
        ${item.hours_note ? `<div class="text-[11px] opacity-75 flex items-start gap-1"><span class="min-w-0">${escapeHtml(item.hours_note)}</span></div>` : ""}
        ${item.phone ? `<div class="text-[11px] opacity-80 flex items-start gap-1"><span class="shrink-0 font-semibold">전화</span><a href="tel:${escapeHtml(item.phone.replace(/[^0-9+]/g, ""))}" class="underline">${escapeHtml(item.phone)}</a></div>` : ""}
        <div class="flex flex-wrap gap-1.5 pt-1">
          <button type="button" data-action="toggle-fav" data-id="${escapeHtml(item.id)}" class="px-2 py-1 rounded-md border warm-border font-semibold ${isFav ? "brass-bg border-transparent" : ""}">
            ${isFav ? "♥ 찜됨" : "♡ 찜"}
          </button>
          <button type="button" data-action="toggle-visited" data-id="${escapeHtml(item.id)}" class="px-2 py-1 rounded-md border warm-border font-semibold ${isVis ? "accent-bg border-transparent" : ""}">
            ${isVis ? "✓ 가봄" : "가본 곳"}
          </button>
          <button type="button" data-action="share-shop" data-id="${escapeHtml(item.id)}" class="share-btn px-2 py-1 rounded-md border warm-border font-semibold inline-flex items-center gap-1">
            ${ICONS.share}<span>공유 링크 복사</span>
          </button>
          ${mapLink ? `<a href="${escapeHtml(mapLink.url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md accent-bg font-semibold">${escapeHtml(mapLink.label)}</a>` : ""}
          ${item.website_url ? `<a href="${escapeHtml(item.website_url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md border warm-border font-semibold">공식</a>` : ""}
          ${item.instagram_url ? `<a href="${escapeHtml(item.instagram_url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md border warm-border font-semibold">인스타</a>` : ""}
        </div>
        <div class="pt-1.5 border-t warm-border flex items-center justify-between gap-2 text-[10px] opacity-75">
          <span>개인 기록은 현재 기기에만 저장</span>
          <button type="button" data-action="report-shop" data-id="${escapeHtml(item.id)}" class="underline font-semibold hover:opacity-100">수정·폐업 제보</button>
        </div>
      </div>
    `;
  }

  function renderMarkers(items) {
    markersLayer.clearLayers();
    markerById.clear();
    const showLabels = map.getZoom() >= 14;

    items.forEach(item => {
      if (typeof item.lat !== "number" || typeof item.lng !== "number") return;
      const meta = getCategoryMeta(item.category);
      const isSelected = state.selectedId === item.id;
      const icon = L.divIcon({
        className: "",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div class="amecaji-pin ${isSelected ? "active-pin" : ""}" style="background:${meta.color}">${meta.icon}</div>`
      });

      const marker = L.marker([item.lat, item.lng], { icon });
      if (showLabels) {
        marker.bindTooltip(item.name, { permanent: true, direction: "right", offset: [12, 0], className: "shop-label-tip" });
      } else {
        marker.bindTooltip(`${item.name} (${item.category})`, { direction: "top", offset: [0, -12], className: "shop-label-tip" });
      }
      marker.bindPopup(() => buildPopupHtml(item), { maxWidth: 300 });
      marker.on("click", () => {
        markSeenNew(item.id);
        state.selectedId = item.id;
        renderListOnly();
        syncUrlWithState();
      });
      marker.addTo(markersLayer);
      markerById.set(item.id, marker);
    });
  }

  function markSeenNew(id) {
    if (!state.seenNew.has(id)) {
      state.seenNew.add(id);
      saveStoredSet("amecaji_seen_new_v1", state.seenNew);
    }
  }

  function findItemByIdOrName(query) {
    if (!query) return null;
    const all = [...(RAW_DATA.shops || []), ...(RAW_DATA.services || [])];
    const qLower = String(query).trim().toLowerCase();
    return all.find(x => x.id === query) ||
      all.find(x => x.id.toLowerCase() === qLower) ||
      all.find(x => x.name === query) ||
      all.find(x => x.name.toLowerCase().includes(qLower)) ||
      null;
  }

  function focusShop(id) {
    const item = findItemByIdOrName(id);
    if (!item) return false;
    markSeenNew(item.id);
    state.selectedId = item.id;

    const targetView = item.dataset === "services" ? "services" : "map";
    const needsViewSwitch = state.activeView !== targetView;

    let filtersCleared = false;
    if (state.dataset !== item.dataset) {
      state.dataset = item.dataset;
      filtersCleared = true;
    }
    if (state.categoryFilter !== "all" && state.categoryFilter !== item.category) {
      state.categoryFilter = "all";
      filtersCleared = true;
    }
    if (state.regionFilter !== "all" && state.regionFilter !== item.region) {
      state.regionFilter = "all";
      filtersCleared = true;
    }
    if (state.sourceFilter !== "all" && state.sourceFilter !== item.source) {
      state.sourceFilter = "all";
      filtersCleared = true;
    }
    if (state.personalFilter === "fav" && !state.favorites.has(item.id)) {
      state.personalFilter = "all";
      filtersCleared = true;
    }
    if (state.personalFilter === "visited" && !state.visited.has(item.id)) {
      state.personalFilter = "all";
      filtersCleared = true;
    }
    if (state.openNowOnly && !Search.getOpenStatus(item, new Date()).isOpen) {
      state.openNowOnly = false;
      filtersCleared = true;
    }
    if (state.searchQuery && Search.scoreShopSearch(item, state.searchQuery) <= 0) {
      state.searchQuery = "";
      const sInput = document.getElementById("search-input");
      if (sInput) sInput.value = "";
      filtersCleared = true;
    }

    if (needsViewSwitch || filtersCleared) {
      if (filtersCleared) {
        populateFilterDropdowns();
        document.getElementById("filter-category").value = state.categoryFilter;
        document.getElementById("filter-region").value = state.regionFilter;
        document.getElementById("filter-source").value = state.sourceFilter;
      }
      setView(targetView);
    } else {
      renderAll();
    }

    map.invalidateSize({ pan: false });
    map.setView([item.lat, item.lng], Math.max(map.getZoom(), 15), { animate: false });
    syncLightTiles();
    const marker = markerById.get(item.id);
    if (marker) {
      marker.openPopup();
    }
    const cardEl = document.querySelector(`[data-card-id="${CSS.escape(item.id)}"]`);
    if (cardEl) {
      cardEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    syncUrlWithState();
    return true;
  }
  window.focusShop = focusShop;

  function renderListOnly() {
    const items = getFilteredItems();
    const listEl = document.getElementById("sidebar-list");
    const now = new Date();
    document.getElementById("stat-visible").textContent = items.length;
    document.getElementById("stat-fav").textContent = state.favorites.size;
    document.getElementById("stat-visited").textContent = state.visited.size;
    updateOpenNowCounter();

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="text-center py-12 px-4 text-muted-warm space-y-2">
          <div class="flex justify-center opacity-60">${ICONS.compass}</div>
          <div class="text-sm font-semibold">조건에 맞는 매장이 없습니다</div>
          <div class="text-xs">검색어나 영업 중·권역 필터를 초기화해 보세요.</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = items.map(item => {
      const meta = getCategoryMeta(item.category);
      const isFav = state.favorites.has(item.id);
      const isVis = state.visited.has(item.id);
      const showNew = item.isNew && !state.seenNew.has(item.id);
      const isSelected = state.selectedId === item.id;
      const mapLink = Search.getMapLink(item);
      const statusHtml = renderStatusBadgeHtml(item, now);

      return `
        <article data-card-id="${escapeHtml(item.id)}" class="shop-card surface-card border rounded-xl p-3 transition hover:shadow-sm ${isSelected ? "selected-card" : ""}">
          <div class="flex items-start justify-between gap-2">
            <button type="button" data-action="focus-shop" data-id="${escapeHtml(item.id)}" class="text-left flex-1 min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="w-5 h-5 rounded-md inline-flex items-center justify-center text-[#F4F1EA] shrink-0" style="background:${meta.color}">${meta.icon}</span>
                <h3 class="font-bold text-sm truncate">${escapeHtml(item.name)}</h3>
                ${showNew ? `<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold brass-bg">NEW</span>` : ""}
              </div>
              <div class="flex items-center flex-wrap gap-1.5 mt-0.5">
                <span class="text-[11px] text-muted-warm">${escapeHtml(item.category)} · ${escapeHtml(item.region)}</span>
                ${statusHtml}
              </div>
            </button>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-action="toggle-fav" data-id="${escapeHtml(item.id)}" title="찜하기 (현재 기기에 저장)" class="px-1.5 py-1 rounded-md border warm-border text-xs font-semibold ${isFav ? "brass-bg border-transparent" : "hover:opacity-80"}">
                ${isFav ? "♥" : "♡"}
              </button>
              <button type="button" data-action="toggle-visited" data-id="${escapeHtml(item.id)}" title="가본 곳 체크 (현재 기기에 저장)" class="px-1.5 py-1 rounded-md border warm-border text-xs font-semibold ${isVis ? "accent-bg border-transparent" : "hover:opacity-80"}">
                ${isVis ? "✓" : "○"}
              </button>
            </div>
          </div>

          ${item.summary ? `<p class="text-xs text-muted-warm mt-1.5 leading-relaxed line-clamp-2">${escapeHtml(item.summary)}</p>` : ""}

          ${(item.hours || item.phone) ? `
            <div class="mt-1.5 text-[11px] text-muted-warm leading-relaxed space-y-1">
              ${item.hours ? `<div class="flex items-start gap-1"><span class="shrink-0 font-semibold">영업</span><span class="min-w-0">${escapeHtml(item.hours)}</span></div>` : ""}
              ${item.phone ? `<div class="flex items-start gap-1"><span class="shrink-0 font-semibold">전화</span><a href="tel:${escapeHtml(item.phone.replace(/[^0-9+]/g, ""))}" class="underline">${escapeHtml(item.phone)}</a></div>` : ""}
            </div>
          ` : ""}

          ${(item.tags && item.tags.length) ? `
            <div class="flex flex-wrap gap-1 mt-2">
              ${item.tags.slice(0, 4).map(t => `<span class="px-1.5 py-0.5 rounded text-[10px] subtle-bg border warm-border text-muted-warm">#${escapeHtml(t)}</span>`).join("")}
            </div>
          ` : ""}

          <div class="mt-2">
            <input type="text" data-memo-id="${escapeHtml(item.id)}" value="${escapeHtml(state.memos[item.id] || "")}" placeholder="개인 메모 (현재 기기 브라우저에만 저장)..." class="memo-input w-full px-2 py-1 rounded-md border warm-border subtle-bg text-[11px] focus-ring" />
          </div>
          <div class="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t warm-border">
            <button type="button" data-action="focus-shop" data-id="${escapeHtml(item.id)}" class="px-2 py-1 rounded-md text-[11px] font-semibold accent-soft-bg hover:opacity-85 inline-flex items-center gap-1">
              ${ICONS.pin}
              <span>지도</span>
            </button>
            <button type="button" data-action="share-shop" data-id="${escapeHtml(item.id)}" title="매장 공유 링크 복사" class="share-btn px-2 py-1 rounded-md text-[11px] font-semibold border warm-border hover:opacity-80 inline-flex items-center gap-1">
              ${ICONS.share}
              <span>공유</span>
            </button>
            ${mapLink ? `<a href="${escapeHtml(mapLink.url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md text-[11px] font-semibold border warm-border hover:opacity-80">${escapeHtml(mapLink.label)}</a>` : ""}
            ${item.website_url ? `<a href="${escapeHtml(item.website_url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md text-[11px] font-semibold border warm-border hover:opacity-80">공식</a>` : ""}
            ${item.instagram_url ? `<a href="${escapeHtml(item.instagram_url)}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md text-[11px] font-semibold border warm-border hover:opacity-80">인스타</a>` : ""}
            <button type="button" data-action="report-shop" data-id="${escapeHtml(item.id)}" title="폐업·정보 수정 제보" class="report-link-btn ml-auto px-1.5 py-1 rounded-md text-[10px] font-semibold border warm-border inline-flex items-center gap-1">
              ${ICONS.flag}<span>제보</span>
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderAll() {
    const items = getFilteredItems();
    renderListOnly();
    renderMarkers(items);
    renderTracker();
    updateActiveButtonStyles();
  }
  window.renderAll = renderAll;

  function updateActiveButtonStyles() {
    document.querySelectorAll(".nav-tab").forEach(btn => {
      const active = btn.dataset.view === state.activeView;
      btn.className = `nav-tab inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${active ? "accent-bg" : "hover:opacity-80 text-muted-warm"}`;
    });

    document.querySelectorAll(".side-menu-btn").forEach(btn => {
      const active = btn.dataset.sideView === state.activeView;
      btn.className = `side-menu-btn flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${active ? "rail-item-active" : "rail-item-idle"}`;
    });

    document.querySelectorAll(".dataset-btn").forEach(btn => {
      const active = btn.dataset.dataset === state.dataset;
      btn.className = `dataset-btn py-1.5 px-2 rounded-lg text-xs font-semibold border warm-border transition ${active ? "accent-bg border-transparent" : "subtle-bg text-muted-warm"}`;
    });

    document.querySelectorAll(".personal-btn").forEach(btn => {
      const active = btn.dataset.personal === state.personalFilter;
      btn.className = `personal-btn px-2.5 py-1 rounded-full text-xs font-semibold border warm-border transition ${active ? "accent-bg border-transparent" : "subtle-bg text-muted-warm"}`;
    });

    document.querySelectorAll(".scope-btn").forEach(btn => {
      const active = btn.dataset.scope === state.scope;
      btn.className = `scope-btn px-2.5 py-1 rounded-md text-xs font-semibold transition ${active ? "accent-bg" : "hover:opacity-80 text-muted-warm"}`;
    });

    updateOpenNowCounter();
    updateZoneChipStyles();
  }

  function renderTracker() {
    const totalShops = RAW_DATA.shops.length;
    const visitedShops = RAW_DATA.shops.filter(s => state.visited.has(s.id)).length;
    const visitedSvcs = RAW_DATA.services.filter(s => state.visited.has(s.id)).length;
    const pct = totalShops ? Math.round((visitedShops / totalShops) * 100) : 0;

    document.getElementById("side-tracker-pct").textContent = `${pct}%`;
    document.getElementById("side-mini-visited").textContent = `${visitedShops} / ${totalShops}`;
    document.getElementById("side-mini-bar").style.width = `${pct}%`;
    document.getElementById("side-mini-fav").textContent = `${state.favorites.size}곳`;

    document.getElementById("tracker-total-pct").textContent = `${pct}%`;
    document.getElementById("tracker-total-bar").style.width = `${pct}%`;
    document.getElementById("tracker-visited-num").textContent = `${visitedShops} / ${totalShops}`;
    document.getElementById("tracker-fav-num").textContent = `${state.favorites.size}곳`;
    document.getElementById("tracker-svc-num").textContent = `${visitedSvcs} / ${RAW_DATA.services.length}`;

    const regionStats = {};
    RAW_DATA.shops.forEach(s => {
      if (!regionStats[s.region]) regionStats[s.region] = { total: 0, visited: 0 };
      regionStats[s.region].total += 1;
      if (state.visited.has(s.id)) regionStats[s.region].visited += 1;
    });
    const sortedRegions = Object.entries(regionStats).sort((a, b) => b[1].total - a[1].total);
    document.getElementById("tracker-region-list").innerHTML = sortedRegions.map(([reg, st]) => {
      const rPct = Math.round((st.visited / st.total) * 100);
      return `
        <button type="button" data-jump-region="${escapeHtml(reg)}" class="w-full text-left surface-card border rounded-lg p-2 hover:shadow-sm transition">
          <div class="flex justify-between items-center text-[11px] font-semibold mb-1">
            <span class="truncate">${escapeHtml(reg)}</span>
            <span class="text-muted-warm font-mono shrink-0 ml-2">${st.visited} / ${st.total}</span>
          </div>
          <div class="w-full h-1.5 rounded-full subtle-bg overflow-hidden">
            <div class="h-full brass-bg transition-all" style="width: ${rPct}%"></div>
          </div>
        </button>
      `;
    }).join("");

    const allItems = [...RAW_DATA.shops, ...RAW_DATA.services];
    const tracked = allItems.filter(s => state.visited.has(s.id) || state.favorites.has(s.id) || state.memos[s.id]);
    const myListEl = document.getElementById("tracker-my-list");
    if (tracked.length === 0) {
      myListEl.innerHTML = `<div class="text-xs text-muted-warm subtle-bg border warm-border rounded-lg p-3 text-center">아직 찜하거나 방문 체크한 매장이 없습니다. 매장 카드에서 ♡ 또는 ○를 눌러 기록해 보세요.</div>`;
    } else {
      myListEl.innerHTML = tracked.map(item => `
        <div class="surface-card border rounded-lg p-2 text-xs flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-bold truncate">${state.visited.has(item.id) ? "✓ " : ""}${state.favorites.has(item.id) ? "♥ " : ""}${escapeHtml(item.name)}</div>
            <div class="text-[10px] text-muted-warm truncate">${escapeHtml(state.memos[item.id] || item.region)}</div>
          </div>
          <button type="button" data-action="focus-shop" data-id="${escapeHtml(item.id)}" class="px-2 py-1 rounded-md text-[10px] font-semibold accent-soft-bg shrink-0">지도</button>
        </div>
      `).join("");
    }
  }

  // ── Trend Tracker (Lazy-loaded from data/trends.json) ──
  async function ensureTrendLoaded() {
    if (TREND_DATA) return TREND_DATA;
    if (trendLoadingPromise) return trendLoadingPromise;
    const feedEl = document.getElementById("trend-days-feed");
    if (feedEl && !feedEl.children.length) {
      feedEl.innerHTML = `<div class="surface-card border rounded-2xl loading-box">패션 트렌드 데이터를 불러오는 중...</div>`;
    }
    trendLoadingPromise = fetch("data/trends.json")
      .then(r => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(data => {
        EMBEDDED_TREND_BACKUP = JSON.parse(JSON.stringify(data));
        TREND_DATA = data;
        // Restore cached bridge trend if present
        try {
          const cachedTrend = localStorage.getItem(BRIDGE_KEYS.trend);
          if (cachedTrend) {
            const parsedT = JSON.parse(cachedTrend);
            if (parsedT && Array.isArray(parsedT.days) && parsedT.days.length) {
              TREND_DATA = parsedT;
            }
          }
        } catch (e) {}
        initTrendFilters();
        updateBridgeUI();
        return TREND_DATA;
      })
      .catch(err => {
        trendLoadingPromise = null;
        if (feedEl) {
          feedEl.innerHTML = `<div class="surface-card border rounded-2xl p-6 text-center text-xs text-muted-warm">트렌드 데이터를 불러오지 못했습니다 (${escapeHtml(err.message)}).</div>`;
        }
        return null;
      });
    return trendLoadingPromise;
  }

  function initTrendFilters() {
    if (!TREND_DATA) return;
    trendFiltersReady = true;
    const weekSel = document.getElementById("trend-week-select");
    weekSel.innerHTML = `<option value="all">전체 주차 (${TREND_DATA.range.weeks.length}주)</option>` +
      TREND_DATA.range.weeks.map(w => `<option value="${w.n}">${w.n}주차 (${escapeHtml(w.label)})</option>`).join("");

    const catSel = document.getElementById("trend-cat-select");
    const cats = Object.keys(TREND_DATA.stats.by_category || {});
    catSel.innerHTML = `<option value="all">전체 카테고리</option>` +
      cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)} (${TREND_DATA.stats.by_category[c]})</option>`).join("");
  }

  async function renderTrendView() {
    if (!TREND_DATA) {
      await ensureTrendLoaded();
      if (!TREND_DATA) return;
    }
    if (!trendFiltersReady) initTrendFilters();

    const statsGrid = document.getElementById("trend-stats-grid");
    const axes = TREND_DATA.stats.by_axis || {};
    const cats = TREND_DATA.stats.by_category || {};
    statsGrid.innerHTML = `
      <div class="surface-card border rounded-xl p-4">
        <div class="text-[11px] text-muted-warm font-semibold">누적 기간 · 기사</div>
        <div class="text-xl font-mono font-extrabold mt-1">${TREND_DATA.range.days_count}일 · ${TREND_DATA.range.total_items}건</div>
        <div class="text-[11px] text-muted-warm font-mono mt-0.5">${escapeHtml(TREND_DATA.range.start)} ~ ${escapeHtml(TREND_DATA.range.end)}</div>
      </div>
      <div class="surface-card border rounded-xl p-4">
        <div class="text-[11px] text-muted-warm font-semibold">최다 카테고리</div>
        <div class="text-xl font-extrabold mt-1">의류·복각 (${cats["의류·복각"] || 0})</div>
        <div class="text-[11px] text-muted-warm mt-0.5">가죽·부츠 ${cats["가죽·부츠"] || 0} · 리테일 ${cats["리테일·비즈니스"] || 0}</div>
      </div>
      <div class="surface-card border rounded-xl p-4">
        <div class="text-[11px] text-muted-warm font-semibold">핵심 축 (소재 · 제법)</div>
        <div class="text-xl font-extrabold mt-1">소재 ${axes["소재"] || 0} · 제법 ${axes["제법"] || 0}</div>
        <div class="text-[11px] text-muted-warm mt-0.5">브랜드·복각 ${axes["브랜드·복각"] || 0} · 리테일 ${axes["리테일·행사"] || 0}</div>
      </div>
      <div class="surface-card border rounded-xl p-4">
        <div class="text-[11px] text-muted-warm font-semibold">1위 키워드</div>
        <div class="text-xl font-extrabold mt-1 brass-text">${escapeHtml((TREND_DATA.stats.top_keywords[0] || {}).keyword || "-")}</div>
        <div class="text-[11px] text-muted-warm mt-0.5">${(TREND_DATA.stats.top_keywords[0] || {}).count || 0}회 등장</div>
      </div>
    `;

    const kwEl = document.getElementById("trend-keyword-pills");
    kwEl.innerHTML = `<button type="button" data-trend-kw="all" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border warm-border ${state.trendKeyword === "all" ? "accent-bg border-transparent" : "subtle-bg"}">전체 키워드</button>` +
      TREND_DATA.stats.top_keywords.slice(0, 16).map(k => {
        const active = state.trendKeyword === k.keyword;
        return `<button type="button" data-trend-kw="${escapeHtml(k.keyword)}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border warm-border ${active ? "accent-bg border-transparent" : "subtle-bg"}">#${escapeHtml(k.keyword)} (${k.count})</button>`;
      }).join("");

    const q = state.trendSearch.trim().toLowerCase();
    const feedEl = document.getElementById("trend-days-feed");
    const filteredDays = TREND_DATA.days.map(day => {
      if (state.trendWeek !== "all" && String(day.week) !== String(state.trendWeek)) return null;
      const matchedItems = day.items.filter(it => {
        if (state.trendCat !== "all" && it.category !== state.trendCat) return false;
        if (state.trendKeyword !== "all" && !(it.keywords || []).includes(state.trendKeyword)) return false;
        if (q) {
          const hay = [it.title, it.summary, it.insight, it.source, ...(it.keywords || [])].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (matchedItems.length === 0) return null;
      return { ...day, items: matchedItems };
    }).filter(Boolean);

    if (filteredDays.length === 0) {
      feedEl.innerHTML = `<div class="surface-card border rounded-2xl p-8 text-center text-sm text-muted-warm">조건에 맞는 트렌드 항목이 없습니다.</div>`;
      return;
    }

    feedEl.innerHTML = filteredDays.map(day => `
      <article class="surface-card border rounded-2xl p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b warm-border pb-2.5">
          <div>
            <span class="text-xs font-mono font-bold accent-text">${escapeHtml(day.date)} (${escapeHtml(day.weekday)})</span>
            <span class="ml-2 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold subtle-bg border warm-border">${day.week}주차</span>
          </div>
          <span class="text-xs font-mono text-muted-warm">${day.items.length}건</span>
        </div>
        ${day.summary ? `<p class="text-xs font-medium text-muted-warm leading-relaxed">${escapeHtml(day.summary)}</p>` : ""}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          ${day.items.map(it => {
            const thumbSrc = it.thumb || it.image || "";
            return `
              <div class="subtle-bg border warm-border rounded-xl p-3.5 flex flex-col justify-between space-y-2">
                ${thumbSrc ? `<img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(it.title)}" loading="lazy" decoding="async" class="trend-thumb" onerror="this.style.display='none'">` : ""}
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold accent-bg">${escapeHtml(it.category)}</span>
                    <span class="text-[10px] text-muted-warm truncate">${escapeHtml(it.source || "")}</span>
                  </div>
                  <h3 class="font-bold text-xs sm:text-sm leading-snug">${escapeHtml(it.title)}</h3>
                  <p class="text-[11px] text-muted-warm leading-relaxed">${escapeHtml(it.summary)}</p>
                  ${it.insight ? `<div class="text-[11px] p-2 rounded-lg surface-card border warm-border"><strong class="brass-text">인사이트:</strong> ${escapeHtml(it.insight)}</div>` : ""}
                </div>
                <div class="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t warm-border">
                  <div class="flex flex-wrap gap-1">
                    ${(it.keywords || []).slice(0, 3).map(k => `<span class="px-1.5 py-0.5 rounded text-[10px] surface-card border warm-border">#${escapeHtml(k)}</span>`).join("")}
                  </div>
                  ${it.url ? `<a href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-bold accent-text hover:underline">원문 ↗</a>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    `).join("");
  }

  // ── 5-Tab View Switcher ──
  function setView(viewName) {
    state.activeView = viewName;
    const appMain = document.getElementById("app-main");
    const magView = document.getElementById("magazine-view");
    const trendView = document.getElementById("trend-view");
    const listEl = document.getElementById("sidebar-list");
    const trackerEl = document.getElementById("tracker-panel");

    if (viewName === "magazine") {
      appMain.classList.add("hidden");
      trendView.classList.add("hidden");
      magView.classList.remove("hidden");
      if (typeof window.loadMagazineData === "function") window.loadMagazineData();
      updateActiveButtonStyles();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (viewName === "trend") {
      appMain.classList.add("hidden");
      magView.classList.add("hidden");
      trendView.classList.remove("hidden");
      renderTrendView();
      updateActiveButtonStyles();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      magView.classList.add("hidden");
      trendView.classList.add("hidden");
      appMain.classList.remove("hidden");
      if (viewName === "tracker") {
        listEl.classList.add("hidden");
        trackerEl.classList.remove("hidden");
      } else {
        trackerEl.classList.add("hidden");
        listEl.classList.remove("hidden");
      }
      const nextDataset = viewName === "services" ? "services" : "shops";
      if (state.dataset !== nextDataset) {
        state.dataset = nextDataset;
        state.categoryFilter = "all";
        state.regionFilter = "all";
        populateFilterDropdowns();
      }
      renderAll();
      setTimeout(() => map.invalidateSize(), 60);
    }
    syncUrlWithState();
  }
  window.setView = setView;

  function setScope(scope) {
    state.scope = scope;
    if (scope === "seoul") {
      map.setView([37.556, 126.972], 12, { animate: true });
    } else if (scope === "korea") {
      map.setView([36.35, 127.85], 7, { animate: true });
    } else if (scope === "usa") {
      map.setView([36.5, -96.0], 4, { animate: true });
    }
    updateActiveButtonStyles();
  }

  function toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    saveStoredSet("amecaji_favs_v1", state.favorites);
    renderAll();
  }

  function toggleVisited(id) {
    if (state.visited.has(id)) state.visited.delete(id);
    else state.visited.add(id);
    saveStoredSet("amecaji_visited_v1", state.visited);
    renderAll();
  }

  // ── 16-Region Chips ──
  function renderZoneChips() {
    const row = document.getElementById("zone-chip-row");
    if (!row) return;
    const list = getCurrentList();
    const counts = {};
    list.forEach(item => {
      const z = item.region || "기타";
      counts[z] = (counts[z] || 0) + 1;
    });
    const zones = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, "ko"));
    const cur = state.regionFilter;
    const chip = (z, label, n) => {
      const active = cur === z;
      return `<button type="button" data-zone="${escapeHtml(z)}" aria-pressed="${active}" class="zone-chip whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full text-xs font-semibold border warm-border transition ${active ? "accent-bg border-transparent" : "subtle-bg text-muted-warm hover:opacity-80"}">${escapeHtml(label)} <span class="font-mono opacity-75">${n}</span></button>`;
    };
    row.innerHTML = chip("all", "전체", list.length) + zones.map(z => chip(z, z, counts[z])).join("");
    updateZoneChipStyles();
  }

  function updateZoneChipStyles() {
    const row = document.getElementById("zone-chip-row");
    if (!row) return;
    const cur = state.regionFilter;
    const counts = {};
    let total = 0;
    getCurrentList().forEach(item => {
      const z = item.region || "기타";
      counts[z] = (counts[z] || 0) + 1;
      total += 1;
    });
    row.querySelectorAll(".zone-chip").forEach(btn => {
      const active = btn.dataset.zone === cur;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.className = `zone-chip whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded-full text-xs font-semibold border warm-border transition ${active ? "accent-bg border-transparent" : "subtle-bg text-muted-warm hover:opacity-80"}`;
    });
    const st = document.getElementById("zone-filter-status");
    if (st) st.textContent = cur === "all" ? `전체 ${total}곳` : `${cur} · ${counts[cur] || 0}곳`;
  }

  function applyRegionFilter(zone, fitMap) {
    state.regionFilter = zone || "all";
    const sel = document.getElementById("filter-region");
    if (sel) sel.value = state.regionFilter;
    renderAll();
    if (fitMap && state.regionFilter !== "all") {
      if (state.regionFilter === "미국" || state.regionFilter === "해외-미국") {
        setScope("usa");
      } else {
        const pts = getFilteredItems().filter(x => typeof x.lat === "number" && typeof x.lng === "number");
        if (pts.length === 1) map.setView([pts[0].lat, pts[0].lng], 15, { animate: false });
        else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts.map(p => [p.lat, p.lng])), { padding: [36, 36], maxZoom: 15, animate: false });
        syncLightTiles();
      }
    }
    syncUrlWithState();
  }

  // ── Report Closed / Correction Modal (외부 링크 연결용 자리 마련) ──
  let activeReportItem = null;

  function openReportModal(id) {
    const item = id ? findItemByIdOrName(id) : null;
    activeReportItem = item;

    // If an external form URL is configured, open it directly with prefilled query params
    if (PUBLIC_CONFIG.reportUrl) {
      const url = new URL(PUBLIC_CONFIG.reportUrl);
      if (item) {
        url.searchParams.set("store_id", item.id);
        url.searchParams.set("store_name", item.name);
        url.searchParams.set("region", item.region || "");
      }
      window.open(url.toString(), "_blank", "noopener,noreferrer");
      return;
    }

    const modal = document.getElementById("report-modal");
    const targetBox = document.getElementById("report-target-info");
    const typeSel = document.getElementById("report-type");
    const noteEl = document.getElementById("report-note");
    if (!modal) return;

    if (item) {
      targetBox.innerHTML = `<div class="font-bold">${escapeHtml(item.name)} <span class="font-mono text-[10px] text-muted-warm">(${escapeHtml(item.id)})</span></div>
        <div class="text-[11px] text-muted-warm mt-0.5">${escapeHtml(item.region || "")} · ${escapeHtml(item.address || "")}</div>`;
      if (typeSel) typeSel.value = "폐업·이전";
    } else {
      targetBox.innerHTML = `<div class="font-bold">일반 제보 / 신규 매장 추천</div>
        <div class="text-[11px] text-muted-warm mt-0.5">폐업·영업시간 변경·신규 아메카지/빈티지/수선공방 제보를 남겨 주세요.</div>`;
      if (typeSel) typeSel.value = "신규 매장 추천";
    }
    if (noteEl) noteEl.value = "";
    modal.classList.remove("hidden");
  }

  function closeReportModal() {
    const modal = document.getElementById("report-modal");
    if (modal) modal.classList.add("hidden");
  }

  function buildReportText() {
    const type = (document.getElementById("report-type")?.value || "정보 수정").trim();
    const note = (document.getElementById("report-note")?.value || "").trim();
    const lines = [
      `[아메카지 맵 제보] ${type}`,
      activeReportItem
        ? `대상 매장: ${activeReportItem.name} (${activeReportItem.id}) · ${activeReportItem.region}`
        : "대상 매장: 신규 추천 / 일반 제보",
      activeReportItem && activeReportItem.address ? `현재 주소: ${activeReportItem.address}` : "",
      activeReportItem && activeReportItem.hours ? `현재 영업시간: ${activeReportItem.hours}` : "",
      `상세 내용: ${note || "(내용을 입력해 주세요)"}`,
      `페이지 URL: ${activeReportItem ? buildStoreShareUrl(activeReportItem.id) : getBaseShareUrl()}`
    ].filter(Boolean);
    return lines.join("\n");
  }

  document.getElementById("close-report-modal-btn")?.addEventListener("click", closeReportModal);
  document.getElementById("report-modal")?.addEventListener("click", e => {
    if (e.target.id === "report-modal") closeReportModal();
  });
  document.getElementById("open-report-side-btn")?.addEventListener("click", () => openReportModal(null));
  document.getElementById("report-copy-btn")?.addEventListener("click", async () => {
    const ok = await copyTextToClipboard(buildReportText());
    if (ok) showToast("제보 내용이 복사되었습니다.");
  });
  document.getElementById("report-github-btn")?.addEventListener("click", () => {
    const type = (document.getElementById("report-type")?.value || "정보 수정").trim();
    const title = activeReportItem
      ? `[${type}] ${activeReportItem.name} (${activeReportItem.id})`
      : `[${type}] 아메카지 맵 제보`;
    const body = buildReportText();
    const issueUrl = `${PUBLIC_CONFIG.githubIssuesUrl}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(issueUrl, "_blank", "noopener,noreferrer");
  });

  // ── Event Listeners ──
  document.querySelectorAll(".nav-tab").forEach(btn => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  document.querySelectorAll(".side-menu-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      setView(btn.dataset.sideView);
      if (window.innerWidth < 1024 && state.sideMenuOpen) {
        state.sideMenuOpen = false;
        document.getElementById("side-menu").classList.add("hidden");
        setTimeout(() => map.invalidateSize(), 60);
      }
    });
  });
  document.getElementById("side-menu-toggle-btn").addEventListener("click", () => {
    state.sideMenuOpen = !state.sideMenuOpen;
    document.getElementById("side-menu").classList.toggle("hidden", !state.sideMenuOpen);
    setTimeout(() => map.invalidateSize(), 60);
  });
  document.body.addEventListener("input", e => {
    const memoInput = e.target.closest(".memo-input");
    if (memoInput) {
      const id = memoInput.dataset.memoId;
      state.memos[id] = memoInput.value;
      try { localStorage.setItem("amecaji_memos_v1", JSON.stringify(state.memos)); } catch (err) {}
      renderTracker();
    }
  });
  document.getElementById("brand-home-btn").addEventListener("click", () => {
    state.selectedId = null;
    setView("map");
  });

  document.querySelectorAll(".dataset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      setView(btn.dataset.dataset === "services" ? "services" : "map");
    });
  });

  document.querySelectorAll(".personal-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.personalFilter = btn.dataset.personal;
      renderAll();
    });
  });

  document.getElementById("open-now-btn")?.addEventListener("click", () => {
    state.openNowOnly = !state.openNowOnly;
    renderAll();
    syncUrlWithState();
    showToast(state.openNowOnly ? "현재 영업 중인 매장만 표시합니다 (KST 기준)." : "영업 시간 필터를 해제했습니다.");
  });

  document.querySelectorAll(".scope-btn").forEach(btn => {
    btn.addEventListener("click", () => setScope(btn.dataset.scope));
  });

  let searchDebounce = null;
  document.getElementById("search-input").addEventListener("input", e => {
    state.searchQuery = e.target.value;
    renderAll();
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(syncUrlWithState, 350);
  });

  document.getElementById("filter-category").addEventListener("change", e => {
    state.categoryFilter = e.target.value;
    renderAll();
  });

  document.getElementById("filter-region").addEventListener("change", e => {
    applyRegionFilter(e.target.value, true);
  });

  document.getElementById("zone-chip-row").addEventListener("click", e => {
    const btn = e.target.closest(".zone-chip");
    if (!btn) return;
    applyRegionFilter(btn.dataset.zone, true);
  });

  document.getElementById("filter-source").addEventListener("change", e => {
    state.sourceFilter = e.target.value;
    renderAll();
  });

  document.getElementById("sort-select").addEventListener("change", e => {
    state.sortBy = e.target.value;
    renderAll();
  });

  document.getElementById("reset-filters-btn").addEventListener("click", () => {
    state.searchQuery = "";
    state.categoryFilter = "all";
    state.regionFilter = "all";
    state.sourceFilter = "all";
    state.personalFilter = "all";
    state.openNowOnly = false;
    state.selectedId = null;
    document.getElementById("search-input").value = "";
    document.getElementById("filter-category").value = "all";
    document.getElementById("filter-region").value = "all";
    document.getElementById("filter-source").value = "all";
    renderAll();
    syncUrlWithState();
    showToast("필터가 초기화되었습니다.");
  });

  // Trend Tracker filter listeners
  document.getElementById("trend-search-input").addEventListener("input", e => {
    state.trendSearch = e.target.value;
    renderTrendView();
  });
  document.getElementById("trend-week-select").addEventListener("change", e => {
    state.trendWeek = e.target.value;
    renderTrendView();
  });
  document.getElementById("trend-cat-select").addEventListener("change", e => {
    state.trendCat = e.target.value;
    renderTrendView();
  });
  document.getElementById("trend-reset-btn").addEventListener("click", () => {
    state.trendSearch = "";
    state.trendWeek = "all";
    state.trendCat = "all";
    state.trendKeyword = "all";
    document.getElementById("trend-search-input").value = "";
    document.getElementById("trend-week-select").value = "all";
    document.getElementById("trend-cat-select").value = "all";
    renderTrendView();
  });
  document.getElementById("trend-keyword-pills").addEventListener("click", e => {
    const btn = e.target.closest("[data-trend-kw]");
    if (!btn) return;
    state.trendKeyword = btn.dataset.trendKw;
    renderTrendView();
  });

  // Font size selector
  document.querySelectorAll(".font-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.documentElement.style.setProperty("--base-font", btn.dataset.font);
      try { localStorage.setItem("amecaji.fontsize", String(parseFloat(btn.dataset.font))); } catch (err) {}
      document.querySelectorAll(".font-btn").forEach(b => b.classList.remove("accent-soft-bg"));
      btn.classList.add("accent-soft-bg");
    });
  });

  // Theme toggle
  document.getElementById("theme-toggle-btn").addEventListener("click", () => {
    state.dark = !state.dark;
    document.documentElement.classList.toggle("dark-theme", state.dark);
    const btn = document.getElementById("theme-toggle-btn");
    if (state.dark) {
      if (tileAvailable) {
        if (lightLayerOnMap) { map.removeLayer(lightLayerOnMap); lightLayerOnMap = null; }
        darkTiles.addTo(map);
      } else {
        buildOfflineBase(true);
      }
      btn.innerHTML = `${ICONS.sun}<span>라이트</span>`;
    } else {
      if (tileAvailable) {
        map.removeLayer(darkTiles);
        syncLightTiles();
      } else {
        buildOfflineBase(false);
      }
      btn.innerHTML = `${ICONS.moon}<span>다크</span>`;
    }
  });

  // Zoom & Locate controls
  document.getElementById("zoom-in-btn").addEventListener("click", () => map.zoomIn());
  document.getElementById("zoom-out-btn").addEventListener("click", () => map.zoomOut());
  document.getElementById("locate-me-btn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      showToast("이 브라우저에서는 위치 기능을 지원하지 않습니다.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        map.setView([latitude, longitude], 14, { animate: true });
        L.circleMarker([latitude, longitude], {
          radius: 7,
          color: "#EAE6DC",
          weight: 2,
          fillColor: "#8C734B",
          fillOpacity: 1
        }).addTo(markersLayer).bindPopup("내 위치").openPopup();
      },
      () => showToast("위치 권한이 차단되었거나 확인할 수 없습니다.")
    );
  });

  // Delegated click handler
  document.body.addEventListener("click", e => {
    const actionBtn = e.target.closest("[data-action]");
    if (actionBtn) {
      const action = actionBtn.dataset.action;
      const id = actionBtn.dataset.id;
      if (action === "focus-shop") focusShop(id);
      if (action === "toggle-fav") toggleFavorite(id);
      if (action === "toggle-visited") toggleVisited(id);
      if (action === "share-shop") shareStoreLink(id, actionBtn);
      if (action === "share-mag-shop") shareStoreLink(id, actionBtn, "magazine");
      if (action === "report-shop") openReportModal(id);
      if (action === "export-personal") exportPersonalBackup();
      return;
    }

    const jumpShopBtn = e.target.closest("[data-jump-shop]");
    if (jumpShopBtn) {
      focusShop(jumpShopBtn.dataset.jumpShop);
      return;
    }

    const jumpRegionBtn = e.target.closest("[data-jump-region]");
    if (jumpRegionBtn) {
      const reg = jumpRegionBtn.dataset.jumpRegion;
      state.searchQuery = "";
      state.categoryFilter = "all";
      state.sourceFilter = "all";
      state.personalFilter = "all";
      state.openNowOnly = false;
      document.getElementById("search-input").value = "";
      document.getElementById("filter-source").value = "all";
      setView("map");
      applyRegionFilter(reg, true);
      return;
    }

    const jumpDatasetBtn = e.target.closest("[data-jump-dataset]");
    if (jumpDatasetBtn) {
      setView(jumpDatasetBtn.dataset.jumpDataset === "services" ? "services" : "map");
    }
  });

  // Keyboard Escape for modals
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeReportModal();
      closeBridgeModal();
    }
  });

  // Re-render tooltips & tile layers on zoom/move
  let lastLabelState = map.getZoom() >= 14;
  map.on("zoomend", () => {
    const nowLabelState = map.getZoom() >= 14;
    if (nowLabelState !== lastLabelState) {
      lastLabelState = nowLabelState;
      renderMarkers(getFilteredItems());
    }
  });
  map.on("zoomend", syncOfflineZoom);
  map.on("zoomend", syncLightTiles);
  map.on("moveend", syncLightTiles);

  map.on("popupopen", e => {
    const popupEl = e.popup.getElement();
    if (!popupEl) return;
    popupEl.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", ev => {
        ev.stopPropagation();
        const action = btn.dataset.action;
        const id = btn.dataset.id;
        if (action === "toggle-fav") toggleFavorite(id);
        if (action === "toggle-visited") toggleVisited(id);
        if (action === "focus-shop") focusShop(id);
        if (action === "share-shop") shareStoreLink(id, btn);
        if (action === "report-shop") openReportModal(id);
      });
    });
  });

  // ── Pickle × Gemini JSON Bridge Sync & Import ──
  const BRIDGE_KEYS = {
    shops: "amecaji_bridge_shops_v1",
    trend: "amecaji_bridge_trend_v1",
    meta: "amecaji_bridge_meta_v1"
  };
  const SHOPS_REGION_SCHEME = "zones-2026-12-18-v1";

  function getBridgeMeta() {
    try { return JSON.parse(localStorage.getItem(BRIDGE_KEYS.meta) || "null") || {}; } catch (e) { return {}; }
  }
  function saveBridgeMeta(patch) {
    const next = Object.assign({}, getBridgeMeta(), patch);
    try { localStorage.setItem(BRIDGE_KEYS.meta, JSON.stringify(next)); } catch (e) {}
    return next;
  }
  function setBridgeFeedback(msg, isError) {
    const el = document.getElementById("bridge-feedback");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden", "border-red-500/40", "bg-red-500/10", "text-red-700", "dark:text-red-300", "warm-border", "subtle-bg");
    if (isError) el.classList.add("border-red-500/40", "bg-red-500/10", "text-red-700", "dark:text-red-300");
    else el.classList.add("warm-border", "subtle-bg");
  }

  function normalizeTrendPayload(obj) {
    if (!obj || typeof obj !== "object") return null;
    if (Array.isArray(obj.days) && obj.days.length && obj.stats && obj.range) return obj;
    if (Array.isArray(obj.days) && obj.meta) {
      const byCat = {}, byAxis = {}, kwCounts = {};
      const kwMeta = obj.keywords || {};
      let totalItems = 0;
      const normalizedDays = obj.days.map(d => {
        const items = Array.isArray(d.items) ? d.items : [];
        totalItems += items.length;
        const dayKws = [];
        items.forEach(it => {
          const cat = it.category || "기타";
          byCat[cat] = (byCat[cat] || 0) + 1;
          (it.keywords || []).forEach(kw => {
            kwCounts[kw] = (kwCounts[kw] || 0) + 1;
            if (!dayKws.includes(kw)) dayKws.push(kw);
            const ax = kwMeta[kw] && kwMeta[kw].axis ? kwMeta[kw].axis : "기타";
            byAxis[ax] = (byAxis[ax] || 0) + 1;
          });
        });
        return {
          date: d.date, weekday: d.weekday || "", week: d.week || 1,
          headline: d.headline || [], summary: d.summary || "",
          item_count: items.length, top_keywords: dayKws.slice(0, 6), items
        };
      });
      const topKeywords = Object.entries(kwCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([keyword, count]) => ({ keyword, count, axis: (kwMeta[keyword] && kwMeta[keyword].axis) || "기타" }));
      return {
        synced_at: new Date().toISOString(),
        range: {
          start: obj.meta.start || (normalizedDays[0] && normalizedDays[0].date) || "",
          end: obj.meta.end || (normalizedDays[normalizedDays.length - 1] && normalizedDays[normalizedDays.length - 1].date) || "",
          days_count: normalizedDays.length,
          total_items: totalItems,
          weeks: obj.meta.weeks || []
        },
        stats: { by_category: byCat, by_axis: byAxis, top_keywords: topKeywords },
        keywords: kwMeta,
        days: normalizedDays
      };
    }
    if (obj.latest_day && Array.isArray(obj.days_index)) {
      const mergedDays = obj.days_index.map(di => {
        if (di.date === obj.latest_day.date) return obj.latest_day;
        return {
          date: di.date, weekday: di.weekday || "", week: di.week || 1,
          headline: di.headline || [], summary: di.summary || "",
          item_count: di.item_count || 0, top_keywords: di.top_keywords || [],
          items: Array.isArray(di.items) ? di.items : []
        };
      });
      if (!mergedDays.some(d => d.date === obj.latest_day.date)) mergedDays.push(obj.latest_day);
      return {
        synced_at: obj.synced_at || new Date().toISOString(),
        range: obj.range || { start: "", end: "", days_count: mergedDays.length, total_items: 0, weeks: [] },
        stats: obj.stats || { by_category: {}, by_axis: {}, top_keywords: [] },
        keywords: obj.keywords || (EMBEDDED_TREND_BACKUP && EMBEDDED_TREND_BACKUP.keywords) || {},
        days: mergedDays
      };
    }
    return null;
  }

  function updateBridgeUI() {
    const meta = getBridgeMeta();
    const shopsCount = Array.isArray(RAW_DATA.shops) ? RAW_DATA.shops.length : 0;
    const svcCount = Array.isArray(RAW_DATA.services) ? RAW_DATA.services.length : 0;
    const daysCount = TREND_DATA
      ? ((TREND_DATA.range && TREND_DATA.range.days_count) || (Array.isArray(TREND_DATA.days) ? TREND_DATA.days.length : 0))
      : 43;
    const itemsCount = TREND_DATA
      ? ((TREND_DATA.range && TREND_DATA.range.total_items) || 0)
      : 126;
    const hasCache = Boolean(meta.shopsUpdated || meta.trendUpdated || meta.manifestUpdated);
    const rawSync = meta.lastSyncedAt || (TREND_DATA && TREND_DATA.synced_at) || "2026-12-24 07:03 KST";
    const syncText = rawSync.replace("T", " ").replace("+09:00", " KST").slice(0, 16) +
      (String(rawSync).includes("KST") ? "" : " KST");

    const setEl = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setEl("bridge-stat-shops", `${shopsCount} / ${svcCount}`);
    setEl("bridge-stat-trend", `${daysCount}일 · ${itemsCount}건`);
    setEl("bridge-stat-source", hasCache ? "브릿지 캐시 적용" : "정적 JSON");
    setEl("bridge-last-sync-line", `마지막 동기화: ${syncText}`);
    setEl("side-bridge-badge", `${hasCache ? "브릿지 캐시" : "정적 데이터"} · ${syncText.slice(0, 10)}`);
    setEl("trend-synced-at", syncText);
    setEl("count-shops", shopsCount);
    setEl("count-services", svcCount);
    setEl("side-count-shops", shopsCount);
    setEl("side-count-services", svcCount);
    setEl("side-count-trend", itemsCount);
  }

  function applyImportedPayload(obj, label) {
    if (!obj || typeof obj !== "object") throw new Error("유효한 JSON 객체가 아닙니다.");
    if (obj.schema === "pickle_gemini_bridge" && obj.datasets) {
      const syncedAt = obj.last_synced_at || new Date().toISOString();
      saveBridgeMeta({ manifestUpdated: true, lastSyncedAt: syncedAt });
      updateBridgeUI();
      return `브릿지 매니페스트 인식 완료 (${syncedAt.slice(0, 16).replace("T", " ")})`;
    }
    if (Array.isArray(obj.shops) && obj.shops.length) {
      RAW_DATA = {
        shops: obj.shops,
        services: Array.isArray(obj.services) ? obj.services : RAW_DATA.services
      };
      window.AMECAJI_RAW_DATA = RAW_DATA;
      try {
        localStorage.setItem(BRIDGE_KEYS.shops, JSON.stringify(RAW_DATA));
        localStorage.setItem(BRIDGE_KEYS.shops + "_scheme", SHOPS_REGION_SCHEME);
      } catch (e) {}
      saveBridgeMeta({ shopsUpdated: true, lastSyncedAt: obj.updated_at || obj.generated_at || new Date().toISOString() });
      populateFilterDropdowns();
      renderAll();
      updateBridgeUI();
      return `매장 DB 갱신 완료: 매장 ${RAW_DATA.shops.length}곳 · 수선/공방 ${RAW_DATA.services.length}곳 (찜·방문·메모 보존됨)`;
    }
    const normTrend = normalizeTrendPayload(obj);
    if (normTrend) {
      TREND_DATA = normTrend;
      trendFiltersReady = false;
      try { localStorage.setItem(BRIDGE_KEYS.trend, JSON.stringify(TREND_DATA)); } catch (e) {}
      saveBridgeMeta({ trendUpdated: true, lastSyncedAt: TREND_DATA.synced_at || new Date().toISOString() });
      initTrendFilters();
      renderTrendView();
      updateBridgeUI();
      return `트렌드 데이터 갱신 완료: ${(TREND_DATA.range && TREND_DATA.range.days_count) || TREND_DATA.days.length}일 · ${(TREND_DATA.range && TREND_DATA.range.total_items) || 0}건`;
    }
    throw new Error(`${label || "JSON"} 형식을 인식하지 못했습니다.`);
  }

  function restoreBridgeShopsCache() {
    try {
      const cachedShops = localStorage.getItem(BRIDGE_KEYS.shops);
      if (cachedShops && localStorage.getItem(BRIDGE_KEYS.shops + "_scheme") === SHOPS_REGION_SCHEME) {
        const parsed = JSON.parse(cachedShops);
        if (Array.isArray(parsed.shops) && parsed.shops.length) {
          RAW_DATA = {
            shops: parsed.shops,
            services: Array.isArray(parsed.services) ? parsed.services : RAW_DATA.services
          };
        }
      }
    } catch (e) {}
  }

  function openBridgeModal() {
    updateBridgeUI();
    const modal = document.getElementById("bridge-modal");
    if (modal) modal.classList.remove("hidden");
  }
  function closeBridgeModal() {
    const modal = document.getElementById("bridge-modal");
    if (modal) modal.classList.add("hidden");
  }

  function exportPersonalBackup() {
    const backup = {
      exported_at: new Date().toISOString(),
      favorites: Array.from(state.favorites),
      visited: Array.from(state.visited),
      seenNew: Array.from(state.seenNew),
      memos: state.memos
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `amecaji_personal_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("내 찜·방문·메모 백업 JSON을 저장했습니다.");
  }

  document.getElementById("open-bridge-side-btn")?.addEventListener("click", openBridgeModal);
  document.getElementById("open-bridge-trend-btn")?.addEventListener("click", openBridgeModal);
  document.getElementById("close-bridge-modal-btn")?.addEventListener("click", closeBridgeModal);
  document.getElementById("bridge-modal")?.addEventListener("click", e => {
    if (e.target.id === "bridge-modal") closeBridgeModal();
  });

  document.getElementById("bridge-fetch-btn")?.addEventListener("click", async () => {
    const urlInput = document.getElementById("bridge-url-input");
    const url = (urlInput?.value || "").trim();
    if (!url) return setBridgeFeedback("동기화할 JSON URL을 입력해 주세요.", true);
    setBridgeFeedback("브릿지 JSON을 불러오는 중...", false);
    try {
      const res = await fetch(url, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const messages = [applyImportedPayload(data, url)];
      if (data && data.schema === "pickle_gemini_bridge" && data.datasets) {
        const ds = data.datasets;
        if (ds.amecaji_shops?.download_url) {
          try {
            const r1 = await fetch(ds.amecaji_shops.download_url, { mode: "cors" });
            if (r1.ok) messages.push(applyImportedPayload(await r1.json(), "amecaji_shops"));
          } catch (e1) {}
        }
        const tUrl = ds.mens_fashion_trend_raw?.download_url || ds.mens_fashion_trend_index?.download_url;
        if (tUrl) {
          try {
            const r2 = await fetch(tUrl, { mode: "cors" });
            if (r2.ok) messages.push(applyImportedPayload(await r2.json(), "mens_fashion_trend"));
          } catch (e2) {}
        }
      }
      setBridgeFeedback(messages.join(" · "), false);
      showToast("JSON 브릿지 동기화가 완료되었습니다.");
    } catch (err) {
      setBridgeFeedback(`직접 fetch가 차단되었습니다 (${err.message}). 위 링크에서 내려받은 뒤 아래 '로컬 JSON 파일 직접 가져오기'로 올려 주세요.`, true);
    }
  });

  document.getElementById("bridge-file-input")?.addEventListener("change", async e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const results = [];
    for (const file of files) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        results.push(applyImportedPayload(parsed, file.name));
      } catch (err) {
        setBridgeFeedback(`${file.name} 처리 실패: ${err.message}`, true);
        e.target.value = "";
        return;
      }
    }
    setBridgeFeedback(results.join(" · "), false);
    showToast("JSON 파일 가져오기가 완료되었습니다.");
    e.target.value = "";
  });

  document.getElementById("bridge-export-personal-btn")?.addEventListener("click", exportPersonalBackup);

  document.getElementById("bridge-reset-cache-btn")?.addEventListener("click", () => {
    try {
      localStorage.removeItem(BRIDGE_KEYS.shops);
      localStorage.removeItem(BRIDGE_KEYS.shops + "_scheme");
      localStorage.removeItem(BRIDGE_KEYS.trend);
      localStorage.removeItem(BRIDGE_KEYS.meta);
    } catch (e) {}
    RAW_DATA = JSON.parse(JSON.stringify(EMBEDDED_RAW_BACKUP));
    window.AMECAJI_RAW_DATA = RAW_DATA;
    if (EMBEDDED_TREND_BACKUP) {
      TREND_DATA = JSON.parse(JSON.stringify(EMBEDDED_TREND_BACKUP));
      trendFiltersReady = false;
      initTrendFilters();
      if (state.activeView === "trend") renderTrendView();
    }
    populateFilterDropdowns();
    renderAll();
    updateBridgeUI();
    setBridgeFeedback("브릿지 캐시를 초기화하고 기본 정적 데이터로 복원했습니다. 내 찜·방문·메모는 그대로 유지됩니다.", false);
    showToast("기본 데이터로 복원했습니다.");
  });

  // ── Apply URL Deep-Link Params (?store=, ?shop=, ?region=, ?view=, ?open=, ?q=) ──
  function applyDeepLinkFromLocation() {
    suppressUrlSync = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const deepView = params.get("view");
      const deepRegion = params.get("region");
      const deepStore = params.get("store") || params.get("shop");
      const deepOpen = params.get("open");
      const deepQuery = params.get("q");

      if (deepView && ["map", "services", "tracker", "trend", "magazine"].includes(deepView)) {
        setView(deepView);
      }
      if (deepQuery) {
        state.searchQuery = deepQuery;
        const sInput = document.getElementById("search-input");
        if (sInput) sInput.value = deepQuery;
      }
      if (deepOpen === "1" || deepOpen === "true") {
        state.openNowOnly = true;
      }
      if (deepRegion) {
        const matched = resolveRegionParam(deepRegion);
        if (matched) {
          applyRegionFilter(matched, true);
        }
      } else if (deepQuery || state.openNowOnly) {
        renderAll();
      }
      if (deepStore) {
        if (state.activeView === "magazine" && typeof window.openMagShop === "function") {
          window.openMagShop(deepStore);
        } else {
          focusShop(deepStore);
        }
      }
    } catch (e) {
      console.error("Deep link error:", e);
    } finally {
      suppressUrlSync = false;
      updateDocumentTitle();
    }
  }

  window.addEventListener("popstate", () => {
    if (appBooted) applyDeepLinkFromLocation();
  });

  // ── Async Boot: Fetch data/stores.json first for fast initial paint ──
  async function boot() {
    const listEl = document.getElementById("sidebar-list");
    if (listEl) {
      listEl.innerHTML = `<div class="loading-box">매장 데이터를 불러오는 중...</div>`;
    }
    try {
      const res = await fetch("data/stores.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      RAW_DATA = {
        shops: Array.isArray(data.shops) ? data.shops : [],
        services: Array.isArray(data.services) ? data.services : []
      };
      EMBEDDED_RAW_BACKUP = JSON.parse(JSON.stringify(RAW_DATA));
      restoreBridgeShopsCache();
      window.AMECAJI_RAW_DATA = RAW_DATA;
      migrateLegacyMiniAppStorage();

      populateFilterDropdowns();
      renderAll();
      updateBridgeUI();
      appBooted = true;
      applyDeepLinkFromLocation();
    } catch (err) {
      console.error("Failed to load stores.json:", err);
      if (listEl) {
        listEl.innerHTML = `<div class="loading-box">매장 데이터를 불러오지 못했습니다 (${escapeHtml(err.message)}).<br/>로컬 파일 직접 실행(file://) 대신 웹 서버로 열어 주세요.</div>`;
      }
    }
  }

  boot();
})();
