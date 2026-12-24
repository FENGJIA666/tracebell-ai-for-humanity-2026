/* TraceBell • instance-based learning from three examples per phrase.
 * Input is one sequence of [x,y] positions in CSS pixels. No clock,
 * pressure, device id, speech or image is used. */
(function (root) {
  "use strict";
  const N=32, LIMIT=.115, GAP=.058;
  const hypot=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function encode(points) {
    if (!Array.isArray(points) || points.length<2) return null;
    const travel=[0], lo=[Infinity,Infinity], hi=[-Infinity,-Infinity];
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1])) return null;
      for(let j=0;j<2;j++) { lo[j]=Math.min(lo[j],p[j]); hi[j]=Math.max(hi[j],p[j]); }
      if(i) travel.push(travel.at(-1)+hypot(points[i-1],p));
    }
    const extent=Math.max(hi[0]-lo[0],hi[1]-lo[1]), length=travel.at(-1);
    if(extent<22 || !Number.isFinite(length) || length>extent*4.5) return null;
    const vector=[];
    let i=1;
    for(let n=0;n<N;n++) {
      const s=length*n/(N-1);
      while(i<points.length-1 && travel[i]<s) i++;
      const a=points[i-1], b=points[i], t=(s-travel[i-1])/(travel[i]-travel[i-1]||1);
      vector.push([0,1].map(k=>(a[k]+t*(b[k]-a[k])-(lo[k]+hi[k])/2)/extent));
    }
    return vector;
  }
  function distance(a,b) {
    let sum=0;
    for(let i=0;i<N;i++) sum+=hypot(a[i],b[i])**2;
    return Math.sqrt(sum/N);
  }
  // Three factory vocabularies. Direction deliberately survives scaling.
  const defaults=()=>[
    [.43,.5,.57].map(h=>Array.from({length:41},(_,j)=>[5*j,100-200*h*Math.sin(j*Math.PI/40)])),
    [.3,.36,.42].map(x=>[[0,60],[200*x,135],[200,0]]),
    [-10,0,10].map(x=>[[100+x,0],[100-x,200]])
  ].map(set=>set.map(encode));
  function rank(vector,groups) {
    if(!vector) return {reason:"small",scores:[]};
    const scores=groups.map((group,index)=>{
      const d=group.map(x=>distance(vector,x)).sort((a,b)=>a-b);
      return {index,cost:(d[0]+d[1])/2};
    }).sort((a,b)=>a.cost-b.cost);
    const [a,b]=scores;
    if(a.cost>LIMIT) return {reason:"far",scores};
    if(b.cost-a.cost<GAP) return {reason:"close",scores};
    return {index:a.index,reason:"match",scores};
  }
  function validate(groups) {
    for (const [i,g] of groups.entries()) {
      if(g.length!==3) return "incomplete";
      for(let j=0;j<3;j++) {
        for(let k=j+1;k<3;k++) if(distance(g[j],g[k])>LIMIT) return "uneven";
        // Leave the tested example out. Both other samples must support it.
        const test=groups.map((set,c)=>c===i ? set.filter((_,z)=>z!==j) : set);
        if(rank(g[j],test).index!==i) return "conflict";
      }
    }
    return "ok";
  }
  const api={N,LIMIT,GAP,encode,distance,defaults,rank,validate};
  if(typeof module==="object"&&module.exports) module.exports=api;
  else root.Trace=api;
})(globalThis);
