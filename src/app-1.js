
/* مرصد المصادر: بيسجل كل طلب شبكة ناجح/فاشل عشان مركز حالة البيانات */
(function () {
var S = {};
var orig = window.fetch;
if (!orig) return;
window.fetch = function (input, init) {
var url = typeof input === "string" ? input : ((input && input.url) || "");
var host = "";
try { host = new URL(url, location.href).host; } catch (e) {}
var t0 = Date.now();
function bump(ok, status, err) {
var e = S[host] || (S[host] = { ok: 0, fail: 0 });
e.last = Date.now();
e.ms = Date.now() - t0;
e.status = status;
if (ok) { e.ok++; e.err = null; } else { e.fail++; e.err = err || ("HTTP " + status); }
}
return orig.apply(this, arguments).then(function (r) {
bump(r.ok, r.status, r.ok ? null : ("HTTP " + r.status));
return r;
}, function (err) {
bump(false, 0, String((err && err.message) || err).slice(0, 90));
throw err;
});
};
window.__srcStats = function () { return S; };
})();
(function(){
"use strict";
var CG_MARKETS = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=24&page=1&sparkline=true&price_change_percentage=24h,7d,30d";
var CG_GLOBAL  = "https://api.coingecko.com/api/v3/global";
var PAP_MARKETS = "https://api.coinpaprika.com/v1/tickers?limit=24";
var PAP_GLOBAL  = "https://api.coinpaprika.com/v1/global";
var REFRESH_MS = 60000;
try {
var __oldFav = JSON.parse(localStorage.getItem("nabd.coinfav.v1") || "[]");
if (Object.prototype.toString.call(__oldFav) === "[object Array]" && __oldFav.length) {
var __w = JSON.parse(localStorage.getItem("nabd.watch.v1") || "[]");
if (!Array.isArray(__w)) __w = [];
__oldFav.forEach(function (id) { if (typeof id === "string" && __w.indexOf(id) < 0) __w.push(id); });
localStorage.setItem("nabd.watch.v1", JSON.stringify(__w));
localStorage.removeItem("nabd.coinfav.v1");
}
} catch (e) {}
var CFKEY = "nabd.watch.v1";
var COIN_AR = {
"bitcoin": "بيتكوين بتكوين",
"ethereum": "ايثيريوم إيثريوم اثيريوم",
"tether": "تيثر تيتر",
"binancecoin": "بينانس بي ان بي",
"solana": "سولانا",
"usd-coin": "يو اس دي سي دولار رقمي",
"ripple": "ريبل اكس ار بي",
"cardano": "كاردانو",
"dogecoin": "دوجكوين دوج",
"tron": "ترون",
"chainlink": "تشين لينك تشاين لينك",
"avalanche-2": "افالانش أفالانش",
"the-open-network": "تون تونكوين",
"shiba-inu": "شيبا شيبا اينو",
"sui": "سوي",
"polkadot": "بولكادوت بولكا",
"litecoin": "لايتكوين",
"bitcoin-cash": "بيتكوين كاش",
"monero": "مونيرو",
"zcash": "زد كاش",
"stellar": "ستيلار ستيلر",
"chain-2": "تشين",
"uniswap": "يوني سواب",
"aave": "افيه افي",
"pepe": "بيبي",
"near": "نير",
"aptos": "ابتوس",
"arbitrum": "اربيتروم",
"hyperliquid": "هايبرليكويد هايبر ليكود",
"figure-heloc": "فيجر هيلوك فيجر",
"leo-token": "ليو",
"usds": "يو اس دي اس",
"whitebit": "وايت بيت",
"ethena-usde": "ايثينا",
"dai": "داي",
"canton-network": "كانتون",
"ondo-finance": "اوندو",
"jupiter-exchange-solana": "جوبيتر",
"ethena": "ايثينا",
"world-liberty-financial": "وورلد ليبرتي",
"bittensor": "بيتنسور",
"cosmos": "كوزموس",
"internet-computer": "انترنت كمبيوتر",
"filecoin": "فايل كوين",
"hedera-hashgraph": "هيديرا",
"vechain": "في تشين",
"algorand": "الجوراند",
"render-token": "رندر",
"injective-protocol": "انجكتيف",
"celestia": "سيليستيا"
};
function arNorm(v) { return String(v == null ? "" : v).toLowerCase().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim(); }
var state = { coins: [], global: null, sort: "mcap", dir: -1, query: "", filter: "all", open: null, source: "CoinGecko", sourceUrl: "https://www.coingecko.com", lastAt: null, demo: false, busy: false, egpMode: false,
fav: (function () { try { var a = JSON.parse(localStorage.getItem(CFKEY) || "[]"); return Object.prototype.toString.call(a) === "[object Array]" ? a : []; } catch (e) { return []; } })() };
function isCFav(id) { return state.fav.indexOf(id) !== -1; }
function cSay(msg) {
var t = document.getElementById("toast"); if (!t) return;
t.textContent = msg; t.classList.add("show");
clearTimeout(cSay._t); cSay._t = setTimeout(function () { t.classList.remove("show"); }, 2600);
}
function toggleCFav(id) {
var i = state.fav.indexOf(id);
if (i === -1) { state.fav.push(id); cSay("اتضاف لمتابعتك"); }
else { state.fav.splice(i, 1); cSay("اتشال من متابعتك"); }
try { localStorage.setItem(CFKEY, JSON.stringify(state.fav)); } catch (e) {}
render();
}
var $ = function(id){ return document.getElementById(id); };
function fmtMoney(n){
if (n === null || n === undefined || isNaN(n)) return "—";
var a = Math.abs(n);
if (a >= 1e12) return "$" + (n/1e12).toFixed(2) + "T";
if (a >= 1e9)  return "$" + (n/1e9).toFixed(2) + "B";
if (a >= 1e6)  return "$" + (n/1e6).toFixed(2) + "M";
if (a >= 1e3)  return "$" + Math.round(n).toLocaleString("en-US");
return "$" + n.toLocaleString("en-US", {maximumFractionDigits: 2});
}
function srcStamp(v){
if (!v) return "—";
var d = new Date(v); if (isNaN(d.getTime())) return "—";
try {
var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
var now = new Date();
var nparts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(now);
var g = function (arr, t) { for (var i = 0; i < arr.length; i++) if (arr[i].type === t) return arr[i].value; return ""; };
var hm = g(parts, "hour") + ":" + g(parts, "minute");
var sameDay = g(parts, "day") === g(nparts, "day") && g(parts, "month") === g(nparts, "month") && g(parts, "year") === g(nparts, "year");
return sameDay ? hm : g(parts, "day") + "/" + g(parts, "month") + " " + hm;
} catch (e) {
return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}
}
function fmtPrice(n){
if (n === null || n === undefined || isNaN(n)) return "—";
if (n >= 1000) return "$" + n.toLocaleString("en-US", {maximumFractionDigits: 0});
if (n >= 1) return "$" + n.toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
if (n >= 0.01) return "$" + n.toLocaleString("en-US", {minimumFractionDigits: 4, maximumFractionDigits: 4});
return "$" + n.toLocaleString("en-US", {minimumFractionDigits: 6, maximumFractionDigits: 8});
}
function pct(n){
if (n === null || n === undefined || isNaN(n)) return "—";
return (n > 0 ? "+" : "") + n.toFixed(2) + "%";
}
function cls(n){ return n > 0 ? "up" : (n < 0 ? "down" : "muted"); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function sparkSVG(points, w, h, positive){
if (!points || points.length < 2) return '<span class="muted" style="font-size:11px">لا يوجد</span>';
var min = Math.min.apply(null, points), max = Math.max.apply(null, points);
var span = (max - min) || 1, step = w / (points.length - 1), d = "";
for (var i = 0; i < points.length; i++){
var x = (i * step).toFixed(2);
var y = (h - ((points[i] - min) / span) * (h - 4) - 2).toFixed(2);
d += (i === 0 ? "M" : "L") + x + " " + y;
}
var color = positive ? "#34d399" : "#ff7b8a";
var id = "g" + Math.random().toString(36).slice(2, 8);
return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
'<defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1">' +
'<stop offset="0%" stop-color="' + color + '" stop-opacity=".22"/>' +
'<stop offset="100%" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
'<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" fill="url(#' + id + ')"/>' +
'<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
var freshKind = "live";
function setFreshness(kind, text){
var dot = $("freshDot");
freshKind = kind;
dot.className = "dot" + (kind === "demo" ? " demo" : (kind === "stale" ? " stale" : ""));
$("freshText").textContent = text;
var foot = $("cryptoFoot");
if (foot) {
var src = state && state.source ? state.source : "CoinGecko";
var extra = (typeof AUTO_ON !== "undefined" && !AUTO_ON) ? " · التحديث التلقائي موقوف" : "";
foot.textContent = "المصدر: " + src + " · " + text + extra + " · سعر الجنيه تحويل حسابي بسعر مرجعي يومي، مش سعر بنك.";
}
}
function freshnessAge(){
try {
if (freshKind !== "live") return;
if (typeof state === "undefined" || !state.lastAt) return;
var mins = Math.floor((Date.now() - state.lastAt) / 60000);
if (mins < 2) return;
var el = $("freshText"); if (!el) return;
if (mins >= 5) { var dt = $("freshDot"); if (dt && dt.className.indexOf("stale") < 0) dt.className = "dot stale"; }
var base = (el.textContent || "").split(" · من ")[0];
var mw = mins === 1 ? "دقيقة" : (mins === 2 ? "دقيقتين" : (mins <= 10 ? mins + " دقائق" : mins + " دقيقة"));
el.textContent = base + " · من " + mw;
} catch (e) {}
}
setInterval(freshnessAge, 30000);
function toast(msg){
var t = $("toast");
t.textContent = msg; t.classList.add("show");
clearTimeout(toast._t);
toast._t = setTimeout(function(){ t.classList.remove("show"); }, 3200);
}
function fetchJSON(url, ms){
var ctrl = new AbortController();
var timer = setTimeout(function(){ ctrl.abort(); }, ms || 12000);
return fetch(url, {signal: ctrl.signal, headers: {"accept": "application/json"}})
.then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
.finally(function(){ clearTimeout(timer); });
}
var EGP_KEY = "nabd.usdegp.v1", EGP_MODE_KEY = "nabd.egpmode.v1", egpRate = null, egpRateFailed = false, egpRateSrc = "", egpRateAt = 0, egpRateWhen = "";
/* عمر سعر الصرف المستخدم: الرقم ده ممكن يكون محفوظ من زيارة سابقة (لغاية 24 ساعة)، فلازم يتقال للمستخدم */
/* وقت المصدر نفسه (مش وقت ما إحنا جبنا السعر) — ده اللي بيتقال في تبويب العملات عشان يطابق صفحة الدولار */
function egpSrcWhenTxt() {
if (!egpRateWhen) return "";
var d = new Date(egpRateWhen);
if (!d || isNaN(d.getTime())) return "";
try {
return d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }) + " " +
d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + " بتوقيت جهازك";
} catch (e) { return ""; }
}
function egpWhenTxt() {
if (!egpRateAt) return "";
var d = new Date(egpRateAt), now = new Date();
var hhmm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
var sameDay = d.toDateString() === now.toDateString();
var ageH = (Date.now() - egpRateAt) / 3600000;
var base = sameDay ? ("النهاردة " + hhmm) : ("من " + d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }) + " " + hhmm);
return base + (ageH >= 6 ? " (قديم)" : "");
}
function applyEgpUi() {
var th = document.querySelector('thead th[data-sort="price"]');
if (th) th.textContent = state.egpMode ? "السعر (ج.م / دولار)" : "السعر (USD)";
var note = $("egpNote");
if (!note) return;
if (!state.egpMode) { note.hidden = true; return; }
note.hidden = false;
note.textContent = egpRate
? "الأسعار بالجنيه محوّلة حسابيًا من سعر الدولار المرجعي المستخدم في تبويب «العملات» (1 دولار = " + Number(egpRate).toFixed(2) + " ج.م" + (egpRateSrc ? "، مصدره " + egpRateSrc : "") + (egpSrcWhenTxt() ? "، آخر تحديث عند المصدر: " + egpSrcWhenTxt() : (egpWhenTxt() ? "، آخر تحديث لسعر الصرف " + egpWhenTxt() : "")) + "). ده تحويل حسابي، مش سعر بنك ولا صرافة. سعر الدولار الأصلي ظاهر تحت سعر الجنيه في الكارت وفي عمود السعر، وعمودَي القيمة السوقية وحجم التداول فاضلين بالدولار زي ما هما."
: (egpRateFailed ? "مش قادر أجيب سعر الدولار المرجعي دلوقتي (مصدر سعر الصرف مش رادّ)، فالأرقام بالدولار. جرّب تحديث الصفحة بعد شوية." : "سعر الدولار المرجعي لسه ما وصلش، فالأرقام لسه بالدولار لحد ما يجي.");
}
function fmtEgp(v) {
if (v == null || isNaN(v)) return "—";
var n = v >= 1000 ? 0 : (v >= 10 ? 2 : 4);
return "ج.م " + Number(v).toLocaleString("en-US", { minimumFractionDigits: n, maximumFractionDigits: n });
}
function egpSetRate(r, src) {
egpRate = r;
window.__egpRate = r;
egpRateFailed = false;
egpRateSrc = src || "";
egpRateAt = Date.now();
try { localStorage.setItem(EGP_KEY, JSON.stringify({ rate: r, at: Date.now(), src: egpRateSrc })); } catch (e) {}
try { render(); } catch (e) {}
}
function egpRateFail() { egpRateFailed = true; try { applyEgpUi(); } catch (e) {} }
var EGP_FRESH_MS = 6 * 3600000;
/* سعر الصرف اللي صفحة الدولار جابته هو نفس الرقم اللي بنستخدمه هنا،
   عشان التبويبين ما يعرضوش «1 دولار = X» مختلفين في نفس اللحظة. */
function egpFromFxSnap() {
try {
var fs = JSON.parse(localStorage.getItem("nabd.fxsnap.v1") || "null");
if (!fs || !fs.rates || !(fs.rates.EGP > 0) || !fs.at) return false;
if ((Date.now() - fs.at) >= EGP_FRESH_MS) return false;
egpRate = fs.rates.EGP; window.__egpRate = fs.rates.EGP;
egpRateSrc = fs.src || "open.er-api.com"; egpRateAt = fs.at; egpRateWhen = fs.when || "";
try { localStorage.setItem(EGP_KEY, JSON.stringify({ rate: egpRate, at: egpRateAt, src: egpRateSrc, when: egpRateWhen })); } catch (e) {}
return true;
} catch (e) { return false; }
}
/* صفحة الدولار بتنادي الدالة دي بعد ما تجيب الأسعار، فالسعر بيتوحّد على طول من غير ما نعيد تحميل الصفحة */
window.__egpSync = function (rate, src, at, when) {
if (!(rate > 0)) return;
egpRate = rate; window.__egpRate = rate;
if (src) egpRateSrc = src;
egpRateAt = at || Date.now();
if (when) egpRateWhen = when;
try { localStorage.setItem(EGP_KEY, JSON.stringify({ rate: egpRate, at: egpRateAt, src: egpRateSrc, when: egpRateWhen })); } catch (e) {}
try { render(); } catch (e) {}
try { applyEgpUi(); } catch (e) {}
};
function loadEgpRate() {
if (egpFromFxSnap()) return;
try {
var o = JSON.parse(localStorage.getItem(EGP_KEY) || "null");
if (o && o.rate > 0 && (Date.now() - (o.at || 0)) < 86400000) {
egpRate = o.rate; window.__egpRate = o.rate; egpRateSrc = o.src || ""; egpRateAt = o.at || 0; egpRateWhen = o.when || "";
/* السعر المحفوظ قديم (أكتر من 6 ساعات): بنستخدمه فورًا عشان الأرقام ما تفضلش فاضية، وبنجيب أحدث منه في الخلفية */
if ((Date.now() - (o.at || 0)) < EGP_FRESH_MS) { return; }
} } catch (e) {}
try {
fetchJSON("https://open.er-api.com/v6/latest/USD", 9000).then(function (j) {
var r = j && j.rates && j.rates.EGP;
if (!(r > 0)) throw new Error("no egp");
egpSetRate(r, "open.er-api.com");
}).catch(function () {
/* same fallback source the currencies tab uses, so the two tabs never disagree */
return fetchJSON("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json", 9000).then(function (j) {
var r = j && j.usd && j.usd.egp;
if (!(r > 0)) throw new Error("no egp");
egpSetRate(r, "currency-api");
});
}).catch(function(){ if (!egpRate) egpRateFail(); });
} catch (e) { if (!egpRate) egpRateFail(); }
}
loadEgpRate();
function fromCoinGecko(){
return Promise.all([fetchJSON(CG_MARKETS), fetchJSON(CG_GLOBAL)]).then(function(res){
var rows = res[0], g = res[1] && res[1].data;
if (!Array.isArray(rows) || !rows.length) throw new Error("empty");
return {
source: "CoinGecko",
sourceUrl: "https://www.coingecko.com",
coins: rows.map(function(c){
return {
id: c.id, rank: c.market_cap_rank, name: c.name, symbol: c.symbol, image: c.image,
price: c.current_price,
chg24: (c.price_change_percentage_24h_in_currency != null ? c.price_change_percentage_24h_in_currency : c.price_change_percentage_24h),
chg7: c.price_change_percentage_7d_in_currency,
chg30: c.price_change_percentage_30d_in_currency,
mcap: c.market_cap, vol: c.total_volume,
high: c.high_24h, low: c.low_24h,
spark: (c.sparkline_in_7d && c.sparkline_in_7d.price) || null,
updated: c.last_updated
};
}),
global: g ? {
cap: g.total_market_cap && g.total_market_cap.usd,
capChg: g.market_cap_change_percentage_24h_usd,
vol: g.total_volume && g.total_volume.usd,
volChg: g.volume_change_percentage_24h_usd,
btcDom: g.market_cap_percentage && g.market_cap_percentage.btc,
active: g.active_cryptocurrencies,
updated: g.updated_at
} : null
};
});
}
/* CoinPaprika uses "<sym>-<slug>" ids; the rest of the site (coin pages, Arabic names, charts) is keyed by the CoinGecko id */
var PAP_ALIAS = {"binance-coin":"binancecoin","xrp":"ripple","avalanche":"avalanche-2","near-protocol":"near","polygon-ecosystem-token":"matic-network","polygon-pos":"matic-network","matic":"matic-network","hedera":"hedera-hashgraph","bittensor":"bittensor","artificial-superintelligence-alliance":"artificial-superintelligence-alliance"};
function papId(id){
var s = String(id || "");
var m = /^[a-z0-9]+-(.+)$/.exec(s);
var base = m ? m[1] : s;
return PAP_ALIAS[base] || base;
}
function fromCoinPaprika(){
return Promise.all([fetchJSON(PAP_MARKETS), fetchJSON(PAP_GLOBAL)]).then(function(res){
var rows = res[0], g = res[1];
if (!Array.isArray(rows) || !rows.length) throw new Error("empty");
return {
source: "CoinPaprika",
sourceUrl: "https://coinpaprika.com",
coins: rows.map(function(c){
var q = c.quotes && c.quotes.USD || {};
return {
id: papId(c.id), rank: c.rank, name: c.name, symbol: c.symbol, image: null,
price: q.price, chg24: q.percent_change_24h, chg7: q.percent_change_7d,
mcap: q.market_cap, vol: q.volume_24h, high: null, low: null,
spark: null, updated: c.last_updated
};
}),
global: g ? {
cap: g.market_cap_usd, capChg: null, vol: g.volume_24h_usd, volChg: null,
btcDom: g.bitcoin_dominance_percentage, active: g.cryptocurrencies_number, updated: g.last_updated
} : null
};
});
}
/* clearly-labelled sample data: only used when both live sources fail */
var DEMO = (function(){
var base = [
["bitcoin","Bitcoin","btc",1,44000,2.4,5.1,880e9,28e9],
["ethereum","Ethereum","eth",2,2350,-1.2,3.4,282e9,14e9],
["tether","Tether","usdt",3,1.0,0.01,0.0,120e9,52e9],
["binancecoin","BNB","bnb",4,610,0.8,-2.1,89e9,1.9e9],
["solana","Solana","sol",5,168,-3.4,7.9,79e9,4.1e9],
["ripple","XRP","xrp",6,2.15,1.7,4.2,123e9,3.2e9],
["usd-coin","USDC","usdc",7,1.0,0.0,0.0,45e9,8.1e9],
["cardano","Cardano","ada",8,0.62,-0.9,1.8,22e9,0.9e9],
["dogecoin","Dogecoin","doge",9,0.16,4.6,-1.4,23e9,1.7e9],
["tron","TRON","trx",10,0.28,0.4,2.2,24e9,0.7e9]
];
return {
source: "بيانات تجريبية",
sourceUrl: "https://www.coingecko.com",
coins: base.map(function(b, i){
var pts = [], v = b[4];
for (var k = 0; k < 48; k++){ v = v * (1 + (Math.sin((k + i) / 3.1) * 0.012)); pts.push(v); }
return {id:b[0], name:b[1], symbol:b[2], rank:b[3], image:null, price:b[4], chg24:b[5], chg7:b[6], mcap:b[7], vol:b[8], high:b[4]*1.03, low:b[4]*0.97, spark:pts, updated:null};
}),
global: {cap: 1655e9, capChg: 1.2, vol: 68e9, volChg: -4.0, btcDom: 53.7, active: 20737, updated: null}
};
})();
function applyGlobal(g){
if (!g) return;
var hasVol = (g.vol != null && g.vol > 0);
$("statCap").textContent = (g.cap != null && g.cap > 0) ? fmtMoney(g.cap) : "غير متاح";
$("statVol").textContent = hasVol ? fmtMoney(g.vol) : "غير متاح";
$("statDom").textContent = (g.btcDom != null ? g.btcDom.toFixed(1) + "%" : "—");
$("statActive").textContent = (g.active != null ? Number(g.active).toLocaleString("en-US") : "—");
var capChg = $("statCapChg");
if (g.capChg != null && g.cap != null && g.cap > 0){
capChg.className = "sub " + cls(g.capChg);
capChg.innerHTML = (g.capChg > 0 ? "▲ " : "▼ ") + pct(Math.abs(g.capChg)) + ' <span class="muted">خلال 24 ساعة</span>';
} else { capChg.innerHTML = "&nbsp;"; }
try { topSignalFromCache(); } catch (e) {}
var volChg = $("statVolChg");
if (g.volChg != null && hasVol){
volChg.className = "sub " + cls(g.volChg);
volChg.innerHTML = (g.volChg > 0 ? "▲ " : "▼ ") + pct(Math.abs(g.volChg)) + ' <span class="muted">خلال 24 ساعة</span>';
} else { volChg.className = "sub muted"; volChg.innerHTML = hasVol ? "&nbsp;" : '<span class="muted">المصدر مش راجع رقم الحجم دلوقتي</span>'; }
$("statDomSub").textContent = "من إجمالي القيمة السوقية";
}
function visible(){
var q = state.query.trim().toLowerCase();
var qa = arNorm(state.query);
var list = state.coins.filter(function(c){
if (!q) return true;
if ((c.name || "").toLowerCase().indexOf(q) >= 0) return true;
if ((c.symbol || "").toLowerCase().indexOf(q) >= 0) return true;
var ar = COIN_AR[c.id];
return !!(ar && qa && arNorm(ar).indexOf(qa) >= 0);
});
if (state.filter === "gainers") list = list.filter(function(c){ return c.chg24 > 0; }).sort(function(a,b){ return b.chg24 - a.chg24; });
else if (state.filter === "losers") list = list.filter(function(c){ return c.chg24 < 0; }).sort(function(a,b){ return a.chg24 - b.chg24; });
else if (state.filter === "favs") list = list.filter(function(c){ return isCFav(c.id); });
else if (state.filter === "w7") list = list.slice().sort(function(a,b){ var av = a.chg7 == null ? -Infinity : a.chg7, bv = b.chg7 == null ? -Infinity : b.chg7; return bv - av; });
else {
var key = state.sort;
list = list.slice().sort(function(a,b){
var av = a[key], bv = b[key];
if (av == null) av = -Infinity; if (bv == null) bv = -Infinity;
return (av - bv) * state.dir;
});
}
return list;
}
function coinCell(c){
var img = c.image
? '<img src="' + esc(c.image) + '" alt="" loading="lazy" width="26" height="26">'
: '<span class="coin-fallback" style="width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#12263f;color:#9df7ff;font-size:11px;font-weight:800">' + esc((c.symbol || "?").slice(0,3).toUpperCase()) + '</span>';
var star = '<button class="cfav" type="button" data-coinfav="' + esc(c.id) + '" aria-pressed="' + (isCFav(c.id) ? "true" : "false") + '" aria-label="' + (isCFav(c.id) ? "شيل من متابعتك" : "ضيف لمتابعتك") + '">' + (isCFav(c.id) ? "\u2605" : "\u2606") + "</button>";
var arn = (COIN_AR[c.id] || "").split(" ")[0];
return '<div class="coin">' + star + img + '<div><div class="nm">' + esc(c.name) + '</div><div class="sym">' + esc(c.symbol) + (arn ? " · " + esc(arn) : "") + '</div></div></div>';
}
/* سطر توقع 7 أيام جوه الصف المفتوح — بيستخدم نفس حساب صفحة التوقعات بالظبط (app-3) */
function inlineFcHTML(info){
var lbl = info.call === "up" ? "صاعد" : (info.call === "down" ? "هابط" : "عرضي");
var ccls = info.call === "up" ? "up" : (info.call === "down" ? "down" : "flat");
var head = '<b style="color:#cfe2ff">توقع 7 أيام:</b> <b class="' + ccls + '">' + lbl + "</b>";
var body;
if (info.few) {
body = " · حالات قليلة (" + info.n + ") — مفيش نسبة موثوقة";
} else {
body = ' · نجاح تاريخي <bdi dir="ltr">' + Math.round(info.rate * 100) + "%</bdi> · " + info.n + " حالة" + (info.win ? " (" + info.win + ")" : "") + (info.weak ? ' · <span class="fct-low">إشارة ضعيفة</span>' : "");
}
return '<div style="margin:8px 0 0;padding:8px 10px;border:1px solid #1d2c46;border-radius:10px;background:#0b1424;font-size:12.5px;line-height:1.6">' + head + body + "</div>" +
'<p class="note" style="margin:4px 0 0;font-size:11px">نسبة نجاح تاريخية لنفس القاعدة على شموع OKX اليومية — مش ضمان ومش توصية بشراء أو بيع.</p>';
}
function fillInlineFc(){
var slots = document.querySelectorAll("[data-fcinline]");
if (!slots.length) return;
Array.prototype.forEach.call(slots, function (el) {
if (el.__fcDone) return;
var id = el.getAttribute("data-fcinline");
var finish = function (html) { el.__fcDone = true; el.innerHTML = html; };
var paint = function () {
if (el.__fcDone) return;
var info = window.__fcInlineInfo ? window.__fcInlineInfo(id) : null;
if (info) { finish(inlineFcHTML(info)); return; }
if (window.__fcInlineLoad) {
window.__fcInlineLoad(id).then(function () {
if (el.__fcDone) return;
var i2 = window.__fcInlineInfo ? window.__fcInlineInfo(id) : null;
if (i2) finish(inlineFcHTML(i2));
else finish('<p class="note" style="margin:6px 0 0;font-size:11.5px">مقدرناش نحسب توقع العملة دي دلوقتي (المصدر مش راجع) — جرّب من صفحة العملة.</p>');
}, function () {
finish('<p class="note" style="margin:6px 0 0;font-size:11.5px">مقدرناش نجيب شموع العملة دي من المصدر دلوقتي — التوقع مش محسوب.</p>');
});
return;
}
if (window.__fcLoad) window.__fcLoad();
el.__fcTries = (el.__fcTries || 0) + 1;
if (el.__fcTries > 40) { finish('<p class="note" style="margin:6px 0 0;font-size:11.5px">محرك التوقع ما حملش — افتح تبويب التوقعات أو صفحة العملة.</p>'); return; }
setTimeout(paint, 350);
};
paint();
});
}
function chartPanel(c){
var pts = c.spark || [];
var w = 620, h = 120, d = "";
if (pts.length > 1){
var min = Math.min.apply(null, pts), max = Math.max.apply(null, pts), span = (max - min) || 1;
for (var i = 0; i < pts.length; i++){
d += (i ? "L" : "M") + (i * (w / (pts.length - 1))).toFixed(1) + " " + (h - ((pts[i] - min) / span) * (h - 8) - 4).toFixed(1);
}
}
var hi7 = pts.length ? Math.max.apply(null, pts) : null;
var lo7 = pts.length ? Math.min.apply(null, pts) : null;
var color = (c.chg7 != null ? c.chg7 : (c.chg24 || 0)) >= 0 ? "#34d399" : "#ff7b8a";
var chart = pts.length > 1
? '<svg class="bigchart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linejoin="round"/></svg>'
: '<div class="muted" style="font-size:12.5px">لا تتوفر بيانات حركة لهذه العملة من المصدر الحالي.</div>';
return '<div class="chart-box"><div><h4>' + esc(c.name) + ' — آخر 7 أيام</h4><div class="meta">' +
(state.demo ? "بيانات تجريبية للعرض فقط" : "المصدر: " + esc(state.source)) + '</div>' +
'<div data-fcinline="' + esc(c.id) + '"><span class="muted" style="font-size:12px">جارٍ تجهيز توقع 7 أيام…</span></div>' + chart +
(pts.length > 1 ? '<p class="note" style="margin:6px 0 0;font-size:11.5px">أعلى وأدنى 7 أيام محسوبين من سلسلة الأسعار الأسبوعية اللي المصدر بيبعتها، مش من إغلاق يومي رسمي.</p>' : '') +
(egpRate ? '<p class="note" style="margin:4px 0 0;font-size:11.5px">سعر الجنيه محسوب من سعر الدولار المرجعي اللي بنستخدمه في تبويب «العملات» — تحويل حسابي، مش سعر بنك ولا صرافة.</p>' : '') + '</div>' +
'<div class="facts">' +
'<div><span class="muted">أعلى 7 أيام</span><b>' + (hi7 == null ? "—" : fmtPrice(hi7)) + '</b></div>' +
'<div><span class="muted">أدنى 7 أيام</span><b>' + (lo7 == null ? "—" : fmtPrice(lo7)) + '</b></div>' +
'<div><span class="muted">أعلى 24س</span><b>' + fmtPrice(c.high) + '</b></div>' +
'<div><span class="muted">أدنى 24س</span><b>' + fmtPrice(c.low) + '</b></div>' +
'<div><span class="muted">بالجنيه المصري</span><b dir="rtl">' + (egpRate && c.price != null ? fmtEgp(c.price * egpRate) : "—") + '</b></div>' +
'<div style="margin-top:10px"><button type="button" class="btn" data-fcgo="' + esc(c.id) + '" style="font-size:12.5px;padding:7px 12px">توقعات 7 أيام ›</button></div>' +
'<div><span class="muted">تغيّر 7 أيام</span><b class="' + cls(c.chg7) + '">' + pct(c.chg7) + '</b></div>' +
'<div><span class="muted">آخر تحديث عند المصدر</span><b style="font-size:11.5px" dir="ltr">' + esc(srcStamp(c.updated)) + '</b></div>' +
'</div></div>';
}
/* حالة السوق النهاردة — محسوبة من العملات المحمّلة في الصفحة، مش من السوق كله */

function drawPulseCard() {
var d = lastMovers; if (!d || !d.arr.length) return null;
var W = 1080, H = 1350, cv = document.createElement("canvas");
cv.width = W; cv.height = H;
var ctx = cv.getContext("2d");
var F = "Tahoma, 'Segoe UI', Arial, sans-serif";
ctx.fillStyle = "#0a1120"; ctx.fillRect(0, 0, W, H);
ctx.fillStyle = "#2fd8ea"; ctx.fillRect(0, 0, W, 10);
ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
var x = W - 64;
ctx.fillStyle = "#2fd8ea"; ctx.font = "700 44px " + F; ctx.fillText("نبض السوق", x, 116);
ctx.fillStyle = "#7f93b0"; ctx.font = "400 26px " + F; ctx.fillText("حالة العملات الرقمية في آخر 24 ساعة", x, 176);
var nw = new Date();
var p2 = function (v) { return (v < 10 ? "0" : "") + v; };
var ARM = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
ctx.fillStyle = "#7f93b0"; ctx.font = "400 22px " + F;
ctx.fillText("وقت الصورة: " + p2(nw.getHours()) + ":" + p2(nw.getMinutes()) + " · " + nw.getDate() + " " + ARM[nw.getMonth()] + " " + nw.getFullYear(), x, 222);
ctx.fillStyle = "#eaf4ff"; ctx.font = "700 64px " + F;
ctx.fillText(d.arr.length + " عملة محمّلة", x, 340);
var midY = 440;
ctx.font = "700 42px " + F; ctx.fillStyle = "#31d0a5"; ctx.textAlign = "right";
ctx.fillText("صاعدين " + d.up, x, midY);
ctx.fillStyle = "#ff6b81";
ctx.fillText("نازلين " + d.dn, x - 360, midY);
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 30px " + F; ctx.textAlign = "right";
ctx.fillText("متوسط التغيّر", x, 512);
var _aw = ctx.measureText("متوسط التغيّر").width;
ctx.fillStyle = d.avg >= 0 ? "#31d0a5" : "#ff6b81"; ctx.font = "700 30px " + F;
ctx.direction = "ltr"; ctx.textAlign = "right";
ctx.fillText((d.avg >= 0 ? "+" : "") + d.avg.toFixed(2) + "%", x - _aw - 16, 512);
ctx.direction = "rtl"; ctx.textAlign = "right";
function block(title, rows, y0, col) {
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 30px " + F; ctx.textAlign = "right";
ctx.fillText(title, x, y0);
rows.forEach(function (r, i) {
var y = y0 + 66 + i * 78;
ctx.fillStyle = "rgba(16,28,48,.85)"; ctx.fillRect(64, y - 46, W - 128, 62);
ctx.fillStyle = "#eaf4ff"; ctx.font = "700 30px " + F; ctx.textAlign = "right";
ctx.fillText(r.sym || "—", x - 24, y);
ctx.fillStyle = col; ctx.font = "700 30px " + F; ctx.textAlign = "left"; ctx.direction = "ltr";
ctx.fillText((r.chg >= 0 ? "+" : "") + Number(r.chg).toFixed(2) + "%", 88, y);
ctx.direction = "rtl"; ctx.textAlign = "right";
});
}
block("أعلى صاعدين", d.top, 616, "#31d0a5");
block("أعلى نازلين", d.bot, 938, "#ff6b81");
try {
var mkp = window.__mkPulse;
if (mkp && mkp.total) {
ctx.direction = "rtl"; ctx.textAlign = "right";
ctx.fillStyle = "#7fe3f0"; ctx.font = "400 24px " + F;
var mkTxt = "البورصات: مفتوح الآن " + mkp.open + " من " + mkp.total;
if (mkp.nextOpen && mkp.nextOpen.city) {
var nm2 = Math.round(mkp.nextOpen.m), hh = Math.floor(nm2 / 60), mm2 = nm2 % 60;
mkTxt += " · أقرب سوق يفتح: " + mkp.nextOpen.city + " بعد " + (hh ? hh + " س " : "") + mm2 + " د";
}
ctx.fillText(mkTxt, x, 1236);
}
} catch (e) {}
ctx.fillStyle = "#7f93b0"; ctx.font = "400 22px " + F; ctx.textAlign = "right"; ctx.direction = "rtl";
ctx.fillText("محسوبة من العملات المحمّلة في الصفحة، مش من السوق كله — مش توصية بشراء أو بيع", x, 1280);
ctx.fillStyle = "#2fd8ea"; ctx.font = "400 22px " + F;
ctx.direction = "ltr"; ctx.textAlign = "right";
ctx.fillText("mahmoud11ashraf22-code.github.io/nabd-souq", x, 1320);
ctx.direction = "rtl";
return cv;
}
function pulseCardDownload() {
var cv = drawPulseCard(); if (!cv) return;
try {
cv.toBlob(function (b) {
if (!b) return;
var a = document.createElement("a");
a.href = URL.createObjectURL(b);
a.download = "nabd-pulse-" + new Date().toISOString().slice(0, 10) + ".png";
document.body.appendChild(a); a.click();
setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (e) {} }, 4000);
}, "image/png");
} catch (e) {}
}
try { window.__drawPulseCard = drawPulseCard; } catch (e) {}
var lastMovers = null;
function renderMovers(){
var host = $("cryptoMovers"); if (!host) return;
var all = (state && state.coins) ? state.coins : [];
var arr = all.filter(function(c){ return c && c.chg24 != null && isFinite(c.chg24); });
if (arr.length < 4) { host.innerHTML = ""; return; }
var up = 0, dn = 0;
arr.forEach(function(c){ if (c.chg24 > 0) up++; else if (c.chg24 < 0) dn++; });
var flat = arr.length - up - dn;
var sum = 0;
arr.forEach(function(c){ sum += c.chg24; });
var avg = sum / arr.length;
var sorted = arr.slice().sort(function(a, b){ return b.chg24 - a.chg24; });
var ups = sorted.filter(function(c){ return c.chg24 > 0; });
var downs = sorted.filter(function(c){ return c.chg24 < 0; }).reverse();
var MV_TOP = 3;
var top = ups.slice(0, MV_TOP), bot = downs.slice(0, MV_TOP);
function mvLbl(n, kind) {
if (!n) return kind === "up" ? "صاعدين" : "نازلين";
if (n === 1) return kind === "up" ? "أعلى صاعد" : "أدنى نازل";
if (n === 2) return kind === "up" ? "أعلى صاعدين" : "أدنى نازلين";
return (kind === "up" ? "أعلى " : "أدنى ") + n + (kind === "up" ? " صاعدين" : " نازلين");
}
function chip(c){
var arn = (COIN_AR[c.id] || "").split(" ")[0];
return '<button type="button" class="mv" data-mv="' + esc(c.id) + '" title="' + esc((arn ? arn + " — " : "") + c.name) + '" aria-label="' + esc((arn ? arn + " " : "") + c.name) + ' ' + pct(c.chg24) + ' في 24 ساعة — افتح صفحة العملة">' +
'<span class="mvn">' + esc(c.symbol ? String(c.symbol).toUpperCase() : c.name) + '</span>' + (c.name ? '<span class="mvar">' + esc(c.name) + '</span>' : '') +
'<b class="mvp ' + cls(c.chg24) + '" dir="ltr">' + pct(c.chg24) + '</b></button>';
}
host.innerHTML =
'<div class="mvrow"><span class="mvlbl">النهاردة (24س)</span>' +
'<span class="mv"><span class="mvn">صاعدين</span><b class="mvp" dir="ltr">' + up + '</b></span>' +
'<span class="mv"><span class="mvn">نازلين</span><b class="mvp" dir="ltr">' + dn + '</b></span>' +
(flat ? '<span class="mv"><span class="mvn">ثابتين</span><b class="mvp" dir="ltr">' + flat + '</b></span>' : '') +
'<span class="mv"><span class="mvn">متوسط التغيّر</span><b class="mvp ' + cls(avg) + '" dir="ltr">' + pct(avg) + '</b></span>' +
'</div>' +
'<div class="mvrow"><span class="mvlbl">' + mvLbl(top.length, "up") + '</span>' + (top.length ? top.map(chip).join("") : '<span class="mvn" style="font-size:12px;color:#8ba0bd">مفيش عملة صاعدة في القائمة دلوقتي</span>') + '</div>' +
'<div class="mvrow"><span class="mvlbl">' + mvLbl(bot.length, "down") + '</span>' + (bot.length ? bot.map(chip).join("") : '<span class="mvn" style="font-size:12px;color:#8ba0bd">مفيش عملة نازلة في القائمة دلوقتي</span>') + '</div>' +
'<p class="note" style="margin:2px 0 0;font-size:11.5px">محسوب من الـ' + arr.length + ' عملة اللي الصفحة محمّلة دلوقتي وتغيّرها في 24 ساعة — مش من السوق كله، وبيتحدّث مع كل تحديث سعر.</p>';
lastMovers = { arr: arr, up: up, dn: dn, flat: flat, avg: avg,
top: top.map(function (c) { return { sym: (c.symbol || c.name || "").toUpperCase(), chg: c.chg24 }; }),
bot: bot.map(function (c) { return { sym: (c.symbol || c.name || "").toUpperCase(), chg: c.chg24 }; }),
cap: state.global ? state.global.cap : null, dom: state.global ? state.global.btcDom : null };
try {
if (!host.querySelector("#pulseShareBtn")) {
var _pb = document.createElement("button");
_pb.type = "button"; _pb.id = "pulseShareBtn";
_pb.textContent = "📤 نزّل صورة نبض النهاردة";
_pb.style.cssText = "margin-top:10px;border:1px solid rgba(47,216,234,.45);background:rgba(47,216,234,.12);color:#dff9fd;border-radius:10px;padding:8px 13px;font-size:13px;cursor:pointer;font-family:inherit";
_pb.addEventListener("click", function () { try { pulseCardDownload(); } catch (e) {} });
host.appendChild(_pb);
}
} catch (e) {}

}
(function(){
var mvHost = $("cryptoMovers");
if (!mvHost) return;
mvHost.addEventListener("click", function(e){
var b = e.target && e.target.closest ? e.target.closest("[data-mv]") : null;
if (b) location.hash = "c/" + b.getAttribute("data-mv");
});
})();
window.__cryptoFavSync = function () {
try {
var a = JSON.parse(localStorage.getItem(CFKEY) || "[]");
state.fav = Object.prototype.toString.call(a) === "[object Array]" ? a : [];
updateFavChip();
render();
} catch (e) {}
};
function updateFavChip(){
var fv = $("chipFavs"); if (!fv) return;
var n = state.fav.length;
fv.textContent = window.innerWidth <= 430 ? "★ " + n : "متابعتي (" + n + ")";
fv.setAttribute("aria-label", "متابعتي (" + n + ")");
}
window.addEventListener("resize", function(){ updateFavChip(); });
function priceTxt(c){
return (state.egpMode && egpRate && c.price != null) ? fmtEgp(c.price * egpRate) : fmtPrice(c.price);
}
function render(){
updateFavChip();
try { renderMovers(); } catch (e) {}
try { applyEgpUi(); } catch (e) {}
var list = visible();
var body = $("tableBody");
var cards = $("cardList");
if (!list.length){
var emptyMsg = state.filter === "favs"
? "مفيش عملات في متابعتك — دوس ☆ على أي عملة تضيفها، أو نجمة في تبويب «تنبؤ»."
: "مفيش عملة مطابقة للبحث — جرّب الاسم بالعربي أو الإنجليزي أو الكود (BTC).";
var emptyBtn = state.filter === "favs"
? ' <button type="button" class="newsclear" data-cf="all" style="margin-inline-start:8px">كل العملات</button>'
: ' <button type="button" class="newsclear" data-cf="clear" style="margin-inline-start:8px">امسح البحث</button>';
body.innerHTML = '<tr><td colspan="8" class="muted" style="padding:26px;text-align:center">' + emptyMsg + emptyBtn + '</td></tr>';
cards.innerHTML = '<div class="card muted">' + emptyMsg + emptyBtn + '</div>';
Array.prototype.forEach.call(document.querySelectorAll("[data-cf]"), function (b) {
b.addEventListener("click", function () {
var what = b.getAttribute("data-cf");
if (what === "all") {
state.filter = "all"; state.query = ""; state.q = "";
var si = $("searchInput"); if (si) si.value = "";
["All","Gainers","Losers","W7","Favs"].forEach(function (k) { var el = $("chip" + k); if (el) el.setAttribute("aria-pressed", String(k === "All")); });
} else {
state.query = ""; state.q = "";
var si2 = $("searchInput"); if (si2) { si2.value = ""; try { si2.focus(); } catch (x) {} }
}
render();
});
});
return;
}
var html = "";
list.forEach(function(c){
html += '<tr data-id="' + esc(c.id) + '" tabindex="0">' +
'<td class="rank">' + (c.rank != null ? c.rank : "—") + '</td>' +
'<td>' + coinCell(c) + '</td>' +
'<td class="price">' + priceTxt(c) + (state.egpMode && egpRate && c.price != null ? '<i class="priceusd" dir="ltr">' + fmtPrice(c.price) + '</i>' : "") + '</td>' +
'<td><span class="chg ' + cls(c.chg24) + '">' + pct(c.chg24) + '</span></td>' +
'<td><div class="spkcell">' + sparkSVG(c.spark, 88, 30, (c.chg7 != null ? c.chg7 : c.chg24) >= 0) + '<b class="chg7txt ' + cls(c.chg7) + '" dir="ltr">' + pct(c.chg7) + '</b></div></td>' +
'<td><span class="chg ' + cls(c.chg30) + '" dir="ltr">' + pct(c.chg30) + '</span></td>' +
'<td class="num muted">' + fmtMoney(c.mcap) + '</td>' +
'<td class="num muted">' + fmtMoney(c.vol) + '</td>' +
'</tr>';
if (state.open === c.id){
html += '<tr class="chart-row"><td colspan="8">' + chartPanel(c) + '</td></tr>';
}
});
body.innerHTML = html;
var ch = "";
list.forEach(function(c){
ch += '<div class="card" data-id="' + esc(c.id) + '" tabindex="0">' +
'<div class="card-top">' + coinCell(c) + '<span class="price">' + priceTxt(c) + (state.egpMode && egpRate && c.price != null ? '<i class="priceusd" dir="ltr">' + fmtPrice(c.price) + '</i>' : "") + '</span></div>' +
'<div class="card-bottom"><span>قيمة سوقية ' + fmtMoney(c.mcap) + '</span><span class="card-chg"><i class="lbl">24س</i><b class="chg ' + cls(c.chg24) + '" dir="ltr">' + pct(c.chg24) + '</b><i class="lbl">7ي</i><b class="chg7txt ' + cls(c.chg7) + '" dir="ltr" title="تغيّر 7 أيام">' + pct(c.chg7) + '</b><i class="lbl">30ي</i><b class="chg ' + cls(c.chg30) + '" dir="ltr" title="تغيّر 30 يوم">' + pct(c.chg30) + '</b></span></div>' +
(state.open === c.id ? chartPanel(c) : "") +
'</div>';
});
cards.innerHTML = ch;
try { if (window.__fcHeroRefresh) window.__fcHeroRefresh(); } catch (e) {}
try { fillInlineFc(); } catch (e) {}
}
function toggle(id){
state.open = (state.open === id) ? null : id;
render();
}
function markSource(){
$("sourceBadge").textContent = "المصدر: " + state.source;
$("sourceLink").textContent = state.source;
$("sourceLink").href = state.sourceUrl || "https://www.coingecko.com";
}
var cryptoStarted = false;
var SNAP_KEY = "nabd.cryptosnap.v1";
function snapSave(coins, src, at) {
try {
var slim = coins.map(function (c) {
return { id: c.id, rank: c.rank, name: c.name, symbol: c.symbol, price: c.price, chg24: c.chg24, chg7: c.chg7, chg30: c.chg30, mcap: c.mcap, vol: c.vol, high: (c.high != null ? c.high : null), low: (c.low != null ? c.low : null), updated: c.updated || null, spark: (c.spark || []).slice(-28) };
});
localStorage.setItem(SNAP_KEY, JSON.stringify({ at: at, src: src, coins: slim }));
} catch (e) {}
}
function snapLoad() {
try {
var o = JSON.parse(localStorage.getItem(SNAP_KEY) || "null");
if (!o || !o.at || !o.coins || !o.coins.length) return null;
if (Date.now() - o.at > 24 * 3600 * 1000) return null;
return o;
} catch (e) { return null; }
}
/* وقت اللقطة المحفوظة: الساعة لو نفس اليوم، وإلا بنقول امبارح أو التاريخ — عشان مفيش رقم قديم يبان كأنه النهاردة */
function snapWhen(at) {
var d = new Date(at), now = new Date();
var hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
if (d.toDateString() === now.toDateString()) return hm;
var y = new Date(now.getTime() - 86400000);
if (d.toDateString() === y.toDateString()) return "امبارح " + hm;
return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }) + " " + hm;
}
function load(opts){
if (state.busy) return;
state.busy = true;
var btn = $("refreshBtn");
btn.disabled = true; btn.classList.add("spin");
if (!opts || !opts.silent) setFreshness("live", "جارٍ التحديث…");
fromCoinGecko().catch(function(){ return fromCoinPaprika(); }).then(function(data){
state.coins = data.coins;
state.global = data.global;
state.source = data.source;
state.sourceUrl = data.sourceUrl;
state.demo = false;
state.lastAt = Date.now();
$("demoBanner").classList.remove("show");
applyGlobal(data.global);
markSource();
render();
try { window.__cdSrcSync && window.__cdSrcSync(); } catch (e) {}
var t = new Date().toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit", second:"2-digit", hour12:false});
setFreshness("live", "مباشر • آخر تحديث " + t);
snapSave(state.coins, state.source, state.lastAt);
}).catch(function(){
/* both sources failed */
if (state.lastAt){
setFreshness("stale", "تعذّر التحديث • آخر بيانات " + snapWhen(state.lastAt));
toast("تعذّر تحديث الأسعار الآن. المعروض آخر بيانات ناجحة.");
} else {
state.demo = true;
state.coins = DEMO.coins;
state.global = DEMO.global;
state.source = DEMO.source;
state.sourceUrl = DEMO.sourceUrl;
$("demoBanner").classList.add("show");
applyGlobal(DEMO.global);
markSource();
render();
try { window.__cdSrcSync && window.__cdSrcSync(); } catch (e) {}
setFreshness("demo", "بيانات تجريبية — ليست أسعارًا حقيقية");
}
}).finally(function(){
state.busy = false;
btn.disabled = false; btn.classList.remove("spin");
});
}
/* events */
$("refreshBtn").addEventListener("click", function(){ load(); });

(function(){
var chips = $("cryptoChips");
if (!chips) return;
var b = document.createElement("button");
b.type = "button"; b.className = "chip"; b.id = "cryptoCsv"; b.textContent = "نزّل CSV";
try { state.egpMode = localStorage.getItem(EGP_MODE_KEY) === "1"; } catch (e) { state.egpMode = false; }
var eb = document.createElement("button");
eb.type = "button"; eb.className = "chip"; eb.id = "cryptoEgp"; eb.textContent = "بالجنيه";
eb.setAttribute("aria-label", "اعرض أسعار العملات بالجنيه المصري (تحويل حسابي مش سعر بنك)");
eb.setAttribute("aria-pressed", state.egpMode ? "true" : "false");
chips.appendChild(eb);
eb.addEventListener("click", function(){
state.egpMode = !state.egpMode;
try { localStorage.setItem(EGP_MODE_KEY, state.egpMode ? "1" : "0"); } catch (e) {}
eb.setAttribute("aria-pressed", state.egpMode ? "true" : "false");
if (state.egpMode && !egpRate) { toast(egpRateFailed ? "سعر الدولار المرجعي مش متاح دلوقتي، فالأرقام بالدولار. بحاول تاني." : "سعر الدولار المرجعي لسه ما وصلش — بنجيبه دلوقتي، جرّب بعد ثانية."); loadEgpRate(); }
render();
});
b.setAttribute("aria-label", "نزّل أسعار العملات المعروضة كملف CSV");
chips.appendChild(b);
b.addEventListener("click", function(){
try {
if (state.demo) { toast("الأسعار المعروضة دلوقتي تجريبية (المصدر مش رادّ)، فمش هينزل ملف بأرقام مش حقيقية. جرّب تاني بعد شوية."); return; }
var list = visible();
var withEgp = !!(state.egpMode && egpRate);
var egpHead = "السعر (ج.م — تحويل حسابي بسعر مرجعي 1 USD = " + Number(egpRate).toFixed(2) + " ج.م" + (egpRateSrc ? "، مصدره " + egpRateSrc : "") + (egpSrcWhenTxt() ? "، آخر تحديث عند المصدر: " + egpSrcWhenTxt() : (egpWhenTxt() ? "، آخر تحديث " + egpWhenTxt() : "")) + ")";
var head = ["#", "العملة", "الرمز", "السعر (USD)"].concat(withEgp ? [egpHead] : []).concat(["تغيّر 24س %", "تغيّر 7 أيام %", "تغيّر 30 يوم %", "القيمة السوقية (USD)", "حجم التداول (USD)", "المصدر", "وقت آخر تحديث (توقيت الجهاز)"]);
function esc2(v){ v = (v == null) ? "" : String(v); return /[",\n]/.test(v) ? ('"' + v.replace(/"/g, '""') + '"') : v; }
function num(v){ return (v == null || isNaN(v)) ? "" : Number(Number(v).toPrecision(8)); }
var whenTxt = state.lastAt ? new Date(state.lastAt).toLocaleString("en-GB", { hour12: false }) : "";
var lines = [head.map(esc2).join(",")];
list.forEach(function(c){
lines.push([c.rank != null ? c.rank : "", c.name || "", c.symbol || "", num(c.price)].concat(withEgp ? [num(c.price != null ? c.price * egpRate : null)] : []).concat([num(c.chg24), num(c.chg7), num(c.chg30), num(c.mcap), num(c.vol), state.source || "", whenTxt]).map(esc2).join(","));
});
var d = new Date();
var stamp = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
var blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
var url = URL.createObjectURL(blob);
var a = document.createElement("a");
a.href = url; a.download = "nabd-prices-" + stamp + ".csv";
document.body.appendChild(a); a.click(); a.remove();
setTimeout(function(){ try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
b.textContent = "اتنزّل ✓";
setTimeout(function(){ b.textContent = "نزّل CSV"; }, 2500);
} catch (e) {}
});
var sumBtn = document.createElement("button");
sumBtn.type = "button"; sumBtn.className = "chip"; sumBtn.id = "cryptoSummary"; sumBtn.textContent = "انسخ ملخص";
sumBtn.setAttribute("aria-label", "انسخ ملخص سوق العملات الرقمية كلام جاهز تنشره");
chips.appendChild(sumBtn);
function copyText(txt, okMsg){
function done(ok){ toast(ok ? okMsg : "المتصفح رفض النسخ — حدّد النص وانسخه يدوي."); }
try {
if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(function(){ done(true); }, function(){ done(false); }); return; }
} catch (e) {}
try {
var ta = document.createElement("textarea"); ta.value = txt;
ta.style.position = "fixed"; ta.style.opacity = "0"; ta.style.top = "-1000px";
document.body.appendChild(ta); ta.select();
var ok = document.execCommand("copy"); ta.remove(); done(!!ok);
} catch (e) { done(false); }
}
function marketSummary(){
var all = (state && state.coins) ? state.coins : [];
var arr = all.filter(function(c){ return c && c.chg24 != null && isFinite(c.chg24); });
if (!arr.length) return null;
var up = 0, dn = 0, sum = 0;
arr.forEach(function(c){ if (c.chg24 > 0) up++; else if (c.chg24 < 0) dn++; sum += c.chg24; });
var avg = sum / arr.length;
var sorted = arr.slice().sort(function(a, b){ return b.chg24 - a.chg24; });
var top = sorted.filter(function(c){ return c.chg24 > 0; }).slice(0, 3);
var bot = sorted.filter(function(c){ return c.chg24 < 0; }).slice(-3).reverse();
function nm(c){ return (c.symbol ? String(c.symbol).toUpperCase() : (c.name || "")) + " " + pct(c.chg24); }
var d = new Date();
var dayTxt = d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" });
var timeTxt = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
var lines = [];
lines.push("نبض السوق — " + dayTxt + " · " + timeTxt);
lines.push("من " + arr.length + " عملة محمّلة في الصفحة: صاعدين " + up + " · نازلين " + dn + " · متوسط التغيّر " + pct(avg));
if (top.length) lines.push("أعلى صاعدين: " + top.map(nm).join(" · "));
if (bot.length) lines.push("أعلى نازلين: " + bot.map(nm).join(" · "));
var btc = arr.filter(function(c){ return String(c.symbol).toUpperCase() === "BTC"; })[0];
if (btc && btc.price != null) {
var egp = (egpRate ? " (حوالي ج.م " + Number(btc.price * egpRate).toLocaleString("en-US", { maximumFractionDigits: 0 }) + " بتحويل حسابي)" : "");
lines.push("بيتكوين: " + fmtPrice(btc.price) + egp);
}
lines.push("المصدر: " + (state.source || "CoinGecko") + " · التفاصيل: https://mahmoud11ashraf22-code.github.io/nabd-souq/#crypto");
return lines.join("\n");
}
var canShare = false;
try { canShare = !!navigator.share && window.matchMedia && window.matchMedia("(max-width:720px)").matches; } catch (e) { canShare = false; }
if (canShare) { sumBtn.textContent = "شارك الملخص"; sumBtn.setAttribute("aria-label", "شارك ملخص سوق العملات الرقمية"); }
sumBtn.addEventListener("click", function(){
var txt = marketSummary();
if (!txt) { toast("لسه الأسعار ما وصلتش — جرّب بعد ثانية."); return; }
if (canShare) {
try {
navigator.share({ text: txt }).catch(function(){ copyText(txt, "الملخص اتنسخ — الصقه في واتساب أو تليجرام"); });
return;
} catch (e) {}
}
copyText(txt, "الملخص اتنسخ — الصقه في واتساب أو تليجرام");
});
})();
$("searchInput").addEventListener("input", function(e){ state.query = e.target.value; render(); });
var CHIPS = ["All","Gainers","Losers","W7","Favs"];
CHIPS.forEach(function(k){
var el = $("chip" + k); if (!el) return;
el.addEventListener("click", function(){
state.filter = k === "All" ? "all" : (k === "Gainers" ? "gainers" : (k === "Losers" ? "losers" : (k === "W7" ? "w7" : "favs")));
CHIPS.forEach(function(x){ var b = $("chip" + x); if (b) b.setAttribute("aria-pressed", String(x === k)); });
render();
});
});
document.querySelectorAll("thead th[data-sort]").forEach(function(th){
th.addEventListener("click", function(){
var key = th.getAttribute("data-sort");
if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; }
document.querySelectorAll("thead th").forEach(function(x){ x.removeAttribute("data-active"); x.removeAttribute("data-dir"); });
th.setAttribute("data-active", "true");
th.setAttribute("data-dir", state.dir === -1 ? "down" : "up");
try { localStorage.setItem("nabd.cryptosort.v1", JSON.stringify({ k: state.sort, d: state.dir })); } catch (e) {}
render();
});
});
(function () {
try {
var raw = localStorage.getItem("nabd.cryptosort.v1");
if (!raw) return;
var o = JSON.parse(raw);
if (!o || !o.k) return;
var th = document.querySelector('thead th[data-sort="' + o.k + '"]');
if (!th) return;
state.sort = o.k;
state.dir = (o.d === 1 || o.d === -1) ? o.d : -1;
document.querySelectorAll("thead th").forEach(function (x) { x.removeAttribute("data-active"); x.removeAttribute("data-dir"); });
th.setAttribute("data-active", "true");
th.setAttribute("data-dir", state.dir === -1 ? "down" : "up");
render();
} catch (e) {}
})();
$("tableBody").addEventListener("click", function(e){
var go1 = e.target.closest("[data-fcgo]");
if (go1) { e.stopPropagation(); location.hash = "c/" + go1.getAttribute("data-fcgo"); return; }
var st = e.target.closest("[data-coinfav]");
if (st) { e.stopPropagation(); toggleCFav(st.getAttribute("data-coinfav")); return; }
var tr = e.target.closest("tr[data-id]"); if (tr) toggle(tr.getAttribute("data-id"));
});
$("cardList").addEventListener("click", function(e){
var go2 = e.target.closest("[data-fcgo]");
if (go2) { e.stopPropagation(); location.hash = "c/" + go2.getAttribute("data-fcgo"); return; }
var st = e.target.closest("[data-coinfav]");
if (st) { e.stopPropagation(); toggleCFav(st.getAttribute("data-coinfav")); return; }
var el = e.target.closest("[data-id]"); if (el) toggle(el.getAttribute("data-id"));
});
document.addEventListener("keydown", function(e){
if ((e.key === "Enter" || e.key === " ") && e.target.matches("tr[data-id], .card[data-id]")){
if (e.target.querySelector && e.target.querySelector("[data-coinfav]:focus")) return;
e.preventDefault(); toggle(e.target.getAttribute("data-id"));
}
});
document.addEventListener("visibilitychange", function(){
if (!AUTO_ON) return;
if (cryptoStarted && !document.hidden && state.lastAt && (Date.now() - state.lastAt > REFRESH_MS)) load({silent:true});
});
setInterval(function(){ if (!AUTO_ON) return; if (cryptoStarted && !document.hidden && !state.demo) load({silent:true}); }, REFRESH_MS);
var AUTO_KEY = "nabd.auto.v1";
var AUTO_ON = (function () { try { return localStorage.getItem(AUTO_KEY) !== "0"; } catch (e) { return true; } })();
function applyAutoUI() {
var b = $("autoToggle"), n = $("autoNow");
if (b) { b.setAttribute("aria-pressed", String(AUTO_ON)); b.textContent = AUTO_ON ? "تحديث تلقائي: شغال" : "تحديث تلقائي: موقوف"; }
if (n) n.style.display = AUTO_ON ? "none" : "";
}
(function () {
var b = $("autoToggle");
if (b) b.addEventListener("click", function () {
AUTO_ON = !AUTO_ON;
try { localStorage.setItem(AUTO_KEY, AUTO_ON ? "1" : "0"); } catch (e) {}
applyAutoUI();
try { if (typeof freshKind !== "undefined" && freshKind) setFreshness(freshKind, $("freshText").textContent); } catch (e) {}
toast(AUTO_ON ? "رجع التحديث التلقائي — كل 60 ثانية" : "وقفت التحديث التلقائي — الأسعار ثابتة لحد ما تدوس «حدّث الآن»");
});
var n = $("autoNow");
if (n) n.addEventListener("click", function () {
n.disabled = true; n.textContent = "جارٍ التحديث…";
load({ silent: true });
setTimeout(function () { n.disabled = false; n.textContent = "حدّث الآن"; }, 1200);
});
applyAutoUI();
})();
function cryptoStart(){
if (cryptoStarted) return;
cryptoStarted = true;
var tb = $("tableBody"), cl = $("cardList");
if (tb && !tb.querySelector("tr")) tb.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--muted)">جارٍ تحميل أسعار العملات…</td></tr>';
if (cl && !cl.querySelector("[data-id]")) cl.innerHTML = '<p class="note">جارٍ تحميل أسعار العملات…</p>';
var snap = snapLoad();
if (snap) {
state.coins = snap.coins;
state.source = snap.src || state.source;
state.lastAt = snap.at;
try { applyGlobal(null); } catch (e) {}
try { markSource(); } catch (e) {}
try { render(); } catch (e) {}
setFreshness("stale", "أسعار محفوظة من " + snapWhen(snap.at) + " — بحدّثها دلوقتي");
load({ silent: true });
} else {
load();
}
}
window.__cryptoStart = cryptoStart;
window.__coinMeta = function () {
var out = {};
(state.coins || []).forEach(function (c) {
out[c.id] = { ar: (COIN_AR[c.id] || "").split(" ")[0], en: c.name || "", sym: (c.symbol || "").toUpperCase(), src: state.source || "", upd: srcStamp(c.updated), demo: !!state.demo, price: (c.price != null && isFinite(c.price)) ? Number(c.price) : null, chg24: (c.chg24 != null && isFinite(c.chg24)) ? Number(c.chg24) : null, pageAt: state.lastAt || null, high: (c.high != null && isFinite(c.high)) ? Number(c.high) : null, low: (c.low != null && isFinite(c.low)) ? Number(c.low) : null };
});
for (var k in COIN_AR) if (!out[k]) out[k] = { ar: String(COIN_AR[k] || "").split(" ")[0], en: "", sym: "", src: "", upd: "", demo: false };
return out;
};
})();

/* سجل الأسواق — كل رمز هنا تم التحقق من وجوده على TradingView */
window.MK = [
{c:"EG",n:"مصر",r:"me",ex:"البورصة المصرية",cur:"EGP",wb:"EGY",o:"https://www.egx.com.eg",d:["https://www.egx.com.eg/en/prices.aspx","https://www.egx.com.eg/en/MarketSummry.aspx"],dn:["أسعار اليوم — مراقبة السوق","ملخص السوق اليومي"],
i:[["EGX:EGX30","EGX 30"]],
s:[["EGX:COMI","البنك التجاري الدولي"],["EGX:ETEL","المصرية للاتصالات"],["EGX:HRHO","إي إف جي القابضة"],["EGX:SWDY","السويدي إليكتريك"],["EGX:TMGH","طلعت مصطفى"],["EGX:ABUK","أبو قير للأسمدة"],["EGX:EAST","الشرقية إيسترن كومباني"],["EGX:ORAS","أوراسكوم للإنشاء"],["EGX:SKPC","سيدي كرير للبتروكيماويات"],["EGX:MFPC","موبكو للأسمدة"]]},
{c:"SA",qw:0,n:"السعودية",r:"me",ex:"السوق المالية السعودية (تداول)",cur:"SAR",wb:"SAU",o:"https://www.saudiexchange.sa",d:["https://www.saudiexchange.sa/wps/portal/tadawul/market-prices/equities"],dn:["أسعار الأسهم — السوق الرسمي"],b:1,
i:[["TADAWUL:TASI","تاسي"]],
s:[["TADAWUL:2222","أرامكو السعودية"],["TADAWUL:1120","مصرف الراجحي"],["TADAWUL:2010","سابك"],["TADAWUL:7010","الاتصالات السعودية"],["TADAWUL:1180","البنك الأهلي السعودي"],["TADAWUL:2280","المراعي"],["TADAWUL:1211","معادن"],["TADAWUL:2082","أكوا باور"],["TADAWUL:1010","بنك الرياض"]]},
{c:"US",wIdx:0,n:"الولايات المتحدة",r:"am",ex:"ناسداك ونيويورك",cur:"USD",wb:"USA",o:"https://www.nyse.com",d:["https://www.nasdaq.com/market-activity/stocks/aapl","https://www.sec.gov/edgar/search/"],dn:["صفحة سعر السهم على ناسداك","بحث الإفصاحات الرسمية SEC EDGAR"],
i:[["SP:SPX","S&P 500"],["DJ:DJI","داو جونز"],["NASDAQ:NDX","ناسداك 100"]],
s:[["NASDAQ:AAPL","أبل"],["NASDAQ:MSFT","مايكروسوفت"],["NASDAQ:NVDA","إنفيديا"],["NASDAQ:AMZN","أمازون"],["NASDAQ:GOOGL","ألفابت"],["NASDAQ:META","ميتا"],["NASDAQ:TSLA","تسلا"],["NASDAQ:AVGO","برودكوم"],["NYSE:JPM","جيه بي مورجان"],["NYSE:V","فيزا"]]},
{c:"AE",qw:0,n:"الإمارات",r:"me",ex:"سوق دبي وسوق أبوظبي",cur:"AED",wb:"ARE",o:"https://www.dfm.ae",b:1,
i:[["DFM:DFMGI","مؤشر سوق دبي"],["ADX:FADGI","مؤشر سوق أبوظبي"]],
s:[["DFM:EMAAR","إعمار العقارية"],["DFM:EMIRATESNBD","بنك الإمارات دبي الوطني"],["DFM:DIB","بنك دبي الإسلامي"],["ADX:FAB","بنك أبوظبي الأول"],["ADX:EAND","إي آند"],["ADX:ADCB","بنك أبوظبي التجاري"],["ADX:IHC","القابضة الدولية"],["DFM:DEWA","ديوا (كهرباء ومياه دبي)"],["DFM:DU","دو (اتصالات الإمارات)"],["DFM:MASQ","بنك المشرق"]]},
{c:"QA",qw:0,n:"قطر",r:"me",ex:"بورصة قطر",cur:"QAR",wb:"QAT",o:"https://www.qe.com.qa",
i:[["QSE:GNRI","مؤشر بورصة قطر"]],
s:[["QSE:QNBK","بنك قطر الوطني"],["QSE:IQCD","صناعات قطر"],["QSE:QEWS","الكهرباء والماء القطرية"],["QSE:CBQK","البنك التجاري القطري"],["QSE:QIBK","بنك قطر الإسلامي"],["QSE:ORDS","أوريدو"],["QSE:ERES","إزدان القابضة"],["QSE:QGTS","ناقلات"],["QSE:MARK","مصرف الريان"]]},
{c:"KW",n:"الكويت",r:"me",ex:"بورصة الكويت",cur:"KWD",wb:"KWT",o:"https://www.boursakuwait.com.kw",b:1,
i:[["KSE:BKP","مؤشر السوق الأول"]],
s:[["KSE:NBK","بنك الكويت الوطني"],["KSE:ZAIN","زين"],["KSE:KFH","بيت التمويل الكويتي"],["KSE:BOUBYAN","بنك بوبيان"],["KSE:MABANEE","مباني"],["KSE:GBK","بنك الخليج"],["KSE:WARBABANK","بنك وربة"],["KSE:CBK","البنك التجاري الكويتي"]]},
{c:"OM",qw:0,n:"عُمان",r:"me",ex:"بورصة مسقط",cur:"OMR",wb:"OMN",o:"https://www.msx.om",
i:[["MSX:MSX30","مؤشر مسقط 30"]],
s:[["MSX:BKMB","بنك مسقط"],["MSX:OQGN","أوكيو للغاز"],["MSX:OQEP","أوكيو للاستكشاف والإنتاج"],["MSX:BKSB","بنك صحار الدولي"],["MSX:OMIF","عمان الهند للأسمدة"],["MSX:ASCO","أسيد للشحن"],["MSX:OTEL","عمانتل"],["MSX:NBOB","بنك عمان الوطني"]]},
{c:"MA",n:"المغرب",r:"me",ex:"الدار البيضاء",cur:"MAD",wb:"MAR",o:"https://www.casablanca-bourse.com",
i:[["CSEMA:MASI","مازي"]],
s:[["CSEMA:IAM","اتصالات المغرب"],["CSEMA:ATW","التجاري وفا بنك"],["CSEMA:BCP","البنك الشعبي"],["CSEMA:MNG","مناجم"],["CSEMA:MSA","مرسى المغرب"],["CSEMA:BOA","بنك أفريقيا"],["CSEMA:LHM","هولسيم المغرب"],["CSEMA:TQM","طاقة المغرب"]]},
{c:"KE",qw:0,n:"كينيا",r:"me",ex:"بورصة نيروبي",cur:"KES",wb:"KEN",o:"https://www.nse.co.ke",
i:[],
s:[["NSEKE:SCOM","سافاري كوم"],["NSEKE:KCB","بنك كينيا التجاري"],["NSEKE:EQTY","إيكويتي جروب"],["NSEKE:EABL","شرق أفريقيا للجعة"],["NSEKE:COOP","بنك التعاون الكيني"],["NSEKE:KPC","خط أنابيب كينيا"],["NSEKE:ABSA","بنك أبسا كينيا"],["NSEKE:NCBA","مجموعة إن سي بي إيه"]]},
{c:"TR",qw:0,n:"تركيا",r:"me",ex:"بورصة إسطنبول",cur:"TRY",wb:"TUR",o:"https://www.borsaistanbul.com",
i:[["BIST:XU100","بيست 100"]],
s:[["BIST:THYAO","الخطوط التركية"],["BIST:ASELS","أسلسان"],["BIST:GARAN","بنك غارانتي"],["BIST:BIMAS","بي إم"],["BIST:KCHOL","كوتش القابضة"],["BIST:EREGL","إردمير"],["BIST:SISE","شيشه جام"],["BIST:QNBTR","بنك قطر الوطني تركيا"],["BIST:TUPRS","تورباس"],["BIST:ENKAI","إنكا للإنشاء"]]},
{c:"GB",qw:0,n:"بريطانيا",r:"eu",ex:"بورصة لندن",cur:"GBP",wb:"GBR",o:"https://www.londonstockexchange.com/indices/ftse-100",
i:[["FTSE:UKX","فوتسي 100"]],
s:[["LSE:SHEL","شل"],["LSE:AZN","أسترازينيكا"],["LSE:HSBA","إتش إس بي سي"],["LSE:ULVR","يونيليفر"],["LSE:RIO","ريو تينتو"],["LSE:GSK","جي إس كي"],["LSE:BATS","بريتيش أمريكان توباكو"],["LSE:BARC","باركليز"],["LSE:DGE","دياجيو"]]},
{c:"DE",n:"ألمانيا",r:"eu",ex:"بورصة فرانكفورت (Xetra)",cur:"EUR",wb:"DEU",o:"https://www.xetra.com",
i:[["XETR:DAX","داكس 40"]],
s:[["XETR:SAP","ساب"],["XETR:SIE","سيمنز"],["XETR:ALV","أليانز"],["XETR:BMW","بي إم دبليو"],["XETR:VOW3","فولكس فاجن"],["XETR:DTE","دويتشه تيليكوم"],["XETR:BAS","باسف"],["XETR:MBG","مرسيدس بنز"],["XETR:DBK","دويتشه بنك"],["XETR:IFX","إنفينيون"]]},
{c:"FR",n:"فرنسا",r:"eu",ex:"يورونكست باريس",cur:"EUR",wb:"FRA",o:"https://www.euronext.com",
i:[["EURONEXT:PX1","كاك 40"]],
s:[["EURONEXT:MC","إل في إم إتش"],["EURONEXT:TTE","توتال إنرجي"],["EURONEXT:SAN","سانوفي"],["EURONEXT:BNP","بي إن بي باريبا"],["EURONEXT:OR","لوريال"]]},
{c:"NL",n:"هولندا",r:"eu",ex:"يورونكست أمستردام",cur:"EUR",wb:"NLD",o:"https://www.euronext.com",
i:[["EURONEXT:AEX","إيه إي إكس"]],
s:[["EURONEXT:ASML","إيه إس إم إل"],["EURONEXT:INGA","آي إن جي"],["EURONEXT:HEIA","هاينكن"],["EURONEXT:ADYEN","أدين"]]},
{c:"ES",n:"إسبانيا",r:"eu",ex:"البورصة الإسبانية",cur:"EUR",wb:"ESP",o:"https://www.bolsasymercados.es",
i:[["BME:IBC","إيبكس 35"]],
s:[["BME:SAN","سانتاندير"],["BME:ITX","إنديتكس"],["BME:IBE","إيبيردرولا"],["BME:BBVA","بي بي في إيه"],["BME:CABK","كايكسا بنك"]]},
{c:"IT",n:"إيطاليا",r:"eu",ex:"بورصة ميلانو",cur:"EUR",wb:"ITA",o:"https://www.borsaitaliana.it",
i:[],
s:[["MIL:ENI","إني"],["MIL:ISP","إنتيزا سان باولو"],["MIL:UCG","يونيكريديت"],["MIL:ENEL","إينيل"],["MIL:STLAM","ستيلانتس"],["MIL:G","جنرالي"],["MIL:RACE","فيراري"],["MIL:STMMI","إس تي ميكروإلكترونيكس"],["MIL:PST","البريد الإيطالي"]]},
{c:"CH",n:"سويسرا",r:"eu",ex:"SIX السويسرية",cur:"CHF",wb:"CHE",o:"https://www.six-group.com",
i:[["SIX:SMI","إس إم آي"]],
s:[["SIX:NESN","نستله"],["SIX:NOVN","نوفارتس"],["SIX:UBSG","يو بي إس"],["SIX:ZURN","زيوريخ للتأمين"]]},
{c:"SE",n:"السويد",r:"eu",ex:"ناسداك ستوكهولم",cur:"SEK",wb:"SWE",o:"https://www.nasdaqomxnordic.com",
i:[["OMXSTO:OMXS30","أو إم إكس 30"]],
s:[["OMXSTO:VOLV_B","فولفو"],["OMXSTO:ABB","إيه بي بي"],["OMXSTO:INVE_B","إنفستور ب"],["OMXSTO:INVE_A","إنفستور أ"],["OMXSTO:ATCO_B","أطلس كوبكو ب"]]},
{c:"NO",n:"النرويج",r:"eu",ex:"أوسلو بورس",cur:"NOK",wb:"NOR",o:"https://www.euronext.com/en/markets/oslo",
i:[["OSL:OSEBX","أوسيبكس"]],
s:[["OSL:EQNR","إكوينور"],["OSL:DNB","دي إن بي"],["OSL:TEL","تيلينور"],["OSL:NHY","نورسك هيدرو"],["OSL:KOG","كونجسبرج جروب"],["OSL:AKRBP","أكر بي بي"],["OSL:GJF","جينسيديج فورسيكرينج"],["OSL:VAR","فار إنرجي"]]},
{c:"DK",n:"الدنمارك",r:"eu",ex:"ناسداك كوبنهاجن",cur:"DKK",wb:"DNK",o:"https://www.nasdaqomxnordic.com",
i:[["OMXCOP:OMXC25","أو إم إكس سي 25"]],
s:[["OMXCOP:NOVO_B","نوفو نورديسك"],["OMXCOP:MAERSK_B","ميرسك"],["OMXCOP:DSV","دي إس في"],["OMXCOP:ORSTED","أورستد"],["OMXCOP:NDA_DK","بنك نورديا"],["OMXCOP:MAERSK_A","ميرسك أ"],["OMXCOP:DANSKE","دانسكه بنك"],["OMXCOP:GMAB","جينماب"],["OMXCOP:NSIS_B","نوفونيسيس ب"]]},
{c:"FI",n:"فنلندا",r:"eu",ex:"ناسداك هلسنكي",cur:"EUR",wb:"FIN",o:"https://www.nasdaqomxnordic.com",
i:[["OMXHEX:OMXH25","أو إم إكس إتش 25"]],
s:[["OMXHEX:NOKIA","نوكيا"],["OMXHEX:NESTE","نيستي"],["OMXHEX:FORTUM","فورتوم"],["OMXHEX:UPM","يوبي إم"],["OMXHEX:NDA_FI","بنك نورديا"],["OMXHEX:ERIBR","إريكسون ب"],["OMXHEX:KNEBV","كوني"],["OMXHEX:SAMPO","سامبو"],["OMXHEX:TELIA1","تليا"]]},
{c:"PL",n:"بولندا",r:"eu",ex:"بورصة وارسو",cur:"PLN",wb:"POL",o:"https://www.gpw.pl",
i:[["GPW:WIG20","فيج 20"]],
s:[["GPW:PKN","أورلن"],["GPW:PKO","بي كيه أو"],["GPW:PZU","بي زو يو"],["GPW:KGH","كيه جي إتش إم"],["GPW:DNP","دينو"]]},
{c:"GR",n:"اليونان",r:"eu",ex:"بورصة أثينا",cur:"EUR",wb:"GRC",o:"https://www.athexgroup.gr",
i:[["ATHEX:GD","مؤشر أثينا المركب"]],
s:[["ATHEX:ETE","البنك الوطني اليوناني"],["ATHEX:OPAP","أوباب"],["ATHEX:PPC","شركة الكهرباء"],["ATHEX:ALPHA","ألفا بنك"],["ATHEX:EEE","كوكاكولا إتش بي سي"],["ATHEX:EUROB","يوروبانك"],["ATHEX:TPEIR","بنك بيرايوس"],["ATHEX:HTO","هيلينيك تيليكوم"],["ATHEX:ALWN","ألوين"]]},
{c:"PT",n:"البرتغال",r:"eu",ex:"يورونكست لشبونة",cur:"EUR",wb:"PRT",o:"https://www.euronext.com",
i:[["EURONEXT:PSI20","بي إس آي 20"]],
s:[["EURONEXT:EDP","إي دي بي"],["EURONEXT:GALP","غالب إنرجيا"],["EURONEXT:JMT","جيرونيمو مارتينز"],["EURONEXT:SON","سوناي"]]},
{c:"BE",n:"بلجيكا",r:"eu",ex:"يورونكست بروكسل",cur:"EUR",wb:"BEL",o:"https://www.euronext.com",
i:[["EURONEXT:BEL20","بي إل 20"]],
s:[["EURONEXT:ABI","إيه بي إنبيف"],["EURONEXT:KBC","كيه بي سي"],["EURONEXT:UCB","يو سي بي"],["EURONEXT:UMI","أوميكور"]]},
{c:"AT",n:"النمسا",r:"eu",ex:"بورصة فيينا",cur:"EUR",wb:"AUT",o:"https://www.wienerborse.at",
i:[["VIE:ATX","إيه تي إكس"]],
s:[["VIE:EBS","إرستي"],["VIE:OMV","أو إم في"],["VIE:VOE","فوست ألبين"],["VIE:ANDR","أندريتز"]]},
{c:"RU",n:"روسيا",r:"eu",ex:"بورصة موسكو",cur:"RUB",wb:"RUS",o:"https://www.moex.com",
i:[["MOEX:IMOEX","مؤشر موسكو"]],
s:[["MOEX:SBER","سبيربنك"],["MOEX:GAZP","جازبروم"],["MOEX:LKOH","لوك أويل"],["MOEX:ROSN","روسنفت"]]},
{c:"JP",qw:0,n:"اليابان",r:"as",ex:"بورصة طوكيو",cur:"JPY",wb:"JPN",o:"https://www.jpx.co.jp/english/markets/indices/",
i:[["TVC:NI225","نيكاي 225"]],
s:[["TSE:7203","تويوتا"],["TSE:6758","سوني"],["TSE:9984","سوفت بانك"],["TSE:6861","كينس"],["TSE:8306","ميتسوبيشي يو إف جي"],["TSE:9432","إن تي تي"]]},
{c:"CN",n:"الصين",r:"as",ex:"شنغهاي وشنتشن",cur:"CNY",wb:"CHN",o:"http://www.sse.com.cn",
i:[["SSE:000001","شنغهاي المركب"],["SZSE:399001","شنتشن المركب"]],
s:[["SSE:601398","آي سي بي سي"],["SSE:600519","موتاي"],["SSE:601318","بينج آن"],["SSE:600036","بنك ميرشانتس"],["SZSE:000858","ووليانجيه"],["SZSE:300750","كاتل"],["SSE:688825","سي إم إكس"],["SSE:601288","البنك الزراعي الصيني"],["SSE:601939","بنك التعمير الصيني"],["SSE:601857","بتروتشاينا"]]},
{c:"HK",qw:0,n:"هونغ كونغ",r:"as",ex:"بورصة هونغ كونغ",cur:"HKD",wb:"HKG",o:"https://www.hkex.com.hk",
i:[["TVC:HSI","هانغ سينغ"]],
s:[["HKEX:700","تينسنت"],["HKEX:9988","علي بابا"],["HKEX:1299","إيه آي إيه"],["HKEX:3690","ميتوان"],["HKEX:5","إتش إس بي سي"],["HKEX:941","تشاينا موبايل"]]},
{c:"TW",qw:0,n:"تايوان",r:"as",ex:"بورصة تايوان",cur:"TWD",wb:"TWN",o:"https://www.twse.com.tw",
i:[],
s:[["TWSE:2330","تي إس إم سي"],["TWSE:2317","هون هاي"],["TWSE:2412","تشونغهوا تيليكوم"],["TWSE:2454","ميدياتك"],["TWSE:2881","فوبون"],["TWSE:2308","دلتا إلكترونيكس"],["TWSE:3711","إيه إس إي تكنولوجي"],["TWSE:2882","كاثاي فاينانشال"],["TWSE:1301","فورموزا بلاستيكس"]]},
{c:"KR",qw:0,n:"كوريا الجنوبية",r:"as",ex:"بورصة كوريا",cur:"KRW",wb:"KOR",o:"https://www.krx.co.kr",b:1,
i:[["KRX:KOSPI","كوسبي"]],
s:[["KRX:005930","سامسونج"],["KRX:000660","إس كي هاينكس"],["KRX:005380","هيونداي موتور"],["KRX:035420","نافير"],["KRX:051910","إل جي كيم"],["KRX:000270","كيا موتورز"],["KRX:402340","إس كي سكوير"],["KRX:373220","إل جي إنرجي سوليوشن"],["KRX:068270","سلتريون"],["KRX:009150","سامسونج إلكترو-ميكانيكس"]]},
{c:"IN",n:"الهند",r:"as",ex:"بورصة الهند الوطنية",cur:"INR",wb:"IND",o:"https://www.nseindia.com",b:1,
i:[["NSE:NIFTY","نيفتي 50"],["BSE:SENSEX","سينسكس"]],
s:[["NSE:RELIANCE","ريلاينس"],["NSE:TCS","تي سي إس"],["NSE:HDFCBANK","بنك إتش دي إف سي"],["NSE:INFY","إنفوسيس"],["NSE:ICICIBANK","آي سي آي سي آي"],["NSE:SBIN","بنك الدولة الهندي"],["NSE:BHARTIARTL","بهارتي أيرتل"],["NSE:JPL","جيو بلاتفورمز"],["NSE:BAJFINANCE","باجاج فاينانس"],["NSE:LT","لارسن أند توبرو"]]},
{c:"PK",qw:0,n:"باكستان",r:"as",ex:"بورصة كراتشي",cur:"PKR",wb:"PAK",o:"https://www.psx.com.pk",
i:[["PSX:KSE100","كيه إس إي 100"]],
s:[["PSX:OGDC","أو جي دي سي"],["PSX:LUCK","لاكي سمنت"],["PSX:MCB","إم سي بي بنك"],["PSX:MEBL","ميزان بنك"],["PSX:FFC","فوجي للأسمدة"],["PSX:MARI","ماري إنرجيز"],["PSX:UBL","بنك المتحدة"],["PSX:PPL","باكستان بتروليوم"]]},
{c:"SG",qw:0,n:"سنغافورة",r:"as",ex:"بورصة سنغافورة",cur:"SGD",wb:"SGP",o:"https://www.sgx.com",
i:[],
s:[["SGX:D05","دي بي إس"],["SGX:O39","أو سي بي سي"],["SGX:U11","يونايتد أوفرسيز بنك"],["SGX:Z74","سينجتل"],["SGX:9CI","كابيتالاند للاستثمار"]]},
{c:"MY",qw:0,n:"ماليزيا",r:"as",ex:"بورصة ماليزيا",cur:"MYR",wb:"MYS",o:"https://www.bursamalaysia.com",b:1,
i:[["FTSEMYX:FBMKLCI","كيه إل سي آي"]],
s:[["MYX:MAYBANK","مايبانك"],["MYX:PBBANK","بابليك بنك"],["MYX:TENAGA","تيناجا"],["MYX:CIMB","سي آي إم بي"],["MYX:IHH","آي إتش إتش"],["MYX:AXIATA","أكسياتا"],["MYX:PMETAL","بريس ميتال"],["MYX:HLBANK","هونج ليونج بنك"],["MYX:SDG","إس دي جوثري"]]},
{c:"ID",n:"إندونيسيا",r:"as",ex:"بورصة إندونيسيا",cur:"IDR",wb:"IDN",o:"https://www.idx.co.id",b:1,
i:[["IDX:COMPOSITE","المؤشر المركب"]],
s:[["IDX:BBCA","بي سي إيه"],["IDX:BBRI","بي آر آي"],["IDX:TLKM","تيلكوم"],["IDX:ASII","أسترا"],["IDX:BMRI","مانديري"],["IDX:BREN","باريتو رينيوابلز"],["IDX:DCII","دي سي آي إندونيسيا"],["IDX:AMMN","أمان مينيرال"],["IDX:BYAN","بيان ريسورسز"]]},
{c:"TH",qw:0,n:"تايلاند",r:"as",ex:"بورصة تايلاند",cur:"THB",wb:"THA",o:"https://www.set.or.th",
i:[["SET:SET","مؤشر تايلاند"]],
s:[["SET:PTT","بي تي تي"],["SET:AOT","مطارات تايلاند"],["SET:CPALL","سي بي آل"],["SET:KBANK","كيه بنك"],["SET:ADVANC","إيه آي إس"]]},
{c:"PH",qw:0,n:"الفلبين",r:"as",ex:"بورصة الفلبين",cur:"PHP",wb:"PHL",o:"https://www.pse.com.ph",
i:[["PSE:PSEI","بي إس إي آي"]],
s:[["PSE:SM","إس إم"],["PSE:BDO","بي دي أو"],["PSE:ALI","أيالا"],["PSE:TEL","بي إل دي تي"],["PSE:JFC","جوليبي"],["PSE:AC","أيالا كورب"],["PSE:URC","يونيفرسال روبينا"],["PSE:ICT","المحطات الدولية للحاويات"],["PSE:BPI","بنك جزر الفلبين"],["PSE:GCASH","ماينت (جي كاش)"]]},
{c:"VN",qw:0,n:"فيتنام",r:"as",ex:"بورصة هوشي منه",cur:"VND",wb:"VNM",o:"https://www.hsx.vn",
i:[["HOSE:VNINDEX","في إن إندكس"]],
s:[["HOSE:VCB","فيتكوم بنك"],["HOSE:VIC","فين جروب"],["HOSE:VNM","فيناميلك"],["HOSE:HPG","هوا فات"],["HOSE:FPT","إف بي تي"],["HOSE:VHM","فينهومز"],["HOSE:CTG","بنك فيتنام للصناعة والتجارة"],["HOSE:BID","بنك الاستثمار والتنمية"],["HOSE:TCB","بنك فيتنام التقني التجاري"],["HOSE:VPB","بنك فيتنام للازدهار"]]},
{c:"AU",n:"أستراليا",r:"oc",ex:"البورصة الأسترالية",cur:"AUD",wb:"AUS",o:"https://www.asx.com.au",
i:[["ASX:XJO","إس آند بي ASX 200"]],
s:[["ASX:CBA","كومنولث بنك"],["ASX:BHP","بي إتش بي"],["ASX:CSL","سي إس إل"],["ASX:WBC","ويستباك"],["ASX:ANZ","مجموعة إيه إن زد"]]},
{c:"NZ",qw:0,n:"نيوزيلندا",r:"oc",ex:"بورصة نيوزيلندا",cur:"NZD",wb:"NZL",o:"https://www.nzx.com",
i:[],
s:[["NZX:FPH","فيشر وبايكل"],["NZX:AIR","إير نيوزيلاند"],["NZX:SPK","سبارك"],["NZX:FBU","فليتشر"],["NZX:GMT","جودمان العقارية"],["NZX:SUM","سومرست"],["NZX:AIA","مطار أوكلاند الدولي"],["NZX:MEL","ميريديان إنرجي"],["NZX:FCT","إف آند سي للاستثمار"],["NZX:IFT","إنفراتيل"]]},
{c:"CA",n:"كندا",r:"am",ex:"بورصة تورونتو",cur:"CAD",wb:"CAN",o:"https://www.tsx.com",
i:[["TSX:TSX","إس آند بي TSX"]],
s:[["TSX:RY","رويال بنك"],["TSX:TD","تي دي"],["TSX:ENB","إنبريدج"],["TSX:SHOP","شوبيفاي"],["TSX:CNQ","كنديان ناتشورال"],["TSX:BNS","بنك نوفا سكوشيا"]]},
{c:"BR",n:"البرازيل",r:"am",ex:"بورصة B3",cur:"BRL",wb:"BRA",o:"https://www.b3.com.br",
i:[["BMFBOVESPA:IBOV","بوفيسبا"]],
s:[["BMFBOVESPA:VALE3","فالي"],["BMFBOVESPA:PETR4","بتروبراس"],["BMFBOVESPA:ITUB4","إيتاو"],["BMFBOVESPA:BBAS3","بنك البرازيل"],["BMFBOVESPA:ABEV3","أمبيف"]]},
{c:"AR",n:"الأرجنتين",r:"am",ex:"بورصة بيونس آيرس",cur:"ARS",wb:"ARG",o:"https://www.byma.com.ar",
i:[],
s:[["BCBA:GGAL","جاليسيا"],["BCBA:YPFD","واي بي إف"],["BCBA:PAMP","بامبا للطاقة"],["BCBA:TXAR","تيرنيوم الأرجنتين"],["BCBA:BMA","بنك ماكرو"]]},
{c:"CL",n:"تشيلي",r:"am",ex:"بورصة سانتياغو",cur:"CLP",wb:"CHL",o:"https://www.bolsadesantiago.com",
i:[["BCS:MXIPSAGC","MSCI IPSA (مع التوزيعات)"]],
s:[["BCS:SQM_B","إس كيو إم"],["BCS:CHILE","بنك تشيلي"],["BCS:CENCOSUD","سينكوسود"],["BCS:COPEC","إمبريساس كوبيك"],["BCS:FALABELLA","فالابيلا"]]},
{c:"CO",n:"كولومبيا",r:"am",ex:"بورصة كولومبيا",cur:"COP",wb:"COL",o:"https://www.bvc.com.co",
i:[["BVC:ICAP","كولكاب"]],
s:[["BVC:ECOPETROL","إيكوبترول"],["BVC:PFBCOLOM","بانكولومبيا"],["BVC:NUTRESA","جروب نوترسا"],["BVC:GRUPOARGOS","جروب أرجوس"],["BVC:BCOLOMBIA","جروب سيبيست"]]},
{c:"ZA",qw:0,n:"جنوب أفريقيا",r:"me",ex:"بورصة جوهانسبرغ",cur:"ZAR",wb:"ZAF",o:"https://www.jse.co.za",b:1,
i:[],
s:[["JSE:NPN","ناسبرز"],["JSE:FSR","فرست راند"],["JSE:SBK","ستاندرد بنك"],["JSE:MTN","إم تي إن"],["JSE:AGL","أنجلو أمريكان"],["JSE:BHG","مجموعة بي إتش بي"],["JSE:ANH","إيه بي إنبيف"],["JSE:BTI","بريتيش أمريكان توباكو"],["JSE:CFR","ريشمون"],["JSE:PRX","بروسوس"]]},
{c:"IL",n:"إسرائيل",r:"me",ex:"بورصة تل أبيب",cur:"ILS",wb:"ISR",o:"https://www.tase.co.il",
i:[["TASE:TA35","تا 35"]],
s:[["TASE:TEVA","تيفا"],["TASE:POLI","بنك لئومي"],["TASE:LUMI","بنك مزراحي"],["TASE:NICE","نايس"],["TASE:DSCT","بنك ديسكونت"],["TASE:ESLT","إلبيت سيستمز"],["TASE:TSEM","تاور لأشباه الموصلات"],["TASE:MZTF","مزراحي تفاحوت"],["TASE:PHOE","فينيكس المالية"]]},
{c:"SI",qw:0,n:"سلوفينيا",r:"eu",ex:"بورصة ليوبليانا",cur:"EUR",wb:"SVN",o:"https://www.ljse.si",
i:[["LJSE:SBITOP","إس بي آي توب"]],s:[["LJSE:KRKG","كركا"],["LJSE:NLBR","نوفا ليوبليانسكا بنكا"],["LJSE:PETG","بترول ليوبليانا"],["LJSE:ZVTG","زافاروفالنيتسا تريجلاف"],["LJSE:LKPG","ميناء كوبر"],["LJSE:POSR","سافا ري"],["LJSE:TLSG","تليكوم سلوفينيا"],["LJSE:SALR","سالوس"]]},
{c:"SK",qw:0,n:"سلوفاكيا",r:"eu",ex:"بورصة براتيسلافا",cur:"EUR",wb:"SVK",o:"https://www.bsse.sk",
i:[["BSSE:SAX","إس إيه إكس"]],s:[["BSSE:1TAT01DE","تاترا بنكا"],["BSSE:1SLP401E","أليانز سلوفاكيا للتأمين"],["BSSE:1TMR001E","تاتري ماونتن ريزورتس"],["BSSE:1GVR001E","جيفوركيان"],["BSSE:1SKF401E","زنتيفا"],["BSSE:1BSL01AE","بيوتيكا"],["BSSE:1GRT002E","جارفين القابضة"],["BSSE:1TSR01AE","سيتنو"]]},
{c:"RS",qw:0,n:"صربيا",r:"eu",ex:"بورصة بلغراد",cur:"RSD",wb:"SRB",o:"https://bgdx.rs",
i:[["BELEX:BELEX15","بيليكس 15"]],s:[["BELEX:AERO","مطار نيكولا تيسلا"],["BELEX:DINN","فيليب موريس للعمليات"],["BELEX:DINNPB","فيليب موريس (أسهم ممتازة)"],["BELEX:TGAS","ميسر تكنوجاس"],["BELEX:DNOS","دوناف للتأمين"],["BELEX:FINT","فينتل إنرجيا"],["BELEX:MTLC","ميتالاك"],["BELEX:JESV","يدينستفو سيفوينا"]]}
];
