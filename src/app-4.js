
/* ================= مساعد التنبؤ — قواعد واضحة على بيانات حقيقية ================= */
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
/* الحدود (أقل عدد حالات = 15، وأقل نسبة = 45%) مكتوبة في صفحة المنهجية جوه الصفحة نفسها.
   بنقراها من هناك بدل ما نكرر الرقم في الكود، فلو الحد اتغير في مكان واحد بيتغير هنا معاه. */
function fcRuleNum(id, dflt) {
try {
var el = document.getElementById(id);
var v = el ? parseFloat(String(el.textContent).replace(/[^0-9.]/g, "")) : NaN;
return (isFinite(v) && v > 0 && v <= 100) ? v : dflt;
} catch (e) { return dflt; }
}
var FC_MIN_N = fcRuleNum("fcMinCases", 15);
var FC_FLAT_PCT = 0.02; /* حد «عرضي» الأساسي لليوم الواحد؛ الحد الفعلي = الأساس × جذر المدة */
var FC_WEAK = fcRuleNum("fcWeakPct", 45) / 100;
var COINS = {
bitcoin: ["Bitcoin", "BTC", ["بيتكوين", "بتكوين", "بيتكوين", "بتكيون", "btc", "bitcoin", "بيت كوين"]],
ethereum: ["Ethereum", "ETH", ["ايثيريوم", "ايثريوم", "اثيريوم", "ايثريوم", "eth", "ethereum", "ايثر"]],
binancecoin: ["BNB", "BNB", ["bnb", "بينانس", "binance", "بي ان بي"]],
solana: ["Solana", "SOL", ["سولانا", "سول", "sol", "solana"]],
ripple: ["XRP", "XRP", ["ريبل", "اكس ار بي", "xrp", "ripple"]],
cardano: ["Cardano", "ADA", ["كاردانو", "كردانو", "ada", "cardano"]],
dogecoin: ["Dogecoin", "DOGE", ["دوجكوين", "دوج", "doge", "dogecoin"]],
chainlink: ["Chainlink", "LINK", ["تشين لينك", "تشاين لينك", "link", "chainlink"]],
"avalanche-2": ["Avalanche", "AVAX", ["افالانش", "افالانشي", "avax", "avalanche"]],
"the-open-network": ["Toncoin", "TON", ["تون", "تونكوين", "ton", "toncoin"]],
litecoin: ["Litecoin", "LTC", ["لايتكوين", "لايت كوين", "ltc", "litecoin"]],
polkadot: ["Polkadot", "DOT", ["بولكادوت", "بولكا", "dot", "polkadot"]],
"shiba-inu": ["Shiba Inu", "SHIB", ["شيبا", "شيبا اينو", "shib", "shiba"]],
near: ["NEAR Protocol", "NEAR", ["نير", "نير بروتوكول", "near"]],
aptos: ["Aptos", "APT", ["ابتوس", "أبتوس", "apt", "aptos"]],
arbitrum: ["Arbitrum", "ARB", ["اربيتروم", "أربيتروم", "arb", "arbitrum"]],
monero: ["Monero", "XMR", ["مونيرو", "xmr", "monero"]],
stellar: ["Stellar", "XLM", ["ستيلار", "ستيلر", "xlm", "stellar"]],
"bitcoin-cash": ["Bitcoin Cash", "BCH", ["بيتكوين كاش", "bch", "bitcoin cash"]],
"ethereum-classic": ["Ethereum Classic", "ETC", ["ايثيريوم كلاسيك", "etc", "ethereum classic"]],
cosmos: ["Cosmos", "ATOM", ["كوزموس", "اتوم", "atom", "cosmos"]],
algorand: ["Algorand", "ALGO", ["الجوراند", "الغوراند", "algo", "algorand"]],
filecoin: ["Filecoin", "FIL", ["فايلكوين", "fil", "filecoin"]],
tron: ["TRON", "TRX", ["ترون", "trx", "tron"]],
"pax-gold": ["PAX Gold (الذهب)", "PAXG", ["ذهب", "دهب", "الذهب", "gold", "paxg"]],
pepe: ["Pepe", "PEPE", ["بيبي", "بيبه", "pepe"]],
sui: ["Sui", "SUI", ["سوي", "سو ي", "sui"]],
aave: ["Aave", "AAVE", ["افيه", "ايفي", "aave"]]
};
var NO_DATA = [
["الدولار الأمريكي", ["دولار", "الدولار", "usd", "dollar", "امريكي"]],
["اليورو", ["يورو", "eur", "euro"]],
["الجنيه المصري", ["جنيه", "egp", "مصري"]],
["الريال السعودي", ["ريال", "sar", "سعودي"]],
["الذهب", ["ذهب", "gold", "دهب"]],
["الفضة", ["فضة", "silver"]],
["النفط", ["نفط", "بترول", "oil", "برنت"]],
["مؤشر EGX 30", ["egx", "egx30", "مصر", "البورصة المصرية"]],
["مؤشر تاسي", ["تاسي", "tasi", "تداول", "السعودية"]],
["S&P 500", ["s&p", "sp500", "ستاندرد", "امريكا"]],
["الداو جونز", ["داو", "dow", "داو جونز"]],
["ناسداك", ["ناسداك", "nasdaq"]],
["FTSE 100", ["ftse", "فوتسي", "بريطانيا"]],
["DAX", ["dax", "داكس", "المانيا"]],
["نيكاي", ["نيكاي", "nikkei", "اليابان"]]
];
var mem = {}, busy = {}, lastAns = null;
var FXPAIRS = {
"USDEGP": ["الدولار الأمريكي مقابل الجنيه المصري", "usd", "egp", "دولار"],
"EUREGP": ["اليورو مقابل الجنيه المصري", "eur", "egp", "يورو"],
"GBPEGP": ["الجنيه الإسترليني مقابل الجنيه المصري", "gbp", "egp", "استرليني"],
"SAREGP": ["الريال السعودي مقابل الجنيه المصري", "sar", "egp", "ريال"],
"AEDEGP": ["الدرهم الإماراتي مقابل الجنيه المصري", "aed", "egp", "درهم"],
"USDSAR": ["الدولار مقابل الريال السعودي", "usd", "sar", "دولار ريال"],
"EURUSD": ["اليورو مقابل الدولار", "eur", "usd", "يورو دولار"],
"USDAED": ["الدولار مقابل الدرهم الإماراتي", "usd", "aed", "دولار درهم"],
"USDJPY": ["الدولار مقابل الين الياباني", "usd", "jpy", "دولار ين"],
"USDCHF": ["الدولار مقابل الفرنك السويسري", "usd", "chf", "دولار فرنك"],
"USDCNY": ["الدولار مقابل اليوان الصيني", "usd", "cny", "دولار يوان"],
"USDTRY": ["الدولار مقابل الليرة التركية", "usd", "try", "دولار ليرة"]
};
var FX_KEY = "nabd.fc.fx.v3", FX_TTL = 6 * 60 * 60 * 1000;
var FX_PEG = {
USDSAR: "الدولار مربوط رسميًا بالريال السعودي عند 3.75 — ربط معلن من البنك المركزي السعودي (ساما)، ومعلن على موقعها الرسمي. عشان كده الحركة اليومية شبه معدومة والتوقع هنا مش مفيد عمليًا: الرقم اللي فوق مرجعي أكتر منه توقع.",
USDAED: "الدولار مربوط رسميًا بالدرهم الإماراتي عند 3.6725 — ربط معلن من مصرف الإمارات العربية المتحدة المركزي. عشان كده الحركة اليومية شبه معدومة والتوقع هنا مش مفيد عمليًا."
};
var CUR_WORDS = [["استرليني", "gbp"], ["يورو", "eur"], ["دولار", "usd"], ["ريال", "sar"], ["درهم", "aed"],
["جنيه", "egp"], ["ين", "jpy"], ["فرنك", "chf"], ["يوان", "cny"], ["ليره", "try"], ["ليرة", "try"]];
var CUR_NAMES = { usd: "الدولار", eur: "اليورو", gbp: "الإسترليني", sar: "الريال السعودي", aed: "الدرهم الإماراتي",
egp: "الجنيه المصري", jpy: "الين الياباني", chf: "الفرنك السويسري", cny: "اليوان الصيني", try: "الليرة التركية" };
function fxPairFromQuery(q) {
var t = norm(q), hits = [], i;
for (i = 0; i < CUR_WORDS.length; i++) {
var w = CUR_WORDS[i][0], code = CUR_WORDS[i][1];
var at = t.indexOf(w);
if (at < 0) continue;
var dup = false;
for (var k = 0; k < hits.length; k++) if (hits[k].code === code) dup = true;
if (!dup) hits.push({ at: at, code: code });
}
if (hits.length < 2) return null;
var hasGbp = hits.some(function (h) { return h.code === "gbp"; });
if (hasGbp) hits = hits.filter(function (h) { return h.code !== "egp"; });
if (hits.length < 2) return null;
hits.sort(function (a, b) { return a.at - b.at; });
var base = hits[0].code, quote = hits[1].code;
var key = base.toUpperCase() + quote.toUpperCase();
if (FXPAIRS[key]) return { key: key, label: FXPAIRS[key][0] };
var rev = quote.toUpperCase() + base.toUpperCase();
if (FXPAIRS[rev]) return { key: rev, label: FXPAIRS[rev][0], swapped: true };
return { missing: (CUR_NAMES[base] || base) + " مقابل " + (CUR_NAMES[quote] || quote) };
}
function fxPairList() {
return Object.keys(FXPAIRS).map(function (k) { return "«" + FXPAIRS[k][0] + "»"; }).join("، ");
}
function norm(t) {
return String(t || "").toLowerCase()
.replace(/[\u064B-\u0652\u0670]/g, "")
.replace(/[\u0623\u0625\u0622]/g, "\u0627")
.replace(/\u0649/g, "\u064a")
.replace(/\u0629/g, "\u0647")
.replace(/[\u0640\s\-_]+/g, "")
.replace(/[^\u0621-\u064Aa-z0-9]/g, "")
.trim();
}
function lev(a, b) {
var m = a.length, n = b.length, i, j, prev = [], cur = [];
for (j = 0; j <= n; j++) prev[j] = j;
for (i = 1; i <= m; i++) {
cur = [i];
for (j = 1; j <= n; j++) {
cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
}
prev = cur;
}
return prev[n];
}
function resolve(raw) {
var q = norm(raw);
if (!q) return { type: "unknown" };
var id, aliases, i, k, best = null, bestD = 99;
for (id in COINS) {
aliases = COINS[id][2];
for (i = 0; i < aliases.length; i++) {
k = norm(aliases[i]);
if (!k) continue;
if (q === k || q.indexOf(k) === 0 || k.indexOf(q) === 0 || (k.length >= 4 && q.indexOf(k) >= 0)) return { type: "coin", id: id };
var d = lev(q, k);
if (d < bestD) { bestD = d; best = id; }
}
}
for (i = 0; i < NO_DATA.length; i++) {
var al = NO_DATA[i][1];
for (k = 0; k < al.length; k++) {
var nk = norm(al[k]);
if (nk && (q === nk || q.indexOf(nk) === 0 || nk.indexOf(q) === 0 || (nk.length >= 4 && q.indexOf(nk) >= 0) || lev(q, nk) <= 1)) {
return { type: "nodata", name: NO_DATA[i][0] };
}
}
}
if (best && bestD <= 2) return { type: "coin", id: best };
return { type: "unknown" };
}
function fmtUsd(v) {
if (v == null || isNaN(v)) return "—";
var a = Math.abs(v), d = a >= 1000 ? 0 : (a >= 1 ? 2 : (a >= 0.01 ? 4 : (a >= 0.0001 ? 6 : 8)));
return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}
function sma(arr, n) {
if (arr.length < n) return null;
var s = 0;
for (var i = arr.length - n; i < arr.length; i++) s += arr[i];
return s / n;
}
function rsi14(arr) {
var n = 14;
if (arr.length < n + 1) return null;
var g = 0, l = 0;
for (var i = arr.length - n; i < arr.length; i++) {
var d = arr[i] - arr[i - 1];
if (d >= 0) g += d; else l -= d;
}
if (l === 0) return 100;
return 100 - 100 / (1 + (g / n) / (l / n));
}
function sigmaDaily(arr, n) {
if (arr.length < n + 1) return null;
var rets = [], i;
for (i = arr.length - n; i < arr.length; i++) if (arr[i - 1] > 0) rets.push(Math.log(arr[i] / arr[i - 1]));
if (rets.length < 5) return null;
var m = 0;
for (i = 0; i < rets.length; i++) m += rets[i];
m /= rets.length;
var v = 0;
for (i = 0; i < rets.length; i++) v += Math.pow(rets[i] - m, 2);
return Math.sqrt(v / (rets.length - 1));
}
function fcEmaSeries(a, n) {
var k = 2 / (n + 1), out = [], e = a[0];
for (var i = 0; i < a.length; i++) { e = (i === 0) ? a[0] : a[i] * k + e * (1 - k); out.push(e); }
return out;
}
function fcSma(a, n) { if (a.length < n) return null; var s = 0; for (var i = a.length - n; i < a.length; i++) s += a[i]; return s / n; }
function fcRsi(a, n) {
n = n || 14;
if (a.length < n + 1) return null;
var g = 0, l = 0;
for (var i = a.length - n; i < a.length; i++) { var d = a[i] - a[i - 1]; if (d >= 0) g += d; else l -= d; }
if (l === 0) return 100;
return 100 - 100 / (1 + (g / n) / (l / n));
}
function fcSd(a, n) {
if (a.length < n + 1) return null;
var r = [], i;
for (i = a.length - n; i < a.length; i++) if (a[i - 1] > 0) r.push(Math.log(a[i] / a[i - 1]));
if (r.length < 5) return null;
var m = 0, j; for (j = 0; j < r.length; j++) m += r[j]; m /= r.length;
var v = 0; for (j = 0; j < r.length; j++) v += Math.pow(r[j] - m, 2);
return Math.sqrt(v / (r.length - 1));
}
function fcMacd(a) {
if (a.length < 40) return null;
var e12 = fcEmaSeries(a, 12), e26 = fcEmaSeries(a, 26), line = [], i;
for (i = 0; i < a.length; i++) line.push(e12[i] - e26[i]);
var sig = fcEmaSeries(line.slice(26), 9);
var last = line[line.length - 1], sg = sig[sig.length - 1];
return { line: last, signal: sg, hist: last - sg };
}
function fcBoll(a, n) {
n = n || 20;
if (a.length < n) return null;
var m = fcSma(a, n), v = 0, i;
for (i = a.length - n; i < a.length; i++) v += Math.pow(a[i] - m, 2);
var sd = Math.sqrt(v / n), up = m + 2 * sd, lo = m - 2 * sd;
var pb = (up - lo) > 0 ? (a[a.length - 1] - lo) / (up - lo) : 0.5;
return { mid: m, up: up, lo: lo, pctB: pb, width: m > 0 ? (up - lo) / m * 100 : null };
}
function fcAtr(a, n) {
n = n || 14;
if (a.length < n + 1) return null;
var s = 0;
for (var i = a.length - n; i < a.length; i++) s += Math.abs(a[i] - a[i - 1]);
return s / n;
}
function fcSignal(a) {
var price = a[a.length - 1];
var ma20 = fcSma(a, 20), ma50 = fcSma(a, 50);
if (ma20 == null || ma50 == null) return null;
var r = fcRsi(a, 14); if (r == null) return null;
var mom = a.length > 30 ? (price / a[a.length - 31] - 1) * 100 : null;
var score = 0;
if (price > ma20) score++;
if (ma20 > ma50) score++;
if (r > 50) score++;
if (mom != null && mom > 0) score++;
return score >= 3 ? "up" : (score <= 1 ? "down" : "flat");
}
function fcBacktest(a, horizon) {
horizon = horizon || 7;
var res = { up: { w: 0, n: 0, first: null, last: null }, down: { w: 0, n: 0, first: null, last: null }, flat: { w: 0, n: 0, first: null, last: null } };
var start = Math.max(60, a.length - 365);
for (var t = start; t <= a.length - 1 - horizon; t++) {
var sig = fcSignal(a.slice(Math.max(0, t - 130), t + 1));
if (!sig) continue;
var now = a[t], later = a[t + horizon];
if (!(now > 0)) continue;
var ch = later / now - 1;
var ok = sig === "up" ? ch > 0 : (sig === "down" ? ch < 0 : Math.abs(ch) <= FC_FLAT_PCT * Math.sqrt(horizon));
res[sig].n++;
if (res[sig].first == null) res[sig].first = t;
res[sig].last = t;
if (ok) res[sig].w++;
}
return res;
}
function fcBarDate(len, t) {
var d = new Date(); d.setHours(12, 0, 0, 0);
d.setDate(d.getDate() - (len - 1 - t));
return d;
}
function fcDateShort(d) {
if (!d) return "";
var dt = (d instanceof Date) ? d : new Date(d);
if (!dt || isNaN(dt.getTime())) return "";
try { return dt.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }); }
catch (e) { return dt.getDate() + "/" + (dt.getMonth() + 1); }
}
function fcWin(x) { return (x && x.fromDate && x.toDate) ? (fcDateShort(x.fromDate) + " → " + fcDateShort(x.toDate)) : ""; }
function fcHorizon(a, h) {
var call = fcSignal(a) || "flat";
var bt = fcBacktest(a, h);
var mine = bt[call] || { w: 0, n: 0 };
var price = a[a.length - 1], sd = fcSd(a, 30);
var w = sd != null ? sd * Math.sqrt(h) : null;
return {
h: h, call: call, n: mine.n, w: mine.w,
fromDate: mine.first != null ? fcBarDate(a.length, mine.first) : null,
toDate: mine.last != null ? fcBarDate(a.length, mine.last) : null,
rate: mine.n >= FC_MIN_N ? mine.w / mine.n : null,
lo: w != null ? price * Math.exp(-w) : null,
hi: w != null ? price * Math.exp(w) : null
};
}
function analyze(closes) {
if (!closes || closes.length < 55) return null;
var price = closes[closes.length - 1];
var ma20 = fcSma(closes, 20), ma50 = fcSma(closes, 50);
var r = fcRsi(closes, 14);
if (ma20 == null || ma50 == null || r == null) return null;
var mom = closes.length > 30 ? (price / closes[closes.length - 31] - 1) * 100 : null;
var hs = [fcHorizon(closes, 1), fcHorizon(closes, 7), fcHorizon(closes, 30)];
var macd = fcMacd(closes), boll = fcBoll(closes), atr = fcAtr(closes);
var w20 = closes.slice(-20), w60 = closes.slice(-60);
var sup = Math.min.apply(null, w20), res = Math.max.apply(null, w20);
var lo60 = Math.min.apply(null, w60), hi60 = Math.max.apply(null, w60);
var tScore = 50;
tScore += price > ma20 ? 10 : -10;
tScore += ma20 > ma50 ? 12 : -12;
tScore += (r - 50) * 0.4;
if (mom != null) tScore += Math.max(-10, Math.min(10, mom / 2));
if (macd) tScore += macd.hist >= 0 ? 8 : -8;
tScore = Math.max(0, Math.min(100, Math.round(tScore)));
return {
price: price, ma20: ma20, ma50: ma50, rsi: r, mom: mom,
macd: macd, boll: boll, atr: atr,
sup: sup, res: res, lo60: lo60, hi60: hi60, trend: tScore,
supPct: sup > 0 ? (sup / price - 1) * 100 : null,
resPct: res > 0 ? (res / price - 1) * 100 : null,
chg1: closes.length > 1 && closes[closes.length - 2] > 0 ? (price / closes[closes.length - 2] - 1) * 100 : null,
vol7: (fcSd(closes, 30) != null ? fcSd(closes, 30) * Math.sqrt(7) * 100 : null),
hs: hs, call: hs[1].call, lo: hs[1].lo, hi: hs[1].hi,
prob: hs[1].rate != null ? Math.round(hs[1].rate * 100) : null,
rate: hs[1].rate, bars: closes.length
};
}
function log(html, who) {
var box = $("fcLog"); if (!box) return;
var d = document.createElement("div");
d.className = "fcmsg " + (who || "bot");
d.innerHTML = html;
box.appendChild(d);
box.scrollTop = box.scrollHeight;
}
function esc(t) {
return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function basisLine(a) {
var trend = a.price > a.ma20 && a.ma20 > a.ma50 ? "صاعد" : (a.price < a.ma20 && a.ma20 < a.ma50 ? "هابط" : "عرضي");
var rsiWord = a.rsi >= 70 ? "تشبّع شرائي" : (a.rsi <= 30 ? "تشبّع بيعي" : (a.rsi >= 50 ? "فوق النص" : "تحت النص"));
var macdTxt = a.macd ? ("MACD " + (a.macd.hist >= 0 ? "فوق إشارته" : "تحت إشارته") + " (" + (Math.abs(a.macd.line) >= 1 ? a.macd.line.toFixed(2) : a.macd.line.toFixed(4)) + " مقابل " + (Math.abs(a.macd.signal) >= 1 ? a.macd.signal.toFixed(2) : a.macd.signal.toFixed(4)) + ")") : "";
var bollTxt = a.boll ? ("بولينجر: السعر عند " + Math.round(a.boll.pctB * 100) + "% من النطاق (" + fmtUsd(a.boll.lo) + " – " + fmtUsd(a.boll.up) + ")") : "";
var volTxt = a.vol7 != null ? ("تقلب 7 أيام ±" + a.vol7.toFixed(1) + "%") : "";
return "الاتجاه " + trend + "؛ السعر " + (a.price > a.ma20 ? "فوق" : "تحت") + " متوسط 20 يوم (" + fmtUsd(a.ma20) + ") و" +
(a.ma20 > a.ma50 ? "فوق" : "تحت") + " متوسط 50 يوم (" + fmtUsd(a.ma50) + ")؛ RSI(14) " + a.rsi.toFixed(0) + " (" + rsiWord + ")؛ " +
[macdTxt, bollTxt, volTxt].filter(Boolean).join("؛ ") + "؛ الزخم 30 يوم " +
(a.mom == null ? "غير متاح" : (a.mom >= 0 ? "+" : "") + a.mom.toFixed(1) + "%") +
(a.sup != null && a.res != null ? "؛ دعم 20 يوم " + fmtUsd(a.sup) + " ومقاومة " + fmtUsd(a.res) : "") +
(a.trend != null ? "؛ توافق المؤشرات " + a.trend + "/100 (" + (a.trend >= 65 ? "قوي" : (a.trend >= 45 ? "متوسط" : "ضعيف")) + ")" : "");
}
function hzWord(h) { return h === 1 ? "24 ساعة" : (h === 7 ? "7 أيام" : "30 يوم"); }
function hzLine(x, fmt) {
var lb = x.call === "up" ? "صاعد" : (x.call === "down" ? "هابط" : "عرضي");
var acc = x.rate != null ? ("نجاح تاريخي " + Math.round(x.rate * 100) + "% (" + x.n + " حالة" + (fcWin(x) ? " · " + fcWin(x) : "") + ")" + (x.rate < FC_WEAK ? " — إشارة ضعيفة على السوق ده" : "")) : "حالات قليلة (" + x.n + ") — مفيش نسبة موثوقة";
var rng = (x.lo != null && x.hi != null) ? (fmt(x.lo) + " – " + fmt(x.hi)) : "غير متاح";
return "• " + hzWord(x.h) + ": <b>" + lb + "</b> — " + acc + " — مدى التقلّب " + rng;
}
function replyForCoin(id, a) {
var c = COINS[id];
var goldNote = id === "pax-gold" ? "<br><span class='fcnb'>القراءة دي على توكن PAXG المدعوم بالذهب: سعر السوق للتوكن، مش سعر الأونصة الرسمي، وبيتبع الذهب لكن مش مطابق له بالجنيه.</span>" : "";
if (!a) {
return "«" + c[0] + "»: مفيش بيانات كافية للتنبؤ. المصدر مارجّعش سلسلة أسعار يومية كفاية دلوقتي، فمفيش توقع بدل ما أطلع رقم من غير بيانات.";
}
var t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
var chgTxt = a.chg1 != null ? " (" + (a.chg1 >= 0 ? "+" : "") + a.chg1.toFixed(2) + "% في آخر يوم)" : "";
return "«" + c[0] + "» (" + c[1] + ") — السعر الآن " + fmtUsd(a.price) + chgTxt + ":" +
"<br>" + a.hs.map(function (x) { return hzLine(x, fmtUsd); }).join("<br>") +
"<br><span class='fcbs'>على أي أساس: " + basisLine(a) + ".</span>" +
goldNote +
"<br><span class='fcnb'>نسبة النجاح التاريخية = نسبة المرات اللي السعر اتحرك فيها في نفس الاتجاه بعد نفس الإشارة، على أسعار آخر سنة من OKX (" + (a.bars || "—") + " يوم متاح)، محسوبة بتقييم كل يوم. المصدر OKX — آخر حساب " + t + ". ده استقراء لقاعدة تاريخية، مش ضمان ومش توصية بشراء أو بيع.</span>";
}
function priceReply(id, a) {
var c = COINS[id];
var t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
var chg = a.chg1 != null ? " — التغير في آخر يوم " + (a.chg1 >= 0 ? "+" : "") + a.chg1.toFixed(2) + "%" : "";
return "«" + c[0] + "» (" + c[1] + ") السعر الآن " + fmtUsd(a.price) + chg + "." +
"<br><span class='fcnb'>آخر شمعة يومية من OKX، وقت الحساب " + t + ". لو عايز التوقع نفسه اكتب: توقع " + c[1] + ".</span>";
}
function coinName(id) { return COINS[id] ? COINS[id][0] : id; }
function shortReply(id, a) {
var label = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var acc = a.rate != null ? "نجاح تاريخي " + Math.round(a.rate * 100) + "% (" + a.hs[1].n + " حالة" + (fcWin(a.hs[1]) ? " · " + fcWin(a.hs[1]) : "") + ")" : "حالات قليلة (" + a.hs[1].n + ") — مفيش نسبة موثوقة";
return coinName(id) + ": " + label + " — " + acc + " خلال 7 أيام (مدى التقلّب " + fmtUsd(a.lo) + " – " + fmtUsd(a.hi) + ")";
}
function rankReply(kind) {
var all = window.__fcAll ? window.__fcAll() : {};
var rows = [];
for (var id in all) if (all[id]) rows.push({ id: id, a: all[id] });
if (!rows.length) return "لسه مفيش بيانات محسوبة. افتح تبويب «تنبؤ» واستنى الكروت تحمّل ثانية، وبعدها اسألني تاني.";
if (kind === "down") rows.sort(function (x, y) { return (x.a.call === "down" ? 0 : 1) - (y.a.call === "down" ? 0 : 1) || (x.a.rate == null ? 0.5 : x.a.rate) - (y.a.rate == null ? 0.5 : y.a.rate); });
else rows.sort(function (x, y) { return (y.a.call === "up" ? 0 : 1) - (x.a.call === "up" ? 0 : 1) || (y.a.rate == null ? 0.5 : y.a.rate) - (x.a.rate == null ? 0.5 : x.a.rate); });
var match = rows.filter(function (r) { return r.a.call === kind; });
if (!match.length) {
var other = kind === "up" ? "هابط" : "صاعد";
return "مفيش ولا عملة " + (kind === "up" ? "صاعدة" : "هابطة") + " في اللي عندي دلوقتي (" + rows.length + " عملة محسوبة)، كلهم " + other + " أو عرضي.<br>" +
"أقربهم للحالة المعاكسة: " + shortReply(rows[0].id, rows[0].a) +
"<br><span class='fcnb'>ده ترتيب على نفس المؤشرات الحالية، مش نسبة نجاح تاريخية ومش ضمان ومش توصية.</span>";
}
return "أقرب " + (kind === "down" ? "الهابط" : "الصاعد") + " دلوقتي حسب المؤشرات:<br>" +
match.slice(0, 3).map(function (r) { return "• " + shortReply(r.id, r.a); }).join("<br>") +
"<br><span class='fcnb'>ده ترتيب على نفس المؤشرات الحالية، مش نسبة نجاح تاريخية ومش ضمان ومش توصية.</span>";
}
function compareReply(a1, a2) {
return "مقارنة سريعة:<br>• " + shortReply(a1, mem[a1]) + "<br>• " + shortReply(a2, mem[a2]) +
"<br><span class='fcnb'>الاتنين محسوبين بنفس القواعد على أسعار يومية حقيقية. ده توقع مش ضمان.</span>";
}
function fxCacheGet(k) {
try {
var o = JSON.parse(localStorage.getItem(FX_KEY) || "{}");
var e = o[k];
if (!e || !e.at || Date.now() - e.at > FX_TTL) return undefined;
return e.a;
} catch (err) { return undefined; }
}
function fxCacheSet(k, a) {
try {
var o = JSON.parse(localStorage.getItem(FX_KEY) || "{}");
o[k] = { at: Date.now(), a: a };
localStorage.setItem(FX_KEY, JSON.stringify(o));
} catch (err) {}
}
function dstr(d) { return d.toISOString().slice(0, 10); }
var FX_SER_KEY = "nabd.fxser.v1", FX_FETCH_MAX = 140, FX_KEEP_DAYS = 420;
function fxSerLoad() { try { return JSON.parse(localStorage.getItem(FX_SER_KEY) || "{}"); } catch (e) { return {}; } }
function fxSerSave(o) { try { localStorage.setItem(FX_SER_KEY, JSON.stringify(o)); } catch (e) {} }
function fxSeries(base, quote, days) {
var key = base + "_" + quote;
var store = fxSerLoad();
var have = store[key] || {};
var dates = [], i;
var today = new Date();
for (i = days - 1; i >= 0; i--) dates.push(dstr(new Date(today.getTime() - i * 86400000)));
var missing = dates.filter(function (d) { return !have[d]; });
if (missing.length > FX_FETCH_MAX) missing = missing.slice(missing.length - FX_FETCH_MAX);
function batch(start) {
if (start >= missing.length) return Promise.resolve();
var slice = missing.slice(start, start + 12);
return Promise.all(slice.map(function (ds) {
var u = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@" + ds + "/v1/currencies/" + base + ".json";
return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
var v = j && j[base] ? j[base][quote] : null;
if (v) have[ds] = v;
}).catch(function () {});
})).then(function () { return batch(start + 12); });
}
return batch(0).then(function () {
var cutoff = dstr(new Date(today.getTime() - FX_KEEP_DAYS * 86400000));
for (var d in have) if (d < cutoff) delete have[d];
store[key] = have;
fxSerSave(store);
return dates.filter(function (d) { return have[d]; }).map(function (d) { return have[d]; });
});
}
function replyForFx(name, a, note) {
if (!a) {
return "«" + name + "»: مفيش بيانات كافية للتنبؤ دلوقتي. المصدر المجاني مارجّعش سلسلة يومية كفاية، فمفيش توقع بدل ما أطلع رقم من غير بيانات.";
}
var t = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
function f4(v) { return v == null ? "—" : v.toFixed(4); }
var fxChg = a.chg1 != null ? " (" + (a.chg1 >= 0 ? "+" : "") + a.chg1.toFixed(2) + "% في آخر يوم)" : "";
return "«" + name + "» — السعر الآن " + a.price.toFixed(4) + fxChg + ":" +
"<br>" + a.hs.map(function (x) { return hzLine(x, f4); }).join("<br>") +
"<br><span class='fcbs'>على أي أساس: " + basisLine(a) + ".</span>" +
(note ? "<br><span class='fcnb'>" + note + "</span>" : "") +
"<br><span class='fcnb'>نسبة النجاح التاريخية محسوبة على أسعار يومية حقيقية (currency-api عبر jsDelivr) — الفترة المتاحة عندك الآن " + (a.bars || "—") + " يوم، وبتزيد كل مرة تفتح الصفحة. الفترة أقصر من العملات الرقمية، فخد النسبة بحذر. آخر حساب " + t + ". ده استقراء لقاعدة تاريخية مش ضمان ومش توصية.</span>";
}
function askFx(pairKey, label) {
var p = FXPAIRS[pairKey];
var name = label || p[0];
var cached = fxCacheGet(pairKey);
if (cached !== undefined) { if (cached) lastAns = { fxName: name, fxA: cached }; log(replyForFx(name, cached, FX_PEG[pairKey]), "bot"); return; }
log("بجيب أسعار «" + name + "» اليومية (أطول فترة متاحة) وأحسب…", "bot");
fxSeries(p[1], p[2], 200).then(function (closes) {
var a = analyze(closes);
fxCacheSet(pairKey, a);
var box = $("fcLog"); if (box && box.lastChild) box.removeChild(box.lastChild);
if (a) lastAns = { fxName: name, fxA: a };
log(replyForFx(name, a, FX_PEG[pairKey]), "bot");
});
}
function newsListHtml(items) {
return items.map(function (it) { return "• <a href=\"" + esc(it.url) + "\" target=\"_blank\" rel=\"noopener\">" + esc(it.title) + "</a> <span class='fcnb'>" + esc(it.src) + " • " + esc(it.when) + "</span>"; }).join("<br>");
}
function newsReply(terms, label) {
var fn = window.__newsFor;
if (!fn) return null;
var GEN = ["بيتكوين", "العملات الرقمية", "كريبتو", "crypto", "bitcoin", "blockchain"];
var items = null;
try { items = fn(label ? terms : GEN, 3); } catch (e) { items = null; }
if (items == null) return null;
var note = "<br><span class='fcnb'>عناوين من مصادر عامة زي CoinDesk وCointelegraph، مش توصية بشراء أو بيع.</span>";
if (!items.length) {
if (label) {
var gen = null;
try { gen = fn(GEN, 3); } catch (e) { gen = null; }
if (gen && gen.length) return "مفيش عناوين مذكورة فيها " + label + " في آخر تحميل — دي أخبار سوق العملات الرقمية عمومًا:<br>" + newsListHtml(gen) + note;
}
return "مفيش عناوين" + (label ? " عن " + label : "") + " في آخر قائمة أخبار من المصادر اللي عندنا دلوقتي — ده مش معناه إن مفيش أخبار، بس مفيش حاجة مطابقة في المصادر دي.";
}
return (label ? "آخر العناوين اللي فيها " + label + ":" : "آخر عناوين سوق العملات الرقمية:") + "<br>" + newsListHtml(items) + note;
}
function ask(raw) {
var q = String(raw || "").trim();
if (!q) return;
log(esc(q), "me");
var nq = norm(q);
if (/أخبار|اخبار|news/i.test(q)) {
var hit = null;
try { hit = resolve(String(q).replace(/أخبار|اخبار|news/gi, " ")); } catch (e) { hit = null; }
var terms = [], label = "";
if (hit && hit.type === "coin" && COINS[hit.id]) { terms = [COINS[hit.id][0], COINS[hit.id][1]]; label = "«" + coinName(hit.id) + "»"; }
var reply = newsReply(terms, label);
if (reply === null && window.__newsLoad) {
log("ثانية واحدة، بجيب العناوين…", "bot");
try { window.__newsLoad(); } catch (e) {}
var tries = 0;
var tick = setInterval(function () {
var r = newsReply(terms, label);
tries++;
if (r !== null || tries >= 12) {
clearInterval(tick);
log(r !== null ? r : "مش قادر أوصل لمصادر الأخبار دلوقتي. جرّب تبويب «الأخبار» بعد شوية، أو افتح المصدر مباشرة من قسم المصادر.", "bot");
}
}, 500);
return;
}
if (reply === null) { log("الأخبار لسه ماوصلتش — افتح تبويب «الأخبار» مرة واحدة وأنا هجبلك العناوين.", "bot"); return; }
log(reply, "bot");
return;
}
if (nq.indexOf("السلامعليكم") === 0 || nq === "سلام" || nq === "هاي" || nq === "هلا" || nq === "مرحبا" ||
nq.indexOf("ازيك") === 0 || nq.indexOf("ايزيك") === 0 || nq.indexOf("اهلا") === 0 || nq === "hello" || nq === "hi" || nq === "hey") {
log("وعليكم السلام 👋 أنا مساعد «نبض السوق». اكتب اسم سوق وأنا أقولك التوقع على 24 ساعة و7 أيام و30 يوم، مع نسبة نجاح تاريخية وأساس الحساب.<br>مثال: <b>بيتكوين</b> أو <b>الدولار</b> أو <b>أقوى صاعد</b> أو <b>سعر BTC</b>. ولو عايز عناوين الأخبار اكتب <b>أخبار بيتكوين</b>.", "bot");
suggest(["بيتكوين", "الدولار", "أقوى صاعد", "سعر BTC", "بتعرف إيه؟"]);
return;
}
if (nq.indexOf("شكرا") === 0 || nq.indexOf("تسلم") === 0 || nq.indexOf("thanks") === 0 || nq === "تمام") {
log("العفو. تحت أمرك في أي سوق تاني — ولو عايز تعرف على أي أساس حسبت أي توقع، اكتب «ليه؟» بعد السؤال.", "bot");
suggest(["بيتكوين", "سولانا", "الدولار", "أقوى هابط"]);
return;
}
var FILL = /سعر|السعر|أسعار|اسعار|بكام|كام|توقع|التوقع|توقعني|تحليل|رأيك|رايك|قولي|ايه|إيه|price|forecast|predict/gi;
var qCore = String(q).replace(FILL, " ");
var wantPrice = /سعر|السعر|بكام|price/i.test(String(q));
if (nq.indexOf("ليه") === 0 || nq.indexOf("ليش") === 0 || nq.indexOf("لماذا") === 0 || nq.indexOf("why") === 0) {
if (lastAns && lastAns.id && mem[lastAns.id]) {
log("على أي أساس «" + coinName(lastAns.id) + "»: " + basisLine(mem[lastAns.id]) +
"<br><span class='fcnb'>نفس أرقام الرد اللي فوق. ده توقع مش ضمان ومش توصية.</span>", "bot");
return;
}
if (lastAns && lastAns.fxName && lastAns.fxA) {
log("على أي أساس «" + lastAns.fxName + "»: " + basisLine(lastAns.fxA) +
"<br><span class='fcnb'>محسوب من أسعار يومية حقيقية (currency-api عبر jsDelivr). ده توقع مش ضمان.</span>", "bot");
return;
}
log("اسألني الأول عن سوق وأنا أقولك على أي أساس حسّبت التوقع، وبعدها «ليه؟» هيفصّلها تاني.", "bot");
return;
}
if (nq.indexOf("بتعرف") >= 0 || nq.indexOf("تقدر") >= 0 || nq.indexOf("المتاح") >= 0 ||
nq.indexOf("بتعمل ايه") >= 0 || nq.indexOf("مساعدة") >= 0 || nq.indexOf("اساعدني") >= 0) {
var nCoins = Object.keys(COINS).length;
log("بجاوب على:<br>• " + nCoins + " عملة رقمية (بيتكوين، إيثيريوم، سولانا، XRP، كاردانو، دوجكوين، ترون، تشين لينك، أفالانش، تون، لايتكوين، بولكادوت، شيبا، نير، أبتوس، أربيتروم، مونيرو، ستيلار، بيتكوين كاش، إيثيريوم كلاسيك، كوزموس، الجوراند، فايلكوين، بيبي، سوي، AAVE، BNB) والذهب عبر توكن PAXG" +
"<br>• " + Object.keys(FXPAIRS).length + " زوج عملات: الدولار واليورو والإسترليني والريال والدرهم مقابل الجنيه، والدولار مقابل الريال والدرهم والين والفرنك واليوان والليرة، واليورو/دولار" +
"<br>• لكل سوق: توقع 24 ساعة و7 أيام و30 يوم، مع نسبة نجاح تاريخية وعدد الحالات والمدى السعري وأساس الحساب" +
"<br>• سعر لحظي بسؤال زي «سعر BTC»، ومقارنة سوقين في سؤال واحد، وأقوى صاعد / أقوى هابط، وكلمة «ليه؟» بتفصّل الأساس" +
"<br>• عناوين الأخبار: «أخبار بيتكوين» أو «أخبار» — بجيبها من مصادر الأخبار العامة، عناوين بس من غير تحليل ولا توصية" +
"<br><span class='fcnb'>المؤشرات (EGX 30، تاسي، S&amp;P 500) لسه مفيش بيانات تاريخية كفاية أتنبأ بيها، وبقولها صريحة بدل ما أخترع رقم.</span>", "bot");
suggest(["بيتكوين", "الدولار", "أقوى صاعد", "قارن بيتكوين وإيثريوم"]);
return;
}
var pairHit = fxPairFromQuery(qCore);
if (pairHit) {
if (pairHit.missing) {
log("مفيش عندي بيانات تاريخية لزوج " + pairHit.missing + "، فمش هطلع رقم من غير بيانات. الأزواج المتاحة: " + fxPairList() + ".", "bot");
return;
}
askFx(pairHit.key, pairHit.label);
return;
}
var cmpParts = String(q).split(/\s+و\s*|,|،|\bvs\b|ضد|مقابل/i).filter(function (x) { return x && x.trim(); });
if (cmpParts.length >= 2) {
var cids = [];
cmpParts.forEach(function (pt) { var rr = resolve(pt); if (rr.type === "coin" && cids.indexOf(rr.id) < 0) cids.push(rr.id); });
if (cids.length === 2) {
var miss = cids.filter(function (id) { return !mem[id]; });
if (!miss.length) { log(compareReply(cids[0], cids[1]), "bot"); return; }
log("بجيب بيانات «" + miss.map(coinName).join("» و«") + "»…", "bot");
var dn = 0;
miss.forEach(function (id) {
(window.__fcChart ? window.__fcChart(id) : fetch("https://api.coingecko.com/api/v3/coins/" + id + "/market_chart?vs_currency=usd&days=365&interval=daily").then(function(r){return r.json();}).then(function(j){return (j&&j.prices?j.prices:[]).map(function(p){return p[1];});}))
.then(function (closes) { mem[id] = analyze(closes); })
.catch(function () { mem[id] = null; })
.then(function () {
if (++dn < miss.length) return;
var box = $("fcLog"); if (box && box.lastChild) box.removeChild(box.lastChild);
log(compareReply(cids[0], cids[1]), "bot");
});
});
return;
}
}
if (nq.indexOf("اقوي") >= 0 || nq.indexOf("افضل") >= 0 || nq.indexOf("اعلي") >= 0) {
if (nq.indexOf("هابط") >= 0 || nq.indexOf("نازل") >= 0) { log(rankReply("down"), "bot"); return; }
log(rankReply("up"), "bot"); return;
}
var r = resolve(qCore);
if (r.type === "unknown") r = resolve(q);
if (r.type === "coin") {
var c = COINS[r.id];
if (mem[r.id] === undefined && window.__fcCoinCache) { var cc = window.__fcCoinCache(r.id); if (cc !== undefined) mem[r.id] = cc; }
if (mem[r.id]) { lastAns = { id: r.id }; log(wantPrice ? priceReply(r.id, mem[r.id]) : replyForCoin(r.id, mem[r.id]), "bot"); return; }
if (busy[r.id]) { log("لحظة، بجيب بيانات «" + c[0] + "»…", "bot"); return; }
busy[r.id] = true;
log("بجيب بيانات «" + c[0] + "» وأحسب…", "bot");
(window.__fcChart ? window.__fcChart(r.id) : fetch("https://api.coingecko.com/api/v3/coins/" + r.id + "/market_chart?vs_currency=usd&days=365&interval=daily").then(function(x){return x.json();}).then(function(j){return (j&&j.prices?j.prices:[]).map(function(p){return p[1];});}))
.then(function (closes) { mem[r.id] = analyze(closes); })
.catch(function () { mem[r.id] = null; })
.then(function () {
busy[r.id] = false;
var box = $("fcLog");
if (box && box.lastChild) box.removeChild(box.lastChild);
if (mem[r.id]) lastAns = { id: r.id };
log(mem[r.id] && wantPrice ? priceReply(r.id, mem[r.id]) : replyForCoin(r.id, mem[r.id]), "bot");
});
return;
}
if (r.type === "coin") {
var ids = [], parts = String(raw).split(/\s+و\s+|,|،|vs|VS|ضد/);
if (parts.length > 1) {
parts.forEach(function (pt) { var rr = resolve(pt); if (rr.type === "coin" && ids.indexOf(rr.id) < 0) ids.push(rr.id); });
}
if (ids.length === 2) {
var missing = ids.filter(function (id) { return !mem[id]; });
if (!missing.length) { log(compareReply(ids[0], ids[1]), "bot"); return; }
log("بجيب بيانات «" + missing.map(coinName).join("» و«") + "»…", "bot");
var done = 0;
missing.forEach(function (id) {
(window.__fcChart ? window.__fcChart(id) : fetch("https://api.coingecko.com/api/v3/coins/" + id + "/market_chart?vs_currency=usd&days=365&interval=daily").then(function(r){return r.json();}).then(function(j){return (j&&j.prices?j.prices:[]).map(function(p){return p[1];});}))
.then(function (closes) { mem[id] = analyze(closes); })
.catch(function () { mem[id] = null; })
.then(function () {
if (++done < missing.length) return;
var box = $("fcLog"); if (box && box.lastChild) box.removeChild(box.lastChild);
log(compareReply(ids[0], ids[1]), "bot");
});
});
return;
}
}
if (r.type === "nodata") {
var nm = norm(r.name);
if (nm.indexOf("استرليني") >= 0) { askFx("GBPEGP"); return; }
if (nm.indexOf("دولار") >= 0) { askFx("USDEGP"); return; }
if (nm.indexOf("يورو") >= 0) { askFx("EUREGP"); return; }
if (nm.indexOf("استرليني") >= 0) { askFx("GBPEGP"); return; }
if (nm.indexOf("ريال") >= 0) { askFx("SAREGP"); return; }
if (nm.indexOf("درهم") >= 0) { askFx("AEDEGP"); return; }
if (nm.indexOf("جنيه") >= 0) { askFx("USDEGP", "الجنيه المصري مقابل الدولار"); return; }
log("«" + esc(r.name) + "»: مفيش بيانات تاريخية كافية عندي أتنبأ بيه. عندي أسعار يومية حقيقية للعملات الرقمية الكبيرة بس، لأن دي المصادر المجانية اللي بتسمح للصفحة تقرا تاريخها من غير مفتاح. " +
"تقدر تشوف سعره الحالي في تبويب «العملات»، وأسعار المؤشرات في ويدجت TradingView في تبويب «الدول»، والمصدر الرسمي في صفحة كل سوق.", "bot");
return;
}
log("مش لاقي السوق ده. تقصد أنهي واحد؟ جرّب: <b>بيتكوين</b>، <b>إيثيريوم</b>، أو <b>سولانا</b>.", "bot");
suggest(["بيتكوين", "إيثيريوم", "سولانا"]);
}
function suggest(items) {
var box = $("fcSuggest"); if (!box) return;
box.innerHTML = items.map(function (t) { return '<button type="button" data-ask="' + esc(t) + '">' + esc(t) + "</button>"; }).join("");
}
var send = $("fcSend"), input = $("fcAsk");
if (send && input) {
send.addEventListener("click", function () { ask(input.value); input.value = ""; });
input.addEventListener("keydown", function (e) { if (e.key === "Enter") { ask(input.value); input.value = ""; } });
suggest(["بيتكوين", "الدولار", "اليورو دولار", "أخبار بيتكوين", "قارن بيتكوين وإيثريوم", "بتعرف إيه؟"]);
var sb = $("fcSuggest");
if (sb) sb.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-ask]") : null;
if (!b) return;
ask(b.getAttribute("data-ask"));
});
}
window.__fcAsk = ask;
(function () {
var v = $("view-forecast");
if (v && !v.hidden) { try { window.__fcStart && window.__fcStart(); } catch (e) {} }
})();
})();
