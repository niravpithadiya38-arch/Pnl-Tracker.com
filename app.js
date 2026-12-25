try{if(localStorage.getItem("pnl_tmp")==="1"&&!sessionStorage.getItem("pnl_alive")){localStorage.removeItem("pnl_session");localStorage.removeItem("pnl_auth");localStorage.removeItem("pnl_tmp")}sessionStorage.setItem("pnl_alive","1")}catch(e){}
const FB={apiKey:"AIzaSyC8o83aBE8HCJAWfD__JGLuHYAHI6I75AA",projectId:"pnltracker-22"};
const SES=(()=>{try{return localStorage.getItem("pnl_session")||""}catch(e){return ""}})();
const DK=["pnl_journal_v1","pnl_cap","pnl_thm","pnl_cur","pnl_dch","pnl_name","pnl_prof"];
const AUTHK="pnl_auth";
let pushT=null;
const rawget=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const rawset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const LS={k:k=>SES?"u:"+SES+":"+k:k,
  get(k){try{return localStorage.getItem(this.k(k))}catch(e){return null}},
  set(k,v){try{localStorage.setItem(this.k(k),v)}catch(e){}
    if(SES&&DK.includes(k)){try{localStorage.setItem(this.k("pnl_ts"),String(Date.now()))}catch(e){}schedulePush()}},
  del(k){try{localStorage.removeItem(this.k(k))}catch(e){}}};

function getAuth(){try{return JSON.parse(rawget(AUTHK)||"null")}catch(e){return null}}
function forceOut(){
  try{const p="u:"+SES+":",ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));ks.filter(k=>k&&k.indexOf(p)===0).forEach(k=>localStorage.removeItem(k));localStorage.removeItem("pnl_session");localStorage.removeItem(AUTHK)}catch(e){}
  try{location.reload()}catch(e){}
}
async function idTok(){
  const a=getAuth();if(!a)return null;
  if(Date.now()<a.exp-60000)return a.idToken;
  const r=await fetch("https://securetoken.googleapis.com/v1/token?key="+FB.apiKey,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=refresh_token&refresh_token="+encodeURIComponent(a.refreshToken)});
  const j=await r.json();
  if(!r.ok||!j.id_token){
    const ec=(j.error&&j.error.message)||"";
    if(/USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN|TOKEN_EXPIRED/.test(ec))forceOut();
    return null;
  }
  a.idToken=j.id_token;a.refreshToken=j.refresh_token||a.refreshToken;a.exp=Date.now()+(+j.expires_in||3600)*1000;
  rawset(AUTHK,JSON.stringify(a));return a.idToken;
}
const DOC=uid=>"https://firestore.googleapis.com/v1/projects/"+FB.projectId+"/databases/(default)/documents/users/"+uid;
function snap(uid){const o={ts:+(rawget("u:"+uid+":pnl_ts")||0)};DK.forEach(k=>{o[k]=rawget("u:"+uid+":"+k)});return o}
async function pushNow(uid){
  uid=uid||SES;if(!uid)return false;
  try{
    const t=await idTok();if(!t)return false;
    const r=await fetch(DOC(uid)+"?updateMask.fieldPaths=data",{method:"PATCH",headers:{"Authorization":"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify({fields:{data:{stringValue:JSON.stringify(snap(uid))}}})});
    return r.ok;
  }catch(e){return false}
}
function schedulePush(){clearTimeout(pushT);pushT=setTimeout(()=>{pushNow()},1500)}
async function pullCloud(uid,tok){
  const r=await fetch(DOC(uid),{headers:{"Authorization":"Bearer "+tok}});
  if(r.status===404)return null;
  if(!r.ok)throw new Error("PULL_FAILED");
  const j=await r.json();
  const s=j.fields&&j.fields.data&&j.fields.data.stringValue;
  return s?JSON.parse(s):null;
}
function applyCloud(uid,o){
  DK.forEach(k=>{const key="u:"+uid+":"+k;if(o[k]===null||o[k]===undefined)localStorage.removeItem(key);else localStorage.setItem(key,o[k])});
  localStorage.setItem("u:"+uid+":pnl_ts",String(o.ts||0));
}
async function syncNow(){
  if(!SES)return;
  try{
    const t=await idTok();if(!t)return;
    const c=await pullCloud(SES,t);
    const lts=+(rawget("u:"+SES+":pnl_ts")||0),cts=c?(+c.ts||0):0;
    if(c&&cts>lts){applyCloud(SES,c);location.reload()}
    else if(lts>cts){pushNow()}
  }catch(e){}
}
syncNow();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncNow()});
(function setupPWA(){
  if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"||location.hostname==="127.0.0.1")){
    window.addEventListener("load",()=>{navigator.serviceWorker.register("sw.js").catch(()=>{})});
  }
})();

const KEY="pnl_journal_v1";
let CAP=0;let CM=new Date();CM.setDate(1);
try{CAP=+LS.get("pnl_cap")||0}catch(e){}
let T=[];
try{T=JSON.parse(LS.get(KEY)||"[]")}catch(e){T=[]}
const $=id=>document.getElementById(id);
$("d").value=new Date().toLocaleDateString("en-CA");
$("fd").value=new Date().toLocaleDateString("en-CA");
const save=()=>{try{LS.set(KEY,JSON.stringify(T))}catch(e){}};
let CUR="₹",DCH="";try{CUR=LS.get("pnl_cur")||"₹";DCH=LS.get("pnl_dch")||""}catch(e){}
const fmt=n=>(n<0?"-":"")+CUR+Math.abs(n).toLocaleString("en-IN",{maximumFractionDigits:2});
const cls=n=>n>0?"pos":n<0?"neg":"zero";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function scLogo(name){
  const parts=String(name||"").trim().split(/\s+/).filter(Boolean);
  const txt=(parts.slice(0,2).map(p=>p[0]).join("")||"ST").toUpperCase();
  return `<span class="sc-logo" aria-hidden="true">${esc(txt)}</span>`;
}
const SC_TAG_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.4"/></svg>';

document.querySelectorAll("#stkToggle .stk-pill").forEach(btn=>{
  btn.onclick=()=>{
    const side=btn.dataset.side;
    $("t").value=side;
    document.querySelectorAll("#stkToggle .stk-pill").forEach(b=>{
      const on=b===btn;
      b.classList.toggle("on",on);
      b.textContent=b.dataset.side==="L"?(on?"[ Buy ]":"Buy"):(on?"[ Sell ]":"Sell");
    });
  };
});

let SELL_ID=null;
function openSellPage(id){
  const t=T.find(x=>String(x.id)===String(id));
  if(!t)return;
  SELL_ID=t.id;
  $("sellStockTitle").textContent=`${t.s} · Buy ${fmt(Number(t.price)||0)} · Qty ${t.q||0}`;
  $("selld").value=t.sd||new Date().toLocaleDateString("en-CA");
  $("sellp").value=t.sell!=null?t.sell:"";
  $("sellc").value=t.fe!=null?t.fe:"";
  $("selle").textContent="";
  $("sellp").style.borderColor="var(--bd)";
  go("sell");
}

function render(){
  T.sort((a,b)=>a.d.localeCompare(b.d));
  const foTrades=T.filter(t=>t.k!=="S");
  const tot=foTrades.reduce((a,t)=>a+t.p,0);
  let ratioVal=0,ratioText="0%";
  if(CAP>0){
    ratioVal=(tot/CAP)*100;
    ratioText=(ratioVal%1===0?ratioVal.toFixed(0):ratioVal.toFixed(2))+"%";
  }else if(foTrades.length>0){
    const wins=foTrades.filter(t=>t.p>0).length;
    const losses=foTrades.filter(t=>t.p<0).length;
    if(tot>0){ratioVal=Math.round((wins/foTrades.length)*100);ratioText=ratioVal+"%"}
    else if(tot<0){ratioVal=-Math.round((losses/foTrades.length)*100);ratioText=ratioVal+"%"}
  }
  const todayStr=new Date().toLocaleDateString("en-CA");
  const td=foTrades.filter(t=>t.d===todayStr);
  const tdp=td.reduce((s,t)=>s+t.p,0);
  const tdTradesCount=td.reduce((s,t)=>s+(Number(t.q)>0?Number(t.q):1),0);

  $("stats").innerHTML=
    `<div class="stat"><small>Total P&amp;L</small><b class="${cls(tot)}">${fmt(tot)}</b></div>
     <div class="stat"><small>P&amp;L ratio</small><b class="${cls(ratioVal)}">${ratioText}</b></div>
     <div class="stat big"><small>Today’s P&amp;L</small><b class="${cls(tdp)}">${fmt(tdp)}</b></div>
     <div class="stat big"><small>Capital</small><b>${fmt(CAP+tot)}</b></div>
     <div class="stat" style="grid-column:1/-1"><small>Today’s trades</small><b>${tdTradesCount}</b></div>`;

  let c=0;const pts=foTrades.map(t=>c+=t.p);
  if(pts.length>1){
    const mn=Math.min(0,...pts),mx=Math.max(0,...pts),rg=(mx-mn)||1;
    const X=i=>10+i*(380/(pts.length-1)),Y=v=>110-(v-mn)/rg*100;
    $("chart").innerHTML=`<svg viewBox="0 0 400 120"><line x1="0" x2="400" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" opacity=".2" stroke-dasharray="4"/><polyline fill="none" stroke="${pts[pts.length-1]>=0?"#4ade80":"#f87171"}" stroke-width="2.5" points="${pts.map((v,i)=>X(i)+","+Y(v)).join(" ")}"/></svg>`;
  }else{
    $("chart").innerHTML='<div class="empty">Add at least 2 trades to see the chart</div>';
  }

  const sel=$("fd").value||todayStr;const fl=foTrades.filter(t=>t.d===sel);
  $("list").innerHTML=fl.length
    ?[...fl].reverse().map(t=>{
        const feNum=Number(t.fe)||0;
        const pVal=Math.round(t.p*100)/100;
        const sym=(t.s||"")+(t.s2?" / "+t.s2:"");
        return `<div class="row" style="display:block"><div class="rep-head">${scLogo(sym)}<b>${esc(sym)}</b></div><div class="rep-rows"><div class="rep-row"><span class="rep-lbl">Type</span><span>:</span><span class="rep-val">${t.t==="S"?"Sell":"Buy"}</span></div><div class="rep-row"><span class="rep-lbl">Trades</span><span>:</span><span class="rep-val">Qty: ${t.q||1}</span></div>${feNum?`<div class="rep-row"><span class="rep-lbl">Charges</span><span>:</span><span class="rep-val">${fmt(feNum)}</span></div>`:""}<div class="rep-row"><span class="rep-lbl">Profit / Loss</span><span>:</span><span class="rep-val"><b class="${cls(t.p)}">${fmt(pVal)}</b></span></div>${t.n?`<div class="rep-row"><span class="rep-lbl">Notes</span><span>:</span><span class="rep-val">${esc(t.n)}</span></div>`:""}</div></div>`;
      }).join("")
    :'<div class="empty">No F&amp;O trades on this date</div>';

  cal();todayRep();stockRep();
}

$("add").onclick=()=>{
  const tp=$("t").value;
  if(VIEW==="stock"){
    const sym=$("sk").value.trim(),pr=$("pr").value,q=$("q").value,sp=$("sp").value,sdt=$("sdt").value;
    ["sk","pr","q"].forEach(i=>$(i).style.borderColor="var(--bd)");
    if(!sym){$("sk").style.borderColor="var(--r)";return}
    if(pr===""||isNaN(+pr)){$("pr").style.borderColor="var(--r)";return}
    if(q===""||isNaN(+q)){$("q").style.borderColor="var(--r)";return}
    const sellVal=sp===""?null:+sp;
    T.push({id:Date.now(),d:$("d").value,s:sym,s2:"",k:"S",q:+q,price:+pr,sell:sellVal,sd:sdt||"",t:tp,fe:0,n:"",p:sellVal==null?0:(sellVal-+pr)*+q});
    save();
    ["sk","pr","q","sp","sdt"].forEach(i=>$(i).value="");
    render();go("stocks");return;
  }
  const pl=$("pl").value,fe=+$("fe").value||0,sym=$("s").value.trim();
  const fqVal=+$("fq").value,tradeQty=fqVal>0?fqVal:1;
  ["s","pl"].forEach(i=>$(i).style.borderColor="var(--bd)");
  if(!sym){$("s").style.borderColor="var(--r)";return}
  if(pl===""||isNaN(+pl)){$("pl").style.borderColor="var(--r)";return}
  const p=+pl-fe;
  T.push({id:Date.now(),d:$("d").value,s:sym,s2:$("s2").value,k:"F",q:tradeQty,t:tp,fe,n:$("n").value.trim(),p});
  save();
  ["s","s2","fq","pl","n"].forEach(i=>$(i).value="");
  $("fe").value=DCH||"";
  render();go("fo");
};

function cal(){
  const y=CM.getFullYear(),m=CM.getMonth();
  const n=new Date(y,m+1,0).getDate(),s=new Date(y,m,1).getDay(),by={};
  let mt=0;
  T.filter(t=>t.k!=="S").forEach(t=>{
    const p=t.d.split("-");
    if(+p[0]===y&&+p[1]-1===m){by[+p[2]]=(by[+p[2]]||0)+t.p;mt+=t.p}
  });
  const sh=v=>(v<0?"-":"")+Math.abs(Math.round(v)).toLocaleString("en-IN");
  $("cm").innerHTML=CM.toLocaleString("en",{month:"long",year:"numeric"})+` · <span class="${mt>0?"pos":mt<0?"neg":""}">${fmt(mt)}</span>`;
  let h=["S","M","T","W","T","F","S"].map(d=>`<div class="h">${d}</div>`).join("");
  for(let i=0;i<s;i++)h+="<div></div>";
  for(let d=1;d<=n;d++){
    const v=by[d];
    h+=`<div class="${v>0?"w":v<0?"l":""}">${d}${v!==undefined?`<b class="${v>0?"pos":v<0?"neg":""}">${sh(v)}</b>`:""}</div>`;
  }
  $("cal").innerHTML='<div class="cg">'+h+"</div>";
}

function todayRep(){
  const d=new Date().toLocaleDateString("en-CA");
  const dd=x=>x?x.split("-").reverse().join("/"):"";
  const a=T.filter(t=>t.k!=="S"&&t.d===d),s=a.reduce((x,t)=>x+t.p,0);
  $("tr").innerHTML=a.length
    ?`<b>Today’s P&amp;L: <span class="${cls(s)}">${fmt(s)}</span></b>`+[...a].reverse().map(t=>{
        const feNum=Number(t.fe)||0;
        const pVal=Math.round(t.p*100)/100;
        const sym=(t.s||"")+(t.s2?" / "+t.s2:"");
        return `<div class="row" style="display:block"><div class="rep-head">${scLogo(sym)}<b>${esc(sym)}</b></div><div class="rep-rows"><div class="rep-row"><span class="rep-lbl">Date</span><span>:</span><span class="rep-val">${dd(t.d)}</span></div><div class="rep-row"><span class="rep-lbl">Type</span><span>:</span><span class="rep-val">${t.t==="S"?"Sell":"Buy"}</span></div><div class="rep-row"><span class="rep-lbl">Trades</span><span>:</span><span class="rep-val">Qty: ${t.q||1}</span></div>${feNum?`<div class="rep-row"><span class="rep-lbl">Charges</span><span>:</span><span class="rep-val">${fmt(feNum)}</span></div>`:""}<div class="rep-row"><span class="rep-lbl">Profit / Loss</span><span>:</span><span class="rep-val"><b class="${cls(t.p)}">${fmt(pVal)}</b></span></div></div></div>`;
      }).join("")
    :'<div class="empty">No trades today</div>';
}

function stockRep(){
  const a=T.filter(t=>t.k==="S");
  $("sl").innerHTML=a.length
    ?[...a].reverse().map(t=>{
        const dd=x=>{
          if(!x)return "";
          const p=x.split("-");
          if(p.length!==3)return esc(x);
          const mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][(+p[1]||1)-1]||p[1];
          return `${+p[2]} ${mo} ${p[0]}`;
        };
        const isSold=t.sell!=null&&!isNaN(+t.sell);
        const feNum=Number(t.fe)||0;
        const pnlNum=Number(t.p)||0;
        return `<div class="row"><div>
          <div class="sc-top">
            <div class="sc-brand">${scLogo(t.s)}<b class="sc-name">${esc(t.s)}</b></div>
            <span class="sc-tag">${SC_TAG_SVG}</span>
          </div>
          <div class="sc-rows">
            <div class="sc-row"><span class="sc-k">Buy date</span><span class="sc-c">:</span><span class="sc-v">${dd(t.d)||"-"}</span></div>
            <div class="sc-row"><span class="sc-k">Sell date</span><span class="sc-c">:</span><span class="sc-v ${t.sd?"":"mu"}">${t.sd?dd(t.sd):"Not Sold"}</span></div>
            <div class="sc-row"><span class="sc-k">Quantity</span><span class="sc-c">:</span><span class="sc-v">Qty: ${t.q||0}</span></div>
            <div class="sc-row"><span class="sc-k">Buy Price</span><span class="sc-c">:</span><span class="sc-v">${fmt(Number(t.price)||0)}</span></div>
            ${feNum?`<div class="sc-row"><span class="sc-k">Charges</span><span class="sc-c">:</span><span class="sc-v">${fmt(feNum)}</span></div>`:""}
            <div class="sc-row"><span class="sc-k">Sell Price</span><span class="sc-c">:</span><span class="sc-v">${isSold?fmt(+t.sell):`<button type="button" class="sc-pill sb" data-id="${t.id}">+ Add sell</button>`}</span></div>
            <div class="sc-row"><span class="sc-k">Profit / Loss</span><span class="sc-c">:</span><span class="sc-v ${isSold?"":"mu"}">${isSold?`<b class="${cls(pnlNum)}">${fmt(Math.round(pnlNum*100)/100)}</b>`:"Open Position"}</span></div>
          </div>
          ${!isSold?`<button type="button" class="sc-cta sb" data-id="${t.id}">+ Add Sell Details</button>`:""}
        </div></div>`;
      }).join("")
    :'<div class="empty">No stock trades yet</div>';
}

$("tb").onclick=()=>go("trade");
$("fd").onchange=()=>render();
$("bk").onclick=()=>go(VIEW==="sell"?"stocks":["capital","theme","currency","charges","pdfgen","applock"].includes(VIEW)?"settings":"report");
$("sl").onclick=e=>{
  const b=e.target.closest("button");
  if(!b||!b.classList.contains("sb"))return;
  openSellPage(b.dataset.id);
};
$("sellSave").onclick=()=>{
  const sp=$("sellp").value;
  const sdt=$("selld").value;
  const sc=+$("sellc").value||0;
  $("sellp").style.borderColor="var(--bd)";
  $("selle").textContent="";
  if(sp===""||isNaN(+sp)||+sp<=0){
    $("sellp").style.borderColor="var(--r)";
    $("selle").textContent="Enter a valid sell price";
    return;
  }
  const t=T.find(x=>String(x.id)===String(SELL_ID));
  if(!t)return;
  t.sell=+sp;
  t.sd=sdt||new Date().toLocaleDateString("en-CA");
  t.fe=sc;
  t.p=(+sp-(+t.price||0))*(+t.q||0)-sc;
  save();render();SELL_ID=null;go("stocks");
};

$("tb2").onclick=()=>go("stock");
$("n3").onclick=()=>go("stocks");
$("n4").onclick=()=>go("fo");
$("stats").onclick=e=>{if(e.target.closest("#capbox"))go("capital")};
$("cps").onclick=()=>{CAP=+$("cpi").value||0;try{LS.set("pnl_cap",CAP)}catch(e){}render();go("settings")};
$("pm").onclick=()=>{CM.setMonth(CM.getMonth()-1);cal()};
$("nm").onclick=()=>{CM.setMonth(CM.getMonth()+1);cal()};

$("stats").onchange=e=>{
  if(e.target.id==="cap"){
    CAP=+e.target.value||0;
    try{LS.set("pnl_cap",CAP)}catch(x){}
    render();
  }
};

const hv=()=>["calendar","trade","stock","stocks","sell","fo","profile","settings","capital","theme","currency","charges","pdfgen","applock"].includes(location.hash.slice(1))?location.hash.slice(1):"report";
let VIEW=hv();

function show(){
  const isStock=VIEW==="stock";
  const isTradeForm=VIEW==="trade"||isStock;
  document.body.classList.toggle("fo-view",VIEW==="trade");
  const stkT=$("stkToggle");
  if(stkT){
    stkT.hidden=!isStock;
    stkT.style.setProperty("display",isStock?"":"none","important");
  }
  $("fm").classList.toggle("fo-form-card",VIEW==="trade");
  $("fm").classList.toggle("stock-form-plain",isStock);
  $("fm").hidden=!isTradeForm;
  $("ph").hidden=!["trade","stock","stocks","sell","fo","profile","settings","capital","theme","currency","charges","pdfgen","applock"].includes(VIEW);$("bk").hidden=$("ph").hidden;
  $("ph").textContent=VIEW==="sell"?"Add Sell Details":VIEW==="applock"?"App lock":VIEW==="pdfgen"?"Generate PDF":VIEW==="theme"?"Theme":VIEW==="currency"?"Currency":VIEW==="charges"?"Default Charges":VIEW==="capital"?"Starting Capital":VIEW==="profile"?"Profile":VIEW==="settings"?"Settings":(VIEW==="trade"||VIEW==="fo")?"F&O Trade Report":"Stock Report";
  $("list").hidden=VIEW!=="fo";$("fdc").hidden=VIEW!=="fo";
  $("sl").hidden=VIEW!=="stocks";
  $("sellPage").hidden=VIEW!=="sell";
  document.querySelectorAll(".fo").forEach(e=>e.hidden=isStock);
  $("stk").hidden=!isStock;$("ty").hidden=true;$("dt").classList.toggle("full",VIEW==="trade");
  $("prc").hidden=!isStock;
  $("qt").hidden=!isStock;
  $("stk").style.order=isStock?"-6":"0";
  $("sd").hidden=!isStock;$("spc").hidden=!isStock;$("sd").style.order=isStock?"-4":"0";$("spc").style.order=isStock?"-1":"0";
  $("prc").style.order=isStock?"-2":"0";
  $("dt").style.order=isStock?"-5":"0";
  $("qt").style.order=isStock?"-3":"0";$("qt").classList.toggle("full",isStock);$("dt").querySelector("label").textContent=isStock?"Buy date":"Date";
  $("add").style.marginTop=isStock?"28px":"16px";
  document.querySelectorAll(".r").forEach(e=>e.hidden=VIEW!=="report");
  $("v2").hidden=VIEW!=="calendar";$("cpv").hidden=VIEW!=="capital";document.body.classList.toggle("home",VIEW==="report");$("dcp").hidden=VIEW!=="charges";$("thv2").textContent=(THM?THM[0].toUpperCase()+THM.slice(1):"Default")+" ›";$("cuv").textContent=CUR+" ›";$("dcv").textContent=(DCH||"Set")+" ›";if(VIEW==="capital")$("cpi").value=CAP||"";$("pfv").hidden=VIEW!=="profile";$("pgv").hidden=VIEW!=="pdfgen";$("alv").hidden=VIEW!=="applock";if(VIEW==="applock")alRefresh();$("lkv").textContent=(LK.get()?"On":"Off")+" ›";if(VIEW==="pdfgen")pgRefresh();$("stv").hidden=VIEW!=="settings";$("scv").textContent=CAP?fmt(CAP)+" ›":"Set ›";$("cur").value=CUR;$("thm").value=THM;$("dch").value=DCH;
  $("n1").className=VIEW==="report"?"on":"";
  $("n4").className=VIEW==="fo"?"on":"";
  $("n3").className=VIEW==="stocks"?"on":"";
  $("n2").className=VIEW==="calendar"?"on":"";
}

function go(v){VIEW=v;try{location.hash=v}catch(e){}show()}

$("brand").onclick=()=>go("report");
$("n1").onclick=()=>go("report");
$("n2").onclick=()=>go("calendar");
window.onhashchange=()=>{VIEW=hv();show()};
let NAME="";try{NAME=LS.get("pnl_name")||""}catch(e){}
$("pn").value=NAME;
let PROF={};try{PROF=JSON.parse(LS.get("pnl_prof")||"{}")}catch(e){}
["pph","pem","pci","pbr"].forEach(id=>{$(id).value=PROF[id]||"";$(id).onchange=()=>{PROF[id]=$(id).value.trim();try{LS.set("pnl_prof",JSON.stringify(PROF))}catch(e){}saveProfile()}});
function saveProfile(){if(!NAME)return;let all={};try{all=JSON.parse(LS.get("pnl_profiles")||"{}")}catch(e){}all[NAME.toLowerCase()]={name:NAME,prof:PROF};try{LS.set("pnl_profiles",JSON.stringify(all))}catch(e){}}
const AE=(getAuth()||{}).email||"";if(AE){PROF.pem=AE;$("pem").value=AE;$("pem").readOnly=true}
saveProfile();
$("scrow").onclick=()=>go("capital");
$("pf").onclick=()=>go("profile");
let THM="";try{THM=LS.get("pnl_thm")||""}catch(e){}
const applyTheme=()=>{document.documentElement.dataset.theme=THM||"default"};
applyTheme();
$("thm").onchange=()=>{THM=$("thm").value;try{LS.set("pnl_thm",THM)}catch(e){}applyTheme();show()};

$("fe").value=DCH||"";
$("cur").onchange=()=>{CUR=$("cur").value;try{LS.set("pnl_cur",CUR)}catch(e){}render();show()};
$("rdch").onclick=()=>go("charges");
$("dcs").onclick=()=>{DCH=$("dch").value;try{LS.set("pnl_dch",DCH)}catch(e){}$("fe").value=DCH||"";go("settings")};
$("st").onclick=()=>go("settings");
$("clr").onclick=()=>{$("cfm").hidden=false};
$("cno").onclick=()=>{$("cfm").hidden=true};
$("lgo2").onclick=()=>{$("lgm").hidden=false};
$("lgcn").onclick=()=>{$("lgm").hidden=true};
$("lgok").onclick=()=>{$("lgm").hidden=true;doLogout()};
async function doLogout(){
  const uid=SES;
  const ok=await pushNow(uid);
  try{if(window.firebase&&firebase.apps.length)await firebase.auth().signOut()}catch(e){}
  if(ok){try{DK.concat(["pnl_ts"]).forEach(k=>localStorage.removeItem("u:"+uid+":"+k))}catch(e){}}
  try{localStorage.removeItem("pnl_session");localStorage.removeItem(AUTHK)}catch(e){}
  try{location.reload()}catch(e){}
}
$("cyes").onclick=()=>{T=[];save();render();$("cfm").hidden=true};

function md5(bytes){
  const K=new Int32Array(64),S=[7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  for(let i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)|0;
  const n=bytes.length,total=(((n+8)>>6)+1)<<6,buf=new Uint8Array(total);buf.set(bytes);buf[n]=0x80;
  const dv=new DataView(buf.buffer);dv.setUint32(total-8,(n*8)>>>0,true);dv.setUint32(total-4,Math.floor(n/536870912),true);
  let a0=0x67452301,b0=0xefcdab89|0,c0=0x98badcfe|0,d0=0x10325476;
  for(let o=0;o<total;o+=64){
    let A=a0,B=b0,C=c0,D=d0;
    for(let i=0;i<64;i++){
      let F,g;
      if(i<16){F=(B&C)|(~B&D);g=i}else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16}else if(i<48){F=B^C^D;g=(3*i+5)%16}else{F=C^(B|~D);g=(7*i)%16}
      F=(F+A+K[i]+dv.getUint32(o+g*4,true))|0;
      A=D;D=C;C=B;B=(B+((F<<S[i])|(F>>>(32-S[i]))))|0;
    }
    a0=(a0+A)|0;b0=(b0+B)|0;c0=(c0+C)|0;d0=(d0+D)|0;
  }
  const out=new Uint8Array(16),ov=new DataView(out.buffer);ov.setUint32(0,a0>>>0,true);ov.setUint32(4,b0>>>0,true);ov.setUint32(8,c0>>>0,true);ov.setUint32(12,d0>>>0,true);return out;
}
function rc4(key,data){
  const s=new Uint8Array(256);for(let i=0;i<256;i++)s[i]=i;
  let j=0;for(let i=0;i<256;i++){j=(j+s[i]+key[i%key.length])&255;const t=s[i];s[i]=s[j];s[j]=t}
  const out=new Uint8Array(data.length);let a=0,b=0;
  for(let k=0;k<data.length;k++){a=(a+1)&255;b=(b+s[a])&255;const t=s[a];s[a]=s[b];s[b]=t;out[k]=data[k]^s[(s[a]+s[b])&255]}
  return out;
}
function pdfCrypt(pw){
  const PAD=Uint8Array.from([0x28,0xBF,0x4E,0x5E,0x4E,0x75,0x8A,0x41,0x64,0x00,0x4E,0x56,0xFF,0xFA,0x01,0x08,0x2E,0x2E,0x00,0xB6,0xD0,0x68,0x3E,0x80,0x2F,0x0C,0xA9,0xFE,0x64,0x53,0x69,0x7A]);
  const cat=(...a)=>{const n=a.reduce((x,y)=>x+y.length,0),o=new Uint8Array(n);let p=0;a.forEach(y=>{o.set(y,p);p+=y.length});return o};
  const t=Array.from(String(pw)).slice(0,32).map(c=>c.charCodeAt(0)&255);
  const up=cat(Uint8Array.from(t),PAD.subarray(0,32-t.length));
  let h=md5(up);for(let i=0;i<50;i++)h=md5(h);
  const okey=h.subarray(0,16);
  let O=rc4(okey,up);for(let i=1;i<=19;i++)O=rc4(okey.map(b=>b^i),O);
  const P=-4,pb=new Uint8Array(4);new DataView(pb.buffer).setInt32(0,P,true);
  const id=crypto.getRandomValues(new Uint8Array(16));
  let k=md5(cat(up,O,pb,id));for(let i=0;i<50;i++)k=md5(k.subarray(0,16));
  const key=k.subarray(0,16);
  let U=rc4(key,md5(cat(PAD,id)));for(let i=1;i<=19;i++)U=rc4(key.map(b=>b^i),U);
  return {key:key,O:O,U:cat(U,new Uint8Array(16)),P:P,id:id};
}
function objKey(key,n){const kk=new Uint8Array(key.length+5);kk.set(key);kk[16]=n&255;kk[17]=(n>>8)&255;kk[18]=(n>>16)&255;return md5(kk).subarray(0,Math.min(key.length+5,16))}
function buildPdf(title,sub,cols,rows,foot,pw){
  const PW=595,PH=842,M=36,LH=15,TOP=PH-124,BOT=56;
  const escP=s=>String(s).replace(/[\\()]/g,"\\$&").replace(/[^\x20-\x7e]/g,ch=>ch==="£"?"\\243":ch==="€"?"\\200":"?");
  const tw=(s,sz)=>{let w=0;for(const c of String(s))w+=/[0-9]/.test(c)?.556:(c==="."||c===","||c===" ")?.278:c==="-"?.333:.55;return w*sz};
  const CLR={g:"0.09 0.64 0.29 rg",r:"0.86 0.15 0.15 rg",m:"0.45 g"};
  const txt=(s,x,y,sz,bold,clr)=>(clr?CLR[clr]:"0 g")+" BT /"+(bold?"F2":"F1")+" "+sz+" Tf "+x.toFixed(1)+" "+y.toFixed(1)+" Td ("+escP(s)+") Tj ET";
  const rule=(y,g)=>(g||"0.75")+" G 0.6 w "+M+" "+y.toFixed(1)+" m "+(PW-M)+" "+y.toFixed(1)+" l S";
  const pages=[];let cur,y;
  const cell=(c,i,yy,bold,clr)=>{const col=cols[i],s=c==null?"":String(c);return txt(s,col.r?col.x-tw(s,9):col.x,yy,9,bold,clr)};
  const logo=()=>{
    const X0=M,Y0=PH-64,S=30,k=S/192,R=7,c=R*0.5523,x1=X0,y1=Y0,x2=X0+S,y2=Y0+S;
    const px=v=>(X0+v*k).toFixed(2),py=v=>(Y0+(192-v)*k).toFixed(2);
    const bg="0.106 0.125 0.149 rg "+(x1+R)+" "+y1+" m "+(x2-R)+" "+y1+" l "+(x2-R+c)+" "+y1+" "+x2+" "+(y1+R-c)+" "+x2+" "+(y1+R)+" c "+x2+" "+(y2-R)+" l "+x2+" "+(y2-R+c)+" "+(x2-R+c)+" "+y2+" "+(x2-R)+" "+y2+" c "+(x1+R)+" "+y2+" l "+(x1+R-c)+" "+y2+" "+x1+" "+(y2-R+c)+" "+x1+" "+(y2-R)+" c "+x1+" "+(y1+R)+" l "+x1+" "+(y1+R-c)+" "+(x1+R-c)+" "+y1+" "+(x1+R)+" "+y1+" c f";
    const ln="0.29 0.87 0.5 RG "+(14*k).toFixed(2)+" w 1 J 1 j "+px(32)+" "+py(126)+" m "+px(74)+" "+py(84)+" l "+px(108)+" "+py(116)+" l "+px(160)+" "+py(60)+" l S "+px(126)+" "+py(60)+" m "+px(160)+" "+py(60)+" l "+px(160)+" "+py(94)+" l S";
    return bg+"\n"+ln;
  };
  const newPage=()=>{cur=[];pages.push(cur);cur.push(logo());cur.push(txt("PnL Tracker",M+40,PH-46,16,true));cur.push(txt("Track your trades. Grow your capital.",M+40,PH-59,8,false,"m"));cur.push(rule(PH-74,"0.8"));cur.push(txt(title,M,PH-94,14,true));cur.push(txt(sub,M,PH-108,9,false,"m"));
    y=TOP;cols.forEach((c,i)=>cur.push(cell(c.h,i,y,true)));cur.push(rule(y-5,"0.4"));y-=LH+4};
  newPage();
  rows.forEach(r=>{
    if(y<BOT+LH){newPage()}
    r.c.forEach((c,i)=>cur.push(cell(c,i,y,r.b||(r.bc&&r.bc[i]),r.k&&r.k[i])));
    cur.push(rule(y-4));y-=LH;
  });
  if(y<BOT+LH*(foot.length+2))newPage();
  y-=6;foot.forEach(f=>{cur.push(txt(f.l,M,y,10,true));cur.push(txt(f.v,PW-M-tw(f.v,10),y,10,true,f.k));y-=LH+2});
  const np=pages.length;let out="%PDF-1.4\n";const offs=[];const add=s=>{offs.push(out.length);out+=s};
  const enc=pw?pdfCrypt(pw):null;
  const hex=u=>Array.from(u,b=>b.toString(16).padStart(2,"0")).join("");
  const bin=u=>{let s="";for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return s};
  add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  add("2 0 obj\n<< /Type /Pages /Kids ["+pages.map((_,i)=>(5+i*2)+" 0 R").join(" ")+"] /Count "+np+" >>\nendobj\n");
  add("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n");
  add("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n");
  pages.forEach((p,i)=>{
    let content=p.join("\n")+"\n"+txt("Page "+(i+1)+" of "+np,PW-M-tw("Page "+(i+1)+" of "+np,8),28,8,false);
    const cn=6+i*2;
    if(enc)content=bin(rc4(objKey(enc.key,cn),Uint8Array.from(content,c=>c.charCodeAt(0))));
    add((5+i*2)+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+PW+" "+PH+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+cn+" 0 R >>\nendobj\n");
    add(cn+" 0 obj\n<< /Length "+content.length+" >>\nstream\n"+content+"\nendstream\nendobj\n");
  });
  let encObj=0;
  if(enc){encObj=5+np*2;add(encObj+" 0 obj\n<< /Filter /Standard /V 2 /R 3 /Length 128 /P "+enc.P+" /O <"+hex(enc.O)+"> /U <"+hex(enc.U)+"> >>\nendobj\n")}
  const xr=out.length;
  out+="xref\n0 "+(offs.length+1)+"\n0000000000 65535 f \n"+offs.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+(offs.length+1)+" /Root 1 0 R"+(enc?" /Encrypt "+encObj+" 0 R /ID [<"+hex(enc.id)+"><"+hex(enc.id)+">]":"")+" >>\nstartxref\n"+xr+"\n%%EOF";
  return new Blob([Uint8Array.from(out,c=>c.charCodeAt(0))],{type:"application/pdf"});
}
function pdfMoney(n){return (n<0?"-":"")+(CUR==="₹"?"Rs. ":CUR)+Math.abs(n).toLocaleString("en-IN",{maximumFractionDigits:2})}
function pdfDate(x){return x?x.split("-").reverse().join("/"):"-"}
function toast(t){let d=document.getElementById("toast");if(!d){d=document.createElement("div");d.id="toast";d.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:var(--card);color:var(--tx);border:1px solid var(--bd);padding:10px 14px;border-radius:10px;z-index:300;max-width:90%;text-align:center;font-size:13px";document.body.appendChild(d)}d.textContent=t;d.hidden=false;clearTimeout(d._t);d._t=setTimeout(()=>{d.hidden=true},3500)}
async function pdfSave(blob,name){
  const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},3000);
}
function pdfSub(from,to){const d=new Date();return "Period: "+pdfDate(from)+" to "+pdfDate(to)+"   |   Generated on "+d.toLocaleDateString("en-GB")+(NAME?"   |   "+NAME:"")}
function pdfFO(from,to,pw){
  const a=T.filter(t=>t.k!=="S"&&t.d>=from&&t.d<=to).sort((x,y)=>x.d.localeCompare(y.d));
  if(!a.length)return null;
  const cols=[{h:"Date",x:36},{h:"Symbol",x:110},{h:"Trades",x:330,r:1},{h:"Charges",x:430,r:1},{h:"P&L",x:559,r:1}];
  const rows=a.map(t=>({c:[pdfDate(t.d),(t.s||"")+(t.s2?" / "+t.s2:""),t.q||1,t.fe?pdfMoney(t.fe):"-",pdfMoney(Math.round(t.p*100)/100)],k:{4:t.p>0?"g":t.p<0?"r":""}}));
  const tot=a.reduce((s,t)=>s+t.p,0),ch=a.reduce((s,t)=>s+(+t.fe||0),0),wins=a.filter(t=>t.p>0).length;
  const foot=[{l:"Total entries",v:String(a.length)},{l:"Winning entries",v:wins+" of "+a.length},{l:"Total charges",v:pdfMoney(ch)},{l:"Total P&L",v:pdfMoney(Math.round(tot*100)/100),k:tot>0?"g":tot<0?"r":""}];
  return {blob:buildPdf("F&O Trade Report",pdfSub(from,to),cols,rows,foot,pw),name:"FO-Trade-Report-"+from+"_to_"+to+".pdf"};
}
function pdfStock(from,to,pw){
  const a=T.filter(t=>t.k==="S"&&((t.d>=from&&t.d<=to)||(t.sd&&t.sd>=from&&t.sd<=to))).sort((x,y)=>x.d.localeCompare(y.d));
  if(!a.length)return null;
  const cols=[{h:"Date",x:36},{h:"Stock",x:92},{h:"Buy date",x:166},{h:"Buy",x:258},{h:"Sell date",x:316},{h:"Sell",x:408},{h:"Charges",x:490,r:1},{h:"Profit/Loss",x:559,r:1}];
  const rows=a.map(t=>{const sold=t.sell!=null;const ed=t.id>1e11?new Date(t.id).toLocaleDateString("en-GB"):"-";return {c:[ed,String(t.s||"").slice(0,14),pdfDate(t.d),t.price||"-",pdfDate(t.sd),sold?t.sell:"-",t.fe?pdfMoney(t.fe):"-",sold?pdfMoney(Math.round(t.p*100)/100):"-"],k:{7:sold?(t.p>0?"g":t.p<0?"r":""):""}}});
  const sold=a.filter(t=>t.sell!=null),tot=sold.reduce((s,t)=>s+t.p,0),ch=sold.reduce((s,t)=>s+(+t.fe||0),0);
  const foot=[{l:"Total entries",v:String(a.length)},{l:"Sold",v:sold.length+" of "+a.length},{l:"Total charges",v:pdfMoney(ch)},{l:"Total profit/loss",v:pdfMoney(Math.round(tot*100)/100),k:tot>0?"g":tot<0?"r":""}];
  return {blob:buildPdf("Stock Report",pdfSub(from,to),cols,rows,foot,pw),name:"Stock-Report-"+from+"_to_"+to+".pdf"};
}
let PG={k:"fo",r:"month"};
const isoD=d=>d.toLocaleDateString("en-CA");
function pgRange(){
  const n=new Date(),t=isoD(n);
  if(PG.r==="today")return[t,t];
  if(PG.r==="week"){const d=new Date(n);d.setDate(n.getDate()-((n.getDay()+6)%7));return[isoD(d),t]}
  if(PG.r==="month")return[isoD(new Date(n.getFullYear(),n.getMonth(),1)),t];
  if(PG.r==="last")return[isoD(new Date(n.getFullYear(),n.getMonth()-1,1)),isoD(new Date(n.getFullYear(),n.getMonth(),0))];
  if(PG.r==="year")return[isoD(new Date(n.getFullYear(),0,1)),t];
  return[$("pgf").value,$("pgto").value];
}
function pgPick(kind,from,to){
  return kind==="fo"?T.filter(t=>t.k!=="S"&&t.d>=from&&t.d<=to):T.filter(t=>t.k==="S"&&((t.d>=from&&t.d<=to)||(t.sd&&t.sd>=from&&t.sd<=to)));
}
function pgRefresh(){
  document.querySelectorAll("#pgv .tile").forEach(b=>b.classList.toggle("on",b.dataset.k===PG.k));
  document.querySelectorAll("#pgv .chip").forEach(b=>b.classList.toggle("on",b.dataset.r===PG.r));
  $("pgcu").hidden=PG.r!=="custom";
  const r=pgRange(),f=r[0],t=r[1];
  if(PG.r!=="custom"){$("pgf").value=f;$("pgto").value=t}
  if(!f||!t||f>t){$("pgs").textContent="Choose a valid From and To date"}
  else{
    const a=pgPick(PG.k,f,t),base=PG.k==="st"?a.filter(x=>x.sell!=null):a,tot=base.reduce((s,x)=>s+x.p,0);
    $("pgs").innerHTML=a.length?a.length+(a.length===1?" entry":" entries")+" · "+(PG.k==="fo"?"Total P&amp;L ":"Total profit/loss ")+'<b class="'+cls(tot)+'">'+fmt(Math.round(tot*100)/100)+"</b>":"No entries in this period";
  }
  const em=((getAuth()||{}).email||"").toLowerCase();
  $("pgn").textContent=em?"The PDF is locked. Password: your login email ("+em+")":"No login in this preview, so the PDF will not be locked.";
}
async function genPdf(){
  const r=pgRange(),from=r[0],to=r[1];
  if(!from||!to||from>to){toast("Please choose a valid date range");return}
  const pw=((getAuth()||{}).email||"").toLowerCase();
  const out=PG.k==="fo"?pdfFO(from,to,pw):pdfStock(from,to,pw);
  if(!out){toast("No entries found for this period");return}
  pdfSave(out.blob,out.name);
}
$("rpg").onclick=()=>go("pdfgen");
$("pgv").onclick=e=>{
  const b=e.target.closest&&e.target.closest("button");if(!b)return;
  if(b.dataset.k){PG.k=b.dataset.k;pgRefresh()}
  else if(b.dataset.r){if(b.dataset.r==="custom"&&PG.r!=="custom"){const r=pgRange();$("pgf").value=r[0];$("pgto").value=r[1]}PG.r=b.dataset.r;pgRefresh()}
};
$("pgf").onchange=pgRefresh;$("pgto").onchange=pgRefresh;
$("pgd").onclick=()=>genPdf();

const LK={get(){try{return JSON.parse(LS.get("pnl_lock")||"null")}catch(e){return null}},set(o){LS.set("pnl_lock",JSON.stringify(o))},del(){LS.del("pnl_lock")}};
const u8hex=u=>Array.from(u,x=>x.toString(16).padStart(2,"0")).join("");
const u8b64=u=>btoa(String.fromCharCode(...u));
const b64u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function pinHash(pin,salt){
  const data=new TextEncoder().encode(salt+":"+pin);
  try{return u8hex(new Uint8Array(await crypto.subtle.digest("SHA-256",data)))}catch(e){return u8hex(md5(data))}
}
let lkBuf="",lkTries=0,lkUntil=0,lkAt=0,lkBusy=false,LKM="unlock",lkTmp="";
const FPSVG='<svg viewBox="0 0 240 240" width="36" height="36" style="color:var(--ac)" role="img" aria-label="Fingerprint"><path d="M120 26 C158 26 190 36 202 44 L202 114 C202 164 166 198 120 218 C74 198 38 164 38 114 L38 44 C50 36 82 26 120 26 Z" fill="none" stroke="currentColor" stroke-width="16" stroke-linejoin="round"/><g fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"><path d="M96 58 C122 54 152 65 166 86"/><path d="M82 76 C115 64 158 78 172 114"/><path d="M72 98 C98 76 146 82 162 124 C166 136 164 150 156 162"/><path d="M68 118 C82 96 122 86 146 112 C158 126 154 152 136 174"/><path d="M72 138 C86 114 118 102 136 122 C146 134 138 158 116 178"/><path d="M78 156 C94 134 114 116 126 128 C134 136 124 156 98 180"/><path d="M88 170 C102 152 112 134 116 138 C120 142 108 162 86 178"/><path d="M98 176 L110 156"/></g></svg>';
function lkLen(){const l=LK.get();return(LKM==="unlock"||LKM==="old"||LKM==="off")?((l&&l.n)||4):4}
function lkTitle(){return({unlock:"Enter PIN",old:"Enter your current PIN",off:"Enter PIN to turn off lock","new":"Create a new PIN",confirm:"Confirm your PIN"})[LKM]}
function lkBuild(){
  const l=LK.get(),fp=!!(l&&l.fp)&&LKM==="unlock";
  const keys=["1","2","3","4","5","6","7","8","9",fp?"f":"","0","b"];
  $("lkk").innerHTML=keys.map(k=>k===""?'<div></div>':'<button class="kp" data-k="'+k+'">'+(k==="b"?"⌫":k==="f"?FPSVG:k)+'</button>').join("");
}
function lkDots(){const n=lkLen();$("lkd").textContent=Array.from({length:n},(_,i)=>i<lkBuf.length?"●":"○").join(" ")}
function lkMode(m){LKM=m;lkBuf="";lkTmp="";$("lkh").textContent=lkTitle();$("lkm").textContent="";lkBuild();lkDots();$("lkx").textContent=m==="unlock"?"Forgot PIN? Log out":"Cancel";$("lk").hidden=false}
function lkShow(){if(LK.get())lkMode("unlock")}
function lkOpen(){$("lk").hidden=true;lkBuf="";lkTries=0}
async function lkPress(k){
  if(lkBusy)return;
  const l=LK.get();
  if(k==="f"){if(LKM==="unlock")return lkFinger();return}
  const verify=LKM==="unlock"||LKM==="old"||LKM==="off";
  if(verify&&!l)return;
  if(verify&&Date.now()<lkUntil){$("lkm").textContent="Too many tries. Wait "+Math.ceil((lkUntil-Date.now())/1000)+" seconds.";return}
  if(k==="b"){lkBuf=lkBuf.slice(0,-1);lkDots();return}
  const n=lkLen();
  if(lkBuf.length>=n)return;
  lkBuf+=k;lkDots();$("lkm").textContent="";
  if(lkBuf.length<n)return;
  lkBusy=true;
  try{
    if(LKM==="new"){lkTmp=lkBuf;lkBuf="";LKM="confirm";$("lkh").textContent=lkTitle();lkDots();return}
    if(LKM==="confirm"){
      if(lkBuf===lkTmp){
        const old=LK.get(),salt=u8hex(crypto.getRandomValues(new Uint8Array(8)));
        LK.set({h:await pinHash(lkBuf,salt),s:salt,n:4,fp:(old&&old.fp)||"",d:old&&old.d!=null?old.d:60});
        lkOpen();alRefresh();alMsg(old?"PIN changed":"App lock is now ON",true);
      }else{lkBuf="";lkTmp="";LKM="new";$("lkh").textContent=lkTitle();lkDots();$("lkm").textContent="The two PINs did not match. Start again."}
      return;
    }
    const ok=(await pinHash(lkBuf,l.s))===l.h;
    if(ok){
      if(LKM==="unlock"){lkOpen()}
      else if(LKM==="old"){LKM="new";lkBuf="";$("lkh").textContent=lkTitle();lkDots()}
      else if(LKM==="off"){LK.del();lkOpen();alRefresh();alMsg("App lock turned off",true)}
    }else{
      lkTries++;lkBuf="";lkDots();
      if(lkTries>=5){lkUntil=Date.now()+30000;lkTries=0;$("lkm").textContent="Too many wrong tries. Wait 30 seconds."}
      else $("lkm").textContent="Wrong PIN. Try again.";
    }
  }finally{lkBusy=false}
}
async function lkFinger(){
  const l=LK.get();if(!l||!l.fp)return;
  try{
    await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:"public-key",id:b64u8(l.fp),transports:["internal"]}],userVerification:"required",timeout:60000}});
    lkOpen();
  }catch(e){$("lkm").textContent="Fingerprint did not work. Use your PIN."}
}
$("lkk").onclick=e=>{const b=e.target.closest&&e.target.closest("button");if(b&&b.dataset.k)lkPress(b.dataset.k)};
$("lkx").onclick=()=>{if(LKM==="unlock"){try{LS.del("pnl_lock")}catch(e){}$("lkm").textContent="Logging out...";doLogout()}else{lkOpen();alRefresh()}};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){lkAt=Date.now();return}
  const l=LK.get();
  if(l&&lkAt&&$("lk").hidden&&Date.now()-lkAt>=((l.d==null?60:l.d)*1000))lkShow();
});
if(LK.get())lkShow();

function alMsg(t,ok){$("alm").style.color=ok?"var(--g)":"var(--r)";$("alm").textContent=t}
function alRefresh(){
  const l=LK.get();
  $("lkt").checked=!!l;$("lkft").checked=!!(l&&l.fp);$("lkft").disabled=!l;
  ["alr2","alr3","alr4"].forEach(i=>{$(i).style.opacity=l?"1":".4";$(i).style.pointerEvents=l?"auto":"none"});
  const d=l&&l.d!=null?l.d:60;
  $("lka").value=String(d);$("lkad").textContent=(d===0?"Immediately":d===60?"1 minute":"5 minutes")+" ›";
  $("alst").textContent=l?"Your trades are protected. The app asks for your PIN when you open it, or come back to it after the time set above.":"Turn on App lock to protect your trades with a PIN and fingerprint.";
  $("lkv").textContent=(l?"On":"Off")+" ›";
}
$("ral").onclick=()=>go("applock");
let dip=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();dip=e;$("rins").hidden=false});
window.addEventListener("appinstalled",()=>{dip=null;$("rins").hidden=true;toast("App installed")});
$("rins").onclick=async()=>{if(!dip)return;dip.prompt();try{await dip.userChoice}catch(x){}dip=null;$("rins").hidden=true};
$("lkt").onchange=()=>{const on=$("lkt").checked;$("lkt").checked=!on;alMsg("");lkMode(on?"new":"off")};
$("alr3").onclick=()=>{if(LK.get()){alMsg("");lkMode("old")}};
$("lka").onchange=()=>{const l=LK.get();if(!l)return;l.d=+$("lka").value;LK.set(l);alRefresh()};
$("lkft").onchange=async()=>{
  const l=LK.get();if(!l){$("lkft").checked=false;return}
  if(!$("lkft").checked){l.fp="";LK.set(l);alRefresh();alMsg("Fingerprint turned off",true);return}
  try{
    const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:"PnL Tracker"},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:(getAuth()||{}).email||"user",displayName:NAME||"User"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required"},timeout:60000}});
    l.fp=u8b64(new Uint8Array(c.rawId));LK.set(l);alRefresh();alMsg("Fingerprint turned on",true);
  }catch(e){$("lkft").checked=false;alMsg(e&&e.name==="NotAllowedError"?"Fingerprint was cancelled":"Fingerprint is not available here. Make sure a fingerprint is set up in your phone and open the app in Chrome.")}
};

render();
show();
(function(){
  let mode="login";
  const msg=(t,ok)=>{$("am").style.color=ok?"var(--g)":"var(--r)";$("am").textContent=t};
  const errTxt=c=>({EMAIL_EXISTS:"This email is already registered. Please login.",INVALID_LOGIN_CREDENTIALS:"Wrong email or password",INVALID_PASSWORD:"Wrong email or password",EMAIL_NOT_FOUND:"No account found with this email",WEAK_PASSWORD:"Password must be at least 8 characters, with uppercase, lowercase, a number and a special character",INVALID_EMAIL:"Enter a valid email",MISSING_PASSWORD:"Enter your password",TOO_MANY_ATTEMPTS_TRY_LATER:"Too many attempts. Try again later.",USER_DISABLED:"This account is disabled",PASSWORD_DOESNOT_MEET_REQUIREMENTS:"Password must be at least 8 characters, with uppercase, lowercase, a number and a special character"})[(c||"").split(" ")[0]]||"Something went wrong. Check your internet and try again.";
  const call=async(ep,body)=>{
    const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:"+ep+"?key="+FB.apiKey,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const j=await r.json();
    if(!r.ok)throw new Error((j.error&&j.error.message)||"ERR");
    return j;
  };
  const okEmail=e=>/^\S+@\S+\.\S+$/.test(e);
  const pwErr=p=>p.length<8?"Password must be at least 8 characters":!/[a-z]/.test(p)?"Password needs a lowercase letter (a-z)":!/[A-Z]/.test(p)?"Password needs an uppercase letter (A-Z)":!/[0-9]/.test(p)?"Password needs a number (0-9)":!/[\^$*.\[\]{}()?\-"!@#%&\/\\,><':;|_~`+=]/.test(p)?"Password needs a special character, like @ # $ % & !":"";
  async function finishLogin(auth,nm,city){
    const uid=auth.uid,ns=k=>"u:"+uid+":"+k;
    const cloud=await pullCloud(uid,auth.idToken);
    rawset(AUTHK,JSON.stringify(auth));
    if(cloud){
      applyCloud(uid,cloud);
    }else{
      if(!rawget("pnl_legacy_taken")){
        DK.forEach(k=>{if(k!=="pnl_name"&&k!=="pnl_prof"){const v=rawget(k);if(v!==null)rawset(ns(k),v)}});
        rawset("pnl_legacy_taken","1");
      }
      rawset(ns("pnl_name"),nm);
      rawset(ns("pnl_prof"),JSON.stringify({pci:city||""}));
      rawset(ns("pnl_ts"),String(Date.now()));
      await pushNow(uid);
    }
    rawset("pnl_tmp",rawget("pnl_rmp")==="1"?"1":"0");rawset("pnl_session",uid);
    try{location.reload()}catch(e){$("au").hidden=true}
  }
  const setMode=m=>{mode=m;const su=m==="signup";
    $("aw").hidden=true;$("aa").hidden=false;
    $("afs").hidden=!su;$("afc").hidden=!su;$("afg").hidden=su;
    $("asl").hidden=su;$("ass").hidden=!su;
    $("at").textContent=su?"Sign up":"Login";
    $("ah").textContent=su?"Create your account and start tracking.":"Log in to stay on top of your trades.";
    $("ahp").textContent=su?"It takes less than a minute":"Welcome back";
    $("ago").textContent=su?"Create account":"Login";$("ap").placeholder=su?"Password (8+, Aa, 1, @)":"Password";msg("")};
  $("aey").onclick=()=>{const p=$("ap");p.type=p.type==="password"?"text":"password"};
  $("awg").onclick=()=>{rawset("pnl_welcomed","1");setMode("signup")};
  $("awl").onclick=()=>{rawset("pnl_welcomed","1");setMode("login")};
  $("atl").onclick=()=>setMode("login");$("ats").onclick=()=>setMode("signup");
  $("afg").onclick=async()=>{
    const em=$("ae").value.trim().toLowerCase();
    if(!okEmail(em)){msg("Type your email above first");return}
    try{
      await call("sendOobCode",{requestType:"PASSWORD_RESET",email:em});
      rawset("pnl_rst_at",String(Date.now()));
      msg("Password reset email sent (valid for 3 minutes). Check your inbox and spam folder.",true);
    }catch(e){msg(errTxt(e.message))}
  };
  $("ago").onclick=async()=>{
    const em=$("ae").value.trim().toLowerCase(),pw=$("ap").value;
    if(!okEmail(em)){msg("Enter a valid email");return}
    if(mode==="signup"){const pe=pwErr(pw);if(pe){msg(pe);return}}else if(!pw){msg("Enter your password");return}
    const nm=$("an").value.trim();
    if(mode==="signup"&&!nm){msg("Please enter your name");return}
    rawset("pnl_rmp",$("arm").checked?"0":"1");$("ago").disabled=true;msg("Please wait...",true);
    try{
      const j=mode==="signup"?await call("signUp",{email:em,password:pw,returnSecureToken:true}):await call("signInWithPassword",{email:em,password:pw,returnSecureToken:true});
      await finishLogin({uid:j.localId,email:em,idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000},nm||em.split("@")[0],mode==="signup"?$("ac").value.trim():"");
    }catch(e){
      msg(errTxt(e.message));$("ago").disabled=false;
    }
  };
    const GCID="831308303474-90cn96qu91h9ph69jfpelogp4k5gu07j.apps.googleusercontent.com";
  const gRedirect=()=>{let p=location.pathname.replace(/index\.html$/,"");if(!p.endsWith("/"))p+="/";return location.origin+p};
  const rnd=()=>Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,"0")).join("");
  $("agg").onclick=()=>{
    rawset("pnl_rmp",$("arm").checked?"0":"1");$("agg").disabled=true;msg("Opening Google...",true);
    const n=rnd(),st=rnd();
    try{localStorage.setItem("pnl_gs",JSON.stringify({n:n,s:st}))}catch(e){}
    location.href="https://accounts.google.com/o/oauth2/v2/auth?client_id="+encodeURIComponent(GCID)+"&redirect_uri="+encodeURIComponent(gRedirect())+"&response_type=id_token&scope="+encodeURIComponent("openid email profile")+"&nonce="+n+"&state="+st+"&prompt=select_account";
  };
  function delKeys(p){const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i));ks.filter(k=>k&&k.indexOf(p)===0).forEach(k=>localStorage.removeItem(k))}
  async function wipeAccount(uid,tok){
    try{await fetch(DOC(uid),{method:"DELETE",headers:{"Authorization":"Bearer "+tok}})}catch(e){}
    const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:delete?key="+FB.apiKey,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken:tok})});
    if(!r.ok){let j={};try{j=await r.json()}catch(e){}throw new Error((j.error&&j.error.message)||"ERR")}
    try{delKeys("u:"+uid+":");localStorage.removeItem("pnl_session");localStorage.removeItem(AUTHK)}catch(e){}
    try{location.reload()}catch(e){}
  }
  const prov=a=>{try{const p=JSON.parse(atob(a.idToken.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));return (p.firebase&&p.firebase.sign_in_provider)||"password"}catch(e){return "password"}};
  $("dla").onclick=()=>{const a=getAuth();$("dle").textContent="";$("dlp").value="";const g=!!a&&prov(a)==="google.com";$("dlpw").hidden=!a||g;$("dlg").hidden=!g;$("dly").disabled=false;$("dlm").hidden=false};
  $("dlc").onclick=()=>{$("dlm").hidden=true};
  $("dly").onclick=async()=>{
    const a=getAuth(),e=$("dle");e.style.color="var(--r)";e.textContent="";
    if(!a){try{delKeys("u:"+SES+":")}catch(x){}try{location.reload()}catch(x){}return}
    if(prov(a)==="google.com"){try{localStorage.setItem("pnl_del","1")}catch(x){}$("dlm").hidden=true;$("agg").onclick();return}
    const pw=$("dlp").value;if(!pw){e.textContent="Enter your password";return}
    $("dly").disabled=true;e.style.color="var(--mu)";e.textContent="Deleting...";
    try{
      const j=await call("signInWithPassword",{email:a.email,password:pw,returnSecureToken:true});
      if(j.localId!==SES)throw new Error("MISMATCH");
      await wipeAccount(j.localId,j.idToken);
    }catch(x){e.style.color="var(--r)";e.textContent=errTxt(x.message);$("dly").disabled=false}
  };
  (function resetFlow(){
    const qp=new URLSearchParams(location.search),code=qp.get("oobCode");
    if(qp.get("mode")!=="resetPassword"||!code)return;
    const rp=$("rp"),rm=(t,ok)=>{$("rpm").style.color=ok?"var(--g)":"var(--r)";$("rpm").textContent=t};
    rp.hidden=false;
    $("rpey1").onclick=()=>{const i=$("rpw");i.type=i.type==="password"?"text":"password"};
    $("rpey2").onclick=()=>{const i=$("rpw2");i.type=i.type==="password"?"text":"password"};
    $("rpb").onclick=()=>{try{history.replaceState(null,"",location.pathname)}catch(e){}rp.hidden=true;$("au").hidden=false;setMode("login")};
    let email="",expired=false,tmrId=null;
    const sentAt=+(rawget("pnl_rst_at")||0);
    const limitMs=3*60*1000;
    const expireLink=()=>{
      expired=true;
      if(tmrId)clearInterval(tmrId);
      $("rptmr").style.color="#fca5a5";
      $("rptmr").textContent="Link expired (3-minute limit)";
      rm("This reset link has expired (3-minute limit). Please request a new one.",false);
      $("rps").disabled=true;
    };
    const tick=()=>{
      if(!sentAt){$("rptmr").textContent="Valid for 3 minutes";return}
      const rem=limitMs-(Date.now()-sentAt);
      if(rem<=0){expireLink();return}
      const sec=Math.ceil(rem/1000);
      const m=Math.floor(sec/60),s=sec%60;
      $("rptmr").textContent="Link expires in "+m+":"+String(s).padStart(2,"0");
    };
    tick();
    if(sentAt)tmrId=setInterval(tick,1000);
    const bad=c=>({EXPIRED_OOB_CODE:"This link has expired. Please ask for a new one.",INVALID_OOB_CODE:"This link is invalid or was already used. Please ask for a new one."})[(c||"").split(" ")[0]]||errTxt(c);
    call("resetPassword",{oobCode:code}).then(j=>{email=j.email||"";$("rpe").textContent=email?"for "+email:"";if(!expired)$("rps").disabled=false}).catch(e=>{rm(bad(e.message));$("rps").disabled=true});
    $("rps").onclick=async()=>{
      if(expired||(sentAt&&Date.now()-sentAt>=limitMs)){expireLink();return}
      const pw=$("rpw").value,pw2=$("rpw2").value;
      const pe=pwErr(pw);if(pe){rm(pe);return}
      if(pw!==pw2){rm("Passwords do not match");return}
      $("rps").disabled=true;rm("Please wait...",true);
      try{
        await call("resetPassword",{oobCode:code,newPassword:pw});
        if(tmrId)clearInterval(tmrId);
        try{localStorage.removeItem("pnl_rst_at")}catch(e){}
        rm("Successful, your new password is generated",true);
        setTimeout(()=>{
          try{history.replaceState(null,"",location.pathname)}catch(e){}
          rp.hidden=true;$("au").hidden=false;if(email)$("ae").value=email;setMode("login");msg("Successful, your new password is generated. Please login.",true);
        },1500);
      }catch(e){rm(bad(e.message));$("rps").disabled=false}
    };
  })();
  setMode("login");
  if(!SES){$("au").hidden=false;if(!rawget("pnl_welcomed")){$("aw").hidden=false;$("aa").hidden=true}}
  (async function googleReturn(){
    const h=location.hash;
    if(h.indexOf("id_token=")<0&&h.indexOf("error=")<0)return;
    const p=new URLSearchParams(h.slice(1));
    try{history.replaceState(null,"",location.pathname+location.search)}catch(e){}
    $("au").hidden=false;$("aw").hidden=true;$("aa").hidden=false;
    let gs=null;try{gs=JSON.parse(localStorage.getItem("pnl_gs")||"null")}catch(e){}
    try{localStorage.removeItem("pnl_gs")}catch(e){}
    const idt=p.get("id_token");
    if(!idt||!gs||p.get("state")!==gs.s){msg("Google sign-in failed ("+(p.get("error")||"please try again")+").");return}
    msg("Signing in with Google...",true);
    const idp=async extra=>{
      const r=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key="+FB.apiKey,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({postBody:"id_token="+idt+"&providerId=google.com"+extra,requestUri:gRedirect(),returnIdpCredential:true,returnSecureToken:true})});
      const j=await r.json();
      if(!r.ok)throw new Error((j.error&&j.error.message)||"ERR");
      return j;
    };
    try{
      let j;
      try{j=await idp("")}catch(e1){j=await idp("&nonce="+encodeURIComponent(gs.n))}
      if(rawget("pnl_del")){try{localStorage.removeItem("pnl_del")}catch(e){}msg("Deleting account...",true);await wipeAccount(j.localId,j.idToken);return}
      await finishLogin({uid:j.localId,email:j.email||"",idToken:j.idToken,refreshToken:j.refreshToken,exp:Date.now()+(+j.expiresIn||3600)*1000},j.displayName||j.fullName||(j.email||"").split("@")[0],"");
    }catch(e){
      msg("Google sign-in failed ("+(e&&e.message?e.message:"error")+").");
    }
  })();
})();
(function(){const sp=$("sp");const h=new Date().getHours();$("spg").textContent=(h>=5&&h<12?"Good morning":h>=12&&h<18?"Good afternoon":"Good night")+(NAME?", "+NAME:"");const hide=()=>{sp.style.opacity="0";setTimeout(()=>{sp.hidden=true},400)};sp.onclick=hide;setTimeout(hide,2000)})();
window.__appReady=true;
