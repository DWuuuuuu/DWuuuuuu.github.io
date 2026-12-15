// Interactive, orthographic drawing of sampled mated-CRT maps.
(() => {
 const palette=[[16,74,84],[25,124,125],[100,170,145],[194,211,150],[246,206,138],[218,112,69],[165,57,40]];
 function pigment(f) {
   const t=Math.max(0,Math.min(.9999,f))*(palette.length-1), k=Math.floor(t);
   return palette[k].map((x,i)=>x+(palette[k+1][i]-x)*(t-k));
 }
 function paint(canvas, model) {
   const {xyz,faces,distance,angle,pitch}=model;
   const w=canvas.width,h=canvas.height, c=canvas.getContext('2d');
   c.clearRect(0,0,w,h);
   const cs=Math.cos(angle), sn=Math.sin(angle), cp=Math.cos(pitch), sp=Math.sin(pitch);
   const points=xyz.map(([x,y,z])=>{
     const u=x*cs+z*sn, t=z*cs-x*sn;
     return [u,y*cp-t*sp,t*cp+y*sp];
   });
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
   for (const [x,y,z] of points) {
     x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z);
   }
   const ratio=Math.min(.90*w/(x1-x0),.91*h/(y1-y0));
   for(const a of points){
     a[0]=(a[0]-(x0+x1)*.5)*ratio+w*.5;
     a[1]=(a[1]-(y0+y1)*.5)*ratio+h*.5;
     a[2]*=ratio;
   }
   const layers=faces.map(([a,b,d])=>({a,b,d,z:(points[a][2]+points[b][2]+points[d][2])/3}));
   layers.sort((a,b)=>a.z-b.z);
   const radius=Math.max(...distance);
   c.lineJoin='round';
   for(const {a,b,d,z} of layers){
     const A=points[a], B=points[b], D=points[d];
     const u=B[0]-A[0], v=B[1]-A[1], m=B[2]-A[2], x=D[0]-A[0],y=D[1]-A[1],r=D[2]-A[2];
     const nx=v*r-m*y,ny=m*x-u*r,nz=u*y-v*x;
     const len=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
     const light=Math.max(0,(-.34*nx-.53*ny+.78*nz)*Math.sign(nz)/len);
     const depth=(z/ratio-z0)/(z1-z0);
     const lum=(.67+.42*light)*(.77+.28*depth);
     const base=pigment((distance[a]+distance[b]+distance[d])/(3*radius));
     const rgb=base.map(x=>Math.min(255,Math.round(x*lum+7)));
     c.fillStyle='rgb('+rgb.join(',')+')';
     c.strokeStyle='rgba(12,51,53,.43)';
     c.lineWidth=Math.max(.6,Math.min(w,h)*.00132);
     c.beginPath();c.moveTo(A[0],A[1]);c.lineTo(B[0],B[1]);c.lineTo(D[0],D[1]);c.closePath();c.fill();c.stroke();
   }
 }
 function build(seed,n) {
   const model=QuantumMap.sample(seed,n);
   const layout=QuantumMap.layout(model);
   return {...model,...layout,angle:.18,pitch:-.35};
 }
 window.SurfaceDemo={build,paint};
})();
