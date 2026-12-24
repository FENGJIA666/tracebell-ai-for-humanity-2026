const assert=require('assert/strict');
const T=require('./model.js');
const broad=process.argv.includes('--broad');
let state=broad?3910703:67451;
const seed=state;
const random=()=> (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
const jitter=()=>random()*2-1;
const groups=T.defaults();
function guess(x,g=groups){return T.rank(T.encode(x),g);}
assert.equal(T.validate(groups),'ok');
assert.equal(T.validate([groups[0],groups[0],groups[2]]),'conflict');
assert.equal(T.validate([groups[0],[...groups[1].slice(0,2),groups[2][0]],groups[2]]),'uneven');
for(const x of [[],[[1,3]],null, [[1,2],[NaN,2]],[[0,0],[21,21]],[[0,0],[40,40],[0,0],[40,40],[0,0]]])assert.equal(guess(x).reason,'small');
const h=[[[0,100],[90,101]],[[10,70],[75,66]],[[20,10],[240,13]]].map(T.encode);
const custom=[groups[0],h,groups[2]];
assert.equal(T.validate(custom),'ok');
const held=[[13,45],[47,46],[109,44],[248,49]];
const before=guess(held),after=guess(held,custom);
assert.equal(before.index,undefined);assert.equal(after.index,1);
const conditions=(points)=>{
  const baseX=50+random()*90,baseY=50+random()*135,L=(broad?31:43)+random()*250;
  return points.map(([x,y])=>[baseX+(x+(broad?.019:.011)*jitter())*L,baseY+(y+(broad?.019:.011)*jitter())*L]);
};
function path(i) {
 const n=10+Math.floor(random()*52), warp=1+jitter()*(broad?.65:.47);
 const h=.44+jitter()*(broad?.22:.14), offset=jitter()*(broad?.22:.13), bend=.4+(broad?.17:.108)*jitter();
 return conditions(Array.from({length:n+1},(_,k)=>{
  const t=(k/n)**warp;
  return [
   [t,-h*4*t*(1-t)+offset*t],
   [t,t<bend?h*t/bend:h-(h+.25+offset)*(t-bend)/(1-bend)],
   [t*offset+.025*Math.sin(t*2*Math.PI),t],
   [t,offset*t+.02*Math.sin(t*2*Math.PI)],
   [t,h*4*t*(1-t)],
   [t,.2*Math.sin(t*4*Math.PI)],
   [Math.sin(t*2*Math.PI),Math.cos(t*2*Math.PI)],
   [1-t,-h*4*t*(1-t)],
   [t,1-t],
   [t*.08,1-t]
  ][i];
 }));
}
function trial(g,indexes){
 const stats={correct:0,wrong:0,noGuess:0,forcedCorrect:0,forcedWrong:0,byProfile:{}};
 for(const i of indexes)for(let k=0;k<150;k++){
   const r=guess(path(i),g),label=i===3?1:i;
   const row=stats.byProfile[i]??={rejected:0,accepted:0,greatest:0,least:9};
   if(r.index===undefined)row.rejected++;else row.accepted++;
   const distance=r.scores[0]?.cost||0;row.greatest=Math.max(row.greatest,distance);row.least=Math.min(row.least,distance);
   if(r.index===undefined) stats.noGuess++;else if(r.index===label)stats.correct++;else stats.wrong++;
   if(r.scores.length&&r.scores[0].index===label)stats.forcedCorrect++;else stats.forcedWrong++;
 }
 return stats;
}
const known=trial(groups,[0,1,2]), unknown=trial(groups,[4,5,6,7,8,9]);
const newKnown=trial(custom,[0,3,2]),tremor=Array.from({length:150},()=>guess(Array.from({length:40},()=>[22+8*jitter(),47+7*jitter()]))).filter(r=>r.index!==undefined).length;
let ambiguous;
for(let z=.1;z<.6;z+=.005) {
 const group=[h,[[[0,0],[100,30]],[[0,0],[100,32]],[[0,0],[100,28]]].map(T.encode),groups[2]];
 const result=guess([[0,0],[100,100*z]],group);
 if(T.validate(group)==='ok'&&result.reason==='close'){ambiguous={z,result};break;}
}
assert.ok(ambiguous);assert.equal(tremor,0);
const report={seed,broad,limit:T.LIMIT,before,after,known,newKnown,unknown,tremorAccepted:tremor,ambiguous};
console.log(JSON.stringify(report,null,2));
