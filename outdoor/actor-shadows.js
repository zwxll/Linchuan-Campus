import * as T from 'three'

// Layer 1 holds only moving silhouettes. Keep the much larger campus shadow map cached.
export function castActorShadow(root){
 root.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  o.layers.enable(1)
  o.receiveShadow=true
 })
}

export function actorShadows(renderer,scene,sun,materials){
 const size=innerWidth>800?1024:512
 const depth=new T.DepthTexture(size,size)
 depth.compareFunction=T.LessEqualCompare
 depth.magFilter=depth.minFilter=T.LinearFilter
 const target=new T.WebGLRenderTarget(size,size,{depthTexture:depth})
 // Overview and night views sample this texture before the first walking frame.
 renderer.initRenderTarget(target)
 const camera=new T.OrthographicCamera(-14,14,14,-14,.1,90)
 camera.layers.set(1)
 const override=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const matrix=new T.Matrix4(),strength={value:0}
 // Attenuate direct sunlight only. Buildings and trees already shade this light.
 const lights=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
  '$&\n directLight.color *= actorVisibility();')
 for(const m of materials){
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-actor'
  m.onBeforeCompile=function(shader,r){
   compile.call(this,shader,r)
   Object.assign(shader.uniforms,{actorDepth:{value:depth},actorMatrix:{value:matrix},actorStrength:strength})
   shader.vertexShader='uniform mat4 actorMatrix; varying vec3 actorCoord;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
    '$&\n actorCoord=(actorMatrix*modelMatrix*vec4(transformed,1.)).xyz*.5+.5;')
   shader.fragmentShader=`uniform highp sampler2DShadow actorDepth;
    uniform float actorStrength;
    varying vec3 actorCoord;
    float actorVisibility(){
     vec3 p=actorCoord;
     float edge=max(abs(p.x-.5),abs(p.y-.5));
     if(actorStrength==0.||edge>=.5||p.z<=0.||p.z>=1.)return 1.;
     p.z-=.00024;
     vec3 d=vec3(.70/${size}.,.35/${size}.,0.);
     float lit=texture(actorDepth,p+d.xyz)+texture(actorDepth,p-d.xyz)
              +texture(actorDepth,p+vec3(-d.y,d.x,0.))+texture(actorDepth,p+vec3(d.y,-d.x,0.));
     return mix(1.,lit*.25,actorStrength*(1.-smoothstep(.41,.5,edge)));
    }
   `+shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
  }
 }
 return focus=>{
  strength.value=focus?T.MathUtils.smoothstep(sun.intensity,.4,1.25):0
  if(!strength.value)return
  camera.position.subVectors(sun.position,sun.target.position).setLength(45).add(focus)
  camera.lookAt(focus)
  // The depth pass must not consume a pending update of the full campus map.
  renderer.shadowMap.enabled=false
  scene.overrideMaterial=override
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  scene.overrideMaterial=null
  renderer.shadowMap.enabled=true
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 }
}
