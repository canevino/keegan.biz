// SPDX-License-Identifier: AGPL-3.0-only
// Authenticated, exact root-only diagnostic. No new authority.
export function rootDirectionalEnabled(params,path,test,solo){
 return test===true&&!solo&&['/splat/','/splat/index.html'].includes(path)&&
   [...params.keys()].length===3&&params.getAll('test').length===1&&params.getAll('testCase').length===1&&
   params.get('testCase')==='datamosh'&&params.getAll('rootDirectionalStudy').length===1&&params.get('rootDirectionalStudy')==='1';
}
export const ROOT_DIRECTIONAL_STEP={name:'Directional datamosh / moving face',scene:'head',duration:36,fx:17,clean:true,rootDirectional:true};
export function rootDirectionalSource(p){
 return p.active===true&&p.raw===true&&p.ownerCurrent===true&&p.ready===true&&p.safe===true&&p.scene==='head'&&p.face==='j'&&
 p.headSHA==='9aa8033da41495076553a4509978b34fb6641838d52987c66db360cc8c6cbdaf'&&p.headRows===116112&&
 Number.isSafeInteger(p.visible)&&p.visible>0&&p.visible<=p.headRows&&p.primary===p.visible&&p.head===p.visible&&p.room===0&&p.copies===0&&p.objects===0;
}
