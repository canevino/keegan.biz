// SPDX-License-Identifier: AGPL-3.0-only
// Optional single envelope per eligible director plan.
const none = new Float32Array(43);
export function preview(gl, name, vs, subjectFS) {
  if (!['bleed','etch','branch'].includes(name) ||
      gl.getParameter(gl.MAX_DRAW_BUFFERS)<2 ||
      gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<256) return null;
  const temporal=name==='bleed';
  let last=null, blocked=false;
  return {
    room:temporal,
    vs: temporal ? vs : vs.replace('void main()', 'void originalMain()') + vertex(name),
    subjectFS: temporal ? subjectFS.replace('void main()', 'void originalMain()') + bleed : subjectFS,
    step(plan, allowed, global) {
      if(!plan || !Number.isFinite(plan.progress))return null;
      if(plan.id!==last){last=plan.id;blocked=false;}
      const start=temporal?.06:.18,span=temporal?.32:.58;
      const t=(plan.progress-start)/span;
      if(!allowed && t>0)blocked=true;
      if(!allowed || blocked || t<=0 || t>=1)return null;
      const age=t*9,amount=Math.sin(Math.PI*t)**2;
      return {amount,age,temporal,active:true,scope:'head',key:name+plan.id,seed:19,
              head:none,room:none,global};
    }
  };
}

// Retain only room radiance. Current room support keeps history out of occluded pixels.
const bleed=`
uniform vec2 study;
void main(){
  if(study.x<=0.) { originalMain(); return; }
  vec3 face=lane(uv,true), room=lane(uv,false);
  float a=study.x*hasHistory;
  vec2 cell=floor(uv*vec2(19.,32.));
  float drag=h(cell);
  vec2 flow=vec2(.045*(drag-.5),.004*sin(cell.x+study.y)) * a;
  vec3 trail=historyLane(uv-flow,false);
  float motion=smoothstep(.015,.20,length(room-trail));
  float mask=smoothstep(.01,.12,lum(room))*(1.-smoothstep(.005,.07,lum(face)));
  if(!memoryPass)room=mix(room,trail,.74*a*mask*motion*smoothstep(.18,.62,drag));
  outColor=vec4(memoryPass?face:clamp(face+room,0.,1.),1.);
  outLane=vec4(room,1.);
}`;

function vertex(name) {
  return `
uniform vec2 study;
void main(){
  originalMain();
  if(study.x<=0. || color.a<.003 || headContribution<.5) return;
  float grain=rnd(grainId^0x625u);
  float a=study.x;
  ${name==='etch'?etch:branch}
}`;
}

// World-space field with a narrow polished rim and stable per-splat pitting.
const etch=`
  float l=dot(color.rgb,vec3(.213,.715,.072));
  vec3 p=worldPos*21.;
  float field=.46*sin(p.x+sin(p.z)+study.y)+.34*cos(p.y*1.7-p.z+.6*study.y)
              +.36*(grain-.5)+.6*(l-.4);
  float cut=smoothstep(.73,.94,field+.78*a);
  float rim=4.*cut*(1.-cut);
  vec3 dye=mix(vec3(.64,.07,.86),vec3(.77,1.,.055),smoothstep(.25,.52,l+.22*grain));
  color.rgb=mix(color.rgb,dye*(.14+.85*l)+rim*.26,a*.73*cut);
  color.a*=1.-.32*a*cut;
`;

// Six mirrored arms. Each fork inherits a trunk point and bends into a tapered hook.
const branch=`
  if(grain>.22) return;
  float u=rnd(grainId^0x147u);
  float arm=floor(6.*rnd(grainId^0x267u));
  float fork=floor(4.*rnd(grainId^0x361u));
  float side=grain<.11?-1.:1.;
  float root=.13+.16*fork;
  vec2 q=vec2(.09+.64*u,0.);
  if(fork>0.) q=vec2(root+.16*u+.047*sin(4.*u),side*.14*u*(1.+.36*sin(3.*u)));
  float angle=1.04719755*arm+.09*study.y;
  q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
  vec2 tip=q*min(viewport.x,viewport.y)/viewport;
  float gather=smoothstep(.06+.22*u,.93,a);
  vec2 footprint=coord*(1.8-1.1*u)/viewport;
  gl_Position.xy=mix(gl_Position.xy,tip+footprint,gather);
  color.rgb=mix(color.rgb,mix(tintA,tintC,u)*.8+.18,gather);
  color.a*=1.-.54*gather;
`;
