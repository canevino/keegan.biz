// SPDX-License-Identifier: AGPL-3.0-only
// Explicit source-comparison route. This is not a default room replacement.
import {V39,roomReceiptMatch} from './review-next1-room-ab.js?v=solstice16';
export function rootV39Selection(params,path,unlocked,solo){
 if(!params.has('rootRoomV39'))return Object.freeze({enabled:false,invalid:false});
 const allowed=unlocked===true&&!solo&&path==='/splat/'&&params.getAll('rootRoomV39').length===1&&params.get('rootRoomV39')==='1'&&!params.has('feather')&&!params.has('roomStudy')&&!params.has('roomCandidate')&&!params.has('safe')&&params.getAll('face').length<=1&&(!params.has('face')||params.get('face')==='j');
 return Object.freeze({enabled:allowed,invalid:!allowed});
}
export function verifyRootV39Load(identity,roomFiles,m,recovery){
 if(identity?.worker!=='geometry-v39'||identity.manifestSHA256!==V39||identity.total!==3412314||m?.n!==3412314||roomFiles?.length!==19||!roomReceiptMatch(roomFiles,m.roomReceipts,identity.total,m.n))return false;
 const rows=identity.rows;if(rows.length!==24||rows.slice(0,19).reduce((n,r)=>n+r.count,0)!==2714302||rows.slice(19,23).reduce((n,r)=>n+r.count,0)!==465788||rows[23].count!==116112||rows[23].head!==true||rows[23].normal?.bytes!==232224)return false;
 const layers=rows.slice(0,19).flatMap(r=>r.layers);if(layers.length!==144||new Set(layers.map(l=>l.id)).size!==144||layers.some(l=>l.id<1||l.id>144)||layers.reduce((n,l)=>n+l.count,0)!==2704068)return false;
 // Recovery does not resend GPU arrays. The caller independently verifies
 // worker receipt and exact prior resident inventory before accepting it.
 if(recovery)return m.positions===undefined&&m.attr===undefined&&m.sh===undefined;
 if(!(m.positions instanceof Float32Array)||!(m.attr instanceof Uint32Array)||!(m.sh instanceof Uint32Array)||[m.positions,m.attr,m.sh].some(v=>v.length!==4*m.n))return false;
 let i=0;
 for(const row of rows){const flags=row.group|(row.additive?256:0)|(row.head?512:0)|(row.windowBacking?2048:0);for(let j=0;j<row.count;j++,i++){const k=i*4;if((m.attr[k+3]&4095)!==flags||!Number.isFinite(m.positions[k]+m.positions[k+1]+m.positions[k+2]+m.positions[k+3]))return false;}}
 if(i!==3296202)return false;
 const h=3180090;
 for(let j=0;j<116112;j++,i++){const k=i*4,q=(h+j)*4;if(m.attr[k+3]!==(m.attr[q+3]|1024))return false;for(let c=0;c<4;c++){if(m.positions[k+c]!==m.positions[q+c]||m.sh[k+c]!==m.sh[q+c]||c!==3&&m.attr[k+c]!==m.attr[q+c])return false;}}
 return i===m.n;
}
