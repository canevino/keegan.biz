// Source-bound V39 chair arc private guided route only. No independent render or clock.
export const chairArcStep=Object.freeze({name:'V39 chair arc / actual room sort',scene:'room',duration:3600,inspect:true,fixedView:true,clean:true,lightOnly:true,layerAudit:true,layerGroups:Object.freeze([0,1,2,3,6,7,8,9]),fullSource:false,roomLight:0,palette:12,roomAB:true,chairArc:true});
export const chairArcPose=(s)=>{
 const seconds=Math.max(0,Math.min(60,s)),theta=.5*(.5-.5*Math.cos(Math.PI*seconds/60));
 const eye=Object.freeze([-.78+1.03*Math.sin(theta),-.55+1.03*Math.cos(theta),1.35]);
 return Object.freeze({seconds,eye,yaw:theta,pitch:-.02,fov:60,roll:0});
};
export function applyChairArcPose(camera,p){camera.eye=camera.target=p.eye.slice();camera.yaw=camera.wantYaw=p.yaw;camera.pitch=camera.wantPitch=p.pitch;camera.fov=camera.wantFov=p.fov;camera.roll=0;camera.velocity=[0,0,0];}
export function poseMatches(camera,p){return !!p&&p.eye.every((x,i)=>Math.abs(camera.eye[i]-x)<1e-9)&&Math.abs(camera.yaw-p.yaw)<1e-9&&Math.abs(camera.pitch-p.pitch)<1e-9&&camera.fov===p.fov&&camera.roll===0;}
export function createChairArcLease(){
 let owner=null,accepted=null,at=null;
 return Object.freeze({
 reset(){owner=accepted=at=null;},
 next(key,now){if(!key||!Number.isFinite(now))return null;if(owner!==key){owner=key;accepted=at=null;}return chairArcPose(accepted?Math.min(60,accepted.seconds+Math.max(.016,Math.min(.5,(now-at)/1000))):0);},
 accept(key,p,now){if(key!==owner||!p||!Number.isFinite(now)||!Number.isFinite(p.seconds)||p.seconds<0||p.seconds>60||accepted&&p.seconds<accepted.seconds||accepted&&p.seconds>accepted.seconds+.50001)return false;if(poseMatches(p,chairArcPose(p.seconds))===false)return false;if(accepted&&p.seconds===accepted.seconds)return true;accepted=p;at=now;return true;},
 current(key){return key===owner?accepted:null;}
 });
}

// Exact original Ball identity and world placement, genuine native slot9.
export const BALL=Object.freeze({group:11,slot:9,count:198265,bytes:3390275,sha256:'560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1',file:'soccer-ball.spz'});
const ID=Object.freeze([1,0,0,0,1,0,0,0,1]);
export function ballIdentity(files){const rows=files?.filter(f=>f.group===BALL.group&&!f.head)||[];return rows.length===1&&rows.every(f=>f.count===BALL.count&&f.bytes===BALL.bytes&&f.sha256===BALL.sha256&&new URL(f.file,'https://keegan.biz/splat/').pathname.endsWith('/'+BALL.file));}
export function chairBallPose(p){if(!p||!Number.isFinite(p.seconds)||p.seconds<0||p.seconds>60)return null;const u=p.seconds/60;return Object.freeze({slot:9,group:11,center:Object.freeze([-.78,-.55,1.68-.52*(.82*u+.18*u*u)]),size:.28,matrix:ID,opacity:1,room:1,color:0,glow:0,cloud:0,twist:0,solo:false,eye:false,slotId:'ball'});}
export function chairBallFrame(frame,p){if(!Array.isArray(frame?.slots)||frame.slots.length!==4)return null;const b=chairBallPose(p);if(!b)return null;
 return {...frame,headFade:0,pupilFade:0,slots:frame.slots.map((s,i)=>i===0?{...s,...b}:{...s,opacity:0,cloud:0})};}
export function ballFrameMatches(frame,p){const b=chairBallPose(p),s=frame?.slots?.[0];return !!b&&!!s&&frame.slots.length===4&&frame.slots.slice(1).every(o=>o.opacity===0)&&s.slot===9&&s.group===11&&s.opacity===1&&s.room===1&&s.size===b.size&&s.color===0&&s.glow===0&&s.cloud===0&&s.twist===0&&s.center.every((x,i)=>x===b.center[i])&&s.matrix.every((x,i)=>x===b.matrix[i]);}
export function ballResident(m){return !!m&&Number.isInteger(m.objectSlots?.[0])&&m.objectSlots[0]>=Math.floor(BALL.count*.25)&&m.objectSlots[0]<=BALL.count&&m.objectSlots.slice(1).every(n=>n===0)&&m.objectSlotGroups?.[0]===11&&m.objectSlotGroups.slice(1).every(n=>n===0)&&m.objects===m.objectSlots[0];}
export function uniqueBallRows(ids,map,expected){
 if(!(ids instanceof Uint32Array)||!(map?.groups instanceof Uint8Array)||!Number.isSafeInteger(expected)||expected<Math.floor(BALL.count*.25)||expected>BALL.count)return false;
 const seen=new Set();
 for(const id of ids){const slot=id>>>24,i=id&0xffffff;if(slot===9){if(map.groups[i]!==11||seen.has(i))return false;seen.add(i);}else if(slot>=10&&slot<=12)return false;}
 return seen.size===expected;
}
