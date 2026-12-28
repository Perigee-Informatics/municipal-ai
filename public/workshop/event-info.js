/* Event details for the workshop pages: organiser (municipality), place and dates come from the
 * event record (trainer console → इभेन्ट मास्टर) instead of being written into the pages.
 *
 * Which event a page shows:
 *   1. ?event=CODE (or ?e=CODE) in the address; remembered on this device for later visits.
 *   2. The signed-in participant's own event.
 *   3. For the trainer: the newest event of the page's training package.
 *   4. A remembered code, for visitors who are not signed in (needs public_event_brand in the database).
 * Needs account.js (window.WS) loaded first. Without an event, pages keep their written defaults. */
(function () {
  var DEV = "०१२३४५६७८९";
  var dn = function (s) { return String(s).replace(/[0-9]/g, function (d) { return DEV[d]; }); };
  var MONTHS = ["बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज", "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत"];

  /* Days in each Bikram Sambat month, 2080–2090 (2080/01/01 = 2023-04-14).
     Checked day by day against two published converters for 2020–2033; later years are projections. */
  var BS_START = 2080, AD_ANCHOR = Date.UTC(2023, 3, 14);
  var BS_DAYS = [
    [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30], // 2080
    [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31], // 2081
    [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2082
    [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30], // 2083
    [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30], // 2084
    [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30], // 2085
    [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30], // 2086
    [31, 31, 32, 31, 31, 31, 30, 30, 29, 30, 30, 30], // 2087
    [30, 31, 32, 32, 30, 31, 30, 30, 29, 30, 30, 30], // 2088
    [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30], // 2089
    [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30]  // 2090
  ];

  /* "2026-10-10" -> {y:2083, m:6, d:24}, or null outside the table. */
  function toBS(iso) {
    var p = String(iso || "").slice(0, 10).split("-").map(Number);
    if (p.length !== 3 || p.some(isNaN)) return null;
    var days = Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - AD_ANCHOR) / 86400000);
    if (days < 0) return null;
    for (var yi = 0; yi < BS_DAYS.length; yi++) {
      for (var mi = 0; mi < 12; mi++) {
        if (days < BS_DAYS[yi][mi]) return { y: BS_START + yi, m: mi + 1, d: days + 1 };
        days -= BS_DAYS[yi][mi];
      }
    }
    return null;
  }
  function fmtFull(b) { return dn(b.y) + " " + MONTHS[b.m - 1] + " " + dn(b.d); }
  function fmtShort(b) { return MONTHS[b.m - 1] + " " + dn(b.d); }
  /* All dates of an event in one phrase: "२०८३ असोज २४ र २५", "२०८३ असोज ३० र कात्तिक १". */
  function fmtRange(list) {
    if (!list.length) return "";
    if (list.length === 1) return fmtFull(list[0]);
    var first = list[0], out = fmtFull(first), prev = first;
    var rest = list.slice(1).map(function (b) {
      var s = b.y !== prev.y ? fmtFull(b) : b.m !== prev.m ? fmtShort(b) : dn(b.d);
      prev = b; return s;
    });
    return out + (rest.length === 1 ? " र " + rest[0] : ", " + rest.slice(0, -1).join(", ") + " र " + rest[rest.length - 1]);
  }

  function info(ev) {
    if (!ev) return null;
    /* org: the organiser as entered ("पाणिनी गाउँपालिका, अर्घाखाँची"); orgName: just the
       municipality ("पाणिनी गाउँपालिका"), used inside the material text; orgShort: "पाणिनी". */
    var org = String(ev.organized_by || "").trim().replace(/\s+/g, " ");
    // A municipality written without "पालिका" gets it; an organisation (a CSO, in English) does not.
    if (org && !/पालिका/.test(org) && !/[A-Za-z]/.test(org)) org += " पालिका";
    var m = org.match(/^(.*?)\s*(उपमहानगरपालिका|महानगरपालिका|नगरपालिका|गाउँपालिका|पालिका)/);
    var orgName = m ? (m[1] ? m[1].trim() + " " : "") + m[2] : org;
    var short = m ? m[1].replace(/[,\s]+$/, "").trim() : "";
    var iso = (ev.event_dates || []).slice().sort();
    var dates = iso.map(toBS).filter(Boolean);
    return {
      code: ev.code || "",
      name: ev.name || "",
      org: org,
      orgName: orgName,
      orgShort: short || orgName,
      rural: /गाउँपालिका/.test(orgName),
      active: !!ev.is_active,
      place: String(ev.address || "").trim(),
      iso: iso,
      dates: dates,
      dateFull: dates.map(fmtFull),
      dateShort: dates.map(fmtShort),
      dateRange: fmtRange(dates)
    };
  }

  /* ?event=CODE in the address; remembered per package (and generally) for later visits. */
  function urlCode(packageKey) {
    var code = String(new URLSearchParams(location.search).get("event") || "").trim().toUpperCase();
    if (code) {
      try {
        localStorage.setItem("ws-event" + (packageKey ? ":" + packageKey : ""), code);
        localStorage.setItem("ws-event", code);
      } catch (e) {}
    }
    return code;
  }
  function storedCode(packageKey) {
    try { return localStorage.getItem("ws-event" + (packageKey ? ":" + packageKey : "")) || ""; } catch (e) { return ""; }
  }

  async function rpc(name, body) {
    try {
      var res = await fetch(WS.SB_URL + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: { apikey: WS.SB_KEY, Authorization: "Bearer " + WS.SB_KEY, "Content-Type": "application/json" },
        body: JSON.stringify(body || {})
      });
      if (!res.ok) return null;
      var rows = await res.json();
      return rows && rows[0] ? rows[0] : null;
    } catch (e) { return null; }
  }
  async function publicBrand(code) {
    var row = await rpc("public_event_brand", { p_code: code });
    return row ? Object.assign({ code: code }, row) : null;
  }

  /* Which event a page shows. packageKey: the course, "employee" or "representative" (optional); any
     package of that course (municipality or rural municipality) matches.
     Signed in:  ?event=CODE → the participant's own event → the active event → a remembered code
                 → (trainer) the newest event; each only if it belongs to the page's package.
     Not signed in: ?event=CODE → the active event → a remembered code. */
  async function resolve(packageKey) {
    var code = urlCode(packageKey);
    try { if (!WS.ready) await WS.init(); } catch (e) {}
    if (WS.session) {
      var pkgs = null;
      var inPkg = async function (ev) {
        if (!ev) return false;
        if (!packageKey) return true;
        if (!pkgs) pkgs = ((await WS.listPackages()).data || []).filter(function (p) { return courseOf(p.key) === packageKey; }).map(function (p) { return p.id; });
        return pkgs.indexOf(ev.package_id) !== -1;
      };
      if (code) { var byCode = await WS.loadEventByCode(code); if (await inPkg(byCode)) return byCode; }
      if (WS.profile && WS.profile.event_id) { var own = await WS.loadEventForProfile(); if (await inPkg(own)) return own; }
      var all = (await WS.listEvents()).data || [];
      // several events can be active: take the first active one in this package
      var actives = all.filter(function (e) { return e.is_active; });
      for (var a = 0; a < actives.length; a++) if (await inPkg(actives[a])) return actives[a];
      var stored = storedCode(packageKey);
      var byStored = stored && all.filter(function (e) { return e.code === stored; })[0];
      if (await inPkg(byStored)) return byStored;
      if (WS.isTrainer()) {
        for (var k = 0; k < all.length; k++) if (await inPkg(all[k])) return all[k];
      }
      return null;
    }
    if (code) { var pub = await publicBrand(code); if (pub) return pub; }
    var act = await rpc("active_event_brand");
    if (act && (!packageKey || !act.package_key || courseOf(act.package_key) === packageKey)) return Object.assign({ is_active: true }, act);
    var st = storedCode(packageKey);
    return st ? publicBrand(st) : null;
  }

  /* ---------- packages: course × level ----------
     employee                 = employees, municipality (नगरपालिका)       — the employee text as written
     employee-rural           = employees, rural municipality (गाउँपालिका)
     representative           = representatives, rural municipality         — the representative text as written
     representative-municipal = representatives, municipality */
  /* cso = AI for CSOs (civil society organisations): one level, English materials (cso/index.html). */
  /* hied = AI for Higher Education (short training package): one level, English materials (hied/index.html), no assessment. */
  /* judiciary = AI in Judiciary (short training package, National Judiciary Academy): English materials (judiciary/index.html), no assessment. */
  var BASE_LEVEL = { employee: "municipal", representative: "rural", cso: "cso", hied: "hied", judiciary: "judiciary" };
  function courseOf(key) {
    key = String(key || "");
    if (key.indexOf("representative") === 0) return "representative";
    if (key.indexOf("cso") === 0) return "cso";
    if (key.indexOf("hied") === 0) return "hied";
    if (key.indexOf("judiciary") === 0) return "judiciary";
    return "employee";
  }
  function levelOf(key) {
    key = String(key || "");
    if (courseOf(key) === "cso") return "cso";
    if (courseOf(key) === "hied") return "hied";
    if (courseOf(key) === "judiciary") return "judiciary";
    if (/-rural$/.test(key)) return "rural";
    if (/-municipal$/.test(key)) return "municipal";
    return BASE_LEVEL[courseOf(key)];
  }
  function isShort(key) { var c = courseOf(key); return c === "hied" || c === "judiciary"; }
  function hasAssessment(key) { return !isShort(key); }
  var LEVEL_LABEL = { municipal: "नगरपालिका", rural: "गाउँपालिका", cso: "CSO", hied: "Higher Ed", judiciary: "Judiciary" };
  /* The page of each course's materials. */
  var COURSE_PAGE = { employee: "/workshop/index.html", representative: "/workshop/representative/index.html", cso: "/workshop/cso/index.html", hied: "/workshop/hied/index.html", judiciary: "/workshop/judiciary/index.html" };
  /* Wording rules that turn text written for the other level into this level. Order matters
     (longer phrases first); no rule's output matches another rule, so applying them twice changes
     nothing. Staff titles (प्रमुख प्रशासकीय अधिकृत, शाखा प्रमुख) and वडाध्यक्ष are the same at both
     levels and are left alone; अध्यक्षता (chairing a meeting) is not a post. */
  function levelRules(level) {
    if (level === "rural") return [
      [/नगर उपप्रमुख/g, "उपाध्यक्ष"], [/उपप्रमुख/g, "उपाध्यक्ष"],
      [/नगर प्रमुख/g, "अध्यक्ष"],
      [/नगर कार्यपालिका/g, "गाउँ कार्यपालिका"], [/नगर सभा/g, "गाउँ सभा"], [/नगरसभा/g, "गाउँ सभा"],
      [/नगरपालिका/g, "गाउँपालिका"]
    ];
    if (level === "municipal") return [
      [/गाउँपालिका अध्यक्ष/g, "नगर प्रमुख"],
      [/उपाध्यक्ष/g, "उपप्रमुख"],
      [/अध्यक्ष(?!ता)/g, "प्रमुख"],
      [/गाउँ कार्यपालिका/g, "नगर कार्यपालिका"], [/गाउँ सभा/g, "नगर सभा"], [/गाउँसभा/g, "नगर सभा"],
      [/गाउँपालिका/g, "नगरपालिका"],
      [/गाउँलेलाई/g, "नागरिकलाई"]
    ];
    return [];
  }
  /* The level of a resolved event: from its package key (visitors get package_key from the
     database), else by looking the package up. */
  async function levelOfEvent(ev) {
    if (!ev) return null;
    if (ev.package_key) return levelOf(ev.package_key);
    if (ev.package_id && WS.session) {
      try { var pk = ((await WS.listPackages()).data || []).filter(function (p) { return p.id === ev.package_id; })[0]; if (pk) return levelOf(pk.key); } catch (e) {}
    }
    if (ev.code) { var key = await rpcValue("event_package_key", { p_code: ev.code }); if (key) return levelOf(key); }
    return null;
  }
  async function rpcValue(name, body) {
    try {
      var res = await fetch(WS.SB_URL + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: { apikey: WS.SB_KEY, Authorization: "Bearer " + (WS.token ? WS.token() : WS.SB_KEY), "Content-Type": "application/json" },
        body: JSON.stringify(body || {})
      });
      return res.ok ? await res.json() : null;
    } catch (e) { return null; }
  }
  /* The level a course page shows: ?level= (trainer preview), else the event's, else the last one
     shown for this course on this device, else the course's own level. */
  function levelParam() { var l = String(new URLSearchParams(location.search).get("level") || ""); return l === "rural" || l === "municipal" ? l : ""; }
  /* AD dates in English for the CSO materials: "28 November 2026", "28–29 November 2026". */
  var EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function enDate(iso) { var p = String(iso || "").slice(0, 10).split("-").map(Number); return p.length === 3 && !p.some(isNaN) ? p[2] + " " + EN_MONTHS[p[1] - 1] + " " + p[0] : ""; }
  function enRange(list) {
    list = (list || []).slice().sort();
    if (!list.length) return "";
    if (list.length === 1) return enDate(list[0]);
    var a = list[0].split("-"), b = list[list.length - 1].split("-");
    return a[0] === b[0] && a[1] === b[1] ? Number(a[2]) + "–" + enDate(list[list.length - 1]) : enDate(list[0]) + " – " + enDate(list[list.length - 1]);
  }
  /* Remembered per event code (so a page opened for that event shows its wording at once), and per
     course as a fallback. */
  function rememberLevel(course, level, code) {
    try { localStorage.setItem("ws-level:" + course, level); if (code) localStorage.setItem("ws-level:event:" + String(code).toUpperCase(), level); } catch (e) {}
  }
  function storedLevel(course) {
    var ok = function (l) { return l === "rural" || l === "municipal" ? l : ""; };
    try {
      var code = String(new URLSearchParams(location.search).get("event") || "").trim().toUpperCase();
      if (code) { var byCode = ok(localStorage.getItem("ws-level:event:" + code)); if (byCode) return byCode; }
      return ok(localStorage.getItem("ws-level:" + course));
    } catch (e) { return ""; }
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* Replace written defaults with the event's details. rules: [[RegExp|string, value], ...];
     a rule whose value is empty is skipped, so the default stays. Values are HTML-escaped. */
  function fill(text, rules) {
    if (typeof text !== "string") return text;
    rules.forEach(function (r) {
      if (!r[1]) return;
      var v = esc(r[1]);
      text = typeof r[0] === "string" ? text.split(r[0]).join(v) : text.replace(r[0], function () { return v; });
    });
    return text;
  }
  /* Apply fill() to every string inside an object (data files). */
  function fillDeep(obj, rules, skip) {
    if (!obj || typeof obj !== "object") return obj;
    Object.keys(obj).forEach(function (k) {
      if (skip && skip.indexOf(k) !== -1) return;
      var v = obj[k];
      if (typeof v === "string") obj[k] = fill(v, rules);
      else if (v && typeof v === "object") fillDeep(v, rules, skip);
    });
    return obj;
  }

  /* Rules for the employee programme, whose text was written for सन्धिखर्क नगरपालिका, २०८३ असोज २४–२५. */
  function employeeRules(i) {
    var b = i.dates.slice();
    if (b.length === 1) { // two-day programme with only the first date entered: the second day is the next day
      var p = i.iso[0].slice(0, 10).split("-").map(Number), next = new Date(Date.UTC(p[0], p[1] - 1, p[2] + 1));
      var nb = toBS(next.toISOString().slice(0, 10)); if (nb) b.push(nb);
    }
    var d1 = b[0] ? fmtFull(b[0]) : "", d2 = b[1] ? fmtFull(b[1]) : "", s1 = b[0] ? fmtShort(b[0]) : "", s2 = b[1] ? fmtShort(b[1]) : "";
    var rules = [
      ["२०८३ असोज २४ र २५", b.length > 1 ? fmtRange(b) : ""],
      ["२०८३ असोज २४", d1], ["२०८३ असोज २५", d2],
      ["असोज २४", s1], ["असोज २५", s2],
      [/सन्धिखर्क (?:नगर|गाउँ)पालिकाको सभाहल \[पुष्टि गर्नुपर्ने\]/g, i.place],
      ["सन्धिखर्क, अर्घाखाँची", i.place],
      [/सन्धिखर्क (?:नगर|गाउँ)पालिका/g, i.orgName],
      ["सन्धिखर्क", i.orgShort]
    ];
    return rules;   // नगर/गाउँ wording comes from the package level (levelRules), not from the organiser
  }

  /* Rules for the representative workshop, whose text has blank lines ("…………") and २०८३ कात्तिक २७. */
  function representativeRules(i) {
    var BL = "[…][…\\.]*";
    return [
      [new RegExp(BL + "\\s*(?:पालिका|लिका)", "g"), i.orgName],
      [new RegExp(BL + "(?=को सञ्चार अधिकृत)", "g"), i.orgName],
      [new RegExp(BL + "(?= AI सहायता)", "g"), i.orgShort],
      [new RegExp("(, )" + BL + "(?= · मिति)", "g"), i.place ? ", " + i.place : ""],
      [new RegExp("(मिति: )" + BL, "g"), i.dateRange ? "मिति: " + i.dateRange : ""],
      [new RegExp("मिति " + BL + " हुने", "g"), i.dateRange ? "मिति " + i.dateRange + " हुने" : ""],
      [/(?:गाउँ|नगर)पालिकाको सभाहल \(यकिन गर्न बाँकी\)/g, i.place],
      ["२०८३ कात्तिक २७", i.dateRange]
    ];
  }

  /* Where "home" is for this visitor: the trainer console for the trainer, the participant's own
     course materials for a signed-in participant, otherwise the materials of the active event's
     course (the main materials page when no event is active). */
  var homePromise = null;
  function home() {
    if (homePromise) return homePromise;
    homePromise = (async function () {
      var fallback = { href: "/workshop/index.html", label: "गृहपृष्ठ" };
      var landing = { href: "/ai-for-all", label: "गृहपृष्ठ" };   // visitors: the site's landing page
      try { if (!WS.ready) await WS.init(); } catch (e) { homePromise = null; return fallback; }
      // Signed in but the profile is not here yet: load it before deciding (and do not keep a guess).
      if (WS.session && !WS.profile) { try { await WS.loadProfile(); } catch (e) {} }
      if (WS.session && !WS.profile) { homePromise = null; return fallback; }
      if (WS.isTrainer()) return { href: "/admin/trainings", label: "प्रशिक्षक गृहपृष्ठ" };
      var rep = { href: COURSE_PAGE.representative, label: "गृहपृष्ठ" };
      var byCourse = function (key) { var c = courseOf(key); return c === "representative" ? rep : c === "cso" ? { href: COURSE_PAGE.cso, label: "Home" } : c === "hied" ? { href: COURSE_PAGE.hied, label: "Home" } : c === "judiciary" ? { href: COURSE_PAGE.judiciary, label: "Home" } : fallback; };
      if (WS.session && WS.profile && WS.profile.event_id) {
        try {
          var ev = await WS.loadEventForProfile();
          var pk = ((await WS.listPackages()).data || []).filter(function (p) { return ev && p.id === ev.package_id; })[0];
          if (pk) return byCourse(pk.key);
        } catch (e) {}
      }
      if (!WS.session) return landing;
      // A signed-in participant without an event: the course of the active event.
      var act = await rpc("active_event_brand");
      return act ? byCourse(act.package_key) : fallback;
    })();
    return homePromise;
  }
  function samePage(href) {
    var here = location.pathname.replace(/\/index\.html$/, "/");
    return here === href.replace(/\/index\.html$/, "/");
  }
  /* Point every <a data-home> at the visitor's home (opened in the top window, so it also works
     from a page shown inside the trainer console). A link to the page itself is hidden. */
  function mountHome(h) {
    if (!h) return;
    document.querySelectorAll("a[data-home]").forEach(function (a) {
      a.href = h.href;
      a.target = "_top";
      a.textContent = "⌂ " + h.label;
      a.hidden = samePage(h.href);
    });
    mountPasswordLink();
  }

  /* Next to the home link: a way for a signed-in participant to change their password
     (for example a temporary one the trainer gave them). */
  function mountPasswordLink() {
    if (!window.WS || /\/workshop\/(profile|login)\.html$/.test(location.pathname)) return;
    WS.init().then(function () {
      if (!WS.session || !(WS.isApproved && WS.isApproved())) return;
      // One link only: next to the first home link (the top bar), not again in the side menu.
      if (document.querySelector("a[data-pw]")) return;
      [document.querySelector("a[data-home]")].filter(Boolean).forEach(function (a) {
        var pw = document.createElement("a");
        pw.setAttribute("data-pw", "");
        pw.href = "/workshop/profile.html?next=" + encodeURIComponent(location.pathname.replace(/^\/workshop\//, "") + location.search) + "#password";
        pw.target = "_top";
        pw.textContent = window.L ? window.L("🔑 पासवर्ड बदल्नुहोस्", "🔑 Change password") : "🔑 पासवर्ड बदल्नुहोस्";
        pw.style.cssText = "margin-left:14px;font-weight:600;text-decoration:none;font-size:.92em";
        a.parentNode.insertBefore(pw, a.nextSibling);
        // "My results" next to it, once the trainer has published this person's results
        if (WS.hasResults) WS.hasResults().then(function (yes) {
          if (!yes || document.querySelector("a[data-results]")) return;
          var rs = document.createElement("a");
          rs.setAttribute("data-results", "");
          rs.href = "/my-results"; rs.target = "_top";
          rs.textContent = window.L ? window.L("📊 मेरो नतिजा र प्रमाणपत्र", "📊 My results & certificate") : "📊 My results & certificate";
          rs.style.cssText = pw.style.cssText;
          pw.parentNode.insertBefore(rs, pw.nextSibling);
        });
      });
    }).catch(function () {});
  }

  /* ---------- event links and QR codes (needs qrcode-generator loaded on the page) ---------- */
  /* The link a participant opens for an event: that event's course materials. Someone not signed
     in is asked to sign in (or register) and is then brought back to this same event. */
  function eventLink(code, packageKey) {
    var page = COURSE_PAGE[courseOf(packageKey)];
    return location.origin + page + "?event=" + encodeURIComponent(String(code || "").trim().toUpperCase());
  }
  function qrMatrix(text) {
    if (typeof window.qrcode !== "function") throw new Error("QR लाइब्रेरी लोड भएन");
    var q = window.qrcode(0, "M"); q.addData(unescape(encodeURIComponent(text))); q.make();
    return q;
  }
  function qrSvg(text, cell) { return qrMatrix(text).createSvgTag(cell || 6, 2); }
  /* A printable PNG: the QR with up to three lines of text under it (event name, organiser, link). */
  function qrPng(text, lines) {
    var q = qrMatrix(text), n = q.getModuleCount(), cell = 12, quiet = 4, size = (n + quiet * 2) * cell;
    lines = (lines || []).filter(Boolean).slice(0, 3);
    var lineH = 44, pad = 24, cv = document.createElement("canvas");
    cv.width = size; cv.height = size + (lines.length ? pad + lines.length * lineH : 0);
    var g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#000";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
    g.textAlign = "center"; g.textBaseline = "top";
    lines.forEach(function (t, i) {
      var px = i === 0 ? 30 : 22;
      g.font = (i === 0 ? "700 " : "400 ") + px + "px Mukta, 'Noto Sans Devanagari', sans-serif";
      while (px > 12 && g.measureText(t).width > size - 32) { px--; g.font = (i === 0 ? "700 " : "400 ") + px + "px Mukta, 'Noto Sans Devanagari', sans-serif"; }
      g.fillStyle = i === 0 ? "#000" : "#444";
      g.fillText(t, size / 2, size + pad / 2 + i * lineH);
    });
    return cv.toDataURL("image/png");
  }

  window.EVI = { COURSE_PAGE: COURSE_PAGE, enDate: enDate, enRange: enRange, eventLink: eventLink, qrSvg: qrSvg, qrPng: qrPng, courseOf: courseOf, levelOf: levelOf, isShort: isShort, hasAssessment: hasAssessment, levelRules: levelRules, levelOfEvent: levelOfEvent, levelParam: levelParam,
    rememberLevel: rememberLevel, storedLevel: storedLevel, BASE_LEVEL: BASE_LEVEL, LEVEL_LABEL: LEVEL_LABEL, home: home, mountHome: mountHome, resolve: resolve, info: info, toBS: toBS, fmtFull: fmtFull, fmtRange: fmtRange, fill: fill, fillDeep: fillDeep, employeeRules: employeeRules, representativeRules: representativeRules, dn: dn };
})();
