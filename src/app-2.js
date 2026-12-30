
/* ================= نبض السوق — أسعار الأسواق (مصدر مجمِّع مع تأخير معلن) ================= */
(function () {
var $ = function (id) { return document.getElementById(id); };
var MK = window.MK || [];
var REG = { me: "الشرق الأوسط وأفريقيا", eu: "أوروبا", as: "آسيا", am: "الأمريكتان", oc: "أوقيانوسيا" };
var CURNAME = { EGP: "جنيه مصري", SAR: "ريال سعودي", AED: "درهم إماراتي", QAR: "ريال قطري", KWD: "دينار كويتي", OMR: "ريال عماني", MAD: "درهم مغربي", KES: "شلن كيني", TRY: "ليرة تركية", GBP: "جنيه إسترليني", EUR: "يورو", CHF: "فرنك سويسري", SEK: "كرونة سويدية", NOK: "كرونة نرويجية", DKK: "كرونة دنماركية", PLN: "زلوتي بولندي", RUB: "روبل روسي", JPY: "ين ياباني", CNY: "يوان صيني", HKD: "دولار هونغ كونغ", TWD: "دولار تايوان", KRW: "وون كوري", INR: "روبية هندية", PKR: "روبية باكستانية", SGD: "دولار سنغافوري", MYR: "رينغيت ماليزي", IDR: "روبية إندونيسية", THB: "بات تايلاندي", PHP: "بيسو فلبيني", VND: "دونغ فيتنامي", AUD: "دولار أسترالي", NZD: "دولار نيوزيلندي", CAD: "دولار كندي", BRL: "ريال برازيلي", ARS: "بيسو أرجنتيني", CLP: "بيسو تشيلي", COP: "بيسو كولومبي", ZAR: "راند جنوب أفريقي", ILS: "شيكل", RSD: "دينار صربي", USD: "دولار أمريكي" };
var Q = {}, QAT = null, QERR = false, state = { q: "", region: "all", px: false, favOnly: false, fav: [] };
var FAVKEY = "nabd.fav.v1";
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
function flag(code) { try { return String.fromCodePoint.apply(null, code.toUpperCase().split("").map(function (ch) { return 0x1F1E6 + ch.charCodeAt(0) - 65; })); } catch (e) { return "🌐"; } }
function px(v) {
if (v == null || isNaN(v)) return "—";
var n = Math.abs(v) >= 1000 ? 0 : (Math.abs(v) >= 10 ? 2 : 4);
return Number(v).toLocaleString("en-US", { minimumFractionDigits: n, maximumFractionDigits: n });
}
function pct(v) { if (v == null || isNaN(v)) return "—"; return (v > 0 ? "+" : "") + Number(v).toFixed(2) + "%"; }
function cls(v) { if (v == null || isNaN(v)) return "flat"; return v > 0 ? "up" : (v < 0 ? "down" : "flat"); }
function say(msg) {
var t = document.getElementById("toast"); if (!t) return;
t.textContent = msg; t.classList.add("show");
clearTimeout(say._t); say._t = setTimeout(function () { t.classList.remove("show"); }, 2600);
}
function loadFav() {
try { var a = JSON.parse(localStorage.getItem(FAVKEY) || "[]"); return Object.prototype.toString.call(a) === "[object Array]" ? a.filter(function (x) { return typeof x === "string"; }) : []; }
catch (e) { return []; }
}
function saveFav() { try { localStorage.setItem(FAVKEY, JSON.stringify(state.fav)); } catch (e) {} }
state.fav = loadFav();
var PREFKEY = "nabd.mktPrefs.v1";
function savePrefs() { try { localStorage.setItem(PREFKEY, JSON.stringify({ region: state.region, px: state.px })); } catch (e) {} }
function loadPrefs() {
try {
var o = JSON.parse(localStorage.getItem(PREFKEY) || "{}");
if (!o || typeof o !== "object") return;
if (["all", "me", "eu", "as", "am", "oc"].indexOf(o.region) >= 0) state.region = o.region;
if (o.px === true) state.px = true;
} catch (e) {}
}
loadPrefs();
function pxMarketsCount() {
try { return MK.filter(function (m) { return m.qw !== 0; }).length; } catch (e) { return null; }
}
function applyPxUI() {
var b = $("pxToggle");
var n = pxMarketsCount();
if (b) {
b.setAttribute("aria-pressed", state.px ? "true" : "false");
b.classList.toggle("on", state.px);
b.textContent = (state.px ? "بأسعار فقط ✓ (" : "بأسعار فقط (") + (n == null ? "—" : n) + ")";
}
var pc = $("pxCountTxt"), lc = $("linkCountTxt");
if (pc) pc.textContent = (n == null ? "—" : n);
if (lc) lc.textContent = (n == null ? "—" : (MK.length - n));
var mc = $("mkCountTxt");
if (mc) mc.textContent = MK.length;
}
function isFav(c) { return state.fav.indexOf(c) !== -1; }
function updFavUI() {
var bt = $("favToggle");
if (bt) {
bt.textContent = state.favOnly ? ("متابعتي \u2713 (" + state.fav.length + ")") : ("متابعتي (" + state.fav.length + ")");
bt.setAttribute("aria-pressed", state.favOnly ? "true" : "false");
if (state.favOnly) bt.classList.add("on"); else bt.classList.remove("on");
}
renderFavStrip();
Array.prototype.forEach.call(document.querySelectorAll("[data-fav]"), function (b) {
var on = isFav(b.getAttribute("data-fav"));
b.setAttribute("aria-pressed", on ? "true" : "false");
b.setAttribute("aria-label", on ? "شيل من متابعتك" : "ضيف لمتابعتك");
var ic = b.querySelector(".favic"); if (ic) ic.textContent = on ? "\u2605" : "\u2606";
var tx = b.querySelector(".favtxt"); if (tx) tx.textContent = on ? "متابَع" : "متابعة";
});
}
var RKEY = "nabd.recent.v1";
function loadRecent() {
try { var a = JSON.parse(localStorage.getItem(RKEY) || "[]"); return Object.prototype.toString.call(a) === "[object Array]" ? a.filter(function (x) { return typeof x === "string"; }) : []; }
catch (e) { return []; }
}
function pushRecent(c) {
var a = loadRecent().filter(function (x) { return x !== c && mkByCode(x); });
a.unshift(c);
a = a.slice(0, 5);
try { localStorage.setItem(RKEY, JSON.stringify(a)); } catch (e) {}
renderRecentStrip();
}
function renderRecentStrip() {
var box = $("recentStrip"); if (!box) return;
var a = loadRecent().filter(function (x) { return mkByCode(x); });
if (!a.length) { box.hidden = true; box.innerHTML = ""; return; }
box.hidden = false;
box.innerHTML = '<span class="lbl">آخر ما فتحت:</span>' + a.map(function (c) {
var m = mkByCode(c);
return '<button type="button" data-goto="' + esc(c) + '" aria-label="افتح سوق ' + esc(m.n) + '">' + flag(c) + " " + esc(m.n) + "</button>";
}).join("") + '<button type="button" class="clr" data-clearrecent="1">امسح</button>';
}
function renderFavStrip() {
var box = $("favStrip"); if (!box) return;
if (!state.fav.length) { box.hidden = true; box.innerHTML = ""; return; }
box.hidden = false;
box.innerHTML = '<span class="lbl">متابعتي:</span>' + state.fav.map(function (c) {
var m = mkByCode(c); if (!m) return "";
return '<button type="button" data-goto="' + esc(c) + '" aria-label="افتح سوق ' + esc(m.n) + '">' +
flag(c) + " " + esc(m.n) + "</button>";
}).join("");
}
function toggleFav(c) {
var m = mkByCode(c); if (!m) return;
var i = state.fav.indexOf(c);
if (i === -1) { state.fav.push(c); say("«" + m.n + "» اتضاف لمتابعتك"); }
else { state.fav.splice(i, 1); say("«" + m.n + "» اتشال من متابعتك"); }
saveFav(); updFavUI();
if (state.favOnly) grid();
}
document.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-fav]") : null;
if (!b) return;
e.preventDefault(); e.stopPropagation();
toggleFav(b.getAttribute("data-fav"));
}, true);
document.addEventListener("click", function (e) {
var clr = e.target && e.target.closest ? e.target.closest("#recentStrip [data-clearrecent]") : null;
if (clr) {
e.preventDefault(); e.stopPropagation();
try { localStorage.removeItem(RKEY); } catch (er) {}
renderRecentStrip();
return;
}
var b = e.target && e.target.closest ? e.target.closest("#favStrip [data-goto], #recentStrip [data-goto], #sibChips [data-goto]") : null;
if (!b) return;
e.preventDefault(); e.stopPropagation();
detail(b.getAttribute("data-goto"));
}, true);
updFavUI();
renderRecentStrip();
function delayLabel(mode) {
if (!mode) return "تأخير غير معلن";
if (mode === "streaming") return "مباشر";
var m = /delayed_streaming_(\d+)/.exec(mode);
if (m) {
var mins = Math.round(parseInt(m[1], 10) / 60);
var word = mins === 1 ? "دقيقة" : (mins === 2 ? "دقيقتين" : (mins <= 10 ? "دقائق" : "دقيقة"));
if (mins < 60) return "متأخر " + mins + " " + word;
return "متأخر " + Math.round(mins / 60) + " ساعة";
}
return "تأخير غير معلن";
}
/* quotes now come from TradingView's documented embeds, not a raw feed */
function q(sym) { return null; }
var PRI_MK = ["EG", "SA", "US", "AE", "QA", "KW", "TR", "GB", "DE", "JP", "CN", "IN"];
function mkByCode(c) { for (var i = 0; i < MK.length; i++) if (MK[i].c === c) return MK[i]; return null; }
function tvSymUrl(proName) { return "https://www.tradingview.com/symbols/" + String(proName || "").replace(":", "-") + "/"; }
function tvFailHTML(f) {
f = f || {};
var href = f.href || "https://www.tradingview.com/markets/";
var label = f.label || "TradingView";
return '<div class="tvfail"><strong>' + esc(f.title || "الأسعار مش متاحة دلوقتي") + "</strong>" +
"<p>" + esc(f.body || "ويدجت TradingView ما حمّلش في خلال 8 ثواني. غالبًا الشبكة أو مانع الإعلانات بيمنع سيرفرات TradingView، أو المصدر نفسه واقف مؤقتًا. مفيش أرقام بديلة معروضة هنا، فالأسعار مش متاحة لحد ما الويدجت يرجع.") + "</p>" +
'<div class="tvfail-actions">' +
'<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(label) + " ↗</a>" +
'<button type="button" data-tvretry>حاول تاني</button>' +
"</div></div>";
}
window.__tvFailHTML = tvFailHTML;
window.__tvWidget = function (h, w, c, ht, f) { return tvWidget(h, w, c, ht, f); };
/* ويدجت بيبدأ التحميل بس لما يقرب من الشاشة — يوفّر تحميل TradingView من أول فتحة */
function tvWidgetLazy(host, widget, cfg, height, fallback) {
if (!host) return;
if (host.__tvLazyStarted) { tvWidget(host, widget, cfg, height, fallback); return; }
host.style.minHeight = (height || 460) + "px";
var start = function () {
if (host.__tvLazyStarted) return;
host.__tvLazyStarted = true;
tvWidget(host, widget, cfg, height, fallback);
};
var idle = function () {
if (window.requestIdleCallback) { try { window.requestIdleCallback(start, { timeout: 1500 }); return; } catch (e) {} }
setTimeout(start, 600);
};
var startLater = function () {
if (document.readyState === "complete") { idle(); return; }
window.addEventListener("load", function () { idle(); });
};
if (!("IntersectionObserver" in window)) { startLater(); return; }
if (!host.__tvLazyIO) {
host.__tvLazyIO = new IntersectionObserver(function (es) {
for (var i = 0; i < es.length; i++) {
if (es[i].isIntersecting) { host.__tvLazyIO.disconnect(); start(); return; }
}
}, { rootMargin: "300px 0px" });
}
host.__tvLazyIO.observe(host);
/* لو الحاوية جوّه تبويب مخفي، منبدأش الويدجت: بنستنى لحد ما التبويب يظهر */
var visible = function () { return !!(host.offsetParent || (host.getClientRects && host.getClientRects().length)); };
setTimeout(function () { if (!host.__tvLazyStarted && visible()) startLater(); }, 1200);
if (!host.__tvOnView) {
host.__tvOnView = true;
document.addEventListener("nabd:view", function () {
if (host.__tvLazyStarted || !visible()) return;
if (host.__tvLazyIO) { try { host.__tvLazyIO.disconnect(); } catch (e) {} }
start();
});
}
}
function tvWidget(host, widget, cfg, height, fallback) {
if (!host) return;
host.__tvArgs = [host, widget, cfg, height, fallback];
if (!host.__tvBound) {
host.__tvBound = true;
host.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-tvretry]") : null;
if (!b) return;
var a = host.__tvArgs;
if (a) tvWidget(a[0], a[1], a[2], a[3], a[4]);
});
}
host.innerHTML = "";
host.style.height = (height || 460) + "px";
var c = document.createElement("div");
c.className = "tradingview-widget-container"; c.style.height = "100%";
var w = document.createElement("div");
w.className = "tradingview-widget-container__widget"; w.style.height = "100%";
c.appendChild(w);
var s = document.createElement("script");
s.type = "text/javascript"; s.async = true;
s.src = "https://s3.tradingview.com/external-embedding/embed-widget-" + widget + ".js";
s.innerHTML = JSON.stringify(cfg);
c.appendChild(s);
host.appendChild(c);
var ld = document.createElement("div");
ld.className = "tvload"; ld.setAttribute("role", "status"); ld.setAttribute("aria-live", "polite");
ld.innerHTML = '<span class="sp" aria-hidden="true"></span><span>جارٍ تحميل الأسعار من TradingView…</span><small>لو الشبكة بطيئة ممكن تاخد شوية — ولو ما ظهرتش خالص، هيظهر بلوك يقول إن الأسعار مش متاحة مع السبب وبديل.</small>';
host.appendChild(ld);
var t0 = Date.now();
var iv = setInterval(function () {
if (host.querySelector("iframe")) {
clearInterval(iv);
if (ld.parentNode) ld.parentNode.removeChild(ld);
return;
}
if (Date.now() - t0 >= 20000) {
clearInterval(iv);
if (host.querySelector("iframe")) return;
var fb = document.createElement("div");
fb.className = "tvfailwrap";
fb.innerHTML = tvFailHTML(fallback);
host.appendChild(fb);
var iv2 = setInterval(function () {
if (host.querySelector("iframe")) {
clearInterval(iv2);
if (fb.parentNode) fb.parentNode.removeChild(fb);
}
}, 500);
setTimeout(function () { clearInterval(iv2); }, 90000);
}
}, 300);
}
function symsOf(code, n) {
var m = mkByCode(code); if (!m) return [];
return (m.s || []).slice(0, n || 6).map(function (x) { return { s: x[0], d: x[1] }; });
}
function buildTape() {
var syms = [];
PRI_MK.forEach(function (c) {
var mm = mkByCode(c); if (!mm || mm.qw === 0) return;
symsOf(c, 2).forEach(function (x) { if (syms.length < 20) syms.push({ proName: x.s, title: x.d }); });
});
tvWidget($("tapeWrap"), "ticker-tape", {
symbols: syms, showSymbolLogo: true, isTransparent: true, displayMode: "compact",
colorTheme: "dark", locale: "ar_AE"
}, 74, { title: "شريط الأسعار مش ظاهر", body: "الشريط ده ويدجت من TradingView. لو شبكتك أو مانع الإعلانات منعه، الأسعار تحت في الجدول وفي صفحات الأسواق.", href: "https://www.tradingview.com/markets/", label: "TradingView" });
}
var BKEY = "nabd.board.mkt", boardMore = false;
var boardState = { mkt: (function () {
try { var v = localStorage.getItem(BKEY); if (v && mkByCode(v)) return v; } catch (e) {}
return window.innerWidth < 560 ? "EG" : "all";
})() };
function boardChips() {
var box = $("stockChips"); if (!box) return;
var opts = [{ k: "all", t: "كل الأسواق", tag: "من غير فلتر" }];
/* ترتيب أزرار الأسواق حسب حالتها دلوقتي: المفتوح الأول (الأقرب إغلاقًا)،
   وبعده اللي هيفتح قريب، وبعدهم اللي مواعيده مش مؤكدة عندنا. الحالة محسوبة
   من نفس مواعيد البورصات المعلنة اللي بتستخدمها الخريطة — مفيش رقم ثابت. */
var cNow = new Date(), cRows = [];
PRI_MK.forEach(function (c) {
var m = mkByCode(c); if (!m) return;
var ex = exFor(c), st = ex ? exState(ex, cNow) : null;
var rank = 3, gap = null, tag = "مفيش مواعيد مؤكدة عندنا للسوق ده";
if (st) {
if (st.open) {
rank = 0; gap = st.cur ? (st.cur[1] - st.mins) : null;
tag = "مفتوح الآن" + (gap != null ? " · يقفل بعد " + exDur(gap) : "");
} else {
rank = 1; gap = exMinsToOpen(ex, cNow);
tag = gap != null ? "مقفول · يفتح بعد " + exDur(gap) : "مقفول";
}
}
cRows.push({ k: c, t: m.n, rank: rank, gap: (gap == null ? 1e9 : gap), tag: tag, i: cRows.length });
});
cRows.sort(function (a, b) {
if (a.rank !== b.rank) return a.rank - b.rank;
if (a.gap !== b.gap) return a.gap - b.gap;
return a.i - b.i;
});
cRows.forEach(function (r) { opts.push({ k: r.k, t: r.t, tag: r.tag }); });
/* السوق اللي المستخدم واقف عليه بيتثبّت أول واحد بعد «كل الأسواق»،
   عشان مايختفيش من صف الأزرار على الموبايل لو حالته متأخرة في الترتيب */
var pin = null;
for (var pi = 1; pi < opts.length; pi++) { if (opts[pi].k === boardState.mkt) { pin = opts.splice(pi, 1)[0]; break; } }
if (pin) opts.splice(1, 0, pin);
if (window.innerWidth < 560 && !boardMore) {
var head = opts.slice(0, 6);
var rest = opts.length - head.length;
opts = head;
if (rest > 0) opts.push({ k: "__more", t: "+" + rest + " أسواق", tag: "اعرض باقي الأسواق" });
}
box.innerHTML = opts.map(function (o) {
return '<button type="button" data-mkt="' + o.k + '" title="' + esc(o.tag || "") + '" aria-label="' + esc(o.t + (o.tag ? " — " + o.tag : "")) + '" aria-pressed="' + (boardState.mkt === o.k) + '">' + esc(o.t) + "</button>";
}).join("");
var cNote = $("stockChipsNote");
if (cNote) {
var nOpen = 0, nSoon = null;
cRows.forEach(function (r) { if (r.rank === 0) nOpen++; });
cRows.forEach(function (r) { if (r.rank === 1 && (nSoon == null || r.gap < nSoon)) nSoon = r.gap; });
cNote.textContent = "الترتيب حسب حالة السوق دلوقتي: المفتوح الأول (" + nOpen + " من " + cRows.length + " سوق في الأزرار دي)" +
(nSoon != null ? "، وبعده الأقرب للافتتاح (بعد " + exDur(nSoon) + ")" : "") +
(pin ? "، والسوق اللي بتشوفه مثبّت أول واحد" : "") +
" — الحالة محسوبة من مواعيد البورصات المعلنة بتوقيت كل سوق، مش من أسعار لحظية.";
}
Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
b.addEventListener("click", function () {
var code = b.getAttribute("data-mkt");
if (code === "__more") { boardMore = true; boardChips(); return; }
var mm = code !== "all" ? mkByCode(code) : null;
if (mm && mm.qw === 0) { detail(code); return; }
boardState.mkt = code;
try { localStorage.setItem(BKEY, code); } catch (e) {}
buildBoard();
});
});
}
function buildBoard() {
boardChips();
var tabs;
if (boardState.mkt === "all") {
tabs = PRI_MK.map(function (c) {
var m = mkByCode(c); if (!m || m.qw === 0) return null;
return { title: m.n, originalTitle: m.n, symbols: symsOf(c, 6) };
}).filter(function (t) { return t && t.symbols.length; });
} else {
var mm = mkByCode(boardState.mkt);
tabs = mm ? [{ title: mm.n, originalTitle: mm.n, symbols: symsOf(boardState.mkt, 10) }] : [];
}
if (!tabs.length) return;
var hgt = window.innerWidth < 560 ? 420 : 430;
tvWidgetLazy($("boardWrap"), "market-overview", {
colorTheme: "dark", dateRange: "1D", showChart: false, locale: "ar_AE",
width: "100%", height: "100%", isTransparent: true, showSymbolLogo: true,
showFloatingTooltip: true, tabs: tabs
}, hgt, { title: "جدول الأسعار مش ظاهر", body: "الجدول ده ويدجت من TradingView. لو شبكتك منعته، تقدر تفتح دليل الأسواق تحت وتوصل لصفحة البورصة الرسمية لكل سوق.", href: "https://www.tradingview.com/markets/", label: "TradingView" });
}
function buildWidgets() {
/* شريط التيكر اتشال: كان بيتقص عند الطرفين جوه ويدجت TradingView نفسه، ونفس الأسعار موجودة في الجدول تحته */
var t = $("tapeWrap");
if (t) { t.innerHTML = ""; t.hidden = true; t.style.display = "none"; }
/* الويدجت بيتعمل بس لما تبويب الأسواق يكون ظاهر — غير كده بيتأجل لحد ما يتفتح */
var mv = $("view-markets");
if (mv && mv.hidden) return;
buildBoard();
}
var VIEW_TITLE = { markets: "أسعار أسواق العالم", fx: "أسعار العملات", crypto: "العملات الرقمية", news: "الأخبار الاقتصادية", forecast: "تنبؤ 7 أيام", about: "المنهجية والمصادر" };
function show(v) {
if (v === "forecast") {
try { window.__fcStart && window.__fcStart(); } catch (e) {}
try { window.__fcWatchSync && window.__fcWatchSync(); } catch (e) {}
/* توقع الصفحة بيعرض سعر العملة في اللوحة، فلازم قائمة العملات تكون محمّلة
   وإلا السعر يطلع «—». بنشغّل نفس التحميل اللي تبويب العملات بيستخدمه. */
try { window.__cryptoStart && window.__cryptoStart(); } catch (e) {}
}
if (v === "about") {
renderHealth();
setTimeout(renderHealth, 3000);
try { loadNews(); fxLoad(false); if (window.__cryptoStart) window.__cryptoStart(); } catch (e) {}
}
["markets", "country", "crypto", "fx", "news", "forecast", "about"].forEach(function (k) { var el = $("view-" + k); if (el) el.hidden = (k !== v); });
try { document.dispatchEvent(new CustomEvent("nabd:view", { detail: v })); } catch (e) {}
if (v === "markets" && window.__nabdBoot) { try { buildWidgets(); } catch (e) {} }
if (v !== "country") document.title = "نبض السوق — " + (VIEW_TITLE[v] || "أسعار أسواق العالم");
var navKey = (v === "country") ? "markets" : v;
try { if (v !== "country") localStorage.setItem("nabd.lastview.v1", v); } catch (e) {}
Array.prototype.forEach.call(document.querySelectorAll("#mainNav button"), function (b) {
b.setAttribute("aria-selected", b.getAttribute("data-view") === navKey ? "true" : "false");
});
window.scrollTo({ top: 0, behavior: "smooth" });
if (v === "crypto" && window.__cryptoStart) window.__cryptoStart();
if (v === "crypto" && window.__cryptoFavSync) window.__cryptoFavSync();
if (v === "about") renderCoverage();
if (v === "news") renderNews();
if (v === "fx") fxLoad();
}
Array.prototype.forEach.call(document.querySelectorAll("#mainNav button"), function (b) {
var v0 = b.getAttribute("data-view");
b.setAttribute("aria-controls", "view-" + v0);
b.addEventListener("click", function () {
var v = b.getAttribute("data-view");
if (location.hash.replace("#", "") !== v) location.hash = v;
else show(v);
});
});
function counts() {
var withStock = 0, idxOnly = 0, none = 0;
MK.forEach(function (m) {
var hasS = (m.s || []).some(function (x) { return q(x[0]); });
var hasI = (m.i || []).some(function (x) { return q(x[0]); });
if (hasS) withStock++; else if (hasI) idxOnly++; else none++;
});
return { total: MK.length, withStock: withStock, idxOnly: idxOnly, none: none };
}
function renderCounts() {
var official = MK.filter(function (m) { return m.o; }).length;
var opened = MK.filter(function (m) { return m.o && !m.b; }).length;
$("mktCounts").innerHTML =
'<div class="b"><strong>' + MK.length + '</strong><span>سوق في اللوحة</span></div>' +
'<div class="b"><strong>' + official + '</strong><span>لينك بورصة رسمي</span></div>' +
'<div class="b"><strong>' + opened + '</strong><span>لينك اتفتح وقت النشر</span></div>';
$("mktNote").textContent = "الأسعار في ويدجت TradingView فوق. " + MK.filter(function (m) { return m.qw !== 0; }).length + " سوقًا بيرجّع لها الويدجت أسعارًا حقيقية، و" + MK.filter(function (m) { return m.qw === 0; }).length + " سوقًا TradingView مش بيسمح بعرض أسعارها في الويدجت المدمج — صفحاتها بتعرض اللينك الرسمي واسم كل سهم بلينكه، بدون أي رقم من عندنا.";
}
function renderMovers() {}
function chips() {
var order = [["all", "الكل"], ["me", "الشرق الأوسط وأفريقيا"], ["eu", "أوروبا"], ["as", "آسيا"], ["am", "الأمريكتان"], ["oc", "أوقيانوسيا"]];
$("regionChips").innerHTML = order.map(function (p) {
return '<button type="button" data-region="' + p[0] + '" aria-pressed="' + (state.region === p[0]) + '">' + p[1] + "</button>";
}).join("");
Array.prototype.forEach.call($("regionChips").querySelectorAll("button"), function (b) {
b.addEventListener("click", function () { state.region = b.getAttribute("data-region"); savePrefs(); chips(); grid(); });
});
}
/* البورصات اللي بنعرف مواعيدها بس — الباقي مالوش حالة، فمش بيدخل في فلتر «مفتوح الآن» */
function exFor(code) {
try {
if (typeof EXCH === "undefined" || !EXCH) return null;
for (var i = 0; i < EXCH.length; i++) { if (EXCH[i].m === code) return EXCH[i]; }
} catch (e) {}
return null;
}
function openNowCount() {
var n = 0, now = new Date();
try {
EXCH.forEach(function (e) { if (exState(e, now).open) n++; });
} catch (er) {}
return n;
}
function matches(m) {
if (state.favOnly && !isFav(m.c)) return false;
if (state.px && m.qw === 0) return false;
if (state.openOnly) {
var ex = exFor(m.c);
if (!ex || !exState(ex, new Date()).open) return false;
}

if (state.region !== "all" && m.r !== state.region) return false;
var qq = state.q.trim().toLowerCase();
if (!qq) return true;
return [m.n, m.c, m.ex, m.cur].join(" ").toLowerCase().indexOf(qq) !== -1;
}
/* تحديث سطر حالة السوق في الكروت من غير ما نعيد رسم الشبكة كلها:
   العدّاد بيتحسب من مواعيد البورصة، وبيتحدّث كل دقيقة لو الدليل مفتوح */
function mktStateTick() {
/* صفحة سوق مفتوحة: نحدّث سطر الحالة فيها الأول، حتى لو دليل الأسواق مقفول */
try {
var _b = $("exBadgeLive");
if (_b && _b.getAttribute("data-ex")) _b.innerHTML = exBadge(_b.getAttribute("data-ex"));
} catch (e6) {}
if (!dirOpen) return;
var g = $("mktGrid"); if (!g) return;
if (typeof EXCH === "undefined" || !EXCH) return;
var now = new Date();
Array.prototype.forEach.call(g.querySelectorAll(".mcard"), function (card) {
var code = card.getAttribute("data-c"), ex = null, i;
for (i = 0; i < EXCH.length; i++) { if (EXCH[i].m === code) { ex = EXCH[i]; break; } }
if (!ex) return;
var box = card.querySelector(".stx"); if (!box) return;

var span = box.querySelector("span"); if (!span) return;
var st = exState(ex, now), lab, cls;
if (st.open) {
cls = "stx open";
lab = "مفتوح الآن" + (st.cur ? " · يقفل بعد " + exDur(st.cur[1] - st.mins) : "");
} else {
cls = "stx closed";
var mo = exMinsToOpen(ex, now);
lab = "مقفول" + (mo != null && mo > 0 ? " · يفتح بعد " + exDur(mo) : "");
}
if (span.textContent !== lab) span.textContent = lab;
if (box.className !== cls) box.className = cls;
});
}
setInterval(function () { try { mktStateTick(); } catch (e) {} }, 60000);
var dirOpen = false;
function grid() {
if (!dirOpen) return;
var list = MK.filter(matches);
try {
var cn = $("mktCount");
if (cn) {
var filtering = state.favOnly || state.px || state.openOnly || state.region !== "all" || (state.q || "").trim() !== "";
cn.textContent = filtering
? "بيظهر " + list.length + " سوق من " + MK.length + " — الفلتر أو البحث شغال"
: "بيظهر كل الأسواق (" + MK.length + " سوق) — مفيش فلتر شغال";
}
} catch (e) {}
/* ترتيب الشبكة: المفتوح الأول (الأقرب إغلاقًا)، وبعده اللي هيفتح قريب،
   وبعدهم الأسواق اللي مواعيدها مش مؤكدة عندنا (بترتيبها الأصلي) */
var gNow = new Date();
function gState(m) {
var ex = null, i;
if (typeof EXCH === "undefined" || !EXCH) return null;
for (i = 0; i < EXCH.length; i++) { if (EXCH[i].m === m.c) { ex = EXCH[i]; break; } }
if (!ex) return null;
var st = exState(ex, gNow);
return { open: st.open, closeIn: st.open && st.cur ? st.cur[1] - st.mins : null, openIn: st.open ? null : exMinsToOpen(ex, gNow) };
}
var gIdx = {};
list.forEach(function (m, i) { gIdx[m.c] = i; });
list = list.slice().sort(function (a, b) {
var fa = (state.favOnly || !state.fav.length) ? 0 : (isFav(a.c) ? 0 : 1);
var fb = (state.favOnly || !state.fav.length) ? 0 : (isFav(b.c) ? 0 : 1);
if (fa !== fb) return fa - fb;
var sa = gState(a), sb = gState(b);
if (!sa && !sb) return gIdx[a.c] - gIdx[b.c];
if (!sa) return 1;
if (!sb) return -1;
if (sa.open !== sb.open) return sa.open ? -1 : 1;
if (sa.open) return (sa.closeIn == null ? 1e9 : sa.closeIn) - (sb.closeIn == null ? 1e9 : sb.closeIn);
return (sa.openIn == null ? 1e9 : sa.openIn) - (sb.openIn == null ? 1e9 : sb.openIn);
});
if (!list.length) {
var mq = (state.q || "").trim();
var mmsg;
if (state.favOnly && !state.fav.length) mmsg = 'مفيش أسواق في متابعتك لسه — دوّر على السوق اللي يهمك ودوس النجمة \u2606 جنبه. <button type="button" class="newsclear" data-mktclear="all">اعرض كل الأسواق</button>';
else if (state.openOnly) mmsg = 'مفيش سوق مفتوح دلوقتي من الـ' + EXCH.length + ' بورصة اللي بنعرف مواعيدها — الأسواق التانية مالهاش حالة عندنا. <button type="button" class="newsclear" data-mktclear="filters">شيل الفلاتر</button>';
else if (mq) mmsg = 'مفيش سوق مطابق للبحث «' + esc(mq) + '» — جرّب اسم الدولة أو الكود (EG). <button type="button" class="newsclear" data-mktclear="q">امسح البحث</button>';
else mmsg = 'مفيش سوق مطابق للفلاتر الحالية. <button type="button" class="newsclear" data-mktclear="filters">شيل الفلاتر</button>';
$("mktGrid").innerHTML = '<p class="note">' + mmsg + '</p>';
updFavUI();
return;
}
$("mktGrid").innerHTML = list.map(function (m) {
var idx = (m.i || [])[0] || null;
return '<div class="mcard" role="button" tabindex="0" data-c="' + m.c + '">' +
'<div class="row1"><span class="flag" aria-hidden="true">' + flag(m.c) + '</span><span class="cname">' + esc(m.n) + "</span>" +
'<button class="fav" type="button" data-fav="' + esc(m.c) + '" aria-pressed="' + (isFav(m.c) ? "true" : "false") + '" aria-label="' + (isFav(m.c) ? "شيل من متابعتك" : "ضيف لمتابعتك") + '"><span class="favic">' + (isFav(m.c) ? "\u2605" : "\u2606") + "</span></button></div>" +
'<div class="ex">' + esc(m.ex) + (idx ? " • " + esc(idx[1]) : "") + (function () {
/* ساعات الجلسة بتوقيت السوق نفسه — عشان الحالة والعدّاد يبقوا مكتوب جنبهم مصدرهم */
try {
var ex2 = null;
if (typeof EXCH !== "undefined" && EXCH) { for (var i2 = 0; i2 < EXCH.length; i2++) { if (EXCH[i2].m === m.c) { ex2 = EXCH[i2]; break; } } }
if (!ex2) return "";
var hhmm2 = function (a) { return (a[0] < 10 ? "0" : "") + a[0] + ":" + (a[1] < 10 ? "0" : "") + a[1]; };
var openT = hhmm2(ex2.o), closeT = hhmm2(ex2.c);
var txt = " · " + openT + "–" + closeT + " بتوقيت " + ex2.city;
return '<span style="color:#8ba0bd">' + esc(txt) + "</span>";
} catch (e) { return ""; }
})() + "</div>" +
/* سطر حالة السوق: مفتوح/مقفول + العدّاد، محسوب من مواعيد البورصة المعلنة عندنا */
(function () {
var ex = null;
if (typeof EXCH === "undefined" || !EXCH) return '<div class="stx unknown"><i class="dot" aria-hidden="true"></i><span>مواعيد السوق مش متأكدة عندنا</span></div>';
for (var i = 0; i < EXCH.length; i++) { if (EXCH[i].m === m.c) { ex = EXCH[i]; break; } }
if (!ex) return '<div class="stx unknown"><i class="dot" aria-hidden="true"></i><span>مواعيد السوق مش متأكدة عندنا</span></div>';
var stt = exState(ex, new Date());
var lab;
if (stt.open) {
lab = "مفتوح الآن" + (stt.cur ? " · يقفل بعد " + exDur(stt.cur[1] - stt.mins) : "");
return '<div class="stx open"><i class="dot" aria-hidden="true"></i><span>' + lab + "</span></div>";
}
var mo = exMinsToOpen(ex, new Date());
lab = "مقفول" + (mo != null && mo > 0 ? " · يفتح بعد " + exDur(mo) : "");
return '<div class="stx closed"><i class="dot" aria-hidden="true"></i><span>' + lab + "</span></div>";
})() +
'<div class="meta"><span class="tag cur">' + esc(m.cur) + "</span>" +
'<span class="tag idx">' + ((m.s || []).length ? (m.s.length + " سهم مسجّل") : "بدون أسهم مسجّلة") + "</span>" +
'<span class="tag ' + (m.qw === 0 ? "lnk" : "px") + '">' + (m.qw === 0 ? "لينكات فقط" : "الأسعار متاحة") + "</span></div>" +
(m.o ? '<a class="exlink" href="' + esc(m.o) + '" target="_blank" rel="noopener" style="font-size:12px;color:#7fe3f0">الموقع الرسمي ↗</a>' : "") +
"</div>";
}).join("");
Array.prototype.forEach.call($("mktGrid").querySelectorAll(".mcard"), function (b) {
b.addEventListener("click", function (e) {
if (e.target && e.target.tagName === "A") return;
if (e.target && e.target.closest && e.target.closest("[data-fav]")) return;
detail(b.getAttribute("data-c"));
});
b.addEventListener("keydown", function (e) {
if (e.target !== b) return;
if (e.key === "Enter" || e.key === " ") detail(b.getAttribute("data-c"));
});
});
updFavUI();
}
$("mktSearch").addEventListener("input", function (e) { state.q = e.target.value; grid(); });
document.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-mktclear]") : null;
if (!b) return;
e.preventDefault();
var what = b.getAttribute("data-mktclear");
var si = $("mktSearch");
if (what === "all") { state.favOnly = false; }
else if (what === "q") { state.q = ""; if (si) { si.value = ""; try { si.focus(); } catch (x) {} } }
else {
state.favOnly = false; state.px = false; state.openOnly = false; state.region = "all"; state.q = "";
if (si) si.value = "";
applyPxUI(); chips(); savePrefs();
}
updFavUI(); grid();
});
$("favToggle").addEventListener("click", function () {
state.favOnly = !state.favOnly;
updFavUI();
grid();
});
var openToggle = $("openToggle");
function applyOpenUI() {
if (!openToggle) return;
openToggle.setAttribute("aria-pressed", state.openOnly ? "true" : "false");
openToggle.classList.toggle("on", !!state.openOnly);
openToggle.textContent = (state.openOnly ? "مفتوح الآن ✓ (" : "مفتوح الآن (") + openNowCount() + " من " + ((typeof EXCH !== "undefined" && EXCH) ? EXCH.length : 19) + ")";
}
if (openToggle) {
applyOpenUI();
openToggle.addEventListener("click", function () {
state.openOnly = !state.openOnly;
applyOpenUI();
grid();
});
}
$("pxToggle").addEventListener("click", function () {
state.px = !state.px;
applyPxUI();
savePrefs();
grid();
});
/* ---------- detail ---------- */
var lastDetail = null;
/* حالة التداول على صفحة السوق — نفس الحساب اللي في الخريطة والدليل، عشان الأرقام تتفق */
/* وقت الفتح/القفل بالساعة والتاريخ بتوقيت جهاز الزائر — عشان الرقم «بعد كام ساعة» يبقى له معنى */
function exWhen(mins) {
try {
var d = new Date(Date.now() + mins * 60000);
var wd = d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long" });
var hm = d.toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit", hour12: false });
return wd + " " + hm;
} catch (e) { return ""; }
}
/* صيغة قصيرة للكروت: «يفتح الأحد 10:00» أو «يقفل النهاردة 16:30» بتوقيت الزائر */
function exWhenShort(mins) {
try {
var d = new Date(Date.now() + mins * 60000);
var same = d.toDateString() === new Date().toDateString();
var hm = d.toLocaleTimeString("ar-EG-u-nu-latn", { hour: "2-digit", minute: "2-digit", hour12: false });
if (same) return "النهاردة " + hm;
var wd = d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long" });
return wd + " " + hm;
} catch (e) { return ""; }
}
function exBadge(code) {
var _wrap = function (html) { return '<span id="exBadgeLive" data-ex="' + code + '" style="display:block;margin-top:6px;line-height:1.9;overflow-wrap:anywhere">' + html + '</span>'; };
try {
var ex = null, k;
var noHours = ' <small style="color:#7f93b0;font-size:11.5px">مواعيد التداول الرسمية للبورصة دي مش متأكدة عندنا، فمش بنعرض حالة «مفتوح/مقفول» — المواعيد على موقع البورصة الرسمي.</small>';
if (typeof EXCH === "undefined" || !EXCH) return _wrap(noHours);
for (k = 0; k < EXCH.length; k++) { if (EXCH[k].m === code) { ex = EXCH[k]; break; } }
if (!ex) return _wrap(noHours);
var now = new Date();
var st = exState(ex, now);
var left = (st.open && st.cur) ? st.cur[1] - st.mins : null;
var nxt = st.open ? null : exMinsToOpen(ex, now);
return _wrap(' <span class="tag" style="background:' + (st.open ? "rgba(75,227,164,.18);color:#4be3a4" : "rgba(255,255,255,.06);color:#9fb3cc") + '">' +
(st.open ? "مفتوح الآن" : "مقفول") + "</span>" +
(st.open && left != null ? ' <small style="color:#7f93b0;font-size:11.5px">يقفل بعد ' + exDur(left) + " — " + exWhen(left) + " عندك</small>" :
(nxt != null ? ' <small style="color:#7f93b0;font-size:11.5px">يفتح بعد ' + exDur(nxt) + " — " + exWhen(nxt) + " عندك</small>" : "")) +
' <small style="display:block;color:#7f93b0;font-size:11.5px;margin-top:2px">بتوقيت مصر: ' + st.ranges + "</small>");
} catch (e) { return ""; }
}
function detail(code) {
var m = MK.filter(function (x) { return x.c === code; })[0];
if (!m) return;
pushRecent(code);
var idxList = m.i || [], stk = m.s || [];
var ci = MK.map(function (x) { return x.c; }).indexOf(m.c);
var prevM = MK[(ci - 1 + MK.length) % MK.length], nextM = MK[(ci + 1) % MK.length];
$("dHead").innerHTML =
'<div><h2><span aria-hidden="true">' + flag(m.c) + "</span> " + esc(m.n) + "</h2>" +
'<div class="sub">' + esc(m.ex) + " • العملة: " + esc(m.cur) + " (" + esc(CURNAME[m.cur] || m.cur) + ")" +
(idxList.length ? " • المؤشر: " + esc(idxList.map(function (x) { return x[1]; }).join(" / ")) : "") +
exBadge(m.c) + "</div></div>" +
'<div class="dnav">' +
'<button class="back" type="button" data-goto="' + esc(prevM.c) + '" aria-label="السوق السابق: ' + esc(prevM.n) + '">‹ ' + esc(prevM.n) + "</button>" +
'<button class="back" type="button" data-goto="' + esc(nextM.c) + '" aria-label="السوق التالي: ' + esc(nextM.n) + '">' + esc(nextM.n) + " ›</button>" +
'<button class="back" id="backBtn" type="button">رجوع للأسواق</button>' +
'<button class="back favbtn" type="button" data-fav="' + esc(m.c) + '" aria-pressed="' + (isFav(m.c) ? "true" : "false") + '"><span class="favic">' + (isFav(m.c) ? "\u2605" : "\u2606") + '</span> <span class="favtxt">' + (isFav(m.c) ? "متابَع" : "متابعة") + "</span></button>" +
'<button class="shbtn" type="button" data-share="' + esc(m.c) + '" aria-label="شارك صفحة ' + esc(m.n) + '">' +
'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>' +
"<span>شارك</span></button>" +
"</div>";
document.title = "نبض السوق — " + m.n;
if (m.qw === 0) {
var stkLinks = (m.s || []).map(function (x) {
return '<a href="https://www.tradingview.com/symbols/' + esc(x[0].replace(":", "-")) + '/" target="_blank" rel="noopener">' + esc(x[1]) + "</a>";
}).join("");
$("quoteBox").innerHTML = '<div class="tvfail" style="height:auto;min-height:0">' +
"<strong>أسعار السوق ده مش متاحة في ويدجت TradingView</strong>" +
"<p>ويدجت TradingView المجاني مش بيرجّع أسعار " + esc(m.ex) + ". بدل ما نعرض جدول فاضي، اللينك الرسمي للبورصة تحت، وأسماء أهم الأسهم بتفتح صفحتها على TradingView.</p>" +
(m.o ? '<a href="' + esc(m.o) + '" target="_blank" rel="noopener">الموقع الرسمي للبورصة ↗</a>' : "") +
(stkLinks ? '<div class="symlinks">' + stkLinks + "</div>" : "") +
"</div>";
$("qSrc").textContent = "لينكات مباشرة";
$("qNote").innerHTML = "مفيش أرقام من عندنا لهذا السوق: الأسعار بتتأكد من البورصة الرسمية أو من صفحة السهم على TradingView.";
} else {
$("quoteBox").innerHTML = '<div class="tvwrap" id="mktWidget"></div>';
var wtab = [{ title: m.n, originalTitle: m.n, symbols: (function () {
var arr = [];
if (m.wIdx !== 0) (m.i || []).forEach(function (x) { arr.push({ s: x[0], d: x[1] }); });
(m.s || []).slice(0, 10).forEach(function (x) { arr.push({ s: x[0], d: x[1] }); });
return arr;
})() }];
tvWidget($("mktWidget"), "market-overview", {
colorTheme: "dark", dateRange: "1D", showChart: false, locale: "ar_AE",
width: "100%", height: "100%", isTransparent: true, showSymbolLogo: true,
showFloatingTooltip: true, tabs: wtab
}, 460, { title: "أسعار السوق مش ظاهرة", body: "الجدول ده ويدجت من TradingView. لو شبكتك منعته، افتح البورصة الرسمية أو TradingView مباشرة.", href: m.o || "https://www.tradingview.com/markets/", label: m.o ? "الموقع الرسمي للبورصة" : "TradingView" });
$("qSrc").textContent = "ويدجت TradingView";
$("qNote").innerHTML = "الأرقام جوه ويدجت TradingView الرسمي، وهي طريقة العرض المسموح بها. " +
((m.s || []).length ? (m.s.length + " سهم مسجّل لهذا السوق في الويدجت") : "مفيش أسهم مسجّلة لهذا السوق") +
". السعر الرسمي والتنفيذ من البورصة عن طريق اللينك اللي جانبها.";
}
(function () {
var box = $("symList"); if (!box) return;
var rows = [];
(m.i || []).forEach(function (x) { rows.push({ s: x[0], n: x[1], idx: true }); });
(m.s || []).forEach(function (x) { rows.push({ s: x[0], n: x[1], idx: false }); });
box.innerHTML = rows.length ? rows.map(function (r) {
return '<a class="symrow" href="' + esc(tvSymUrl(r.s)) + '" target="_blank" rel="noopener">' +
'<span class="symname">' + esc(r.n) + (r.idx ? ' <span class="tag idx" style="margin-inline-start:6px">مؤشر</span>' : "") + "</span>" +
'<span class="symcode" dir="ltr">' + esc(r.s) + " ↗</span></a>";
}).join("") : '<p class="note">مفيش أسهم مسجّلة لهذا السوق. اللينك الرسمي للبورصة فوق.</p>';
})();
var sib = MK.filter(function (x) { return x.r === m.r && x.c !== m.c; }).slice(0, 8);
var sc = $("sibChips"), sr = $("sibRegion");
if (sc) {
sc.innerHTML = sib.length ? sib.map(function (x) {
return '<button type="button" data-goto="' + esc(x.c) + '">' + flag(x.c) + " " + esc(x.n) + "</button>";
}).join("") : '<p class="note" style="margin:0">مفيش أسواق تانية مسجّلة في نفس المنطقة.</p>';
}
if (sr) sr.textContent = REG[m.r] || "";
$("officialBox").innerHTML = m.o
? '<p class="read" style="margin:0 0 10px">السعر الرسمي والتنفيذ من البورصة. اللينك الرسمي تحت' + (m.d && m.d.length ? "، وفيه صفحات مباشرة للأسعار والإفصاحات:" : ":") + "</p>" +
'<div class="mrow"><span class="k">الموقع الرسمي</span><span class="v"><a href="' + esc(m.o) + '" target="_blank" rel="noopener">' + esc(m.ex) + "</a></span></div>" +
(m.d && m.d.length ? '<div class="macro" style="margin-top:10px">' + m.d.map(function (u, i) {
return '<div class="mrow"><span class="k"><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc((m.dn && m.dn[i]) || u) + '</a></span><span class="v flat" style="font-size:12px">صفحة مباشرة</span></div>';
}).join("") + "</div>" : "") +
'<p class="note" style="margin-top:10px">' + (m.b ? "ده النطاق الرسمي للبورصة، لكن الموقع رفض طلبنا الآلي وقت الفحص." : "اللينك فتحناه وقت النشر.") + "</p>"
: '<p class="note">مفيش لينك رسمي متحقق لهذا السوق.</p>';
$("readBox").innerHTML =
"<p>القراءة دي تعليمية عشان تفهم السياق، مش عشان نقولك تشتري أو تبيع:</p>" +
"<ul>" +
"<li><strong>السعر اللي بتشوفه مش سعر تنفيذ:</strong> لو السوق متأخر 15 دقيقة، السعر الحقيقي ممكن يكون اتحرك. القرار والتنفيذ من البورصة أو وسيط مرخّص.</li>" +
"<li><strong>الاتجاه:</strong> قارن السعر بمتوسط 50 و200 يوم على رسم البورصة. فوق المتوسطين = اتجاه صاعد، تحتهم = هابط.</li>" +
"<li><strong>التغيّر اليومي:</strong> النسبة اللي جنب السعر هي تغيّر اليوم، ومش مؤشر على اتجاه طويل.</li>" +
"<li><strong>السيولة:</strong> الأسواق الصغيرة بتتحرك بعنف على طلبات قليلة، وده مخاطرة مش ظاهرة في رقم السعر.</li>" +
"<li><strong>السياق الاقتصادي:</strong> التضخم ونمو الناتج المحلي من البنك الدولي لأحدث سنة متاحة، أرقام سنوية مش لحظية.</li>" +
"</ul>" +
'<p class="note" style="margin-top:10px">مفيش سيناريوهات مرقّمة ولا نسب احتمال من عندنا.</p>';
$("srcRow").innerHTML = '<span>الأسعار:</span> <a href="https://www.tradingview.com/" target="_blank" rel="noopener">ويدجت TradingView</a>' +
(m.o ? '<span>• <a href="' + esc(m.o) + '" target="_blank" rel="noopener">البورصة الرسمية</a></span>' : "") +
'<span>• الاقتصاد الكلي: البنك الدولي (' + esc(m.wb) + ")</span>";
show("country");
lastDetail = code;
if (location.hash !== "#m/" + code) location.hash = "m/" + code;
$("backBtn").addEventListener("click", function () { lastDetail = null; show("markets"); if (location.hash) location.hash = "markets"; });
Array.prototype.forEach.call($("dHead").querySelectorAll("[data-goto]"), function (b) {
b.addEventListener("click", function () { detail(b.getAttribute("data-goto")); });
});
renderMacro(m);
}
/* ---------- macro ---------- */
var WB = [
["NY.GDP.MKTP.KD.ZG", "نمو الناتج المحلي (سنوي)", "%"],
["FP.CPI.TOTL.ZG", "التضخم (سنوي)", "%"],
["CM.MKT.LCAP.GD.ZS", "القيمة السوقية للشركات المدرجة", "% من الناتج"],
["CM.MKT.LDOM.NO", "عدد الشركات المدرجة", ""]
];
function wbGet(iso, ind) {
var u = "https://api.worldbank.org/v2/country/" + iso + "/indicator/" + ind + "?format=json&mrnev=1";
var ctrl = window.AbortController ? new AbortController() : null;
var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
var opt = { headers: { accept: "application/json" } };
if (ctrl) opt.signal = ctrl.signal;
return fetch(u, opt).then(function (r) { return r.json(); }).then(function (j) {
clearTimeout(timer);
if (!Array.isArray(j) || !j[1] || !j[1].length) return null;
return { v: j[1][0].value, y: j[1][0].date };
}).catch(function () { clearTimeout(timer); return null; });
}
function renderMacro(m) {
var box = $("macro");
box.innerHTML = '<div class="mrow"><span class="k">جارٍ التحميل…</span></div>';
$("macroNote").textContent = "المصدر: البنك الدولي — أحدث سنة متاحة لكل مؤشر، وقد تكون متأخرة سنة أو أكثر. سياق اقتصادي مش سعر.";
Promise.all(WB.map(function (w) { return wbGet(m.wb, w[0]); })).then(function (res) {
if (res.every(function (x) { return !x || x.v == null; })) {
box.innerHTML = '<div class="mrow"><span class="k">بيانات البنك الدولي غير متاحة لهذا السوق الآن</span></div>';
return;
}
var rows = WB.map(function (w, i) {
var r = res[i];
if (!r || r.v == null) return "";
var k = "flat";
if (w[2] === "%" && w[0] !== "CM.MKT.LCAP.GD.ZS") k = r.v > 0 ? "up" : "down";
var isPct = (w[2] || "").charAt(0) === "%";
var dg = isPct ? (Math.abs(r.v) < 10 ? 2 : 1) : 0;
var txt = Number(r.v).toLocaleString("en-US", { minimumFractionDigits: dg, maximumFractionDigits: dg }) + (w[2] ? " " + w[2] : "");
return '<div class="mrow"><span class="k">' + w[1] + '</span><span class="v ' + k + '">' + txt + '<span class="y">(' + esc(r.y) + ")</span></span></div>";
}).join("");
box.innerHTML = rows + (rows ? '<p class="note" style="margin-top:10px">المؤشرات اللي ملهاش رقم في البنك الدولي مش معروضة هنا بدل ما تتحط «غير متاح».</p>' : '<div class="mrow"><span class="k">بيانات البنك الدولي غير متاحة لهذا السوق الآن</span></div>');
});
}
/* ---------- news + about ---------- */
var FEEDS = [
{ g: "عربي", name: "BBC عربي (عام)", n: 5, url: "https://feeds.bbci.co.uk/arabic/rss.xml" },
{ g: "عربي", name: "الجزيرة (عام)", n: 5, url: "https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9" },
{ g: "إنجليزي", m: 1, name: "CNBC Economy", n: 4, url: "https://www.cnbc.com/id/20910258/device/rss/rss.html" },
{ g: "إنجليزي", m: 1, name: "Sky News Business", n: 4, url: "https://feeds.skynews.com/feeds/rss/business.xml" },
{ g: "إنجليزي", m: 1, name: "WSJ Markets", n: 4, url: "https://feeds.a.dj.com/rss/RSSMarketsMain.xml" },
{ g: "إنجليزي", m: 1, name: "Investing.com", n: 4, url: "https://www.investing.com/rss/news_25.rss" },
{ g: "إنجليزي", name: "Arab News", n: 4, url: "https://www.arabnews.com/rss.xml" },
{ g: "إنجليزي", m: 1, name: "CoinDesk (عملات رقمية)", n: 4, url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
{ g: "إنجليزي", m: 1, name: "Cointelegraph (عملات رقمية)", n: 4, url: "https://cointelegraph.com/rss" }
];
function arAgoCount(n, one, two, few, many) {
if (n === 1) return one;
if (n === 2) return two;
if (n <= 10) return n + " " + few;
return n + " " + many;
}
function relTime(pub) {
var t = typeof pub === "number" ? pub : Date.parse(pub);
if (!t) return "";
var d = Math.round((Date.now() - t) / 60000);
if (d < 1) return "الآن";
if (d < 60) return "قبل " + arAgoCount(d, "دقيقة", "دقيقتين", "دقائق", "دقيقة");
var h = Math.round(d / 60);
if (h < 24) return "قبل " + arAgoCount(h, "ساعة", "ساعتين", "ساعات", "ساعة");
return "قبل " + arAgoCount(Math.round(h / 24), "يوم", "يومين", "أيام", "يوم");
}
function newsWhenTick() {
var els = document.querySelectorAll("#newsList .nw-when");
for (var i = 0; i < els.length; i++) {
var v = parseInt(els[i].getAttribute("data-when"), 10);
if (!v) continue;
var str = relTime(v);
if (str && els[i].textContent !== str) els[i].textContent = str;
}
}
setInterval(newsWhenTick, 60000);
var NEWS_STAMP_AT = 0, NEWS_STAMP_OK = -1, NEWS_STAMP_TOTAL = 0;
function arAgo(mins) {
if (mins < 1) return "";
if (mins < 60) return "من " + arAgoCount(mins, "دقيقة", "دقيقتين", "دقائق", "دقيقة");
var h = Math.floor(mins / 60);
if (h < 24) return "من " + arAgoCount(h, "ساعة", "ساعتين", "ساعات", "ساعة");
return "من " + arAgoCount(Math.floor(h / 24), "يوم", "يومين", "أيام", "يوم");
}
function newsStampTick() {
var el = $("newsStamp"); if (!el) return;
if (!NEWS_STAMP_AT) return;
var t = new Date(NEWS_STAMP_AT).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
var ago = arAgo(Math.floor((Date.now() - NEWS_STAMP_AT) / 60000));
var tail = ago ? " · " + ago : "";
if (NEWS_STAMP_OK === 0) { el.textContent = "مفيش أخبار — آخر محاولة " + t + tail; return; }
el.textContent = "آخر تحميل " + t + tail + " — " + NEWS_STAMP_OK + " من " + NEWS_STAMP_TOTAL + " مصادر";
}
setInterval(newsStampTick, 30000);
var NEWSCOIN_KEY = "nabd.news.coin.v1";
var newsCoinOnly = (function () { try { return localStorage.getItem(NEWSCOIN_KEY) === "1"; } catch (e) { return false; } })();
function watchedIds() {
try { var a = JSON.parse(localStorage.getItem("nabd.watch.v1") || "[]"); return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; } catch (e) { return []; }
}
function watchedTerms() {
var ids = watchedIds(); if (!ids.length) return [];
var meta = {}; try { meta = (window.__coinMeta && window.__coinMeta()) || {}; } catch (e) {}
var out = [];
ids.forEach(function (id) {
var m = meta[id] || {};
if (m.ar) out.push({ t: normAr(m.ar), ar: true });
if (m.en && String(m.en).length >= 3) out.push({ t: String(m.en).toLowerCase(), ar: false });
if (m.sym && String(m.sym).length >= 3) out.push({ t: String(m.sym).toLowerCase(), ar: false });
if (!m.en) out.push({ t: String(id).replace(/-/g, " ").toLowerCase(), ar: false });
});
return out;
}
function coinHit(title) {
var terms = watchedTerms(); if (!terms.length) return false;
var nt = normAr(title), lt = String(title || "").toLowerCase(), i;
for (i = 0; i < terms.length; i++) {
var tm = terms[i];
if (tm.ar) { if (nt.indexOf(tm.t) >= 0) return true; continue; }
var esc2 = tm.t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
if (new RegExp("(^|[^a-z0-9])" + esc2 + "([^a-z0-9]|$)").test(lt)) return true;
}
return false;
}
var NEWS_FILTERS_KEY = "nabd.news.filtersopen.v1";
var newsFiltersOpen = (function () { try { return localStorage.getItem(NEWS_FILTERS_KEY) === "1"; } catch (e) { return false; } })();
function newsFilterSync() {
var t = $("newsFilterToggle"), f = $("newsFilters");
if (!t || !f) return;
f.classList.toggle("open", newsFiltersOpen);
t.setAttribute("aria-expanded", String(newsFiltersOpen));
var parts = [];
if (newsSrc) parts.push(newsSrc);
var _age = (typeof newsAge === "number") ? newsAge : 0;
if (_age > 0) parts.push(_age === 3600000 ? "آخر ساعة" : (_age === 21600000 ? "آخر 6 ساعات" : "آخر 24 ساعة"));
if (newsCoinOnly) parts.push("عملاتي");
var lbl = newsFiltersOpen ? "إخفاء الفلاتر" : (parts.length ? "فلتر: " + parts.join(" · ") : "فلتر المصادر والأقسام");
t.textContent = lbl + (newsFiltersOpen ? " \u25b4" : " \u25be");
}
(function () {
var t = $("newsFilterToggle");
if (!t) return;
t.addEventListener("click", function () {
newsFiltersOpen = !newsFiltersOpen;
try { localStorage.setItem(NEWS_FILTERS_KEY, newsFiltersOpen ? "1" : "0"); } catch (e) {}
newsFilterSync();
});
})();
var NEWSAGE_KEY = "nabd.newsage.v1", newsAge = (function () { try { var v = parseInt(localStorage.getItem("nabd.newsage.v1"), 10); return (v === 3600000 || v === 21600000 || v === 86400000) ? v : 0; } catch (e) { return 0; } })();
var NEWS = null, NEWS_FAIL = [], newsLang = (function () { try { var v = localStorage.getItem("nabd.newslang.v1"); return (v === "عربي" || v === "إنجليزي" || v === "all") ? v : "all"; } catch (e) { return "all"; } })(), newsSrc = "", newsBusy = false, newsQ = "";
var NEWSSRC_KEY = "nabd.newssrc.v1";
function newsSrcFavs() {
try { var v = JSON.parse(localStorage.getItem(NEWSSRC_KEY) || "[]"); return Array.isArray(v) ? v : []; }
catch (e) { return []; }
}
function newsSrcFavToggle(name) {
var l = newsSrcFavs(), i = l.indexOf(name);
if (i >= 0) { l.splice(i, 1); say("اتشال من متابعتك"); } else { l.push(name); say("اتضاف لمتابعتك"); }
try { localStorage.setItem(NEWSSRC_KEY, JSON.stringify(l)); } catch (e) {}
newsChips();
}
function normAr(t) {
return String(t || "").toLowerCase()
.replace(/[\u064B-\u0652\u0670]/g, "")
.replace(/[\u0623\u0625\u0622]/g, "\u0627")
.replace(/\u0649/g, "\u064a")
.replace(/\u0629/g, "\u0647")
.replace(/\u0640/g, "")
.trim();
}
function newsChips() {
var box = $("newsChips"); if (!box) return;
var cnt = { "عربي": 0, "إنجليزي": 0 };
if (NEWS) NEWS.forEach(function (g) { if (cnt[g.f.g] !== undefined) cnt[g.f.g] += g.items.length; });
var total = cnt["عربي"] + cnt["إنجليزي"];
var opts = [["all", "الكل", total], ["عربي", "عربي", cnt["عربي"]], ["إنجليزي", "إنجليزي", cnt["إنجليزي"]]];
box.innerHTML = opts.map(function (o) {
return '<button type="button" data-lang="' + o[0] + '" aria-pressed="' + (newsLang === o[0]) + '">' + o[1] + (NEWS ? " (" + o[2] + ")" : "") + "</button>";
}).join("");
Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
b.addEventListener("click", function () { newsLang = b.getAttribute("data-lang"); try { localStorage.setItem("nabd.newslang.v1", newsLang); } catch (e) {} renderNewsList(); });
});
box.insertAdjacentHTML("beforeend", '<span class="newschips-sep" aria-hidden="true"></span>' + [[0, "كل الأوقات"], [3600000, "آخر ساعة"], [21600000, "آخر 6 ساعات"], [86400000, "آخر 24 ساعة"]].map(function (o) {
return '<button type="button" data-age="' + o[0] + '" aria-pressed="' + (newsAge === o[0]) + '">' + o[1] + "</button>";
}).join(""));
Array.prototype.forEach.call(box.querySelectorAll("[data-age]"), function (b) {
b.addEventListener("click", function () {
newsAge = parseInt(b.getAttribute("data-age"), 10) || 0;
try { localStorage.setItem(NEWSAGE_KEY, String(newsAge)); } catch (e) {}
say(newsAge ? "بنعرض العناوين اللي اتنشرت في الفترة دي بس" : "بنعرض كل العناوين بغض النظر عن وقتها");
newsChips(); renderNewsList();
});
});
box.insertAdjacentHTML("beforeend", '<button type="button" id="newsCoinChip" aria-pressed="' + (newsCoinOnly ? "true" : "false") + '">' + (newsCoinOnly ? "\u2605 " : "\u2606 ") + "أخبار عملاتي" + (watchedIds().length ? " (" + watchedIds().length + ")" : "") + "</button>");
var ncc = $("newsCoinChip");
if (ncc) ncc.addEventListener("click", function () {
newsCoinOnly = !newsCoinOnly;
try { localStorage.setItem(NEWSCOIN_KEY, newsCoinOnly ? "1" : "0"); } catch (e) {}
say(newsCoinOnly ? "بنعرض العناوين اللي بتخص عملاتك المتابعة" : "بنعرض كل العناوين");
newsChips(); renderNewsList();
});
var sb = $("newsSrcChips");
if (sb) {
var favs = newsSrcFavs();
var feeds = (NEWS || []).map(function (g) { return { k: g.f.name, t: g.f.name, n: g.items.length }; });
feeds.sort(function (a, b) {
var ia = favs.indexOf(a.k), ib = favs.indexOf(b.k);
if (ia < 0 && ib < 0) return 0;
if (ia < 0) return 1;
if (ib < 0) return -1;
return ia - ib;
});
var list = [{ k: "", t: "كل المصادر" }].concat(feeds);
sb.innerHTML = list.map(function (o) {
if (!o.k) return '<button type="button" data-src="" aria-pressed="' + (newsSrc === "") + '">كل المصادر</button>';
var isF = favs.indexOf(o.k) >= 0;
return '<button type="button" data-src="' + esc(o.k) + '" aria-pressed="' + (newsSrc === o.k) + '">' + (isF ? "\u2605 " : "") + esc(o.t) + (o.n ? " (" + o.n + ")" : "") + "</button>";
}).join("");
if (!sb.__bound) {
sb.__bound = 1;
sb.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-src]") : null;
if (!b) return;
newsSrc = b.getAttribute("data-src"); renderNewsList();
});
}
var fb = $("newsFavChips");
if (fb) {
fb.innerHTML = '<span class="fchips-lbl">تابع مصدر:</span>' + feeds.map(function (o) {
var isF = favs.indexOf(o.k) >= 0;
return '<button type="button" class="faved" data-favsrc="' + esc(o.k) + '" aria-pressed="' + isF + '">' + (isF ? "\u2605 " : "\u2606 ") + esc(o.t) + "</button>";
}).join("");
if (!fb.__bound) {
fb.__bound = 1;
fb.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-favsrc]") : null;
if (!b) return;
newsSrcFavToggle(b.getAttribute("data-favsrc"));
});
}
}
}
}
var SENT_POS = ["ارتفاع","صعود","مكاسب","نمو","قفزة","أرباح","تحسن","زيادة","انتعاش","توسع","قياسي","اتفاق","استقرار","دعم","تفاؤل","انخفاض الفائدة","خفض الفائدة","تخفيض الفائدة","تعافي",
"rise","rises","rising","surge","surges","gain","gains","jump","jumps","rally","record high","growth","profit","profits","beat","beats","upgrade","optimistic","boost","rebound","strong","expands","recovery","rate cut","cuts rates","soar","soars"];
var SENT_NEG = ["هبوط","انخفاض","تراجع","خسائر","أزمة","ركود","تضخم","انهيار","تحذير","مخاوف","تقليص","تسريح","عقوبات","حرب","ضعف","رفع الفائدة","ارتفاع الفائدة","تعثر","إفلاس","ديون",
"fall","falls","falling","drop","drops","plunge","plunges","slump","loss","losses","crash","recession","warning","warns","fear","fears","weak","downgrade","layoffs","sanctions","war","default","plummet","tumble","sink","slumps"];
function newsSentiment(title) {
var t = " " + String(title || "").toLowerCase() + " ";
var pos = [], neg = [], i;
for (i = 0; i < SENT_POS.length; i++) if (t.indexOf(SENT_POS[i]) >= 0) pos.push(SENT_POS[i]);
for (i = 0; i < SENT_NEG.length; i++) if (t.indexOf(SENT_NEG[i]) >= 0) neg.push(SENT_NEG[i]);
if (pos.length > neg.length) return { label: "إيجابي", cls: "pos", why: "كلمات: " + pos.slice(0, 2).join("، ") };
if (neg.length > pos.length) return { label: "سلبي", cls: "neg", why: "كلمات: " + neg.slice(0, 2).join("، ") };
if (pos.length && neg.length) return { label: "محايد", cls: "neu", why: "كلمات متعارضة: " + pos[0] + " / " + neg[0] };
return { label: "محايد", cls: "neu", why: "", none: true };
}
var NEWSSEEN_KEY = "nabd.news.seen.v1";
function newsSeenGet() { try { return parseInt(localStorage.getItem(NEWSSEEN_KEY) || "0", 10) || 0; } catch (e) { return 0; } }
function newsSeenSet(t) { try { localStorage.setItem(NEWSSEEN_KEY, String(t)); } catch (e) {} }
var newsSeenMem = null;
function newsAbsTime(pts) {
if (!pts) return "";
try {
var d = new Date(pts);
return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }) + " " +
d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
} catch (e) { return ""; }
}
function renderNewsList() {
var box = $("newsList"); if (!box) return;
newsChips();
try { newsFilterSync(); } catch (e) {}
if (newsSeenMem == null) newsSeenMem = newsSeenGet();
var newsSeen = newsSeenMem;
if (!NEWS) return;
var colsM = { "عربي": [], "إنجليزي": [] }, colsG = { "عربي": [], "إنجليزي": [] };
var groups = NEWS.filter(function (g) { return !newsSrc || g.f.name === newsSrc; });
if (!groups.length) {
box.innerHTML = '<p class="note">مفيش عناوين من المصدر ده دلوقتي. جرّب «كل المصادر» أو دوس «تحديث العناوين».</p>';
return;
}
groups.forEach(function (g) {
var nq = normAr(newsQ);
var items = g.items.map(function (it) {
var link = it.link || "";
var safe = /^https?:\/\//i.test(link) ? link : "";
var title = String(it.title || "").replace(/<[^>]*>/g, "");
if (!safe || !title) return null;
if (nq && normAr(title).indexOf(nq) < 0 && normAr(g.f.name).indexOf(nq) < 0) return null;
if (newsCoinOnly && !coinHit(title)) return null;
var pts = it.pubDate ? new Date(it.pubDate).getTime() : 0;
if (newsAge > 0 && pts && (Date.now() - pts) > newsAge) return null;
return { url: safe, title: title, pts: pts, pub: it.pubDate || "", when: relTime(it.pubDate), sent: (g.f && g.f.m) ? newsSentiment(title) : { label: "", cls: "", why: "", none: true }, fresh: !!(newsSeen && pts && pts > newsSeen) };
}).filter(Boolean);
if (items.length) (g.f && g.f.m ? colsM : colsG)[g.f.g].push({ name: g.f.name, items: items });
});
function colHTML(groups, cap) {
var out = "", used = 0;
groups.forEach(function (grp) {
if (used >= cap) return;
var room = cap - used;
var list = grp.items.slice(0, room);
used += list.length;
out += '<div class="newscol"><h4>' + esc(grp.name) + "</h4>" + list.map(function (it) {
return '<div class="newsitem"><a href="' + esc(it.url) + '" target="_blank" rel="noopener">' + (it.fresh ? '<span class="nw-new">جديد</span> ' : "") + esc(it.title) + "</a>" +
'<div class="newsmeta">' + (it.sent.none ? "" : '<span class="sent ' + it.sent.cls + '" title="تصنيف بكلمات العنوان — مش إشارة سوق ولا توصية بشراء أو بيع">' + it.sent.label + '</span> <span class="sentwhy">' + esc(it.sent.why) + "</span> ") + esc(grp.name) + " • " + '<span class="nw-when" data-when="' + it.pts + '"' + (it.pub ? ' title="نُشر: ' + esc(fxWhenLabel(it.pub)) + '"' : "") + '>' + esc(it.when) + "</span>" + (newsAbsTime(it.pts) ? ' <span class="nw-abs">' + esc(newsAbsTime(it.pts)) + "</span>" : "") +
' <button class="newsshare" type="button" data-u="' + esc(it.url) + '" data-t="' + esc(it.title) + '">شارك</button></div></div>';
}).join("") + "</div>";
});
return out;
}
(function () {
var el = $("newsQCount"); if (!el) return;
if (!normAr(newsQ)) { el.textContent = ""; return; }
var shown = 0, all = 0;
NEWS.forEach(function (g) {
g.items.forEach(function (it) {
var lk = it.link || "", tt = String(it.title || "").replace(/<[^>]*>/g, "");
if (!/^https?:\/\//i.test(lk) || !tt) return;
if (newsCoinOnly && !coinHit(tt)) return;
all++;
});
});
cols["عربي"].concat(cols["إنجليزي"]).forEach(function (g) { shown += g.items.length; });
el.textContent = shown + " عنوان مطابق من " + all;
})();
var _ageLbl = newsAge === 3600000 ? "آخر ساعة" : (newsAge === 21600000 ? "آخر 6 ساعات" : "آخر 24 ساعة");
var _act = [];
if (newsAge > 0) _act.push("الفترة: " + _ageLbl);
if (newsSrc) _act.push("المصدر: " + newsSrc);
if (newsLang !== "all") _act.push("اللغة: " + newsLang);
if (newsCoinOnly) _act.push("عملاتي بس");
if (normAr(newsQ)) _act.push("بحث: «" + esc(newsQ) + "»");
var _clr = (newsAge > 0 ? '<button type="button" id="newsAgeOff" class="newsclear" style="margin-inline-start:6px">كل الأوقات</button>' : "") +
(newsCoinOnly ? '<button type="button" id="newsCoinOff" class="newsclear" style="margin-inline-start:6px">شيل فلتر العملات</button>' : "") +
(normAr(newsQ) ? '<button type="button" id="newsClear" class="newsclear" style="margin-inline-start:6px">امسح البحث</button>' : "");
var empty = (newsCoinOnly && !watchedIds().length)
? '<p class="note">مفيش عملات في متابعتك لسه. علّم ★ على أي عملة من جدول العملات الرقمية أو من تبويب «تنبؤ»، وبعد كده العناوين اللي بتخصها هتظهر هنا. <button type="button" id="newsCoinOff" class="newsclear" style="margin-inline-start:6px">شيل الفلتر</button></p>'
: (_act.length
  ? '<p class="note">مفيش عناوين مطابقة للفلاتر الشغالة (' + esc(_act.join(" · ")) + "). جرّب تشيل واحد منهم، أو دوس «تحديث العناوين» لو العناوين قديمة." + _clr + "</p>"
  : '<p class="note">مفيش عناوين في القسم ده الآن.</p>');
var colEmpty = normAr(newsQ) ? '<p class="note">مفيش عنوان مطابق في القسم ده.</p>' : "";
/* قسمين منفصلين: أخبار السوق فوق، وأخبار عامة تحت. الأخبار العامة بتتكتب في قسمها وما بتختلطش بالسوق. */
function newsSection(colsX, title, sub) {
var a = newsLang === "إنجليزي" ? "" : colHTML(colsX["عربي"], 12);
var e = newsLang === "عربي" ? "" : colHTML(colsX["إنجليزي"], 18);
if (!a && !e) return "";
var head = '<div class="newsec"><h3 style="margin:18px 0 8px;font-size:15px;font-weight:800;color:#eaf2ff">' + title +
(sub ? ' <span style="font-weight:500;font-size:11.5px;color:#8ba0bd">' + sub + "</span>" : "") + "</h3>";
var body;
if (newsLang === "عربي") body = a;
else if (newsLang === "إنجليزي") body = e;
else body = '<div class="newsgrid"><div>' + (a || colEmpty) + "</div><div>" + (e || colEmpty) + "</div></div>";
return head + body + "</div>";
}
if (newsSrc) {
var _srcMarket = NEWS.some(function (g) { return g.f.name === newsSrc && g.f.m; });
var one = _srcMarket ? colsM["عربي"].concat(colsM["إنجليزي"]) : colsG["عربي"].concat(colsG["إنجليزي"]);
box.innerHTML = (one.length ? newsSection(_srcMarket ? colsM : colsG, _srcMarket ? "أخبار السوق" : "أخبار عامة", "مصدر واحد: " + esc(newsSrc)) : "") || empty;
} else {
var _m = newsSection(colsM, "أخبار السوق", "مصادر اقتصادية ورقمية");
var _g = newsSection(colsG, "أخبار عامة", "منفصلة عن أخبار السوق — مش مؤشرات سوق");
if (!_m && !_g) box.innerHTML = empty;
else box.innerHTML = _m + _g;
}
var nao = $("newsAgeOff");
if (nao) nao.addEventListener("click", function () { newsAge = 0; try { localStorage.setItem(NEWSAGE_KEY, "0"); } catch (e) {} newsChips(); renderNewsList(); });
var nco = $("newsCoinOff");
if (nco) nco.addEventListener("click", function () { newsCoinOnly = false; try { localStorage.setItem(NEWSCOIN_KEY, "0"); } catch (e) {} newsChips(); renderNewsList(); });
var ncl = $("newsClear");
if (ncl) ncl.addEventListener("click", function () { var q = $("newsQ"); if (q) { q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); } });
if (NEWS_FAIL.length) box.insertAdjacentHTML("beforeend", '<p class="note" style="margin-top:12px">مصادر مش راجعة دلوقتي: ' + esc(NEWS_FAIL.join("، ")) + ". العناوين اللي فوق من المصادر الباقية، ومفيش عناوين بديلة من عندنا.</p>");
if (newsCoinOnly && watchedIds().length) {
var meta2 = {}; try { meta2 = (window.__coinMeta && window.__coinMeta()) || {}; } catch (e) {}
var nm2 = watchedIds().map(function (id) { var m = meta2[id] || {}; return m.ar || String(id).replace(/-/g, " "); });
box.insertAdjacentHTML("afterbegin", '<p class="note" style="margin:0 0 8px">بتعرض العناوين اللي بتخص: ' + esc(nm2.join("، ")) + ' \u2605</p>');
}
var freshN = 0;
cols["عربي"].concat(cols["إنجليزي"]).forEach(function (grp) { grp.items.forEach(function (it) { if (it.fresh) freshN++; }); });
if (freshN) box.insertAdjacentHTML("afterbegin", '<p class="note" style="margin:0 0 8px">' + freshN + " عنوان جديد من آخر زيارة ليك — عليه علامة «جديد».</p>");
var nv = $("view-news");
if (nv && !nv.hidden) newsSeenSet(Date.now());
}
(function () {
var q = $("newsQ");
if (q) q.addEventListener("input", function () { newsQ = q.value; renderNewsList(); });
document.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest(".newsshare[data-u]") : null;
if (!b) return;
e.preventDefault(); e.stopPropagation();
var url = b.getAttribute("data-u"), title = b.getAttribute("data-t") || document.title;
var done = function () { say("لينك العنوان اتنسخ"); };
if (navigator.share) {
try {
navigator.share({ title: title, text: title, url: url }).catch(function (err) {
if (err && err.name === "AbortError") return;
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { say("مقدرناش ننسخ اللينك"); });
});
return;
} catch (err) { /* fall through */ }
}
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { say("مقدرناش ننسخ اللينك"); });
else say("مقدرناش ننسخ اللينك");
}, true);
})();
var NEWS_SNAP_KEY = "nabd.newssnap.v1";
var newsForce = false;
var NEWS_SAVED_AT = null;
function newsSnapSave(groups) {
try {
var slim = groups.map(function (g) {
return { name: g.f.name, g: g.f.g, items: (g.items || []).slice(0, 12).map(function (it) { return { title: it.title, link: it.link, pubDate: it.pubDate }; }) };
});
localStorage.setItem(NEWS_SNAP_KEY, JSON.stringify({ at: Date.now(), groups: slim }));
} catch (e) {}
}
function newsSnapLoad() {
try {
var o = JSON.parse(localStorage.getItem(NEWS_SNAP_KEY) || "null");
if (!o || !o.at || !o.groups || !o.groups.length) return null;
if (Date.now() - o.at > 6 * 3600 * 1000) return null;
return o;
} catch (e) { return null; }
}
function loadNews() {
var box = $("newsList");
if (!box) return;
if (NEWS) { renderNewsList(); return; }
if (newsBusy) return;
newsBusy = true;
if (!NEWS) {
var nsnap = newsSnapLoad();
if (nsnap) {
NEWS_SAVED_AT = nsnap.at;
NEWS = nsnap.groups.map(function (g) { return { f: { name: g.name, g: g.g || "عربي" }, items: g.items || [] }; });
try { renderNewsList(); } catch (e) {}
var st0 = $("newsStamp");
/* العناوين المحفوظة لو لسه طازة (أقل من 10 دقايق) بنستخدمها من غير ما نطلب من الوسيط تاني،
   عشان الطلبات المتكررة بترجّع 429 والعناوين تفضل قديمة. زرار «تحديث العناوين» بيتخطى الشرط ده. */
var _newsAge = Date.now() - nsnap.at;
if (!newsForce && _newsAge < 10 * 60 * 1000) {
if (st0) st0.textContent = "عناوين محفوظة من " + fxSnapWhen(nsnap.at) + " — حديثة · بتتحدّث لوحدها كل 10 دقايق، أو دوس «تحديث العناوين»";
newsBusy = false;
return;
}
if (st0) st0.textContent = "عناوين محفوظة من " + fxSnapWhen(nsnap.at) + " — بحدّثها دلوقتي";
}
}
if (!NEWS) box.innerHTML = '<p class="note">جارٍ تحميل العناوين…</p>';
newsForce = false;
Promise.all(FEEDS.map(function (f) {
var u = "https://api.rss2json.com/v1/api.json?count=" + (f.n || 5) + "&rss_url=" + encodeURIComponent(f.url);
return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
return { f: f, items: (j && j.items) || [] };
}).catch(function () { return { f: f, items: [] }; });
})).then(function (groups) {
newsBusy = false;
var ok = groups.filter(function (g) { return g.items.length; });
if (!ok.length) {
if (NEWS_SAVED_AT) {
var st1 = $("newsStamp");
if (st1) st1.textContent = "تعذّر التحديث — دي عناوين محفوظة من " + fxSnapWhen(NEWS_SAVED_AT);
return;
}
box.innerHTML = '<p class="note">تعذّر تحميل العناوين من المصادر الآن. جرّب تحديث الصفحة، أو افتح المصادر الرسمية تحت.</p>';
NEWS_STAMP_AT = Date.now(); NEWS_STAMP_OK = 0; NEWS_STAMP_TOTAL = FEEDS.length;
newsStampTick();
return;
}
NEWS = ok;
NEWS_SAVED_AT = null;
newsSnapSave(ok);
try {
window.__newsFor = function (terms, cap) {
if (!NEWS) return null;
var qs = (terms || []).map(function (t) { return normAr(String(t || "")); }).filter(function (t) { return t.length >= 3; });
if (!qs.length) return [];
var out = [], seen = {};
NEWS.forEach(function (g) {
(g.items || []).forEach(function (it) {
var title = String(it.title || "").replace(/<[^>]*>/g, "");
var link = it.link || "";
if (!title || !/^https?:\/\//i.test(link) || seen[link]) return;
var nt = normAr(title);
var hit = false;
for (var i = 0; i < qs.length; i++) { if (nt.indexOf(qs[i]) >= 0) { hit = true; break; } }
if (!hit) return;
seen[link] = 1;
out.push({ title: title, url: link, when: relTime(it.pubDate), src: (g.f && g.f.name) || "" });
});
});
return out.slice(0, cap || 3);
};
} catch (e) {}
NEWS_FAIL = groups.filter(function (g) { return !g.items.length; }).map(function (g) { return g.f.name; });
renderNewsList();
NEWS_STAMP_AT = Date.now(); NEWS_STAMP_OK = ok.length; NEWS_STAMP_TOTAL = FEEDS.length;
newsStampTick();
});
}
window.__newsLoad = loadNews;
function newsRefreshClick() {
if (newsBusy) return;
newsForce = true;
NEWS = null; NEWS_FAIL = [];
var st = $("newsStamp"); if (st) st.textContent = "جارٍ التحديث…";
loadNews();
}
function renderNews() {
loadNews();
var pri = MK.filter(function (m) { return ["EG", "SA", "US"].indexOf(m.c) !== -1; });
$("newsOfficial").innerHTML = pri.map(function (m) {
var links = "";
if (m.d && m.d.length) links = m.d.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc((m.dn && m.dn[i]) || "صفحة مباشرة") + "</a>"; }).join(" • ");
return '<div class="mrow"><span class="k">' + flag(m.c) + " " + esc(m.n) + " — " + esc(m.ex) + "</span><span class=\"v\" style=\"font-size:13px\">" + (links || (m.o ? '<a href="' + esc(m.o) + '" target="_blank" rel="noopener">الموقع الرسمي</a>' : "بدون لينك")) + "</span></div>";
}).join("") + '<p class="note" style="margin-top:10px">الإفصاحات والأخبار الرسمية لكل سوق على الموقع الرسمي للبورصة وجهة التنظيم المحلية.</p>';
}
var _nr = $("newsRefresh");
if (_nr) _nr.addEventListener("click", newsRefreshClick);
var EXCH = [
{ n: "البورصة المصرية", city: "القاهرة", tz: "Africa/Cairo", o: [10, 0], c: [14, 30], d: [0, 1, 2, 3, 4], m: "EG" },
{ n: "تداول السعودية", city: "الرياض", tz: "Asia/Riyadh", o: [10, 0], c: [15, 0], d: [0, 1, 2, 3, 4], m: "SA" },
/* بورصة الكويت: 9:00–13:15 الأحد–الخميس. المصدر: صفحة ساعات التداول على موقع بورصة الكويت
   (boursakuwait.com.kw/en/contact: Trading Hours 9:00 AM – 1:15 PM, Sunday–Thursday)
   وإعلان تمديد جلسة التداول المستمر لتنتهي 13:00 ومزاد الإغلاق لحد 13:15 من 2025/10/12. */
{ n: "بورصة الكويت", city: "الكويت", tz: "Asia/Kuwait", o: [9, 0], c: [13, 15], d: [0, 1, 2, 3, 4], m: "KW" },
/* بورصة إسطنبول: سوق الأسهم، جلسة التداول المستمر 10:00–18:00 بتوقيت إسطنبول (GMT+3 طول السنة)،
   الاتنين–الجمعة. المصدر: إعلان بورصة إسطنبول الرسمي عن مواعيد الجلسات
   (borsaistanbul.com/en/announcement/13376: order collection 09:40–09:55, continuous 10:00, closing 18:00–18:10)،
   ومطابق لدليل التداول المنشور (Continuous Trading 10:00–18:00, Time Zone GMT+3). */
{ n: "بورصة إسطنبول", city: "إسطنبول", tz: "Europe/Istanbul", o: [10, 0], c: [18, 0], d: [1, 2, 3, 4, 5], m: "TR" },
/* أسواق يورونكست النقدية (أوسلو ولشبونة): جلسة التداول المستمر 09:00–17:30 بتوقيت وسط أوروبا (CET)،
   الاتنين–الجمعة. المصدر: ملحق دليل التداول Euronext 4-01/4-02 الساري من 14 ديسمبر 2026
   (euronext.com/pt/media/1927/download): «Trading hours in CET … 09:00» و«09:00–17:30 Continuous» لمجموعة
   Amsterdam, Brussels, Dublin, Lisbon, Milan, Oslo & Paris. لشبونة بتوقيت WET يعني 08:00–16:30 محلي. */
{ n: "أوسلو بورس", city: "أوسلو", tz: "Europe/Oslo", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "NO" },
{ n: "يورونكست لشبونة", city: "لشبونة", tz: "Europe/Lisbon", o: [8, 0], c: [16, 30], d: [1, 2, 3, 4, 5], m: "PT" },
{ n: "سوق دبي المالي", city: "دبي", tz: "Asia/Dubai", o: [10, 0], c: [15, 0], d: [1, 2, 3, 4, 5], m: "AE" },
{ n: "بورصة نيويورك / ناسداك", city: "نيويورك", tz: "America/New_York", o: [9, 30], c: [16, 0], d: [1, 2, 3, 4, 5], m: "US" },
{ n: "بورصة لندن", city: "لندن", tz: "Europe/London", o: [8, 0], c: [16, 30], d: [1, 2, 3, 4, 5], m: "GB" },
{ n: "بورصة موسكو", city: "موسكو", tz: "Europe/Moscow", o: [6, 50], c: [23, 50], d: [1, 2, 3, 4, 5], m: "RU" },
{ n: "بورصة فرانكفورت", city: "فرانكفورت", tz: "Europe/Berlin", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "DE" },
{ n: "بورصة سويسرا (SIX)", city: "زيورخ", tz: "Europe/Zurich", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "CH" },
{ n: "بورصة ستوكهولم (ناسداك)", city: "ستوكهولم", tz: "Europe/Stockholm", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "SE" },
{ n: "بورصة كوبنهاجن (ناسداك)", city: "كوبنهاجن", tz: "Europe/Copenhagen", o: [9, 0], c: [17, 0], d: [1, 2, 3, 4, 5], m: "DK" },
{ n: "بورصة هلسنكي (ناسداك)", city: "هلسنكي", tz: "Europe/Helsinki", o: [10, 0], c: [18, 30], d: [1, 2, 3, 4, 5], m: "FI" },
{ n: "بورصة فيينا", city: "فيينا", tz: "Europe/Vienna", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "AT" },
{ n: "بورصة ليوبليانا", city: "ليوبليانا", tz: "Europe/Ljubljana", o: [9, 15], c: [15, 25], d: [1, 2, 3, 4, 5], m: "SI" },
{ n: "بورصة براتيسلافا", city: "براتيسلافا", tz: "Europe/Bratislava", o: [11, 0], c: [15, 30], d: [1, 2, 3, 4, 5], m: "SK" },
{ n: "يورونكست باريس", city: "باريس", tz: "Europe/Paris", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "FR" },
{ n: "البورصة الإسبانية (BME)", city: "مدريد", tz: "Europe/Madrid", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "ES" },
{ n: "بورصة ميلانو (يورونكست)", city: "ميلانو", tz: "Europe/Rome", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "IT" },
{ n: "يورونكست أمستردام", city: "أمستردام", tz: "Europe/Amsterdam", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "NL" },
{ n: "يورونكست بروكسل", city: "بروكسل", tz: "Europe/Brussels", o: [9, 0], c: [17, 30], d: [1, 2, 3, 4, 5], m: "BE" },
{ n: "بورصة أثينا", city: "أثينا", tz: "Europe/Athens", o: [10, 15], c: [17, 20], d: [1, 2, 3, 4, 5], m: "GR" },
{ n: "بورصة طوكيو", city: "طوكيو", tz: "Asia/Tokyo", o: [9, 0], c: [15, 30], s: [[[9, 0], [11, 30]], [[12, 30], [15, 30]]], d: [1, 2, 3, 4, 5], m: "JP" },
{ n: "بورصة هونج كونج", city: "هونج كونج", tz: "Asia/Hong_Kong", o: [9, 30], c: [16, 0], s: [[[9, 30], [12, 0]], [[13, 0], [16, 0]]], d: [1, 2, 3, 4, 5], m: "HK" },
{ n: "بورصة شنغهاي", city: "شنغهاي", tz: "Asia/Shanghai", o: [9, 30], c: [15, 0], s: [[[9, 30], [11, 30]], [[13, 0], [15, 0]]], d: [1, 2, 3, 4, 5], m: "CN" },
{ n: "بورصة سنغافورة", city: "سنغافورة", tz: "Asia/Singapore", o: [9, 0], c: [17, 0], s: [[[9, 0], [12, 0]], [[13, 0], [17, 0]]], d: [1, 2, 3, 4, 5], m: "SG" },
{ n: "بورصة ماليزيا", city: "كوالالمبور", tz: "Asia/Kuala_Lumpur", o: [9, 0], c: [16, 50], s: [[[9, 0], [12, 30]], [[14, 30], [16, 50]]], d: [1, 2, 3, 4, 5], m: "MY" },
{ n: "البورصة الأسترالية", city: "سيدني", tz: "Australia/Sydney", o: [10, 0], c: [16, 0], d: [1, 2, 3, 4, 5], m: "AU" },
{ n: "بورصة نيوزيلندا", city: "أوكلاند", tz: "Pacific/Auckland", o: [10, 0], c: [17, 0], d: [1, 2, 3, 4, 5], m: "NZ" },
{ n: "بورصة الهند الوطنية", city: "مومباي", tz: "Asia/Kolkata", o: [9, 15], c: [15, 30], d: [1, 2, 3, 4, 5], m: "IN" },
{ n: "بورصة ساو باولو", city: "ساو باولو", tz: "America/Sao_Paulo", o: [10, 0], c: [17, 0], d: [1, 2, 3, 4, 5], m: "BR" },
{ n: "بورصة جوهانسبرج", city: "جوهانسبرج", tz: "Africa/Johannesburg", o: [9, 0], c: [17, 0], d: [1, 2, 3, 4, 5], m: "ZA" },
{ n: "بورصة نيروبي", city: "نيروبي", tz: "Africa/Nairobi", o: [9, 0], c: [15, 0], d: [1, 2, 3, 4, 5], m: "KE" },
{ n: "بورصة كوريا", city: "سيول", tz: "Asia/Seoul", o: [9, 0], c: [15, 30], d: [1, 2, 3, 4, 5], m: "KR" },
{ n: "بورصة تايوان", city: "تايبيه", tz: "Asia/Taipei", o: [9, 0], c: [13, 30], d: [1, 2, 3, 4, 5], m: "TW" },
{ n: "بورصة قطر", city: "الدوحة", tz: "Asia/Qatar", o: [9, 30], c: [13, 15], d: [0, 1, 2, 3, 4], m: "QA" },
{ n: "بورصة مسقط", city: "مسقط", tz: "Asia/Muscat", o: [10, 0], c: [14, 45], d: [0, 1, 2, 3, 4], m: "OM" },
{ n: "بورصة تورونتو", city: "تورونتو", tz: "America/Toronto", o: [9, 30], c: [16, 0], d: [1, 2, 3, 4, 5], m: "CA" },
{ n: "بورصة تايلاند", city: "بانكوك", tz: "Asia/Bangkok", o: [10, 0], c: [16, 30], s: [[[10, 0], [12, 30]], [[14, 30], [16, 30]]], d: [1, 2, 3, 4, 5], m: "TH" },
{ n: "بورصة إندونيسيا", city: "جاكرتا", tz: "Asia/Jakarta", o: [9, 0], c: [15, 50], s: [[[9, 0], [12, 0]], [[13, 30], [15, 50]]], d: [1, 2, 3, 4, 5], pd: { 5: { o: [9, 0], c: [15, 50], s: [[[9, 0], [11, 30]], [[14, 0], [15, 50]]] } }, m: "ID" },
{ n: "بورصة باكستان", city: "كراتشي", tz: "Asia/Karachi", o: [9, 32], c: [15, 30], d: [1, 2, 3, 4, 5], pd: { 5: { o: [9, 17], c: [16, 30], s: [[[9, 17], [12, 0]], [[14, 32], [16, 30]]] } }, m: "PK" },
{ n: "بورصة الفلبين", city: "مانيلا", tz: "Asia/Manila", o: [9, 30], c: [15, 0], s: [[[9, 30], [12, 0]], [[13, 0], [15, 0]]], d: [1, 2, 3, 4, 5], m: "PH" }
];
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function tzParts(tz, d) {
var f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit" });
var p = {};
f.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
return { d: map[p.weekday], h: parseInt(p.hour, 10) % 24, m: parseInt(p.minute, 10) };
}
function tzOff(tz, d) {
try {
var s = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(d)
.filter(function (x) { return x.type === "timeZoneName"; })[0].value;
var m = s.match(/GMT([+-])(\d{1,2}):?(\d{2})?/);
if (!m) return 0;
return (m[1] === "-" ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3] || "0", 10));
} catch (e) { return 0; }
}
/* جلسة التداول ممكن تبقى جلسة واحدة أو اتنين (بعض البورصات بتقفل ساعة في النص) */
function sessOf(e, day) {
var src = e;
if (e.pd && day != null && e.pd[day]) src = e.pd[day];
if (src.s && src.s.length) return src.s.map(function (x) { return [x[0][0] * 60 + x[0][1], x[1][0] * 60 + x[1][1]]; });
return [[src.o[0] * 60 + src.o[1], src.c[0] * 60 + src.c[1]]];
}
function exState(e, now) {
var p = tzParts(e.tz, now);
var mins = p.h * 60 + p.m;
var ss = sessOf(e, p.d);
var dayOk = e.d.indexOf(p.d) >= 0;
var cur = null, i;
for (i = 0; i < ss.length; i++) { if (mins >= ss[i][0] && mins < ss[i][1]) cur = ss[i]; }
var open = dayOk && !!cur;
var diff = tzOff("Africa/Cairo", now) - tzOff(e.tz, now);
function toCairo(mm) { var t = (mm + diff + 1440) % 1440; return pad2(Math.floor(t / 60)) + ":" + pad2(t % 60); }
var ranges = ss.map(function (x) { return toCairo(x[0]) + "–" + toCairo(x[1]); }).join(" و ");
return { open: open, dayOk: dayOk, local: pad2(p.h) + ":" + pad2(p.m), oC: toCairo(ss[0][0]), cC: toCairo(ss[ss.length - 1][1]), ranges: ranges, cur: cur, mins: mins, multi: ss.length > 1 };
}
function exMinsToOpen(e, now) {
var p = tzParts(e.tz, now), mins = p.h * 60 + p.m;
for (var k = 0; k < 8; k++) {
var day = (p.d + k) % 7;
if (e.d.indexOf(day) < 0) continue;
var ss = sessOf(e, day);
for (var i = 0; i < ss.length; i++) {
var o = ss[i][0];
if (k === 0) { if (mins < o) return o - mins; }
else return k * 1440 - mins + o;
}
}
return null;
}
function exDur(m) {
if (m == null) return "—";
if (m <= 0) return "دلوقتي";
var h = Math.floor(m / 60), r = m % 60;
if (h <= 0) return r + " د";
return h + " س" + (r ? " " + r + " د" : "");
}
function renderExMap() {
var box = $("exMap"); if (!box) return;
var now = new Date();
var rows = EXCH.map(function (e) {
var st = exState(e, now);
var mins = tzParts(e.tz, now).h * 60 + tzParts(e.tz, now).m;
return {
e: e, st: st,
closeIn: st.open && st.cur ? st.cur[1] - st.mins : null,
openIn: st.open ? null : exMinsToOpen(e, now)
};
});
var openCount = 0, nextOpen = null, nextClose = null;
rows.forEach(function (r) {
if (r.st.open) openCount++;
if (r.openIn != null && r.openIn > 0 && (!nextOpen || r.openIn < nextOpen.m)) nextOpen = { m: r.openIn, city: r.e.city };
if (r.closeIn != null && r.closeIn > 0 && (!nextClose || r.closeIn < nextClose.m)) nextClose = { m: r.closeIn, city: r.e.city };
});
rows.sort(function (a, b) {
if (a.st.open !== b.st.open) return a.st.open ? -1 : 1;
if (a.st.open) return a.closeIn - b.closeIn;
return (a.openIn == null ? 1e9 : a.openIn) - (b.openIn == null ? 1e9 : b.openIn);
});
box.innerHTML = rows.map(function (r) {
var e = r.e, st = r.st, openIn = r.openIn, closeIn = r.closeIn;
var go = (e.m && mkByCode(e.m)) ? (' data-ex="' + esc(e.m) + '" role="button" tabindex="0" style="cursor:pointer"') : "";
return '<div class="excard"' + go + '><div class="exh"><span>' + esc(e.n) + "</span>" +
'<span class="exst ' + (st.open ? "open" : "shut") + '"><span class="exdot ' + (st.open ? "open" : "shut") + '"></span>' + (st.open ? "مفتوح الآن" : "مقفول") + "</span></div>" +
'<div class="exm">' + esc(e.city) + " — الساعة عندهم " + st.local +
"<br>التداول بتوقيت مصر: " + st.ranges +
(st.dayOk ? "" : "<br>النهارده مش يوم تداول عندهم") +
(st.open ? "<br>يقفل " + exWhenShort(closeIn) + " عندك" : (openIn != null ? "<br>يفتح " + exWhenShort(openIn) + " عندك" : "")) +
(go ? '<br><span style="color:#7fe3f0;font-size:12px">افتح صفحة السوق \u203a</span>' : "") +
"</div></div>";
}).join("");
try { window.__mkPulse = { open: openCount, total: EXCH.length, nextOpen: nextOpen, nextClose: nextClose }; } catch (e) {}
var ec = $("exCount");
if (ec) ec.textContent = EXCH.length;
var s2 = $("exStamp");
if (s2) s2.textContent = openCount + " من " + EXCH.length + " مفتوح دلوقتي — " + now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + " بتوقيت مصر";
var mp = $("mktPulse");
if (mp) {
var bits = "مفتوح الآن <b>" + openCount + "</b> من " + EXCH.length + " بورصة";
if (nextOpen) bits += " · أقرب سوق يفتح: <b>" + esc(nextOpen.city) + "</b> بعد " + exDur(nextOpen.m);
else bits += " · مفيش بورصة متتبعة هتفتح في الأيام الجاية";
if (nextClose) bits += " · أقرب سوق يقفل: <b>" + esc(nextClose.city) + "</b> بعد " + exDur(nextClose.m);
mp.innerHTML = bits;
mp.className = "mktpulse show";
}
var nx = $("exNext");
if (nx) nx.innerHTML = (nextOpen ? "أقرب سوق يفتح: <b>" + esc(nextOpen.city) + "</b> بعد " + exDur(nextOpen.m) : "كل الأسواق المتتبعة مقفولة النهاردة") +
(nextClose ? " · أقرب سوق يقفل: <b>" + esc(nextClose.city) + "</b> بعد " + exDur(nextClose.m) : " · مفيش سوق مفتوح دلوقتي");
}
window.__exMap = renderExMap;
renderExMap();
try { applyOpenUI(); } catch (e) {}
(function () {
var map = $("exMap");
if (!map) return;
function openFrom(e) {
var c = e.target && e.target.closest ? e.target.closest("[data-ex]") : null;
if (!c) return false;
var code = c.getAttribute("data-ex");
if (!code) return false;
try { detail(code); } catch (er) {}
return true;
}
map.addEventListener("click", function (e) { openFrom(e); });
map.addEventListener("keydown", function (e) {
if (e.key !== "Enter" && e.key !== " ") return;
if (openFrom(e)) e.preventDefault();
});
})();
setInterval(renderExMap, 60000);
var SRC_NAMES = [
["api.coingecko.com", "أسعار وتاريخ العملات الرقمية (CoinGecko)", "بيتخدم تبويب العملات الرقمية وكروت التنبؤ"],
["api.coinpaprika.com", "أسعار العملات الرقمية (CoinPaprika)", "احتياطي تبويب العملات الرقمية لو CoinGecko وقف"],
["open.er-api.com", "أسعار العملات اللحظية (open.er-api)", "بيتخدم تبويب العملات"],
["cdn.jsdelivr.net", "تاريخ أزواج العملات اليومي (currency-api عبر jsDelivr)", "بيتخدم توقعات الدولار والأزواج"],
["api.rss2json.com", "عناوين الأخبار (RSS عبر rss2json)", "بيتخدم تبويب الأخبار"],
["s3.tradingview.com", "ويدجت TradingView للأسهم والمؤشرات", "بيتخدم تبويب الدول"]
];
function renderHealth() {
var box = $("healthBox"); if (!box) return;
/* سطر مواعيد البورصات: أرقامه محسوبة من الجدول نفسه، مش مكتوبة في الكود */
try {
var exNote = $("exHoursNote");
if (exNote && typeof EXCH !== "undefined" && EXCH) {
var have = 0, seen = {};
EXCH.forEach(function (e) { if (!seen[e.m]) { seen[e.m] = 1; have++; } });
var total = (typeof MK !== "undefined" && MK) ? MK.length : 0;
var miss = 0;
if (total) MK.forEach(function (m) { if (!seen[m.c]) miss++; });
exNote.innerHTML = "حالة «مفتوح/مقفول» وعدّاد الافتتاح بيتحسبوا من مواعيد كل بورصة على موقعها الرسمي: <b>" + have + "</b> بورصة عندنا مواعيدها، و" +
(miss ? "<b>" + miss + "</b> سوق لسه من غير مواعيد مؤكدة عندنا وبيظهر عليه «مواعيد السوق مش متأكدة عندنا» بدل ما نالفّ رقم." : "كل الأسواق المعروضة عندها مواعيد مؤكدة.") +
" المواعيد بتوقيت كل سوق، والحساب بيتم في المتصفح.";
}
} catch (e0) {}
var stats = (window.__srcStats ? window.__srcStats() : {}) || {};
function txt(id) { var el = $(id); return el ? el.textContent.trim() : ""; }
function t(ms) { return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }); }
var rows = SRC_NAMES.map(function (r) {
var st = stats[r[0]];
var state, cls;
if (!st) { state = "مفيش طلب في الجلسة دي"; cls = "neu"; }
else if (st.err) { state = "آخر محاولة فشلت — " + st.err; cls = "neg"; }
else { state = "شغال — آخر رد HTTP " + st.status + " في " + (st.ms || 0) + "ms"; cls = "pos"; }
var meta = st ? ("آخر طلب: " + t(st.last) + " · ناجح " + st.ok + " / فاشل " + st.fail) : "لسه ما اتطلبش";
return '<div class="mrow"><span class="k">' + esc(r[1]) +
'<br><small style="color:#7f93b0;font-size:11.5px">' + esc(r[0]) + " — " + esc(r[2]) + "</small></span>" +
'<span class="v" style="font-size:12px;max-width:52%;text-align:start"><span class="sent ' + cls + '">' + esc(state) + "</span>" +
'<br><small style="color:#7f93b0">' + esc(meta) + "</small></span></div>";
}).join("");
var ifr = document.querySelector("#boardWrap iframe");
var failed = document.querySelector("#boardWrap .tvfail");
var tv = ifr ? "الويدجت محمّل في الصفحة" : (failed ? "الويدجت ما حمّلش خلال 8 ثواني (شبكة أو حجب)" : "الويدجت بيتحمّل لما تفتح تبويب الدول");
var fx = txt("fxStamp"), news = txt("newsStamp"), crypto = txt("freshText"), fc = txt("fcStamp");
function orNot(v) { return (!v || /جارٍ/.test(v)) ? "لسه ما اتحمّلتش" : v; }
var rows2 = [
["ويدجت الأسهم والمؤشرات", tv],
["آخر تحديث أسعار العملات", orNot(fx)],
["آخر تحديث العملات الرقمية", orNot(crypto)],
["آخر تحديث الأخبار", orNot(news)],
["آخر حساب التوقعات", orNot(fc)]
].map(function (r) {
return '<div class="mrow"><span class="k">' + esc(r[0]) + '</span><span class="v" style="font-size:12.5px;max-width:60%">' + esc(r[1]) + "</span></div>";
}).join("");
box.innerHTML = '<div style="font-weight:800;font-size:12.5px;margin:4px 0 8px">المصادر</div>' + rows +
'<div style="font-weight:800;font-size:12.5px;margin:14px 0 8px">آخر تحديث لكل قسم</div>' + rows2 +
'<p class="note" style="margin-top:10px">الحالة دي من مرصد داخلي بيسجل كل طلب الشبكة في الجلسة (ناجح/فاشل، الكود، والزمن بالمللي ثانية). لو مصدر فشل، السطر بيقول آخر خطأ حصل بدل ما يدّعي إنه شغال.</p>';
$("healthWhen").textContent = "اتقروت " + new Date().toLocaleTimeString("en-GB", { hour12: false });
}
var _hr = $("healthRefresh");
if (_hr) _hr.addEventListener("click", renderHealth);
function renderCoverage() {
var rows = MK.map(function (m) {
var idx = (m.i || [])[0] || null;
var st = m.o ? (m.b ? "نطاق رسمي رفض طلبنا" : "لينك اتفتح وقت النشر") : "بدون لينك متحقق";
return "<tr><td>" + flag(m.c) + " " + esc(m.n) + "</td><td>" + esc(m.ex) + "</td><td>" + (idx ? esc(idx[1]) : "—") +
"</td><td>" + esc(m.cur) + "</td><td>" + ((m.s || []).length) + "</td><td>" + esc(st) + "</td></tr>";
}).join("");
var cards = MK.map(function (m) {
var idx = (m.i || [])[0] || null;
var st = m.o ? (m.b ? "نطاق رسمي رفض طلبنا" : "لينك اتفتح وقت النشر") : "بدون لينك متحقق";
var bits = [m.ex, idx ? idx[1] : "بدون مؤشر", m.cur, ((m.s || []).length) + " سهم"];
return '<li><div class="cl-top"><span>' + flag(m.c) + " " + esc(m.n) + '</span><span class="cl-st">' + esc(st) + "</span></div>" +
'<div class="cl-meta">' + esc(bits.join(" • ")) + "</div></li>";
}).join("");
$("covTable").innerHTML = '<div class="covwrap"><table class="cov"><thead><tr><th>السوق</th><th>البورصة</th><th>المؤشر</th><th>العملة</th><th>أسهم مسجّلة</th><th>اللينك الرسمي</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
'<ul class="covlist">' + cards + "</ul>";
var opened = MK.filter(function (m) { return m.o && !m.b; }).length;
var blocked = MK.filter(function (m) { return m.o && m.b; }).length;
$("covNote").textContent = MK.length + " سوقًا في اللوحة: " + opened + " لينك بورصة اتفتح وقت النشر، " + blocked +
" نطاق رسمي رفض طلبنا الآلي، وصفر سوق بدون لينك. الأسعار بتظهر جوه ويدجت TradingView، وصفحة كل سوق فيها ويدجت لأسهمه.";
}
/* ---------- currencies (reference rates) ---------- */
var FX = null, FX_SRC = "", FX_WHEN = "", FX_BUSY = false;
var AR_MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function fxWhenLabel(v){
if (!v || v === "غير معلن") return "غير معلن";
var only = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (only) return Number(only[3]) + " " + AR_MONTHS[Number(only[2]) - 1] + " " + only[1];
var d = new Date(v);
if (isNaN(d.getTime())) return String(v);
var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
var get = function (t) { for (var i = 0; i < p.length; i++) if (p[i].type === t) return p[i].value; return ""; };
return get("day") + " " + AR_MONTHS[Number(get("month")) - 1] + " " + get("year") + " — " + get("hour") + ":" + get("minute") + " بتوقيت القاهرة";
}
var FX_MAIN = [["USD","دولار أمريكي"],["EUR","يورو"],["GBP","جنيه إسترليني"],["SAR","ريال سعودي"],["AED","درهم إماراتي"],["KWD","دينار كويتي"],["QAR","ريال قطري"],["OMR","ريال عماني"],["JOD","دينار أردني"],["TRY","ليرة تركية"],["CNY","يوان صيني"],["JPY","ين ياباني"]];
var FX_Q = "";
var FX_SAVED_AT = null, FX_FAILED = false;
var FX_SNAP_KEY = "nabd.fxsnap.v1";
function fxSnapSave(rates, src, when) {
try {
var slim = {};
Object.keys(rates).forEach(function (k) { if (typeof rates[k] === "number") slim[k] = rates[k]; });
localStorage.setItem(FX_SNAP_KEY, JSON.stringify({ at: Date.now(), src: src, when: when, rates: slim }));
} catch (e) {}
}
function fxSnapLoad() {
try {
var o = JSON.parse(localStorage.getItem(FX_SNAP_KEY) || "null");
if (!o || !o.at || !o.rates || !o.rates.EGP) return null;
if (Date.now() - o.at > 24 * 3600 * 1000) return null;
return o;
} catch (e) { return null; }
}
/* وقت اللقطة المحفوظة — الساعة لو نفس اليوم، وإلا امبارح أو التاريخ */
function fxSnapWhen(at) {
var d = new Date(at), now = new Date();
var hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
if (d.toDateString() === now.toDateString()) return hm;
var y = new Date(now.getTime() - 86400000);
if (d.toDateString() === y.toDateString()) return "امبارح " + hm;
return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }) + " " + hm;
}
function fxHit(name, codes) {
var raw = String(FX_Q || "").toLowerCase().trim();
if (!raw) return true;
var q = normAr(raw);
if (q && normAr(name).indexOf(q) >= 0) return true;
for (var i = 0; i < codes.length; i++) { if (String(codes[i] || "").toLowerCase().indexOf(raw) >= 0) return true; }
return false;
}
var FX_PAIRS = [["EUR","USD","يورو / دولار"],["GBP","USD","جنيه إسترليني / دولار"],["USD","JPY","دولار / ين"],["USD","CHF","دولار / فرنك سويسري"],["USD","CNY","دولار / يوان"],["USD","TRY","دولار / ليرة"],["USD","SAR","دولار / ريال سعودي"],["USD","AED","دولار / درهم"]];
function fxNum(v) {
if (v == null || isNaN(v)) return "—";
var a = Math.abs(v), d = a >= 100 ? 2 : (a >= 1 ? 4 : 6);
return Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
var FXFAV_KEY = "nabd.fxfav.v1";
function fxFavs() {
try { var v = JSON.parse(localStorage.getItem(FXFAV_KEY) || "[]"); return Array.isArray(v) ? v : []; }
catch (e) { return []; }
}
function fxFavToggle(code) {
var list = fxFavs(), i = list.indexOf(code);
if (i >= 0) { list.splice(i, 1); say("اتشال من متابعتك"); }
else { list.push(code); say("اتضاف لمتابعتك"); }
try { localStorage.setItem(FXFAV_KEY, JSON.stringify(list)); } catch (e) {}
fxRender();
}
document.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest(".fxstar") : null;
if (!b) return;
e.preventDefault(); e.stopPropagation();
fxFavToggle(b.getAttribute("data-fx"));
});
document.addEventListener("input", function (e) {
if (!e.target || e.target.id !== "fxQ") return;
FX_Q = e.target.value || "";
fxRender();
});
document.addEventListener("click", function (e) {
var c = e.target && e.target.closest ? e.target.closest("[data-fxclear]") : null;
if (!c) return;
e.preventDefault();
FX_Q = "";
var qi = $("fxQ"); if (qi) { qi.value = ""; try { qi.focus(); } catch (x) {} }
fxRender();
});
function fxAmtNum() {
var el = $("fxAmt"); if (!el) return NaN;
var v = String(el.value || "")
.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
.replace(/\u066B/g, ".")
.replace(/[,\u060C\u066C\s\u00A0]/g, "");
var n = parseFloat(v);
return isFinite(n) ? n : NaN;
}
function fxRender() {
var box = $("fxBox"); if (!box) return;
if (!FX || !FX.EGP) { box.innerHTML = '<p class="note">المصدر رجّع بيانات من غير سعر الجنيه المصري، فمفيش جدول معروض.</p>'; return; }
var per = function (c) { return FX[c] ? FX.EGP / FX[c] : null; };
var cross = function (a, b) { return (FX[a] && FX[b]) ? FX[b] / FX[a] : null; };
var favOrder = fxFavs();
var ordered = FX_MAIN.slice().sort(function (a, b) {
var ia = favOrder.indexOf(a[0]), ib = favOrder.indexOf(b[0]);
if (ia < 0 && ib < 0) return 0;
if (ia < 0) return 1;
if (ib < 0) return -1;
return ia - ib;
});
if (FX_Q) ordered = ordered.filter(function (x) { return fxHit(x[1], [x[0]]); });
var t1 = "";
var seenFav = false, seenRest = false;
ordered.forEach(function (x) {
var isF = favOrder.indexOf(x[0]) >= 0;
if (isF && !seenFav) { t1 += '<tr class="fxsep"><td colspan="4">متابعتي</td></tr>'; seenFav = true; }
if (!isF && !seenRest) {
if (seenFav) t1 += '<tr class="fxsep"><td colspan="4">باقي العملات</td></tr>';
seenRest = true;
}
t1 += "<tr><td>" + '<button class="fxstar" type="button" data-fx="' + x[0] + '" aria-pressed="' + (isF ? "true" : "false") +
'" aria-label="' + (isF ? "شيل من متابعتك" : "ضيف لمتابعتك") + '">' + (isF ? "\u2605" : "\u2606") + "</button> " + esc(x[1]) +
'</td><td class="ltrnum" style="font-size:12px;color:#9db2cf">' + x[0] +
'</td><td class="ltrnum">' + fxNum(per(x[0])) +
'</td><td class="ltrnum muted" style="font-size:12.5px">' + (FX[x[0]] != null ? fxNum(FX[x[0]]) : "—") + "</td></tr>";
});
if (!ordered.length) t1 = '<tr><td colspan="4" class="muted" style="padding:22px;text-align:center">مفيش عملة بالاسم أو الكود ده <button type="button" class="newsclear" data-fxclear="1" style="margin-inline-start:8px">امسح البحث</button></td></tr>';
var pairs = FX_Q ? FX_PAIRS.filter(function (p) { return fxHit(p[2], [p[0], p[1], p[0] + "/" + p[1]]); }) : FX_PAIRS;
var t2 = pairs.map(function (p) {
return "<tr><td>" + esc(p[2]) + '</td><td class="ltrnum">' + fxNum(cross(p[0], p[1])) + "</td></tr>";
}).join("");
box.innerHTML = '<div class="qwrap"><table class="qtab"><thead><tr><th>العملة</th><th>الكود</th><th>جنيه مصري لكل وحدة</th><th>1 دولار =</th></tr></thead><tbody>' + t1 + "</tbody></table></div>" +
(pairs.length ? '<h4 style="margin:18px 0 6px;font-size:13.5px;color:#9fe0ff">العملات الرئيسية</h4>' +
'<div class="qwrap"><table class="qtab"><thead><tr><th>الزوج</th><th>السعر</th></tr></thead><tbody>' + t2 + "</tbody></table></div>" : "");
var qcnt = $("fxQCount");
if (qcnt) qcnt.textContent = FX_Q ? (ordered.length ? (ordered.length + " من " + FX_MAIN.length + " عملة") : "مفيش نتيجة") : "";
$("fxStamp").textContent = FX_SAVED_AT
? ("المصدر: " + FX_SRC + " • أسعار محفوظة من " + fxSnapWhen(FX_SAVED_AT) + (FX_FAILED ? " — مش قادر أحدّثها دلوقتي" : " — بحدّثها دلوقتي"))
: ("المصدر: " + FX_SRC + " • آخر تحديث للسعر عند المصدر: " + fxWhenLabel(FX_WHEN));
fxSelects(); fxConvert();
$("fxNote").textContent = "الجدول مبني على مصدر واحد أساسه الدولار، فالأزواج المتقاطعة زي يورو/دولار محسوبة من نفس الجدول مش من سوق تداول. الدولار = " + fxNum(FX.EGP) + " جنيه حسب هذا المصدر، والرقم مرجعي يومي مش سعر بنك.";
}
function fxSelects() {
var from = $("fxFrom"), to = $("fxTo");
if (!from || !to || from.options.length) return;
var opts = [["EGP", "جنيه مصري"]].concat(FX_MAIN);
opts.forEach(function (o) {
from.add(new Option(o[1], o[0]));
to.add(new Option(o[1], o[0]));
});
from.value = "USD"; to.value = "EGP";
try {
var __fxSaved = JSON.parse(localStorage.getItem("nabd.fxpair.v1") || "null");
if (__fxSaved && __fxSaved.f && __fxSaved.t) {
var hasF = Array.prototype.some.call(from.options, function (o) { return o.value === __fxSaved.f; });
var hasT = Array.prototype.some.call(to.options, function (o) { return o.value === __fxSaved.t; });
if (hasF) from.value = __fxSaved.f;
if (hasT) to.value = __fxSaved.t;
if (__fxSaved.a != null && isFinite(__fxSaved.a)) $("fxAmt").value = __fxSaved.a;
}
} catch (e) {}
["fxAmt", "fxFrom", "fxTo"].forEach(function (id) {
var el = $(id); if (el) el.addEventListener("input", function () { fxConvert(); fxSavePair(); });
});
function fxSavePair() {
try {
var a = fxAmtNum();
localStorage.setItem("nabd.fxpair.v1", JSON.stringify({ f: ($("fxFrom") || {}).value, t: ($("fxTo") || {}).value, a: isFinite(a) ? a : null }));
} catch (e) {}
}
var sw = $("fxSwap");
if (sw && !sw.__b) {
sw.__b = 1;
sw.addEventListener("click", function () {
var a = from.value, b = to.value;
from.value = b; to.value = a;
fxConvert();
fxSavePair();
});
}
var cp = $("fxCopy");
if (cp && !cp.__b) {
cp.__b = 1;
cp.addEventListener("click", function () {
var txt = ($("fxRes") || {}).textContent || "";
if (!txt || txt === "—") return;
var done = function () { say("النتيجة اتنسخت"); };
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(txt).then(done, function () { say("مش قادر أنسخ من المتصفح ده"); });
} else {
var ta = document.createElement("textarea");
ta.value = txt; document.body.appendChild(ta); ta.select();
try { document.execCommand("copy"); done(); } catch (e) { say("مش قادر أنسخ من المتصفح ده"); }
document.body.removeChild(ta);
}
});
}
}
function fxConvert() {
var out = $("fxRes"); if (!out) return;
var amt = fxAmtNum();
var f = ($("fxFrom") || {}).value, t = ($("fxTo") || {}).value;
var ra = $("fxRateA"), rb = $("fxRateB");
var clearRates = function () { if (ra) ra.textContent = ""; if (rb) rb.textContent = ""; };
if (!FX || !isFinite(amt) || !f || !t) { out.textContent = "—"; clearRates(); return; }
if (!FX[f] || !FX[t]) { out.textContent = "—"; clearRates(); return; }
var usd = amt / FX[f];
var val = usd * FX[t];
var txt = val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
out.textContent = amt.toLocaleString("en-US", { maximumFractionDigits: 2 }) + " " + f + " = " + txt + " " + t;
if (ra && rb) {
var a1 = (FX[t] / FX[f]), a2 = (FX[f] / FX[t]);
var f1 = function (v) { return v.toLocaleString("en-US", { maximumFractionDigits: v >= 100 ? 2 : 4 }); };
ra.innerHTML = '1 ' + esc(f) + ' = <bdi dir="ltr">' + f1(a1) + '</bdi> ' + esc(t);
rb.innerHTML = ' · 1 ' + esc(t) + ' = <bdi dir="ltr">' + f1(a2) + '</bdi> ' + esc(f);
}
}
var _fq = $("fxQuick");
if (_fq) {
_fq.addEventListener("click", function (e) {
var b = e.target.closest("[data-amt]"); if (!b) return;
var inp = $("fxAmt"); if (!inp) return;
inp.value = b.getAttribute("data-amt");
fxConvert();
});
}
function fxLoad(force) {
var box = $("fxBox"); if (!box) return;
if (FX && !force) { fxRender(); return; }
if (FX_BUSY) return;
FX_BUSY = true;
if (!FX && !force) {
var snap = fxSnapLoad();
if (snap) {
FX = snap.rates; FX_SRC = snap.src || "open.er-api.com"; FX_WHEN = snap.when || "غير معلن"; FX_SAVED_AT = snap.at;
fxRender();
}
}
if (!FX) {
box.innerHTML = '<p class="note">جارٍ تحميل أسعار العملات…</p>';
$("fxStamp").textContent = "جارٍ التحميل…";
}
fetch("https://open.er-api.com/v6/latest/USD")
.then(function (r) { return r.json(); })
.then(function (j) {
if (!j || j.result !== "success" || !j.rates || !j.rates.EGP) throw new Error("bad payload");
FX = j.rates; FX_SRC = "open.er-api.com"; FX_WHEN = j.time_last_update_utc || "غير معلن";
FX_BUSY = false; FX_SAVED_AT = null; FX_FAILED = false; fxRender(); fxSnapSave(FX, FX_SRC, FX_WHEN); try { window.__egpSync && window.__egpSync(FX.EGP, FX_SRC, Date.now(), FX_WHEN); } catch (e) {}
})
.catch(function () {
return fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json")
.then(function (r) { return r.json(); })
.then(function (j) {
var raw = j.usd || {}, up = {};
Object.keys(raw).forEach(function (k) { up[k.toUpperCase()] = raw[k]; });
if (!up.EGP) throw new Error("no egp");
FX = up; FX_SRC = "currency-api (jsDelivr)"; FX_WHEN = j.date || "غير معلن";
FX_BUSY = false; FX_SAVED_AT = null; FX_FAILED = false; fxRender(); fxSnapSave(FX, FX_SRC, FX_WHEN); try { window.__egpSync && window.__egpSync(FX.EGP, FX_SRC, Date.now(), FX_WHEN); } catch (e) {}
});
})
.catch(function () {
FX_BUSY = false;
/* لو عندنا أسعار محفوظة، بنسيبها معروضة ومكتوب وقتها — بدل ما نقول "غير متاح" بعد ما كنا عرضناها */
if (FX && FX_SAVED_AT) { FX_FAILED = true; fxRender(); return; }
var sn = fxSnapLoad();
if (sn) {
FX = sn.rates; FX_SRC = sn.src || "open.er-api.com"; FX_WHEN = sn.when || "غير معلن"; FX_SAVED_AT = sn.at; FX_FAILED = true;
fxRender(); return;
}
FX = null;
FX_FAILED = true;
$("fxStamp").textContent = "غير متاح الآن";
$("fxNote").textContent = "";
box.innerHTML = '<p class="note">تعذّر تحميل أسعار العملات من المصدر الأساسي والاحتياطي، ومفيش نسخة محفوظة على الجهاز. جرّب زرار التحديث بعد شوية.</p>';
});
}
var rb = $("refreshQuotes");
if (rb) rb.addEventListener("click", function () {
rb.disabled = true; rb.textContent = "جارٍ التحديث…";
buildWidgets(); renderCounts(); if (dirOpen) grid();
setTimeout(function () { rb.disabled = false; rb.textContent = "تحديث"; }, 800);
});
var LAST_VIEW = (function () { try { return localStorage.getItem("nabd.lastview.v1") || ""; } catch (e) { return ""; } })();
renderCounts(); chips(); applyPxUI(); show("markets");
/* الويدجت بيتبنى بعد ما الراوتر يحدد التبويب الفعلي، عشان مايتحمّلش على تبويب مش ظاهر */
setTimeout(function () {
window.__nabdBoot = true;
try { if (!$("view-markets").hidden) buildWidgets(); } catch (e) {}
}, 0);
var dt = $("dirToggle");
if (dt && dt.getAttribute("aria-expanded") !== "true") dt.textContent = "اعرض دليل الأسواق (" + MK.length + " سوق)";
(function () {
var e2 = $("exCount2"); if (e2) e2.textContent = (typeof EXCH !== "undefined" && EXCH) ? EXCH.length : "—";
var mt = $("mkTotalTxt"); if (mt) mt.textContent = MK.length;
})();
if (dt) dt.addEventListener("click", function () {
dirOpen = !dirOpen;
var body = $("dirBody");
if (body) body.hidden = !dirOpen;
dt.setAttribute("aria-expanded", String(dirOpen));
dt.textContent = dirOpen ? "اقفل دليل الأسواق" : ("اعرض دليل الأسواق (" + MK.length + " سوق)");
if (dirOpen) grid();
});
function coinOrigin() {
try {
var vis = ["crypto", "forecast", "markets", "fx", "news", "about"].filter(function (k) { var el = $("view-" + k); return el && !el.hidden; })[0];
window.__coinOrigin = (vis === "crypto") ? "crypto" : "forecast";
} catch (e) { window.__coinOrigin = "forecast"; }
return window.__coinOrigin;
}
(function () {
var h = location.hash.replace("#", "");
if (h.indexOf("c/") === 0) {
var cid0 = h.slice(2), org0 = coinOrigin();
window.__pendingCoin = cid0;
show(org0);
if (org0 === "crypto") {
window.__pendingCoin = null;
try { if (window.__fcStart) window.__fcStart(); } catch (e) {}
try { if (window.__openCoin) window.__openCoin(cid0); } catch (e) {}
}
try { history.replaceState(null, "", "#c/" + cid0); } catch (e) {}
return;
}
if (h.indexOf("m/") === 0) {
var c = h.slice(2);
if (mkByCode(c)) { detail(c); return; }
}
if (h && h !== "markets" && ["crypto", "fx", "news", "forecast", "about"].indexOf(h) !== -1) { show(h); return; }
if (!h && LAST_VIEW && LAST_VIEW !== "markets" && ["crypto", "fx", "news", "forecast", "about"].indexOf(LAST_VIEW) !== -1) show(LAST_VIEW);
})();
var fxb = $("fxRefresh");
if (fxb) fxb.addEventListener("click", function () { fxLoad(true); });
var fxc = $("fxCopyAll");
if (fxc && !fxc.__b) {
fxc.__b = 1;
fxc.addEventListener("click", function () {
if (!FX || !FX.EGP) { say("الأسعار لسه مش محمّلة — استنى ثانية أو دوس «تحديث أسعار العملات»."); return; }
var lines = ["أسعار العملات مقابل الجنيه المصري — " + fxWhenLabel(FX_WHEN) + " (المصدر: " + FX_SRC + ")"];
FX_MAIN.forEach(function (x) {
var per = FX[x[0]] ? FX.EGP / FX[x[0]] : null;
if (per != null) lines.push(x[1] + " (" + x[0] + ") = " + fxNum(per) + " جنيه");
});
lines.push("سعر مرجعي يومي، مش سعر بنك أو صرافة ومش سعر تنفيذ.");
lines.push("https://mahmoud11ashraf22-code.github.io/nabd-souq/#fx");
var txt = lines.join("\n");
var done = function (ok) {
fxc.textContent = ok ? "اتنسخ \u2713" : "المتصفح رفض النسخ";
setTimeout(function () { fxc.textContent = "انسخ أسعار العملات"; }, 2200);
};
try {
if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); return; }
} catch (e) {}
try {
var ta = document.createElement("textarea"); ta.value = txt;
ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.top = "-1000px";
document.body.appendChild(ta); ta.select();
var ok = document.execCommand("copy"); ta.remove(); done(!!ok);
} catch (e2) { done(false); }
});
}
document.addEventListener("keydown", function (e) {
var tag = (e.target && e.target.tagName || "").toLowerCase();
var typing = tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable);
if (e.key === "Escape" && typing) { e.target.value = ""; e.target.dispatchEvent(new Event("input")); e.target.blur(); return; }
if (e.key === "/" && !typing) {
var vis = ["markets", "crypto", "fx", "news", "forecast", "about"].filter(function (k) { var el = $("view-" + k); return el && !el.hidden; })[0];
var target = null;
if (vis === "news") target = $("newsQ");
else if (vis === "crypto") target = $("searchInput");
else if (vis === "forecast") target = $("fcGridFilter");
else if (vis === "fx") target = $("fxQ");
else if (vis === "markets") { target = $("mktSearch"); if (target && $("dirBody") && $("dirBody").hidden) { var dt2 = $("dirToggle"); if (dt2) dt2.click(); } }
if (target) { e.preventDefault(); target.focus(); target.select && target.select(); }
}
});
window.addEventListener("hashchange", function () {
var h = location.hash.replace("#", "");
if (h.indexOf("c/") !== 0) { try { window.__closeCoin && window.__closeCoin(); } catch (e) {} }
if (h.indexOf("c/") === 0) {
var cid0 = h.slice(2), org0 = coinOrigin();
window.__pendingCoin = cid0;
show(org0);
if (org0 === "crypto") {
window.__pendingCoin = null;
try { if (window.__fcStart) window.__fcStart(); } catch (e) {}
try { if (window.__openCoin) window.__openCoin(cid0); } catch (e) {}
}
try { history.replaceState(null, "", "#c/" + cid0); } catch (e) {}
return;
}
if (h.indexOf("m/") === 0) {
var code = h.slice(2);
if (code && code !== lastDetail) detail(code);
return;
}
if (!h || h === "markets") { lastDetail = null; show("markets"); return; }
if (["crypto", "fx", "news", "about", "forecast"].indexOf(h) !== -1) { lastDetail = null; show(h); }
});
})();

/* ============ نبض النهاردة على الرئيسية — من غير ما نحمّل محرك التوقعات ============ */
/* المحرك (app-3) هو اللي بيحسب ويرسم اللقطة. هنا بنحفظ اللي رسمه (نفس النص بالحرف)
   ونعرضه تاني أول ما الصفحة تفتح، عشان الزائر الراجع يشوف النبض من غير 137 كيلوبايت. */
(function () {
"use strict";
var KEY = "nabd.pulse.v1", MAXAGE = 36 * 60 * 60 * 1000;
var $ = function (id) { return document.getElementById(id); };
var lastInner = null;
function strip(s) { return String(s == null ? "" : s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); }
function hhmm(d) { return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); }
function read() {
try {
var raw = localStorage.getItem(KEY);
if (!raw) return null;
var o = JSON.parse(raw);
if (!o || !o.at || !o.html) return null;
if (!isFinite(Number(o.at)) || Date.now() - Number(o.at) > MAXAGE) return null;
return o;
} catch (e) { return null; }
}
function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
function stampText(at) {
var d = new Date(Number(at));
var same = new Date().toDateString() === d.toDateString();
var t = same ? ("آخر حساب النهاردة " + hhmm(d)) : ("آخر حساب " + d.toLocaleDateString("en-GB") + " " + hhmm(d));
if (Date.now() - Number(at) > 6 * 60 * 60 * 1000) t += " · قديم — افتح التوقعات لتحديثه";
return t;
}
function paint(snap) {
var box = $("hpBody"), wrap = $("homePulse"), st = $("hpStamp");
if (!box || !wrap) return false;
var s = snap || read();
if (!s || !s.html) { wrap.hidden = true; return false; }
box.innerHTML = '<div class="hp-text">' + s.html + "</div>" +
'<div class="hp-go"><button type="button" class="fc-help primary" id="hpGo">افتح تبويب التوقعات ›</button>' +
'<button type="button" class="fc-help" id="hpCopy" style="margin-inline-start:6px">انسخ نبض النهاردة</button></div>';
wrap.hidden = false;
if (st) st.textContent = stampText(s.at);
var go = $("hpGo");
if (go) go.addEventListener("click", function () { location.hash = "forecast"; });
var cp = $("hpCopy");
if (cp) cp.addEventListener("click", function () {
var lines = ["نبض السوق — نبض النهاردة (بتوقيت مصر " + hhmm(new Date()) + ")"];
lines.push(strip(s.html));
lines.push("دي نسب نجاح تاريخية على عينة، مش توصية شراء أو بيع.");
lines.push("https://mahmoud11ashraf22-code.github.io/nabd-souq/#forecast");
var txt = lines.join("\n");
var done = function () { cp.textContent = "اتنسخ ✓"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { cp.textContent = "مقدرناش ننسخ"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); });
else { cp.textContent = "المتصفح مش بيسمح بالنسخ"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); }
});
return true;
}
/* لما المحرك يرسم النبض، بناخد نفس النص ونحفظه — مفيش حسابات متكررة ولا أرقام من مصدر تاني */
function capture() {
var box = $("hpBody");
if (!box || !box.firstChild) return;
var txt = box.querySelector(".hp-text");
if (!txt || !txt.querySelector(".hp-row")) return;
var inner = txt.innerHTML || "";
if (!inner || inner === lastInner) return;
lastInner = inner;
save({ at: Date.now(), html: inner });
}
window.__homePulsePaint = function (snap) { return paint(snap); };
function boot() {
var s = read();
if (s) lastInner = s.html;
try { paint(s); } catch (e) {}
var box = $("hpBody");
if (box && window.MutationObserver) {
try { new MutationObserver(function () { try { capture(); } catch (e) {} }).observe(box, { childList: true, subtree: true }); } catch (e) {}
}
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
window.addEventListener("hashchange", function () {
setTimeout(function () { var h = (location.hash || "").replace("#", ""); if (!h || h === "markets") { try { paint(); } catch (e) {} } }, 80);
});
})();
