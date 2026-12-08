/* Spotify identity and playback clock. No audio access or network calls here. */
(function(root){
 class TrackClock {
  constructor(){this.last=null;this.serial=0;}
  clear(){this.last=null;}
  observe(item,now=Date.now()){
   if(!item||!item.key)return null; // A 204 response is not a new track.
   const prev=this.last,p=item.position==null?NaN:Number(item.position),dur=item.duration==null?NaN:Number(item.duration),position=Number.isFinite(p)?Math.max(0,p):null,duration=Number.isFinite(dur)&&dur>0?dur:null;
   const next={key:item.key,position,duration,playing:!!item.playing,at:now};let reason=null;
   if(!prev||prev.key!==next.key)reason=prev?'new track':'track acquired';
   else if(position!==null&&prev.position!==null&&prev.playing&&next.playing&&now-prev.at<20000){
    const expected=prev.position+Math.max(0,now-prev.at),delta=position-expected;
    if(prev.duration&&prev.position>prev.duration-12000&&position<12000&&delta < -6000)reason='track restarted';
    else if(Math.abs(delta)>10000)reason='seek';
   }
   this.last=next;return reason?{serial:++this.serial,key:item.key,reason,position,duration}:null;
  }
  pollDelay(now=Date.now()){
   const t=this.last;if(!t?.playing)return 7000;
   if(t.duration&&t.position!==null){const left=t.duration-t.position-Math.max(0,now-t.at);if(left<9000)return Math.max(1500,Math.min(2800,left+350));}
   return 4000;
  }
 }
 if(typeof module!=='undefined')module.exports=TrackClock;else root.SplatTrackClock=TrackClock;
})(globalThis);
