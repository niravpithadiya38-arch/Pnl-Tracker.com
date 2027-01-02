(function(){
  var css=document.createElement("style");
  css.textContent="#sellPage:not([hidden]){display:flex;flex-direction:column;min-height:calc(100vh - 230px);background:none;border:0}#sellSave{margin-top:auto;border-radius:999px;padding:15px}"+
  "body.home .stat{padding:7px 12px}body.home .stat.big{min-height:0;padding:8px 12px}body.home .stat.big b{margin-top:2px}body.home #tb,body.home #tb2{padding:9px;margin-top:8px!important}#pie3d{width:96px;height:96px;border-radius:50%;transform:rotateX(48deg);box-shadow:0 10px 0 #1d6b40,0 30px 22px rgba(0,0,0,.55)}"+
  "#cs{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.65);backdrop-filter:blur(5px);display:flex;align-items:flex-end}#cs>div{width:100%;max-width:720px;margin:auto auto 0;background:#232b38;border-radius:26px 26px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));text-align:center}#cs button{padding:15px;border-radius:16px;background:#2f3949;color:#fff}#cs button.red{background:#4a1d24;color:#fca5a5;border:1px solid #ef4444}";
  document.head.appendChild(css);

  // Withdraw + Settlement
  var pg=document.createElement("div");pg.hidden=true;pg.style.cssText="position:fixed;inset:0;z-index:115;background:var(--bg,#111419);overflow:auto;padding:calc(20px + env(safe-area-inset-top,0px)) 18px 40px";document.body.appendChild(pg);
  function log(){try{return JSON.parse(LS.get("pnl_caplog")||"[]")}catch(e){return []}}
  function addCap(v,date,note,k){
    var a=log();if(!a.length&&CAP)a.push({at:Date.now()-1,v:CAP});
    a.push({at:new Date(date+"T12:00").getTime(),v:v,k:k,n:note});
    LS.set("pnl_caplog",JSON.stringify(a));CAP=a.reduce(function(s,e){return s+e.v},0);LS.set("pnl_cap",CAP);render();
  }
  function capPage(k){
    var S=k==="s",now=new Date(),today=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
    var hist=log().filter(function(e){return e.k===k}).reverse().map(function(e){return "<div class='card' style='display:flex;justify-content:space-between'><span>"+new Date(e.at).toLocaleDateString("en-GB")+"</span><b class='"+(e.v<0?"neg":"pos")+"'>"+fmt(e.v)+"</b></div>"}).join("");
    pg.innerHTML="<button id='pgx' style='background:none;color:inherit;font-size:22px'>← "+(S?"Settlement":"Withdraw")+"</button><label style='display:block;margin-top:16px'>"+(S?"Settlement":"Withdraw")+" amount<input id='pga' inputmode='text' placeholder='₹ 0.00' style='width:100%'></label><label style='display:block;margin-top:10px'>Date<input id='pgd' type='date' value='"+today+"' style='width:100%'></label><label style='display:block;margin-top:10px'>Note<input id='pgn' placeholder='optional' style='width:100%'></label><button id='pgs' class='big' style='width:100%;margin-top:18px;border-radius:999px'>"+(S?"Save settlement":"Withdraw")+"</button><div style='margin-top:18px'>"+hist+"</div>";
    pg.hidden=false;
    $("pgx").onclick=function(){pg.hidden=true};
    $("pgs").onclick=function(){
      var v=Number($("pga").value.replace(/[,₹ ]/g,""));
      if(!v||!isFinite(v)||!$("pgd").value){toast("Enter a valid amount and date");return}
      addCap(S?v:-Math.abs(v),$("pgd").value,$("pgn").value.replace(/[<>]/g,""),k);capPage(k);toast("Saved");
    };
  }
  var wb=document.createElement("button");wb.type="button";wb.textContent="Withdraw";wb.style.cssText="width:100%;margin-top:10px;padding:13px;border-radius:12px;background:#4a1d24;color:#fca5a5";
  $("cps").after(wb);wb.onclick=function(){capPage("w")};
  function settleBtn(){var c=$("capbox");if(!c||$("stl"))return;c.style.position="relative";var b=document.createElement("span");b.id="stl";b.textContent="Settle ›";b.style.cssText="position:absolute;top:8px;right:8px;padding:4px 10px;border-radius:99px;background:#27303e;color:#93c5fd;font-size:12px";b.onclick=function(e){e.stopPropagation();capPage("s")};c.appendChild(b)}
  var base=render;render=function(){base();settleBtn()};settleBtn();

  // Clear trades sheet
  var cs=document.createElement("div");cs.id="cs";cs.hidden=true;document.body.appendChild(cs);
  var names={F:"F&O trades",S:"Stock trades",A:"All trade"};
  function sheet(title,html){cs.innerHTML="<div><div style='font-size:42px'>🗑️</div><b style='font-size:21px'>"+title+"</b>"+html+"<button data-k='x'>Cancel</button></div>";cs.hidden=false}
  $("clr").onclick=function(){sheet("Clear trades","<div style='color:var(--mu)'>Choose what to delete</div><button data-k='F'>F&amp;O trades</button><button data-k='S'>Stock trades</button><button class='red' data-k='A'>All trade</button>")};
  cs.onclick=function(e){
    var b=e.target.closest("button");if(!b)return;
    var k=b.dataset.k,y=b.dataset.y;
    if(y){
      if(y==="A")$("cyes").click();
      else{T=T.filter(function(t){return y==="F"?t.k==="S":t.k!=="S"});save();render()}
      cs.hidden=true;
    }else if(k==="x")cs.hidden=true;
    else sheet("Delete "+names[k]+"?","<div style='color:var(--mu)'>This cannot be undone."+(k==="A"?" Capital entries are deleted too.":"")+"</div><button class='red' data-y='"+k+"'>Yes, delete</button>");
  };

  // F&O ane Stock entry edit
  function addBtn(){document.querySelectorAll("[data-eid]:not([data-ok])").forEach(function(r){r.dataset.ok=1;var b=document.createElement("button");b.type="button";b.textContent="✏️ Edit";b.style.cssText="position:absolute;top:8px;right:8px;padding:6px 14px;border-radius:99px;background:#27303e;color:#93c5fd";r.style.position="relative";r.style.paddingTop="48px";b.onclick=function(e){e.stopPropagation();edit(+r.dataset.eid)};r.appendChild(b)})}
  new MutationObserver(addBtn).observe(document.body,{childList:true,subtree:true});addBtn();
  var ed=document.createElement("div");ed.id="es";ed.hidden=true;ed.style.cssText="position:fixed;inset:0;z-index:121;background:var(--bg,#111419);overflow:auto;padding:calc(20px + env(safe-area-inset-top,0px)) 18px 30px";document.body.appendChild(ed);
  function edit(id){
    var t=T.find(function(v){return v.id===id});if(!t)return;
    var S=t.k==="S";
    var f=[["d","Date","date",t.d],["s","Name","text",t.s],["q","Quantity","number",t.q||1]].concat(S?[["price","Buy price","number",t.price],["sell","Sell price","number",t.sell],["sd","Sell date","date",t.sd]]:[["s2","Second name","text",t.s2],["pl","Profit / Loss (before charges)","number",Math.round((t.p+(+t.fe||0))*100)/100],["n","Note","text",t.n]]).concat([["fe","Charges","number",t.fe||0]]);
    ed.innerHTML="<b style='font-size:22px'>Edit entry</b>"+f.map(function(i){return "<label style='display:block;margin-top:10px'>"+i[1]+"<input data-f='"+i[0]+"' type='"+i[2]+"' step='any' style='width:100%'></label>"}).join("")+"<button id='esv' style='width:100%;margin-top:18px;padding:14px;border-radius:14px;background:#60a5fa;color:#0b1220'>Save changes</button><button id='esx' style='width:100%;margin-top:8px;padding:14px;border-radius:14px'>Cancel</button>";
    var el=function(k){return ed.querySelector("[data-f="+k+"]")};
    f.forEach(function(i){el(i[0]).value=i[3]==null?"":i[3]});
    ed.hidden=false;
    $("esx").onclick=function(){ed.hidden=true};
    $("esv").onclick=function(){
      var v=function(k){return el(k).value.trim()},need=["d","s","q",S?"price":"pl"];
      if(need.some(function(k){return v(k)===""})){toast("Please fill all required fields");return}
      t.d=v("d");t.s=v("s");t.q=+v("q");t.fe=+v("fe")||0;
      if(S){t.price=+v("price");t.sell=v("sell")===""?null:+v("sell");t.sd=v("sd");t.p=t.sell==null?0:(t.sell-t.price)*t.q-t.fe}
      else{t.s2=v("s2");t.n=v("n");t.p=+v("pl")-t.fe}
      ed.hidden=true;save();render();show();toast("Entry updated");
    };
  }

  // APK back button
  window.pnlBack=function(){
    if(!pg.hidden){pg.hidden=true;return "moved"}
    if(!ed.hidden){ed.hidden=true;return "moved"}
    if(!cs.hidden){cs.hidden=true;return "moved"}
    if(VIEW!=="report"){go("report");return "moved"}
    return "home";
  };

  if(!window.PnlNative)return; // below: APK only
  var wait={},n=0;
  window.pnlDone=function(id,ok,err){if(err)toast("Fingerprint: "+err);if(wait[id])wait[id](ok);delete wait[id]};
  function finger(){return new Promise(function(res,rej){var id=++n;wait[id]=function(ok){if(ok)res({rawId:new Uint8Array([1,2,3,4]).buffer});else rej(new DOMException("cancel","NotAllowedError"))};PnlNative.postMessage(JSON.stringify({t:"fp",id:id}))})}
  Object.defineProperty(navigator,"credentials",{configurable:true,value:{create:finger,get:finger}});
  pdfSave=async function(blob,name){var r=new FileReader();r.onload=function(){PnlNative.postMessage(JSON.stringify({t:"pdf",name:name,data:r.result.split(",")[1]}))};r.readAsDataURL(blob)};
  document.querySelectorAll('a[href="privacy.html"]').forEach(function(x){x.removeAttribute("target")});
})();
