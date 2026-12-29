/* Review-only detached patch. User-requested Stitch yarn count and Emoji mode.
 * Applies to b7ccf3b measured1 or ee51 calibrated ASCII candidate, fail-closed.
 * No runtime activation: integrate deliberately, refresh import/cache versions and manifest.
 */
function one(s,from,to,label){
 const a=s.indexOf(from);if(a<0||s.indexOf(from,a+from.length)>=0)throw Error('Expected one '+label);
 return s.slice(0,a)+to+s.slice(a+from.length);
}
export const palettes=[
 // near-black, shadow, mid, chroma, light, highlight. Six yarns per appearance.
 ['211B1B','493637','80554D','B78068','DBC3A9','EEE2D0'], // portrait
 ['101B23','434951','727C7E','006A44','B8BEB2','F5F0DB'], // ball
 ['172B21','315D3A','B47B25','A43C29','DDBE6C','F2E9CE'], // Gira
 ['231519','604030','9D6630','CDA43D','E7CF95','FFF1D8'], // cheese
 ['25262A','626E36','BA8D26','E9BF36','F4E49E','F4ECE0'], // SpongeBob
 ['201B22','4C463E','846B4F','A5885D','BCB49B','F2E1C1'], // room
 ['15201D','414743','704933','AC8657','CEBDA5','F4E5C6'], // Guinness
 ['28231B','55332B','BC4535','D8AD56','D4C9AC','F9F1DB'] // Gansett
];
export function paletteKind(step){
 if(step?.slotId==='guinness')return 6;
 if(step?.slotId==='gansett')return 7;
 return ({'ball-portrait':1,'can-portrait':2,'cheese-portrait':3,'sponge-portrait':4})[step?.object]??(step?.scene==='room'?5:0);
}
const vec=hex=>'vec3('+hex.match(/../g).map(s=>(parseInt(s,16)/255).toFixed(6)).join(',')+')';
const paletteGLSL=`
// Stable six-yarn deck picked by subject before rendering; no temporal color modulation.
// Nearest fixed yarn selected from the whole counted cell. Relief only changes yarn luminance.
vec3 countedYarn(vec3 source){
 vec3 p[6];
 ${palettes.map((colors,i)=>`${i?'else ':''}if(stitchPaletteKind<${i+.5}){${colors.map((c,j)=>'p['+j+']='+vec(c)+';').join('')}}`).join('\n ')}
 else {${palettes[0].map((c,j)=>'p['+j+']='+vec(c)+';').join('')}}
 vec3 best=p[0];float bestCost=1e4;
 for(int i=0;i<6;i++){
  vec3 d=source-p[i];float l=dot(d,vec3(.2126,.7152,.0722));
  float cost=dot(d*d,vec3(.75,1.1,.65))+1.4*l*l;
  if(cost<bestCost){bestCost=cost;best=p[i];}
 }
 return best;
}
`;
export function patchShader(s){
 s=one(s,'foldSymmetry,stitchAmount,crossStitchAmount,paperFiberVariant','foldSymmetry,stitchAmount,crossStitchAmount,stitchPaletteKind,paperFiberVariant','palette uniform');
 s=one(s,'vec3 knitReconstructionOptic(vec3 source){',paletteGLSL+'vec3 knitReconstructionOptic(vec3 source){','counted yarn function');
 s=one(s,'float pitch=clamp(viewport.y/84.,9.,13.5);','float pitch=clamp(viewport.y/111.,6.,10.);','fine gauge');
 s=one(s,'vec3 yarn=(a*wa+b*w.x+c*w.y+d*w.z+e*w.w)/weight;','vec3 yarn=countedYarn(clamp((a*wa+b*w.x+c*w.y+d*w.z+e*w.w)/weight,0.,1.));','counted color');
 s=one(s,'  float tone=1.+.025*sin(t*.78539816+cell.x*.119+cell.y*.077+.52*sin(cell.y*.15)+seed);\n  sewn=yarn*relief*(.94+.06*weight/6.)*tone;','  float support=colored?smoothstep(.003,.038,texture(frameTex,uv).a):stitchSupport(source);\n  sewn=yarn*relief*(.94+.06*weight/6.)*support;sewnCoverage*=support;','static yarn relief and silhouette');
 return s;
}
export function patchScene(s){
 const paletteFn=paletteKind.toString().replace('export ','');
 s=one(s,'function asciiStudyStyle(step){',paletteFn+'\nfunction asciiStudyStyle(step){','palette selector');
 s=one(s,'values.crossStitchAmount=stitch?.id===crossStitchEffectId?stitch.amount:0;','values.crossStitchAmount=stitch?.id===crossStitchEffectId?stitch.amount:0;values.stitchPaletteKind=paletteKind(testState?.step);','uniform assignment');
 return s;
}
export function patchEffects(s){
 s=one(s,"emoji:'Emoji / icons'","emoji:'Emoji / icons (recolored)'",'emoji label');
 s=one(s,'charsets.map(([id],row)=>Object.freeze({id,row,label:asciiStudyLabels[id]}))','[...charsets.map(([id],row)=>Object.freeze({id,row,label:asciiStudyLabels[id]})),Object.freeze({id:"emoji-original",row:7,label:"Emoji / icons (original colors)"})]','alias existing atlas row');
 const calibrated=s.includes('const asciiToneFS=header+');
 // Only modify source reconstruction shaders, not unrelated uses of the atlas.
 const edit=(name,next)=>{
  const start=s.indexOf('const '+name+'=header+`');if(start<0)throw Error('missing '+name);
  const end=s.indexOf('}`;',start);if(end<0)throw Error('unterminated '+name);
  let part=s.slice(start,end+3);
  part=one(part,'uniform int glyphRow;','uniform int glyphRow;uniform float emojiOriginal;','emoji mode uniform');
  part=one(part,'float letter=texture(glyphs,(vec2(float(id),float(glyphRow))+local)/vec2(20.,8.)).a;','vec4 icon=texture(glyphs,(vec2(float(id),float(glyphRow))+local)/vec2(20.,8.));float letter=icon.a;','native RGB sample');
  const hue=name==='asciiToneFS'?'hue':'ink';
  part=one(part,'vec3 glyph='+hue+'*letter*','vec3 glyph=mix('+hue+',icon.rgb,step(.5,emojiOriginal))*letter*','mode color');
  s=s.slice(0,start)+part+s.slice(end+3);
 };
 edit('asciiReplaceFS');if(calibrated)edit('asciiToneFS');
 const base='glyphRow:row,previewBg:bg', repl='glyphRow:row,previewBg:bg,emojiOriginal:style==="emoji-original"?1:0';
 if(s.split(base).length-1!==(calibrated?2:1))throw Error('Unexpected ASCII host calls');
 s=s.split(base).join(repl);
 return s;
}
