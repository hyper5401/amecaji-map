/* ==========================================================================
   Amecaji Map — Precision Search (Hangul Chosung + Brand Aliases) &
   Business Hours Evaluator ("지금 영업 중")
   ========================================================================== */
(function (global) {
  "use strict";

  const CHOSUNG = [
    "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ",
    "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"
  ];
  const CHOSUNG_SET = new Set(CHOSUNG);

  function extractChosung(str) {
    let out = "";
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      const code = s.charCodeAt(i);
      if (code >= 0xac00 && code <= 0xd7a3) {
        out += CHOSUNG[Math.floor((code - 0xac00) / 588)];
      } else if (CHOSUNG_SET.has(s[i])) {
        out += s[i];
      } else if (/[a-zA-Z0-9]/.test(s[i])) {
        out += s[i].toLowerCase();
      }
    }
    return out;
  }

  function isChosungOnly(token) {
    if (!token) return false;
    let hasCho = false;
    for (let i = 0; i < token.length; i++) {
      const ch = token[i];
      if (CHOSUNG_SET.has(ch)) {
        hasCho = true;
      } else if (ch !== " ") {
        return false;
      }
    }
    return hasCho;
  }

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/[·•・,./\\\-_'"()\[\]{}:;!?&+#~]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function compactText(str) {
    return normalizeText(str).replace(/\s+/g, "");
  }

  // Bidirectional synonym / brand / transliteration / region alias groups
  const ALIAS_GROUPS = [
    ["레드윙", "redwing", "red wing", "rw"],
    ["버즈릭슨", "buzzrickson", "buzz ricksons", "buzz rickson"],
    ["리얼맥코이", "realmccoy", "real mccoys", "real mccoy", "더리얼맥코이"],
    ["웨어하우스", "warehouse"],
    ["풀카운트", "fullcount", "full count"],
    ["오어슬로우", "orslow", "or slow"],
    ["더블알엘", "rrl", "랄프로렌", "ralphlauren", "ralph lauren", "폴로", "polo"],
    ["바버", "barbour"],
    ["알든", "alden"],
    ["필슨", "filson"],
    ["칼하트", "carhartt"],
    ["리바이스", "levis", "levi", "lvc"],
    ["리", "lee"],
    ["랭글러", "wrangler"],
    ["닥터마틴", "drmartens", "dr martens"],
    ["대너", "danner"],
    ["울버린", "wolverine"],
    ["화이츠", "whites", "white's"],
    ["웨스코", "wesco"],
    ["클린치", "clinch"],
    ["바이버그", "viberg"],
    ["파라부트", "paraboot"],
    ["치페와", "chippewa"],
    ["쏘로굿", "thorogood"],
    ["스윙", "schott", "쇼트"],
    ["벨스타프", "belstaff"],
    ["엔지니어드가먼츠", "engineeredgarments", "engineered garments", "eg"],
    ["니들스", "needles", "네펜데스", "nepenthes"],
    ["캡틴선샤인", "kapitansunshine", "kaptain sunshine"],
    ["오라리", "auralee"],
    ["코모리", "comoli"],
    ["빔즈", "beams", "빔즈플러스", "beams plus"],
    ["케피탈", "캐피탈", "kapital"],
    ["비즈빔", "visvim"],
    ["포터", "porter", "요시다포터"],
    ["브론슨", "bronson"],
    ["모드맨", "modeman", "mode man"],
    ["카키스", "khakis"],
    ["오쿠스", "ohkoos"],
    ["배럴즈", "barrels"],
    ["라스트픽", "lastpick", "last pick"],
    ["서플라이루트", "supplyroute", "supply route"],
    ["아카펠라", "acappella"],
    ["네스트스토어", "neststore", "nest store"],
    ["테이크아이비", "takeivy", "take ivy"],
    ["테너리", "tannery"],
    ["블랙샤인", "blackshine", "black shine"],
    ["리부트", "reboot"],
    ["거스틴", "gustin"],
    ["콘밀", "conemills", "cone mills", "화이트오크", "white oak", "whiteoak"],
    ["비달리아", "vidalia"],
    ["아메카지", "amekaji", "amecaji", "아메리칸캐주얼"],
    ["빈티지", "vintage", "구제", "세컨핸드", "secondhand"],
    ["워크웨어", "workwear"],
    ["밀리터리", "military", "서플러스", "surplus", "군복"],
    ["데님", "denim", "셀비지", "selvedge", "selvage", "청바지", "진"],
    ["부츠", "boots", "boot", "워커", "가죽", "leather", "슈즈", "shoes", "구두"],
    ["수선", "리페어", "repair", "리솔", "resole", "전창", "창갈이", "슈케어", "shoecare", "공방", "체인스티치"],
    ["편집숍", "셀렉트", "select", "편집샵"],
    ["아웃도어", "outdoor", "캠핑"],
    ["아이비", "ivy", "프레피", "preppy", "클래식", "classic"],
    ["성수", "성수동", "서울숲", "seongsu", "뚝섬"],
    ["연남", "연남동", "망원", "망원동", "yeonnam", "mangwon"],
    ["홍대", "합정", "서교", "상수", "hongdae", "hapjeong"],
    ["연희", "연희동", "yeonhui"],
    ["한남", "한남동", "이태원", "용산", "삼각지", "해방촌", "hannam", "itaewon"],
    ["종로", "을지로", "서촌", "안국", "삼청", "명동", "동대문", "jongno", "seochon", "euljiro"],
    ["도산", "신사", "압구정", "가로수길", "강남", "청담", "sinsa", "apgujeong", "gangnam"],
    ["수원", "행궁동", "suwon"],
    ["부산", "전포", "서면", "남포", "해운대", "busan"],
    ["대구", "동성로", "삼덕", "daegu"],
    ["대전", "은행동", "대흥동", "daejeon"],
    ["광주", "전주", "객사", "gwangju", "jeonju"],
    ["제주", "애월", "서귀포", "jeju"],
    ["미국", "해외", "usa", "us"]
  ];

  // Build quick lookup: compact alias -> list of normalized terms in same group
  const ALIAS_MAP = new Map();
  ALIAS_GROUPS.forEach(group => {
    const norms = group.map(compactText).filter(Boolean);
    norms.forEach(term => {
      const existing = ALIAS_MAP.get(term) || [];
      norms.forEach(t => {
        if (!existing.includes(t)) existing.push(t);
      });
      ALIAS_MAP.set(term, existing);
    });
  });

  function expandQueryToken(rawToken) {
    const c = compactText(rawToken);
    if (!c) return [];
    const out = new Set([c]);
    if (ALIAS_MAP.has(c)) {
      ALIAS_MAP.get(c).forEach(v => out.add(v));
    }
    return Array.from(out);
  }

  // Pre-build search index per item (cached on object via WeakMap)
  const indexCache = new WeakMap();

  function getItemIndex(item) {
    if (indexCache.has(item)) return indexCache.get(item);
    const nameRaw = item.name || "";
    const regionRaw = [item.region, item.region_detail].filter(Boolean).join(" ");
    const addressRaw = item.address || "";
    const catRaw = item.category || "";
    const tagsRaw = (item.tags || []).join(" ");
    const summaryRaw = item.summary || "";
    const igHandle = item.instagram_handle || "";
    const webRaw = (item.website_url || "").replace(/^https?:\/\/(www\.)?/i, "");
    const allRaw = [nameRaw, catRaw, regionRaw, addressRaw, tagsRaw, summaryRaw, igHandle, webRaw].join(" ");

    const nameNorm = normalizeText(nameRaw);
    const nameCompact = compactText(nameRaw);
    const nameCho = extractChosung(nameRaw);

    const regionCompact = compactText(regionRaw + " " + addressRaw);
    const regionCho = extractChosung(regionRaw + " " + addressRaw);

    const tagCompact = compactText(tagsRaw + " " + catRaw + " " + igHandle);
    const tagCho = extractChosung(tagsRaw + " " + catRaw);

    const fullNorm = normalizeText(allRaw);
    const fullCompact = compactText(allRaw);
    const fullCho = extractChosung(allRaw);

    const idx = {
      nameNorm,
      nameCompact,
      nameCho,
      regionCompact,
      regionCho,
      tagCompact,
      tagCho,
      fullNorm,
      fullCompact,
      fullCho
    };
    indexCache.set(item, idx);
    return idx;
  }

  /**
   * Merge adjacent tokens when their compacted bigram matches a known brand/region alias
   * (e.g. "red wing" -> "redwing", "성수 red wing" -> ["성수", "redwing"]).
   */
  function tokenizeWithAliases(cleaned) {
    const raw = cleaned.split(/\s+/).filter(Boolean);
    const merged = [];
    for (let i = 0; i < raw.length; i++) {
      if (i + 1 < raw.length) {
        const bi = compactText(raw[i] + raw[i + 1]);
        if (ALIAS_MAP.has(bi)) {
          merged.push(bi);
          i += 1;
          continue;
        }
      }
      merged.push(raw[i]);
    }
    return merged;
  }

  /**
   * Returns 0 if no match, or a positive relevance score (> 0) if all tokens match.
   */
  function scoreShopSearch(item, rawQuery) {
    const cleaned = String(rawQuery || "").trim();
    if (!cleaned) return 1;
    const tokens = tokenizeWithAliases(cleaned);
    if (!tokens.length) return 1;

    const idx = getItemIndex(item);
    let totalScore = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      let tokBest = 0;

      if (isChosungOnly(tok)) {
        const cho = tok.replace(/\s+/g, "");
        if (idx.nameCho.startsWith(cho)) tokBest = Math.max(tokBest, 120);
        else if (idx.nameCho.includes(cho)) tokBest = Math.max(tokBest, 95);
        else if (idx.regionCho.includes(cho)) tokBest = Math.max(tokBest, 70);
        else if (idx.tagCho.includes(cho)) tokBest = Math.max(tokBest, 65);
        else if (idx.fullCho.includes(cho)) tokBest = Math.max(tokBest, 45);
      } else {
        const variants = expandQueryToken(tok);
        for (let v = 0; v < variants.length; v++) {
          const term = variants[v];
          const isExactToken = v === 0;
          const mult = isExactToken ? 1 : 0.9;
          if (idx.nameCompact === term) tokBest = Math.max(tokBest, 160 * mult);
          else if (idx.nameCompact.startsWith(term)) tokBest = Math.max(tokBest, 130 * mult);
          else if (idx.nameCompact.includes(term)) tokBest = Math.max(tokBest, 105 * mult);
          else if (idx.tagCompact.includes(term)) tokBest = Math.max(tokBest, 85 * mult);
          else if (idx.regionCompact.includes(term)) tokBest = Math.max(tokBest, 75 * mult);
          else if (idx.fullCompact.includes(term)) tokBest = Math.max(tokBest, 55 * mult);
        }
        // Mixed Hangul + trailing chosung (e.g. "모드ㅁ")
        if (tokBest === 0 && /[ㄱ-ㅎ]/.test(tok)) {
          const mixedCho = extractChosung(tok);
          if (mixedCho && idx.nameCho.includes(mixedCho)) tokBest = 60;
          else if (mixedCho && idx.fullCho.includes(mixedCho)) tokBest = 35;
        }
      }

      if (tokBest === 0) return 0; // AND match across tokens
      totalScore += tokBest;
    }

    // Bonus for full phrase match in name
    const wholeCompact = compactText(cleaned);
    if (wholeCompact && idx.nameCompact.includes(wholeCompact)) {
      totalScore += 50;
    }
    return totalScore;
  }

  /* ========================================================================
     Business Hours Parser & Live Status ("지금 영업 중")
     ======================================================================== */
  const DAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];
  const DAY_SHORT_TO_IDX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function getClockForItem(item, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    let tz = "Asia/Seoul";
    if (item && (item.region === "미국" || item.region === "해외-미국")) {
      // Rough longitude-based US timezone (SF ~ -122 -> PT, LA/Vidalia ~ -91 -> CT, NC ~ -79 -> ET)
      const lng = typeof item.lng === "number" ? item.lng : -95;
      if (lng < -115) tz = "America/Los_Angeles";
      else if (lng < -85) tz = "America/Chicago";
      else tz = "America/New_York";
    }
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(now);
      const map = {};
      parts.forEach(p => { map[p.type] = p.value; });
      const dayIdx = DAY_SHORT_TO_IDX[map.weekday];
      let h = parseInt(map.hour, 10);
      if (h === 24) h = 0;
      const m = parseInt(map.minute, 10);
      if (dayIdx != null && !isNaN(h) && !isNaN(m)) {
        return { dayIdx, mins: h * 60 + m, tz };
      }
    } catch (e) {}
    // Fallback: UTC+9 for Korea
    const kst = new Date(now.getTime() + 9 * 3600000);
    return {
      dayIdx: kst.getUTCDay(),
      mins: kst.getUTCHours() * 60 + kst.getUTCMinutes(),
      tz: "Asia/Seoul"
    };
  }

  function parseSlotRange(rawVal) {
    if (!rawVal) return null;
    const s = String(rawVal).trim();
    if (!s) return null;
    if (/휴무|휴업|closed/i.test(s)) return { closed: true };
    if (/24시간|24\s*h/i.test(s)) return { start: 0, end: 1440, overnight: false, allDay: true, label: "24시간" };

    const m = s.match(/(\d{1,2}):(\d{2})\s*[-~–]\s*(\d{1,2}):(\d{2})/);
    if (!m) return null;
    const sh = parseInt(m[1], 10);
    const sm = parseInt(m[2], 10);
    const eh = parseInt(m[3], 10);
    const em = parseInt(m[4], 10);
    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return null;

    const start = sh * 60 + sm;
    let end = eh * 60 + em;
    let overnight = false;

    if (eh === 0 && em === 0 && !/익일/.test(s)) {
      end = 1440;
    } else if (end <= start || /익일/.test(s)) {
      end += 1440;
      overnight = true;
    }

    const fmt = (hh, mm) => String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return {
      start,
      end,
      overnight,
      openStr: fmt(sh, sm),
      closeStr: fmt(eh, em) + (overnight && !(eh === 0 && em === 0) ? "(익일)" : "")
    };
  }

  function parseHoursTextFallback(hoursStr) {
    if (!hoursStr || typeof hoursStr !== "string") return null;
    const weekly = {};
    const dayOrder = ["월", "화", "수", "목", "금", "토", "일"];
    const segments = hoursStr.split(/\s*\/\s*/);
    let matchedAny = false;

    segments.forEach(seg => {
      const t = seg.trim();
      if (!t) return;
      if (t.startsWith("매일")) {
        const val = t.replace(/^매일\s*/, "").trim();
        dayOrder.forEach(d => { weekly[d] = val; });
        matchedAny = true;
        return;
      }
      const m = t.match(/^([월화수목금토일])(?:\s*[-~]\s*([월화수목금토일]))?\s+(.+)$/);
      if (!m) return;
      const d1 = dayOrder.indexOf(m[1]);
      const d2 = m[2] ? dayOrder.indexOf(m[2]) : d1;
      const val = m[3].trim();
      if (d1 < 0 || d2 < 0) return;
      let cur = d1;
      for (let guard = 0; guard < 7; guard++) {
        weekly[dayOrder[cur]] = val;
        if (cur === d2) break;
        cur = (cur + 1) % 7;
      }
      matchedAny = true;
    });
    return matchedAny ? weekly : null;
  }

  function getOpenStatus(item, nowDate) {
    if (!item) return { code: "unknown", isOpen: false, label: "시간 미등록", detail: "" };
    if (item.business_status && /^CLOSED/i.test(item.business_status)) {
      return { code: "closed", isOpen: false, label: "영업 중단", detail: "" };
    }

    const weekly = (item.hours_weekly && Object.keys(item.hours_weekly).length)
      ? item.hours_weekly
      : parseHoursTextFallback(item.hours);

    if (!weekly) {
      return { code: "unknown", isOpen: false, label: "시간 미등록", detail: "" };
    }

    const clock = getClockForItem(item, nowDate);
    const todayKey = DAYS_KO[clock.dayIdx];
    const yestKey = DAYS_KO[(clock.dayIdx + 6) % 7];

    // 1. Check yesterday's overnight slot continuing past midnight
    const yestSlot = parseSlotRange(weekly[yestKey]);
    if (yestSlot && !yestSlot.closed && yestSlot.overnight) {
      const shiftedNow = clock.mins + 1440;
      if (shiftedNow < yestSlot.end) {
        const rem = yestSlot.end - shiftedNow;
        if (rem <= 45) {
          return { code: "soon", isOpen: true, label: "곧 마감", detail: `${yestSlot.closeStr} 마감` };
        }
        return { code: "open", isOpen: true, label: "영업 중", detail: `${yestSlot.closeStr} 마감` };
      }
    }

    // 2. Check today's slot
    const todaySlot = parseSlotRange(weekly[todayKey]);
    if (!todaySlot) {
      return { code: "unknown", isOpen: false, label: "시간 확인 필요", detail: "" };
    }
    if (todaySlot.closed) {
      return { code: "closed", isOpen: false, label: "오늘 휴무", detail: `${todayKey}요일 휴무` };
    }
    if (todaySlot.allDay) {
      return { code: "open", isOpen: true, label: "영업 중", detail: "24시간" };
    }

    if (clock.mins >= todaySlot.start && clock.mins < todaySlot.end) {
      const rem = todaySlot.end - clock.mins;
      if (rem <= 45) {
        return { code: "soon", isOpen: true, label: "곧 마감", detail: `${todaySlot.closeStr} 마감` };
      }
      return { code: "open", isOpen: true, label: "영업 중", detail: `${todaySlot.closeStr} 마감` };
    }
    if (clock.mins < todaySlot.start) {
      return { code: "closed", isOpen: false, label: "오픈 전", detail: `${todaySlot.openStr} 오픈` };
    }
    return { code: "closed", isOpen: false, label: "영업 종료", detail: `${todaySlot.closeStr} 마감` };
  }

  /**
   * Resolves canonical map link rule:
   * - Domestic (Korea): Naver Map
   * - Overseas (USA / non-Korea): Google Maps
   */
  function getMapLink(item) {
    if (!item) return null;
    const isOverseas = item.region === "미국" || item.region === "해외-미국" || (!item.naver_map_url && item.google_map_url);
    if (isOverseas) {
      const url = item.google_map_url ||
        (typeof item.lat === "number" && typeof item.lng === "number"
          ? `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`
          : null);
      return url ? { url, label: "구글 지도 ↗", provider: "google" } : null;
    }
    if (item.naver_map_url) {
      return { url: item.naver_map_url, label: "네이버 지도 ↗", provider: "naver" };
    }
    return null;
  }

  global.AmecajiSearch = {
    extractChosung,
    isChosungOnly,
    normalizeText,
    compactText,
    scoreShopSearch,
    getOpenStatus,
    getMapLink
  };
})(window);
