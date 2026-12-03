import type{Body,Contact}from'./collision';
export interface PointXZ{x:number;z:number}
const axes=(p:readonly PointXZ[])=>p.map((v,i)=>{const q=p[(i+1)%p.length]!,x=q.z-v.z,z=v.x-q.x,k=Math.hypot(x,z)||1;return{x:x/k,z:z/k};});
function separation(centre:PointXZ,radius:(x:number,z:number)=>number,points:readonly PointXZ[],directions:PointXZ[]):Contact|undefined{let result:Contact|undefined;for(const a of directions){const c=centre.x*a.x+centre.z*a.z,r=radius(a.x,a.z);let lo=Infinity,hi=-Infinity;for(const p of points){const d=p.x*a.x+p.z*a.z;lo=Math.min(lo,d);hi=Math.max(hi,d);}const left=c+r-lo,right=hi-(c-r);if(left<=0||right<=0)return;const depth=Math.min(left,right),side=left<right?-1:1;if(!result||depth<result.depth)result={x:a.x*side,z:a.z*side,depth};}return result;}
export function polygonBodyContact(body:Body,points:readonly PointXZ[]):Contact|undefined{const c=Math.cos(body.heading),s=Math.sin(body.heading);return separation(body,(x,z)=>Math.abs(x*c-z*s)*body.halfWidth+Math.abs(x*s+z*c)*body.halfLength,points,[{x:c,z:-s},{x:s,z:c},...axes(points)]);}
export function circlePolygonContact(point:PointXZ,r:number,points:readonly PointXZ[]):Contact|undefined{const nearest=points.reduce((a,b)=>Math.hypot(a.x-point.x,a.z-point.z)<Math.hypot(b.x-point.x,b.z-point.z)?a:b),dx=nearest.x-point.x,dz=nearest.z-point.z,k=Math.hypot(dx,dz)||1;return separation(point,()=>r,points,[...axes(points),{x:dx/k,z:dz/k}]);}
/** Ray into the actual convex ground footprint extruded to building height, including starts inside it. */
export function rayPrism(origin:{x:number;y:number;z:number},dir:{x:number;y:number;z:number},points:readonly PointXZ[],bottom:number,top:number):number|null{
 let entry=0,exit=Infinity;const area=points.reduce((n,p,i)=>{const q=points[(i+1)%points.length]!;return n+p.x*q.z-p.z*q.x;},0),sign=area>=0?1:-1;
 const plane=(nx:number,ny:number,nz:number,limit:number)=>{const den=nx*dir.x+ny*dir.y+nz*dir.z,dist=limit-nx*origin.x-ny*origin.y-nz*origin.z;if(Math.abs(den)<1e-9)return dist>=0;const t=dist/den;if(den>0)exit=Math.min(exit,t);else entry=Math.max(entry,t);return entry<=exit;};
 for(let i=0;i<points.length;i++){const a=points[i]!,b=points[(i+1)%points.length]!,nx=(b.z-a.z)*sign,nz=(a.x-b.x)*sign;if(!plane(nx,0,nz,nx*a.x+nz*a.z))return null;}
 if(!plane(0,-1,0,-bottom)||!plane(0,1,0,top))return null;return entry;
}
