// ANTIGON portal (2026-12-04): kayan afişler, hızlı erişim, etkinlik takvimi, drop arama, bosslar, upgrade oranları.
// Etkinlik saatleri oyun kodundaki tablolarla aynı (OfflineNet.BdwHours, OfflineForgottenTemple.Hours, OfflineJuraid.Hours,
// OfflineNet.BifrostTimes, OfflineDeathRace.Hours, OfflineNet.DuelHour). Saat değişirse burayı da güncelle.
(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---- kayan afişler ----
  var track = $("bn-track"), dots = $("bn-dots"), slides = track ? track.children.length : 0, cur = 0, timer = null;
  function go(i) {
    if (!slides) return;
    cur = (i + slides) % slides;
    track.style.transform = "translateX(" + (-cur * 100) + "%)";
    Array.prototype.forEach.call(dots.children, function (d, k) { d.classList.toggle("on", k === cur); });
  }
  function auto() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 5500); }
  if (slides) {
    for (var i = 0; i < slides; i++) {
      var d = document.createElement("button");
      d.setAttribute("aria-label", "Afiş " + (i + 1));
      d.onclick = (function (k) { return function () { go(k); auto(); }; })(i);
      dots.appendChild(d);
    }
    $("bn-prev").onclick = function () { go(cur - 1); auto(); };
    $("bn-next").onclick = function () { go(cur + 1); auto(); };
    var sx = null;
    track.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    track.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); auto(); }
    });
    go(0); auto();
  }

  // kayıt / KC düğmeleri, rehber sekmesine giden bağlantılar
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-act],[data-tab]") : null;
    if (!a) return;
    var act = a.getAttribute("data-act");
    if (act === "reg") { e.preventDefault(); var r = $("hero-reg"); if (r) r.click(); return; }
    var tab = a.getAttribute("data-tab");
    if (tab && !a.closest("#rh-tabs")) { showTab(tab); }
  });

  // ---- etkinlik takvimi ----
  function M(h, m) { return h * 60 + (m || 0); }
  var EVENTS = [
    { n: "Border Defence War", s: "BDW", lv: "Lv 35-83", t: [M(0, 30), M(8), M(14), M(19, 30)], d: "İki ulusun sınır savaşı; 8 kişilik odalar." },
    { n: "Forgotten Temple", s: "FT", lv: "Lv 60-83", t: [M(9, 45), M(18)], d: "Dalga dalga canavarlar, sonunda sandıklar." },
    { n: "Juraid Mountain", s: "JR", lv: "Lv 35-83", t: [M(11, 30), M(21)], d: "4 odalı Juraid, Deva'yı ilk kesen ulus kazanır." },
    { n: "Bifrost (CZ Anıtı)", s: "BF", lv: "Ronark Land", t: [M(15, 45), M(22, 15)], d: "CZ Bowl'da anıt çıkar; kesen ulus Bifrost'a girer, diğeri 30 dk sonra." },
    { n: "Death Race", s: "DR", lv: "Tüm seviyeler", t: [M(20, 15)], d: "Arazi arabalarıyla son kalan kazanır." },
    { n: "1v1 Düello Turnuvası", s: "1v1", lv: "Tüm seviyeler", t: [M(20)], sun: true, d: "Her Pazar Arena'da eleme turnuvası." },
    { n: "Chaos Stone", s: "CS", lv: "Ronark Land", t: [], hourly: true, d: "Her saat CZ Bowl'da; kırılınca rastgele CZ boss'u doğar." }
  ];
  // Türkiye saati (UTC+3, yaz saati yok)
  function trNow() { var d = new Date(); return new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 3 * 3600000); }
  function fmt(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }
  // olayın bundan sonraki başlangıcına kalan dakika
  function nextIn(ev, now) {
    var nm = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60, best = Infinity;
    var times = ev.hourly ? [] : ev.t;
    if (ev.hourly) { best = 60 - (nm % 60); return { at: Math.round(nm + best), left: best }; }
    for (var day = 0; day < 8; day++) {
      var dow = (now.getDay() + day) % 7;
      if (ev.sun && dow !== 0) continue;
      for (var i = 0; i < times.length; i++) {
        var left = day * 1440 + times[i] - nm;
        if (left > 0 && left < best) best = left;
      }
      if (best < Infinity) break;
    }
    return { at: Math.round(nm + best), left: best };
  }
  function leftTxt(min) {
    var s = Math.max(0, Math.round(min * 60)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (d > 0) return d + " gün " + h + " sa " + m + " dk";
    if (h > 0) return h + " sa " + m + " dk " + sec + " sn";
    return m + " dk " + sec + " sn";
  }
  function renderEvents() {
    var now = trNow(), list = EVENTS.map(function (e) { return { e: e, n: nextIn(e, now) }; });
    list.sort(function (a, b) { return a.n.left - b.n.left; });
    var first = list.filter(function (x) { return !x.e.hourly; })[0];
    $("ev-next").innerHTML = '<span class="ev-k">SIRADAKİ ETKİNLİK</span><b>' + esc(first.e.n) + '</b><span class="ev-at">' + (first.e.sun ? "Pazar " : "") + fmt(first.n.at) + '</span><span class="ev-cd" id="ev-cd">' + leftTxt(first.n.left) + '</span><span class="ev-now">Sunucu saati ' + fmt(now.getHours() * 60 + now.getMinutes()) + '</span>';
    $("ev-grid").innerHTML = EVENTS.map(function (e) {
      var n = nextIn(e, now), soon = n.left <= 30;
      var times = e.hourly ? '<span class="ev-t">Her saat başı</span>' : e.t.slice().sort(function (a, b) { return a - b; }).map(function (t) { return '<span class="ev-t">' + fmt(t) + '</span>'; }).join("");
      return '<div class="card ev' + (soon ? " soon" : "") + (e === first.e ? " next" : "") + '"><div class="ev-h"><span class="ev-s">' + esc(e.s) + '</span><div><h3>' + esc(e.n) + '</h3><small>' + esc(e.lv) + (e.sun ? " · Sadece Pazar" : " · Her gün") + '</small></div></div><div class="ev-ts">' + times + '</div><p>' + esc(e.d) + '</p><div class="ev-left">' + (soon ? "🔥 " : "⏳ ") + leftTxt(n.left) + '</div></div>';
    }).join("");
  }
  if ($("ev-grid")) { renderEvents(); setInterval(renderEvents, 1000); }

  // ---- rehber sekmeleri ----
  function showTab(t) {
    document.querySelectorAll("#rh-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); });
    document.querySelectorAll(".rh-pane").forEach(function (p) { p.hidden = p.getAttribute("data-t") !== t; });
    if (t === "drop" || t === "boss") loadDrops();
  }
  document.querySelectorAll("#rh-tabs button").forEach(function (b) { b.onclick = function () { showTab(b.getAttribute("data-t")); }; });

  // upgrade tablosu (OfflineCharacter.LowChance / MidChance / HighChance)
  var LOW = [1, 1, 1, .70, .70, .65, .35, .05, .01, .005], MID = [1, 1, 1, .70, .70, .60, .35, .05, .01, .005], HIGH = [1, 1, 1, .70, .70, .55, .25, .05, .01, .005];
  function pct(v) { v *= 100; return "%" + (v < 10 ? String(Math.round(v * 10) / 10).replace(".", ",") : Math.round(v)); }
  function cls(v) { return v >= 1 ? "g" : v >= .5 ? "y" : v >= .2 ? "o" : "r"; }
  if ($("upg-body")) {
    $("upg-body").innerHTML = LOW.map(function (_, k) {
      return "<tr><td>+" + k + " → +" + (k + 1) + "</td>" + [LOW[k], MID[k], HIGH[k]].map(function (v) { return '<td class="' + cls(v) + '">' + pct(v) + "</td>"; }).join("") + "</tr>";
    }).join("");
  }

  // ---- drop arama + bosslar (data/drops.json, _tools'taki KOBossDrops / KOMobDrops'tan üretilir) ----
  var DROPS = null, loading = false;
  function loadDrops() {
    if (DROPS || loading) return;
    loading = true;
    fetch("data/drops.json?v=20261204").then(function (r) { return r.json(); }).then(function (d) { DROPS = d; renderDrops(); renderBosses(); })
      .catch(function () { $("dr-count").textContent = "Drop listesi yüklenemedi."; loading = false; });
  }
  function respTxt(s) { return s >= 3600 ? (s / 3600) + " saat" : Math.round(s / 60) + " dk"; }
  function pctTxt(p) { return "%" + String(p).replace(".", ","); }
  function renderDrops() {
    if (!DROPS) return;
    var q = ($("dr-q").value || "").trim().toLocaleLowerCase("tr");
    var out = [], total = 0;
    DROPS.bosses.forEach(function (b) {
      var hitName = q && b.n.toLocaleLowerCase("tr").indexOf(q) >= 0;
      var items = b.i.filter(function (it) { return !q || hitName || it[0].toLocaleLowerCase("tr").indexOf(q) >= 0; });
      if (!items.length) return;
      total++;
      out.push('<div class="card dr"><div class="dr-h"><b>' + esc(b.n) + '</b><span class="dr-tag boss">' + (b.np ? "NP canavarı" : "BOSS") + '</span><small>' + esc(b.m) + " · " + respTxt(b.r) + '</small></div><div class="dr-i">' +
        items.map(function (it) { return '<span>' + esc(it[0]) + ' <em>' + pctTxt(it[1]) + '</em></span>'; }).join("") + '</div></div>');
    });
    if (q.length >= 2) {
      Object.keys(DROPS.mobs).forEach(function (m) {
        var hitName = m.toLocaleLowerCase("tr").indexOf(q) >= 0;
        var items = DROPS.mobs[m].filter(function (it) { return hitName || it.toLocaleLowerCase("tr").indexOf(q) >= 0; });
        if (!items.length) return;
        total++;
        var more = items.length > 40 ? '<span class="more">+' + (items.length - 40) + ' eşya daha</span>' : "";
        out.push('<div class="card dr"><div class="dr-h"><b>' + esc(m) + '</b><span class="dr-tag">Canavar</span></div><div class="dr-i">' +
          items.slice(0, 40).map(function (it) { return "<span>" + esc(it) + "</span>"; }).join("") + more + "</div></div>");
      });
    }
    $("dr-count").textContent = q ? (total ? total + " sonuç" : "Sonuç yok. Başka bir isim dene.") : "Boss drop listeleri aşağıda. Normal canavarlar için en az 2 harf yaz.";
    $("dr-list").innerHTML = out.slice(0, 80).join("");
  }
  var dt = null;
  if ($("dr-q")) $("dr-q").addEventListener("input", function () { clearTimeout(dt); dt = setTimeout(renderDrops, 150); });

  var bossMap = "";
  function renderBosses() {
    if (!DROPS) return;
    var maps = [];
    DROPS.bosses.forEach(function (b) { if (!b.np && maps.indexOf(b.m) < 0) maps.push(b.m); });
    $("bs-maps").innerHTML = ['<button data-m="" class="' + (bossMap ? "" : "on") + '">Tümü</button>'].concat(maps.map(function (m) {
      return '<button data-m="' + esc(m) + '" class="' + (bossMap === m ? "on" : "") + '">' + esc(m) + "</button>";
    })).join("");
    $("bs-maps").querySelectorAll("button").forEach(function (b) { b.onclick = function () { bossMap = b.getAttribute("data-m"); renderBosses(); }; });
    $("bs-grid").innerHTML = DROPS.bosses.filter(function (b) { return !b.np && (!bossMap || b.m === bossMap); }).map(function (b) {
      var top = b.i.slice().sort(function (x, y) { return y[1] - x[1]; }).slice(0, 6);
      return '<div class="card bs"><div class="bs-h"><b>' + esc(b.n) + '</b><span class="bs-m">' + esc(b.m) + '</span></div><div class="bs-r">⟳ ' + respTxt(b.r) + (b.m === "Moradon" || b.m === "Bifrost" ? "" : " · +500 NP") + '</div><ul>' +
        top.map(function (it) { return "<li>" + esc(it[0]) + " <em>" + pctTxt(it[1]) + "</em></li>"; }).join("") + "</ul>" +
        (b.i.length > 6 ? '<button class="see-all bs-all" data-b="' + esc(b.n) + '">Tüm droplar (' + b.i.length + ") →</button>" : "") + "</div>";
    }).join("");
    $("bs-grid").querySelectorAll(".bs-all").forEach(function (b) {
      b.onclick = function () { showTab("drop"); $("dr-q").value = b.getAttribute("data-b"); renderDrops(); $("rehber").scrollIntoView({ behavior: "smooth" }); };
    });
  }
  if ($("dr-list")) loadDrops();

  // haberler: açılır-kapanır, ilk açılışta kapalı (kullanıcı 2026-12-04)
  var nf = $("news-fold");
  if (nf) nf.onclick = function () {
    var box = $("news-box"), open = box.hidden;
    box.hidden = !open;
    nf.setAttribute("aria-expanded", open ? "true" : "false");
    nf.querySelector(".fold-b").innerHTML = (open ? "Gizle" : "Göster") + " <i>" + (open ? "▴" : "▾") + "</i>";
  };
})();
