// A sphere-type mated-CRT map. See Gwynne, Miller & Sheffield §2.4
// (arXiv:1705.11161) and Gwynne, Holden & Sun §5.2 (arXiv:1910.04713).
// gamma = sqrt(2), so -cos(pi gamma^2/4) = 0: the excursions are independent.
const QuantumMap = (() => {
  const fineN = 1024;
  function generator(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return (seed + .5) / 4294967296;
    };
  }
  function excursion(rng) {
    // A unit Brownian excursion has the law of the norm of three independent bridges.
    const n = fineN, value = new Float64Array(n+1), low = new Float64Array(n);
    for (let dim=0; dim<3; dim++) {
      const w = new Float64Array(n+1);
      for (let i=1; i<=n; i++) {
        w[i] = w[i-1] + Math.sqrt(-2*Math.log(rng())/n)*Math.cos(2*Math.PI*rng());
      }
      for (let i=1; i<n; i++) value[i] += (w[i]-i*w[n]/n)**2;
    }
    for (let i=1; i<n; i++) value[i] = Math.sqrt(value[i]);
    // Interior intervals, conditional on positive endpoints, are bridges
    // conditioned to stay positive. Invert the reflection-principle formula
    // P(min > m | x,y,min > 0) = (1-exp(-2n(x-m)(y-m)))/(1-exp(-2nxy)).
    // Both outer intervals have minimum zero. No grid-endpoint shortcut.
    for (let i=1; i<n-1; i++) {
      const a=value[i], b=value[i+1];
      const k = -Math.log1p(rng()*Math.expm1(-2*n*a*b))/(2*n);
      low[i] = (a+b-Math.sqrt((a-b)**2+4*k))/2;
    }
    return {value, low};
  }
  function triangulate(low, n, reverse) {
    const mins=new Float64Array(n), width=low.length/n;
    for (let i=0;i<n;i++) {
      mins[i]=Math.min(...low.subarray(width*i,width*(i+1)));
    }
    // Consecutive minima are joined. A chord i,j is visible exactly when
    // max(mins[i],mins[j]) is below every intervening minimum (eq. 5.1).
    // Recursing on the lowest interior interval makes all and only these chords.
    const faces=[], stack=[[0,n-1]];
    while(stack.length) {
      const [a,b]=stack.pop();
      if (b<=a+1) continue;
      let k=a+1;
      for(let i=a+2;i<b;i++) if (mins[i]<mins[k]) k=i;
      faces.push(reverse ? [b,k,a] : [a,k,b]);
      stack.push([a,k],[k,b]);
    }
    return faces;
  }
  function sample(seed,n) {
    const rng=generator(seed);
    const left=excursion(rng), right=excursion(rng);
    const faces=triangulate(left.low,n,false).concat(triangulate(right.low,n,true));
    const adj=Array.from({length:n},()=>new Set());
    for(const face of faces) for(let j=0;j<3;j++) {
      const a=face[j], b=face[(j+1)%3];
      adj[a].add(b); adj[b].add(a);
    }
    return {faces, left, right, neighbors:adj.map(a=>Array.from(a))};
  }
  function distances(graph,root) {
    const n=graph.length, d=new Int16Array(n).fill(-1), q=new Uint16Array(n);
    d[root]=0; q[0]=root;
    for(let r=0,end=1;r<end;r++) {
      const u=q[r];
      for(const v of graph[u]) if(d[v]===-1){d[v]=d[u]+1;q[end++]=v;}
    }
    return d;
  }
  // Everything below is display geometry, not an intrinsic LQG embedding.
  // Fit a 3D layout to graph distance from well-spaced landmarks, then
  // relax local edges. Parallel edges count once for shortest-path distance.
  function layout(model) {
    const {neighbors:g}=model, n=g.length;
    const dims=[], dists=[], nearest=new Float64Array(n).fill(Infinity);
    let index=0;
    for(let j=0;j<32;j++){
      const d=distances(g,index);
      dists.push(d);
      let far=-1;
      for(let i=0;i<n;i++){
        nearest[i]=Math.min(nearest[i],d[i]);
        if(nearest[i]>far){far=nearest[i];index=i;}
      }
    }
    const centered=dists.map(row=>{
      const c=Float64Array.from(row,a=>a*a);
      const mean=c.reduce((a,b)=>a+b)/n;
      return c.map(a=>(a-mean));
    });
    const dot=(a,b)=>{let k=0;for(let i=0;i<n;i++) k+=a[i]*b[i];return k;};
    // Three principal axes of the graph-distance features.
    for(let k=0;k<3;k++){
      let v=centered[k].slice();
      for(let step=0;step<15;step++){
        const y=new Float64Array(n);
        for(const row of centered) {
          const c=dot(row,v);
          for(let i=0;i<n;i++) y[i]+=c*row[i];
        }
        for(const u of dims) {
          const c=dot(y,u);
          for(let i=0;i<n;i++) y[i]-=c*u[i];
        }
        const norm=Math.sqrt(dot(y,y))||1;
        v=y.map(a=>a/norm);
      }
      dims.push(v);
    }
    const rng=generator(57), scale= Math.sqrt(n)*Math.max(...dists[0])*.15;
    const p=g.map((_,i)=>dims.map((d,j)=>d[i]*scale*(1-j*.13)+.28*(rng()-.5)));
    const landmarks=dists.map(d=>d.indexOf(0));
    function spring(a,b,rest,k) {
      const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];
      const f=(rest/Math.sqrt(x*x+y*y+z*z+1e-7)-1)*k;
      a[0]+=x*f; a[1]+=y*f; a[2]+=z*f;
      b[0]-=x*f; b[1]-=y*f; b[2]-=z*f;
    }
    for(let step=0;step<95;step++) {
      const cool=1-step/100;
      for(let i=0;i<n;i++) {
        const a=p[i], l=Math.floor(rng()*landmarks.length);
        spring(a,p[landmarks[l]],dists[l][i]*.72,.018*cool);
        for(const j of g[i])if(i<j) spring(a,p[j],1,.23*cool);
        // Local repulsion keeps the fans of triangles open.
        for(const j of g[i]) {
          const v=g[j][Math.floor(rng()*g[j].length)];
          if(i===v) continue;
          const b=p[v];
          if ((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2<1.9)
            spring(a,b,1.38,.050*cool);
        }
      }
    }
    for(let j=0;j<3;j++){
      const mean=p.reduce((a,b)=>a+b[j],0)/n;
      p.forEach(a=>a[j]-=mean);
    }
    // A short, oriented pressure relaxation opens up folded faces for viewing.
    for (let step=0;step<110;step++){
      const force=p.map(()=>[0,0,0]);
      for(const [a,b,c] of model.faces) {
        const u=p[a],v=p[b],w=p[c];
        const x1=v[0]-u[0],y1=v[1]-u[1],z1=v[2]-u[2];
        const x2=w[0]-u[0],y2=w[1]-u[1],z2=w[2]-u[2];
        const x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;
        const s=.115/(Math.sqrt(x*x+y*y+z*z)+.13);
        for(const i of [a,b,c]) {
          force[i][0]+=x*s;force[i][1]+=y*s;force[i][2]+=z*s;
        }
      }
      const cool=Math.min(1,(110-step)/30);
      for(let i=0;i<n;i++){
        for(let d=0;d<3;d++)p[i][d]+=force[i][d]*cool/g[i].length;
        for(const j of g[i]) if(i<j) spring(p[i],p[j],.66,.088*cool);
      }
    }
    for(let pass=0;pass<2;pass++){
      const before=p.map(a=>a.slice());
      for(let i=0;i<n;i++) for(let dim=0;dim<3;dim++){
        const avg=g[i].reduce((sum,j)=>sum+before[j][dim],0)/g[i].length;
        p[i][dim]=before[i][dim]*.59+avg*.41;
      }
    }
    return {xyz:p,distance:dists[0]};
  }
  return {sample, layout, triangulate, distances, fineN};
})();

// Expose the same sampler to the dependency-free Node checks.
if (typeof module !== 'undefined' && module.exports) module.exports = QuantumMap;
