(function () {
  var fm = document.getElementById("fm");
  if (!fm || document.getElementById("foSide")) return; // never run twice
  var grid = fm.querySelector(".f");
  var P = "#fm.fo-form-card ";

  var css = document.createElement("style");
  css.textContent = [
    "#foSide{display:none}",
    "#fm.fo-form-card{background:none;border:0;padding:0}",
    P + "#foSide{display:grid;grid-template-columns:1fr 1fr;grid-column:1/-1;gap:4px;padding:4px;border-radius:999px;background:#1b2027;border:1px solid #2e3641}",
    P + "#foSide button{margin:0;background:none;color:var(--mu);border:1px solid transparent;border-radius:999px;font-weight:700}",
    P + "#foSide button.on{background:rgba(74,222,128,.14);border-color:#2f8a5c;color:var(--g)}",
    P + "#foSide button.on[data-v='S']{background:rgba(244,81,30,.18);border-color:#f4511e;color:#ff6a45}",
    P + "#dt{grid-column:auto}",
    P + ".foSym1{grid-column:1/-1}",
    ".qty{position:relative;display:block}",
    P + ".qty input{padding-right:46px;-moz-appearance:textfield}",
    ".qty input::-webkit-inner-spin-button{-webkit-appearance:none}",
    ".qty>span{position:absolute;right:1px;top:1px;bottom:1px;width:42px;display:flex;flex-direction:column}",
    ".qty button{flex:1;margin:0;padding:0;background:none;color:var(--mu);font-size:18px;line-height:1}",
    "#fm.fo-form-card.sell #pl{border-color:#f4511e;box-shadow:0 0 0 2px rgba(244,81,30,.25)}",
    "#fm.fo-form-card.sell #add{background:#f4511e;color:#220803}",
    "#scv{font-size:0}",
    "#scv::after{content:'›';font-size:1rem}",
    "#cpv{max-width:430px;margin:8px auto;background:none;border:0;padding:0}",
    "#cpv label{font-size:14px;margin-bottom:8px}",
    "#cpv input{height:56px;padding:0 16px;font-size:22px;font-weight:700;border-radius:10px;border:1.5px solid var(--g);box-shadow:0 0 0 3px rgba(74,222,128,.14)}",
    "#cpv #cps{margin-top:24px;padding:16px;font-size:17px;font-weight:700;border-radius:12px;background:linear-gradient(90deg,#35c46a,#18b084);color:#07180f}",
    "#fm.stock-form-plain,#sl{width:100%;max-width:430px;margin-left:auto;margin-right:auto}",
    "#fm.stock-form-plain .f{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px 10px}",
    "#fm.stock-form-plain .foSym1{display:none}",
    "#fm.stock-form-plain input,#fm.stock-form-plain select{height:46px;font-size:16px;border-radius:10px}",
    "#stkToggle .stk-pill.on[data-side='S']{background:rgba(244,81,30,.18);border-color:#f4511e;color:#ff6a45}",
    "#stkToggle:has(.on[data-side='S'])~#fm.stock-form-plain #add{background:#f4511e;color:#220803}"
  ].join("\n");
  document.head.appendChild(css);

  // Buy / Sell above Date
  var side = document.createElement("div");
  side.id = "foSide";
  side.innerHTML = '<button type="button" class="on" data-v="L">Buy</button><button type="button" data-v="S">Sell</button>';
  grid.insertBefore(side, grid.firstChild);
  side.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    side.querySelectorAll("button").forEach(function (x) { x.classList.toggle("on", x === b); });
    fm.classList.toggle("sell", b.dataset.v === "S");
  });

  // + / - inside Trade Quantity
  var q = document.getElementById("fq");
  var box = document.createElement("span");
  box.className = "qty";
  q.parentNode.insertBefore(box, q);
  box.appendChild(q);
  var btns = document.createElement("span");
  [["+", 1], ["−", -1]].forEach(function (d) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = d[0];
    b.setAttribute("aria-label", d[1] > 0 ? "Increase quantity" : "Decrease quantity");
    b.onclick = function () {
      q.value = Math.max(1, (Number(q.value) || 1) + d[1]);
      q.dispatchEvent(new Event("input", { bubbles: true }));
    };
    btns.appendChild(b);
  });
  box.appendChild(btns);

  // Save the side that is visible on screen (app.js reads the hidden #t field)
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#add")) return;
    var on = document.querySelector(fm.classList.contains("fo-form-card") ? "#foSide .on" : "#stkToggle .stk-pill.on");
    if (on) document.getElementById("t").value = on.dataset.v || on.dataset.side;
  }, true);

  // index.html uses id="sp" twice: free it up for the Stock "Sell price" input
  var splash = document.getElementById("sp");
  if (splash && splash.tagName === "DIV") splash.id = "splash";

  // Starting Capital: list every saved amount below the Save button
  var KEYC = "pnl_caplog";
  if (DK.indexOf(KEYC) < 0) DK.push(KEYC); // sync it online with the other data
  var list = document.createElement("div");
  list.style.marginTop = "22px";
  document.getElementById("cpv").appendChild(list);

  function readLog() {
    try { return JSON.parse(LS.get(KEYC) || "[]"); } catch (e) { return []; }
  }
  function useTotal(store) {
    CAP = readLog().reduce(function (t, x) { return t + x.v; }, 0);
    if (store) LS.set("pnl_cap", CAP);
    render();
  }
  var before = 0; // capital as it was just before Save was pressed
  document.addEventListener("click", function (e) {
    if (e.target.closest("#cps")) before = CAP;
  }, true);
  // "Clear all trades" also removes the capital entries
  document.getElementById("cyes").addEventListener("click", function () {
    LS.set(KEYC, "[]");
    useTotal(true);
    showLog();
  });
  document.querySelector("#cfm b + div").textContent = "This will delete all your trades and capital entries. This cannot be undone.";
  function showLog() {
    var a = readLog();
    list.innerHTML = a.length
      ? a.slice().reverse().map(function (x) {
          return '<div class="row" style="background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:12px;margin-bottom:10px"><span style="color:var(--mu)">' +
            new Date(x.at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) +
            "</span><b>" + fmt(x.v) + "</b></div>";
        }).join("")
      : '<div class="empty">No entries yet</div>';
  }
  document.getElementById("cps").addEventListener("click", function () {
    var v = Number(document.getElementById("cpi").value);
    var a = readLog();
    if (v) {
      if (!a.length && before > 0) a.push({ at: Date.now() - 1, v: before });
      a.push({ at: Date.now(), v: v });
      LS.set(KEYC, JSON.stringify(a));
    }
    if (a.length) useTotal(true);
    showLog();
    location.hash = "capital"; // stay on this page after Save
  });
  window.addEventListener("hashchange", showLog);
  showLog();
  if (readLog().length) useTotal(false); // no write on load, so online sync is not disturbed

  // Keep the capital box empty (app.js fills it again each time the page opens)
  function clearBox() { document.getElementById("cpi").value = ""; }
  window.addEventListener("hashchange", clearBox);
  document.getElementById("cps").addEventListener("click", clearBox);
  clearBox();
  // An empty Save must not reset the capital to 0
  document.addEventListener("click", function (e) {
    if (e.target.closest("#cps") && document.getElementById("cpi").value === "") e.stopPropagation();
  }, true);

  // PDF: add the capital entries below the trades (both reports)
  var basePdf = buildPdf;
  buildPdf = function (title, sub, cols, rows, foot, pw) {
    var a = readLog();
    if (a.length) {
      var line = function (first, last, bold) {
        var c = cols.map(function () { return ""; });
        c[0] = first;
        c[c.length - 1] = last;
        return { c: c, b: bold };
      };
      var total = a.reduce(function (t, x) { return t + x.v; }, 0);
      rows = rows.concat(
        [line("", ""), line("Capital entries", "Amount", true)],
        a.map(function (x) { return line(pdfDate(isoD(new Date(x.at))), pdfMoney(x.v)); }),
        [line("Total capital", pdfMoney(total), true)]
      );
    }
    return basePdf(title, sub, cols, rows, foot, pw);
  };
})();
