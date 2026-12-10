/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
// Clock is independent of chapter resets and track changes. A strong morph requires a new abstract request after recovery.
export function createCloudGuard(){let time=0,readyAt=32,burstAt=-Infinity,active=false,armed=true;return {reset(){time=0;readyAt=32;burstAt=-Infinity;active=false;armed=true;},update(dt,{requested=0,head=true,abstract=false,strength=.4,enabled=true}={}){if(!enabled)return requested;time+=clamp(dt,0,.2);const base=head?.095:.12,limit=head?.44:.57;
 if(!abstract||requested<.20)armed=true;
 if(active&&time-burstAt>=9){active=false;readyAt=time+42;}
 if(!active&&armed&&time>=readyAt&&abstract&&requested>.26&&strength>.30){active=true;armed=false;burstAt=time;}
 const x=active?clamp((time-burstAt)/9):0;const pulse=active?Math.pow(Math.sin(Math.PI*x),2):0;
 return Math.min(requested,base+(limit-base)*pulse);},status(){return active?'brief abstraction':time<readyAt?'recovery':'recognizable';}};}
