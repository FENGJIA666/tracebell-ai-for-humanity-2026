"use strict";
const $=id=>document.getElementById(id), pad=$("pad"), ink=pad.getContext("2d");
const original=["Please repeat that.","I’m ready.","I need a break."];
let groups=Trace.defaults(), phrases=original.slice(), custom=[false,false,false];
let mode=null, drafts=[], pick=null, active=null, line=[], demo=0;
const denied={
  small:"Try one clear, longer stroke.",
  far:"I don’t know this sign yet.",
  close:"Two cards look too similar."
};
function glyph(v,large=false) {
  const scale=large?Math.min(210,102/(Math.max(...v.map(p=>p[1]))-Math.min(...v.map(p=>p[1]))||.001)):40, cx=large?140:32, cy=large?69:32;
  const dots=v.map(([x,y])=>[cx+x*scale,cy+y*scale]);
  const [x,y]=dots[0], [u,w]=dots.at(-1);
  const stroke=large?"#ce5737":"currentColor";
  return '<polyline points="'+dots.map(p=>p.join(",")).join(" ")+'" stroke="'+stroke+'" stroke-width="'+(large?9:4.5)+'" '+(large?'stroke-dasharray="2 16"':'')+'/>'+
   '<circle cx="'+x+'" cy="'+y+'" r="'+(large?12:5.2)+'" stroke="none" fill="'+stroke+'"/>'+
   '<circle cx="'+u+'" cy="'+w+'" r="'+(large?9:3.5)+'" fill="#fffdf8" stroke-width="'+(large?4:2)+'" stroke="'+stroke+'"/>';
}
function thumb(v) {
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 64 64");svg.setAttribute("aria-hidden","true");svg.classList.add("depict");
  svg.innerHTML=glyph(v);
  return svg;
}
function cards() {
  $("cards").replaceChildren();
  phrases.forEach((name,i)=>{
    const box=document.createElement("div");box.className="card t"+i;
    const choose=document.createElement("button");choose.className="select";
    choose.setAttribute("aria-label","Preview card "+(i+1)+", "+name);
    const cap=document.createElement("span");cap.className="caption";
    const tag=document.createElement("small");
    tag.textContent="0"+(i+1)+"  ·  "+(custom[i]?"Taught": ["Arch","Check","Down"][i]);
    cap.append(tag,name);choose.append(thumb(groups[i][1]),cap);
    choose.onclick=()=>{ resetPad(); select(i,"Chosen directly"); };
    const teach=document.createElement("button");teach.className="teach";
    teach.setAttribute("aria-label","Teach sign "+(i+1)+", "+name);
    teach.innerHTML='<svg><use href="#pen"/></svg>Teach';
    teach.onclick=()=>start(i);
    box.append(choose,teach);$("cards").append(box);
  });
  $("reset").disabled=!custom.some(Boolean);
}
function select(i,label) {
  pick=i;$("status").textContent=label;
  $("message").textContent=phrases[i];$("show").disabled=false;$("clear").disabled=false;
  [...$("cards").children].forEach((e,j)=>e.classList.toggle("selected",j===i));
  $("guide").hidden=true;
  if(!line.length) sketch(groups[i][1]);
  if(matchMedia("(max-width:800px)").matches) $("result").scrollIntoView({block:"nearest"});
}
function say(status,message) {
  $("status").textContent=status;$("message").textContent=message;
}
function resetPad() {
  line=[];active=null;pick=null; paint();
  $("guide").hidden=mode!==null;$("teachTip").hidden=mode===null;
  $("ghost").innerHTML=glyph(groups[demo][1],true);
  $("clear").disabled=true;$("show").disabled=true;
  $("scores").replaceChildren();
  $("feedback").textContent="Draw a sign to compare it with the examples for each message.";
  for (const e of $("cards").children)e.classList.remove("selected");
  say("Preview","Your message will appear here");
}
function paint(){
  const dpr=window.devicePixelRatio||1,w=pad.clientWidth,h=pad.clientHeight;
  if(pad.width!==Math.round(w*dpr)||pad.height!==Math.round(h*dpr)){
    pad.width=Math.round(w*dpr);pad.height=Math.round(h*dpr);
  }
  ink.setTransform(dpr,0,0,dpr,0,0);ink.clearRect(0,0,w,h);
  if(!line.length) return;
  ink.lineWidth=9;ink.lineCap="round";ink.lineJoin="round";ink.strokeStyle="#184b48";
  ink.beginPath();
  for (const [x,y] of line) ink.lineTo(x*w,y*h);
  ink.stroke();ink.fillStyle="#f16a41";
  ink.beginPath();ink.arc(line[0][0]*w,line[0][1]*h,8,0,Math.PI*2);ink.fill();
}
function sketch(v) {
  const w=pad.clientWidth,h=pad.clientHeight;
  const scale=Math.min(w*.64,h*.59);
  line=v.map(([x,y])=>[.5+x*scale/w,.5+y*scale/h]);paint();
}
new ResizeObserver(paint).observe(pad);
function point(e) {
  const b=pad.getBoundingClientRect();
  return [(e.clientX-b.x)/b.width,(e.clientY-b.y)/b.height];
}
function compare(v,example=false){
  const result=Trace.rank(v,groups);
  $("scores").replaceChildren();
  for(const {index,cost} of result.scores){
    const cell=document.createElement("span");cell.className="t"+index;
    cell.textContent=phrases[index]+"  "+cost.toFixed(3);$("scores").append(cell);
  }
  $("feedback").textContent=(example?"Sample · ":"")+(result.reason==="match"?"One sign is close enough and clearly ahead.":denied[result.reason]);
  if(result.reason==="match") select(result.index,example?"Sample match":"Suggested card");
  else say("No guess",denied[result.reason]);
}
pad.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||active!==null||drafts.length===3)return;
  e.preventDefault();resetPad();pad.setPointerCapture(e.pointerId);active=e.pointerId;
  $("guide").hidden=$("teachTip").hidden=true;
  say(mode===null?"Drawing":"Teaching","Lift to finish your stroke.");
  line=[point(e)];paint();
};
pad.onpointermove=e=>{
  if(e.pointerId!==active)return;
  line.push(point(e));paint();
};
pad.onpointerup=e=>{
  if(e.pointerId!==active)return;
  active=null;line.push(point(e));paint();$("clear").disabled=false;
  const v=Trace.encode(line.map(([x,y])=>[x*pad.clientWidth,y*pad.clientHeight]));
  if(mode===null)compare(v);
  else {
    if(v) drafts.push(v);
    train(v?null:denied.small);
  }
};
pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(e.pointerId!==active)return;
  resetPad();if(mode!==null)train();
};
function start(i){
  mode=i;drafts=[];$("shelf").hidden=true;
  $("teach").hidden=false;$("teach").className="t"+i;
  $("reset").disabled=true;
  $("phrase").value=phrases[i];$("teachTitle").textContent="Teach sign 0"+(i+1);
  $("sample").hidden=$("show").hidden=$("clear").hidden=true;
  train();$("teachTitle").focus({preventScroll:true});
  $("board").scrollIntoView({block:"nearest"});
}
function candidate() {return groups.map((set,i)=>i===mode?drafts:set);}
function train(err=null) {
  resetPad();
  const n=drafts.length;
  $("dots").replaceChildren();
  for(let i=0;i<3;i++){
    if(drafts[i])$("dots").append(thumb(drafts[i]));
    else {const cell=document.createElement("span");cell.textContent=i+1;$("dots").append(cell);}
  }
  $("undo").disabled=!n;
  $("padTitle").textContent=n===3?"Examples complete":"Draw example "+(n+1)+" of 3";
  const validation=Trace.validate(candidate());
  const clean=$("phrase").value.trim();
  const badName=!clean||phrases.some((p,i)=>i!==mode&&p.toLowerCase()===clean.toLowerCase());
  const trouble={uneven:"Examples differ. Undo and repeat the same shape.",conflict:"Too close to another sign. Undo and try a different shape."};
  $("save").disabled=validation!=="ok"||badName;
  if(n===3){
    $("teachTip").hidden=true;sketch(drafts[2]);
    if(matchMedia("(max-width:800px)").matches)$("teach").scrollIntoView({block:"nearest"});
  }
  $("restart").disabled=!n;
  const msg=err||(badName?"Give each card a different message.":trouble[validation]||
      (n===3?"Ready to save.":n?"Repeat the same stroke.":"Draw your first example."));
  $("hint").textContent=msg;
  say(n+" of 3 examples",msg);
}
function finish(){
  const i=mode;mode=null;drafts=[];demo=i;
  $("phrase").value="";$("dots").replaceChildren();
  $("teach").hidden=true;$("shelf").hidden=false;$("sample").hidden=$("show").hidden=$("clear").hidden=false;
  $("padTitle").textContent="Drawing pad";
  cards();resetPad();
  $("cards").children[i].querySelector(".teach").focus({preventScroll:true});
}
$("phrase").oninput=()=>train();
$("undo").onclick=()=>{drafts.pop();train();$("board").scrollIntoView({block:"nearest"});};
$("restart").onclick=()=>{drafts=[];train();$("board").scrollIntoView({block:"nearest"});};
$("save").onclick=()=>{
  groups=candidate();phrases[mode]=$("phrase").value.trim();custom[mode]=true;finish();
  say("Sign saved","Draw it once more to test it.");
  $("board").scrollIntoView({block:"nearest"});
};
$("cancel").onclick=finish;
$("clear").onclick=resetPad;
$("sample").onclick=()=>{
  resetPad();$("guide").hidden=true;
  sketch(groups[demo][1]);compare(groups[demo][1],true);demo=(demo+1)%3;
};
$("show").onclick=()=>{
  if(pick===null)return;
  const display=$("display");display.className="t"+pick;
  $("largeIcon").replaceChildren(thumb(groups[pick][1]));
  display.querySelector("h2").textContent=phrases[pick];display.showModal();
};
$("display").onclose=()=>{
  $("display").querySelector("h2").textContent="";$("largeIcon").replaceChildren();
};
for(const e of document.querySelectorAll(".exit")) e.onclick=()=>e.closest("dialog").close();
$("help").onclick=()=>$("info").showModal();
$("reset").onclick=()=>$("forget").showModal();
$("erase").onclick=()=>{
  $("forget").close();groups=Trace.defaults();phrases=original.slice();custom.fill(false);
  demo=0;cards();resetPad();
};
window.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector("dialog[open]")) return;
  if(mode!==null){if(e.key==="Escape")finish();return;}
  if(["1","2","3"].includes(e.key))$("cards").children[Number(e.key)-1].querySelector(".select").click();
});
cards();resetPad();

window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
