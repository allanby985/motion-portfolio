// The extracted assembly is the original MIT-licensed RhineLabUI cassette.
// Geometry and studio-view measurements are adapted for a scroll-controlled portfolio.
import * as THREE from './vendor/three.module.min.js';

const calm = t => Math.min(1, Math.max(0, t));
const smooth = t => { t = calm(t); return t*t*(3-2*t); };
const interval = (x, a, b) => smooth((x-a)/(b-a));
const mix = THREE.MathUtils.lerp;
const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const up = V(0,1,0);
const stage = { mode:'webgl', loaded:false, failed:false, ready:Promise.resolve(false), init, render, stats, galleryOrigins, captureFilmCase, hitSelectedFilm, prepareGallery };
const filmFiles=[];
const filmRows=[-4,-2,0,2,4];
// The still collection occupies the adjacent physical lane. Its front slot
// follows film 05 around the corner and has its own crest and index plate.
const galleryLane=-1, galleryRows=[2,1,0,-1,-2,-3];
const galleryAnchor=filmRows.at(-1),galleryCrest=galleryAnchor+galleryRows[0];
const stills=window.PortfolioStills;
const photoCases=[];
let galleryRequested=false, galleryLoading;
const zAxis=V(0,0,1), identityRotation=new THREE.Quaternion();
let galleryPosition=0,softwareRaster=false,hiddenFilm=-1;
const rackSky=new THREE.Color('#ece8e1'),filmPaper=new THREE.Color('#e9e8e1');
let studioFloor;
let collection=0,focusLane=0;
let gallerySlots=[], selection=0, animTime=0, lastClock=null, screenGroup, displayBounds=null;
const projectPoint=V();
function galleryOrigins(){return gallerySlots;}
const rackBatches=[];
const rackFrustum=new THREE.Frustum(), rackProjection=new THREE.Matrix4();
const rackTest=new THREE.Sphere(new THREE.Vector3(),3.45), rackTransform=new THREE.Matrix4();
let sourceCells=[];
let root, renderer, scene, camera, field, cassette, label, labelCanvas, cover, slotLabel, strip;
let triangleCount=0, drawCount=0;
let modelReady=false, modelRequested=false, last={phase:'hero'}, lastKey='', lastProgress=-1;
let compositeScene, compositeCamera, target, grade;
let w=0,h=0, meshCount=0, videoTexture=null, selectedMedia=null, mediaIndex=-1, videoTime=-10;
let contextLost=false,lossTimer=0,frameDirty=true;
const rackYaw=THREE.MathUtils.degToRad(59), rackElev=THREE.MathUtils.degToRad(19);
const cellWidth=5.24, cellPitch=.62;
function standard(color, roughness=.52, metalness=.03) {
  return softwareRaster?new THREE.MeshLambertMaterial({color}):new THREE.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.44});
}
function quad(w,h,color,x,y,z){
 const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color, toneMapped:false}));
 m.position.set(x,y,z);return m;
}
function init(container){
 if(renderer||stage.failed)return stage;
 root=container;
 try {
  initializeScene();
  stage.loaded=true;
  stage.ready=Promise.resolve(true);
 } catch(error) {
  renderer?.dispose();
  renderer?.domElement.remove();
  failStage(error);
 }
 return stage;
}
function failStage(error){
 if(stage.failed)return;
 console.warn('Archive renderer unavailable',error);
 stage.failed=true;stage.loaded=false;stage.ready=Promise.resolve(false);
 window.dispatchEvent(new Event('archive-stage-unavailable'));
}
function initializeScene(){
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 softwareRaster=/swiftshader|llvmpipe|softpipe|software raster|microsoft basic render/i.test(gpu);
 const cv=renderer.domElement;
 cv.setAttribute('aria-hidden','true');Object.assign(cv.style,{width:'100%',height:'100%',display:'block',pointerEvents:'none'});
 root.append(cv);renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 renderer.shadowMap.enabled=!softwareRaster;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.setPixelRatio(1);
 if(!softwareRaster)setupComposite();
 scene=new THREE.Scene();scene.background=rackSky.clone();
 scene.fog=new THREE.Fog(scene.background.clone(),55,76);
 camera=new THREE.OrthographicCamera(-6,6,3.65,-3.65,.1,150);
 studio();
 field=new THREE.Group();scene.add(field);
 buildArray();
 buildPhotoCases();
 cassette=new THREE.Group();scene.add(cassette);
 makeCover();
 screenGroup=new THREE.Group();screenGroup.add(cover,slotLabel);scene.add(screenGroup);
 buildFilmFiles();
 if(galleryRequested)prepareGallery();
 const observer=new ResizeObserver(()=>{
  frameDirty=true;lastKey='';render(last);
  if(last.phase==='gallery')window.StillGallery?.render();
 });
 observer.observe(root);observer.observe(document.getElementById('film-hit'));
 cv.addEventListener('webglcontextlost',event=>{
  event.preventDefault();contextLost=true;stage.loaded=false;clearTimeout(lossTimer);
  lossTimer=setTimeout(()=>{if(contextLost)failStage('WebGL context lost')},2600);
 });
 // Three recreates its renderer state first. Existing geometry, uniforms and
 // source media are retained, so the first restored frame uses the same pose.
 cv.addEventListener('webglcontextrestored',()=>{
  clearTimeout(lossTimer);contextLost=false;stage.failed=false;stage.loaded=true;stage.ready=Promise.resolve(true);
  frameDirty=true;lastKey='';lastProgress=-1;
  renderer.shadowMap.enabled=!softwareRaster;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  if(videoTexture)videoTexture.needsUpdate=true;
  render(last);if(last.phase==='gallery')window.StillGallery?.render();
  if(!stage.failed)window.dispatchEvent(new Event('archive-stage-restored'));
 });
 cv.style.visibility='hidden';
}
// Upload one resource per idle turn. Never repaint the live canvas to warm the gallery.
async function prepareGalleryAtIdle(){
 const jobs=[],maps=new Set();
 for(const {g} of photoCases)g.traverse(mesh=>{
   if(mesh.material?.map)maps.add(mesh.material.map);
 });
 for(const map of maps){
   // Request asynchronous decode before the driver's first texture upload.
   if(map.image?.decode)await map.image.decode().catch(()=>{});
   jobs.push(()=>renderer.initTexture(map));
 }
 const app=root.closest('#experience');
 const idle=window.requestIdleCallback?.bind(window)??(cb=>setTimeout(()=>cb({timeRemaining:()=>16}),32));
 function schedule(){
   if(!jobs.length)return;
   idle(deadline=>{
     if(document.hidden){
       document.addEventListener('visibilitychange',schedule,{once:true});return;
     }
     const waiting=last.phase==='hero'||last.phase==='rack'||(last.phase==='gallery'&&!(last.fanProgress>0));
     if(!waiting||app?.dataset.busy==='true'){
       // Once the live gallery has drawn all its materials, it already owns these GPU resources.
       if(last.phase==='gallery'&&last.fanProgress>.02)return;
       setTimeout(schedule,170);return;
     }
     if(deadline.timeRemaining()<5){setTimeout(schedule,25);return;}
     const job=jobs.shift();
     Promise.resolve().then(job).then(schedule,error=>console.warn('Gallery GPU preparation',error));
   });
 }
 schedule();
}
function setupComposite(){
 const floatColor=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
 target=new THREE.WebGLRenderTarget(1,1,{type:floatColor?THREE.HalfFloatType:THREE.UnsignedByteType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const gl=renderer.getContext(),samples=gl.getInternalformatParameter(gl.RENDERBUFFER,floatColor?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
 target.samples=Array.from(samples||[]).some(n=>n>=2)?Math.min(2,renderer.capabilities.maxSamples):0;
 target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
 compositeScene=new THREE.Scene();compositeCamera=new THREE.Camera();
 grade=new THREE.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
   beauty:{value:target.texture}, depthMap:{value:target.depthTexture},extent:{value:new THREE.Vector2(12,7)},resolution:{value:new THREE.Vector2(1,1)},paper:{value:filmPaper},detail:{value:0},gallery:{value:0}},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
   precision highp float;
   varying vec2 st;
   uniform sampler2D beauty,depthMap;uniform vec2 extent,resolution;uniform vec3 paper;uniform float detail,gallery;
   float depth(vec2 q){return mix(.1,150.,texture2D(depthMap,q).x);}
   vec3 viewPos(vec2 q){return vec3((q-.5)*extent,-depth(q));}
   void main(){
     vec3 center=viewPos(st);vec3 N=normalize(cross(dFdx(center),dFdy(center)));
     float ao=0.;
     for(int i=0;i<12;i++){
      float f=float(i);float a=f*2.39996;
      vec2 dv=vec2(cos(a),sin(a))*(.12+.052*f)/extent;
      vec3 delta=viewPos(clamp(st+dv,.0002,.9998))-center;
      float ds=length(delta);float attenuation=(1.-smoothstep(.05,1.55,ds));
      ao+=max(0.,dot(N,delta/max(ds,.00001))-.065)*attenuation*smoothstep(.045,.12,ds);
     }
     ao=clamp(ao*.15,0.,.45);
     float blur=mix(.16,2.9,smoothstep(2.1,15.,abs(-center.z-60.))) * min(1.5,resolution.y/800.);
     vec2 off=blur/resolution;
     vec3 base=texture2D(beauty,st).rgb*.28;
     base+=(texture2D(beauty,st+off*vec2(.76,.57)).rgb+texture2D(beauty,st-off*vec2(.76,.57)).rgb
      +texture2D(beauty,st+off*vec2(-.68,.79)).rgb+texture2D(beauty,st-off*vec2(-.68,.79)).rgb)*.18;
     base*=1.-ao*vec3(.78,.88,1.);
     float top=smoothstep(.63,1.,st.y)*(1.-detail);
     float veil=mix(.055,.017,gallery)+.11*top;
     base=mix(base,vec3(.83,.81,.76),veil);
     gl_FragColor=vec4(base,1.);
     #include <tonemapping_fragment>
     // Photograph pixels carry a mask in the off-screen alpha channel. Preserve source sRGB.
     vec4 original=texture2D(beauty,st);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,original.rgb,1.-smoothstep(.10,.96,original.a));
     if(original.a>.99 && texture2D(depthMap,st).x>=.99999){
       gl_FragColor.rgb=mix(gl_FragColor.rgb,paper,smoothstep(.20,.94,detail));
     }
     #include <colorspace_fragment>
   }`});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),grade);
 screen.frustumCulled=false;compositeScene.add(screen);
}
function studio(){
 if(!softwareRaster){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const c=canvas.getContext('2d'), grad=c.createLinearGradient(0,0,0,128);
  grad.addColorStop(0,'#fdfbf4');grad.addColorStop(.45,'#e2e0d9');grad.addColorStop(.54,'#9c998e');grad.addColorStop(.83,'#bcb6aa');grad.addColorStop(1,'#d6d2c7');
  c.fillStyle=grad;c.fillRect(0,0,256,128);c.fillStyle='#fff';c.fillRect(12,18,38,84);c.fillRect(139,35,54,11);
  const env=new THREE.CanvasTexture(canvas);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;
  scene.environment=env;scene.environmentIntensity=.72;
 }
 scene.add(new THREE.HemisphereLight(0xfffbf5,0xb4a390,.92));
 const key=new THREE.DirectionalLight(0xfff6e7,1.67);key.position.set(-7,14,-3);scene.add(key);
 key.castShadow=true;const sc=key.shadow.camera;Object.assign(sc,{left:-13,right:13,top:12,bottom:-12,near:.5,far:48});sc.updateProjectionMatrix();
 key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00023;key.shadow.normalBias=.017;
 const fill=new THREE.DirectionalLight(0xf9fbff,.48);fill.position.set(5,7,7);scene.add(fill);
 studioFloor=new THREE.Mesh(new THREE.PlaneGeometry(180,180),standard('#ded5c8',.95));
 studioFloor.rotation.x=-Math.PI/2;studioFloor.position.y=-2.15;studioFloor.receiveShadow=true;scene.add(studioFloor);
}
// Three coaxial bevel rings create specular highlights around the four radiused edges.
// Array copies use these low-detail shells; the extracted object keeps its machined GLB.
function beveled(width,height,depth,bevel){
 const pos=[],colors=[],indices=[], radius=.045;
 const loops=[[-depth/2,bevel],[bevel-depth/2,0],[depth/2-bevel,0],[depth/2,bevel]];
 const verts=[];
 for(const [z,inset] of loops){
  let ring=[];
  for(let corner=0;corner<4;corner++){
   const signs=[[1,1],[-1,1],[-1,-1],[1,-1]][corner];
   for(let j=0;j<=3;j++){
    const ang=(corner*90+j*30)*Math.PI/180;
    ring.push([(width/2-radius-inset)*signs[0]+radius*Math.cos(ang),(height/2-radius-inset)*signs[1]+radius*Math.sin(ang),z]);
   }
  } verts.push(ring);
 }
 const add=(p,g)=>{pos.push(...p);colors.push(g,g*.991+.009,g*.979+.021);return pos.length/3-1;};
 for(let b=0;b<3;b++){
  const n=verts[b].length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n,q=[verts[b][i],verts[b][j],verts[b+1][j],verts[b+1][i]];
   const k=q.map(p=>add(p,.78+.22*smooth(p[1]/height+.5)));
   indices.push(k[0],k[1],k[2],k[0],k[2],k[3]);
  }
 }
 for(let side=0;side<2;side++){
  const ring=verts[side?3:0], mid=add([0,0,ring[0][2]],.94);
  const ix=ring.map(p=>add(p,.81+.19*smooth(p[1]/height+.5)));
  for(let i=0;i<ix.length;i++){let j=(i+1)%ix.length;indices.push(mid,ix[side?i:j],ix[side?j:i]);}
 }
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function fieldHeight(row,lane,focus,time,sway=collection){
 const distance=row-focus,laneDistance=Math.abs(lane-focusLane);
 const shoulder=1.32*Math.exp(-Math.abs(distance)/4.65-laneDistance*1.55);
 // A slow wave travels both along and between the physical racks.
 // The selected crest remains registered with its own recessed slot.
 const freedom=mix(smooth((Math.abs(distance)*.60+laneDistance*1.55)/3.15),1,.38*sway);
 const wave=.39*Math.sin(row*.44-lane*.86-time*1.69)
          +.16*Math.sin(row*.24+lane*1.26-time*.87);
 return -1.63+shoulder+freedom*(wave+.07*Math.sin(row*.38+lane*1.49));
}
function selectionWeight(row,lane,focus){return smooth(1-Math.abs(lane-focusLane))*smooth(1-Math.abs(row-focus)/2);}
function locateCell(row,lane,focus,time){
 const y=fieldHeight(row,lane,focus,time)+.26*selectionWeight(row,lane,focus);
 return [lane*cellWidth,y,row*cellPitch];
}
function buildArray(){
 const cells=[];
 for(let lane=-4;lane<=4;lane++)for(let row=-22;row<=22;row++){
  cells.push([row,lane]);
 }
 sourceCells=cells;
 const geom=softwareRaster?new THREE.BoxGeometry(5,3.7,.36):beveled(5,3.7,.36,.025);
 const caseMat=standard('#e1d5c4',.40,.05);caseMat.vertexColors=!softwareRaster;
 const group=(geometry,mat,offsets,cast=false)=>{
   const inst=new THREE.InstancedMesh(geometry,mat,cells.length*offsets.length);
   const m=new THREE.Matrix4();let k=0;
   for(const [row,lane] of cells)for(const [a,b,c] of offsets){
    const [x,y,z]=locateCell(row,lane,filmRows[0],0,0);
    m.makeTranslation(x+a,y+b,z+c);inst.setMatrixAt(k++,m);
   }
   inst.computeBoundingSphere();inst.frustumCulled=false;inst.castShadow=cast;inst.receiveShadow=true;field.add(inst);rackBatches.push({inst,offsets});
 };
 group(geom,caseMat,[[0,1.85,0]],true);
 if(softwareRaster)return;
 const coverMat=standard('#f0e8dd',.32,.035);coverMat.vertexColors=true;
 const boltMat=standard('#9c9991',.29,.62);
 const boltGeo=new THREE.SphereGeometry(.025,8,4);
 group(beveled(4.982,3.685,.036,.01),coverMat,[[0,1.85,.181]]);
 group(boltGeo,boltMat,[[-2.428,3.599,.198],[-2.428,.10,.198],[2.428,3.599,.198],[2.428,.10,.198]]);
 // Two metal screw heads along the exposed spine are visible before extraction.
 const sideScrew=new THREE.CylinderGeometry(.029,.034,.018,8);sideScrew.rotateZ(Math.PI/2);
 group(sideScrew,boltMat,[[-2.50,3.594,-.036],[-2.5,.095,-.036]]);
 renderer.shadowMap.needsUpdate=true;
}
function cullRack(focus,time){
 rackFrustum.setFromProjectionMatrix(rackProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const visible=[];
 for(const [row,lane] of sourceCells){
   if(lane===0 && filmRows.includes(row))continue;
   if(lane===galleryLane&&galleryRows.includes(row-galleryAnchor))continue;
   const pos=locateCell(row,lane,focus,time);
   rackTest.center.set(pos[0],pos[1]+1.85+field.position.y,pos[2]);
   if(rackFrustum.intersectsSphere(rackTest))visible.push(pos);
 }
 for(const {inst,offsets} of rackBatches){
   let i=0;
   for(const [x,y,z] of visible)for(const [a,b,c] of offsets)
     inst.setMatrixAt(i++,rackTransform.makeTranslation(x+a,y+b,z+c));
   inst.count=i;inst.instanceMatrix.needsUpdate=true;
 }
}
function project(x,y,z){
 const q=projectPoint.set(x,y,z).project(camera);
 return {x:.5+.5*q.x,y:.5-.5*q.y};
}
function getBounds(x,y,z){
 const quad=[project(x-2.5,y+3.7,z),project(x+2.5,y+3.7,z),project(x+2.5,y,z),project(x-2.5,y,z)];
 const xs=quad.map(p=>p.x),ys=quad.map(p=>p.y);
 return {x:(xs[0]+xs[2])*.5,y:(ys[0]+ys[2])*.5,width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys),
 topX:(xs[0]+xs[1])*.5,topY:(ys[0]+ys[1])*.5,quad};
}
function printTexture(width,height,paint){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 paint(canvas.getContext('2d'),width,height);
 const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
 map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return map;
}
function laminateArt(c,w,h){
 const grad=c.createLinearGradient(0,h,w,0);grad.addColorStop(0,'#e8dece');grad.addColorStop(.42,'#fbf6ee');grad.addColorStop(.70,'#eee5d8');grad.addColorStop(1,'#f8f4e9');c.fillStyle=grad;c.fillRect(0,0,w,h);
 const cx=w*.61,cy=h*.465,r=h*.615;
 c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();
 const gloss=c.createConicGradient(-.68,cx,cy);
 [[0,'#e1d6c6'],[.11,'#fbf5e9'],[.22,'#eee5d8'],[.38,'#eae0d1'],[.49,'#fff9ed'],[.56,'#e8decf'],[.69,'#dfd5c4'],[.84,'#f6f1e5'],[1,'#e1d6c6']].forEach(([p,k])=>gloss.addColorStop(p,k));
 c.fillStyle=gloss;c.fillRect(0,0,w,h);
 for(let radius=38;radius<r;radius+=3.3){c.strokeStyle=radius%8<4?'rgba(255,251,238,.24)':'rgba(123,111,88,.13)';c.lineWidth=.82;c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.stroke();}
 c.restore();c.strokeStyle='#d1c8b7';c.lineWidth=3;c.strokeRect(15,15,w-30,h-30);
}
function buildPhotoCases(){
 const shellG=beveled(5,3.7,.31,.027),skinG=beveled(4.963,3.665,.036,.014);
 const frameG=new THREE.BoxGeometry(.114,3.60,.042), fastG=new THREE.SphereGeometry(.032,10,6),boltM=standard('#7f827b',.24,.78);
 const photoMatte=standard('#eee7dc',.51,.15),aluminium=standard('#baa57c',.29,.58);
 const laminate=printTexture(960,710,laminateArt);
 // A recessed window leaves the original RGB photograph uncovered by glazing.
 const outline=new THREE.Shape();
 outline.moveTo(-2.41,-1.765);outline.lineTo(2.41,-1.765);outline.lineTo(2.41,1.765);outline.lineTo(-2.41,1.765);outline.closePath();
 const hole=new THREE.Path();hole.moveTo(-2.054,-1.185);hole.lineTo(-2.054,1.593);hole.lineTo(2.254,1.593);hole.lineTo(2.254,-1.185);hole.closePath();outline.holes.push(hole);
 const tagHole=new THREE.Path();tagHole.moveTo(-2.03,-1.648);tagHole.lineTo(-2.03,-1.270);tagHole.lineTo(2.24,-1.270);tagHole.lineTo(2.24,-1.648);tagHole.closePath();outline.holes.push(tagHole);
 const glazeG=new THREE.ExtrudeGeometry(outline,{depth:.024,bevelEnabled:true,bevelSize:.010,bevelThickness:.010,bevelSegments:2,curveSegments:2});
 const glazeM=softwareRaster?new THREE.MeshPhongMaterial({color:'#fffaf0',transparent:true,opacity:.16,depthWrite:false,shininess:65}):new THREE.MeshPhysicalMaterial({color:'#fffaf0',metalness:.06,roughness:.23,transparent:true,opacity:.16,depthWrite:false,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.0});
 for(let i=0;i<stills.length;i++){
  const g=new THREE.Group();g.visible=false;field.add(g);
  const shellM=standard('#ece3d6',.40,.05);shellM.vertexColors=true;
  const body=new THREE.Mesh(shellG,shellM);body.castShadow=true;body.receiveShadow=true;g.add(body);
  const topM=standard('#f3ece2',.32,.035);topM.vertexColors=true;
  const skin=new THREE.Mesh(skinG,topM);skin.position.z=.152;skin.receiveShadow=true;g.add(skin);
  const detail=new THREE.Group();g.add(detail);
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(4.83,3.54),softwareRaster?new THREE.MeshLambertMaterial({map:laminate}):new THREE.MeshStandardMaterial({map:laminate,roughness:.4,metalness:.05}));plate.position.z=.176;plate.receiveShadow=true;detail.add(plate);
  const glaze=new THREE.Mesh(glazeG,glazeM);glaze.position.z=.204;detail.add(glaze);
  const spine=new THREE.Mesh(frameG,aluminium);spine.position.set(-2.31,0,.191);spine.castShadow=true;detail.add(spine);
  // The recessed mat and printed strip share the case's warm ivory finish.
  const matte=new THREE.Mesh(new THREE.BoxGeometry(4.19,2.76,.020),photoMatte);matte.position.set(.102,.205,.193);matte.receiveShadow=true;detail.add(matte);
  const lip=new THREE.Mesh(new THREE.BoxGeometry(4.23,2.804,.018),standard('#b2ac96',.29,.51));lip.position.set(.102,.205,.181);detail.add(lip);
  const ink=printTexture(1024,100,(c,w,h)=>{
   c.fillStyle='#e9e2d6';c.fillRect(0,0,w,h);c.fillStyle='#777264';c.fillRect(0,0,w,2);c.fillStyle='#353a34';
   c.font='600 42px "Microsoft YaHei",sans-serif';c.fillText(stills[i].title,16,67);
   c.font='27px Consolas,monospace';c.textAlign='right';c.fillText(String(i+1).padStart(2,'0')+' / 06',w-20,64);
  });
  const tag=new THREE.Mesh(new THREE.PlaneGeometry(4.18,.35),softwareRaster?new THREE.MeshLambertMaterial({map:ink}):new THREE.MeshStandardMaterial({map:ink,roughness:.48,metalness:.045}));
  tag.position.set(.102,-1.46,.19);tag.receiveShadow=true;detail.add(tag);
  const screws=new THREE.InstancedMesh(fastG,boltM,4);
  for(const [j,xy] of [[0,[-2.31,1.702]],[1,[-2.31,-1.702]],[2,[2.36,1.70]],[3,[2.36,-1.70]]])screws.setMatrixAt(j,new THREE.Matrix4().makeTranslation(xy[0],xy[1],.196));
  g.add(screws);
  const picM=new THREE.MeshBasicMaterial({color:0xffffff,map:laminate,toneMapped:false});
  picM.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\n gl_FragColor.a=.04;');};
  const pic=new THREE.Mesh(new THREE.PlaneGeometry(1,1),picM);pic.visible=false;pic.position.set(.102,.205,.210);detail.add(pic);
  // Keep the slot's edge in the material both at rest and in motion. A fixed
  // shader variant can be compiled at idle, including before the first reveal.
  const revealUniform={value:new THREE.Vector4(0,1,0,0)};
  for(const surface of detail.children){
   if(surface.material===aluminium||surface.material===photoMatte||surface.material===glazeM)surface.material=surface.material.clone();
   const material=surface.material,prepare=material.onBeforeCompile,originalKey=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>originalKey+'/archive-slot';
   material.onBeforeCompile=(shader,r)=>{
    prepare.call(material,shader,r);
    shader.uniforms.archiveSlot=revealUniform;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform vec4 archiveSlot; varying float exposedHeight;')
      .replace('#include <project_vertex>','#include <project_vertex>\nexposedHeight=dot(archiveSlot,modelMatrix*vec4(transformed,1.0));');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float exposedHeight;')
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(exposedHeight<0.0)discard;');
   };
  }
  const indexMap=printTexture(896,112,(ctx,w,h)=>{
   ctx.fillStyle='#282a25';ctx.font='bold 58px Arial';ctx.fillText('STILL  '+String(i+1).padStart(2,'0'),12,73);
   ctx.font='23px monospace';ctx.fillText('CZW   /   IMAGE ARCHIVE',470,69);ctx.fillRect(12,92,w-26,3);
  });
  const marker=new THREE.Mesh(new THREE.PlaneGeometry(4.10,.51),new THREE.MeshBasicMaterial({map:indexMap,transparent:true,depthWrite:false,toneMapped:false}));
  marker.name='still-slot-'+(i+1);marker.position.set(0,1.42,.217);g.add(marker);
  const item={g,detail,pic,revealUniform,marker,indexMap,ready:false};
  item.loadPhoto=()=>window.StillGallery.bindTexture(i,image=>{
   let map=new THREE.Texture(image);map.needsUpdate=true;
   map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   const ratio=map.image.naturalWidth/map.image.naturalHeight;const pw=Math.min(4.15,2.713*ratio);
   if(softwareRaster){
    const thumb=document.createElement('canvas'),s=Math.min(1,550/Math.max(map.image.naturalWidth,map.image.naturalHeight));
    thumb.width=Math.max(1,Math.round(map.image.naturalWidth*s));thumb.height=Math.max(1,Math.round(map.image.naturalHeight*s));
    thumb.getContext('2d').drawImage(map.image,0,0,thumb.width,thumb.height);map.dispose();map=new THREE.CanvasTexture(thumb);
    map.colorSpace=THREE.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=THREE.LinearFilter;
   }
   pic.scale.set(pw,pw/ratio,1);pic.material.map=map;pic.material.needsUpdate=true;item.ready=true;lastKey='';
   // Reduced motion has no idle frame loop to pick up a late image or retry.
   if(last.phase==='gallery'&&last.reducedMotion&&!document.hidden)requestAnimationFrame(()=>render(last));
  });
  
  photoCases.push(item);
 }
}
function prepareGallery(){
 galleryRequested=true;
 if(!photoCases.length||stage.failed)return;
 if(!galleryLoading){
  galleryLoading=Promise.all(photoCases.map(item=>item.loadPhoto())).then(()=>{
   if(!softwareRaster)prepareGalleryAtIdle();
  });
 }
 return galleryLoading;
}
const lanePitch=.58, safeShelfTop=4.40;
const {depthRank,timings,openingArc,sleeveWidth,viewportShape}=window.PortfolioFanLayout;
const parkingLabels=stills.map((_,i)=>i).sort((a,b)=>depthRank(a,0)-depthRank(b,0));
function galleryLiftHeight(focus,time){
 let lowest=Infinity;
 for(const row of galleryRows)lowest=Math.min(lowest,locateCell(galleryAnchor+row,galleryLane,focus,time)[1]);
 return Math.max(3.8,safeShelfTop+.16-lowest);
}
function posePhotoCases(focus,time,aim,right,vup,direction,span,aspect,motion,liftHeight){
 const {active,fanIndex,lift,turn,spread,exchange:f}=motion;
 const cw=sleeveWidth(span*aspect,span),ch=cw*.6875,widthFraction=cw/(span*aspect);
 const baseline=galleryRows.map(row=>{
   const [x,y,z]=locateCell(galleryAnchor+row,galleryLane,focus,time);
   return V(x,y+1.85+liftHeight*lift,z);
 });
 const mean=baseline.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/6);
 const fromViewport=(x,y,z)=>aim.clone().addScaledVector(right,(x-.5)*span*aspect).addScaledVector(vup,(.5-y)*span).addScaledVector(direction,z);
 const center=mean.clone().lerp(fromViewport(.5,.419,2.4),turn);
 const stackQ=identityRotation.clone().slerp(camera.quaternion,turn);
 const packedScale=V(mix(1,cw/5,turn),mix(1,ch/3.7,turn),1);
 let lowerEdge=Infinity;
 for(let i=0;i<photoCases.length;i++){
   const {g,detail,pic}=photoCases[i],rank=depthRank(i,active);
   const local=baseline[rank].clone().sub(mean).lerp(V(-.035*rank,.023*rank,(2.5-rank)*lanePitch),turn);
   const shape=viewportShape(i,fanIndex,f,widthFraction,aspect),arc=openingArc(spread,shape);
   // All six sleeves open in the same moving plane. Roll cannot pitch a corner
   // into a neighbor when the last part of the turn overlaps the first fan motion.
   const target=V((shape.x-.5)*span*aspect,(.419-shape.y)*span,(2.5-shape.rank)*lanePitch);
   local.lerp(target,arc.amount);local.y+=arc.rise*span;
   g.position.copy(center).add(local.applyQuaternion(stackQ));
   g.quaternion.copy(stackQ).multiply(new THREE.Quaternion().setFromAxisAngle(zAxis,shape.roll*arc.amount));
   g.scale.copy(packedScale).lerp(V(cw*shape.scale/5,ch*shape.scale/3.7,1),arc.amount);
   const verticalRadius=2.51*g.scale.x*Math.abs(V(1,0,0).applyQuaternion(g.quaternion).y)
     +1.86*g.scale.y*Math.abs(V(0,1,0).applyQuaternion(g.quaternion).y)
     +.25*Math.abs(zAxis.clone().applyQuaternion(g.quaternion).y);
   lowerEdge=Math.min(lowerEdge,g.position.y-verticalRadius);
   detail.visible=lift>0;pic.visible=photoCases[i].ready;g.visible=true;g.userData.fanLayer=shape.rank;
   // The visible index is a parking slot label. The photograph has its own
   // printed title inside the sleeve. Returning from any fan selection leaves
   // the same labeled rack before another collection is opened.
   const marker=photoCases[i].marker,parking=parkingLabels[rank];
   if(marker.material.map!==photoCases[parking].indexMap){
    marker.material.map=photoCases[parking].indexMap;marker.name='still-slot-'+(parking+1);
   }
   marker.material.opacity=interval(collection,.04,.72)*(1-interval(lift,0,.25));
   marker.visible=marker.material.opacity>.001;
 }
 // A shift along an orthographic view ray preserves every screen corner while keeping the whole deck above the rack.
 const clearance=lift>=.999?Math.max(0,safeShelfTop-lowerEdge)/direction.y:0;
 const revealY=1.88-Math.min(3.76,lift*liftHeight);
 gallerySlots=photoCases.map(({g,revealUniform},i)=>{
   if(clearance>0)g.position.addScaledVector(direction,clearance);
   const normal=V(0,1,0).applyQuaternion(g.quaternion);
   revealUniform.value.set(normal.x,normal.y,normal.z,-normal.dot(g.position)-revealY*g.scale.y);
   g.updateMatrixWorld(true);
   const q=[[-2.5,1.85],[2.5,1.85],[2.5,-1.85],[-2.5,-1.85]].map(([x,y])=>{
     const p=V(x,y,.211).applyMatrix4(g.matrixWorld).project(camera);return {x:.5+.5*p.x,y:.5-.5*p.y};
   });
   const xs=q.map(p=>p.x),ys=q.map(p=>p.y);
   return {solid:true,row:galleryAnchor+galleryRows[depthRank(i,active)],lane:galleryLane,visible3D:true,quad:q,x:(xs[0]+xs[2])*.5,y:(ys[0]+ys[2])*.5,
     width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys),lift,turn,spread,
     layer:g.userData.fanLayer};
 });
}
async function loadCassette(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),25000);
 let b;
 try{
  const response=await fetch(new URL('./models/archive-cassette.glb?v=bf2a78f1ab',import.meta.url),{signal:controller.signal});
  if(!response.ok)throw new Error('Model HTTP '+response.status);
  b=await response.arrayBuffer();
 }finally{
  clearTimeout(timeout);
 }
 const v=new DataView(b);
 if(v.getUint32(0,true)!==0x46546c67)throw Error('Invalid GLB');
 const n=v.getUint32(12,true), desc=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n)));
 const binOffset=28+n, size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 const typed={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
 function attribute(index){
  const a=desc.accessors[index],view=desc.bufferViews[a.bufferView],C=typed[a.componentType],elements=size[a.type];
  const buf=new C(b,binOffset+(view.byteOffset||0)+(a.byteOffset||0),a.count*elements);
  return new THREE.BufferAttribute(buf,elements);
 }
 const colors={Frosted_Polymer:'#faf8f2',Ivory_Edges:'#e6ddce',Optical_Diffuser:'#d6cbbb',Internal_Ceramic:'#b6aa9d',Optical_Edges:'#cabbac',Subsurface_Optics:'#baaea0',Optical_Film_Edge:'#cec1af',Amber_Optical_Inlay:'#baa57b',Optical_Film:'#cabeaa',Case_Engraving:'#cac3b8',Case_Engraving_Highlight:'#f2ece1',Titanium_Fasteners:'#938e87',Champagne_Index:'#c9b382',Index_Inlay:'#c0ab77'};
 const surfaces=[];
 for(const node of desc.nodes){
  const name=node.name.replace(/\.\d+$/,'');
  if(!(name in colors))continue;
  if(softwareRaster && !['Frosted_Polymer','Ivory_Edges','Optical_Diffuser','Titanium_Fasteners','Index_Inlay','Subsurface_Optics','Champagne_Index'].includes(name))continue;
  const p=desc.meshes[node.mesh].primitives[0],g=new THREE.BufferGeometry();
  g.setAttribute('position',attribute(p.attributes.POSITION));
  g.setAttribute('normal',attribute(p.attributes.NORMAL));g.setIndex(attribute(p.indices));
  const m=standard(colors[name],name==='Titanium_Fasteners'?.29:.38,name==='Titanium_Fasteners'?.67:.08);
  if(name==='Frosted_Polymer'){m.transparent=true;m.opacity=.20;m.depthWrite=false;}
  const mesh=new THREE.Mesh(g,m);mesh.userData.surface=name;mesh.receiveShadow=true;mesh.castShadow=name==='Optical_Diffuser';
  if(name==='Frosted_Polymer')mesh.renderOrder=1;
  surfaces.push(mesh);
 }
 if(!surfaces.length)throw new Error('Model contains no cassette surfaces');
 const structural=new Set(['Frosted_Polymer','Ivory_Edges','Optical_Diffuser','Titanium_Fasteners','Index_Inlay']);
 for(const [index,item] of filmFiles.entries()){
  item.file.getObjectByName('folio-shell').removeFromParent();
  for(const surface of surfaces){
   const mesh=index===0?surface:surface.clone();
   item.file.add(mesh);
   if(!structural.has(mesh.userData.surface))item.optics.push(mesh);
  }
 }
 meshCount=surfaces.length;modelReady=true;lastProgress=-1;lastKey='';
 if(!document.hidden&&!contextLost&&hiddenFilm<0)render(last);
 root.dispatchEvent(new CustomEvent('archive-model-loaded',{bubbles:true}));
}
function makeCover(){
 strip=new THREE.Mesh(new THREE.BoxGeometry(.105,3.62,.016),standard('#c3a360',.30,.48));
 strip.name='folio-index-strip';strip.position.set(-2.255,1.85,.214);cassette.add(strip);
 labelCanvas=document.createElement('canvas');labelCanvas.width=1024;labelCanvas.height=128;
 const ink=new THREE.CanvasTexture(labelCanvas);ink.colorSpace=THREE.SRGBColorSpace;
 label=new THREE.Mesh(new THREE.PlaneGeometry(4.36,.53),new THREE.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,toneMapped:false}));
 label.name='folio-label';label.position.set(.085,3.28,.226);label.renderOrder=3;cassette.add(label);
 const keyline=quad(4.42,2.51,0xaca99a,.10,1.82,.221);cassette.add(keyline);
 cover=quad(4.38,2.465,0xf0ede6,.10,1.82,.227);cover.material.transparent=true;cover.material.depthWrite=false;cover.renderOrder=3;cassette.add(cover);
 slotLabel=keyline;slotLabel.material.transparent=true;slotLabel.material.depthWrite=false;slotLabel.renderOrder=2;
}
function updateLabel(index,canvas,plane){
 const c=canvas.getContext('2d');c.clearRect(0,0,1024,128);c.fillStyle='#222822';
 c.font='680 41px Arial';c.fillText('CZW    /    FILM '+String(index+1).padStart(2,'0'),0,73);
 c.font='20px monospace';c.fillText('MOTION ARCHIVE',820,71);
 c.fillRect(0,92,1024,2);plane.material.map.needsUpdate=true;
}
function buildFilmFiles(){
 // Start with the same reusable shell as the surrounding rack. The detailed
 // model replaces only these surfaces, leaving each film's pose and media intact.
 const rackShell=rackBatches[0].inst;
 const shell=new THREE.Mesh(rackShell.geometry,rackShell.material);
 shell.name='folio-shell';shell.position.y=1.85;shell.castShadow=true;shell.receiveShadow=true;
 cassette.add(shell);
 for(let i=0;i<filmRows.length;i++){
   // Each film has a persistent physical slot; moving the crest never teleports the selected geometry.
   const file=i===0?cassette:cassette.clone(true);
   const tag=file.getObjectByName('folio-label'),bar=file.getObjectByName('folio-index-strip');
   const canvas=i?document.createElement('canvas'):labelCanvas;
   if(i){
     canvas.width=1024;canvas.height=128;
     tag.material=tag.material.clone();tag.material.map=new THREE.CanvasTexture(canvas);tag.material.map.colorSpace=THREE.SRGBColorSpace;
     bar.material=bar.material.clone();scene.add(file);
   }
   updateLabel(i,canvas,tag);
   filmFiles.push({file,tag,bar,optics:[]});
 }
}
function updateCover(media,index,progress){
 const isVideo=media?.tagName==='VIDEO';
 const valid=media&&(isVideo?media.readyState>=2:media.complete&&media.naturalWidth>0);
 // Reuse a paused frame only for the same film. On a slow connection a
 // different film's poster and preview may both still be unavailable.
 if(!valid){
  if(index===mediaIndex||progress<.42)return false;
  videoTexture?.dispose();selectedMedia=null;mediaIndex=index;
  videoTexture=printTexture(768,432,(c,w,h)=>{
   c.fillStyle='#ebe8de';c.fillRect(0,0,w,h);c.fillStyle='#171b16';c.textAlign='center';
   c.font='700 42px "Microsoft YaHei",sans-serif';c.fillText('点击唱片观看完整影片',w/2,h/2+14);
  });
  cover.material.map=videoTexture;cover.material.color.set(0xffffff);cover.material.needsUpdate=true;
  return true;
 }
 if(media!==selectedMedia){
  if(videoTexture)videoTexture.dispose();
  selectedMedia=media;mediaIndex=index;
  videoTexture=isVideo?new THREE.VideoTexture(media):new THREE.Texture(media);
  videoTexture.colorSpace=THREE.SRGBColorSpace;
  videoTexture.minFilter=THREE.LinearFilter;videoTexture.magFilter=THREE.LinearFilter;
  videoTexture.generateMipmaps=false;videoTexture.needsUpdate=true;
  cover.material.map=videoTexture;cover.material.color.set(0xffffff);cover.material.needsUpdate=true;
  const nativeAspect=(isVideo?media.videoWidth:media.naturalWidth)/(isVideo?media.videoHeight:media.naturalHeight);
  const faceAspect=4.38/2.465;
  videoTexture.repeat.set(Math.min(1,faceAspect/nativeAspect),Math.min(1,nativeAspect/faceAspect));
  videoTexture.offset.set((1-videoTexture.repeat.x)/2,(1-videoTexture.repeat.y)/2);
  return true;
 }
 return false;
}
let detailFrame={x:.2975,y:.53,width:.5169},mastBottom=0;
function size(){
 const nw=root.clientWidth,nh=root.clientHeight;
 if(!nw||!nh)return false;
 if(frameDirty||w!==nw||h!==nh){
  frameDirty=false;
  w=nw;h=nh;
  // The button is also the responsive position of the physical 5 × 3.7 cover.
  const viewport=root.getBoundingClientRect(),frame=document.getElementById('film-hit').getBoundingClientRect();
  mastBottom=(document.querySelector('.mast').getBoundingClientRect().bottom-viewport.top)/h;
  if(frame.width>0)detailFrame={x:(frame.x-viewport.x+frame.width/2)/w,
    y:(frame.y-viewport.y+frame.height/2)/h,width:frame.width/w};
  const budget=Math.sqrt((softwareRaster?116000:1700000)/(w*h));renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45,budget));
  renderer.setSize(w,h,false);const pixel=renderer.getPixelRatio();if(target){target.setSize(Math.round(w*pixel),Math.round(h*pixel));grade.uniforms.resolution.value.set(target.width,target.height);}lastKey='';
 }return true;
}
function render(state={}){
 try{return renderScene(state)}
 catch(error){failStage(error);return false}
}
function renderScene(state){
 last=state;if(!renderer||contextLost||stage.failed)return false;
 const phase=state.phase||'hero', index=Math.max(0,Math.min(4,state.index|0));
 if(phase==='hero'){renderer.domElement.style.visibility='hidden';return true;}
 renderer.domElement.style.visibility='visible';if(!size())return false;
 const gallery=phase==='gallery',p=phase==='film'?calm(Number(state.progress)||0):0;
 if(!gallery&&!modelRequested){
  modelRequested=true;
  loadCassette().catch(error=>console.warn('Using the built-in cassette shell',error));
 }
 if(gallery&&!galleryRequested)prepareGallery();
 collection=Number.isFinite(state.collectionProgress)?calm(state.collectionProgress):(gallery?1:0);
 focusLane=galleryLane*collection;
 const rawFan=gallery?calm(state.fanProgress??1):0,fan=smooth(rawFan);
 galleryPosition=Number.isFinite(state.galleryPosition)?Math.max(0,Math.min(5,state.galleryPosition)):galleryPosition;
 const now=Number.isFinite(state.time)?state.time:performance.now()/1000;
 const dt=lastClock==null?0:Math.max(0,Math.min(.07,now-lastClock));lastClock=now;
 if(Number.isFinite(state.selection))selection=Math.max(0,Math.min(4,state.selection));
 else if(p>.03||dt===0)selection=index;
 else selection=THREE.MathUtils.damp(selection,index,13,dt);
 const focus=mix(mix(filmRows[0],filmRows[4],selection/4),galleryCrest,collection),anchorRow=filmRows[index];
 const reduced=Boolean(state.reducedMotion);
 if(!reduced)animTime+=dt;
 const t=animTime;
 const mediaChange=phase==='film'&&updateCover(state.media,index,p);
 const ftime=selectedMedia?.currentTime??0;
 const key=[phase,index,galleryPosition,collection,p.toFixed(5),rawFan,selection.toFixed(4),t.toFixed(4),modelReady,w,h].join('/');
 if(key===lastKey&&!mediaChange&&(phase!=='film'||Math.abs(ftime-videoTime)<.00001))return true;
 lastKey=key;videoTime=ftime;
 const aspect=w/h;
 const orbit=interval(p,.145,1),lift=3.96*interval(p,.025,.56);
 const stacked=aspect<=1.1;
 const span0=Math.max(7.33,(stacked?5.1:8.5)/aspect);
 const span1=5/(detailFrame.width*aspect),span=mix(span0,span1,orbit);
 // The chosen case stays in its own physical slot. The supporting shelf and
 // adjacent files settle below the detail camera while it faces the cover.
 const clearDesk=interval(p,.38,.94),shelfY=-8.4*clearDesk;
 scene.background.copy(rackSky).lerp(filmPaper,clearDesk);
 field.position.y=shelfY;field.visible=clearDesk<1;
 studioFloor.position.y=-2.15+shelfY;studioFloor.visible=clearDesk<1;
 const yaw=rackYaw*(1-orbit),elev=rackElev*(1-orbit);
 const direction=V(-Math.sin(yaw)*Math.cos(elev),Math.sin(elev),Math.cos(yaw)*Math.cos(elev));
 const right=V().crossVectors(up,direction).normalize(),vup=V().crossVectors(direction,right);
 const base=fieldHeight(anchorRow,0,focus,t)+.26*selectionWeight(anchorRow,0,focus);
 const focusBase=fieldHeight(focus,focusLane,focus,t,0)+.26;
 for(let i=0;i<filmFiles.length;i++){
   const row=filmRows[i],resonance=selectionWeight(row,0,focus);
   const [x,y,z]=locateCell(row,0,focus,t,0);
   const {file,tag,bar,optics}=filmFiles[i];
   file.visible=i!==hiddenFilm&&(i===index||clearDesk<1);
   file.position.set(x,y+(i===index?lift:shelfY),z);
   bar.material.color.setRGB(mix(.68,.546,resonance),mix(.60,.366,resonance),mix(.46,.117,resonance));
   tag.material.opacity=1-interval(collection,.15,.88);
   for(const mesh of optics)mesh.visible=resonance>.17||(i===index&&collection<.65);
 }
 screenGroup.visible=index!==hiddenFilm;
 screenGroup.position.set(0,base+lift,anchorRow*cellPitch);
 const aim=V(focusLane*cellWidth,mix(focusBase,base,orbit)+1.85+lift*orbit,mix(focus,anchorRow,orbit)*cellPitch);
 const rackX=stacked?.49:mix(.414,.407,collection),rackY=stacked?mix(.36,.42,collection):mix(.467,.651,collection);
 const ratioX=mix(rackX,detailFrame.x,orbit),ratioY=mix(rackY,detailFrame.y,orbit);
 aim.addScaledVector(right,(.5-ratioX)*span*aspect);
 aim.addScaledVector(vup,(ratioY-.5)*span);
 const fanMotion=timings(rawFan,gallery?galleryPosition:0),liftHeight=galleryLiftHeight(focus,t);
 if(gallery)aim.y+=(1.06+liftHeight-3.8)*fanMotion.lift+3.99*fanMotion.track;
 camera.position.copy(aim).addScaledVector(direction,60);camera.up.set(0,1,0);camera.lookAt(aim);
 Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2});
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 displayBounds=phase==='film'?getBounds(0,base+lift,anchorRow*cellPitch+.205):null;
 if(field.visible){
  field.updateWorldMatrix(true,false);
  posePhotoCases(focus,t,aim,right,vup,direction,span,aspect,fanMotion,liftHeight);
 }else gallerySlots=[];
 // Keep the rising assembly below the mast in narrow or short viewports.
 // This translation is applied to the shared camera after posing the solids,
 // so the rack, foreground occluders and the projected interaction agree.
 const fit=Math.max(1-interval(aspect,1.1,1.4),1-interval(h,520,650));
 const framing=displayBounds?interval(p,0,.085)*(1-interval(p,.85,1)):
   gallery?interval(rawFan,0,.06)*(1-interval(rawFan,.48,.8)):0;
 if(fit*framing>0){
   const points=displayBounds?displayBounds.quad:gallerySlots.flatMap(slot=>slot.quad);
   const top=Math.min(...points.map(q=>q.y));
   const endTop=detailFrame.y-.37*detailFrame.width*aspect;
   const margin=displayBounds?Math.min(mastBottom+8/h,endTop-2/h):mastBottom+8/h;
   const gap=margin-top,soft=6/h;
   const extra=gap<=-soft?0:gap>=soft?gap:(gap+soft)**2/(4*soft);
   const shift=extra*fit*framing;
   if(shift>0){
     camera.position.addScaledVector(vup,span*shift);camera.updateMatrixWorld();
     if(displayBounds)displayBounds=getBounds(0,base+lift,anchorRow*cellPitch+.205);
     for(const slot of gallerySlots){slot.y+=shift;for(const q of slot.quad)q.y+=shift}
   }
 }
 scene.fog.near=mix(61.0,62.5,orbit);scene.fog.far=mix(73,78.5,orbit);
 cover.visible=mediaIndex===index&&!gallery;cover.material.opacity=interval(p,.42,.8);cover.material.depthWrite=cover.material.opacity>.99;
 slotLabel.visible=cover.visible;slotLabel.material.opacity=cover.material.opacity*.72;
 cullRack(focus,t);
 const shadowState=t+3*p+rawFan+2*collection;
 if(lastProgress<0||Math.abs(shadowState-lastProgress)>.14){
   renderer.shadowMap.needsUpdate=true;lastProgress=shadowState;
 }
 if(softwareRaster){
  renderer.render(scene,camera);triangleCount=renderer.info.render.triangles;drawCount=renderer.info.render.calls;return true;
 }
 grade.uniforms.extent.value.set(span*aspect,span);grade.uniforms.detail.value=orbit;grade.uniforms.gallery.value=fan;
 renderer.setRenderTarget(target);renderer.render(scene,camera);triangleCount=renderer.info.render.triangles;drawCount=renderer.info.render.calls+1;renderer.setRenderTarget(null);renderer.render(compositeScene,compositeCamera);return true;
}
// Ray-test only the displayed rack. An intervening case wins even when the
// pointer also lies inside the selected case's projected bounding rectangle.
const filmPickRay = new THREE.Raycaster();
const filmPickPoint = new THREE.Vector2();
function hitSelectedFilm(clientX,clientY,selectedIndex=last.index){
 if(!stage.loaded||!camera||hiddenFilm>=0||last.phase!=='rack')return false;
 if(!Number.isFinite(clientX)||!Number.isFinite(clientY)||!Number.isInteger(selectedIndex))return false;
 const chosen=filmFiles[selectedIndex]?.file,canvas=renderer.domElement;
 if(!chosen?.visible||canvas.style.visibility==='hidden')return false;
 const box=canvas.getBoundingClientRect();
 if(box.width<=0||box.height<=0||clientX<box.left||clientX>box.right||clientY<box.top||clientY>box.bottom)return false;
 filmPickPoint.set((clientX-box.left)/box.width*2-1,1-(clientY-box.top)/box.height*2);
 filmPickRay.far=camera.far;
 filmPickRay.setFromCamera(filmPickPoint,camera);
 const faces=[],blocking=[];
 const addVisible=(group,list)=>group.traverseVisible(mesh=>{
  if(mesh.isMesh&&mesh.material.visible&&mesh.material.opacity>.01)list.push(mesh);
 });
 addVisible(chosen,faces);
 const first=filmPickRay.intersectObjects(faces,false)[0];
 if(!first)return false;
 filmPickRay.far=Math.max(0,first.distance-.0001);
 addVisible(field,blocking);
 for(const {file} of filmFiles)if(file!==chosen)addVisible(file,blocking);
 return !filmPickRay.intersectObjects(blocking,false).length;
}

function captureFilmCase(){
 if(!stage.loaded||last.phase!=='film'||last.progress<.999||!displayBounds||hiddenFilm>=0)return null;
 const source=renderer.domElement,index=last.index|0,file=filmFiles[index]?.file;
 if(!file||!source.width||!source.height)return null;
 const state=last;
 // WebGL may discard the default framebuffer after compositing. Refresh the same pose and copy synchronously.
 lastKey='';render(state);
 const caseQuad=displayBounds.quad.map(q=>({...q}));
 const toScreen=(x,y)=>{const q=V(x,y,0).applyMatrix4(cover.matrixWorld).project(camera);return{x:(q.x+1)*.5,y:(1-q.y)*.5};};
 const screenQuad=[toScreen(-2.19,1.2325),toScreen(2.19,1.2325),toScreen(2.19,-1.2325),toScreen(-2.19,-1.2325)];
 const xs=caseQuad.map(q=>q.x*source.width),ys=caseQuad.map(q=>q.y*source.height);
 const left=Math.min(...xs),top=Math.min(...ys),sw=Math.max(...xs)-left,sh=Math.max(...ys)-top;
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(sw));canvas.height=Math.max(1,Math.round(sh));
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 ctx.beginPath();caseQuad.forEach((q,i)=>ctx[i?'lineTo':'moveTo']((xs[i]-left)*canvas.width/sw,(ys[i]-top)*canvas.height/sh));ctx.closePath();ctx.clip();
 ctx.drawImage(source,left,top,sw,sh,0,0,canvas.width,canvas.height);
 return {canvas,caseQuad,screenQuad,setSourceHidden(hide){
   if(hide&&(last.phase!=='film'||(last.index|0)!==index))return;
   hiddenFilm=hide?index:-1;lastKey='';renderer.shadowMap.needsUpdate=true;render(last);
 }};
}
function stats(){return {modelReady,softwareRaster,meshCount,triangles:triangleCount,drawCalls:drawCount,width:w,height:h,displayBounds};}
export default stage;




