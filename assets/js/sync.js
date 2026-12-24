/* ═══════════ 피클 백엔드 수동 동기화 모듈 ═══════════ */
(function () {
  "use strict";
  var btn = document.getElementById("sync-request-btn");
  if (!btn) return;
  var txt = btn.querySelector(".pk-sync-txt");
  var IDLE = "동기화", BUSY = "동기화 중…", OK = "동기화 완료", FAIL = "동기화 실패";
  var busy = false, backTimer = null, toastEl = null;

  function setBtn(state, text) {
    btn.classList.toggle("is-syncing", state === "busy");
    btn.classList.toggle("is-done", state === "done");
    btn.disabled = (state === "busy");
    btn.setAttribute("aria-busy", state === "busy" ? "true" : "false");
    if (txt) txt.textContent = text;
  }
  function toast(msg, ms) {
    if (typeof window.showToast === "function") {
      try { window.showToast(msg); return; } catch (e) {}
    }
    if (!toastEl) {
      toastEl = document.getElementById("pk-sync-toast");
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.id = "pk-sync-toast";
        toastEl.setAttribute("role", "status");
        toastEl.setAttribute("aria-live", "polite");
        document.body.appendChild(toastEl);
      }
    }
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastEl.__t);
    toastEl.__t = setTimeout(function () { toastEl.classList.remove("on"); }, ms || 2800);
  }
  function fmt(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  window.PK_FMT = fmt;
  function setLine(text) {
    var el = document.getElementById("pk-sync-line");
    if (!el || !text) return;
    el.textContent = text;
    el.hidden = false;
  }
  function staticWeb() {
    return location.protocol === "file:" || /(^|\.)github\.io$/i.test(location.hostname);
  }
  function back() {
    clearTimeout(backTimer);
    backTimer = setTimeout(function () { busy = false; setBtn("idle", IDLE); }, 2600);
  }

  (function showInitial() {
    try {
      var d0 = window.initialData;
      if (d0 && d0.synced_at) {
        var extra = (d0.summary && d0.summary.line) ? " · " + d0.summary.line : "";
        setLine("기준 시각 " + fmt(d0.synced_at) + extra);
      }
    } catch (e) {}
  })();

  btn.addEventListener("click", function (ev) {
    ev.preventDefault();
    if (busy) return;
    if (staticWeb()) { toast("정적 웹에서는 자동 동기화가 지원되지 않습니다"); return; }
    busy = true;
    clearTimeout(backTimer);
    setBtn("busy", BUSY);
    var since = "";
    try { since = (typeof window.PK_SINCE === "function" && window.PK_SINCE()) || ""; } catch (e) { since = ""; }
    var body = { since: since, view: "pickle-mini-app" };
    try {
      var extra = (typeof window.PK_EXTRA === "function" && window.PK_EXTRA()) || {};
      for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) body[k] = extra[k]; }
    } catch (e3) {}
    var ctrl = (typeof AbortController === "function") ? new AbortController() : null;
    var watchdog = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);

    fetch("api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      var ct = (r.headers && r.headers.get ? (r.headers.get("content-type") || "") : "");
      if (ct.indexOf("json") < 0) { var e1 = new Error("not-json"); e1.pkStatic = true; throw e1; }
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      clearTimeout(watchdog);
      if (!d || d.ok === false) throw new Error((d && d.message) || "sync-failed");
      var detail = "", lineExtra = "";
      try {
        var out = (typeof window.PK_APPLY === "function") ? window.PK_APPLY(d) : "";
        if (out && typeof out === "object") { detail = out.toast || ""; lineExtra = out.line || detail; }
        else { detail = out || ""; lineExtra = detail; }
      } catch (e2) { detail = ""; lineExtra = ""; }
      setLine("기준 시각 " + fmt(d.synced_at) + (lineExtra ? " · " + lineExtra : ""));
      setBtn("done", OK);
      toast("동기화 완료" + (detail ? " · " + detail : ""));
      back();
    }).catch(function (err) {
      clearTimeout(watchdog);
      busy = false;
      setBtn("idle", IDLE);
      if (err && err.pkStatic) toast("정적 웹에서는 자동 동기화가 지원되지 않습니다");
      else toast("동기화 실패 — 잠시 뒤 다시 눌러 주세요");
    });
  });

  window.PK_EXTRA = function () {
    var out = { shops_known: 0, services_known: 0 };
    try {
      var raw = window.AMECAJI_RAW_DATA;
      out.shops_known = (raw && raw.shops) ? raw.shops.length : 0;
      out.services_known = (raw && raw.services) ? raw.services.length : 0;
    } catch (e) {}
    return out;
  };

  window.PK_APPLY = function (res) {
    var s = res && res.summary;
    if (!s) return "";
    function setText(id, v) {
      var el = document.getElementById(id);
      if (el && v !== null && v !== undefined && v !== "") el.textContent = String(v);
    }
    var added = 0;
    try {
      var raw = window.AMECAJI_RAW_DATA;
      if (raw && Array.isArray(raw.shops)) {
        (res.new_shops || []).forEach(function (sh) {
          if (!sh || !sh.id) return;
          var dup = raw.shops.some(function (x) { return x.id === sh.id; });
          if (!dup) { sh.dataset = "shops"; raw.shops.push(sh); added++; }
        });
      }
    } catch (e) {}
    var newSvc = (res.new_services || []).length;
    setText("side-count-shops", s.shops);
    setText("side-count-services", s.services);
    setText("side-count-trend", s.trend_items);
    setText("bridge-stat-shops", s.shops + " / " + s.services);
    setText("bridge-stat-trend", s.trend_days + "일 · " + s.trend_items + "건");
    setText("bridge-stat-source", "피클 동기화");
    var last = document.getElementById("bridge-last-sync-line");
    if (last) {
      last.textContent = "마지막 동기화: " + (window.PK_FMT ? window.PK_FMT(res.synced_at) : res.synced_at) +
        " KST · 매장 DB " + (s.source_updated ? String(s.source_updated).slice(0, 10) : "") + " 기준";
    }
    var badge = document.getElementById("side-bridge-badge");
    if (badge) {
      var d = (window.PK_FMT ? window.PK_FMT(res.synced_at) : "").slice(5);
      badge.textContent = "동기화 " + d + " · 매장 " + s.shops + "곳";
      badge.title = "피클 백엔드가 " + (s.source_updated ? String(s.source_updated).slice(0, 10) : "") + " 매장 DB 로 갱신";
    }
    if (added && typeof window.renderAll === "function") {
      try { window.renderAll(); } catch (e) {}
    }
    var text = "매장 " + s.shops + " · 공방 " + s.services + " · 트렌드 " + s.trend_items + "건";
    if (added) text += " · 새 매장 " + added + "곳 추가";
    if (newSvc) text += " · 새 공방 " + newSvc + "곳(목록은 다음 재빌드에)";
    return { toast: text, line: text };
  };

  (function () {
    try {
      var d = window.initialData, s = d && d.summary;
      if (!s) return;
      var badge = document.getElementById("side-bridge-badge");
      if (badge && d.synced_at && window.PK_FMT) {
        badge.textContent = "동기화 " + window.PK_FMT(d.synced_at).slice(5) + " · 매장 " + s.shops + "곳";
      }
    } catch (e) {}
  })();
})();
