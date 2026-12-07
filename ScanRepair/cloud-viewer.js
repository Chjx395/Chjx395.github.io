import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
const container=document.getElementById('visualization');
const state={started:false,ready:false,sceneId:'999611113330',manifest:null,panels:[],syncing:false,auto:false,visible:false,version:0,cache:new Map(),renderFrames:0};
const $=id=>document.getElementById(id);
let size=2.25;
const linear=new Float32Array(256);for(let i=0;i<256;i++){const s=i/255;linear[i]=s<=.04045?s/12.92:Math.pow((s+.055)/1.055,2.4);}
const MAX_CACHED_CLOUDS=4;
let renderQueued=false;
function draw(){
 if(renderQueued)return;renderQueued=true;
 requestAnimationFrame(()=>{renderQueued=false;if(document.hidden||!state.visible)return;
  for(const p of state.panels)p.renderer.render(p.scene,p.camera);state.renderFrames++;
 });
}
function pruneCache(){
 const protectedFiles=new Set();
 for(const p of state.panels)for(const file of [...p.currentFiles,...p.pendingFiles])protectedFiles.add(file);
 const entries=[...state.cache.entries()].sort((a,b)=>a[1].lastUsed-b[1].lastUsed);
 for(const [file,entry] of entries){
  if(state.cache.size<=MAX_CACHED_CLOUDS)break;
  if(protectedFiles.has(file)||!entry.asset)continue;
  entry.asset.geometry.dispose();entry.asset.context?.dispose();state.cache.delete(file);
 }
}
function sync(source){if(state.syncing)return;state.syncing=true;for(const p of state.panels){if(p===source)continue;p.camera.position.copy(source.camera.position);p.camera.quaternion.copy(source.camera.quaternion);p.camera.zoom=source.camera.zoom;p.controls.target.copy(source.controls.target);p.camera.updateProjectionMatrix();p.controls.update();}state.syncing=false;draw();}
function reset(){const data=state.manifest.scenes.find(s=>s.id===state.sceneId);const radius=data.radius_m;const a=THREE.MathUtils.degToRad(data.camera.azimuth),e=THREE.MathUtils.degToRad(data.camera.elevation);for(const p of state.panels){p.radius=radius;p.bounds=[data.bounds_min,data.bounds_max];const target=new THREE.Vector3().addVectors(new THREE.Vector3(...data.bounds_min),new THREE.Vector3(...data.bounds_max)).multiplyScalar(.5);p.camera.position.set(Math.cos(a)*Math.cos(e)*radius*3,Math.sin(a)*Math.cos(e)*radius*3,Math.sin(e)*radius*3).add(target);p.controls.target.copy(target);p.camera.zoom=1;p.controls.update();p.resize();}draw();}
async function geometry(info,needsContext=false){
 const cached=state.cache.get(info.file);
 if(cached){cached.lastUsed=performance.now();return cached.promise;}
 const entry={lastUsed:performance.now(),asset:null,promise:null};
 entry.promise=(async()=>{
  const response=await fetch(info.file);if(!response.ok)throw new Error('Point-cloud file could not be loaded.');
  const data=await response.arrayBuffer(),n=new DataView(data).getUint32(0,true);
  if(n!==info.count||data.byteLength!==4+15*n)throw new Error('Point-cloud file is incomplete.');
  const xyz=new Float32Array(data,4,n*3),rgb=new Uint8Array(data,4+n*12,n*3),colors=new Float32Array(n*3);
  for(let j=0;j<rgb.length;j++)colors[j]=linear[rgb[j]];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.computeBoundingSphere();
  let context=null,extraBytes=0;
  if(needsContext){
   const gray=new Float32Array(n*3);extraBytes=gray.byteLength;
   for(let i=0;i<n;i++){const j=i*3,l=(rgb[j]*.2126+rgb[j+1]*.7152+rgb[j+2]*.0722)/255;
    const shade=linear[Math.round(255*(.42+.36*l))];gray[j]=gray[j+1]=gray[j+2]=shade;}
   context=new THREE.BufferGeometry();context.setAttribute('position',g.getAttribute('position'));
   context.setAttribute('color',new THREE.BufferAttribute(gray,3));context.boundingSphere=g.boundingSphere;
  }
  entry.asset={geometry:g,context,count:n,cpuBytes:data.byteLength+colors.byteLength+extraBytes};
  return entry.asset;
 })();
 state.cache.set(info.file,entry);
 try{return await entry.promise;}catch(error){state.cache.delete(info.file);throw error;}finally{pruneCache();}
}
function dots(g,isContext=false){const material=new THREE.PointsMaterial({size:isContext?size*.85:size,vertexColors:true,sizeAttenuation:false});const cloud=new THREE.Points(g,material);cloud.userData.context=isContext;return cloud;}
async function updatePanel(p){
 const version=++p.version,sceneId=state.sceneId,data=state.manifest.scenes.find(s=>s.id===sceneId),method=p.select.value;
 const files=[data.raw.file,...(method==='raw'?[]:[data.methods[method].file])];
 p.pendingFiles=new Set(files);delete p.stage.dataset.loaded;delete p.stage.dataset.error;
 p.status.hidden=false;p.status.textContent='Loading point cloud…';
 try{
  const raw=await geometry(data.raw,true);const prediction=method==='raw'?null:await geometry(data.methods[method]);
  if(version!==p.version||sceneId!==state.sceneId)return;
  for(const child of [...p.group.children]){p.group.remove(child);child.material?.dispose();}
  if(method==='raw')p.group.add(dots(raw.geometry));
  else{const context=dots(raw.context,true);context.visible=$('cloud-context').checked;p.group.add(context);
   if(prediction.count)p.group.add(dots(prediction.geometry));}
  p.currentFiles=new Set(files);
  p.status.hidden=!(prediction&&prediction.count===0);
  if(prediction&&prediction.count===0)p.status.textContent='No predicted points in this ROI.';
  p.stage.dataset.loaded=method;p.stage.dataset.scene=sceneId;
  p.stage.dataset.count=String(prediction?prediction.count:raw.count);draw();
 }catch(error){
  if(version!==p.version||sceneId!==state.sceneId)return;
  p.status.textContent='Unable to load this view. Select another method or retry.';
  p.stage.dataset.error=error.message;console.error(error);
 }finally{if(version===p.version)p.pendingFiles.clear();pruneCache();}
}
function createPanel(side){const stage=$(`cloud-stage-${side}`),canvas=stage.querySelector('canvas'),select=$(`cloud-${side}`);const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(max-width:600px)').matches?1.25:1.5));renderer.setClearColor(0xf5f7f9);const scene=new THREE.Scene(),group=new THREE.Group();scene.add(group);const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,10000);camera.up.set(0,0,1);const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minZoom=.3;controls.maxZoom=30;controls.zoomSpeed=1.1;controls.panSpeed=.8;const panel={stage,select,renderer,scene,group,camera,controls,status:stage.querySelector('.cloud-status'),version:0,radius:30,currentFiles:new Set(),pendingFiles:new Set()};panel.resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);let half=panel.radius;camera.updateMatrixWorld();if(panel.bounds){const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);let maxX=0,maxY=0;for(const x of [panel.bounds[0][0],panel.bounds[1][0]])for(const y of [panel.bounds[0][1],panel.bounds[1][1]])for(const z of [panel.bounds[0][2],panel.bounds[1][2]]){const q=new THREE.Vector3(x,y,z).sub(controls.target);maxX=Math.max(maxX,Math.abs(q.dot(right)));maxY=Math.max(maxY,Math.abs(q.dot(up)));}half=Math.max(maxY,maxX/(w/h))*1.06;}camera.left=-half*w/h;camera.right=half*w/h;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();draw();};new ResizeObserver(panel.resize).observe(stage);controls.addEventListener('change',()=>sync(panel));select.addEventListener('change',()=>updatePanel(panel));canvas.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','r','R'].includes(event.key)){event.preventDefault();if(event.key.toLowerCase()==='r'){reset();return;}if(['+','-','='].includes(event.key)){camera.zoom=THREE.MathUtils.clamp(camera.zoom*(event.key==='-'?.88:1.14),.3,30);camera.updateProjectionMatrix();}else{const v=camera.position.clone().sub(controls.target),s=new THREE.Spherical().setFromVector3(new THREE.Vector3(v.x,v.z,v.y));if(event.key==='ArrowLeft')s.theta-=.1;if(event.key==='ArrowRight')s.theta+=.1;if(event.key==='ArrowUp')s.phi=Math.max(.1,s.phi-.1);if(event.key==='ArrowDown')s.phi=Math.min(Math.PI-.1,s.phi+.1);const q=new THREE.Vector3().setFromSpherical(s);camera.position.copy(controls.target).add(new THREE.Vector3(q.x,q.z,q.y));}controls.update();sync(panel);}});canvas.addEventListener('dblclick',event=>{const rect=canvas.getBoundingClientRect(),mouse=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);const ray=new THREE.Raycaster();ray.params.Points.threshold=panel.radius*.01/camera.zoom;ray.setFromCamera(mouse,camera);const hit=ray.intersectObjects(group.children,false).find(x=>x.object.visible);if(hit){const offset=hit.point.clone().sub(controls.target);camera.position.add(offset);controls.target.copy(hit.point);controls.update();sync(panel);}});return panel;}
async function start(){if(state.started)return;state.started=true;try{const r=await fetch('assets/clouds/manifest.json');if(!r.ok)throw new Error('Missing point-cloud manifest');state.manifest=await r.json();for(const side of ['left','right']){const select=$(`cloud-${side}`);select.replaceChildren();for(const method of state.manifest.methods){const option=new Option(method.label,method.id);select.add(option);}select.value=side==='left'?'raw':'astra_tool';state.panels.push(createPanel(side));}reset();await Promise.all(state.panels.map(updatePanel));state.ready=true;container.dataset.ready='true';scheduleAuto();}catch(error){container.querySelectorAll('.cloud-status').forEach(s=>{s.textContent='3D viewing requires WebGL 2. Please use a current browser, or view the static comparisons below.';});console.error(error);}}
new IntersectionObserver(entries=>{state.visible=entries.some(e=>e.isIntersecting);if(state.visible){start();draw();scheduleAuto();}},{rootMargin:'200px'}).observe($('cloud-grid'));
document.querySelectorAll('[data-cloud-scene]').forEach(button=>button.addEventListener('click',async()=>{await start();if(!state.manifest)return;state.sceneId=button.dataset.cloudScene;document.querySelectorAll('[data-cloud-scene]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});reset();await Promise.all(state.panels.map(updatePanel));}));
$('cloud-reset').addEventListener('click',()=>{if(state.ready)reset();});$('cloud-context').addEventListener('change',()=>{for(const p of state.panels)for(const c of p.group.children)if(c.userData.context)c.visible=$('cloud-context').checked;draw();});$('cloud-point-size').addEventListener('input',event=>{size=Number(event.target.value);for(const p of state.panels)for(const c of p.group.children)if(c.material)c.material.size=size*(c.userData.context?.85:1);draw();});$('cloud-rotate').addEventListener('click',()=>{state.auto=!state.auto;$('cloud-rotate').setAttribute('aria-pressed',String(state.auto));$('cloud-rotate').textContent=state.auto?'Pause Rotation':'Auto Rotate';scheduleAuto();});
let previous=0,animationFrame=0;
function scheduleAuto(){
 if(!animationFrame&&state.auto&&state.ready&&state.visible&&!document.hidden)animationFrame=requestAnimationFrame(animate);
}
function animate(t){
 animationFrame=0;
 if(!state.auto||!state.ready||!state.visible||document.hidden){previous=0;return;}
 const dt=previous?Math.min((t-previous)/1000,.05):1/60;previous=t;
 const p=state.panels[0];p.camera.position.sub(p.controls.target).applyAxisAngle(new THREE.Vector3(0,0,1),dt*.18).add(p.controls.target);
 p.controls.update();draw();scheduleAuto();
}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();scheduleAuto();}});
// Read-only state for reproducible browser checks; no data is sent to a server.
window.scanrepairViewer={getState:()=>({
 scene:state.sceneId,ready:state.ready,renderFrames:state.renderFrames,
 cacheEntries:state.cache.size,cacheLimit:MAX_CACHED_CLOUDS,
 cachedCpuBytes:[...state.cache.values()].reduce((sum,e)=>sum+(e.asset?.cpuBytes||0),0),
 views:state.panels.map(p=>({method:p.select.value,camera:p.camera.position.toArray(),
  target:p.controls.target.toArray(),zoom:p.camera.zoom,pointCount:p.stage.dataset.count,pixelRatio:p.renderer.getPixelRatio()}))
})};
