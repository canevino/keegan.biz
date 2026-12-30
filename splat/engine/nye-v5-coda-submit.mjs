export function createNyeSubmit(gl){
 const vs='#version 300 es\nprecision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
 const fs='#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D frame;out vec4 outColor;void main(){outColor=texture(frame,vec2(uv.x,1.-uv.y));}';
 function build(k,s){const a=gl.createShader(k);gl.shaderSource(a,s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a;}
 const a=build(gl.VERTEX_SHADER,vs),b=build(gl.FRAGMENT_SHADER,fs),p=gl.createProgram();gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);gl.deleteShader(a);gl.deleteShader(b);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const vao=gl.createVertexArray(),tex=gl.createTexture(),u=gl.getUniformLocation(p,'frame');
 function submit(canvas){
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!canvas||canvas.width!==gl.drawingBufferWidth||canvas.height!==gl.drawingBufferHeight)return false;
  const param=k=>gl.getParameter(k),old={program:param(gl.CURRENT_PROGRAM),vao:param(gl.VERTEX_ARRAY_BINDING),active:param(gl.ACTIVE_TEXTURE),read:param(gl.READ_FRAMEBUFFER_BINDING),draw:param(gl.DRAW_FRAMEBUFFER_BINDING),viewport:param(gl.VIEWPORT),blend:gl.isEnabled(gl.BLEND),blendSrcRGB:param(gl.BLEND_SRC_RGB),blendDstRGB:param(gl.BLEND_DST_RGB),blendSrcAlpha:param(gl.BLEND_SRC_ALPHA),blendDstAlpha:param(gl.BLEND_DST_ALPHA),blendEqRGB:param(gl.BLEND_EQUATION_RGB),blendEqAlpha:param(gl.BLEND_EQUATION_ALPHA),depth:gl.isEnabled(gl.DEPTH_TEST),scissor:gl.isEnabled(gl.SCISSOR_TEST),cull:gl.isEnabled(gl.CULL_FACE),mask:param(gl.COLOR_WRITEMASK),flip:param(gl.UNPACK_FLIP_Y_WEBGL),premul:param(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL),pbo:param(gl.PIXEL_UNPACK_BUFFER_BINDING)};
  gl.activeTexture(gl.TEXTURE0);old.texture=param(gl.TEXTURE_BINDING_2D);
  let ok=false;
  try{
   gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())return false;
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.enable(gl.BLEND);gl.blendEquationSeparate(gl.FUNC_ADD,gl.FUNC_ADD);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE);gl.colorMask(true,true,true,true);gl.useProgram(p);gl.bindVertexArray(vao);gl.uniform1i(u,0);gl.drawArrays(gl.TRIANGLES,0,3);
   ok=gl.getError()===gl.NO_ERROR&&!gl.isContextLost();
  }finally{
   gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,old.pbo);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,old.flip);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,old.premul);
   gl.bindTexture(gl.TEXTURE_2D,old.texture);gl.activeTexture(old.active);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old.read);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,old.draw);gl.viewport(...old.viewport);gl.useProgram(old.program);gl.bindVertexArray(old.vao);gl.colorMask(...old.mask);gl.blendEquationSeparate(old.blendEqRGB,old.blendEqAlpha);gl.blendFuncSeparate(old.blendSrcRGB,old.blendDstRGB,old.blendSrcAlpha,old.blendDstAlpha);
   for(const [cap,on] of [[gl.BLEND,old.blend],[gl.DEPTH_TEST,old.depth],[gl.SCISSOR_TEST,old.scissor],[gl.CULL_FACE,old.cull]])on?gl.enable(cap):gl.disable(cap);
  }
  return ok&&gl.getError()===gl.NO_ERROR&&!gl.isContextLost();
 }
 return {submit,dispose(){gl.deleteTexture(tex);gl.deleteVertexArray(vao);gl.deleteProgram(p)}};
}
