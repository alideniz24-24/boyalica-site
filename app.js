(function () {
  var C = window.BOYALICA || {};
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString("tr-TR"); }

  $("year").textContent = new Date().getFullYear();

  // menü (telefon)
  $("burger").onclick = function () { $("menu").classList.toggle("open"); };
  document.querySelectorAll("#menu a").forEach(function (a) { a.onclick = function () { $("menu").classList.remove("open"); }; });

  // indirme / discord bağlantıları (boşsa "Yakında")
  document.querySelectorAll("[data-link]").forEach(function (a) {
    var url = C[a.getAttribute("data-link")];
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    else { a.classList.add("soon"); if (a.classList.contains("btn-discord")) a.textContent = "Yakında"; }
  });

  // kayan şerit
  var words = ["WARRIOR", "ROGUE", "MAGE", "PRIEST", "KARUS", "EL MORAD", C.serverName || "ANTIGON"];
  // yeni kayıt olan oyuncuların karakter adları da geçer (site.json "newest", kullanıcı 2026-11-26)
  var tickKey = "";
  function setTicker(names) {
    var key = (names || []).join("|");
    if (key === tickKey && $("ticker").innerHTML) return;   // dakikalık yenilemede şerit baştan başlamasın
    tickKey = key;
    var t = "";
    if (names && names.length) {
      var list = [];
      names.forEach(function (n, i) { list.push({ n: n }); if (i % 3 === 2) list.push({ w: words[(i / 3 | 0) % words.length] }); });
      while (list.length < 12) list = list.concat(list);
      list.forEach(function (x) {
        t += (x.n ? "<span class='nw'><b>YENİ</b> " + esc(x.n) + "</span>" : "<span>" + esc(x.w) + "</span>") + "<span class='s'>✦</span>";
      });
    } else {
      for (var k = 0; k < 4; k++) words.forEach(function (w) { t += "<span>" + esc(w) + "</span><span class='s'>✦</span>"; });
    }
    $("ticker").innerHTML = t + t;
  }
  setTicker(null);

  // haberler + duyurular: news.json (oyundaki launcher da okur)
  function renderNews(N) {
  // 2026-12-04 kullanıcı: sitede yalnız en son haber (açılış), bölüm açılır-kapanır ve kapalı başlar
  // sitede son 3 haber (kullanıcı 2026-11-27: haberler çok yer kaplıyordu; oyun launcher'ı news.json'un tamamını okur)
  $("news").innerHTML = (N.news || []).slice(0, 1).map(function (n) {
    return "<article class='card news-item'><div class='img' style=\"background-image:url('" + esc(n.image) + "')\"><span class='tag'>" + esc(n.tag) + "</span></div>" +
      "<div class='body'><span class='date'>" + esc(n.date) + "</span><h3>" + esc(n.title) + "</h3><p>" + esc(n.text) + "</p></div></article>";
  }).join("");

  $("ann").innerHTML = (N.announcements || []).map(function (a) {
    return "<div class='card ann-item'><span class='d'>" + esc(a.date) + "</span><div><h3>" + esc(a.title) + "</h3><p>" + esc(a.text) + "</p></div></div>";
  }).join("");
  }
  fetch("news.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(renderNews).catch(function () { renderNews({}); });

  // yayıncılar: yayincilar.json (kullanıcı 2026-11-26; ronarkmobile.com/yayincilar benzeri)
  var ST_PF = {
    youtube: { n: "YouTube", c: "#ff3d3d" }, kick: { n: "Kick", c: "#53fc18" }, tiktok: { n: "TikTok", c: "#25f4ee" },
    twitch: { n: "Twitch", c: "#a970ff" }, instagram: { n: "Instagram", c: "#e1306c" }
  };
  var stList = [], stPf = "", stSort = "live";
  // kanal adı (kullanıcı 2026-11-27: kartta yayıncı adı yerine "TikTok: <kanal adı>"): kanallar[].ad, yoksa linkten (@isim / son parça)
  function stHandle(k) {
    var a = String(k.ad || "").trim();
    if (a) return a;
    var u = String(k.url || "").replace(/[?#].*$/, "").replace(/\/+$/, "");
    var m = u.match(/@[^\/]+/);
    return m ? m[0] : u.split("/").pop();
  }
  function stName(x) { var ch = stChans(x); return String(x.ad || (ch[0] ? stHandle(ch[0]) : "")).trim(); }
  function stChans(x) { return (x.kanallar || []).filter(function (k) { return k && k.url && ST_PF[String(k.platform || "").toLowerCase()]; }); }
  function stRender() {
    var q = ($("st-q").value || "").trim().toLocaleLowerCase("tr-TR");
    var list = stList.filter(function (x) {
      var hay = (stName(x) + " " + stChans(x).map(stHandle).join(" ")).toLocaleLowerCase("tr-TR");
      return (!q || hay.indexOf(q) >= 0) &&
        (!stPf || stChans(x).some(function (k) { return k.platform.toLowerCase() === stPf; }));
    });
    list.sort(function (a, b) {
      if (stSort === "live" && !!a.canli !== !!b.canli) return a.canli ? -1 : 1;
      return stName(a).localeCompare(stName(b), "tr-TR");
    });
    $("st-count").textContent = "";
    if (!list.length) {
      $("st-grid").innerHTML = "<p class='st-empty'>" + (stList.length ? "Aramana uygun yayıncı yok." : "Yakında burada ANTIGON yayıncıları olacak. İlk sen ol!") + "</p>";
      return;
    }
    $("st-grid").innerHTML = list.map(function (x) {
      var ch = stChans(x), nm = stName(x);
      var av = x.foto ? "<img src='" + esc(x.foto) + "' alt='' loading='lazy'>" : "<span>" + esc(nm.charAt(0).toLocaleUpperCase("tr-TR")) + "</span>";
      var first = ch[0] ? ch[0].url : "";
      // yalnız kanallar: "TikTok: isim", "Kick: isim" (yayıncı adı ve kanal sayısı yazmaz)
      return "<div class='card st-card st-row" + (x.canli ? " live" : "") + "'>" +
        "<a class='st-av'" + (first ? " href='" + esc(first) + "' target='_blank' rel='noopener'" : "") + ">" + av + (x.canli ? "<i class='st-live'>CANLI</i>" : "") + "</a>" +
        "<div class='st-ch st-list'>" + ch.map(function (k) {
          var pf = ST_PF[k.platform.toLowerCase()];
          return "<a href='" + esc(k.url) + "' target='_blank' rel='noopener' style='--pc:" + pf.c + "'><i></i><b>" + pf.n + ":</b> " + esc(stHandle(k)) + "</a>";
        }).join("") + "</div></div>";
    }).join("");
  }
  function stChips() {
    var cnt = {};
    stList.forEach(function (x) { stChans(x).forEach(function (k) { var p = k.platform.toLowerCase(); cnt[p] = (cnt[p] || 0) + 1; }); });
    var html = "<button class='" + (stPf ? "" : "on") + "' data-p=''>Tümü <em>" + stList.length + "</em></button>";
    Object.keys(ST_PF).forEach(function (p) {
      if (cnt[p]) html += "<button class='" + (stPf === p ? "on" : "") + "' data-p='" + p + "' style='--pc:" + ST_PF[p].c + "'><i></i>" + ST_PF[p].n + " <em>" + cnt[p] + "</em></button>";
    });
    $("st-chips").innerHTML = stList.length ? html : "";
    $("st-chips").querySelectorAll("button").forEach(function (b) {
      b.onclick = function () { stPf = b.getAttribute("data-p"); stChips(); stRender(); };
    });
  }
  $("st-q").oninput = stRender;
  document.querySelectorAll("#st-sort button").forEach(function (b) {
    b.onclick = function () {
      stSort = b.getAttribute("data-s");
      document.querySelectorAll("#st-sort button").forEach(function (o) { o.classList.toggle("on", o === b); });
      stRender();
    };
  });
  fetch("yayincilar.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
    stList = (d.yayincilar || []).filter(function (x) { return x && stName(x); });
    var ap = d.basvuruUrl || C.whatsappUrl;
    if (ap) $("st-apply").href = ap; else $("st-apply").parentNode.hidden = true;
    stChips(); stRender();
  }).catch(function () { stList = []; $("st-apply").parentNode.hidden = !C.whatsappUrl; if (C.whatsappUrl) $("st-apply").href = C.whatsappUrl; stChips(); stRender(); });

  // galeri + büyütme
  // 2026-12-04: galeri bölümü kaldırıldı (eski görseller); geri gelirse #gallery yeter
  if ($("gallery")) $("gallery").innerHTML = (C.gallery || []).map(function (g) {
    return "<figure data-src='" + esc(g.image) + "' style=\"background-image:url('" + esc(g.image) + "')\"><figcaption>" + esc(g.title) + "</figcaption></figure>";
  }).join("");
  var lb = $("lightbox");
  document.querySelectorAll(".gallery figure").forEach(function (f) {
    f.onclick = function () { lb.querySelector("img").src = f.getAttribute("data-src"); lb.classList.add("open"); };
  });
  lb.onclick = function () { lb.classList.remove("open"); };

  // sunucu verisi: sıralama + ırk yüzdesi + çevrimiçi (sahte veri yok: alınamazsa boş gösterilir)
  // sıra: ilk 3 madalya (altın / gümüş / bronz)
  function rk(i) { return "<td class='rk'>" + (i < 3 ? "<span class='medal m" + (i + 1) + "'>" + (i + 1) + "</span>" : (i + 1)) + "</td>"; }
  function race(n) { return "<span class='race " + esc(n) + "'>" + (n === "KARUS" ? "KARUS" : "EL MORAD") + "</span>"; }
  // oyundaki KO NP simgesi (OfflineNetRank ile aynı): ırk içi sıra; ulusal (toplam NP, sarı kareli) ilk 100, aylık (karesiz) ilk 200
  function tier(r, monthly) { return r === 1 ? 1 : r <= 4 ? 2 : r <= 9 ? 3 : r <= 25 ? 4 : r <= (monthly ? 100 : 50) ? 5 : r <= (monthly ? 200 : 100) ? 6 : 0; }
  function symbols(list, kind) {
    var seen = {};
    return list.map(function (x) {
      var r = seen[x.nation] = (seen[x.nation] || 0) + 1;
      var t = kind === "clans" || (kind === "monthly" ? !(x.monthly > 0) : !(x.np > 0)) ? 0 : tier(r, kind === "monthly");
      return t ? "<img class='npsym' src='images/rank/" + (kind === "monthly" ? "aylik_" : "ulusal_") + t + ".png' alt=''>" : "";
    });
  }
  // isim tıklanır (kullanıcı 2026-11-17): oyuncu -> profil (oyundaki Gör), klan -> üyeler
  function nameCell(name, sym, clan) { return "<td class='nm'><div>" + (sym || "") + "<span class='lnk' " + (clan ? "data-c" : "data-p") + "='" + esc(name) + "'>" + esc(name) + "</span></div></td>"; }
  function emptyRows(msg) { return "<tr><td colspan='5' class='empty'>" + esc(msg) + "</td></tr>"; }
  function load() {
    if (!C.apiBase) { setOffline("Sunucu adresi ayarlanmadı."); return; }
    fetch(C.apiBase + "/api/site.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      $("st-dot").className = "dot on";
      if (d.newest && d.newest.length) setTicker(d.newest);
      $("st-name").textContent = d.server || C.serverName;
      var tot = (d.karus || 0) + (d.human || 0);
      $("st-karus").textContent = tot ? "%" + Math.round(d.karus * 100 / tot) : "%0";
      $("st-human").textContent = tot ? "%" + Math.round(d.human * 100 / tot) : "%0";
      $("rank-note").textContent = "Son güncelleme: " + (d.updated || "-");
      var p = d.players || [], c = d.clans || [];
      var ps = symbols(p, "players");
      $("rank-players").innerHTML = p.length ? p.map(function (x, i) {
        return "<tr>" + rk(i) + nameCell(x.name, ps[i]) + "<td>" + race(x.nation) + "</td><td>" + x.level + "</td><td>" + fmt(x.np) + "</td></tr>";
      }).join("") : emptyRows("Henüz sıralamada oyuncu yok.");
      // aylık NP (sunucu eskiyse alan yok)
      var mo = d.monthly;
      $("rank-monthly").innerHTML = mo === undefined ? emptyRows("Sunucu güncellemesi bekleniyor.") : mo.length ? mo.map(function (x, i, a) {
        return "<tr>" + rk(i) + nameCell(x.name, symbols(a, "monthly")[i]) + "<td>" + race(x.nation) + "</td><td>" + x.level + "</td><td>" + fmt(x.monthly) + "</td></tr>";
      }).join("") : emptyRows("Bu ay henüz NP kazanan yok.");
      $("rank-clans").innerHTML = c.length ? c.map(function (x, i) {
        return "<tr>" + rk(i) + nameCell(x.name, "", true) + "<td>" + race(x.nation) + "</td><td>" + x.members + "</td><td>" + fmt(x.np) + "</td></tr>";
      }).join("") : emptyRows("Henüz klan yok.");
    }).catch(function () { setOffline("Sunucuya şu an ulaşılamıyor."); });
  }
  function setOffline(msg) {
    $("st-dot").className = "dot";
    $("rank-note").textContent = msg;
    $("rank-players").innerHTML = emptyRows(msg);
    $("rank-clans").innerHTML = emptyRows(msg);
    $("rank-monthly").innerHTML = emptyRows(msg);
  }
  load();
  setInterval(load, 60000);

  // "Tümünü Gör": bütün oyuncular / aylık NP / klanlar (sunucu /api/all.json), arama + ırk süzgeci
  var allData = null, allTab = "players", allRace = "", allAt = 0;
  var allCols = {
    players: ["#", "Oyuncu", "Irk", "Lv", "NP"],
    monthly: ["#", "Oyuncu", "Irk", "Lv", "Aylık NP"],
    clans: ["#", "Klan", "Irk", "Üye", "NP"]
  };
  function renderAll() {
    $("all-head").innerHTML = "<tr>" + allCols[allTab].map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr>";
    if (!allData) { $("all-body").innerHTML = emptyRows("Yükleniyor..."); $("all-count").textContent = ""; return; }
    var list = allData[allTab] || [], sy = symbols(list, allTab), q = $("all-q").value.trim().toLocaleLowerCase("tr-TR"), rows = [];
    list.forEach(function (x, i) {
      if (allRace && x.nation !== allRace) return;
      if (q && String(x.name).toLocaleLowerCase("tr-TR").indexOf(q) < 0) return;
      var last = allTab === "clans" ? [x.members, fmt(x.np)] : [x.level, fmt(allTab === "monthly" ? x.monthly : x.np)];
      rows.push("<tr>" + rk(i) + nameCell(x.name, sy[i], allTab === "clans") + "<td>" + race(x.nation) + "</td><td>" + last[0] + "</td><td>" + last[1] + "</td></tr>");
    });
    $("all-body").innerHTML = rows.length ? rows.join("") : emptyRows(list.length ? "Aramaya uyan kayıt yok." : "Henüz kayıt yok.");
    $("all-count").textContent = rows.length + " / " + list.length + " kayıt · Son güncelleme: " + (allData.updated || "-");
  }
  function openAll(tab) {
    allTab = tab;
    document.querySelectorAll("#all-tabs button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    $("all-modal").hidden = false;
    renderAll();
    if (allData && Date.now() - allAt < 60000) return;
    if (!C.apiBase) { allData = { players: [], monthly: [], clans: [] }; renderAll(); return; }
    fetch(C.apiBase + "/api/all.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (!d || !d.players) throw 0;
      allData = d; allAt = Date.now(); renderAll();
    }).catch(function () { $("all-body").innerHTML = emptyRows("Tüm liste için sunucu güncellemesi bekleniyor."); });
  }
  document.querySelectorAll(".see-all").forEach(function (b) { b.onclick = function () { openAll(b.getAttribute("data-all")); }; });
  document.querySelectorAll("#all-tabs button").forEach(function (b) { b.onclick = function () { openAll(b.getAttribute("data-t")); }; });
  document.querySelectorAll("#all-race button").forEach(function (b) {
    b.onclick = function () {
      allRace = b.getAttribute("data-r");
      document.querySelectorAll("#all-race button").forEach(function (o) { o.classList.toggle("on", o === b); });
      renderAll();
    };
  });
  $("all-q").oninput = renderAll;
  $("all-x").onclick = function () { $("all-modal").hidden = true; };
  $("all-modal").onclick = function (e) { if (e.target === $("all-modal")) $("all-modal").hidden = true; };

  // ---------- hesap: kayıt / giriş / profil (oyun hesabıyla aynı) ----------
  var TK = "boyalica.token", UK = "boyalica.user";
  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function stored(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function api(path, body, cb) {
    if (!C.apiBase) { cb({ ok: false, error: "Sunucu adresi ayarlanmadı." }); return; }
    var h = { "Content-Type": "application/json" };
    var t = stored(TK);
    if (t) h.Authorization = "Bearer " + t;
    fetch(C.apiBase + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined, cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(cb)
      .catch(function () { cb({ ok: false, error: "Sunucuya şu an ulaşılamıyor." }); });
  }

  var auth = $("auth");
  function renderAuth() {
    var u = stored(UK);
    if (!u) {
      auth.innerHTML = "<button class='btn-line' id='b-login'>Giriş Yap</button><button class='btn-gold' id='b-reg'>Kayıt Ol</button>";
      $("b-login").onclick = function () { openModal(false); };
      $("b-reg").onclick = function () { openModal(true); };
      return;
    }
    auth.innerHTML = "<button class='user-chip' id='b-user'><span class='avatar'>" + esc(u.charAt(0)) + "</span><span class='uname'>" + esc(u) + "</span> ▾</button>" +
      "<div class='dropdown' id='dd'><a href='#profil'>Hesap Bilgilerim</a><a href='#profil/karakterler'>Karakterlerim</a><a href='#profil/sifre'>Şifre Değiştir</a><a id='b-out'>Çıkış Yap</a></div>";
    $("b-user").onclick = function (e) { e.stopPropagation(); $("dd").classList.toggle("open"); };
    $("b-out").onclick = logout;
  }
  function logout() { api("/api/logout", {}, function () {}); store(TK, null); store(UK, null); renderAuth(); location.hash = "#top"; }
  document.addEventListener("click", function () { var d = $("dd"); if (d) d.classList.remove("open"); });

  var modal = $("modal");
  function openModal(reg) {
    modal.hidden = false;
    $("tab-login").classList.toggle("on", !reg);
    $("tab-reg").classList.toggle("on", reg);
    $("login-form").hidden = reg;
    $("reg-form").hidden = !reg;
    $("forgot-form").hidden = $("reset-form").hidden = true;
    $("l-msg").textContent = $("r-msg").textContent = "";
  }
  // şifremi unuttum / sıfırlama (#sifirla/<anahtar>, e-postadaki bağlantı)
  function openForm(id) {
    modal.hidden = false;
    ["login-form", "reg-form", "forgot-form", "reset-form"].forEach(function (f) { $(f).hidden = f !== id; });
    $("tab-login").classList.toggle("on", id !== "reg-form");
    $("tab-reg").classList.toggle("on", id === "reg-form");
  }
  var resetToken = null;
  $("l-forgot").onclick = function (e) { e.preventDefault(); $("f-msg").textContent = ""; $("f-user").value = $("l-user").value.trim(); openForm("forgot-form"); };
  $("f-back").onclick = function (e) { e.preventDefault(); openModal(false); };
  $("forgot-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("f-msg"), btn = this.querySelector("button");
    m.className = "msg";
    btn.disabled = true;
    api("/api/forgot", { user: $("f-user").value.trim().toLowerCase(), email: $("f-email").value.trim() }, function (r) {
      btn.disabled = false;
      if (r.ok) { m.className = "msg ok"; m.textContent = r.info || "E-posta gönderildi."; } else m.textContent = r.error || "Gönderilemedi.";
    });
  };
  $("reset-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("x-msg"), btn = this.querySelector("button");
    m.className = "msg";
    if ($("x-pass").value !== $("x-pass2").value) { m.textContent = "Şifreler aynı değil."; return; }
    btn.disabled = true;
    api("/api/reset", { token: resetToken, pass: $("x-pass").value }, function (r) {
      btn.disabled = false;
      if (r.ok) { m.className = "msg ok"; m.textContent = "Şifren değiştirildi. Siteye ve oyuna yeni şifrenle giriş yapabilirsin."; $("reset-form").reset(); resetToken = null; }
      else m.textContent = r.error || "Şifre değiştirilemedi.";
    });
  };
  $("tab-login").onclick = function () { openModal(false); };
  $("tab-reg").onclick = function () { openModal(true); };
  $("hero-reg").onclick = function () { openModal(true); };
  $("modal-x").onclick = function () { modal.hidden = true; };
  // Kullanıcı Sözleşmesi (kayıtta onay zorunlu; metin sozlesme.txt, oyundaki metinle aynı)
  var termsLoaded = false;
  function openTerms(e) {
    if (e) e.preventDefault();
    $("terms-modal").hidden = false;
    if (termsLoaded) return;
    fetch("sozlesme.txt?v=1").then(function (r) { return r.text(); }).then(function (t) {
      termsLoaded = true;
      $("terms-text").textContent = t;
    }).catch(function () { $("terms-text").textContent = "Sözleşme yüklenemedi, sayfayı yenile."; });
  }
  $("r-terms").onclick = openTerms;
  $("terms-x").onclick = function () { $("terms-modal").hidden = true; };
  $("terms-ok").onclick = function () { $("r-rules").checked = true; $("terms-modal").hidden = true; };
  $("terms-modal").onclick = function (e) { if (e.target === $("terms-modal")) $("terms-modal").hidden = true; };
  if (location.hash === "#sozlesme") openTerms();
  modal.onclick = function (e) { if (e.target === modal) modal.hidden = true; };

  function loggedIn(r) {
    store(TK, r.token);
    store(UK, r.user);
    modal.hidden = true;
    renderAuth();
    location.hash = "#profil";
    route();
  }
  $("login-form").onsubmit = function (e) {
    e.preventDefault();
    var btn = this.querySelector("button");
    btn.disabled = true;
    api("/api/login", { user: $("l-user").value.trim(), pass: $("l-pass").value }, function (r) {
      btn.disabled = false;
      if (r.ok) loggedIn(r); else $("l-msg").textContent = r.error || "Giriş yapılamadı.";
    });
  };
  // e-posta doğrulama kodu (2026-11-17): kayıttan önce e-postaya 6 haneli kod
  $("r-sendcode").onclick = function () {
    var m = $("r-msg"), b = this;
    var user = $("r-user").value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(user)) { m.textContent = "Önce kullanıcı adını yaz (3-16 karakter, a-z 0-9 _)."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($("r-email").value.trim())) { m.textContent = "Önce geçerli bir e-posta adresi yaz."; return; }
    b.disabled = true;
    api("/api/regcode", { user: user, email: $("r-email").value.trim() }, function (r) {
      m.textContent = r.ok ? (r.info || "Kod gönderildi.") : (r.error || "Kod gönderilemedi.");
      if (!r.ok) { b.disabled = false; return; }
      var s = 60;
      var iv = setInterval(function () { s--; b.textContent = s > 0 ? "Tekrar (" + s + ")" : "Kod Gönder"; if (s <= 0) { clearInterval(iv); b.disabled = false; } }, 1000);
      $("r-code").focus();
    });
  };
  $("reg-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("r-msg");
    var user = $("r-user").value.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,16}$/.test(user)) { m.textContent = "Kullanıcı adı 3-16 karakter olmalı (a-z, 0-9, _)."; return; }
    if ($("r-pass").value !== $("r-pass2").value) { m.textContent = "Şifreler aynı değil."; return; }
    var btn = this.querySelector("button");
    if (!$("r-rules").checked) { m.textContent = "Kayıt için Kullanıcı Sözleşmesi'ni kabul etmelisin."; return; }
    btn.disabled = true;
    api("/api/register", { user: user, pass: $("r-pass").value, email: $("r-email").value.trim(), code: $("r-code").value.trim(), refcode: $("r-ref").value.trim(), terms: 1 }, function (r) {
      btn.disabled = false;
      if (r.ok) loggedIn(r); else m.textContent = r.error || "Kayıt olunamadı.";
    });
  };

  // profil sayfası (#profil)
  function route() {
    // oyundaki "Kayıt Ol" düğmesi siteyi #kayit ile açar
    if (location.hash === "#kayit") { openModal(true); history.replaceState(null, "", location.pathname); }
    if (location.hash.indexOf("#sifirla/") === 0) {
      resetToken = location.hash.substring(9);
      history.replaceState(null, "", location.pathname);
      $("x-msg").textContent = "";
      openForm("reset-form");
    }
    var prof = location.hash === "#profil" || location.hash.indexOf("#profil/") === 0;
    if (prof && !stored(TK)) { openModal(false); location.hash = "#top"; prof = false; }
    document.body.classList.toggle("in-profile", prof);
    $("profil").hidden = !prof;
    if (prof) { showPane(location.hash); window.scrollTo(0, 0); loadProfile(); }
  }
  // panel sayfaları: #profil (bilgi), #profil/karakterler, #profil/sifre
  var PANES = {
    bilgi: ["Hesap Bilgilerim", "Hesap ve kullanıcı bilgilerini görüntüle"],
    karakter: ["Karakterlerim", "Hesabındaki karakterler ve bilgileri"],
    sifre: ["Şifre Değiştir", "Oyun ve site şifreni güncelle"],
    epin: ["Knight Cash / E-pin", "E-pin kodunu kullan, Knight Cash bakiyeni gör"]
  };
  function showPane(hash) {
    var key = hash === "#profil/karakterler" ? "karakter" : hash === "#profil/sifre" ? "sifre" : hash === "#profil/epin" ? "epin" : "bilgi";
    document.querySelectorAll(".pane").forEach(function (p) { p.hidden = p.getAttribute("data-pane") !== key; });
    document.querySelectorAll(".panel-nav a[data-pane]").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-pane") === key); });
    $("pane-title").textContent = PANES[key][0];
    $("pane-sub").textContent = PANES[key][1];
  }
  $("nav-out").onclick = logout;
  // E-pin (sunucu POST /api/epin): paketler ve satıcılar config.js'te
  $("kc-packs").innerHTML = (C.epinPackages || []).map(function (p) {
    return "<div class='kc-pack'><b>" + fmt(p.kc) + "</b><small>Knight Cash</small>" + (p.price ? "<span>" + esc(p.price) + "</span>" : "") + "</div>";
  }).join("");
  var sellers = (C.epinSellers || []).filter(function (s) { return s.url; });
  $("kc-sellers").innerHTML = sellers.length
    ? "E-pin satın al: " + sellers.map(function (s) { return "<a href='" + esc(s.url) + "' target='_blank' rel='noopener'>" + esc(s.name) + "</a>"; }).join(" · ")
    : "E-pin satışı yakında başlayacak.";
  $("ep-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("ep-msg"), btn = this.querySelector("button");
    var code = $("ep-code").value.trim().toUpperCase();
    m.className = "msg";
    if (code.replace(/[^A-Z0-9]/g, "").length !== 16) { m.textContent = "Kod biçimi hatalı. Örnek: ANTG-XXXX-XXXX-XXXX"; return; }
    btn.disabled = true;
    api("/api/epin", { code: code }, function (r) {
      btn.disabled = false;
      if (r.ok) {
        m.className = "msg ok";
        m.textContent = "+" + fmt(r.value) + " Knight Cash yüklendi. Yeni bakiye: " + fmt(r.cash) + " KC";
        $("kc-bal").textContent = fmt(r.cash);
        $("ep-code").value = "";
      } else m.textContent = r.error || "Kod kullanılamadı.";
    });
  };
  function loadProfile() {
    api("/api/me", null, function (d) {
      if (!d.ok) {
        if (/Oturum/.test(d.error || "")) { store(TK, null); store(UK, null); renderAuth(); location.hash = "#top"; openModal(false); $("l-msg").textContent = d.error; return; }
        $("p-chars").innerHTML = "<div class='card empty-card'>" + esc(d.error) + "</div>";
        return;
      }
      $("p-avatar").textContent = d.user.charAt(0);
      $("p-user").textContent = d.user;
      var st = $("p-status");
      st.textContent = d.status;
      st.className = "status" + (d.status === "Aktif" ? "" : " bad");
      $("p-name").textContent = d.user;
      $("p-email").textContent = d.email;
      $("em-now").textContent = d.email || "-";
      // eşya kilidi şifresi (sunucu eskiyse alan yok)
      sealSet = !!d.sealSet;
      $("seal-state").textContent = d.sealSet === undefined ? "sunucu güncellemesi bekleniyor" : d.sealSet ? "belirlendi" : "belirlenmedi";
      sealMail = d.mailOn !== false;
      $("seal-old").hidden = sealMail || !sealSet;
      $("seal-old").required = !sealMail && sealSet;
      $("seal-code-row").hidden = !sealMail;
      $("p-play").textContent = d.playTime;
      $("p-state").textContent = d.status;
      $("p-last").textContent = d.lastLogin;
      $("p-created").textContent = d.created;
      $("p-last-h").textContent = d.lastLogin;
      $("p-created-h").textContent = d.created;
      $("p-rank").textContent = d.maxLevel >= 83 ? "Efsane" : d.maxLevel >= 60 ? "Usta Oyuncu" : "Oyuncu";
      $("s-play").textContent = String(d.playTime || "-").replace(" saat ", "s ").replace(" dk", "dk");
      $("s-chars").textContent = d.charCount;
      $("s-np").textContent = fmt(d.totalNp);
      $("s-lvl").textContent = d.maxLevel;
      $("kc-bal").textContent = d.cash === undefined ? "-" : fmt(d.cash);
      var jobs = { Warrior: "Warrior", Rogue: "Rogue", Mage: "Mage", Priest: "Priest" };
      $("p-chars").innerHTML = (d.characters || []).length ? d.characters.map(function (c) {
        var karus = c.nation === "KARUS";
        return "<div class='card char-card " + (karus ? "ka" : "el") + "'>" +
          "<div class='char-top'><div class='char-ico'>" + esc((jobs[c.job] || c.job || "?").charAt(0)) + "</div>" +
          "<div><h3>" + esc(c.name) + "</h3><span class='char-job'>" + esc(jobs[c.job] || c.job) + "</span></div>" +
          "<span class='race " + esc(c.nation) + "'>" + (karus ? "KARUS" : "EL MORAD") + "</span></div>" +
          "<dl class='char-stats'><dt>Seviye</dt><dd>" + c.level + "</dd><dt>NP</dt><dd>" + fmt(c.np) + "</dd><dt>Klan</dt><dd>" + esc(c.clan) + "</dd></dl></div>";
      }).join("") : "<div class='card empty-card'>Henüz karakterin yok. Oyuna girip karakter oluşturabilirsin.</div>";
    });
  }
  $("pw-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("pw-msg");
    m.className = "msg";
    if ($("pw-new").value !== $("pw-new2").value) { m.textContent = "Yeni şifreler aynı değil."; return; }
    var btn = this.querySelector("button");
    btn.disabled = true;
    api("/api/password", { old: $("pw-old").value, pass: $("pw-new").value }, function (r) {
      btn.disabled = false;
      if (r.ok) { m.className = "msg ok"; m.textContent = "Şifren değiştirildi. Oyuna yeni şifrenle gir."; $("pw-form").reset(); }
      else m.textContent = r.error || "Şifre değiştirilemedi.";
    });
  };
  var sealSet = false, sealMail = true;
  $("seal-send").onclick = function () {
    var m = $("seal-msg"), b = this;
    m.className = "msg";
    b.disabled = true;
    api("/api/sealcode", {}, function (r) {
      setTimeout(function () { b.disabled = false; }, 3000);
      if (r.ok) { m.className = "msg ok"; m.textContent = r.info || "Kod gönderildi."; }
      else m.textContent = r.error || "Kod gönderilemedi.";
    });
  };
  $("seal-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("seal-msg"), btn = this.querySelector("button");
    m.className = "msg";
    var nw = $("seal-new").value;
    if (!/^[0-9]{6}$/.test(nw)) { m.textContent = "Kilit şifresi tam 6 rakam olmalı."; return; }
    if (nw !== $("seal-new2").value) { m.textContent = "Yeni kilit şifreleri aynı değil."; return; }
    btn.disabled = true;
    if (sealMail && !/^[0-9]{6}$/.test($("seal-code").value.trim())) { m.textContent = "E-postana gelen 6 haneli kodu gir ('Kod Gönder')."; return; }
    api("/api/sealpin", { old: $("seal-old").value, pass: nw, code: $("seal-code").value.trim() }, function (r) {
      btn.disabled = false;
      if (r.ok) {
        m.className = "msg ok"; m.textContent = "Eşya kilidi şifren kaydedildi.";
        $("seal-form").reset(); sealSet = true; $("seal-state").textContent = "belirlendi"; $("seal-old").hidden = sealMail; $("seal-old").required = !sealMail;
      } else m.textContent = r.error || "Kaydedilemedi.";
    });
  };
  $("em-form").onsubmit = function (e) {
    e.preventDefault();
    var m = $("em-msg"), btn = this.querySelector("button");
    m.className = "msg";
    btn.disabled = true;
    api("/api/email", { old: $("em-pass").value, email: $("em-new").value.trim() }, function (r) {
      btn.disabled = false;
      if (r.ok) { m.className = "msg ok"; m.textContent = "E-posta kaydedildi."; $("em-now").textContent = $("em-new").value.trim(); $("em-form").reset(); }
      else m.textContent = r.error || "Kaydedilemedi.";
    });
  };
  window.addEventListener("hashchange", route);
  renderAuth();
  route();
  // ---------- klan üyeleri + oyuncu profili (kullanıcı 2026-11-17; sunucu /api/clan, /api/profile) ----------
  // profil = oyundaki Gör penceresi: KO re_inventory görseli + OfflineInspect yuva konumları (görsel x-10, y-2 kırpıldı)
  var INV_EQ = { earring1: [425, 100], helmet: [477, 100], earring2: [529, 100], necklace: [425, 152], upper: [477, 152], draki: [529, 152],
    weapon: [425, 204], belt: [477, 204], shield: [529, 204], ring1: [425, 255], lower: [477, 255], ring2: [529, 255], hands: [425, 308], feet: [477, 308],
    wings: [33, 82], cospreHelmet: [91, 82], fairy: [151, 82], gloves: [33, 141], cospre: [91, 141], glovesR: [151, 141], emblem: [33, 200], tattoo: [151, 200], talisman: [91, 200] };
  var INV_BX = [236, 285, 334, 383, 432, 481, 530], INV_BY = [373, 422, 471, 520], INV_MX = [40, 91, 142], INV_MY = [352, 403, 454, 505];
  var INV_W = 591, INV_H = 612;
  function pctX(x) { return ((x - 10) / INV_W * 100) + "%"; }
  function pctY(y) { return ((y - 2) / INV_H * 100) + "%"; }
  function iconUrl(id) { return "icons/" + String(id).replace(/[^A-Za-z0-9]/g, "_") + ".png"; }
  function plusTxt(p) { return p >= 100 ? "R" + (p - 100) : "+" + p; }
  function invCell(it, x, y) {
    var tip = "<b>" + esc(it.name) + (it.plus ? " " + plusTxt(it.plus) : "") + "</b>" + (it.count > 1 ? "<br>Adet: " + fmt(it.count) : "");
    var abbr = esc(String(it.name || "?").slice(0, 12));
    return "<div class='ko-cell g" + (it.grade || 1) + "' style='left:" + pctX(x) + ";top:" + pctY(y) + "' data-tip='" + esc(tip) + "'>"
      + "<img src='" + iconUrl(it.id) + "' alt='' loading='lazy' onerror='this.style.display=\"none\";this.nextSibling.style.display=\"flex\"'><i>" + abbr + "</i>"
      + (it.plus ? "<b class='pl'>" + plusTxt(it.plus) + "</b>" : "")
      + (it.count > 1 ? "<b class='ct'>" + (it.count > 9999 ? Math.floor(it.count / 1000) + "k" : it.count) + "</b>" : "") + "</div>";
  }
  function profileHtml(d) {
    var cells = [];
    Object.keys(d.equip || {}).forEach(function (k) { var p = INV_EQ[k]; if (p) cells.push(invCell(d.equip[k], p[0], p[1])); });
    // çanta: kayıttaki yuva (oyundaki gibi); yuvası olmayan ilk boşa. 28 çanta + büyülü çanta hücreleri (12)
    var limit = 28 + (d.magicBags > 0 ? 12 : 0), placed = [], later = [];
    (d.bag || []).forEach(function (it) { if (it.slot >= 0 && it.slot < limit && !placed[it.slot]) placed[it.slot] = it; else later.push(it); });
    later.forEach(function (it) { for (var k = 0; k < limit; k++) if (!placed[k]) { placed[k] = it; return; } });
    for (var k = 0; k < limit; k++) {
      if (!placed[k]) continue;
      if (k < 28) cells.push(invCell(placed[k], INV_BX[k % 7], INV_BY[Math.floor(k / 7)]));
      else { var m = k - 28; cells.push(invCell(placed[k], INV_MX[m % 3], INV_MY[Math.floor(m / 3)])); }
    }
    var info = "<div class='ko-info' style='left:" + pctX(240) + ";top:" + pctY(100) + ";width:" + (174 / INV_W * 100) + "%;height:" + (250 / INV_H * 100) + "%'>"
      + "<b class='nmx'>" + esc(d.name) + "</b>" + (d.online ? "<span class='on'>● Oyunda</span>" : "<span class='off'>Çevrimdışı</span>")
      + "<span class='lv'>Lv. " + d.level + (d.reb > 0 ? " <em>Reb " + d.reb + "</em>" : "") + "</span><span>" + esc(d.job) + "</span>" + race(d.nation)
      + (d.clan ? "<span class='lnk cl' data-c='" + esc(d.clan) + "'>[" + esc(d.clan) + "]</span>" : "")
      + "<span>NP " + fmt(d.np) + "</span>" + (d.monthly > 0 ? "<span>Aylık NP " + fmt(d.monthly) + "</span>" : "") + "</div>";
    var title = "<div class='ko-title' style='left:" + pctX(300) + ";top:" + pctY(44) + ";width:" + (212 / INV_W * 100) + "%;height:" + (30 / INV_H * 100) + "%'>" + esc(d.name) + "</div>";
    return "<div class='ko-pro'><div class='ko-inv'><img class='ko-bg' src='images/ko_inventory.webp' alt=''><button class='ko-close' aria-label='Kapat' onclick='document.getElementById(\"ko-x\").click()'></button>" + title + info + cells.join("") + "</div>" + charHtml(d) + "</div>";
  }
  // karakter penceresi (kullanıcı 2026-11-24): oyundaki Gör'ün karakter sayfası; images/ko_character.webp + değer alanları (yüzde, Unity'den ölçüldü)
  // d.panel = OfflineOriginalUI.KoCharInfo: 0 meslek, 1 seviye, 2 ulus, 3 NP, 4 saldırı, 5 savunma, 6 ağırlık, 7-11 STR/HP/DEX/INT/MP, 12-17 dirençler, 18 EXP
  var CH_F = { Id: [9.97, 3.14, 56.56, 3.33], Class: [9.97, 6.65, 56.56, 3.31], Level: [24.77, 14.38, 25.42, 3.31], Nation: [63.47, 14.38, 25.42, 3.31],
    Exp: [25.39, 19.85, 62.89, 3.33], RealmPoint: [25.39, 25.6, 62.89, 3.31], AP: [25.1, 39.31, 23.86, 3.33], GP: [25.1, 45.3, 23.86, 3.31], Manner: [25.1, 51.28, 23.86, 3.33],
    Strength: [61.36, 39.31, 23.9, 3.33], Stamina: [61.36, 45.3, 23.9, 3.31], Dexterity: [61.36, 51.28, 23.9, 3.33], Intelligence: [61.36, 63.25, 23.9, 3.33], MagicAttack: [61.36, 57.27, 23.9, 3.31],
    RegistFire: [26.3, 77.71, 23.9, 3.31], RegistIce: [26.3, 83.96, 23.9, 3.31], RegistLightR: [26.3, 89.69, 23.9, 3.31],
    RegistMagic: [62.6, 77.71, 23.86, 3.31], RegistCurse: [62.6, 83.96, 23.86, 3.31], RegistPoison: [62.6, 89.94, 23.86, 3.31] };
  var CH_IDX = { Class: 0, Level: 1, Nation: 2, RealmPoint: 3, AP: 4, GP: 5, Manner: 6, Strength: 7, Stamina: 8, Dexterity: 9, Intelligence: 10, MagicAttack: 11,
    RegistFire: 12, RegistIce: 13, RegistLightR: 14, RegistPoison: 15, RegistMagic: 16, RegistCurse: 17, Exp: 18 };
  function charHtml(d) {
    var f = d.panel ? String(d.panel).split("|") : [];
    var fb = { Class: d.job, Level: d.level + (d.reb > 0 ? "/" + d.reb : ""), Nation: d.nation === "KARUS" ? "Karus" : "El Morad", RealmPoint: fmt(d.np) };
    var out = Object.keys(CH_F).map(function (k) {
      var r = CH_F[k], v = k === "Id" ? d.name : (CH_IDX[k] < f.length && f[CH_IDX[k]] !== "" ? f[CH_IDX[k]] : (fb[k] != null ? fb[k] : "-"));
      return "<span class='ko-cv" + (k === "Id" || k === "Class" ? " l" : "") + (k === "Id" ? " id" : "") + "' style='left:" + r[0] + "%;top:" + r[1] + "%;width:" + r[2] + "%;height:" + r[3] + "%'>" + esc(String(v)) + "</span>";
    });
    return "<div class='ko-char'><img class='ko-bg' src='images/ko_character.webp' alt=''>" + out.join("")
      + (f.length ? "" : "<span class='ko-cnote'>Değerler oyuncu bir sonraki oyuna girişinde görünür.</span>") + "</div>";
  }
  function clanHtml(d) {
    var rows = (d.members || []).map(function (m, i) {
      return "<tr><td class='rk'>" + (i + 1) + "</td><td class='nm'><div>" + (m.online ? "<span class='ondot' title='Oyunda'></span>" : "") + "<span class='lnk' data-p='" + esc(m.name) + "'>" + esc(m.name) + "</span></div></td>"
        + "<td class='rank r" + esc(m.rank) + "'>" + esc(m.rank) + "</td><td>" + esc(m.job) + "</td><td>" + m.level + "</td><td>" + fmt(m.np) + "</td></tr>";
    }).join("");
    return "<div class='ko-clan'><div class='ko-clan-head'><b>" + esc(d.name) + "</b>" + race(d.nation) + "<span>Grade " + d.grade + "</span>"
      + "<span>Lider: <span class='lnk' data-p='" + esc(d.chief) + "'>" + esc(d.chief) + "</span></span>"
      + (d.premium ? "<span class='prem'>Clan Premium</span>" : "") + "<span>" + (d.members || []).length + " üye · " + fmt(d.np) + " NP</span></div>"
      + "<div class='ko-clan-list'><table><thead><tr><th>#</th><th>Oyuncu</th><th>Rütbe</th><th>Meslek</th><th>Lv</th><th>NP</th></tr></thead><tbody>"
      + (rows || "<tr><td colspan='6' class='empty'>Üye yok.</td></tr>") + "</tbody></table></div></div>";
  }
  function openKo(kind, name) {
    var modal = $("ko-modal"), box = $("ko-body");
    hideTip();
    modal.className = "modal ko-modal " + kind;
    modal.hidden = false;
    box.innerHTML = "<p class='ko-wait'>Yükleniyor...</p>";
    if (!C.apiBase) { box.innerHTML = "<p class='ko-wait'>Sunucu adresi ayarlanmadı.</p>"; return; }
    fetch(C.apiBase + "/api/" + kind + "?name=" + encodeURIComponent(name), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) { box.innerHTML = "<p class='ko-wait'>" + esc((d && d.error) || "Bulunamadı.") + "</p>"; return; }
      box.innerHTML = kind === "profile" ? profileHtml(d) : clanHtml(d);
    }).catch(function () { box.innerHTML = "<p class='ko-wait'>Sunucuya şu an ulaşılamıyor.</p>"; });
  }
  function hideTip() { var t = $("ko-tip"); if (t) t.hidden = true; }
  function showTip(cell) {
    var t = $("ko-tip"), r = cell.getBoundingClientRect();
    t.innerHTML = cell.getAttribute("data-tip");
    t.className = "ko-tip " + cell.className.replace("ko-cell", "").trim();
    t.hidden = false;
    t.style.left = Math.max(8, Math.min(window.innerWidth - t.offsetWidth - 8, r.left)) + "px";
    t.style.top = (r.bottom + 6 + t.offsetHeight > window.innerHeight ? r.top - t.offsetHeight - 6 : r.bottom + 6) + "px";
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-p],[data-c]") : null;
    if (t) {
      e.preventDefault();
      var isClan = t.hasAttribute("data-c");
      openKo(isClan ? "clan" : "profile", t.getAttribute(isClan ? "data-c" : "data-p"));
      return;
    }
    var cell = e.target.closest ? e.target.closest(".ko-cell") : null;
    if (cell) showTip(cell); else hideTip();
  });
  document.addEventListener("mouseover", function (e) {
    var cell = e.target.closest ? e.target.closest(".ko-cell") : null;
    if (cell) showTip(cell);
  });
  document.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest(".ko-cell")) hideTip(); });
  $("ko-x").onclick = function () { $("ko-modal").hidden = true; hideTip(); };
  $("ko-modal").onclick = function (e) { if (e.target === $("ko-modal")) { $("ko-modal").hidden = true; hideTip(); } };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { $("ko-modal").hidden = true; hideTip(); } });
})();
