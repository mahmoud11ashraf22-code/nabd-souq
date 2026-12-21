/* ================= جدول مقارنة التوقعات + تصدير CSV ================= */
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
function fmtUsd(v) {
if (v == null || isNaN(v)) return "—";
var n = Number(v);
if (n >= 1000) return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
if (n >= 1) return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
return "$" + n.toPrecision(3).replace(/0+$/, "").replace(/\.$/, "");
}
function fcDateShort(d) {
try { return new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "long" }); } catch (e) { return ""; }
}
function fcWin(x) { return (x && x.fromDate && x.toDate) ? (fcDateShort(x.fromDate) + " → " + fcDateShort(x.toDate)) : ""; }
function renderFcTable(order, map) {
var tb = $("fcTableBody"); if (!tb) return;
window.__fcRows = order.map(function (c) {
var x = map[c[0]];
if (!x || !x.a) return { name: c[1], sym: c[2], call: "مفيش بيانات كافية", rate: "", n: "", win: "", trend: "", price: "", lo: "", hi: "" };
var a = x.a;
var hs = (a.hs && a.hs[1]) ? a.hs[1] : null;
var win = "";
try { win = hs ? fcWin(hs) : ""; } catch (e) { win = ""; }
return {
name: c[1], sym: c[2],
call: a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي"),
rate: (a.rate != null && hs && hs.n != null && hs.n >= 15) ? Math.round(a.rate * 100) : "",
n: (hs && hs.n != null) ? hs.n : "",
win: win,
trend: a.trend != null ? a.trend : "",
price: a.price != null ? a.price : "",
lo: a.lo != null ? a.lo : "",
hi: a.hi != null ? a.hi : ""
};
});
tb.innerHTML = order.map(function (c) {
var x = map[c[0]];
var name = '<td><span class="fct-coin">' + c[1] + ' <span class="fct-sym">' + c[2] + "</span></span></td>";
if (!x || !x.a) {
return '<tr data-coin="' + c[0] + '" role="button" tabindex="0" aria-label="' + c[1] + ' — مفيش بيانات كافية">' + name +
'<td colspan="6" class="muted">مفيش بيانات كافية للتنبؤ</td></tr>';
}
var a = x.a;
var label = a.call === "up" ? "صاعد" : (a.call === "down" ? "هابط" : "عرضي");
var cls = a.call === "up" ? "up" : (a.call === "down" ? "down" : "flat");
var hs = (a.hs && a.hs[1]) ? a.hs[1] : null;
var n = (hs && hs.n != null) ? hs.n : null;
var rateTxt, lowMark = "";
if (a.rate != null && n != null && n >= 15) {
rateTxt = Math.round(a.rate * 100) + "%";
if (a.rate < 0.45) lowMark = ' <span class="fct-low">إشارة ضعيفة</span>';
} else { rateTxt = '<span class="muted" style="font-size:11.5px">حالات قليلة</span>'; }
var win = "";
try { win = hs ? fcWin(hs) : ""; } catch (e) { win = ""; }
return '<tr data-coin="' + c[0] + '" role="button" tabindex="0" aria-label="' + c[1] + ' — ' + label + '، تفاصيل العملة">' +
name +
'<td><span class="fct-pill ' + cls + '">' + label + "</span></td>" +
'<td class="fct-num">' + rateTxt + lowMark + "</td>" +
'<td class="fct-num">' + (n != null ? n : "—") + "</td>" +
'<td class="fct-sm" style="font-size:11.5px;color:#8ba0bd">' + (win || "—") + "</td>" +
'<td class="fct-num">' + (a.trend != null ? a.trend + "/100" : "—") + "</td>" +
'<td class="fct-num fct-sm">' + (a.lo != null && a.hi != null ? fmtUsd(a.lo) + " – " + fmtUsd(a.hi) : "—") + "</td>" +
"</tr>";
}).join("");
}
function fcCsvText() {
var rows = window.__fcRows || [];
var head = ["العملة", "الرمز", "التوقع (7 أيام)", "نسبة النجاح التاريخية %", "عدد الحالات", "فترة العينة", "توافق المؤشرات (0-100)", "السعر (USD)", "أقل مدى متوقع (USD)", "أعلى مدى متوقع (USD)"];
function esc(v) {
v = (v == null) ? "" : String(v);
return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
var lines = [head.map(esc).join(",")];
rows.forEach(function (r) {
lines.push([r.name, r.sym, r.call, r.rate, r.n, r.win, r.trend, r.price, r.lo, r.hi].map(esc).join(","));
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
}

window.__fcTable = { render: renderFcTable, bind: bindFcView };
})();
