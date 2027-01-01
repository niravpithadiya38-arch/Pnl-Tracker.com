(function(){
  var css=document.createElement("style");
  css.textContent="#sellPage:not([hidden]){display:flex;flex-direction:column;min-height:calc(100vh - 230px);background:none;border:0}#sellSave{margin-top:auto;border-radius:999px;padding:15px}"+
  "body.home .stat{padding:7px 12px}body.home .stat.big{min-height:0;padding:8px 12px}body.home .stat.big b{margin-top:2px}body.home #tb,body.home #tb2{padding:9px;margin-top:8px!important}#pie3d{width:96px;height:96px;border-radius:50%;transform:rotateX(48deg);box-shadow:0 10px 0 #1d6b40,0 30px 22px rgba(0,0,0,.55)}"+
  "#cs{position:fixed;inset:0;z-index:120;background:rgba(0,0,0,.65);backdrop-filter:blur(5px);display:flex;align-items:flex-end}#cs>div{width:100%;max-width:720px;margin:auto auto 0;background:#232b38;border-radius:26px 26px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom,0px));text-align:center}#cs button{padding:15px;border-radius:16px;background:#2f3949;color:#fff}#cs button.red{background:#4a1d24;color:#fca5a5;border:1px solid #ef4444}";
  document.head.appendChild(css);

  // Home: Profit / Loss pie chart
  var card=document.createElement("div");card.className="card r";card.style.cssText="margin-top:8px;margin-bottom:0;padding:8px 12px";
  $("tb2").parentNode.after(card);
  function pie(){
    var p=0,l=0;T.forEach(function(t){if(t.p>0)p+=t.p;else l-=t.p});
    var w=p+l?Math.round(p/(p+l)*100):0;
    card.innerHTML="<small style='color:var(--mu)'>Profit / Loss</small>"+(p+l?
      "<div style='display:flex;align-items:center;justify-content:space-around;padding:0 0 10px;perspective:600px'><div id='pie3d' style='background:linear-gradient(160deg,rgba(255,255,255,.1),transparent 60%),conic-gradient(#40c474 0 "+w+"%,#e46c6c 0)'></div><div><b class='pos'>Profit "+w+"%</b><br>"+fmt(p)+"<br><b class='neg'>Loss "+(100-w)+"%</b><br>"+fmt(l)+"</div></div>":"<div class='empty'>No closed trades yet</div>");
    card.hidden=VIEW!=="report";
  }
  var base=render;render=function(){base();pie()};pie();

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

  // APK back button
  window.pnlBack=function(){
    if(!cs.hidden){cs.hidden=true;return "moved"}
    if(VIEW!=="report"){go("report");return "moved"}
    return "home";
  };

  if(!window.PnlNative)return; // below: APK only
  var wait={},n=0;
  window.pnlDone=function(id,ok){if(wait[id])wait[id](ok);delete wait[id]};
  function finger(){return new Promise(function(res,rej){var id=++n;wait[id]=function(ok){if(ok)res({rawId:new Uint8Array([1,2,3,4]).buffer});else rej(new DOMException("cancel","NotAllowedError"))};PnlNative.postMessage(JSON.stringify({t:"fp",id:id}))})}
  Object.defineProperty(navigator,"credentials",{configurable:true,value:{create:finger,get:finger}});
  pdfSave=async function(blob,name){var r=new FileReader();r.onload=function(){PnlNative.postMessage(JSON.stringify({t:"pdf",name:name,data:r.result.split(",")[1]}))};r.readAsDataURL(blob)};
  document.querySelectorAll('a[href="privacy.html"]').forEach(function(x){x.removeAttribute("target")});
})();
