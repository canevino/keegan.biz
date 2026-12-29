// Run from repo root: node splat/review-only/directional-cells-dec29/verify-policy.mjs
import {directionalCellStudyFrame, directionalCellStudyArgs} from './mark-study.mjs';
let checks=0;const assert=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
for(const age of [NaN,Infinity,-Infinity,-1]){const x=directionalCellStudyFrame(age);assert(x.age===0&&x.amount===0,'invalid time fail closed');}
for(let i=0;i<=3600;i++){const a=i/100,x=directionalCellStudyFrame(a);assert(x.amount>=0&&x.amount<=1&&Number.isFinite(x.amount),'bounded amount');assert(x.age===a,'age exact');if(a<=2||a>=32)assert(x.amount===0,'entry/recovery exact');if(a>=7&&a<=26)assert(x.amount===1,'peak exact');for(const dims of [[431,444],[1920,1080],[8,8]]){const u=directionalCellStudyArgs(x,...dims,true);assert((x.amount>0)===!!u,'active gate');if(u)assert(u.cellPx>=8&&u.cellPx<=20&&u.cellAge===a&&u.cellAmount===x.amount,'bounded uniforms');assert(directionalCellStudyArgs(x,...dims,false)===null,'no private owned source');}}
for(const frame of [null,{age:4,amount:NaN},{age:NaN,amount:.7},{age:10,amount:0},{age:4,amount:-1}])assert(directionalCellStudyArgs(frame,430,440,true)===null,'invalid frame');
for(const d of [[0,444],[7,444],[431,7],[431.5,444],[Infinity,444]])assert(directionalCellStudyArgs({age:12,amount:1},...d,true)===null,'bad dimensions');
assert(directionalCellStudyArgs({age:50,amount:2},1920,1080,true).cellAmount===1,'clamp amount');assert(directionalCellStudyArgs({age:50,amount:2},1920,1080,true).cellAge===36,'clamp age');
console.log(JSON.stringify({checks,native:false}));
