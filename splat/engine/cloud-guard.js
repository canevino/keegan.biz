/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:a));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
// Strong morphs remain reachable but never persist with a sustained request.
export function createCloudGuard(){let time=0,readyAt=26,burstAt=-Infinity,active=false,armed=true,peak=0,duration=12;return {
 reset(){time=0;readyAt=26;burstAt=-Infinity;active=false;armed=true;peak=0;},
 update(dt,{requested=0,head=true,abstract=false,strength=.4,enabled=true,allowBurst=true}={}){requested=clamp(requested);if(!enabled)return requested;time+=clamp(dt,0,.2);const base=head?.035:.060;
 if(!abstract||requested<.20)armed=true;
 if(active&&(!allowBurst||time-burstAt>=duration)){active=false;readyAt=time+32;}
 if(!active&&armed&&allowBurst&&time>=readyAt&&abstract&&requested>.32){active=true;armed=false;burstAt=time;duration=head?17:24;peak=clamp(Math.max(.84,requested),.84,.99);}
 const age=time-burstAt;const pulse=active?ease(age/3.2)*(1-ease((age-(duration-5))/5)):0;
 return Math.min(requested,base+(peak-base)*pulse);
 },status(){return active?'brief abstraction':time<readyAt?'recovery':'recognizable';},active(){return active;}};}
