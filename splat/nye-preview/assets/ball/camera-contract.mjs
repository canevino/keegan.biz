// Exact shared V39 chair orbit contract (peel_mask camera owner).
export const PIVOT=Object.freeze([-.78,-.55,1.3294]), RADIUS=.143;
export const VIEW=Object.freeze({portrait:{w:512,h:1024},desktop:{w:1280,h:800}});
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),norm=a=>{let d=Math.hypot(...a);return a.map(x=>x/d)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function cameraAt(t,mode){
 const u=Math.max(0,Math.min(1,t/60)),key=Math.round(u*8)*7.5,theta=.20*(.5-.5*Math.cos(Math.PI*key/60)),eye=[-.78+1.03*Math.sin(theta),-.55+1.03*Math.cos(theta),1.35],forward=norm(sub(PIVOT,eye)),right=[-Math.cos(theta),Math.sin(theta),0],up=cross(right,forward),center=[-.78,-.55,1.68-.52*(u*.82+.18*u*u)],delta=sub(center,eye),depth=dot(delta,forward),{w,h}=VIEW[mode],focal=h/(2*Math.tan(Math.PI/6)),x=w/2+focal*dot(delta,right)/depth,y=h/2-focal*dot(delta,up)/depth,radius=focal*RADIUS/Math.sqrt(depth*depth-RADIUS*RADIUS);
 return {t,key,theta,yaw:theta,pitch:Math.asin(forward[2]),eye,forward,right,up,center,depth,focal,w,h,x,y,radius,cropX:Math.floor(x-160),cropY:Math.floor(y-160),scale:.28};
}
