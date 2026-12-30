/* سعر العرض الموحّد (top-level): نفس الرقم في القائمة وصفحة العملة ولوحة التوقع وكارت المشاركة */
/* سعر العرض الموحّد: نفس الرقم اللي في قائمة العملات ولوحة التوقع وكارت المشاركة.
   لو العملة موجودة في قائمة الصفحة بنستخدم سعرها (ومصدره ووقته مكتوبين)، وإلا بنرجع لسعر المحرك. */
function dspPrice(id, fallback) {
try {
var all = window.__coinMeta ? window.__coinMeta() : null;
var m = all && id ? all[id] : null;
if (m && m.price != null && isFinite(m.price)) return Number(m.price);
} catch (e) {}
return fallback;
}


/* ================= share: Web Share API + نسخ اللينك ================= */
(function () {
var tEl = document.getElementById("toast"), tId = null;
function say(msg) {
if (!tEl) return;
tEl.textContent = msg; tEl.classList.add("show");
clearTimeout(tId); tId = setTimeout(function () { tEl.classList.remove("show"); }, 3400);
}
function legacyCopy(text) {
try {
var a = document.createElement("textarea");
a.value = text; a.setAttribute("readonly", "");
a.style.position = "fixed"; a.style.top = "-1000px"; a.style.opacity = "0";
document.body.appendChild(a); a.select(); a.setSelectionRange(0, text.length);
var ok = document.execCommand("copy");
document.body.removeChild(a);
return ok;
} catch (e) { return false; }
}
function copyLink(url) {
var ok = function () { say("اتنسخ لينك الصفحة — ابعته لأي حد"); };
var bad = function () { say("مقدرناش ننسخ تلقائيًا — انسخ اللينك من شريط العنوان فوق"); };
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(url).then(ok, function () { legacyCopy(url) ? ok() : bad(); });
return;
}
legacyCopy(url) ? ok() : bad();
}
function shareNow(title) {
var url = location.href, t = title || document.title;
if (navigator.share) {
try {
navigator.share({ title: t, text: t, url: url }).catch(function (err) {
if (err && err.name === "AbortError") return;
copyLink(url);
});
return;
} catch (e) { /* fall through */ }
}
copyLink(url);
}
window.__shareNow = shareNow;
var tt = document.getElementById("toTop");
if (tt) {
var onScroll = function () { tt.classList.toggle("show", window.scrollY > 600); };
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
tt.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
}
var top = document.getElementById("shareTop");
if (top) top.addEventListener("click", function () { shareNow(); });
document.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-share]") : null;
if (!b) return;
e.preventDefault(); e.stopPropagation();
shareNow();
}, true);
})();

/* ================= تنبؤ 7 أيام — حساب من بيانات تاريخية حقيقية (OKX) ================= */
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var COINS = [
["bitcoin", "Bitcoin", "BTC"],
["ethereum", "Ethereum", "ETH"],
["binancecoin", "BNB", "BNB"],
["solana", "Solana", "SOL"],
["ripple", "XRP", "XRP"],
["cardano", "Cardano", "ADA"],
["dogecoin", "Dogecoin", "DOGE"],
["tron", "TRON", "TRX"],
["chainlink", "Chainlink", "LINK"],
["litecoin", "Litecoin", "LTC"],
["pepe", "Pepe", "PEPE"],
["sui", "Sui", "SUI"],
["aave", "Aave", "AAVE"],
["avalanche-2", "Avalanche", "AVAX"],
["polkadot", "Polkadot", "DOT"],
["shiba-inu", "Shiba Inu", "SHIB"],
["the-open-network", "Toncoin", "TON"],
["stellar", "Stellar", "XLM"]
];
var COIN_AR = {
"bitcoin": "بيتكوين بتكوين",
"ethereum": "ايثيريوم إيثريوم اثيريوم",
"binancecoin": "بينانس بي ان بي",
"solana": "سولانا",
"ripple": "ريبل اكس ار بي",
"cardano": "كاردانو كاردانو",
"dogecoin": "دوجكوين دوج",
"tron": "ترون",
"chainlink": "تشين لينك تشاين لينك",
"litecoin": "لايتكوين",
"pepe": "بيبي",
"sui": "سوي",
"aave": "افيه افي",
"avalanche-2": "افالانش أفالانش",
"polkadot": "بولكادوت بولكا",
"shiba-inu": "شيبا شيبا اينو",
"the-open-network": "تون تونكوين",
"stellar": "ستيلار ستيلر"
};
function arOf(id) { var v = (COIN_AR[id] || "").split(" ")[0]; return v || ""; }
var CACHE_KEY = "nabd.fc.v3", TTL = 30 * 60 * 1000, busy = false, loaded = false;
/* حدود الفلتر والأحكام — مصدر واحد للأرقام اللي بتظهر في النصوص */
/* الحدود اللي بتظهر للمستخدم (أقل عدد حالات، وحد «إشارة ضعيفة») بتتقرأ من صفحة المنهجية في الصفحة نفسها
   بنفس الطريقة اللي app-4 بيقراها بيها، عشان ما يحصلش إن الكارت يقول حاجة وتفاصيل العملة تقول حاجة تانية.
   لو العنصر مش موجود، بنرجع للقيمة المكتوبة هنا. */
function fcDocNum(id, dflt) {
try {
var el = document.getElementById(id);
var v = el ? parseFloat(String(el.textContent).replace(/[^0-9.]/g, "")) : NaN;
return (isFinite(v) && v > 0 && v <= 100) ? v : dflt;
} catch (e) { return dflt; }
}
var FC_MIN_CASES = fcDocNum("fcMinCases", 15), FC_MIN_RATE = 0.6, FC_WEAK_RATE = fcDocNum("fcWeakPct", 45) / 100, VOL_LOW = 2, VOL_HIGH = 4;
/* حد «عرضي» الأساسي لليوم الواحد: ±2%. الحد الفعلي لكل مدة = الأساس × جذر المدة (يوم=2%، 7 أيام=5.3%، 30 يوم=11%)
   لأن حركة 2% في يوم مش زي 2% في شهر. الرقم ده بيتكتب للمستخدم في الشرح، فمصدره هنا بس */
function fcFlatBand(h) { return FC_FLAT_PCT * Math.sqrt(h || 7); }
var FC_FLAT_PCT = 0.02;
var FC_MIN_CASES_TXT = String(FC_MIN_CASES), FC_MIN_RATE_TXT = Math.round(FC_MIN_RATE * 100) + "%";
function fcSyncFilterText() {
try {
var a = document.getElementById("fcMinCases"); if (a) a.textContent = FC_MIN_CASES_TXT;
var b = document.getElementById("fcWeakPct"); if (b) b.textContent = String(Math.round(FC_WEAK_RATE * 100));
} catch (e) {}
}
try {
if (document.readyState !== "loading") fcSyncFilterText(); else document.addEventListener("DOMContentLoaded", fcSyncFilterText);
setTimeout(fcSyncFilterText, 1200);
try { setTimeout(fcWinSync, 1500); } catch (e) {}
} catch (e) {}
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
var rs = (g / n) / (l / n);
return 100 - 100 / (1 + rs);
}
function sigmaDaily(arr, n) {
if (arr.length < n + 1) return null;
var rets = [];
for (var i = arr.length - n; i < arr.length; i++) {
if (arr[i - 1] > 0) rets.push(Math.log(arr[i] / arr[i - 1]));
}
if (rets.length < 5) return null;
var m = 0, j;
for (j = 0; j < rets.length; j++) m += rets[j];
m /= rets.length;
var v = 0;
for (j = 0; j < rets.length; j++) v += Math.pow(rets[j] - m, 2);
return Math.sqrt(v / (rets.length - 1));
}
function fcNum(v) { if (v == null || isNaN(v)) return "—"; var a = Math.abs(v); return Number(v).toFixed(a >= 100 ? 1 : (a >= 1 ? 2 : 4)); }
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
var ok = sig === "up" ? ch > 0 : (sig === "down" ? ch < 0 : Math.abs(ch) <= fcFlatBand(horizon));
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
function fcWin(x) {
if (!(x && x.fromDate && x.toDate)) return "";
var a = (x.fromDate instanceof Date) ? x.fromDate : new Date(x.fromDate);
var b = (x.toDate instanceof Date) ? x.toDate : new Date(x.toDate);
if (!a || isNaN(a.getTime()) || !b || isNaN(b.getTime())) return "";
var sameYear = a.getFullYear() === b.getFullYear();
return fcDateShort(a) + (sameYear ? "" : " " + a.getFullYear()) + " → " + fcDateShort(b) + " " + b.getFullYear();
}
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
rate: mine.n >= FC_MIN_CASES ? mine.w / mine.n : null,
lo: w != null ? price * Math.exp(-w) : null,
hi: w != null ? price * Math.exp(w) : null
};
}
/* محرك التوقع المنشور: app-4 بيستخدم النسخة دي بدل ما يشيل نسخة تانية من نفس الكود.
   أي تعديل في الحساب بيتعمل هنا بس. */
try {
window.__fcEngine = {
ema: fcEmaSeries, sma: fcSma, rsi: fcRsi, sd: fcSd, macd: fcMacd, boll: fcBoll, atr: fcAtr,
signal: fcSignal, backtest: fcBacktest, horizon: fcHorizon,
barDate: fcBarDate, dateShort: fcDateShort, win: fcWin,
flatPct: FC_FLAT_PCT, minCases: FC_MIN_CASES, weakRate: FC_WEAK_RATE
};
} catch (e) {}
/* آخر الإشارات اللي القاعدة نفسها طلّعتها، بالتواريخ — نفس القاعدة، مش إشارة جديدة */
function fcRecentSignals(a, horizon, count) {
var runs = [], cur = null, t = a.length - 1, guard = 0, want = count || 5;
while (runs.length < want && t >= 60 && guard < 600) {
guard++;
var sig = fcSignal(a.slice(Math.max(0, t - 130), t + 1));
if (sig) {
if (cur && sig === cur.call) { cur.t = t; }
else { if (cur) runs.push(cur); cur = { call: sig, t: t }; }
}
t--;
}
if (cur && runs.length < want) runs.push(cur);
var last = a.length - 1;
return runs.slice(0, want).map(function (r) {
var open = (r.t + horizon) > last, ch = null;
if (!open) {
var now = a[r.t], later = a[r.t + horizon];
if (now > 0) ch = later / now - 1;
}
return {
t: r.t, date: fcBarDate(a.length, r.t), call: r.call, open: open, ch: ch,
ok: (ch == null) ? null : (r.call === "up" ? ch > 0 : (r.call === "down" ? ch < 0 : Math.abs(ch) <= fcFlatBand(horizon)))
};
});
}
function fcRecentRows(a) {
if (!a || !a.length || a.length < 60) return '<p class="note" style="margin:6px 0 0">مفيش شموع كفاية للعملة دي عشان نعرض تاريخ الإشارات.</p>';
var rows = fcRecentSignals(a, 7, 5);
if (!rows.length) return '<p class="note" style="margin:6px 0 0">مفيش إشارات كفاية على الشموع المتاحة عشان نعرض تاريخها.</p>';
var lbl = { up: "صاعد", down: "هابط", flat: "عرضي" };
var html = rows.map(function (r, i) {
var res = r.ok == null
? '<span class="muted" style="font-size:12px">مفتوحة — لسه ما كملتش 7 أيام</span>'
: (r.ok ? '<span class="chg up">صح</span>' : '<span class="chg down">غلط</span>');
var mv = r.ch == null ? "" : ' <bdi dir="ltr" style="font-size:12px;color:#9db2cf">' + (r.ch >= 0 ? "+" : "") + (r.ch * 100).toFixed(1) + "%</bdi>";
return '<div class="cd-sig"><span class="cd-sigd">' + fcDateShort(r.date) + " · " + lbl[r.call] + (i === 0 ? ' <span style="font-size:11px;color:#7fdcff">· الإشارة الحالية</span>' : "") + '</span><span class="cd-sigr">' + res + mv + "</span></div>";
}).join("");
return html + '<p class="note" style="margin:6px 0 0">نفس القاعدة اللي فوق بالتواريخ: أول يوم اتغيّرت فيه الإشارة، ونتيجة الـ7 أيام اللي بعده على أسعار فعلية. «عرضي» معناها الحركة فضلت جوه ±' + (fcFlatBand(7) * 100).toFixed(1) + '% على 7 أيام. الحالات المتداخلة بتتعدّ في النسبة اللي فوق، ودي عيّنة صغيرة عشان تشوف الشغل نفسه مش وعد.</p>';
}
function analyze(closes) {
if (!closes || closes.length < 55) return null;
var price = closes[closes.length - 1];
var ma20 = fcSma(closes, 20), ma50 = fcSma(closes, 50);
var r = fcRsi(closes, 14);
if (ma20 == null || ma50 == null || r == null) return null;
var mom = closes.length > 30 ? (price / closes[closes.length - 31] - 1) * 100 : null;
var hs = [fcHorizon(closes, 1), fcHorizon(closes, 7), fcHorizon(closes, 30)];
var sigNow = hs[1].call, sigT = closes.length - 1, sigGuard = 0;
while (sigT > 60 && sigGuard < 240) {
var sigPrev = fcSignal(closes.slice(Math.max(0, sigT - 1 - 130), sigT));
if (!sigPrev || sigPrev !== sigNow) break;
sigT--;
sigGuard++;
}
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
sigSince: fcBarDate(closes.length, sigT), sigDays: closes.length - 1 - sigT,
prob: hs[1].rate != null ? Math.round(hs[1].rate * 100) : null,
rate: hs[1].rate, bars: closes.length
};
}
function basisText(a) {
var trend = a.price > a.ma20 && a.ma20 > a.ma50 ? "صاعد" : (a.price < a.ma20 && a.ma20 < a.ma50 ? "هابط" : "عرضي");
var rsiWord = a.rsi >= 70 ? "تشبّع شرائي" : (a.rsi <= 30 ? "تشبّع بيعي" : (a.rsi >= 50 ? "فوق النص" : "تحت النص"));
var macdTxt = a.macd ? ("MACD " + (a.macd.hist >= 0 ? "فوق إشارته" : "تحت إشارته") + " (" + fcNum(a.macd.line) + " مقابل " + fcNum(a.macd.signal) + ")") : "MACD غير متاح";
var bollTxt = a.boll ? ("بولينجر: السعر عند " + Math.round(a.boll.pctB * 100) + "% من النطاق (" + fmtUsd(a.boll.lo) + " – " + fmtUsd(a.boll.up) + ")") : "بولينجر غير متاح";
var volTxt = a.vol7 != null ? ("تقلب 7 أيام ±" + a.vol7.toFixed(1) + "%") : "التقلب غير متاح";
var atrTxt = a.atr != null ? ("متوسط الحركة اليومية " + fmtUsd(a.atr)) : "";
return "الاتجاه " + trend + "؛ السعر " + (a.price > a.ma20 ? "فوق" : "تحت") + " متوسط 20 يوم (" + fmtUsd(a.ma20) + ") و" +
(a.ma20 > a.ma50 ? "فوق" : "تحت") + " متوسط 50 يوم (" + fmtUsd(a.ma50) + ")؛ " +
"RSI(14) " + a.rsi.toFixed(0) + " (" + rsiWord + ")؛ " + macdTxt + "؛ " + bollTxt + "؛ " + volTxt +
(atrTxt ? "؛ " + atrTxt : "") + "؛ " +
(a.mom == null ? "الزخم غير متاح" : "الزخم 30 يوم " + (a.mom >= 0 ? "+" : "") + a.mom.toFixed(1) + "%") + "؛ " +
(a.sup != null && a.res != null ? "أقرب دعم 20 يوم " + fmtUsd(a.sup) + " (" + (a.supPct >= 0 ? "+" : "") + a.supPct.toFixed(1) + "%) ومقاومة " + fmtUsd(a.res) + " (+" + a.resPct.toFixed(1) + "%)؛ " : "") +
(a.trend != null ? "توافق المؤشرات " + a.trend + "/100 (" + (a.trend >= 65 ? "قوي" : (a.trend >= 45 ? "متوسط" : "ضعيف")) + ")." : "");
}
function hzLabel(h) { return h === 1 ? "24 ساعة" : (h === 7 ? "7 أيام" : "30 يوم"); }
function hzRows(a) {
return a.hs.map(function (x) {
var lb = x.call === "up" ? "صاعد" : (x.call === "down" ? "هابط" : "عرضي");
var cls = x.call === "up" ? "up" : (x.call === "down" ? "down" : "flat");
var acc = x.rate != null
? "نجاح تاريخي " + Math.round(x.rate * 100) + "% · " + x.n + " حالة" + (fcWin(x) ? " (" + fcWin(x) + ")" : "") + (x.rate < FC_WEAK_RATE ? " ⚠ إشارة ضعيفة" : "")
: "حالات قليلة (" + x.n + ") — مفيش نسبة";
var rng = (x.lo != null && x.hi != null) ? fmtUsd(x.lo) + " – " + fmtUsd(x.hi) : "غير متاح";
return '<div class="fc-hrow"><span class="hl">' + hzLabel(x.h) + '</span>' +
'<span class="hc ' + cls + '">' + lb + '</span>' +
'<span class="ha">' + acc + '</span>' +
'<span class="hr" title="مدى تقلّب محسوب من تقلّب آخر 30 يوم — مش توقع سعر">' + rng + '</span></div>';
}).join("");
}
var WATCH_KEY = "nabd.watch.v1", ALERT_KEY = "nabd.alerts.v1", onlyWatched = false, lastList = [];
function alertsGet() {
try { var a = JSON.parse(localStorage.getItem(ALERT_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function alertsSet(a) { try { localStorage.setItem(ALERT_KEY, JSON.stringify(a)); } catch (e) {} }
function alertAdd(coin, dir, price) {
var a = alertsGet();
a.push({ id: "al" + Date.now() + Math.floor(Math.random() * 999), coin: coin, dir: dir, price: price, at: Date.now() });
alertsSet(a);
try { renderAlertsPanel(); } catch (e) {}
try { paintAlertBells(); } catch (e) {}
}
function alertRemove(id) {
alertsSet(alertsGet().filter(function (x) { return x.id !== id; }));
try { renderAlertsPanel(); } catch (e) {}
try { paintAlertBells(); } catch (e) {}
}
function paintAlertBells() {
try {
var ids = {};
alertsGet().forEach(function (a) { ids[a.coin] = 1; });
var nms = document.querySelectorAll(".coin .nm");
for (var i = 0; i < nms.length; i++) {
var nm = nms[i];
var host = nm.closest("[data-id]");
var id = host ? host.getAttribute("data-id") : null;
var bell = nm.querySelector(".albell");
if (id && ids[id]) {
if (!bell) {
var sp = document.createElement("span");
sp.className = "albell";
sp.textContent = "\uD83D\uDD14";
sp.title = "عليها تنبيه سعر";
sp.setAttribute("aria-label", "عليها تنبيه سعر");
sp.style.cssText = "font-size:10px;margin-inline-start:5px;opacity:.8";
nm.appendChild(sp);
}
} else if (bell) { bell.parentNode.removeChild(bell); }
}
} catch (e) {}
}
var bellTimer = null;
function scheduleBellPaint() {
if (bellTimer) return;
bellTimer = setTimeout(function () { bellTimer = null; paintAlertBells(); }, 400);
}
try {
document.addEventListener("DOMContentLoaded", paintAlertBells);
new MutationObserver(scheduleBellPaint).observe(document.body, { childList: true, subtree: true });
setTimeout(paintAlertBells, 1200);
} catch (e) {}
var FIRED_KEY = "nabd.alerts.fired.v1";
function firedGet() {
try { var a = JSON.parse(localStorage.getItem(FIRED_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function firedSet(a) {
try { localStorage.setItem(FIRED_KEY, JSON.stringify(a.slice(-8))); } catch (e) {}
}
function firedName(id) {
var nm = id;
try { COINS.forEach(function (z) { if (z[0] === id) nm = arOf(z[0]) || z[1]; }); } catch (e) {}
return nm;
}
function renderFiredLog(items) {
var panel = $("fcAlertsPanel");
if (!panel) return;
var host = document.getElementById("fcFiredLog");
if (!items.length) { if (host) host.parentNode.removeChild(host); return; }
if (!host) {
host = document.createElement("div");
host.id = "fcFiredLog";
host.style.cssText = "margin-top:10px;border-top:1px solid #1d3350;padding-top:8px";
panel.appendChild(host);
}
host.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><small style="color:#8ba0bd">آخر تنبيهات اشتغلت واتشالت من القايمة</small><button type="button" id="fcFiredClear" style="background:none;border:0;color:#6f86a6;font-size:11.5px;cursor:pointer;padding:0">امسح السجل</button></div>' +
items.slice().reverse().map(function (f) {
var t = "";
try { t = new Date(f.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); } catch (e) {}
return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:#a8bbd4;padding:3px 0"><span>' + firedName(f.coin) + ' <small style="color:#7f93b0">' + (f.dir === "above" ? "فوق" : "تحت") + " " + fmtNum(f.price) + '</small></span><span><small style="color:#8ba0bd">وصل ' + fmtUsd(f.now) + (t ? " · " + t : "") + "</small></span></div>";
}).join("");
var clr = document.getElementById("fcFiredClear");
if (clr) clr.addEventListener("click", function () { firedSet([]); renderFiredLog([]); renderAlertsPanel(); });
}
function updateTopChip() {
try {
var host = document.querySelector(".topbar-in");
if (!host) return;
var chip = document.getElementById("topAlertsChip");
var n = alertsGet().length;
if (!n) { if (chip && chip.parentNode) chip.parentNode.removeChild(chip); return; }
if (!chip) {
chip = document.createElement("button");
chip.id = "topAlertsChip";
chip.type = "button";
chip.className = "alchip";
chip.title = "التنبيهات المحفوظة";
chip.addEventListener("click", function () {
try {
if (location.hash !== "#forecast") location.hash = "forecast";
var p2 = document.getElementById("fcAlertsPanel");
if (p2) setTimeout(function () { p2.scrollIntoView({ block: "center" }); }, 60);
} catch (e) {}
});
var share = document.getElementById("shareTop");
if (share && share.parentNode) share.parentNode.insertBefore(chip, share.nextSibling);
else host.appendChild(chip);
}
chip.innerHTML = '<span aria-hidden="true">\uD83D\uDD14</span><span>' + n + ' تنبيه</span>';
chip.setAttribute("aria-label", "عندك " + n + " تنبيه سعر محفوظ — افتحهم في تبويب التنبؤ");
} catch (e) {}
}
function notifState() {
if (!window.Notification) return "unsupported";
return Notification.permission;
}
function renderNotifRow() {
var btn = document.getElementById("fcNotifBtn"), st = document.getElementById("fcNotifState");
if (!btn || !st) return;
var s = notifState();
if (s === "unsupported") { btn.hidden = true; st.textContent = "المتصفح ده مش بيدعم إشعارات الويب، فالتنبيه هيظهر جوه الصفحة بس."; return; }
if (s === "granted") { btn.hidden = true; st.textContent = "إشعارات المتصفح شغالة — التنبيه بيوصلك كإشعار على الجهاز طول ما الصفحة مفتوحة، حتى لو في تبويب تاني. مفيش حاجة بتوصل وانت قافل الموقع."; return; }
if (s === "denied") { btn.hidden = true; st.textContent = "المتصفح رافض الإشعارات للموقع ده. تقدر تسمحها من إعدادات الموقع في المتصفح (أيقونة القفل جنب العنوان)."; return; }
btn.hidden = false;
btn.textContent = "شغّل إشعارات المتصفح";
st.textContent = "من غير الإشعارات، التنبيه بيظهر جوه الصفحة بس.";
}
function renderAlertsPanel() {
var panel = $("fcAlertsPanel"), box = $("fcAlertsBox");
try { updateTopChip(); } catch (e) {}
if (!panel || !box) return;
var list = alertsGet();
var firedLog = firedGet();
if (!list.length && !firedLog.length) { panel.hidden = true; box.innerHTML = ""; renderFiredLog([]); return; }
panel.hidden = false;
try { renderNotifRow(); } catch (e) {}
renderFiredLog(firedLog);
list = list.slice().sort(function (x, y) {
function d(al) {
var a = coinCacheGet(al.coin);
if (!a || a.price == null || !a.price) return Infinity;
return Math.abs(al.price / a.price - 1);
}
return d(x) - d(y);
});
box.innerHTML = list.map(function (al) {
var nm = al.coin;
COINS.forEach(function (z) { if (z[0] === al.coin) nm = arOf(z[0]) || z[1]; });
var a = coinCacheGet(al.coin);
var cur = a && a.price != null ? a.price : null;
var dist = (cur != null && cur > 0) ? ((al.price / cur - 1) * 100) : null;
return '<div class="cd-arow" data-alert-coin="' + al.coin + '" role="button" tabindex="0" style="cursor:pointer">' +
'<span>' + nm + ' <small style="color:#7f93b0">' + (al.dir === "above" ? "فوق" : "تحت") + " " + fmtNum(al.price) + "</small></span>" +
'<span style="display:flex;gap:10px;align-items:center">' +
(dist != null
? '<small style="color:#8ba0bd">السعر الآن ' + fmtUsd(cur) + " · فاضل " + (dist >= 0 ? "+" : "") + dist.toFixed(1) + "%</small>"
: '<small style="color:#8ba0bd">مفيش سعر محسوب دلوقتي</small>') +
'<button type="button" data-adel2="' + al.id + '" aria-label="امسح التنبيه">✕</button></span></div>';
}).join("");
Array.prototype.forEach.call(box.querySelectorAll("[data-alert-coin]"), function (el) {
el.addEventListener("click", function (e) {
if (e.target && e.target.closest && e.target.closest("[data-adel2]")) return;
var acid = el.getAttribute("data-alert-coin");
if (window.__openCoin) window.__openCoin(acid);
else location.hash = "c/" + acid;
});
});
var when = $("fcAlertsWhen");
if (when) when.textContent = (window.__lastAlertCheck ? "آخر فحص للتنبيهات: " + new Date(window.__lastAlertCheck).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + " — " : "") + "الفحص بيتم كل دقيقة طول ما الصفحة مفتوحة، ومفيش سيرفر بيبعت وانت قافل الموقع.";
Array.prototype.forEach.call(box.querySelectorAll("[data-adel2]"), function (b) {
b.addEventListener("click", function (e) {
e.stopPropagation();
alertRemove(b.getAttribute("data-adel2"));
try { renderAlertList(); } catch (err) {}
});
});
}
function fmtNum(v) { return Number(v).toLocaleString("en-US", { maximumFractionDigits: 6 }); }
function showAlertBanner(html) {
var b = document.getElementById("fcAlertBanner");
if (!b) {
b = document.createElement("div");
b.id = "fcAlertBanner";
b.setAttribute("role", "status");
document.body.appendChild(b);
}
b.innerHTML = '<span>' + html + '</span><button type="button" id="fcAlertClose">تمام</button>';
b.hidden = false;
var c = document.getElementById("fcAlertClose");
if (c) c.addEventListener("click", function () { b.hidden = true; });
}
function checkAlerts() {
window.__lastAlertCheck = Date.now();
try {
var whenEl = $("fcAlertsWhen");
if (whenEl && !$("fcAlertsPanel").hidden) whenEl.textContent = "آخر فحص للتنبيهات: " + new Date(window.__lastAlertCheck).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + " — الفحص بيتم كل دقيقة طول ما الصفحة مفتوحة، ومفيش سيرفر بيبعت وانت قافل الموقع.";
} catch (e) {}
var list = alertsGet();
try { var cdet = $("coinDet"); if (cdet && !cdet.hidden && list.length) renderAlertList(); } catch (e) {}
if (!list.length) return;
var fired = [], keep = [];
list.forEach(function (al) {
var a = coinCacheGet(al.coin);
if (!a || a.price == null) { keep.push(al); return; }
var hit = al.dir === "above" ? a.price >= al.price : a.price <= al.price;
if (hit) fired.push({ al: al, now: a.price }); else keep.push(al);
});
if (!fired.length) return;
alertsSet(keep);
try {
firedSet(firedGet().concat(fired.map(function (f) { return { coin: f.al.coin, dir: f.al.dir, price: f.al.price, now: f.now, at: Date.now() }; })));
} catch (e) {}
var msg = fired.map(function (f) {
var nm = f.al.coin;
COINS.forEach(function (c) { if (c[0] === f.al.coin) nm = c[1]; });
return nm + " وصل " + fmtUsd(f.now) + " (" + (f.al.dir === "above" ? "فوق" : "تحت") + " " + fmtNum(f.al.price) + ")";
}).join(" · ");
showAlertBanner("🔔 تنبيه السعر: " + msg);
try {
if (document.hidden) {
window.__titlePrev = document.title;
document.title = "🔔 " + fired.length + " تنبيه سعر اشتغل — نبض السوق";
if (!window.__titleWatch) {
window.__titleWatch = true;
document.addEventListener("visibilitychange", function () {
if (!document.hidden) document.title = window.__titlePrev || "نبض السوق — أسعار وتوقعات الأسواق";
});
}
}
} catch (e) {}
try {
if (window.Notification && Notification.permission === "granted") {
new Notification("نبض السوق — تنبيه سعر", { body: msg });
}
} catch (e) {}
try { renderAlertList && renderAlertList(); } catch (e) {}
try { renderAlertsPanel(); } catch (e) {}
}
var cdAlertEdit = null;
function renderAlertList() {
var box = document.getElementById("cdAlertList");
if (!box) return;
var cur = document.getElementById("coinDet");
var coin = box.getAttribute("data-coin");
var list = alertsGet().filter(function (x) { return x.coin === coin; });
if (!list.length) { box.innerHTML = '<p class="note" style="margin:6px 0 0">مفيش تنبيهات على العملة دي.</p>'; return; }
var pa = coinCacheGet(coin), curP = pa && pa.price ? pa.price : null;
box.innerHTML = list.map(function (al) {
var extra = "";
if (curP) {
if (al.dir === "above") {
extra = (curP >= al.price) ? " · السعر عدّاه" : " · فاضل " + ((al.price / curP - 1) * 100).toFixed(1) + "%";
} else {
extra = (curP <= al.price) ? " · السعر عدّاه" : " · فاضل " + ((curP / al.price - 1) * 100).toFixed(1) + "%";
}
}
if (cdAlertEdit && cdAlertEdit.id === al.id) {
return '<div class="cd-arow" style="flex-wrap:wrap;gap:6px">' +
'<input type="number" inputmode="decimal" id="cdEditPrice" value="' + (cdAlertEdit.price != null ? cdAlertEdit.price : al.price) + '" aria-label="السعر الجديد" style="flex:1;min-width:90px;background:rgba(12,24,44,.9);border:1px solid rgba(47,216,234,.3);color:#e6f1ff;border-radius:10px;padding:7px;font-family:inherit">' +
'<button type="button" data-aedir="above" aria-pressed="' + (cdAlertEdit.dir === "above") + '">فوق</button>' +
'<button type="button" data-aedir="below" aria-pressed="' + (cdAlertEdit.dir === "below") + '">تحت</button>' +
'<button type="button" data-asave="' + al.id + '">احفظ</button>' +
'<button type="button" data-acancel="1">إلغاء</button></div>';
}
return '<div class="cd-arow"><span>' + (al.dir === "above" ? "فوق" : "تحت") + " " + fmtNum(al.price) + '<small style="color:#8ba0bd;font-size:11.5px">' + extra + '</small></span>' +
'<button type="button" data-aedit="' + al.id + '" aria-label="عدّل التنبيه">عدّل</button>' +
'<button type="button" data-adel="' + al.id + '" aria-label="امسح التنبيه">✕</button></div>';
}).join("");
function alertUpdate(id, price, dir) {
var a = alertsGet(), hit = false;
a.forEach(function (x) { if (x.id === id) { x.price = price; x.dir = dir; hit = true; } });
if (hit) alertsSet(a);
return hit;
}
Array.prototype.forEach.call(box.querySelectorAll("[data-adel]"), function (b) {
b.addEventListener("click", function () {
alertRemove(b.getAttribute("data-adel"));
cdAlertEdit = null;
renderAlertList();
});
});
Array.prototype.forEach.call(box.querySelectorAll("[data-aedit]"), function (b) {
b.addEventListener("click", function () {
var id = b.getAttribute("data-aedit");
var one = alertsGet().filter(function (x) { return x.id === id; })[0];
cdAlertEdit = { id: id, dir: one ? one.dir : "above", price: one ? one.price : null };
renderAlertList();
});
});
Array.prototype.forEach.call(box.querySelectorAll("[data-aedir]"), function (b) {
b.addEventListener("click", function () {
if (!cdAlertEdit) return;
var inp = document.getElementById("cdEditPrice");
var v = inp ? parseFloat(String(inp.value).replace(/,/g, "").trim()) : null;
cdAlertEdit.dir = b.getAttribute("data-aedir");
if (v != null && isFinite(v) && v > 0) cdAlertEdit.price = v;
renderAlertList();
});
});
Array.prototype.forEach.call(box.querySelectorAll("[data-acancel]"), function (b) {
b.addEventListener("click", function () { cdAlertEdit = null; renderAlertList(); });
});
Array.prototype.forEach.call(box.querySelectorAll("[data-asave]"), function (b) {
b.addEventListener("click", function () {
var id = b.getAttribute("data-asave");
var inp = document.getElementById("cdEditPrice");
var v = inp ? parseFloat(String(inp.value).replace(/,/g, "").trim()) : NaN;
if (!cdAlertEdit || !isFinite(v) || v <= 0) {
if (inp) { inp.style.borderColor = "rgba(255,154,165,.8)"; try { inp.focus(); } catch (e) {} }
return;
}
alertUpdate(id, v, cdAlertEdit.dir);
cdAlertEdit = null;
try { renderAlertList(); } catch (e) {}
try { renderAlertsPanel(); } catch (e) {}
try { updateTopChip(); } catch (e) {}
});
});
var lt = window.__lastAlertCheck ? new Date(window.__lastAlertCheck).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) : null;
box.insertAdjacentHTML("beforeend", '<p class="note" style="margin:6px 0 0;font-size:11.5px">' + (lt ? "آخر فحص للتنبيهات: " + lt + " — بيتحقق كل دقيقة طول ما الصفحة مفتوحة." : "التنبيه بيتحقق كل دقيقة طول ما الصفحة مفتوحة.") + "</p>");
}
function watchGet() {
try { var a = JSON.parse(localStorage.getItem(WATCH_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; } catch (e) { return []; }
}
function watchSet(a) { try { localStorage.setItem(WATCH_KEY, JSON.stringify(a)); } catch (e) {} }
function watchHas(id) { return watchGet().indexOf(id) >= 0; }
function watchToggle(id) {
var a = watchGet(), i = a.indexOf(id);
if (i >= 0) a.splice(i, 1); else a.push(id);
watchSet(a);
renderWatchBar();
try {
var cv = $("view-crypto");
if (cv && !cv.hidden && window.__cryptoFavSync) window.__cryptoFavSync();
} catch (e) {}
return i < 0;
}
function renderWatchBar() {
var bar = $("fcWatchBar"); if (!bar) return;
var n = watchGet().length;
bar.hidden = n === 0 && !onlyWatched;
if (bar.hidden) { bar.innerHTML = ""; return; }
var watched = watchGet(), wpairs = [];
try {
wpairs = (window.__changedPairs || []).filter(function (p) { return watched.indexOf(p.id) >= 0; });
} catch (e) { wpairs = []; }
function dirWord(k) { return k === "up" ? "صاعد" : (k === "down" ? "هابط" : "عرضي"); }
bar.innerHTML = '<button type="button" id="fcWatchOnly" aria-pressed="' + (onlyWatched ? "true" : "false") + '">' +
(onlyWatched ? "عرض كل الأسواق" : "متابعتي (" + n + ")") + "</button>" +
(wpairs.length
? '<span class="fc-new">إشارة متابعتك اتغيّرت: ' + wpairs.slice(0, 3).map(function (p) { return p.name + " (كان " + dirWord(p.prev) + ")"; }).join(" · ") + (wpairs.length > 3 ? " +" + (wpairs.length - 3) : "") + "</span>"
: '<span class="muted">' + (n ? "اضغط ★ على أي كارت تضيفه أو تشيله — محفوظة على الجهاز ده" : "لسه مفيش حاجة في متابعتي — اضغط ☆ على أي كارت") + "</span>");
var b = $("fcWatchOnly");
if (b) b.addEventListener("click", function () {
onlyWatched = !onlyWatched;
renderWatchBar();
render(lastList);
});
}
var PREV_KEY = "nabd.fc.prev.v1";
function prevRaw(id) {
try { var o = JSON.parse(localStorage.getItem(PREV_KEY) || "{}"); return o[id] || null; } catch (e) { return null; }
}
function prevCall(id) {
var v = prevRaw(id);
if (!v) return null;
return typeof v === "string" ? v : (v.c || null);
}
function prevAt(id) {
var v = prevRaw(id);
return (v && typeof v === "object") ? v.at : null;
}
function arCount(n, one, two, few, many) {
if (n === 1) return one;
if (n === 2) return two;
if (n <= 10) return n + " " + few;
return n + " " + many;
}
function fcAgo(at) {
if (!at) return "";
var m = Math.round((Date.now() - at) / 60000);
if (m < 60) return "من " + arCount(Math.max(1, m), "دقيقة", "دقيقتين", "دقائق", "دقيقة");
var h = Math.round(m / 60);
if (h < 24) return "من " + arCount(h, "ساعة", "ساعتين", "ساعات", "ساعة");
var d = Math.round(h / 24);
return "من " + arCount(d, "يوم", "يومين", "أيام", "يوم");
}
function saveCalls(list) {
try {
var o = JSON.parse(localStorage.getItem(PREV_KEY) || "{}"), ch = false;
(list || []).forEach(function (x) {
if (!x || !x.c || !x.a || !x.a.call) return;
var cur = o[x.c[0]];
var curCall = (cur && typeof cur === "object") ? cur.c : cur;
if (curCall !== x.a.call) { o[x.c[0]] = { c: x.a.call, at: Date.now() }; ch = true; }
});
if (ch) localStorage.setItem(PREV_KEY, JSON.stringify(o));
} catch (e) {}
}
function cardHTML(c, a, stale, at) {
if (!a) {
return '<article class="fc" data-coin="' + c[0] + '"><div class="fc-top"><span>' + c[1] + ' <span style="color:#7f93b0;font-size:11.5px">' + c[2] + "</span></span></div>" +
'<div class="fc-call"><span class="fc-pill flat">مفيش بيانات كافية للتنبؤ</span></div>' +
'<div class="fc-basis">المصدر مارجّعش سلسلة أسعار يومية كافية لهذه العملة دلوقتي، فمفيش توقع بدل ما نطلع رقم من غير بيانات.</div></article>';
}
var label = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var cls = a.call === "up" ? "up" : (a.call === "down" ? "down" : "flat");
var pct = (a.lo != null && a.hi != null && a.hi > a.lo)
? Math.max(2, Math.min(98, ((a.price - a.lo) / (a.hi - a.lo)) * 100)) : 50;
var accTop = a.rate != null
? "نجاح تاريخي " + Math.round(a.rate * 100) + "% · " + a.hs[1].n + " حالة" + (a.rate < FC_WEAK_RATE ? ' <span class="fct-low">إشارة ضعيفة</span>' : "")
: "حالات قليلة — مفيش نسبة موثوقة";
var chips = [
{ t: "RSI " + a.rsi.toFixed(0), h: "RSI(14) من 0 لـ100: فوق 70 تشبّع شراء، وتحت 30 تشبّع بيع — مؤشر، مش توصية." },
a.trend != null ? { t: "توافق المؤشرات " + a.trend + "/100", h: "مقياس اتفاق المؤشرات من 100 (متوسطات + RSI + زخم + MACD) — اتفاق مش نسبة نجاح ولا احتمال." } : null,
{ t: (a.price > a.ma20 ? "فوق" : "تحت") + " متوسط 20", h: "السعر " + (a.price > a.ma20 ? "فوق" : "تحت") + " متوسط آخر 20 شمعة يومية." },
{ t: (a.ma20 > a.ma50 ? "فوق" : "تحت") + " متوسط 50", h: "متوسط 20 يوم " + (a.ma20 > a.ma50 ? "فوق" : "تحت") + " متوسط 50 يوم — اتجاه المدى المتوسط." },
a.macd ? { t: "MACD " + (a.macd.hist >= 0 ? "+" : "") + fcNum(a.macd.hist), h: "MACD: الفرق بين متوسطين متحركين (12 و26). القيمة الموجبة ميل صاعد في المؤشر نفسه." } : null,
a.boll ? { t: "بولينجر " + Math.round(a.boll.pctB * 100) + "%", h: "موقع السعر جوه نطاق بولينجر: 0% عند الحد الأدنى و100% عند الأعلى." } : null,
a.vol7 != null ? { t: "تقلب 7 أيام ±" + a.vol7.toFixed(1) + "%", h: "انحراف معياري واحد للحركة على 7 أيام، محسوب من تقلّب آخر 30 يوم — رقم إحصائي، مش مدى مضمون." } : null,
a.mom == null ? null : { t: "زخم 30 يوم " + (a.mom >= 0 ? "+" : "") + a.mom.toFixed(1) + "%", h: "تغيّر السعر في آخر 30 يوم بالنسبة المئوية." }
].filter(Boolean).map(function (x) { return '<span class="fc-chip" title="' + String(x.h).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") + '">' + x.t + "</span>"; }).join("");
var staleNote = stale && at
? '<div class="fc-stale">بيانات محفوظة من ' + new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + " — المصدر مش متاح دلوقتي</div>"
: "";
var sparkHTML = (function () {
var ser = coinCacheSeries(c[0], 30);
if (!ser || ser.length < 10) return "";
var W = 104, H = 30, P = 2;
var mn = Math.min.apply(null, ser), mx = Math.max.apply(null, ser), sp = (mx - mn) || 1;
var pts = ser.map(function (v, i) {
return (P + (W - 2 * P) * (i / (ser.length - 1))).toFixed(1) + "," + (P + (H - 2 * P) * (1 - (v - mn) / sp)).toFixed(1);
}).join(" ");
var ch = (ser[ser.length - 1] / ser[0] - 1) * 100;
var col = ch >= 0 ? "#31d0a5" : "#ff6b81";
return '<div class="fc-spark"><svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="شارت آخر 30 يوم"><polyline points="' + pts +
'" fill="none" stroke="' + col + '" stroke-width="1.6" stroke-linejoin="round"></polyline></svg>' +
'<span class="lbl">30 يوم</span><span class="chg" style="color:' + col + '">' + (ch >= 0 ? "+" : "") + ch.toFixed(1) + "%</span></div>";
})();
var srHTML = (a.sup != null && a.res != null && a.supPct != null && a.resPct != null)
? '<div class="fc-sr" style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;color:#8ba0bd;margin-top:5px">' +
'<span>دعم 20 يوم <b style="color:#cfe0f5">' + fmtUsd(a.sup) + '</b> (' + (a.supPct >= 0 ? "+" : "") + a.supPct.toFixed(1) + '%)</span>' +
'<span>مقاومة 20 يوم <b style="color:#cfe0f5">' + fmtUsd(a.res) + '</b> (+' + a.resPct.toFixed(1) + '%)</span></div>'
: "";
var onW = watchHas(c[0]);
return '<article class="fc" data-coin="' + c[0] + '" role="button" tabindex="0" aria-label="تفاصيل ' + c[1] + '" style="cursor:pointer">' +
'<div class="fc-top"><span>' + (arOf(c[0]) ? arOf(c[0]) + " " : "") + c[1] + ' <span style="color:#7f93b0;font-size:11.5px">' + c[2] + "</span></span>" +
'<button class="fc-star" type="button" data-star="' + c[0] + '" aria-pressed="' + (onW ? "true" : "false") + '" aria-label="' + (onW ? "شيل من متابعتي" : "ضيف لمتابعتي") + '">' + (onW ? "★" : "☆") + "</button>" +
'<span class="fc-price">' + fmtUsd(dspPrice(c[0], a.price)) + "</span></div>" +
'<div class="fc-call"><span class="fc-pill ' + cls + '">' + label + " · 7 أيام</span>" +
'<span class="fc-prob">' + accTop + "</span>" +
(function () {
var pc = prevCall(c[0]);
if (!pc || !a.call || pc === a.call) return "";
var was = pc === "up" ? "كان صاعد" : (pc === "down" ? "كان هابط" : "كان عرضي");
var ago = fcAgo(prevAt(c[0]));
return '<span class="fc-new">اتغيّرت · ' + was + (ago ? " · " + ago : "") + "</span>";
})() + "</div>" +
(a.sigSince ? '<div class="fc-since">الإشارة قائمة من ' + fcDateShort(a.sigSince) + (a.sigDays ? " · " + a.sigDays + " يوم" : "") + "</div>" : "") +
hzRows(a) +
sparkHTML +
'<div class="fc-bar"><i style="left:' + pct.toFixed(1) + '%"></i></div>' +
'<div class="fc-ends"><span title="أقل مدى تقلّب محسوب">' + fmtUsd(a.lo) + '</span><span title="أعلى مدى تقلّب محسوب">' + fmtUsd(a.hi) + "</span></div>" +
srHTML +
'<div class="fc-chips">' + chips + "</div>" +
'<button class="fc-why" type="button" data-why="1" aria-expanded="false">ليه؟ الأسباب</button>' +
'<div class="fc-basis" hidden>على أي أساس: ' + basisText(a) + "</div>" +
'<span class="fc-det">التفاصيل والشارت ›</span>' +
staleNote +
'<div class="fc-note">نسبة النجاح = نجاح نفس القاعدة على أسعار آخر (' + (a.bars || "—") + ' شمعة يومية من OKX) — يعني حوالي آخر 10 شهور، مش سنة كاملة، محسوبة بتقييم كل يوم (حالات متداخلة)' + (fcWin(a.hs[1]) ? " · فترة العينة: " + fcWin(a.hs[1]) : "") + '. والمدى فوق = السعر ± انحراف معياري واحد (تقلّب 30 يوم × جذر المدة) — مدى تقلّب محسوب، مش توقع سعر. نسبة نجاح تاريخية، مش ضمان ومش توصية بشراء أو بيع.</div>' +
"</article>";
}
var tableSort = (function () { try { var v = JSON.parse(localStorage.getItem("nabd.fctsort") || "null"); return (v && v.key) ? v : null; } catch (e) { return null; } })();
function fcSortVal(r, key) {
if (key === "name") return r.name;
if (key === "call") { var m = { "صاعد": 0, "عرضي": 1, "هابط": 2 }; return (m[r.call] != null) ? m[r.call] : 3; }
if (key === "rate") return (r.rate === "") ? null : r.rate;
if (key === "n") return (r.n === "") ? null : r.n;
if (key === "trend") return (r.trend === "") ? null : r.trend;
return null;
}
function markFcHeads() {
var ths = document.querySelectorAll("#fcTable thead th[data-fcsort]");
Array.prototype.forEach.call(ths, function (th) {
var k = th.getAttribute("data-fcsort");
var on = tableSort && tableSort.key === k;
th.setAttribute("aria-sort", on ? (tableSort.dir === "asc" ? "ascending" : "descending") : "none");
});
}
var fcCur = (function () { try { return localStorage.getItem("nabd.fccur") === "egp" ? "egp" : "usd"; } catch (e) { return "usd"; } })();
var fcEgp = null, fcEgpAt = 0;
(function () {
try { var c = JSON.parse(localStorage.getItem("nabd.egprate") || "null"); if (c && c.r > 1) { fcEgp = c.r; fcEgpAt = c.at || 0; } } catch (e) {}
})();
function fcEgpFetch(cb) {
if (fcEgp && Date.now() - fcEgpAt < 86400000) { if (cb) cb(); return; }
fetch("https://open.er-api.com/v6/latest/USD").then(function (r) { return r.json(); }).then(function (j) {
var r = j && j.rates && j.rates.EGP;
if (r) { fcEgp = r; fcEgpAt = Date.now(); try { localStorage.setItem("nabd.egprate", JSON.stringify({ r: r, at: fcEgpAt })); } catch (e) {} }
if (cb) cb();
}).catch(function () { if (cb) cb(); });
}
function fcMoney(v) {
if (v === "" || v == null || isNaN(v)) return "—";
var n = Number(v);
if (fcCur === "egp") {
if (!fcEgp) return "…";
var e = n * fcEgp;
if (e >= 1000) return Math.round(e).toLocaleString("en-US") + " ج.م";
if (e >= 1) return e.toFixed(2) + " ج.م";
if (e >= 0.01) return e.toFixed(4) + " ج.م";
return e.toFixed(6) + " ج.م";
}
return fmtUsd(n);
}
function renderFcTable(order, map) {
var tb = $("fcTableBody"); if (!tb) return;
window.__fcLast = { order: order, map: map };
var rows = order.map(function (c) {
var x = map[c[0]];
if (!x || !x.a) return { id: c[0], name: c[1], sym: c[2], call: "مفيش بيانات كافية", cls: "flat", rateTxt: '<span class="muted" style="font-size:11.5px">مفيش بيانات</span>', rate: "", n: "", win: "", trend: "", price: "", lo: "", hi: "" };
var a = x.a;
var hs = (a.hs && a.hs[1]) ? a.hs[1] : null;
var n = (hs && hs.n != null) ? hs.n : null;
var win = "";
try { win = hs ? fcWin(hs) : ""; } catch (e) { win = ""; }
var rateTxt, lowMark = "";
if (a.rate != null && n != null && n >= FC_MIN_CASES) {
rateTxt = Math.round(a.rate * 100) + "%";
if (a.rate < FC_WEAK_RATE) lowMark = ' <span class="fct-low">إشارة ضعيفة</span>';
} else { rateTxt = '<span class="muted" style="font-size:11.5px">حالات قليلة</span>'; }
return {
id: c[0], name: c[1], sym: c[2],
call: a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي"),
cls: a.call === "up" ? "up" : (a.call === "down" ? "down" : "flat"),
rateTxt: rateTxt + lowMark,
rate: (a.rate != null && n != null && n >= FC_MIN_CASES) ? Math.round(a.rate * 100) : "",
since: a.sigSince ? fcDateShort(a.sigSince) : "",
sinceDays: (a.sigDays != null) ? a.sigDays : "",
n: n != null ? n : "",
win: win,
trend: a.trend != null ? a.trend : "",
price: a.price != null ? a.price : "",
lo: a.lo != null ? a.lo : "",
hi: a.hi != null ? a.hi : ""
};
});
if (tableSort) {
var k = tableSort.key, dir = tableSort.dir === "asc" ? 1 : -1;
rows.sort(function (a, b) {
var va = fcSortVal(a, k), vb = fcSortVal(b, k);
if (va == null && vb == null) return 0;
if (va == null) return 1;
if (vb == null) return -1;
if (typeof va === "string") return dir * va.localeCompare(vb, "ar");
return dir * (va - vb);
});
}
window.__fcRows = rows;
tb.innerHTML = rows.map(function (r) {
if (r.call === "مفيش بيانات كافية") {
return '<tr data-coin="' + r.id + '" role="button" tabindex="0" aria-label="' + r.name + ' — مفيش بيانات كافية"><td><span class="fct-coin">' + (arOf(r.id) ? arOf(r.id) + " " : "") + r.name + ' <span class="fct-sym">' + r.sym + '</span></span></td><td colspan="6" class="muted">مفيش بيانات كافية للتنبؤ</td></tr>';
}
return '<tr data-coin="' + r.id + '" role="button" tabindex="0" aria-label="' + r.name + ' — ' + r.call + '، تفاصيل العملة">' +
'<td><span class="fct-coin">' + (arOf(r.id) ? arOf(r.id) + " " : "") + r.name + ' <span class="fct-sym">' + r.sym + '</span></span></td>' +
'<td><span class="fct-pill ' + r.cls + '">' + r.call + '</span>' + (r.since ? '<div class="fct-since">من ' + r.since + (r.sinceDays ? ' · ' + r.sinceDays + ' يوم' : '') + '</div>' : '') + '</td>' +
'<td class="fct-num">' + r.rateTxt + '</td>' +
'<td class="fct-num">' + (r.n !== "" ? r.n : "—") + '</td>' +
'<td class="fct-sm" style="font-size:11.5px;color:#8ba0bd">' + (r.win || "—") + '</td>' +
'<td class="fct-num">' + (r.trend !== "" ? r.trend + "/100" : "—") + '</td>' +
'<td class="fct-num fct-sm">' + (r.lo !== "" && r.hi !== "" ? fcMoney(r.lo) + " – " + fcMoney(r.hi) : "—") + '</td>' +
'</tr>';
}).join("");
try { markFcHeads(); } catch (e) {}
try { fcFilterApply(); } catch (e) {}
}
function fcCsvText() {
var rows = window.__fcRows || [];
var egp = (fcCur === "egp" && fcEgp) ? fcEgp : null;
var head = ["العملة", "الرمز", "التوقع (7 أيام)", "نسبة النجاح التاريخية %", "عدد الحالات", "فترة العينة", "توافق المؤشرات (0-100)", "السعر (USD)", "أقل مدى تقلّب (USD)", "أعلى مدى تقلّب (USD)"];
if (egp) head = head.concat(["سعر الدولار بالجنيه", "أقل مدى تقلّب (ج.م)", "أعلى مدى تقلّب (ج.م)"]);
function esc(v) {
v = (v == null) ? "" : String(v);
return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
var lines = [head.map(esc).join(",")];
function num(v, sig) {
if (v === "" || v == null || isNaN(v)) return "";
var n = Number(v);
if (n >= 1000) return Math.round(n);
return Number(n.toPrecision(sig || 6));
}
function egpNum(v, sig) {
if (v === "" || v == null || isNaN(v) || !egp) return "";
return Number((Number(v) * egp).toPrecision(sig || 6));
}
rows.forEach(function (r) {
var line = [r.name, r.sym, r.call, r.rate, r.n, r.win, r.trend, num(r.price), num(r.lo), num(r.hi)];
if (egp) line = line.concat([Number(egp.toFixed(4)), egpNum(r.lo), egpNum(r.hi)]);
lines.push(line.map(esc).join(","));
});
return lines.join("\r\n");
}
function fcCsvDownload() {
var btn = $("fcCsv") || document.querySelector("[data-csv]");
try {
var d = new Date();
var stamp = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
var blob = new Blob(["\ufeff" + fcCsvText()], { type: "text/csv;charset=utf-8" });
var url = URL.createObjectURL(blob);
var a = document.createElement("a");
a.href = url; a.download = "nabd-forecast-" + stamp + ".csv";
document.body.appendChild(a); a.click(); a.remove();
setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 5000);
if (btn) { btn.textContent = "اتنزّل ✓"; setTimeout(function () { btn.textContent = "نزّل CSV"; }, 2500); }
} catch (e) {
if (btn) btn.textContent = "النزول مش متاح هنا";
}
}
function bindFcView() {
var box = $("fcView"); if (!box || box.dataset.done) return;
box.dataset.done = "1";
var wrap = $("fcTableWrap"), grid = $("fcGrid"), note = $("fcTableNote");
function apply(v) {
var table = v === "table";
if (wrap) wrap.hidden = !table;
if (note) note.hidden = !table;
if (grid) grid.hidden = table;
Array.prototype.forEach.call(box.querySelectorAll("[data-view]"), function (b) {
b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v));
});
try { localStorage.setItem("nabd.fcview", v); } catch (e) {}
try { fcFilterApply(); } catch (e) {}
}
var cur = "cards"; try { cur = localStorage.getItem("nabd.fcview") || "cards"; } catch (e) {}
apply(cur);
box.addEventListener("click", function (e) {
var c = e.target.closest ? e.target.closest("[data-csv]") : null;
if (c) { fcCsvDownload(); return; }
var b = e.target.closest ? e.target.closest("[data-view]") : null;
if (b) apply(b.getAttribute("data-view"));
});
function goCoin(id) {
try { if (window.__openCoin) window.__openCoin(id); } catch (e) {}
}
if (wrap) {
wrap.addEventListener("click", function (e) {
var el = e.target && e.target.closest ? e.target.closest("[data-coin]") : null;
if (el) goCoin(el.getAttribute("data-coin"));
});
wrap.addEventListener("keydown", function (e) {
if (e.key !== "Enter" && e.key !== " ") return;
var el = e.target && e.target.closest ? e.target.closest("[data-coin]") : null;
if (el) { e.preventDefault(); goCoin(el.getAttribute("data-coin")); }
});
}
try {
var ths = document.querySelectorAll("#fcTable thead th[data-fcsort]");
Array.prototype.forEach.call(ths, function (th) {
th.setAttribute("tabindex", "0");
th.setAttribute("role", "button");
var go = function () {
var k = th.getAttribute("data-fcsort");
var dir = (tableSort && tableSort.key === k && tableSort.dir === "desc") ? "asc" : "desc";
tableSort = { key: k, dir: dir };
try { localStorage.setItem("nabd.fctsort", JSON.stringify(tableSort)); } catch (e) {}
if (window.__fcLast) { try { renderFcTable(window.__fcLast.order, window.__fcLast.map); } catch (e) {} }
try { markFcHeads(); } catch (e) {}
};
th.addEventListener("click", go);
th.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
});
try { markFcHeads(); } catch (e) {}
} catch (e) {}
try {
var curBtn = document.querySelector("#fcView [data-cur]");
if (!curBtn) {
curBtn = document.createElement("button");
curBtn.type = "button";
curBtn.setAttribute("data-cur", "1");
box.appendChild(curBtn);
}
var note = document.getElementById("fcCurNote");
if (!note) {
note = document.createElement("p");
note.id = "fcCurNote";
note.className = "note";
note.style.margin = "8px 0 0";
note.hidden = true;
if (wrap && wrap.parentNode) wrap.parentNode.insertBefore(note, wrap.nextSibling);
}
function paintCur() {
curBtn.textContent = fcCur === "egp" ? "جنيه مصري ✓" : "جنيه مصري";
curBtn.setAttribute("aria-pressed", String(fcCur === "egp"));
if (fcCur === "egp") {
note.hidden = false;
note.textContent = fcEgp
? "المدى محوّل بالجنيه بسعر " + Number(fcEgp).toFixed(2) + " جنيه للدولار (open.er-api.com) — رقم مرجعي يومي، مش سعر بنك، والتحويل بيتم في المتصفح."
: "بجيب سعر الدولار بالجنيه… المدى هيتحوّل أول ما يوصل.";
} else {
note.hidden = true;
}
}
curBtn.addEventListener("click", function () {
fcCur = (fcCur === "egp") ? "usd" : "egp";
try { localStorage.setItem("nabd.fccur", fcCur); } catch (e) {}
paintCur();
if (fcCur === "egp") fcEgpFetch(function () { paintCur(); if (window.__fcLast) { try { renderFcTable(window.__fcLast.order, window.__fcLast.map); } catch (e) {} } });
if (window.__fcLast) { try { renderFcTable(window.__fcLast.order, window.__fcLast.map); } catch (e) {} }
});
paintCur();
if (fcCur === "egp") fcEgpFetch(function () { paintCur(); if (window.__fcLast) { try { renderFcTable(window.__fcLast.order, window.__fcLast.map); } catch (e) {} } });
} catch (e) {}
}
var sortMode = (function () { try { return localStorage.getItem("nabd.fcsort") || "def"; } catch (e) { return "def"; } })();
function bindSort() {
var box = $("fcSort"); if (!box || box.dataset.done) return;
box.dataset.done = "1";
Array.prototype.forEach.call(box.querySelectorAll("[data-sort]"), function (x) {
x.setAttribute("aria-pressed", String(x.getAttribute("data-sort") === sortMode));
});
box.addEventListener("click", function (e) {
var b = e.target.closest ? e.target.closest("[data-sort]") : null;
if (!b) return;
sortMode = b.getAttribute("data-sort");
try { localStorage.setItem("nabd.fcsort", sortMode); } catch (e2) {}
Array.prototype.forEach.call(box.querySelectorAll("[data-sort]"), function (x) {
x.setAttribute("aria-pressed", String(x.getAttribute("data-sort") === sortMode));
});
try { render(lastList); } catch (e3) {}
});
}
function fcNorm(v) { return String(v == null ? "" : v).toLowerCase().replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim(); }
function fcFilterMatch(el, q) {
if (!q) return true;
var hay = fcNorm(el.textContent);
var cid = el.getAttribute("data-coin") || "";
var ar = fcNorm(COIN_AR[cid] || "");
var base = fcNorm(String(cid).replace(/-/g, " "));
return hay.indexOf(q) >= 0 || (ar && ar.indexOf(q) >= 0) || (base && base.indexOf(q) >= 0);
}
function fcFilterApply() {
var inp = document.getElementById("fcGridFilter"), g = $("fcGrid"), cnt = document.getElementById("fcGridFilterCount");
if (!inp) return;
var q = fcNorm(inp.value);
var cards = g ? Array.prototype.slice.call(g.querySelectorAll("article.fc")) : [];
var rows = Array.prototype.slice.call(document.querySelectorAll("#fcTable tbody tr[data-coin]"));
var shownCards = 0, shownRows = 0;
cards.forEach(function (c) { var ok = fcFilterMatch(c, q); c.style.display = ok ? "" : "none"; if (ok) shownCards++; });
rows.forEach(function (r) { var ok = fcFilterMatch(r, q); r.style.display = ok ? "" : "none"; if (ok) shownRows++; });
if (!cnt) return;
if (!q) { cnt.textContent = ""; return; }
var wrap = $("fcTableWrap");
var table = !!(wrap && !wrap.hidden);
var shown = table ? shownRows : shownCards;
var total = table ? rows.length : cards.length;
cnt.textContent = shown ? (shown + " من " + total + " عملة") : "مفيش عملة بالاسم ده — جرّب الاسم الإنجليزي أو الكود";
}
function render(list) {
var g = $("fcGrid"); if (!g) return;
try {
var pg = $("fcProg");
if (pg) {
var done = (list || []).length, total = COINS.length;
if (done >= total) { pg.hidden = true; }
else {
pg.hidden = false;
var pct = total ? Math.round(done / total * 100) : 0;
var bar = pg.querySelector(".fcprog-bar i"); if (bar) bar.style.width = pct + "%";
var sp = pg.querySelector("span");
if (sp) sp.textContent = done ? ("بجيب بيانات " + done + " من " + total + " سوق… (" + pct + "%)") : ("ببدأ أجيب بيانات " + total + " سوق…");
}
}
} catch (e) {}
lastList = list || [];
var map = {};
list.forEach(function (x) { map[x.c[0]] = x; });
setTimeout(function () { try { checkAlerts(); } catch (e) {} try { renderAlertsPanel(); } catch (e) {} try { renderHero(); } catch (e) {} try { renderBreadth(); } catch (e) {} try { renderStrong(); } catch (e) {} try { if (cmpInit) renderCompare(); } catch (e) {} try { renderAcc(); } catch (e) {} try { renderStats(); } catch (e) {} try { primeSeries(); } catch (e) {} try { fcWinSync(); } catch (e) {} }, 60);
var wl = watchGet();
var order = COINS.slice();
if (onlyWatched) order = order.filter(function (c) { return wl.indexOf(c[0]) >= 0; });
else order.sort(function (a, b) { return (wl.indexOf(a[0]) >= 0 ? 0 : 1) - (wl.indexOf(b[0]) >= 0 ? 0 : 1); });
try { bindSort(); } catch (e) {}
if (sortMode !== "def") {
var keyOf = function (c) {
var x = map[c[0]];
if (!x || !x.a) return null;
if (sortMode === "rate") return (x.a.hs && x.a.hs[1] && x.a.hs[1].rate != null) ? x.a.hs[1].rate : null;
return (x.a.vol7 != null) ? Math.abs(x.a.vol7) : null;
};
order.sort(function (a, b) {
var ga = (wl.indexOf(a[0]) >= 0 ? 0 : 1), gb = (wl.indexOf(b[0]) >= 0 ? 0 : 1);
if (ga !== gb) return ga - gb;
var ka = keyOf(a), kb = keyOf(b);
if (ka == null && kb == null) return 0;
if (ka == null) return 1;
if (kb == null) return -1;
return kb - ka;
});
}
try {
g.innerHTML = order.map(function (c) {
var x = map[c[0]];
if (!x) {
return '<article class="fc fc-sk" data-coin="' + c[0] + '"><div class="fc-top"><span>' + c[1] +
' <span style="color:#7f93b0;font-size:11.5px">' + c[2] + '</span></span>' +
'<span class="fc-price">…</span></div>' +
'<div class="fc-call"><span class="flat">جارٍ الحساب…</span></div></article>';
}
return cardHTML(x.c, x.a, x.stale, x.at);
}).join("");
if (!order.length && onlyWatched) {
g.innerHTML = '<p class="note" style="grid-column:1/-1;margin:6px 0">مفيش أسواق في متابعتك دلوقتي. اضغط ☆ على أي كارت تحت أو ★ في جدول العملات الرقمية تضيفه، وبعد كده ارجع هنا. <button type="button" id="fcWatchReset" class="newsclear" style="margin-inline-start:6px">عرض كل الأسواق</button></p>';
var _wr = $("fcWatchReset");
if (_wr) _wr.addEventListener("click", function () { onlyWatched = false; try { renderWatchBar(); } catch (e) {} try { render(lastList); } catch (e) {} });
}
} catch (e) {}
try { fcFilterApply(); } catch (e) {}
try { renderFcTable(order, map); } catch (e) {}
try { bindFcView(); } catch (e) {}
try {
var chNames = [], chPairs = [], prevKnown = 0;
COINS.forEach(function (z) {
var x = map[z[0]];
if (!x || !x.a || !x.a.call) return;
var pc = prevCall(z[0]);
if (pc) { prevKnown++; if (pc !== x.a.call) { chNames.push(z[1]); chPairs.push({ id: z[0], name: z[1], prev: pc }); } }
});
window.__changedNow = chNames;
window.__changedPairs = chPairs;
window.__prevKnown = prevKnown;
} catch (e) { window.__changedNow = []; window.__changedPairs = []; window.__prevKnown = 0; }
try { saveCalls(list); } catch (e) {}
try { renderWatchBar(); } catch (e) {}
try { renderAlertsPanel(); } catch (e) {}
}
function stamp(txt) { var s = $("fcStamp"); if (s) s.textContent = txt; }
function readCacheAny() {
try {
var raw = localStorage.getItem(CACHE_KEY);
if (!raw) return null;
var o = JSON.parse(raw);
if (!o || !o.at || !o.list || !o.list.length) return null;
return o;
} catch (e) { return null; }
}
function readCache() {
try {
var raw = localStorage.getItem(CACHE_KEY);
if (!raw) return null;
var o = JSON.parse(raw);
if (!o || !o.at || !o.list) return null;
if (Date.now() - o.at > TTL) return null;
return o;
} catch (e) { return null; }
}
var COIN_KEY = "nabd.fc.coin.v2";
function coinCacheGet(id) {
try {
var o = JSON.parse(localStorage.getItem(COIN_KEY) || "{}");
var e = o[id];
if (!e || !e.at || Date.now() - e.at > TTL) return undefined;
if (e.src) FCSRC[id] = e.src;
return e.a;
} catch (err) { return undefined; }
}
function coinCacheSet(id, a) {
try {
var o = JSON.parse(localStorage.getItem(COIN_KEY) || "{}");
o[id] = { at: Date.now(), a: a, src: FCSRC[id] || "" };
localStorage.setItem(COIN_KEY, JSON.stringify(o));
} catch (err) {}
}
function coinCacheStale(id) {
try {
var o = JSON.parse(localStorage.getItem(COIN_KEY) || "{}");
var e = o[id];
if (!e || !e.at) return null;
if (!e.a) return null;
if (e.src) FCSRC[id] = e.src;
return { a: e.a, at: e.at };
} catch (err) { return null; }
}
function writeCache(list) {
try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), list: list, src: FCSRC })); } catch (e) {}
}
var FCSRC = {};
function hm(d) { return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); }
function hmDate(d) {
var dt = (d instanceof Date) ? d : new Date(d);
if (isNaN(dt.getTime())) return "—";
try {
var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(dt);
var nowp = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(new Date());
var g = function (arr, t) { for (var i = 0; i < arr.length; i++) if (arr[i].type === t) return arr[i].value; return ""; };
var clock = g(parts, "hour") + ":" + g(parts, "minute");
var sameDay = g(parts, "day") === g(nowp, "day") && g(parts, "month") === g(nowp, "month") && g(parts, "year") === g(nowp, "year");
return sameDay ? clock : g(parts, "day") + "/" + g(parts, "month") + " " + clock;
} catch (e) { return hm(dt); }
}
function srcLabel(map) {
var okx = 0, cg = 0, k;
for (k in (map || {})) { if (map[k] === "okx") okx++; else if (map[k] === "cg") cg++; }
if (!okx && !cg) return "من بيانات السوق اليومية";
if (!cg) return "من شموع OKX اليومية";
if (!okx) return "من أسعار CoinGecko اليومية — OKX مرجّعش بيانات";
return "من شموع OKX اليومية (" + okx + " عملة) وبديل CoinGecko لـ " + cg + " عملة";
}
function load(force) {
if (busy) return;
var g = $("fcGrid");
if (!g) return;
if (!force && loaded) return;
var cached = force ? null : readCache();
if (cached) {
loaded = true;
render(cached.list);
var d = new Date(cached.at);
stamp("آخر حساب: " + hmDate(d) + " — " + srcLabel(cached.src) + " · نسخة محفوظة");
return;
}
var stale = force ? null : readCacheAny();
busy = true;
var out = [], fails = 0;
var updAt = 0, updDone = 0, updCold = false;
function updStamp() {
if (!updAt) return;
var done = Math.min(updDone, COINS.length);
if (updCold) { stamp("جارٍ الحساب… (" + done + " من " + COINS.length + " عملة — أول حساب للصفحة)"); return; }
stamp("آخر حساب: " + hmDate(new Date(updAt)) + " — بيتحدّث دلوقتي… (" + done + " من " + COINS.length + " عملة، والباقي لسه)");
}
if (stale) {
out = stale.list.slice();
loaded = true;
render(out);
updAt = stale.at;
updStamp();
} else {
render([]);
updAt = Date.now();
updCold = true;
updStamp();
}
function putOut(c, a, isStale, at) {
for (var k = 0; k < out.length; k++) {
if (out[k].c[0] === c[0]) {
out[k].a = a;
if (isStale) { out[k].stale = true; out[k].at = at; }
else { try { delete out[k].stale; delete out[k].at; } catch (e) {} }
return;
}
}
if (isStale) out.push({ c: c, a: a, stale: true, at: at });
else out.push({ c: c, a: a });
}
var i = 0;
var failed = [];
function retryPass() {
if (!failed.length) return;
var f = failed.shift();
fetch("https://api.coingecko.com/api/v3/coins/" + f[0] + "/market_chart?vs_currency=usd&days=365&interval=daily")
.then(function (r) { return r.json(); })
.then(function (j) {
var closes = (j && j.prices ? j.prices : []).map(function (p) { return p[1]; });
var a = analyze(closes);
if (a) {
for (var k = 0; k < out.length; k++) if (out[k].c[0] === f[0]) out[k].a = a;
coinCacheSet(f[0], a);
fails = Math.max(0, fails - 1);
render(out);
}
})
.catch(function () {})
.then(function () { setTimeout(retryPass, 2500); });
}
function next() {
updDone = i;
updStamp();
if (FC_PAUSE > Date.now()) { setTimeout(next, FC_PAUSE - Date.now() + 500); return; }
if (i >= COINS.length) {
busy = false; loaded = true;
setTimeout(retryPass, 2000);
var t = new Date();
updAt = 0;
stamp("آخر حساب: " + hmDate(t) + " — " + srcLabel(FCSRC) + (fails ? " (" + fails + " عملة بدون بيانات كافية)" : ""));
if (!fails && !out.some(function (x) { return x && x.stale; })) writeCache(out);
return;
}
var c = COINS[i++];
var url = "https://api.coingecko.com/api/v3/coins/" + c[0] + "/market_chart?vs_currency=usd&days=365&interval=daily";
var cached = coinCacheGet(c[0]);
if (cached !== undefined) {
if (!cached) fails++;
putOut(c, cached);
render(out);
setTimeout(next, 200);
return;
}
function once(attempt) {
fcFetchChart(c[0]).then(function (closes) {
var a = analyze(closes);
if (!a && attempt < 2) { setTimeout(function () { once(attempt + 1); }, 2500); return; }
if (!a) { fails++; failed.push(c); } else { coinCacheSet(c[0], a); try { if (window.__topSignal) window.__topSignal(); } catch (e) {} }
putOut(c, a);
render(out);
FC_GAP = Math.max(450, FC_GAP - 60);
setTimeout(next, FC_GAP);
}).catch(function (e) {
FC_GAP = Math.min(2600, FC_GAP + 700);
FC_PAUSE = Date.now() + 20000;
var wait = /429/.test(String(e && e.message)) ? 9000 : 3500;
if (attempt < 2) { setTimeout(function () { once(attempt + 1); }, wait); return; }
var st = coinCacheStale(c[0]);
if (st) { putOut(c, st.a, true, st.at); render(out); }
else { fails++; failed.push(c); putOut(c, null); render(out); }
setTimeout(next, 1400);
});
}
once(0);
}
next();
}
function idxHTML() {
var rows = [
["EGX 30 — مصر", "https://www.egx.com.eg/", "EGX:EGX30"],
["تاسي — السعودية", "https://www.saudiexchange.sa/", "TADAWUL:TASI"],
["S&P 500 — أمريكا", "https://www.spglobal.com/spdji/en/indices/equity/sp-500/", "SP:SPX"],
["FTSE 100 — بريطانيا", "https://www.londonstockexchange.com/indices/ftse-100", "FTSE:UKX"],
["DAX — ألمانيا", "https://www.deutsche-boerse.com/", "XETR:DAX"],
["Nikkei 225 — اليابان", "https://www.jpx.co.jp/english/markets/indices/nikkei/", "TVC:NI225"]
];
return rows.map(function (r) {
return '<div class="symrow" style="cursor:default"><span class="symname">' + r[0] +
'</span><span style="display:flex;align-items:center;gap:10px"><a href="https://www.tradingview.com/symbols/' + r[2].replace(":", "-") + '/" target="_blank" rel="noopener" class="symcode">السعر اللحظي ↗</a>' +
'<a href="' + r[1] + '" target="_blank" rel="noopener" class="symcode">المصدر الرسمي ↗</a></span></div>';
}).join("");
}
var INFLIGHT = {}, FC_PAUSE = 0, FC_GAP = 550;
var OKX_ID = {
bitcoin: "BTC-USDT", ethereum: "ETH-USDT", binancecoin: "BNB-USDT", solana: "SOL-USDT",
ripple: "XRP-USDT", cardano: "ADA-USDT", dogecoin: "DOGE-USDT", tron: "TRX-USDT",
chainlink: "LINK-USDT", "avalanche-2": "AVAX-USDT", "the-open-network": "TON-USDT",
litecoin: "LTC-USDT", polkadot: "DOT-USDT", "shiba-inu": "SHIB-USDT", near: "NEAR-USDT",
aptos: "APT-USDT", arbitrum: "ARB-USDT", monero: "XMR-USDT", stellar: "XLM-USDT",
"bitcoin-cash": "BCH-USDT", "ethereum-classic": "ETC-USDT", cosmos: "ATOM-USDT",
algorand: "ALGO-USDT", filecoin: "FIL-USDT", pepe: "PEPE-USDT",
sui: "SUI-USDT", aave: "AAVE-USDT"
};
function okxCloses(id) {
var sym = OKX_ID[id];
if (!sym) return Promise.reject(new Error("no okx symbol"));
var url = "https://www.okx.com/api/v5/market/history-candles?instId=" + sym + "&bar=1D&limit=300";
return fetch(url).then(function (r) {
if (!r.ok) throw new Error("http " + r.status);
return r.json();
}).then(function (j) {
if (!j || j.code !== "0" || !j.data || j.data.length < 60) throw new Error("okx empty");
var rows = j.data.slice().reverse();
return rows.map(function (c) { return Number(c[4]); }).filter(function (v) { return v > 0; });
});
}
function cgCloses(id) {
var url = "https://api.coingecko.com/api/v3/coins/" + id + "/market_chart?vs_currency=usd&days=365&interval=daily";
return fetch(url).then(function (r) {
if (!r.ok) throw new Error("http " + r.status);
return r.json();
}).then(function (j) {
return (j && j.prices ? j.prices : []).map(function (p) { return p[1]; });
});
}
function fcFetchChart(id) {
if (INFLIGHT[id]) return INFLIGHT[id];
var pr = okxCloses(id).then(function (cl) { FCSRC[id] = "okx"; return cl; }, function () {
return cgCloses(id).then(function (cl) { FCSRC[id] = "cg"; return cl; });
}).then(function (cl) {
if (cl.length > 60) serSet(id, cl);
INFLIGHT[id] = null;
return cl;
}, function (e) {
INFLIGHT[id] = null;
throw e;
});
INFLIGHT[id] = pr;
return pr;
}
var SER_KEY = "nabd.fc.series.v1", SER_TTL = 6 * 60 * 60 * 1000;
function serSet(id, closes) {
try {
var o = JSON.parse(localStorage.getItem(SER_KEY) || "{}");
o[id] = { at: Date.now(), c: closes.slice(-400) };
localStorage.setItem(SER_KEY, JSON.stringify(o));
} catch (e) {}
}
function fcWinSync() {
try {
var all = serAll(), min = null, max = null, n = 0, k, L;
for (k in all) { L = all[k].length; n++; if (min == null || L < min) min = L; if (max == null || L > max) max = L; }
if (!n) return;
var band = (min === max) ? (max + " شمعة يومية") : ("من " + min + " لـ " + max + " شمعة يومية حسب العملة");
var badge = document.getElementById("fcWinBadge");
if (badge) badge.textContent = "نافذة البيانات: " + band + " — محسوبة من السلاسل المحمّلة (" + n + " عملة)";
var accBand = (min === max) ? (max + " شمعة يومية") : ("من " + min + " لـ " + max + " شمعة يومية");
var acc = document.getElementById("fcAccWin");
if (acc) acc.textContent = "آخر " + accBand + " لكل سوق — محسوبة لوحده";
} catch (e) {}
}
function serAll() {
try {
var o = JSON.parse(localStorage.getItem(SER_KEY) || "{}"), out = {};
for (var k in o) if (o[k] && o[k].c && o[k].c.length > 60 && Date.now() - o[k].at < SER_TTL) out[k] = o[k].c;
return out;
} catch (e) { return {}; }
}
function coinCacheSeries(id, n) {
var all = serAll();
var arr = all[id];
if (!arr || !arr.length) return [];
return n ? arr.slice(-n) : arr;
}
function pearson(x, y) {
var n = Math.min(x.length, y.length);
if (n < 30) return null;
var xs = x.slice(-n), ys = y.slice(-n), rx = [], ry = [], i;
for (i = 1; i < n; i++) { if (xs[i - 1] > 0 && ys[i - 1] > 0) { rx.push(Math.log(xs[i] / xs[i - 1])); ry.push(Math.log(ys[i] / ys[i - 1])); } }
var m = rx.length;
if (m < 25) return null;
var ax = 0, ay = 0;
for (i = 0; i < m; i++) { ax += rx[i]; ay += ry[i]; }
ax /= m; ay /= m;
var sxy = 0, sxx = 0, syy = 0;
for (i = 0; i < m; i++) { var dx = rx[i] - ax, dy = ry[i] - ay; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
if (sxx <= 0 || syy <= 0) return null;
return { r: sxy / Math.sqrt(sxx * syy), n: m };
}
var primed = false;
function primeSeries() {
if (primed) return;
primed = true;
var have = serAll(), todo = [], i;
for (i = 0; i < COINS.length && todo.length < 3; i++) if (!have[COINS[i][0]]) todo.push(COINS[i]);
if (todo.length < 2) return;
var k = 0;
(function step() {
if (k >= todo.length) { try { renderStats(); } catch (e) {} return; }
var c = todo[k++], c2 = todo[k++];
var jobs = [fcFetchChart(c[0]).catch(function () {})];
if (c2) jobs.push(fcFetchChart(c2[0]).catch(function () {}));
Promise.all(jobs).then(function () { setTimeout(step, 2000); });
})();
}
var heroSel = (function () { try { var v = localStorage.getItem("nabd.herosell.v1"); return v && typeof v === "string" ? v : "bitcoin"; } catch (e) { return "bitcoin"; } })();
try { window.__fcHeroRefresh = renderHero; } catch (e) {}
function renderHero() {
var nameEl = $("fcHeroName"); if (!nameEl) return;
var a = coinCacheGet(heroSel);
var c = null;
COINS.forEach(function (z) { if (z[0] === heroSel) c = z; });
if (c) nameEl.textContent = c[1] + " · " + c[2];
var pr = $("fcHeroPrice"), callEl = $("fcHeroCall"), meta = $("fcHeroMeta"), hz = $("fcHeroHz"), chips = $("fcHeroChips");
if (chips && !chips.dataset.done) {
chips.dataset.done = "1";
var _wat = [];
try { var _w = JSON.parse(localStorage.getItem("nabd.watch.v1") || "[]"); if (Array.isArray(_w)) _wat = _w.filter(function (x) { return typeof x === "string"; }); } catch (e) {}
var _heroIds = COINS.slice(0, 8).map(function (z) { return z[0]; });
_wat.forEach(function (id) { if (_heroIds.indexOf(id) < 0) _heroIds.push(id); });
if (heroSel && _heroIds.indexOf(heroSel) < 0) _heroIds.push(heroSel);
chips.innerHTML = _heroIds.map(function (id) {
var z = null;
COINS.forEach(function (q) { if (q[0] === id) z = q; });
if (!z) return "";
return '<button type="button" data-hero="' + z[0] + '" aria-pressed="' + (z[0] === heroSel) + '">' + (_wat.indexOf(z[0]) >= 0 ? "\u2605 " : "") + (arOf(z[0]) || z[1]) + "</button>";
}).join("");
chips.addEventListener("click", function (e) {
var b = e.target.closest ? e.target.closest("[data-hero]") : null;
if (!b) return;
heroSel = b.getAttribute("data-hero");
try { localStorage.setItem("nabd.herosell.v1", heroSel); } catch (e) {}
Array.prototype.forEach.call(chips.querySelectorAll("[data-hero]"), function (x) {
x.setAttribute("aria-pressed", String(x.getAttribute("data-hero") === heroSel));
});
renderHero();
});
}
if (!a) {
pr.textContent = "—";
callEl.className = "fchero-call flat";
callEl.textContent = "جارٍ الحساب…";
meta.textContent = "التوقع الأساسي خلال 7 أيام";
hz.innerHTML = "";
return;
}
var lb = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
callEl.className = "fchero-call " + (a.call === "up" ? "up" : (a.call === "down" ? "down" : "flat"));
callEl.textContent = lb;
var _hp = dspPrice(heroSel, a.price);
if (_hp == null || !isFinite(_hp)) {
/* لو قائمة العملات لسه ما وصلتش، نستخدم آخر إغلاق في الشموع المحمّلة — نفس مصدر المدى المكتوب تحت */
try { var _hs = coinCacheSeries(heroSel, 7); if (_hs && _hs.length) _hp = _hs[_hs.length - 1]; } catch (e5) {}
}
pr.textContent = fmtUsd(_hp);
var _hw = (typeof window.__shWin === "function") ? window.__shWin(a.hs[1]) : "";
var acc = a.rate != null ? ("نسبة نجاح تاريخية " + Math.round(a.rate * 100) + "% · " + a.hs[1].n + " حالة" + (a.rate < FC_WEAK_RATE ? ' <span class="fct-low">إشارة ضعيفة</span>' : "")) : "حالات قليلة — مفيش نسبة موثوقة";
var _l2 = [];
if (_hw) _l2.push("العينة: " + _hw);
if (a.sigSince) _l2.push("الإشارة من " + fcDateShort(a.sigSince) + (a.sigDays ? " (" + a.sigDays + " يوم)" : ""));
meta.innerHTML = '<div>التوقع الأساسي خلال 7 أيام — ' + acc + "</div>" + (_l2.length ? '<div style="font-size:12px;color:#8ba0bd;margin-top:3px">' + _l2.join(" · ") + "</div>" : "");
try { window.__homePulse && window.__homePulse(); } catch (e) {}
/* نفس أساس «نبض النهاردة» بالظبط (fcVal: الكاش الحالي، ولو مفيش يرجع لآخر حساب محفوظ)
   عشان الصفحتين ما يعرضوش «أعلى عملة» مختلفة ولا «X من Y» مختلفة في نفس اللحظة */
var best = null, above = 0, rated = 0;
COINS.forEach(function (z) {
var h7 = fcRated7(fcSavedVal(z[0]));
if (!h7) return;
rated++;
if (h7.rate >= FC_MIN_RATE) above++;
if (!best || h7.rate > best.r) best = { r: h7.rate, n: z[1], cases: h7.n, id: z[0] };
});
var bestEl = $("fcHeroBest");
if (bestEl) {
bestEl.innerHTML = best
? "أعلى نسبة نجاح تاريخية (7 أيام): <b>" + (arOf(best.id) || best.n) + " <bdi dir=\"ltr\">" + Math.round(best.r * 100) + "%</bdi></b> · " + best.cases + " حالة · <b>" + above + "</b> من " + rated + " عملات فوق " + FC_MIN_RATE_TXT + " (صاعد/هابط، بحالات " + FC_MIN_CASES + " على الأقل)"
: "مفيش عملة عندها " + FC_MIN_CASES + " حالة على الأقل — مفيش نسبة نجاح تاريخية موثوقة";
}
hz.innerHTML = a.hs.map(function (x) {
var l2 = x.call === "up" ? "صاعد" : (x.call === "down" ? "هابط" : "عرضي");
var cls = x.call === "up" ? "up" : (x.call === "down" ? "down" : "flat");
var acc2 = x.rate != null ? ("نجاح تاريخي " + Math.round(x.rate * 100) + "% · " + x.n + " حالة" + (fcWin(x) ? " (" + fcWin(x) + ")" : "") + (x.rate < FC_WEAK_RATE ? ' <span class="fct-low">إشارة ضعيفة</span>' : "")) : "حالات قليلة (" + x.n + ")";
var rng = (x.lo != null && x.hi != null) ? fmtUsd(x.lo) + " – " + fmtUsd(x.hi) : "—";
return '<div class="hzb"><div class="hzt">' + hzLabel(x.h) + '</div><div class="hzc ' + cls + '">' + l2 + '</div><div class="hzs">' + acc2 + '</div><div class="hzr">' + rng + "</div></div>";
}).join("");
}
window.__fcWatchSync = function () { try { renderWatchBar(); render(lastList); } catch (e) {} };
try {
var nbtn = document.getElementById("fcNotifBtn");
if (nbtn) nbtn.addEventListener("click", function () {
try {
var pr = Notification.requestPermission();
if (pr && pr.then) pr.then(function () { renderNotifRow(); }, function () { renderNotifRow(); });
else renderNotifRow();
} catch (e) { renderNotifRow(); }
});
} catch (e) {}

window.__fcChart = fcFetchChart;
window.__fcHero = renderHero;
function renderAcc() {
var box = $("fcAcc"); if (!box) return;
var all = [];
COINS.forEach(function (c) { var v = coinCacheGet(c[0]); if (v) all.push({ c: c, a: v }); });
if (!all.length) { box.innerHTML = '<p class="note">بيتحسب لما الكروت تحمّل.</p>'; return; }
function agg(h) {
var w = 0, n = 0, best = null, worst = null;
all.forEach(function (x) {
var hz = x.a.hs ? x.a.hs.filter(function (z) { return z.h === h; })[0] : null;
if (!hz || hz.rate == null) return;
w += hz.w; n += hz.n;
if (!best || hz.rate > best.r) best = { r: hz.rate, n: x.c[1] };
if (!worst || hz.rate < worst.r) worst = { r: hz.rate, n: x.c[1] };
});
return { rate: n ? w / n : null, n: n, markets: all.filter(function (x) { return x.a.hs && x.a.hs.filter(function (z) { return z.h === h && z.rate != null; }).length; }).length, best: best, worst: worst };
}
var rows = [1, 7, 30].map(function (h) {
var a = agg(h);
if (a.rate == null) return '<div class="mrow"><span class="k">' + hzLabel(h) + '</span><span class="v">مفيش حالات كفاية</span></div>';
var cls = a.rate >= 0.55 ? "pos" : (a.rate >= 0.45 ? "neu" : "neg");
return '<div class="mrow"><span class="k">' + hzLabel(h) +
'<br><small style="color:#7f93b0;font-size:11.5px">' + a.markets + " سوق · " + a.n + " حالة</small></span>" +
'<span class="v" style="text-align:start"><span class="sent ' + cls + '">نجاح تاريخي ' + Math.round(a.rate * 100) + "%</span>" +
'<br><small style="color:#7f93b0">أقوى: ' + a.best.n + " " + Math.round(a.best.r * 100) + "% · أضعف: " + a.worst.n + " " + Math.round(a.worst.r * 100) + "%</small></span></div>";
}).join("");
box.innerHTML = rows + '<p class="note" style="margin-top:10px">دي نسبة نجاح القاعدة نفسها على كل الأسواق اللي عندنا بياناتها، محسوبة بتقييم كل يوم على آخر 300 شمعة يومية (حوالي 10 شهور). مش مؤشر أداء استثماري، ومش وعد بنفس النتيجة في المستقبل.</p>';
}
var cmpInit = false;
function cmpFill() {
var A = $("cmpA"), B = $("cmpB");
if (!A || !B) return;
A.innerHTML = COINS.map(function (c) { var ar = (COIN_AR[c[0]] || "").split(" ")[0]; return '<option value="' + c[0] + '">' + (ar ? ar + " · " : "") + c[1] + " · " + c[2] + "</option>"; }).join("");
B.innerHTML = A.innerHTML;
A.value = "bitcoin"; B.value = "ethereum";
try {
var savedCmp = JSON.parse(localStorage.getItem("nabd.cmp.v1") || "null");
if (savedCmp) {
var hasA = Array.prototype.some.call(A.options, function (o) { return o.value === savedCmp.a; });
var hasB = Array.prototype.some.call(B.options, function (o) { return o.value === savedCmp.b; });
if (hasA) A.value = savedCmp.a;
if (hasB) B.value = savedCmp.b;
}
} catch (e) {}
A.addEventListener("change", function () { try { localStorage.setItem("nabd.cmp.v1", JSON.stringify({ a: A.value, b: B.value })); } catch (e) {} renderCompare(); });
B.addEventListener("change", function () { try { localStorage.setItem("nabd.cmp.v1", JSON.stringify({ a: A.value, b: B.value })); } catch (e) {} renderCompare(); });
cmpInit = true;
var rng = document.getElementById("cmpRange");
if (rng) rng.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-cmpp]") : null;
if (!b) return;
var v = parseInt(b.getAttribute("data-cmpp"), 10);
if (!v) return;
cmpDays = v;
try { localStorage.setItem("nabd.cmpdays", String(v)); } catch (e2) {}
renderCompare();
});
}
function cmpSeries(id) {
var s1 = coinCacheSeries(id, 90);
if (s1 && s1.length > 20) return s1;
return null;
}
var cmpDays = 90;
try { var cd0 = parseInt(localStorage.getItem("nabd.cmpdays") || "", 10); if (cd0 === 30 || cd0 === 90 || cd0 === 180 || cd0 === 365) cmpDays = cd0; } catch (e) {}
function cmpRangeSync() {
var sub = document.getElementById("cmpSub");
if (sub) sub.textContent = "أداء نسبي آخر " + cmpDays + " يوم" + (cmpDays === 365 ? " (سنة)" : "");
Array.prototype.forEach.call(document.querySelectorAll("#cmpRange [data-cmpp]"), function (b) {
b.setAttribute("aria-pressed", String(parseInt(b.getAttribute("data-cmpp"), 10) === cmpDays));
});
}
function renderCompare() {
var A = $("cmpA"), B = $("cmpB"), out = $("cmpOut");
if (!A || !B || !out) return;
cmpRangeSync();
var idA = A.value, idB = B.value;
if (idA === idB) { out.innerHTML = '<p class="note">اختار سوقين مختلفين.</p>'; return; }
var sa = cmpSeries(idA), sb = cmpSeries(idB);
if (!sa || !sb) {
out.innerHTML = '<p class="note">بجيب بيانات السوقين…</p>';
var need = [];
if (!sa) need.push(idA);
if (!sb) need.push(idB);
Promise.all(need.map(function (id) { return fcFetchChart(id).catch(function () {}); })).then(function () { renderCompare(); });
return;
}
var want = Math.min(cmpDays + 1, sa.length, sb.length);
var n = want;
var a2 = sa.slice(-want), b2 = sb.slice(-want);
function norm(arr) { var base = arr[0] || 1; return arr.map(function (v) { return v / base * 100; }); }
var na = norm(a2), nb = norm(b2);
var all = na.concat(nb);
var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), sp = (mx - mn) || 1;
var W = 600, H = 180, P = 8;
function X(i) { return (P + (W - 2 * P) * (i / (n - 1))).toFixed(1); }
function Y(v) { return (P + (H - 2 * P) * (1 - (v - mn) / sp)).toFixed(1); }
var pa = na.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ");
var pb = nb.map(function (v, i) { return X(i) + "," + Y(v); }).join(" ");
function nm(id) { var o = id; COINS.forEach(function (c) { if (c[0] === id) o = c[1]; }); var ar = (COIN_AR[id] || "").split(" ")[0]; return ar ? (ar + " · " + o) : o; }
function perf(arr) { return (arr[arr.length - 1] / arr[0] - 1) * 100; }
var pA = perf(a2), pB = perf(b2);
function cell(vA, vB, label, fmt) {
var a1 = fmt ? fmt(vA) : vA, b1 = fmt ? fmt(vB) : vB;
return '<div class="mrow"><span class="k">' + label + '</span><span class="v"><bdi dir="ltr">' + a1 + '</bdi> · <bdi dir="ltr">' + b1 + "</bdi></span></div>";
}
var aA = coinCacheGet(idA), aB = coinCacheGet(idB);
var rows = "";
if (aA && aB) {
/* نفس قواعد العرض في باقي الصفحة: عدد الحالات جنب النسبة، و«إشارة ضعيفة» تحت 45%، و«حالات قليلة» تحت 15 */
function hz(a, h) {
var x = a.hs.filter(function (q) { return q.h === h; })[0];
if (!x) return "—";
var lb = x.call === "up" ? "صاعد" : (x.call === "down" ? "هابط" : "عرضي");
if (x.rate == null || x.n == null || x.n < FC_MIN_CASES) return lb + " — حالات قليلة (" + (x.n == null ? "—" : x.n) + ")";
return lb + " " + Math.round(x.rate * 100) + "% · " + x.n + " حالة" + (x.rate < FC_WEAK_RATE ? ' <span class="fct-low">إشارة ضعيفة</span>' : "");
}
rows = cell(aA.price, aB.price, "السعر", fmtUsd) +
cell(aA.chg1, aB.chg1, "تغيّر آخر يوم %", function (v) { return v == null ? "—" : (v >= 0 ? "+" : "") + v.toFixed(2) + "%"; }) +
cell(aA.trend, aB.trend, "توافق المؤشرات", function (v) { return v == null ? "—" : v + "/100"; }) +
cell(aA.rsi, aB.rsi, "RSI(14)", function (v) { return v == null ? "—" : v.toFixed(0); }) +
'<div class="mrow"><span class="k">توقع 7 أيام</span><span class="v">' + hz(aA, 7) + " · " + hz(aB, 7) + "</span></div>" +
'<div class="mrow"><span class="k">توقع 30 يوم</span><span class="v">' + hz(aA, 30) + " · " + hz(aB, 30) + "</span></div>";
}
out.innerHTML =
'<svg viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" style="width:100%;height:170px;display:block" role="img" aria-label="مقارنة الأداء">' +
'<polyline points="' + pa + '" fill="none" stroke="#2fd8ea" stroke-width="2.2"></polyline>' +
'<polyline points="' + pb + '" fill="none" stroke="#ffc36b" stroke-width="2.2"></polyline></svg>' +
'<div class="cd-legend" style="display:flex;gap:14px;font-size:11.5px;color:#8ba0bd;margin:6px 0 10px">' +
'<span><i style="display:inline-block;width:14px;height:2px;background:#2fd8ea;vertical-align:middle;margin-inline-end:5px"></i>' + nm(idA) + ' <bdi dir="ltr">' + (pA >= 0 ? "+" : "") + pA.toFixed(1) + "%</bdi></span>" +
'<span><i style="display:inline-block;width:14px;height:2px;background:#ffc36b;vertical-align:middle;margin-inline-end:5px"></i>' + nm(idB) + ' <bdi dir="ltr">' + (pB >= 0 ? "+" : "") + pB.toFixed(1) + "%</bdi></span></div>" +
rows +
'<p class="note" style="margin-top:10px">الاتنين متساويين عند 100 في أول الفترة، فالفايدة نسبة تغيّر مش سعر. المقارنة على ' + n + ' يوم من إغلاقات OKX اليومية، مش توصية بشراء واحد بدل التاني.</p>';
}
function renderStrong() {
var box = $("fcStrong"); if (!box) return;
var up = [], down = [], n = 0;
COINS.forEach(function (c) {
var v = coinCacheGet(c[0]);
if (!v) return;
n++;
var h7 = v.hs ? v.hs.filter(function (q) { return q.h === 7; })[0] : null;
if (!h7 || h7.rate == null || h7.n < FC_MIN_CASES) return;
if (h7.rate < FC_MIN_RATE) return;
var row = { c: c, a: v, rate: h7.rate, cases: h7.n, lo: h7.lo, hi: h7.hi, fromDate: h7.fromDate, toDate: h7.toDate };
if (h7.call === "up") up.push(row); else if (h7.call === "down") down.push(row);
});
up.sort(function (a, b) { return b.rate - a.rate; });
down.sort(function (a, b) { return b.rate - a.rate; });
function block(title, arr, cls) {
if (!arr.length) return '<p class="note" style="margin:6px 0">مفيش إشارات ' + title + ' فوق ' + FC_MIN_RATE_TXT + ' دلوقتي.</p>';
return '<div class="cd-h" style="margin:10px 0 6px">' + title + " (" + arr.length + ")</div>" +
'<div class="cd-alist">' + arr.map(function (r) {
return '<div class="cd-arow" data-coin="' + r.c[0] + '" role="button" tabindex="0" style="cursor:pointer">' +
'<span>' + r.c[1] + " <small style='color:#7f93b0'>" + r.c[2] + "</small></span>" +
'<span style="display:flex;gap:10px;align-items:center"><span class="sent ' + cls + '">' + Math.round(r.rate * 100) + "%</span>" +
'<small style="color:#8ba0bd">نجاح تاريخي · ' + r.cases + ' حالة' + (fcWin(r) ? " · " + fcWin(r) : "") + ' · <bdi dir="ltr">' + fmtUsd(r.lo) + " – " + fmtUsd(r.hi) + "</bdi></small></span></div>";
}).join("") + "</div>";
}
if (!n) { box.innerHTML = '<p class="note">بيتحسب لما الكروت تحمّل…</p>'; return; }
box.innerHTML = block("صاعد", up, "pos") + block("هابط", down, "neg") +
'<p class="note" style="margin-top:10px">الفلتر: نسبة نجاح تاريخية 7 أيام ' + FC_MIN_RATE_TXT + ' أو أكتر، وعدد حالات ' + FC_MIN_CASES + ' على الأقل — من ' + n + ' سوق محسوبين. ده مش ترشيح ولا توصية: دي أسواق قاعدتها طلعت صح أكتر من غيرها في آخر 300 شمعة يومية، وممكن تفشل بعد كده عادي.</p>';
Array.prototype.forEach.call(box.querySelectorAll("[data-coin]"), function (el) {
el.addEventListener("click", function () { openCoin(el.getAttribute("data-coin")); });
});
var st = $("fcStrongStamp");
if (st) st.textContent = "آخر حساب: " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
topSignalFill(up, down);
}
function fcVal(id) {
var v = coinCacheGet(id);
if (v) return v;
try {
var cache = readCacheAny();
if (cache && cache.list) {
for (var k = 0; k < cache.list.length; k++) {
if (cache.list[k] && cache.list[k].c && cache.list[k].c[0] === id && cache.list[k].a) return cache.list[k].a;
}
}
} catch (e) {}
return null;
}
function fcRated7(v) {
var h7 = (v && v.hs) ? v.hs.filter(function (q) { return q.h === 7; })[0] : null;
if (!h7 || h7.rate == null || h7.n < FC_MIN_CASES) return null;
if (h7.call !== "up" && h7.call !== "down") return null;
return h7;
}
/* نفس حساب fcBreadth بالظبط، بس على نفس أساس fcVal (الكاش الحالي، ولو مفيش يرجع لآخر حساب محفوظ)
   عشان أرقام «نبض النهاردة» كلها تطلع من أساس واحد بدل ما البيتكوين ييجي من حساب محفوظ والتعداد من كاش ناقص */
/* نفس ترتيب fcVal بس بالعكس: آخر حساب محفوظ الأول، وبعده الكاش الحالي.
   الأساس ده هو اللي بيستخدمه «نبض النهاردة» وسطر «أعلى نسبة نجاح» في صفحة التوقعات،
   عشان السطرين يعرضوا نفس الأرقام بالظبط في نفس اللحظة */
function fcSavedVal(id) {
try {
var cache = readCacheAny();
if (cache && cache.list) {
for (var k = 0; k < cache.list.length; k++) {
if (cache.list[k] && cache.list[k].c && cache.list[k].c[0] === id && cache.list[k].a) return cache.list[k].a;
}
}
} catch (e) {}
return coinCacheGet(id);
}
function fcBreadthAny() {
var above = 0, rated = 0;
try {
COINS.forEach(function (c) {
var h7 = fcRated7(fcSavedVal(c[0]));
if (!h7) return;
rated++;
if (h7.rate >= FC_MIN_RATE) above++;
});
} catch (e) {}
return { above: above, rated: rated };
}
function fcBreadth() {
var above = 0, rated = 0;
try {
COINS.forEach(function (c) {
var h7 = fcRated7(coinCacheGet(c[0]));
if (!h7) return;
rated++;
if (h7.rate >= FC_MIN_RATE) above++;
});
} catch (e) {}
return { above: above, rated: rated };
}
function topSignalFill(up, down) {
var el = $("topSignal"), txt = $("topSignalTxt");
if (!el || !txt) return;
var cand = [];
if (up && up.length) cand.push({ r: up[0], dir: "صاعد" });
if (down && down.length) cand.push({ r: down[0], dir: "هابط" });
if (!cand.length) { el.style.display = "none"; return; }
cand.sort(function (a, b) { return b.r.rate - a.r.rate; });
var t = cand[0];
var br = fcBreadth();
txt.innerHTML = "أقوى إشارة النهاردة: <b>" + (arOf(t.r.c[0]) || t.r.c[1]) + "</b> " + (arOf(t.r.c[0]) ? '<span style="font-size:11.5px;color:#8ba0bd">' + t.r.c[1] + "</span> " : "") + t.dir + ' · نجاح تاريخي <bdi dir="ltr">' + Math.round(t.r.rate * 100) + "%</bdi> على " + t.r.cases + " حالة" + (fcWin(t.r) ? " (" + fcWin(t.r) + ")" : "") +
(br.rated >= 3 ? " · <b>" + br.above + "</b> من " + br.rated + " عملات نسبة نجاحها التاريخية فوق " + FC_MIN_RATE_TXT + " (صاعد/هابط، بحالات " + FC_MIN_CASES + "+)" : "");
el.style.display = "flex";
}
var __tsAt = 0;
function topSignalFromCache() {
if (Date.now() - __tsAt < 1200) return;
__tsAt = Date.now();
var up = [], down = [], seen = 0, err = null;
try {
var o = JSON.parse(localStorage.getItem("nabd.fc.coin.v2") || "{}");
Object.keys(o).forEach(function (id) {
var a = o[id] && o[id].a;
if (!a || !a.hs) return;
seen++;
var h7 = null;
for (var j = 0; j < a.hs.length; j++) if (a.hs[j].h === 7) { h7 = a.hs[j]; break; }
if (!h7 || h7.rate == null || h7.n < FC_MIN_CASES || h7.rate < FC_MIN_RATE) return;
var meta = null;
try {
if (typeof COINS !== "undefined" && COINS && COINS.length) {
for (var i = 0; i < COINS.length; i++) if (COINS[i] && COINS[i][0] === id) { meta = COINS[i]; break; }
}
} catch (e) {}
if (!meta) meta = [id, id, id.toUpperCase().slice(0, 5)];
var row = { c: meta, a: a, rate: h7.rate, cases: h7.n, fromDate: h7.fromDate, toDate: h7.toDate };
if (h7.call === "up") up.push(row); else if (h7.call === "down") down.push(row);
});
if (up.length || down.length) topSignalFill(up, down);
} catch (e) { err = String(e); }
try { window.__tsDiag = { seen: seen, up: up.length, down: down.length, err: err }; } catch (e) {}
}
try { window.__topSignal = topSignalFromCache; } catch (e) {}
(function () {
var el = $("topSignal");
if (!el) return;
setTimeout(topSignalFromCache, 2500);
setTimeout(topSignalFromCache, 8000);
setInterval(topSignalFromCache, 20000);
function go() {
try { show("forecast"); } catch (e) {}
if (location.hash !== "#forecast") location.hash = "forecast";
function land() { var p = $("fcStrongPanel"); if (p) p.scrollIntoView({ block: "start" }); }
setTimeout(land, 500); setTimeout(land, 1200); setTimeout(land, 2200);
}
el.addEventListener("click", go);
el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
})();
function renderBreadth() {
var box = $("fcBreadth"); if (!box) return;
var rows = [], id;
COINS.forEach(function (c) {
var v = coinCacheGet(c[0]);
if (v) rows.push({ c: c, a: v });
});
if (!rows.length) { box.innerHTML = '<p class="note">بيتحسب لما الكروت تحمّل…</p>'; return; }
var up = 0, down = 0, flat = 0, tSum = 0, tN = 0, wSum = 0, wN = 0, strong = 0;
var best = null, worst = null;
rows.forEach(function (r) {
if (r.a.call === "up") up++; else if (r.a.call === "down") down++; else flat++;
if (r.a.trend != null) { tSum += r.a.trend; tN++; if (!best || r.a.trend > best.a.trend) best = r; if (!worst || r.a.trend < worst.a.trend) worst = r; }
var h7r = fcRated7(r.a);
if (h7r) { wSum += h7r.w; wN += h7r.n; }
if (h7r && h7r.rate >= FC_MIN_RATE) strong++;
});
var n = rows.length;
var ratedN = 0;
rows.forEach(function (r) { if (fcRated7(r.a)) ratedN++; });
var avgT = tN ? Math.round(tSum / tN) : null;
var avgW = wN ? Math.round(wSum / wN * 100) : null;
var tWord = avgT == null ? "—" : (avgT >= 65 ? "قوي" : (avgT >= 45 ? "متوسط" : "ضعيف"));
var tCol = avgT == null ? "#8ba0bd" : (avgT >= 65 ? "#4be3a4" : (avgT >= 45 ? "#ffdd85" : "#ff9aa5"));
function box3(label, val, col) {
return '<div style="flex:1;min-width:88px;background:rgba(16,28,48,.75);border:1px solid rgba(47,216,234,.16);border-radius:12px;padding:10px 12px;text-align:center">' +
'<div style="font-size:22px;font-weight:900;color:' + col + '">' + val + '</div>' +
'<div style="font-size:11.5px;color:#8ba0bd;margin-top:2px">' + label + "</div></div>";
}
var pctUp = Math.round(up / n * 100), pctFlat = Math.round(flat / n * 100);
box.innerHTML =
'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
box3("صاعد خلال 7 أيام", up, "#4be3a4") + box3("عرضي", flat, "#ffdd85") + box3("هابط", down, "#ff9aa5") +
'</div>' +
'<div style="display:flex;height:9px;border-radius:99px;overflow:hidden;background:rgba(255,255,255,.06);margin-bottom:12px">' +
'<i style="width:' + pctUp + '%;background:#4be3a4"></i><i style="width:' + pctFlat + '%;background:#ffdd85"></i><i style="width:' + Math.max(0, 100 - pctUp - pctFlat) + '%;background:#ff9aa5"></i></div>' +
'<div class="mrow"><span class="k">متوسط توافق المؤشرات</span><span class="v"><span class="sent ' + (avgT != null && avgT >= 65 ? "pos" : (avgT != null && avgT >= 45 ? "neu" : "neg")) + '">' + (avgT == null ? "—" : avgT + "/100") + "</span> " + tWord + "</span></div>" +
'<div class="mrow"><span class="k">متوسط نسبة النجاح التاريخية (7 أيام، صاعد/هابط، ' + FC_MIN_CASES + '+ حالة)</span><span class="v">' + (avgW == null ? "—" : avgW + "%") + ' <small style="color:#7f93b0">(' + wN + ' حالة من ' + ratedN + ' عملة)</small></span></div>' +
'<div class="mrow"><span class="k">أسواق بنسبة نجاح تاريخية ' + FC_MIN_RATE_TXT + ' أو أكتر (صاعد/هابط، بحالات ' + FC_MIN_CASES + '+)</span><span class="v">' + strong + " من " + ratedN + "</span></div>" +
'<div class="mrow"><span class="k">إشارتها اتغيرت من آخر حساب</span><span class="v">' + (function () {
var chg = window.__changedNow || [];
if (!window.__prevKnown) return "أول حساب — مفيش مقارنة";
if (!chg.length) return "مفيش تغيير";
return chg.length + " (" + chg.slice(0, 3).join("، ") + (chg.length > 3 ? "…" : "") + ")";
})() + "</span></div>" +
'<div class="mrow"><span class="k">أعلى توافق مؤشرات</span><span class="v">' + (best ? best.c[1] + " · " + best.a.trend + "/100" : "—") + "</span></div>" +
'<div class="mrow"><span class="k">أضعف اتجاه</span><span class="v">' + (worst ? worst.c[1] + " · " + worst.a.trend + "/100" : "—") + "</span></div>" +
'<p class="note" style="margin-top:10px">محسوب من ' + n + ' سوق من ' + COINS.length + ' اللي بياناتهم اتحملت لحد دلوقتي — بيتحدّث مع كل كارت بيوصل. التصنيف مبني على إشارة القاعدة نفسها (متوسطات + RSI + زخم)، مش على توصية من حد.</p>';
var st = $("fcBreadthStamp");
if (st) st.textContent = "آخر حساب: " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}
function renderStats() {
var all = {}, i, id;
COINS.forEach(function (c) { var v = coinCacheGet(c[0]); if (v) all[c[0]] = v; });
var vol = $("fcVol");
if (vol) {
var vals = [];
for (id in all) if (all[id].vol7 != null) vals.push(all[id].vol7);
if (!vals.length) {
vol.innerHTML = '<p class="note">مفيش تقلبات محسوبة لسه — استنى الكروت تحمّل.</p>';
} else {
var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
var state = avg < VOL_LOW ? ["هادي", "#4be3a4"] : (avg < VOL_HIGH ? ["عادي", "#ffdd85"] : ["متقلب", "#ff9aa5"]);
vol.innerHTML = '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
'<span style="font-size:30px;font-weight:900;color:' + state[1] + '">±' + avg.toFixed(1) + "%</span>" +
'<span class="fc-pill" style="background:' + state[1] + ';color:#0b1a12;border:0">' + state[0] + "</span>" +
'<span class="muted" style="font-size:12px">متوسط التقلب المتوقع خلال 7 أيام لـ' + vals.length + " عملة (انحراف معياري يومي × جذر 7)</span></div>" +
'<p class="note" style="margin-top:8px">الحدود: أقل من ' + VOL_LOW + '% هادي، من ' + VOL_LOW + '% لـ' + VOL_HIGH + '% عادي، فوق ' + VOL_HIGH + '% متقلب. الرقم بيتحسب من نفس السلاسل اليومية بتاعة الكروت، مش من مؤشر خارجي.</p>';
var st = $("fcVolStamp");
if (st) st.textContent = "آخر حساب: " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}
}
var co = $("fcCorr");
if (co) {
var ser = serAll(), ids = [];
for (id in ser) ids.push(id);
var pairs = [];
for (i = 0; i < ids.length; i++) {
for (var j = i + 1; j < ids.length; j++) {
var pr = pearson(ser[ids[i]], ser[ids[j]]);
if (pr) pairs.push({ a: ids[i], b: ids[j], r: pr.r, n: pr.n });
}
}
if (pairs.length < 1) {
co.innerHTML = '<p class="note">الارتباط بيتحسب لما يبقى عندنا سلاسل محفوظة لسوقين على الأقل — افتح التبويب مرة كمان بعد ما الكروت تحمّل.</p>';
} else {
pairs.sort(function (x, y) { return Math.abs(y.r) - Math.abs(x.r); });
function nm(k) { var c = null; COINS.forEach(function (z) { if (z[0] === k) c = z; }); return c ? c[1] : k; }
co.innerHTML = '<div style="display:grid;gap:8px">' + pairs.slice(0, 5).map(function (p) {
var strong = Math.abs(p.r) >= 0.7 ? "قوي" : (Math.abs(p.r) >= 0.4 ? "متوسط" : "ضعيف");
var dir = p.r >= 0 ? "بيتحركوا مع بعض" : "بيتحركوا عكس بعض";
return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;border-top:1px dashed rgba(255,255,255,.08);padding-top:6px">' +
'<span>' + nm(p.a) + " ↔ " + nm(p.b) + "</span>" +
'<span style="direction:ltr;color:#cfe6ff">r = ' + p.r.toFixed(2) + "</span>" +
'<span class="muted">' + strong + " · " + dir + " · " + p.n + " نقطة</span></div>";
}).join("") + "</div>" +
'<p class="note" style="margin-top:10px">ارتباط بيرسون محسوب من عوائد يومية حقيقية لنفس السلاسل اللي بنحسب منها التوقعات. الارتباط بيوصف إن الاتنين بيتحركوا مع بعض، ومش معناه إن واحد بيسبب التاني.</p>';
}
}
}
(function () {
var nav = $("fcJump");
if (!nav) return;
nav.addEventListener("click", function (e) {
var b = e.target && e.target.closest ? e.target.closest("[data-jump]") : null;
if (!b) return;
var el = $(b.getAttribute("data-jump"));
if (!el) return;
if (el.hasAttribute("hidden")) el.removeAttribute("hidden");
try { el.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e2) { try { el.scrollIntoView(); } catch (e3) {} }
try { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } catch (e4) {}
});
})();
var grid = $("fcGrid");
try {
var fInp = document.getElementById("fcGridFilter");
if (fInp) fInp.addEventListener("input", function () { try { fcFilterApply(); } catch (e) {} });
} catch (e) {}
if (grid) {
var ho = $("fcHeroOpen");
if (ho) ho.addEventListener("click", function () { try { openCoin(heroSel); } catch (e) {} });
var rh = $("fcRateHelp");
if (rh) rh.addEventListener("click", function () {
var bx = $("fcRateHelpBox"); if (!bx) return;
var hid = bx.hasAttribute("hidden");
if (hid) bx.removeAttribute("hidden"); else bx.setAttribute("hidden", "");
rh.setAttribute("aria-expanded", String(hid));
});
var b = $("fcRefresh");
var lastForce = 0;
if (b) b.addEventListener("click", function () {
if (Date.now() - lastForce < 60000) { stamp("التحديث اليدوي مرة كل دقيقة — البيانات محدّثة بالفعل"); return; }
lastForce = Date.now();
load(true);
});
var ix = $("fcIdx"); if (ix) ix.innerHTML = idxHTML();
renderWatchBar();
try { cmpFill(); renderCompare(); } catch (e) {}
setInterval(function () { try { checkAlerts(); } catch (e) {} }, 60000);

function cdChart(closes, days) {
var s2 = closes.slice(-days);
if (s2.length < 5) return "";
var W = 600, H = 190, P = 10;
var mn = Math.min.apply(null, s2), mx = Math.max.apply(null, s2), span = (mx - mn) || 1;
function X(i) { return P + (W - 2 * P) * (i / (s2.length - 1)); }
function Y(v) { return P + (H - 2 * P) * (1 - (v - mn) / span); }
var pts = s2.map(function (v, i) { return X(i).toFixed(1) + "," + Y(v).toFixed(1); }).join(" ");
var ma = [];
for (var i = 0; i < s2.length; i++) {
if (i < 19) continue;
var sum = 0;
for (var j = i - 19; j <= i; j++) sum += s2[j];
ma.push(X(i).toFixed(1) + "," + Y(sum / 20).toFixed(1));
}
var up = s2[s2.length - 1] >= s2[0];
var col = up ? "#31d0a5" : "#ff6b81";
var area = "M " + X(0).toFixed(1) + "," + (H - P) + " L " + pts.replace(/ /g, " L ") + " L " + X(s2.length - 1).toFixed(1) + "," + (H - P) + " Z";
return '<svg class="cd-chart" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-label="شارت سعر آخر ' + daysWord(days) + '">' +
'<path d="' + area + '" fill="' + col + '" opacity="0.10"></path>' +
'<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2.2" stroke-linejoin="round"></polyline>' +
(ma.length > 2 ? '<polyline points="' + ma.join(" ") + '" fill="none" stroke="#7fb3ff" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.85"></polyline>' : "") +
"</svg>";
}
function cdCell(k, v, hint) {
var t = hint ? ' title="' + String(hint).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") + '"' : "";
return '<div class="cd-cell"' + t + '><div class="cd-k">' + k + '</div><div class="cd-v">' + v + "</div></div>";
}
function shWin(x) {
if (!x || !x.fromDate || !x.toDate) return "";
function f(d) { var dt = (d instanceof Date) ? d : new Date(d); if (!dt || isNaN(dt.getTime())) return ""; try { return dt.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" }); } catch (e) { return dt.getDate() + "/" + (dt.getMonth() + 1); } }
var da = (x.fromDate instanceof Date) ? x.fromDate : new Date(x.fromDate);
var db = (x.toDate instanceof Date) ? x.toDate : new Date(x.toDate);
if (!da || isNaN(da.getTime()) || !db || isNaN(db.getTime())) return "";
var p1 = f(da), p2 = f(db);
if (!p1 || !p2) return "";
var sameY = da.getFullYear() === db.getFullYear();
return p1 + (sameY ? "" : " " + da.getFullYear()) + " → " + p2 + " " + db.getFullYear();
}
try { window.__shWin = shWin; } catch (e) {}
function shareTextFor(id, a) {
var c = null;
COINS.forEach(function (z) { if (z[0] === id) c = z; });
var lb = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var acc = a.rate != null ? "نسبة نجاح تاريخية " + Math.round(a.rate * 100) + "% (" + a.hs[1].n + " حالة" + (shWin(a.hs[1]) ? " · " + shWin(a.hs[1]) : "") + ")" + (a.rate < FC_WEAK_RATE ? " — إشارة ضعيفة" : "") : "حالات قليلة — مفيش نسبة موثوقة";
function row(x, f) { return (x.h === 1 ? "24 ساعة" : (x.h === 7 ? "7 أيام" : "30 يوم")) + ": " + (x.call === "up" ? "صاعد" : (x.call === "down" ? "هابط" : "عرضي")) + " — " + f(x.lo) + " – " + f(x.hi); }
function f4(v) {
/* تنسيق أرقام النطاقات في نص المشاركة: 4 خانات عشرية لأسعار صغيرة زي 0.7659،
   وخانتين للأسعار العادية، ومن غير كسور للأرقام الكبيرة زي 48,570 */
if (v == null) return "—";
var n = Number(v);
if (!isFinite(n)) return "—";
var a = Math.abs(n);
if (a >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
if (a >= 1) return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
return n.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}
var egpExtra = "";
try {
if (localStorage.getItem("nabd.egpmode.v1") === "1") {
var rrS = window.__egpRate;
if (!rrS) { try { var oeS = JSON.parse(localStorage.getItem("nabd.usdegp.v1") || "null"); if (oeS && oeS.rate > 0) rrS = oeS.rate; } catch (e) {} }
if (rrS && a.price != null) {
var egS = Number(a.price) * Number(rrS);
egpExtra = "\nبالجنيه المصري: " + (egS >= 1000 ? Math.round(egS).toLocaleString("en-US") : egS.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + " ج.م (محسوب من سعر الدولار المرجعي، مش سعر صرافة)";
}
}
} catch (e) {}
return "نبض السوق — " + c[1] + " (" + c[2] + ")\n" +
"السعر: " + fmtUsd(dspPrice(id, a.price)) + egpExtra + "\n" +
"التوقع: " + lb + " خلال 7 أيام · " + acc + "\n" +
row(a.hs[0], f4) + "\n" + row(a.hs[1], f4) + "\n" + row(a.hs[2], f4) + "\n" +
"دعم 20 يوم: " + fmtUsd(a.sup) + " · مقاومة: " + fmtUsd(a.res) + " · توافق المؤشرات: " + a.trend + "/100\n" +
"محسوب من شموع OKX اليومية. استقراء لقاعدة تاريخية، مش ضمان ومش توصية بشراء أو بيع.\n" +
"https://mahmoud11ashraf22-code.github.io/nabd-souq/#c/" + id;
}
function roundRect(ctx, x, y, w, h, r) {
ctx.beginPath();
ctx.moveTo(x + r, y);
ctx.arcTo(x + w, y, x + w, y + h, r);
ctx.arcTo(x + w, y + h, x, y + h, r);
ctx.arcTo(x, y + h, x, y, r);
ctx.arcTo(x, y, x + w, y, r);
ctx.closePath();
}
function drawShareCard(id, a) {
var c = null;
COINS.forEach(function (z) { if (z[0] === id) c = z; });
var W = 1080, H = 1080;
var cv = document.createElement("canvas");
cv.width = W; cv.height = H;
var ctx = cv.getContext("2d");
ctx.fillStyle = "#0a1120"; ctx.fillRect(0, 0, W, H);
ctx.fillStyle = "#2fd8ea"; ctx.fillRect(0, 0, W, 10);
ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic";
var x = W - 64;
var F = "Tahoma, 'Segoe UI', Arial, sans-serif";
ctx.fillStyle = "#2fd8ea"; ctx.font = "700 34px " + F;
ctx.fillText("نبض السوق", x, 96);
ctx.fillStyle = "#7f93b0"; ctx.font = "400 26px " + F;
ctx.fillText("نسبة نجاح تاريخية من أسعار يومية حقيقية", x, 140);
try {
var __nw = new Date();
var __ARM = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
var __p2 = function (v) { return (v < 10 ? "0" : "") + v; };
ctx.fillStyle = "#7f93b0"; ctx.font = "400 24px " + F;
ctx.fillText("سعر وتوقعات وقت المشاركة: " + __p2(__nw.getHours()) + ":" + __p2(__nw.getMinutes()) + " · " + __nw.getDate() + " " + __ARM[__nw.getMonth()] + " " + __nw.getFullYear(), x, 182);
} catch (e) {}
ctx.fillStyle = "#eaf4ff"; ctx.font = "700 56px " + F;
ctx.fillText(c[1] + " · " + c[2], x, 236);
ctx.fillStyle = "#eaf4ff"; ctx.font = "700 84px " + F;
ctx.fillText(fmtUsd(dspPrice((c && c[0]) || "", a.price)), x, 336);
var chgNum = a.chg1 != null ? (a.chg1 >= 0 ? "+" : "") + a.chg1.toFixed(2) + "%" : "";
ctx.fillStyle = a.chg1 != null && a.chg1 < 0 ? "#ff6b81" : "#31d0a5"; ctx.font = "600 30px " + F;
if (chgNum) {
ctx.direction = "ltr"; ctx.textAlign = "right";
ctx.fillText(chgNum, x, 384);
var cw = ctx.measureText(chgNum).width;
ctx.direction = "rtl"; ctx.textAlign = "right";
ctx.fillText("آخر يوم", x - cw - 14, 384);
}
try {
if (localStorage.getItem("nabd.egpmode.v1") === "1") {
var rrC = window.__egpRate;
if (!rrC) { try { var oeC = JSON.parse(localStorage.getItem("nabd.usdegp.v1") || "null"); if (oeC && oeC.rate > 0) rrC = oeC.rate; } catch (e) {} }
if (rrC && a.price != null) {
var egC = Number(a.price) * Number(rrC);
var egTxt = egC >= 1000 ? Math.round(egC).toLocaleString("en-US") : egC.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 28px " + F; ctx.textAlign = "right"; ctx.direction = "rtl";
ctx.fillText("بالجنيه المصري: " + egTxt + " ج.م — محسوب من سعر الدولار المرجعي", x, 430);
}
}
} catch (e) {}
var lb = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var col = a.call === "up" ? "#31d0a5" : (a.call === "down" ? "#ff6b81" : "#ffdd85");
ctx.fillStyle = col; ctx.font = "700 46px " + F;
ctx.fillText("التوقع: " + lb + " خلال 7 أيام", x, 470);
var acc = a.rate != null ? "نسبة نجاح تاريخية " + Math.round(a.rate * 100) + "% · " + a.hs[1].n + " حالة" + (shWin(a.hs[1]) ? " (" + shWin(a.hs[1]) + ")" : "") + (a.rate < FC_WEAK_RATE ? " — إشارة ضعيفة" : "") : "حالات قليلة — مفيش نسبة موثوقة";
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 30px " + F;
ctx.fillText(acc, x, 522);
var rows = a.hs.map(function (z) {
return { t: (z.h === 1 ? "24 ساعة" : (z.h === 7 ? "7 أيام" : "30 يوم")), w: (z.call === "up" ? "صاعد" : (z.call === "down" ? "هابط" : "عرضي")), lo: z.lo, hi: z.hi, col: z.call === "up" ? "#31d0a5" : (z.call === "down" ? "#ff6b81" : "#ffdd85") };
});
var y0 = 580;
rows.forEach(function (r, i) {
var y = y0 + i * 96;
ctx.fillStyle = "rgba(16,28,48,.85)"; roundRect(ctx, 64, y, W - 128, 80, 14); ctx.fill();
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 28px " + F; ctx.textAlign = "right";
ctx.fillText(r.t, W - 96, y + 50);
ctx.fillStyle = r.col; ctx.font = "700 30px " + F; ctx.textAlign = "center";
ctx.fillText(r.w, W / 2 + 40, y + 50);
ctx.fillStyle = "#cfe0f5"; ctx.font = "400 26px " + F; ctx.textAlign = "left"; ctx.direction = "ltr";
ctx.fillText((r.lo == null ? "—" : fmtUsd(r.lo)) + " – " + (r.hi == null ? "—" : fmtUsd(r.hi)), 96, y + 50);
ctx.direction = "rtl"; ctx.textAlign = "right";
});
ctx.textAlign = "right";
ctx.fillStyle = "#9fb3cc"; ctx.font = "400 26px " + F;
ctx.fillText("دعم 20 يوم " + fmtUsd(a.sup) + " · مقاومة " + fmtUsd(a.res) + " · توافق المؤشرات " + a.trend + "/100", x, 918);
ctx.fillStyle = "#7f93b0"; ctx.font = "400 24px " + F;
ctx.fillText("من تطوير محمود أشرف · نبض السوق", x, 976);
ctx.fillText("المصدر: OKX لشموع الأيام · CoinGecko لسعر اللحظة — استقراء لقاعدة تاريخية مش ضمان ومش توصية", x, 1012);
ctx.fillStyle = "#2fd8ea"; ctx.font = "400 22px " + F;
ctx.direction = "ltr"; ctx.textAlign = "right";
ctx.fillText("mahmoud11ashraf22-code.github.io/nabd-souq", x, 1048);
ctx.direction = "rtl";
return cv;
}
function openShare(id) {
var a = coinCacheGet(id);
if (!a) { showAlertBanner("بيانات العملة لسه بتحمّل — استنى ثانية وجرّب تاني."); return; }
var cv = drawShareCard(id, a);
var text = shareTextFor(id, a);
cv.toBlob(function (blob) {
var url = URL.createObjectURL(blob);
var old = document.getElementById("cdShare");
if (old) old.parentNode.removeChild(old);
var box = document.createElement("div");
box.id = "cdShare";
box.innerHTML = '<div class="cds-box"><img alt="صورة التوقع" src="' + url + '">' +
'<div class="cds-actions">' +
(navigator.canShare ? '<button type="button" id="cdsShare">مشاركة</button>' : "") +
'<button type="button" id="cdsDl">نزّل الصورة</button>' +
'<button type="button" id="cdsCopy">انسخ النص</button>' +
'<button type="button" class="ghost" id="cdsClose">إغلاق</button>' +
"</div></div>";
document.body.appendChild(box);
function closeS() { box.parentNode && box.parentNode.removeChild(box); }
var cl = document.getElementById("cdsClose"); if (cl) cl.addEventListener("click", closeS);
var dl = document.getElementById("cdsDl");
if (dl) dl.addEventListener("click", function () {
var l = document.createElement("a"); l.href = url; l.download = "nabd-" + id + ".png";
document.body.appendChild(l); l.click(); l.remove();
});
var cp = document.getElementById("cdsCopy");
if (cp) cp.addEventListener("click", function () {
try { navigator.clipboard.writeText(text); cp.textContent = "اتنسخ ✓"; } catch (e) { cp.textContent = "مش متاح"; }
});
var sh = document.getElementById("cdsShare");
if (sh) sh.addEventListener("click", function () {
var file = new File([blob], "nabd-" + id + ".png", { type: "image/png" });
navigator.share({ files: [file], text: text }).catch(function () {});
});
}, "image/png");
}
var cdBusy = {};
function cdSrcText(m) {
if (!m) return "";
if (m.demo) return "وضع تجريبي: مصدر الأسعار مش متاح دلوقتي، والسعر اللي فوق مش سعر حقيقي. الشموع والحسابات من OKX.";
var when = "";
if (m.upd && m.upd !== "—") when = " — آخر تحديث عند المصدر <bdi dir=\"ltr\">" + m.upd + "</bdi>";
else if (m.pageAt) {
var t2 = new Date(m.pageAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
when = " — آخر تحديث للأسعار في الصفحة <bdi dir=\"ltr\">" + t2 + "</bdi> (المصدر مش بيبعت وقت لكل عملة)";
} else return "";
return "السعر المرجعي من " + (m.src || "المصدر") + when + " · الشموع والتوقعات من OKX";
}
function cdSrcSync() {
try {
var el = document.getElementById("cdSrc"); if (!el) return;
var id = window.__cdCurId; if (!id) return;
var all = window.__coinMeta ? window.__coinMeta() : null, m = all ? all[id] : null;
if (!m) return;
var tx = cdSrcText(m);
if (!tx) { el.textContent = ""; } else { el.innerHTML = tx; }
/* لما قائمة العملات تحدّث سعرها، سعر الصفحة المفتوحة يتحدّث معاها — رقم واحد في المكانين */
try {
var pEl = document.querySelector("#coinDet .cd-price");
if (pEl && m.price != null && isFinite(m.price)) pEl.textContent = fmtUsd(Number(m.price));
} catch (e4) {}
var hv = document.getElementById("cdHi24"), lv = document.getElementById("cdLo24");
if (hv && m.high != null) { try { hv.textContent = fmtUsd(m.high); } catch (e2) {} }
if (lv && m.low != null) { try { lv.textContent = fmtUsd(m.low); } catch (e3) {} }
} catch (e) {}
}
try { window.__cdSrcSync = cdSrcSync; } catch (e) {}
function closeCoin() {
var box = $("coinDet"); if (!box) return;
box.hidden = true;
document.body.style.overflow = "";
try { if (window.__cdPrevTitle) { document.title = window.__cdPrevTitle; window.__cdPrevTitle = ""; } } catch (e) {}
try {
if ((location.hash || "").indexOf("#c/") === 0) history.replaceState(null, "", window.__coinOrigin === "crypto" ? "#crypto" : "#forecast");
} catch (e) {}
try {
var back = window.__cdFocus; window.__cdFocus = null;
if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true });
} catch (e) {}
}
try { window.__closeCoin = closeCoin; } catch (e) {}
try { window.__openCoin = openCoin; } catch (e) {}
var COINREC_KEY = "nabd.coinrecent.v1";
function coinRecentGet() {
try { var a = JSON.parse(localStorage.getItem(COINREC_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string"; }) : []; } catch (e) { return []; }
}
function coinRecentPush(id) {
try {
var a = coinRecentGet().filter(function (x) { return x !== id; });
a.unshift(id);
localStorage.setItem(COINREC_KEY, JSON.stringify(a.slice(0, 6)));
} catch (e) {}
renderCoinRecent();
}
function renderCoinRecent() {
var box = $("coinRecentStrip"); if (!box) return;
var ids = coinRecentGet(), out = [];
ids.forEach(function (id) {
var nm = null;
COINS.forEach(function (z) { if (z[0] === id) nm = arOf(z[0]) || z[1]; });
if (nm) out.push({ id: id, name: nm });
});
if (!out.length) { box.hidden = true; box.innerHTML = ""; return; }
box.innerHTML = '<span class="lbl">آخر عملات فتحتها</span>' +
out.map(function (o) { return '<button type="button" data-crec="' + o.id + '">' + o.name + "</button>"; }).join("") +
'<button type="button" class="clr" data-crec-clr="1">مسح</button>';
box.hidden = false;
Array.prototype.forEach.call(box.querySelectorAll("[data-crec]"), function (b) {
b.addEventListener("click", function () { openCoin(b.getAttribute("data-crec")); });
});
var cl = box.querySelector("[data-crec-clr]");
if (cl) cl.addEventListener("click", function () { try { localStorage.removeItem(COINREC_KEY); } catch (e) {} renderCoinRecent(); });
}
try { renderCoinRecent(); } catch (e) {}
try { renderAlertsPanel(); } catch (e) {}
var cdNewsId = null;
function fillCdNews(id) {
var box = $("cdNews"); if (!box) return;
cdNewsId = id;
var c = null;
COINS.forEach(function (z) { if (z[0] === id) c = z; });
var terms = [];
if (c) { terms.push(c[1]); if (c[2] && c[2].length >= 3) terms.push(c[2]); }
terms.push(String(id).replace(/-/g, " "));
var fn = window.__newsFor;
if (!fn) {
if (window.__newsLoad) {
box.innerHTML = '<p class="note" style="margin:6px 0 0">بجيب العناوين…</p>';
try { window.__newsLoad(); } catch (e) {}
var tries = 0;
var tick = setInterval(function () {
tries++;
if (cdNewsId !== id) { clearInterval(tick); return; }
if (window.__newsFor) { clearInterval(tick); try { fillCdNews(id); } catch (e) {} return; }
var st = $("newsStamp"), failed = st && /^مفيش أخبار/.test((st.textContent || "").trim());
if (failed || tries > 40) {
clearInterval(tick);
var b2 = $("cdNews");
if (b2 && cdNewsId === id) b2.innerHTML = '<p class="note" style="margin:6px 0 0">مقدرناش نجيب عناوين العملة دلوقتي. افتح تبويب <a href="#news">الأخبار</a> ودوس «تحديث العناوين»، وبعدها أخبار العملة هتظهر هنا.</p>';
}
}, 500);
return;
}
box.innerHTML = '<p class="note" style="margin:6px 0 0">العناوين بتتحمّل من تبويب «الأخبار». افتحه مرة واحدة وهتلاقي أخبار العملة هنا.</p>';
return;
}
var items = null;
try { items = fn(terms, 3); } catch (e) { items = null; }
if (items == null) { box.innerHTML = '<p class="note" style="margin:6px 0 0">الأخبار لسه ماوصلتش — افتح تبويب «الأخبار» أو دوس «حدّث العناوين».</p>'; return; }
if (!items.length) {
var gen = null;
try { gen = fn(["بيتكوين", "العملات الرقمية", "كريبتو", "crypto", "bitcoin", "blockchain"], 3); } catch (e) { gen = null; }
if (gen && gen.length) {
box.innerHTML = '<p class="note" style="margin:6px 0 6px">مفيش عناوين مذكورة فيها العملة دي — دي أخبار سوق العملات الرقمية عمومًا:</p>' + gen.map(function (it) {
return '<div class="newsitem"><a href="' + escN(it.url) + '" target="_blank" rel="noopener">' + escN(it.title) + '</a>' +
'<div class="newsmeta">' + escN(it.src) + " • " + escN(it.when) + "</div></div>";
}).join("");
return;
}
box.innerHTML = '<p class="note" style="margin:6px 0 0">مفيش عناوين مذكورة فيها العملة دي ولا أخبار عملات رقمية في آخر قائمة أخبار. ده مش معناه إن مفيش أخبار، بس مفيش حاجة في المصادر اللي عندنا دلوقتي.</p>';
return;
}
function escN(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
box.innerHTML = items.map(function (it) {
return '<div class="newsitem"><a href="' + escN(it.url) + '" target="_blank" rel="noopener">' + escN(it.title) + '</a>' +
'<div class="newsmeta">' + escN(it.src) + " • " + escN(it.when) + "</div></div>";
}).join("");
}
function cdEgpLine(usd) {
try {
if (localStorage.getItem("nabd.egpmode.v1") !== "1") return "";
var r = window.__egpRate;
if (!r) { try { var o = JSON.parse(localStorage.getItem("nabd.usdegp.v1") || "null"); if (o && o.rate > 0) r = o.rate; } catch (e) {} }
if (!r || usd == null || !isFinite(usd)) return "";
var eg = Number(usd) * Number(r);
var s = eg >= 1000 ? Math.round(eg).toLocaleString("en-US") : eg.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
return '<div class="cd-egp" style="font-size:12.5px;color:#8ba0bd;margin-top:4px">بالجنيه المصري: <bdi dir="ltr" style="color:#dbe9ff;font-weight:700">' + s + ' ج.م</bdi> — محسوب من سعر الدولار المرجعي، مش سعر صرافة</div>';
} catch (e) { return ""; }
}
function cdShell(id, inner) {
var c = null;
COINS.forEach(function (z) { if (z[0] === id) c = z; });
if (!c) return "";
return '<div class="cd-top"><button class="cd-x" id="cdClose">‹ رجوع</button><div class="cd-name">' + (arOf(id) ? arOf(id) + " · " : "") + c[1] + " · " + c[2] + "</div></div>" + inner;
}
function daysWord(d) { return d === 7 ? "7 أيام" : d + " يوم"; }
var CD_RANGES = [7, 30, 90, 120], CD_RANGE_KEY = "nabd.cdrange.v1";
function cdRangeGet() { try { var v = parseInt(localStorage.getItem(CD_RANGE_KEY) || "", 10); return CD_RANGES.indexOf(v) >= 0 ? v : 120; } catch (e) { return 120; } }
function cdRangeSet(d) { try { localStorage.setItem(CD_RANGE_KEY, String(d)); } catch (e) {} }
function cdChartBlock(cs, days) {
var s2 = cs.slice(-days);
var up = s2.length > 1 && s2[s2.length - 1] >= s2[0];
var cc = up ? "#31d0a5" : "#ff6b81";
var mnc = s2.length ? Math.min.apply(null, s2) : null, mxc = s2.length ? Math.max.apply(null, s2) : null;
return cdChart(cs, days) +
'<div class="cd-legend"><span><i style="background:' + cc + '"></i>السعر</span><span><i style="background:#7fb3ff"></i>متوسط 20 يوم</span></div>' +
'<div class="cd-legend" style="justify-content:space-between"><span>أدنى ' + daysWord(days) + ': <b dir="ltr" style="color:#cfe0f5;display:inline-block">' + (mnc != null ? fmtUsd(mnc) : "—") + '</b></span><span>أعلى ' + daysWord(days) + ': <b dir="ltr" style="color:#cfe0f5;display:inline-block">' + (mxc != null ? fmtUsd(mxc) : "—") + "</b></span></div>";
}
function cdFocusIn() {
try { var x = $("cdClose"); if (x && typeof x.focus === "function") x.focus({ preventScroll: true }); } catch (e) {}
}
function openCoin(id) {
var box = $("coinDet"); if (!box) return;
var __known = false;
for (var __i = 0; __i < COINS.length; __i++) { if (COINS[__i][0] === id) { __known = true; break; } }
if (!__known) {
try { history.replaceState(null, "", window.__coinOrigin === "forecast" ? "#forecast" : "#crypto"); } catch (e) {}
return;
}
if (box.hidden) { try { window.__cdFocus = document.activeElement; } catch (e) {} }
try {
var vc = document.getElementById("view-crypto");
window.__coinOrigin = (vc && !vc.hidden) ? "crypto" : "forecast";
} catch (e) {}
try { clearTimeout(window.__cdNewsT); window.__cdNewsT = setTimeout(function () { try { fillCdNews(id); } catch (e) {} }, 150); } catch (e) {}
try { coinRecentPush(id); } catch (e) {}
try {
if (location.hash !== "#c/" + id) history.replaceState(null, "", "#c/" + id);
} catch (e) {}
try { window.__cdCurId = id; } catch (e) {}
var a = coinCacheGet(id), ser = coinCacheSeries(id, 400);
if (!a && ser && ser.length > 60) {
try { var an0 = analyze(ser); if (an0) { coinCacheSet(id, an0); a = an0; } } catch (e) {}
}
try {
var __am = window.__coinMeta ? window.__coinMeta() : null;
window.__cdMeta = __am ? (__am[id] || null) : null;
if (!window.__cdMeta || window.__cdMeta.price == null) { try { window.__cryptoStart && window.__cryptoStart(); } catch (e0) {} }
} catch (e) { window.__cdMeta = null; }
if (!a || !ser.length) {
box.hidden = false;
document.body.style.overflow = "hidden";
box.innerHTML = cdShell(id, '<p class="note">جارٍ جلب بيانات العملة…</p>');
var cl0 = $("cdClose"); if (cl0) cl0.addEventListener("click", closeCoin);
cdFocusIn();
if (cdBusy[id]) return;
cdBusy[id] = true;
fcFetchChart(id).then(function () { cdBusy[id] = false; openCoin(id); }, function () {
cdBusy[id] = false;
box.innerHTML = cdShell(id, '<p class="note">مفيش بيانات كافية للعملة دي دلوقتي. جرّب تاني بعد شوية.</p>');
var cl1 = $("cdClose"); if (cl1) cl1.addEventListener("click", closeCoin);
cdFocusIn();
});
return;
}
try {
var __m2 = window.__cdMeta;
if (__m2 && __m2.price != null && isFinite(__m2.price) && Number(__m2.price) > 0) {
var __a2 = {}, __kk;
for (__kk in a) __a2[__kk] = a[__kk];
__a2.price = Number(__m2.price);
if (__m2.chg24 != null && isFinite(__m2.chg24)) __a2.chg1 = Number(__m2.chg24);
a = __a2;
}
} catch (e) {}
box.hidden = false;
document.body.style.overflow = "hidden";
box.scrollTop = 0;
try {
if (!window.__cdPrevTitle) window.__cdPrevTitle = document.title;
var nmT = "";
COINS.forEach(function (z) { if (z[0] === id) nmT = z[1]; });
document.title = (arOf(id) ? arOf(id) + " · " : (nmT ? nmT + " · " : "")) + "نبض السوق";
} catch (e) {}
var chg = a.chg1 != null ? '<bdi dir="ltr">' + (a.chg1 >= 0 ? "+" : "") + a.chg1.toFixed(2) + "%</bdi> آخر يوم" : "—";
var chgCls = a.chg1 != null && a.chg1 < 0 ? "down" : "up";
function hiLo(arr) { return arr && arr.length ? [Math.max.apply(null, arr), Math.min.apply(null, arr)] : [null, null]; }
var ser7 = coinCacheSeries(id, 7), ser30 = coinCacheSeries(id, 30), ser365 = coinCacheSeries(id, 365);
var w7 = hiLo(ser7), w30 = hiLo(ser30), w365 = hiLo(ser365);
var n365 = ser365.length;
var lb = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var onW2 = watchHas(id);
/* سعر صفحة العملة لازم يطابق سعر الكارت في القائمة: الاتنين من نفس الحاجة.
   لو العملة موجودة في قائمة الصفحة بنستخدم سعرها (ومكتوب جنبه وقت تحديث المصدر)،
   وبنرجع لسعر المحرك بس لو العملة مش في القائمة. */
var cdM = null;
try { var _all = window.__coinMeta ? window.__coinMeta() : null; cdM = _all ? _all[id] : null; } catch (e0) { cdM = null; }
var cdPrice = (cdM && cdM.price != null && isFinite(cdM.price)) ? Number(cdM.price) : a.price;
box.innerHTML = cdShell(id,
'<div class="cd-line"><span class="cd-price">' + fmtUsd(cdPrice) + '</span><span class="cd-chg ' + chgCls + '">' + chg + "</span></div>" +
cdEgpLine(cdPrice) +
(function () {
var m = null;
try { var all = window.__coinMeta ? window.__coinMeta() : null; m = all ? all[id] : null; } catch (e) { m = null; }
if (!m) return "";
var st = 'id="cdSrc" style="font-size:11.5px;color:#8ba0bd;margin-top:4px"';
return '<div ' + st + '>' + cdSrcText(m) + '</div>';
})() +
(function () {
var pc = prevCall(id), ago = fcAgo(prevAt(id));
if (!pc || !a.call || pc === a.call) {
var p2 = (window.__changedPairs || []).filter(function (q) { return q.id === id; })[0];
pc = p2 ? p2.prev : null; ago = "";
}
if (!pc || !a.call || pc === a.call) return "";
var was = pc === "up" ? "كان صاعد" : (pc === "down" ? "كان هابط" : "كان عرضي");
return '<div class="cd-legend" style="margin-top:6px"><span class="fc-new">إشارتها اتغيرت من آخر حساب · ' + was + (ago ? " · " + ago : "") + "</span></div>";
})() +
(function () {
var cs = coinCacheSeries(id, 400);
var days = cdRangeGet();
return '<div class="fchips" id="cdRange" aria-label="مدة الشارت">' +
CD_RANGES.map(function (d) { return '<button type="button" data-cdr="' + d + '" aria-pressed="' + (d === days ? "true" : "false") + '">' + daysWord(d) + '</button>'; }).join("") +
"</div>" +
'<div id="cdChartWrap">' + cdChartBlock(cs, days) + "</div>";
})() +
'<div class="cd-h">الأرقام</div>' +
'<div class="cd-grid">' +
(function () {
var m3 = window.__cdMeta || {};
var hv = (m3.high != null) ? fmtUsd(m3.high) : "—", lv = (m3.low != null) ? fmtUsd(m3.low) : "—";
return '<div class="cd-cell" title="أعلى سعر في آخر 24 ساعة زي ما مصدر السعر بيقول — مش من إغلاقات الشموع، فممكن يختلف عن أرقام الأيام تحت."><div class="cd-k">أعلى 24س (من المصدر)</div><div class="cd-v" id="cdHi24">' + hv + '</div></div>' +
'<div class="cd-cell" title="أدنى سعر في آخر 24 ساعة من مصدر السعر نفسه — مش من إغلاقات الشموع."><div class="cd-k">أدنى 24س (من المصدر)</div><div class="cd-v" id="cdLo24">' + lv + '</div></div>';
})() +
cdCell("أعلى 7 أيام", w7[0] != null ? fmtUsd(w7[0]) : "—", "أعلى إغلاق يومي في آخر 7 أيام — من إغلاقات الشموع، مش أعلى سعر لحظي.") +
cdCell("أدنى 7 أيام", w7[1] != null ? fmtUsd(w7[1]) : "—", "أدنى إغلاق يومي في آخر 7 أيام — من الإغلاقات، مش أدنى سعر لحظي.") +
cdCell("أعلى 30 يوم", w30[0] != null ? fmtUsd(w30[0]) : "—", "أعلى إغلاق يومي في آخر 30 يوم.") +
cdCell("أدنى 30 يوم", w30[1] != null ? fmtUsd(w30[1]) : "—", "أدنى إغلاق يومي في آخر 30 يوم.") +
cdCell("أعلى " + n365 + " يوم", w365[0] != null ? fmtUsd(w365[0]) : "—", "أعلى إغلاق يومي في آخر " + n365 + " شمعة متاحة عندنا (حوالي 10 شهور).") +
cdCell("أدنى " + n365 + " يوم", w365[1] != null ? fmtUsd(w365[1]) : "—", "أدنى إغلاق يومي في آخر " + n365 + " شمعة متاحة عندنا (حوالي 10 شهور).") +
cdCell("RSI (14)", a.rsi.toFixed(0), "RSI(14) من 0 لـ100: فوق 70 تشبّع شراء، وتحت 30 تشبّع بيع — مؤشر، مش توصية.") +
cdCell("توافق المؤشرات", a.trend != null ? a.trend + "/100 (" + (a.trend >= 65 ? "قوي" : (a.trend >= 45 ? "متوسط" : "ضعيف")) + ")" : "—", "مقياس اتفاق المؤشرات من 100 (متوسطات + RSI + زخم + MACD) — اتفاق مش نسبة نجاح ولا احتمال.") +
cdCell("متوسط 20 يوم", fmtUsd(a.ma20), "متوسط إغلاقات آخر 20 يوم — مقياس اتجاه قصير.") +
cdCell("متوسط 50 يوم", fmtUsd(a.ma50), "متوسط إغلاقات آخر 50 يوم — مقياس اتجاه متوسط المدى.") +
cdCell("دعم 20 يوم", a.sup != null ? fmtUsd(a.sup) + " (" + (a.supPct >= 0 ? "+" : "") + a.supPct.toFixed(1) + "%)" : "—", "أدنى إغلاق في آخر 20 يوم، والنسبة بينه وبين السعر الحالي. مستوى مشاهدة، مش ضمان إن السعر يرتد منه.") +
cdCell("مقاومة 20 يوم", a.res != null ? fmtUsd(a.res) + " (+" + a.resPct.toFixed(1) + "%)" : "—", "أعلى إغلاق في آخر 20 يوم، والنسبة بينه وبين السعر الحالي. مستوى مشاهدة، مش ضمان إن السعر يقف عنده.") +
cdCell("تقلب 7 أيام", a.vol7 != null ? "±" + a.vol7.toFixed(1) + "%" : "—", "انحراف معياري واحد للحركة على 7 أيام، محسوب من تقلّب آخر 30 يوم — رقم إحصائي، مش مدى مضمون.") +
cdCell("زخم 30 يوم", a.mom != null ? (a.mom >= 0 ? "+" : "") + a.mom.toFixed(1) + "%" : "—", "تغيّر السعر في آخر 30 يوم بالنسبة المئوية.") +
cdCell("بولينجر", a.boll ? Math.round(a.boll.pctB * 100) + "% من النطاق" : "—", "موقع السعر جوه نطاق بولينجر: 0% عند الحد الأدنى و100% عند الأعلى.") +
cdCell("متوسط الحركة اليومية", a.atr != null ? fmtUsd(a.atr) : "—", "ATR(14): متوسط مدى الحركة اليومية (من أعلى لأدنى سعر) في آخر 14 يوم — بيتغير مع تقلّب السوق.") +
"</div>" +
'<div class="cd-h">التوقع (' + lb + ' خلال 7 أيام)' + (a.sigSince ? ' <span style="font-weight:600;font-size:11.5px;color:#8ba0bd">— الإشارة من ' + fcDateShort(a.sigSince) + (a.sigDays ? ' (' + a.sigDays + ' يوم)' : '') + '</span>' : '') + '</div>' +
hzRows(a) +
'<div class="cd-h">آخر 5 إشارات (7 أيام لكل واحدة)</div>' +
fcRecentRows(coinCacheSeries(id, 400)) +
'<div class="cd-h">تنبيه سعري</div>' +
'<div class="cd-alert">' +
'<input id="cdAlertPrice" type="text" inputmode="decimal" placeholder="السعر اللي عايزه (' + fmtUsd(a.price) + ')' + '" aria-label="سعر التنبيه">' +
'<button type="button" class="up" id="cdAlertUp">نبّهني لو طلع فوقه</button>' +
'<button type="button" class="down" id="cdAlertDown">نبّهني لو نزل تحته</button>' +
'</div>' +
'<div class="fchips" id="cdAlertPct" style="margin:6px 0 0" aria-label="نسب سريعة لسعر التنبيه">' +
'<button type="button" data-pct="-10">−10%</button><button type="button" data-pct="-5">−5%</button><button type="button" data-pct="-3">−3%</button>' +
'<button type="button" data-pct="3">+3%</button><button type="button" data-pct="5">+5%</button><button type="button" data-pct="10">+10%</button>' +
'</div>' +
'<div class="cd-alist" id="cdAlertList" data-coin="' + id + '"></div>' +
'<p class="note" style="margin:8px 0 0">التنبيه بيتحقق كل دقيقة طول ما الصفحة مفتوحة، وبيوصلك إشعار في المتصفح لو وافقت على الإشعارات. مفيش سيرفر بيبعتلك وانت قافل الموقع، فمتعتبرهوش منبه موبايل.</p>' +
'<div style="margin-top:12px"><button type="button" id="cdShareBtn" style="border:1px solid rgba(47,216,234,.45);background:rgba(47,216,234,.12);color:#dff9fd;border-radius:10px;padding:8px 13px;font-size:13px;cursor:pointer;font-family:inherit">📤 شارك التوقع</button> <button type="button" id="cdLinkBtn" style="border:1px solid rgba(120,190,255,.35);background:rgba(120,190,255,.08);color:#dceaff;border-radius:10px;padding:8px 13px;font-size:13px;cursor:pointer;font-family:inherit">🔗 انسخ لينك الصفحة</button> <button type="button" id="cdCopyPrice" style="border:1px solid rgba(120,190,255,.35);background:rgba(120,190,255,.08);color:#dceaff;border-radius:10px;padding:8px 13px;font-size:13px;cursor:pointer;font-family:inherit">📋 انسخ السعر</button> <button class="fc-star" type="button" id="cdStar" data-star="' + id + '" aria-pressed="' + (onW2 ? "true" : "false") + '" style="font-size:15px">' + (onW2 ? "★" : "☆") + '</button> <span style="font-size:12.5px;color:#8ba0bd">' + (onW2 ? "في متابعتي" : "ضيف لمتابعتي") + "</span></div>" +
'<div class="cd-h">آخر الأخبار عن العملة</div>' +
'<div id="cdNews"><p class="note" style="margin:6px 0 0">بجيب العناوين…</p></div>' +
'<div class="fc-basis" style="margin-top:12px">على أي أساس: ' + basisText(a) + "</div>" +
'<div class="fc-note" style="margin-top:10px">الأعلى والأدنى محسوبين من إغلاقات الشموع اليومية (' + (a.bars || "—") + ' شمعة من OKX)، مش أعلى وأدنى لحظي جوه اليوم. الشارت لآخر <span id="cdRangeNote">' + cdRangeGet() + '</span> يوم، وتقدر تغيّر المدة من فوقه. نسبة نجاح تاريخية، مش ضمان ومش توصية بشراء أو بيع.</div>');
var cl3 = $("cdClose"); if (cl3) cl3.addEventListener("click", closeCoin);
cdFocusIn();
try { setTimeout(cdSrcSync, 300); setTimeout(cdSrcSync, 2000); setTimeout(cdSrcSync, 5000); } catch (e) {}
var rg3 = $("cdRange");
if (rg3) rg3.addEventListener("click", function (e) {
var b3 = e.target && e.target.closest ? e.target.closest("[data-cdr]") : null;
if (!b3) return;
var d3 = parseInt(b3.getAttribute("data-cdr"), 10);
if (CD_RANGES.indexOf(d3) < 0) return;
cdRangeSet(d3);
Array.prototype.forEach.call(rg3.querySelectorAll("[data-cdr]"), function (x) { x.setAttribute("aria-pressed", x === b3 ? "true" : "false"); });
var wrap3 = $("cdChartWrap");
if (wrap3) wrap3.innerHTML = cdChartBlock(coinCacheSeries(id, 400), d3);
var note3 = $("cdRangeNote");
if (note3) note3.textContent = d3;
});
var sb = $("cdShareBtn");
if (sb) sb.addEventListener("click", function () { openShare(id); });
var cp2 = $("cdCopyPrice");
if (cp2) cp2.addEventListener("click", function () {
var cc2 = null;
COINS.forEach(function (z) { if (z[0] === id) cc2 = z; });
var line = (arOf(id) ? arOf(id) + " · " : "") + (cc2 ? cc2[1] : id) + (cc2 ? " (" + cc2[2] + ")" : "") + ": " + fmtUsd(a.price);
try {
if (localStorage.getItem("nabd.egpmode.v1") === "1") {
var rr = window.__egpRate;
if (!rr) { try { var oe = JSON.parse(localStorage.getItem("nabd.usdegp.v1") || "null"); if (oe && oe.rate > 0) rr = oe.rate; } catch (e) {} }
if (rr && a.price != null) {
var egv = Number(a.price) * Number(rr);
line += " · " + (egv >= 1000 ? Math.round(egv).toLocaleString("en-US") : egv.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })) + " ج.م (محسوب من سعر الدولار المرجعي)";
}
}
} catch (e) {}
line += " — نبض السوق " + location.origin + location.pathname + "#c/" + id;
var doneC = function () { showAlertBanner("السعر اتنسخ: " + line); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(line).then(doneC, function () { showAlertBanner(line); });
else showAlertBanner(line);
});
var lb2 = $("cdLinkBtn");
if (lb2) lb2.addEventListener("click", function () {
var u2 = location.origin + location.pathname + "#c/" + id;
var done2 = function () { showAlertBanner("لينك الصفحة اتنسخ: " + u2); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u2).then(done2, function () { showAlertBanner("مقدرناش ننسخ — اللينك: " + u2); });
else showAlertBanner("اللينك: " + u2);
});
renderAlertList();
try { fillCdNews(id); } catch (e) {}
function bindAlert(dir) {
var inp = $("cdAlertPrice");
if (!inp) return;
var v = parseFloat(String(inp.value).replace(/,/g, "").trim());
if (!isFinite(v) || v <= 0) { inp.focus(); inp.style.borderColor = "rgba(255,154,165,.8)"; return; }
inp.style.borderColor = "";
if (dir === "above" && v <= a.price) { showAlertBanner("السعر الحالي " + fmtUsd(a.price) + " — التنبيه «فوق» لازم يكون أعلى من كده."); return; }
if (dir === "below" && v >= a.price) { showAlertBanner("السعر الحالي " + fmtUsd(a.price) + " — التنبيه «تحت» لازم يكون أقل من كده."); return; }
alertAdd(id, dir, v);
try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (e) {}
inp.value = "";
renderAlertList();
showAlertBanner("تم حفظ التنبيه: " + (dir === "above" ? "فوق " : "تحت ") + fmtNum(v));
}
var pctBox = $("cdAlertPct");
if (pctBox) Array.prototype.forEach.call(pctBox.querySelectorAll("[data-pct]"), function (b2) {
b2.addEventListener("click", function () {
var pc2 = parseFloat(b2.getAttribute("data-pct"));
if (!isFinite(pc2)) return;
var np = a.price * (1 + pc2 / 100);
var txt2 = np >= 100 ? np.toFixed(0) : (np >= 1 ? np.toFixed(2) : np.toFixed(6));
txt2 = txt2.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
var inp2 = $("cdAlertPrice");
if (inp2) { inp2.value = txt2; inp2.focus(); inp2.style.borderColor = ""; }
showAlertBanner((pc2 > 0 ? "فوق السعر الحالي بـ" : "تحت السعر الحالي بـ") + Math.abs(pc2) + "% = " + txt2 + " — دوس «نبّهني لو " + (pc2 > 0 ? "طلع فوقه" : "نزل تحته") + "».");
});
});
var bu = $("cdAlertUp"), bd = $("cdAlertDown");
if (bu) bu.addEventListener("click", function () { bindAlert("above"); });
if (bd) bd.addEventListener("click", function () { bindAlert("below"); });
var st3 = $("cdStar");
if (st3) st3.addEventListener("click", function () {
var on3 = watchToggle(id);
st3.setAttribute("aria-pressed", on3 ? "true" : "false");
st3.textContent = on3 ? "★" : "☆";
st3.nextElementSibling.textContent = on3 ? "في متابعتي" : "ضيف لمتابعتي";
render(lastList);
});
}
window.__cdOpen = openCoin;
if (grid) {
grid.addEventListener("click", function (e) {
var st = e.target && e.target.closest ? e.target.closest("[data-star]") : null;
if (st) {
e.stopPropagation();
var on = watchToggle(st.getAttribute("data-star"));
st.setAttribute("aria-pressed", on ? "true" : "false");
st.textContent = on ? "★" : "☆";
render(lastList);
return;
}
var wy = e.target && e.target.closest ? e.target.closest("[data-why]") : null;
if (wy) {
e.stopPropagation();
var bx = wy.nextElementSibling;
if (bx) {
var hid = bx.hasAttribute("hidden");
if (hid) bx.removeAttribute("hidden"); else bx.setAttribute("hidden", "");
wy.setAttribute("aria-expanded", String(hid));
wy.textContent = hid ? "إخفاء الأسباب" : "ليه؟ الأسباب";
}
return;
}
var el = e.target && e.target.closest ? e.target.closest("[data-coin]") : null;
if (el) openCoin(el.getAttribute("data-coin"));
});
grid.addEventListener("keydown", function (e) {
if (e.key !== "Enter" && e.key !== " ") return;
if (e.target && e.target.getAttribute && (e.target.getAttribute("data-star") || e.target.getAttribute("data-why"))) return;
var el = e.target && e.target.closest ? e.target.closest("[data-coin]") : null;
if (el) { e.preventDefault(); openCoin(el.getAttribute("data-coin")); }
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCoin(); });
}
function renderHomePulse() {
var box = $("hpBody"), wrap = $("homePulse"), st = $("hpStamp");
if (!box || !wrap) return;
var cache = readCacheAny();
function val(id) {
var v = coinCacheGet(id);
if (v) return v;
if (cache && cache.list) {
for (var k = 0; k < cache.list.length; k++) {
if (cache.list[k] && cache.list[k].c && cache.list[k].c[0] === id && cache.list[k].a) return cache.list[k].a;
}
}
return null;
}
var btc = val("bitcoin");
if (!btc && !cache) { wrap.hidden = true; return; }
var brd = fcBreadthAny(), rated = brd.rated, above = brd.above;
var topSig = null;
try {
COINS.forEach(function (z) {
var v = fcVal(z[0]); if (!v || !v.hs) return;
var h7 = v.hs.filter(function (q) { return q.h === 7; })[0];
if (!h7 || h7.rate == null || h7.n < FC_MIN_CASES || h7.rate < FC_MIN_RATE) return;
if (!topSig || h7.rate > topSig.r) topSig = { r: h7.rate, n: z[1], call: h7.call, cases: h7.n, win: (window.__shWin && window.__shWin(h7)) || "" };
});
} catch (e) {}
var lb = btc ? (btc.call === "up" ? "صاعد" : (btc.call === "down" ? "هابط" : "عرضي")) : "";
var acc = (btc && btc.rate != null) ? "نجاح تاريخي " + Math.round(btc.rate * 100) + "% · " + btc.hs[1].n + " حالة" + (window.__shWin && window.__shWin(btc.hs[1]) ? " (" + window.__shWin(btc.hs[1]) + ")" : "") : "";
var head = btc ? ("Bitcoin " + lb + (acc ? " · " + acc : "")) : "";
box.innerHTML = '<div class="hp-text"><div class="hp-row">' + (head || "افتح التوقعات عشان تشوف نبض النهاردة") + "</div>" +
(topSig ? '<div class="hp-sub">أعلى نسبة نجاح تاريخية النهاردة: <b>' + topSig.n + " " + (topSig.call === "up" ? "صاعد" : (topSig.call === "down" ? "هابط" : "عرضي")) + " " + Math.round(topSig.r * 100) + "%</b> نجاح تاريخي · " + topSig.cases + " حالة" + (topSig.win ? " (" + topSig.win + ")" : "") + "</div>" : "") +
(rated ? '<div class="hp-sub"><b>' + above + "</b> من " + rated + " عملات نسبة نجاحها التاريخية فوق " + FC_MIN_RATE_TXT + " (صاعد/هابط، بحالات " + FC_MIN_CASES + "+)</div>" : "") +
(btc && window.__shWin && window.__shWin(btc.hs[1]) ? '<div class="hp-sub" style="color:#7f93b0">الفترة اللي بين قوسين هي نافذة العينة: آخر تاريخ فيها هو آخر حالة اتقيّمت بعد ما مدة التوقع كملت — مش تاريخ تحديث السعر، فممكن تكون أقدم من النهاردة.</div>' : "") +
'</div><div class="hp-go"><button type="button" class="fc-help primary" id="hpGo">افتح تبويب التوقعات ›</button>' +
'<button type="button" class="fc-help" id="hpCopy" style="margin-inline-start:6px">انسخ نبض النهاردة</button></div>';
wrap.hidden = false;
if (st) {
st.textContent = cache ? ("آخر حساب: " + new Date(cache.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })) : "";
}
var go = $("hpGo");
if (go) go.addEventListener("click", function () { location.hash = "forecast"; });
var cp = $("hpCopy");
if (cp) cp.addEventListener("click", function () {
var lines = ["نبض السوق — نبض النهاردة (بتوقيت مصر " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) + ")"];
if (head) lines.push(head.replace(/\s+/g, " "));
if (topSig) lines.push("أقوى إشارة النهاردة: " + topSig.n + " " + (topSig.call === "up" ? "صاعد" : (topSig.call === "down" ? "هابط" : "عرضي")) + " " + Math.round(topSig.r * 100) + "% نجاح تاريخي · " + topSig.cases + " حالة");
if (rated) lines.push(above + " من " + rated + " عملات نسبة نجاحها التاريخية فوق " + FC_MIN_RATE_TXT + " (صاعد/هابط، بحالات " + FC_MIN_CASES + "+)");
lines.push("دي نسب نجاح تاريخية على عينة، مش توصية شراء أو بيع.");
lines.push("https://mahmoud11ashraf22-code.github.io/nabd-souq/#forecast");
var txt = lines.join("\n");
var done = function () { cp.textContent = "اتنسخ ✓"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { cp.textContent = "مقدرناش ننسخ"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); });
else { cp.textContent = "المتصفح مش بيسمح بالنسخ"; setTimeout(function () { cp.textContent = "انسخ نبض النهاردة"; }, 2200); }
});
}
try { window.__homePulse = renderHomePulse; } catch (e) {}
window.__fcStart = function () { load(false); };
window.__fcStartReal = function () { load(false); };
try { window.__homePulse && window.__homePulse(); } catch (e) {}
(function () {
function wantId() {
if (window.__pendingCoin) return window.__pendingCoin;
var h = location.hash || "";
return h.indexOf("#c/") === 0 ? h.slice(3) : null;
}
function tryOpen() {
var id = wantId(); if (!id) return;
var known = false;
COINS.forEach(function (z) { if (z[0] === id) known = true; });
if (!known) return;
var tries = 0;
(function step() {
tries++;
var a = coinCacheGet(id);
if (a || tries > 60) {
window.__pendingCoin = null;
try { openCoin(id); } catch (e) {}
return;
}
setTimeout(step, 500);
})();
}
setTimeout(tryOpen, 600);
window.addEventListener("hashchange", function () { setTimeout(tryOpen, 500); });
})();
window.__fcCoinCache = function (id) { return coinCacheGet(id); };
/* للمكالمة من الصف المفتوح في جدول العملات (app-1): نفس الحساب بالظبط، عشان الرقمين ما يختلفوش */
window.__fcInlineInfo = function (id) {
try {
var a = coinCacheGet(id);
if (!a || !a.hs || !a.hs[1]) return null;
var h7 = a.hs[1];
return {
call: h7.call, rate: h7.rate, n: h7.n, win: fcWin(h7),
few: (h7.rate == null || h7.n < FC_MIN_CASES),
weak: (h7.rate != null && h7.rate < FC_WEAK_RATE),
price: a.price, sigSince: a.sigSince, sigDays: a.sigDays
};
} catch (e) { return null; }
};
window.__fcInlineLoad = function (id) {
return fcFetchChart(id).then(function (cl) {
var a = analyze(cl);
if (a) coinCacheSet(id, a);
return !!a;
}, function () { return false; });
};
window.__fcAll = function () {
var out = {};
COINS.forEach(function (c) { var v = coinCacheGet(c[0]); if (v) out[c[0]] = v; });
return out;
};
(function () { var v = $("view-forecast"); if (v && !v.hidden) { try { load(false); } catch (e) {} } })();
}
})();
