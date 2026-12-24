/* ═══════════ 장소 매거진 (지연 로딩 모듈) ═══════════ */
(function () {
  "use strict";

  var MAG = null;
  var PLACE = {};
  var ALL = {};
  var loaded = false;
  var loadingPromise = null;
  var rendered = false;
  var pendingShopId = null;

  var KIND = {
    visit: "방문기",
    repair: "수선기",
    buy: "구입기",
    wear: "착용기",
    brand: "브랜드",
    draft: "노션 초안",
    warn: "주의"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function br(s) {
    return esc(s).replace(/\\n|\n/g, "<br>");
  }
  function hasPhoto(p) {
    return !!(p && p.photos && p.photos.length);
  }
  function photoShort(p) {
    var src = (p.photos[0].src || "");
    if (src === "naver_place") return "네이버 플레이스";
    if (src === "wikimedia_pd") return "Wikimedia";
    if (src === "user") return "직접 촬영";
    return "Google Maps";
  }
  function cardDeck(id, p) {
    var d = {
      "AMC-056": "아메카지와 밀리터리, 두 줄로만 거는 셀렉트.",
      "AMC-066": "레드윙을 신어보고 관리까지 묻는 1~2층.",
      "AMC-059": "서울숲길 3층, 미국 빈티지.",
      "AMC-216": "세컨핸드 데님과 바버샵이 같은 층에.",
      "AMC-014": "망원동 204호, 오래 알려진 이름의 빈티지.",
      "AMC-027": "빈티지와 셀렉트를 겹친 연남의 골목.",
      "AMC-041": "고르는 기준을 앞세우는 서촌의 아메카지.",
      "AMC-042": "아이비와 아메카지가 한 매장에.",
      "AMC-044": "지하의 수제화, 발부터 다시 재는 곳.",
      "AMC-232": "란디스 머신이 있는 리솔 공방.",
      "AMC-233": "명동에서 레드윙·부츠 전창교체.",
      "AMC-167": "선주문으로 짓는 미국 셀비지.",
      "AMC-166": "124년, 지금은 재단이 지키는 방직소.",
      "AMC-165": "콘밀의 직기 46대, 2024년 파산.",
      "AMC-010": "연남 2층, 데님 3사를 한 층에서."
    };
    return d[id] || (p && p.intro ? p.intro.slice(0, 46) + "…" : "");
  }
  function flagsHtml(p) {
    var f = "";
    if (p.visited) f += '<span class="mag-badge visit">직접 방문</span>';
    if (p.isNew) f += '<span class="mag-badge new">NEW</span>';
    if (p.posts && p.posts.length) f += '<span class="mag-badge rec">기록 ' + p.posts.length + "</span>";
    return f ? '<span class="cflags">' + f + "</span>" : "";
  }

  function ensureLoaded() {
    if (loaded) return Promise.resolve(MAG);
    if (loadingPromise) return loadingPromise;
    loadingPromise = fetch("data/magazine.json")
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        MAG = data;
        PLACE = {};
        ALL = {};
        (MAG.places || []).forEach(function (p) { PLACE[p.id] = p; ALL[p.id] = p; });
        (MAG.extra || []).forEach(function (p) { ALL[p.id] = p; });
        loaded = true;
        renderContent();
        if (pendingShopId) {
          var id = pendingShopId;
          pendingShopId = null;
          openMagShop(id);
        }
        return MAG;
      })
      .catch(function (err) {
        loadingPromise = null;
        var feed = document.getElementById("mag-feed");
        if (feed) {
          feed.innerHTML = '<div class="mag-note">매거진 데이터를 불러오지 못했습니다 (' + esc(err.message) + ").</div>";
        }
        throw err;
      });
    return loadingPromise;
  }

  function renderContent() {
    if (rendered || !MAG) return;
    rendered = true;

    /* ── 랭킹 ── */
    var rankEl = document.getElementById("mag-rank");
    if (rankEl) {
      rankEl.innerHTML = "";
      (MAG.rank || []).forEach(function (r, i) {
        var it = ALL[r.id];
        if (!it) return;
        var li = document.createElement("li");
        li.innerHTML =
          '<button type="button" class="mag-rankrow" data-mag-shop="' + esc(r.id) + '" aria-label="' + esc(it.name) + ' 상세 보기">' +
            '<span class="num">' + String(i + 1).padStart(2, "0") + "</span>" +
            '<span class="nm">' + esc(it.name) + "<i>" + esc(it.regionEn || it.region || "") + "</i></span>" +
            '<span class="ln">' + esc(r.line) + "</span>" +
            '<span class="ar" aria-hidden="true">→</span>' +
          "</button>";
        rankEl.appendChild(li);
      });
    }

    /* ── 테마 바 ── */
    var tb = document.getElementById("mag-themebar");
    if (tb) {
      tb.innerHTML = "";
      (MAG.themes || []).forEach(function (t) {
        var a = document.createElement("a");
        a.className = "mag-chip";
        a.href = "#mag-th-" + t.id;
        a.innerHTML = esc(t.title) + " <b>" + t.cnt + "</b>";
        tb.appendChild(a);
      });
    }

    /* ── 테마별 카드 ── */
    var feed = document.getElementById("mag-feed");
    if (feed) {
      feed.innerHTML = "";
      (MAG.themes || []).forEach(function (t) {
        var sec = document.createElement("section");
        sec.className = "mag-theme";
        sec.id = "mag-th-" + t.id;
        var html =
          '<div class="mag-themehead"><h3>' + esc(t.title) + "</h3>" +
          '<span class="cnt">' + t.cnt + "곳</span>" +
          '<span class="en">' + esc(t.en) + "</span></div>" +
          '<p class="mag-themedeck">' + esc(t.deck) + '</p><div class="mag-grid">';
        (t.ids || []).forEach(function (id) {
          var p = PLACE[id];
          if (!p) return;
          var tags = (p.points[0] || "").replace(/^(취급|작업|구성|방식|성격|직기|상태|장비|연결|동선|방식)\s*—\s*/, "");
          var tagline = tags.split(/[·\/]/).map(function (x) { return x.trim(); })
            .filter(function (x) { return x; }).slice(0, 2)
            .map(function (x) { return "#" + x.replace(/\s+/g, "").slice(0, 14); }).join(" ");
          html +=
            '<button type="button" class="mag-card" data-mag-shop="' + esc(id) + '" aria-label="' + esc(p.name) + ' 상세 보기">' +
              '<div class="mag-cover mag-fig-' + esc(p.fig) + (hasPhoto(p) ? " has-photo" : "") + '">' +
                (hasPhoto(p) ? '<img class="ph" src="' + esc(p.photos[0].u) + '" alt="' + esc(p.name) + ' 매장 사진" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove(\'has-photo\');this.remove();">' : "") +
                '<span class="strip"></span>' +
                '<span class="plate">' + esc(p.plate) + "</span>" + flagsHtml(p) +
                '<span class="ghost">' + br(p.ghost) + "</span>" +
                '<span class="figcap">' + esc(p.figcap) + "</span>" +
              "</div>" +
              '<div class="mag-cbody">' +
                '<div class="mag-cmeta"><span>' + esc(p.region) + "</span><span>·</span><span>" + esc(p.cat) + "</span></div>" +
                '<div class="mag-cname">' + esc(p.name) + "</div>" +
                '<p class="mag-cdeck">' + esc(cardDeck(id, p)) + "</p>" +
                '<div class="mag-cfoot"><span class="mag-ctags">' + esc(tagline) + "</span>" +
                  (hasPhoto(p) ? '<span class="mag-ccredit">사진 ' + esc(photoShort(p)) + "</span>" : "") +
                  (p.posts && p.posts.length ? '<span class="mag-recdot">기록</span>' : "") +
                "</div>" +
              "</div>" +
            "</button>";
        });
        html += "</div>";
        sec.innerHTML = html;
        feed.appendChild(sec);
      });
    }

    /* ── 기록 연결 ── */
    var recsEl = document.getElementById("mag-recs");
    if (recsEl) {
      recsEl.innerHTML = "";
      var rows = [];
      (MAG.places || []).concat(MAG.extra || []).forEach(function (p) {
        if (p.posts && p.posts.length) rows.push(p);
      });
      var order = { visit: 0, repair: 1, buy: 2, wear: 3, brand: 4, draft: 5, warn: 6 };
      rows.sort(function (a, b) {
        var ka = Math.min.apply(null, a.posts.map(function (x) { return order[x.kind] == null ? 9 : order[x.kind]; }));
        var kb = Math.min.apply(null, b.posts.map(function (x) { return order[x.kind] == null ? 9 : order[x.kind]; }));
        return ka - kb;
      });
      rows.forEach(function (p) {
        var el = document.createElement("article");
        el.className = "mag-rec";
        var posts = p.posts.map(function (x) {
          return '<a class="mag-post" href="' + esc(x.u) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="k ' + (x.kind === "warn" ? "warn" : x.kind === "draft" ? "draft" : "") + '">' + esc(KIND[x.kind] || "기록") + "</span>" +
            '<span class="tx"><span class="tt">' + esc(x.t) + '</span><span class="mm">' + esc(x.d) + " · 열기 ↗</span></span>" +
          "</a>";
        }).join("");
        el.innerHTML =
          '<div class="mag-rec-head"><h4>' + esc(p.name) + "</h4>" +
            '<span class="meta">' + esc(p.region || "") + " · " + esc(p.cat || "") + "</span>" +
            '<button type="button" class="jump" data-mag-jump="' + esc(p.id) + '">지도 핀 →</button></div>' +
          (p.note ? '<p class="mag-rec-note">' + esc(p.note) + "</p>" : "") +
          '<div class="mag-postlist">' + posts + "</div>";
        recsEl.appendChild(el);
      });
    }

    /* ── 지도 밖 ── */
    var outEl = document.getElementById("mag-out");
    if (outEl) {
      outEl.innerHTML = "";
      (MAG.outside || []).forEach(function (o) {
        var el = document.createElement("article");
        el.className = "mag-outcard";
        el.innerHTML =
          '<div class="top"><span class="city">' + esc(o.city) + "</span><h4>" + esc(o.ko || o.name) + "</h4>" +
            '<span class="en">' + esc(o.name) + "</span></div>" +
          (o.where ? '<p class="ln"><b>위치</b> ' + esc(o.where) + "</p>" : "") +
          (o.hours ? '<p class="ln"><b>영업</b> ' + esc(o.hours) + "</p>" : "") +
          '<p class="ln">' + esc(o.note) + "</p>" +
          '<a class="go" href="' + esc(o.u) + '" target="_blank" rel="noopener noreferrer">' +
            (o.draft ? "노션 초안 열기 ↗" : "글로 읽기 ↗") + "</a>";
        outEl.appendChild(el);
      });
    }
  }

  /* ── 상세 시트 ── */
  var scrim = document.getElementById("magScrim");
  var sheet = document.getElementById("magSheet");
  var lastFocus = null;

  function linkBtn(href, label, cls) {
    return '<a class="mag-btn ' + (cls || "") + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
  }

  function showViewMagazine() {
    if (typeof window.setView === "function") window.setView("magazine");
    else {
      var mv = document.getElementById("magazine-view");
      if (mv) mv.classList.remove("hidden");
    }
  }

  function openMagShop(id) {
    if (!loaded) {
      pendingShopId = id;
      ensureLoaded();
      return;
    }
    var s = ALL[id];
    if (!s) return;
    var mv = document.getElementById("magazine-view");
    if (mv && mv.classList.contains("hidden")) showViewMagazine();
    lastFocus = document.activeElement;
    var cover = document.getElementById("magMcover");
    cover.className = "mag-mcover mag-fig-" + (s.fig || "ink") + (hasPhoto(s) ? " has-photo" : "");
    cover.style.backgroundImage = hasPhoto(s) ? 'url("' + s.photos[0].u + '")' : "";
    document.getElementById("magMplate").textContent = (s.plate ? s.plate + " · " : "") + (s.regionEn || s.region || "");
    document.getElementById("magMghost").innerHTML = br(s.ghost || s.name);
    document.getElementById("magMfigcap").textContent = s.figcap || "";
    document.getElementById("magMkick").textContent = "장소 상세 · " + id + " · " + (s.cat || "");
    document.getElementById("magName").innerHTML = esc(s.name) + (s.en && s.en !== s.name ? "<small>" + esc(s.en) + "</small>" : "");
    var badges = "";
    if (s.visited) badges += '<span class="mag-badge visit">직접 방문</span>';
    if (s.region) badges += '<span class="mag-badge">' + esc(s.region) + "</span>";
    if (s.cat) badges += '<span class="mag-badge">' + esc(s.cat) + "</span>";
    if (s.isNew) badges += '<span class="mag-badge new">NEW · 12-16 발굴</span>';
    if (s.posts && s.posts.length) badges += '<span class="mag-badge rec">기록 ' + s.posts.length + "건</span>";
    document.getElementById("magMbadges").innerHTML = badges;
    document.getElementById("magMaddr").textContent = s.addr || "";
    var gal = document.getElementById("magMgal");
    if (hasPhoto(s)) {
      gal.hidden = false;
      gal.innerHTML = s.photos.map(function (ph, i) {
        return '<figure><img src="' + esc(ph.u) + '" alt="' + esc(s.name) + " 사진 " + (i + 1) +
          '" loading="lazy" decoding="async" onerror="this.closest(\'figure\').remove();">' +
          "<figcaption>사진 " + (i + 1) + " / " + s.photos.length + " · " + esc(ph.credit || "") +
          (ph.cap ? " — " + esc(ph.cap) : "") + "</figcaption></figure>";
      }).join("");
    } else {
      gal.hidden = true;
      gal.innerHTML = "";
    }
    document.getElementById("magMintro").textContent = s.intro || s.note || "";
    document.getElementById("magMpoints").innerHTML = (s.points || []).map(function (p) {
      var m = String(p).split(" — ");
      return '<li><span class="lb">' + esc(m.length > 1 ? m[0] : "") + "</span><span>" + esc(m.length > 1 ? m.slice(1).join(" — ") : p) + "</span></li>";
    }).join("");

    // Map link rule: overseas -> Google Maps, domestic -> Naver Map
    var links = '<button type="button" class="mag-btn primary" data-mag-jump="' + esc(id) + '">지도에서 이 매장 보기</button>';
    links += '<button type="button" class="mag-btn" data-action="share-mag-shop" data-id="' + esc(id) + '">공유 링크 복사</button>';
    if (s.google) links += linkBtn(s.google, "구글 지도 ↗");
    else if (s.naver) links += linkBtn(s.naver, "네이버 지도 ↗");
    if (s.ig) links += linkBtn(s.ig, "인스타그램");
    if (s.web) links += linkBtn(s.web, "공식 사이트");
    if (s.posts && s.posts.length) links += linkBtn(s.posts[0].u, "블로그 기록", "visitlink");
    links += '<button type="button" class="mag-btn" data-action="report-shop" data-id="' + esc(id) + '">정보 수정 제보</button>';
    document.getElementById("magMlinks").innerHTML = links;

    var wrap = document.getElementById("magMrecWrap");
    if (s.posts && s.posts.length) {
      wrap.hidden = false;
      document.getElementById("magMrecs").innerHTML = s.posts.map(function (x) {
        return '<a class="mag-post" href="' + esc(x.u) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="k ' + (x.kind === "warn" ? "warn" : x.kind === "draft" ? "draft" : "") + '">' + esc(KIND[x.kind] || "기록") + "</span>" +
          '<span class="tx"><span class="tt">' + esc(x.t) + '</span><span class="mm">' + esc(x.d) + " · 열기 ↗</span></span></a>";
      }).join("");
    } else {
      wrap.hidden = true;
    }
    document.getElementById("magMsrc").textContent =
      "데이터 · " + (s.src || "아메카지 매장 DB") + (s.checked ? " / " + s.checked : "") + " / 아메카지 매장 DB";

    if (typeof window.syncMagazineUrl === "function") window.syncMagazineUrl(id);
    scrim.hidden = false;
    sheet.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(function () {
      scrim.classList.add("on");
      sheet.classList.add("on");
    });
    document.getElementById("magMclose").focus({ preventScroll: true });
  }

  function closeMag() {
    if (!scrim || !sheet) return;
    scrim.classList.remove("on");
    sheet.classList.remove("on");
    document.body.style.overflow = "";
    setTimeout(function () {
      scrim.hidden = true;
      sheet.hidden = true;
    }, 220);
    if (typeof window.syncMagazineUrl === "function") window.syncMagazineUrl(null);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function jumpToMap(id) {
    closeMag();
    var go = function () {
      if (typeof window.setView === "function") window.setView("map");
      if (typeof window.focusShop === "function") {
        window.focusShop(id);
      } else {
        window.location.search = "?store=" + encodeURIComponent(id);
      }
      if (typeof window.showToast === "function") window.showToast("지도에서 해당 매장으로 이동했습니다.");
    };
    setTimeout(go, 230);
  }

  window.loadMagazineData = ensureLoaded;
  window.openMagShop = openMagShop;
  window.closeMagShop = closeMag;

  /* 이벤트 */
  document.addEventListener("click", function (e) {
    var j = e.target.closest("[data-mag-jump]");
    if (j) {
      e.preventDefault();
      jumpToMap(j.getAttribute("data-mag-jump"));
      return;
    }
    var s = e.target.closest("[data-mag-shop]");
    if (s) {
      e.preventDefault();
      openMagShop(s.getAttribute("data-mag-shop"));
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sheet && sheet.classList.contains("on")) closeMag();
  });
  if (scrim) scrim.addEventListener("click", closeMag);
  var xc = document.getElementById("magMclose");
  if (xc) xc.addEventListener("click", closeMag);
})();
