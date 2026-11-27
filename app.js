"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const CAT={
 video:{models:[["v-rapido","Vídeo Rápido",6],["v-cinema","Vídeo Cinema",14],["v-anim","Animação",9]],ratios:["16:9","9:16","1:1","4:3"],res:["480p","720p","1080p"],durs:["4","6","8","10"]},
 image:{models:[["i-foto","Fotorrealista",3],["i-arte","Ilustrada",2]],ratios:["1:1","16:9","9:16","4:5","3:2"],res:["1K","2K","4K"],durs:[]}
};
const SKILLS={video:[["Produto girando","Câmera orbitando lentamente um produto sobre fundo de estúdio, luz suave e reflexos nítidos."],["Anúncio de 6 s","Vídeo de marketing dinâmico, cortes rápidos, cores vibrantes, espaço livre para o logotipo."],["Paisagem ao amanhecer","Plano aberto de montanhas ao amanhecer, névoa se movendo, câmera avançando devagar."]],
 image:[["Foto de produto","Fotografia de produto em fundo neutro, iluminação de estúdio, sombras suaves, alta nitidez."],["Pôster","Pôster com tipografia grande, composição centralizada e paleta limitada."],["Post para redes","Imagem quadrada para rede social, cores quentes, sujeito em primeiro plano."]]};
const WH={"16:9":[16,9],"9:16":[9,16],"1:1":[1,1],"4:3":[4,3],"4:5":[4,5],"3:2":[3,2]};
const LBL={PENDING:"Aguardando",QUEUED:"Na fila",RUNNING:"Gerando",SUCCESS:"Concluído",FAILED:"Falhou"};
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let S=store.get("fluxo",{nodes:[],edges:[],view:{x:80,y:60,k:1}}),mode="video",timers={},els={};
const save=()=>store.set("fluxo",{...S,nodes:S.nodes.map(n=>({...n,url:n.url&&n.url.length>300000?undefined:n.url}))});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);

/* ---------- visão (pan/zoom) ---------- */
function applyView(){const v=S.view;$("#world").style.transform=`translate(${v.x}px,${v.y}px) scale(${v.k})`;const g=24*v.k;$("#stage").style.backgroundSize=g+"px "+g+"px";$("#stage").style.backgroundPosition=v.x+"px "+v.y+"px"}
const stage=$("#stage");let pan=null;
stage.addEventListener("pointerdown",e=>{if(e.target.closest(".node"))return;pan={x:e.clientX-S.view.x,y:e.clientY-S.view.y};stage.classList.add("pan");stage.setPointerCapture(e.pointerId)});
stage.addEventListener("pointermove",e=>{if(!pan)return;S.view.x=e.clientX-pan.x;S.view.y=e.clientY-pan.y;applyView()});
stage.addEventListener("pointerup",()=>{if(pan){pan=null;stage.classList.remove("pan");save()}});
stage.addEventListener("wheel",e=>{e.preventDefault();const v=S.view,r=stage.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,k=Math.min(2,Math.max(.25,v.k*(e.deltaY<0?1.1:.9)));v.x=px-(px-v.x)*k/v.k;v.y=py-(py-v.y)*k/v.k;v.k=k;applyView();save()},{passive:false});

/* ---------- nós ---------- */
function body(n){
 if(n.type==="prompt")return`<p>${esc(n.text)}</p><div class="meta"><span>${esc(n.meta||"")}</span></div>`;
 const run=["PENDING","QUEUED","RUNNING"].includes(n.status);
 const media=n.url?(/^data:image/.test(n.url)||n.type==="image"?`<img src="${esc(n.url)}" alt="Resultado gerado">`:`<video src="${esc(n.url)}" controls muted loop playsinline></video>`):`<span>${LBL[n.status]}…</span>`;
 return`<div class="thumb" style="${n.url?"":"aspect-ratio:"+(n.params.ratio||"16:9").replace(":","/")}">${media}${run?`<div class="bar" style="width:${n.progress||0}%"></div>`:""}</div>
 <div class="meta"><span class="st-${n.status}">${LBL[n.status]}${run&&n.progress?" "+n.progress+"%":""}</span><span>${n.cost} cr.</span></div>${n.error?`<div class="meta st-FAILED">${esc(n.error)}</div>`:""}
 <div class="acts">${n.status==="SUCCESS"?`<a download="fluxo-${n.id}.${/^data:image/.test(n.url||"")||n.type==="image"?"jpg":"mp4"}" href="${esc(n.url)}">Baixar</a>`:""}<button data-a="reuse">Reusar</button></div>`;
}
function render(){
 $("#hint").hidden=S.nodes.length>0;
 S.nodes.forEach(n=>{
  let el=els[n.id];
  if(!el){el=els[n.id]=document.createElement("div");el.className="node";el.dataset.id=n.id;el.innerHTML=`<div class="nh"><span></span><button data-a="del" aria-label="Excluir">×</button></div><div class="nb"></div>`;$("#nodes").append(el)}
  el.style.left=n.x+"px";el.style.top=n.y+"px";
  const sig=n.status+"|"+n.progress+"|"+(n.url||"").length+"|"+n.error;
  if(el._sig!==sig){el._sig=sig;el.querySelector("span").textContent={prompt:"Descrição",video:"Vídeo",image:"Imagem"}[n.type];el.querySelector(".nb").innerHTML=body(n)}
 });
 Object.keys(els).forEach(id=>{if(!S.nodes.find(n=>n.id===id)){els[id].remove();delete els[id]}});
 edges();
}
function edges(){
 $("#edges").innerHTML=S.edges.map(([a,b])=>{const A=els[a],B=els[b];if(!A||!B)return"";const x1=A.offsetLeft+A.offsetWidth,y1=A.offsetTop+28,x2=B.offsetLeft,y2=B.offsetTop+28,dx=Math.max(40,(x2-x1)/2);return`<path d="M${x1},${y1} C${x1+dx},${y1} ${x2-dx},${y2} ${x2},${y2}"/>`}).join("");
}
let drag=null;
$("#nodes").addEventListener("pointerdown",e=>{const h=e.target.closest(".nh");if(!h||e.target.closest("button"))return;const el=h.parentElement,n=S.nodes.find(x=>x.id===el.dataset.id);drag={n,ox:e.clientX/S.view.k-n.x,oy:e.clientY/S.view.k-n.y};h.setPointerCapture(e.pointerId)});
$("#nodes").addEventListener("pointermove",e=>{if(!drag)return;drag.n.x=e.clientX/S.view.k-drag.ox;drag.n.y=e.clientY/S.view.k-drag.oy;const el=els[drag.n.id];el.style.left=drag.n.x+"px";el.style.top=drag.n.y+"px";edges()});
$("#nodes").addEventListener("pointerup",()=>{if(drag){drag=null;save()}});
$("#nodes").addEventListener("click",e=>{
 const b=e.target.closest("[data-a]");if(!b)return;const n=S.nodes.find(x=>x.id===b.closest(".node").dataset.id);if(!n)return;
 if(b.dataset.a==="del"){clearInterval(timers[n.id]);S.nodes=S.nodes.filter(x=>x!==n);S.edges=S.edges.filter(([a,c])=>a!==n.id&&c!==n.id)}
 if(b.dataset.a==="reuse"){const p=S.nodes.find(x=>S.edges.some(([a,c])=>c===n.id&&a===x.id));$("#prompt").value=p?p.text:"";$("#prompt").focus()}
 save();render();
});

/* ---------- formulário e custo ---------- */
const opt=(a,s)=>a.map(x=>`<option${x===s?" selected":""}>${x}</option>`).join("");
function form(){
 const C=CAT[mode];
 $("#model").innerHTML=C.models.map(m=>`<option value="${m[0]}">${m[1]}</option>`).join("");
 $("#ratio").innerHTML=opt(C.ratios);$("#res").innerHTML=opt(C.res,C.res[1]);
 $("#dur").hidden=!C.durs.length;$("#dur").innerHTML=opt(C.durs,"6");
 $("#tv").setAttribute("aria-selected",mode==="video");$("#ti").setAttribute("aria-selected",mode==="image");
 $("#skillList").innerHTML=SKILLS[mode].map((s,i)=>`<button type="button" data-i="${i}">${s[0]}<small>${esc(s[1].slice(0,60))}…</small></button>`).join("");fee();
}
function fee(){
 const base=CAT[mode].models.find(m=>m[0]===$("#model").value)[2],rm={"480p":.7,"720p":1,"1080p":1.8,"1K":1,"2K":1.6,"4K":2.6}[$("#res").value]||1,d=mode==="video"?(+$("#dur").value||6)/6:1;
 const c=Math.max(1,Math.round(base*rm*d));$("#fee").textContent=c+" créditos";return c;
}
$("#tv").onclick=()=>{mode="video";form()};$("#ti").onclick=()=>{mode="image";form()};
["#model","#res","#dur"].forEach(s=>$(s).onchange=fee);
$("#bSkills").onclick=()=>{$("#skills").hidden=!$("#skills").hidden};
$("#skillList").onclick=e=>{const b=e.target.closest("button");if(!b)return;$("#prompt").value=SKILLS[mode][b.dataset.i][1];$("#skills").hidden=true;$("#prompt").focus()};
$("#bFit").onclick=()=>{if(!S.nodes.length){S.view={x:80,y:60,k:1};applyView();return}const xs=S.nodes.map(n=>n.x),ys=S.nodes.map(n=>n.y),r=stage.getBoundingClientRect(),w=Math.max(...xs)+280-Math.min(...xs),h=Math.max(...ys)+320-Math.min(...ys),k=Math.min(1,(r.width-60)/w,(r.height-260)/h);S.view={k,x:30-Math.min(...xs)*k,y:30-Math.min(...ys)*k};applyView();save()};
$("#bClear").onclick=()=>{if(S.nodes.length&&confirm("Remover todos os itens do canvas?")){Object.values(timers).forEach(clearInterval);S={nodes:[],edges:[],view:S.view};save();render()}};

/* ---------- geração ---------- */
function preview(n){
 const [w,h]=WH[n.params.ratio]||[16,9],W=480,H=Math.round(W*h/w),c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");let s=n.seed||1;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 const hue=Math.floor(r()*360),gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,`hsl(${hue} 70% 28%)`);gr.addColorStop(1,`hsl(${(hue+70)%360} 75% 58%)`);g.fillStyle=gr;g.fillRect(0,0,W,H);
 for(let i=0;i<7;i++){g.globalAlpha=.2+r()*.25;g.fillStyle=`hsl(${(hue+r()*120)%360} 80% ${50+r()*30}%)`;g.beginPath();g.arc(r()*W,r()*H,20+r()*H/2.2,0,7);g.fill()}
 g.globalAlpha=1;g.fillStyle="rgba(0,0,0,.5)";g.fillRect(0,H-30,W,30);g.fillStyle="#fff";g.font="12px system-ui";g.fillText("Prévia simulada",10,H-11);return c.toDataURL("image/jpeg",.8);
}
function watch(n){
 clearInterval(timers[n.id]);
 timers[n.id]=setInterval(async()=>{
  try{
   if(n.sim){const el=(Date.now()-n.created)/1e3,d=n.type==="video"?9:4;
    if(el<1)n.status="QUEUED";else if(el<d){n.status="RUNNING";n.progress=Math.min(95,Math.round(el/d*100))}
    else{n.status="SUCCESS";n.progress=100;n.url=preview(n)}}
   else{const r=await fetch("/api/generate?taskId="+encodeURIComponent(n.taskId));const j=await r.json();if(!r.ok)throw new Error(j.error||"Erro "+r.status);Object.assign(n,{status:j.status,progress:j.progress??n.progress,url:j.url||n.url,error:j.error})}
  }catch(e){n.status="FAILED";n.error=e.message}
  if(["SUCCESS","FAILED"].includes(n.status)){clearInterval(timers[n.id]);save()}render();
 },1000);
}
$("#composer").addEventListener("submit",async e=>{
 e.preventDefault();const text=$("#prompt").value.trim();if(!text){$("#prompt").focus();return}
 const v=S.view,st=stage.getBoundingClientRect(),cx=(st.width/2-v.x)/v.k-290,cy=(st.height/2-v.y)/v.k-210+(S.nodes.length%6)*28;
 const params={ratio:$("#ratio").value,res:$("#res").value,duration:mode==="video"?$("#dur").value:undefined};
 const p={id:uid(),type:"prompt",x:cx,y:cy,text,meta:`${$("#model").selectedOptions[0].text} · ${params.ratio}${params.duration?" · "+params.duration+" s":""}`};
 const r={id:uid(),type:mode,x:cx+320,y:cy,status:"QUEUED",progress:0,params,seed:Math.floor(Math.random()*1e9),cost:fee(),created:Date.now()};
 S.nodes.push(p,r);S.edges.push([p.id,r.id]);render();$("#go").disabled=true;
 try{
  const res=await fetch("/api/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,model:$("#model").value,prompt:text,aspectRatio:params.ratio,resolution:params.res,duration:params.duration,seed:r.seed})});
  if(res.status===501||res.status===404)r.sim=true;
  else{const j=await res.json();if(!res.ok)throw new Error(j.error||"Erro "+res.status);r.taskId=String(j.taskId||j.id)}
 }catch(err){if(err instanceof TypeError)r.sim=true;else{r.status="FAILED";r.error=err.message}}
 $("#go").disabled=false;if(r.status!=="FAILED")watch(r);save();render();$("#prompt").value="";
});
$("#prompt").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("#composer").requestSubmit()}});

/* ---------- início ---------- */
S.nodes.forEach(n=>{if(["QUEUED","RUNNING","PENDING"].includes(n.status))(n.sim||n.taskId)?watch(n):(n.status="FAILED",n.error="Interrompida ao recarregar.")});
form();applyView();render();
