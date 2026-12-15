import {Color,Vector2,Vector4,WebGLRenderer} from 'three';
import {acquireRoomEnvironment} from '../sharedEnvironment';
import type {CraftFactory,CraftId,CraftScene,CraftState} from './types';

type Mount={container:HTMLElement;getState:()=>CraftState;visible:boolean};
export type CraftPool={
 activate:(id:CraftId,container:HTMLElement,getState:()=>CraftState)=>void;
 poke:(id:CraftId)=>void;
 pause:(id?:CraftId)=>void;
 visibility:(id:CraftId,visible:boolean)=>void;
 refresh:()=>void;
 dispose:()=>void;
};
let currentPool:CraftPool|undefined;

function isSoftwareGl(renderer:WebGLRenderer):boolean{
 const gl=renderer.getContext();
 const extension=gl.getExtension('WEBGL_debug_renderer_info');
 const name=extension?String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)):String(gl.getParameter(gl.RENDERER));
 return /swiftshader|llvmpipe|softpipe|software|lavapipe|microsoft basic/i.test(name);
}

/** All hobby tiles share one movable canvas, renderer, environment, and animation clock. */
export function createCraftPool(
 factories:Record<CraftId,CraftFactory>,
 onSnapshot:(id:CraftId,url:string)=>void,
 onStatus:(id:CraftId,live:boolean)=>void,
):CraftPool{
 currentPool?.dispose();
 const scenes=new Map<CraftId,CraftScene>(),mounts=new Map<CraftId,Mount>(),elapsed=new Map<CraftId,number>(),visibilityById=new Map<CraftId,boolean>();
 let renderer:WebGLRenderer|undefined,environment:ReturnType<typeof acquireRoomEnvironment>|undefined;
 let observer:ResizeObserver|undefined,active:CraftId|undefined,frame=0,previous=0,lastActivity=0;
 let disposed=false,failed=false,live=false,software=false,hasFrame=false;

 function stop(){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;}
 function snapshot(){
  if(active===undefined||!renderer||!hasFrame||renderer.getContext().isContextLost())return;
  try{onSnapshot(active,renderer.domElement.toDataURL('image/png'));}catch{/* Keep the tile's previous snapshot if capture is unavailable. */}
 }
 function deactivate(){
  stop();
  if(active===undefined)return;
  snapshot();
  try{scenes.get(active)?.setActive?.(false);}catch{/* Continue detaching a failed scene. */}
  observer?.disconnect();
  renderer?.domElement.remove();
  live=false;
  onStatus(active,false);
 }
 function releaseGraphics(){
  observer?.disconnect();observer=undefined;
  scenes.forEach(scene=>{try{scene.dispose();}catch{/* Release every remaining owner. */}});
  scenes.clear();elapsed.clear();
  try{environment?.release();}catch{/* Renderer cleanup must still run. */}
  environment=undefined;
  const owned=renderer;renderer=undefined;
  if(owned){
   owned.domElement.removeEventListener('webglcontextlost',contextLost);
   owned.domElement.remove();
   try{owned.dispose();}finally{owned.forceContextLoss();}
  }
 }
 function fail(){
  if(disposed)return;
  failed=true;
  deactivate();
  releaseGraphics();
 }
 function contextLost(event:Event){event.preventDefault();fail();}
 function resize(){
  if(disposed||!live||active===undefined||!renderer)return;
  const mount=mounts.get(active),scene=scenes.get(active);
  if(!mount||!scene)return;
  const bounds=mount.container.getBoundingClientRect();
  const width=Math.max(1,Math.round(bounds.width)),height=Math.max(1,Math.round(bounds.height));
  const dpr=Math.min(window.devicePixelRatio||1,software?1:1.75);
  if(renderer.domElement.width===Math.floor(width*dpr)&&renderer.domElement.height===Math.floor(height*dpr))return;
  hasFrame=false;
  renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
  scene.resize(width,height,dpr);
 }
 function schedule(){if(!disposed&&!failed&&live&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
 function draw(now:number){
  frame=0;
  if(disposed||failed||!live||active===undefined||document.hidden)return;
  const mount=mounts.get(active),scene=scenes.get(active);
  if(!mount?.visible||!scene||!mount.container.isConnected||now-lastActivity>=8000){deactivate();return;}
  const dt=previous?Math.min(Math.max((now-previous)/1000,0),.033):1/60;
  previous=now;
  const time=(elapsed.get(active)||0)+dt;elapsed.set(active,time);
  try{scene.frame(dt,time,mount.getState());hasFrame=true;}catch{fail();return;}
  schedule();
 }
 function initialize(){
  if(renderer)return;
  renderer=new WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:false});
  const canvas=renderer.domElement;
  canvas.className='craft-pool-canvas';
  Object.assign(canvas.style,{display:'block',width:'100%',height:'100%',touchAction:'none'});
  canvas.setAttribute('aria-hidden','true');
  canvas.addEventListener('webglcontextlost',contextLost);
  software=isSoftwareGl(renderer);
  environment=acquireRoomEnvironment(renderer);
  observer=new ResizeObserver(()=>{try{resize();}catch{fail();}});
 }
 function activate(id:CraftId,container:HTMLElement,getState:()=>CraftState){
  if(disposed)return;
  const visible=visibilityById.get(id)??true;
  mounts.set(id,{container,getState,visible});
  if(failed){onStatus(id,false);return;}
  if(document.hidden||!visible){if(active===id&&live)deactivate();onStatus(id,false);return;}
  lastActivity=performance.now();
  if(active===id&&live){schedule();return;}
  deactivate();active=id;hasFrame=false;
  try{
   initialize();
   const ownedRenderer=renderer!,ownedEnvironment=environment!;
   let scene=scenes.get(id);
   if(!scene){scene=factories[id](ownedRenderer,ownedEnvironment.texture,software);scenes.set(id,scene);scene.setActive?.(false);}
   ownedRenderer.setRenderTarget(null);ownedRenderer.setScissorTest(false);ownedRenderer.autoClear=true;
   container.appendChild(ownedRenderer.domElement);
   live=true;
   // Each newly selected scene needs its own camera resize even when tile sizes match.
   const bounds=container.getBoundingClientRect();
   const width=Math.max(1,Math.round(bounds.width)),height=Math.max(1,Math.round(bounds.height));
   const dpr=Math.min(window.devicePixelRatio||1,software?1:1.75);
   ownedRenderer.setPixelRatio(dpr);ownedRenderer.setSize(width,height,false);scene.resize(width,height,dpr);
   scene.setActive?.(true);observer?.observe(container);
   onStatus(id,true);schedule();
  }catch{fail();}
 }
 function pause(id?:CraftId){if(!disposed&&(id===undefined||active===id))deactivate();}
 function poke(id:CraftId){
  const mount=mounts.get(id);
  if(disposed||!mount||!mount.visible)return;
  if(active===id&&live){lastActivity=performance.now();schedule();}
  else activate(id,mount.container,mount.getState);
 }
 function visibility(id:CraftId,visible:boolean){
  visibilityById.set(id,visible);
  const mount=mounts.get(id);if(mount)mount.visible=visible;
  if(!visible&&active===id)pause(id);
 }
 function refresh(){
  if(disposed||failed||!renderer||!scenes.size)return;
  const owned=renderer,size=owned.getSize(new Vector2()),dpr=owned.getPixelRatio();
  const viewport=owned.getViewport(new Vector4()),scissor=owned.getScissor(new Vector4());
  const target=owned.getRenderTarget(),scissorTest=owned.getScissorTest();
  const clearColor=owned.getClearColor(new Color()),clearAlpha=owned.getClearAlpha();
  const toneMapping=owned.toneMapping,exposure=owned.toneMappingExposure,outputColorSpace=owned.outputColorSpace;
  const autoClear=owned.autoClear,autoClearColor=owned.autoClearColor,autoClearDepth=owned.autoClearDepth,autoClearStencil=owned.autoClearStencil;
  const shadowEnabled=owned.shadowMap.enabled,shadowType=owned.shadowMap.type,shadowAutoUpdate=owned.shadowMap.autoUpdate;
  function restoreSettings(){
   owned.toneMapping=toneMapping;owned.toneMappingExposure=exposure;owned.outputColorSpace=outputColorSpace;
   owned.autoClear=autoClear;owned.autoClearColor=autoClearColor;owned.autoClearDepth=autoClearDepth;owned.autoClearStencil=autoClearStencil;
   owned.shadowMap.enabled=shadowEnabled;owned.shadowMap.type=shadowType;owned.shadowMap.autoUpdate=shadowAutoUpdate;
   owned.setClearColor(clearColor,clearAlpha);
  }
  function sample(id:CraftId,scene:CraftScene){
   const mount=mounts.get(id);if(!mount)return;
   hasFrame=false;
   scene.setActive?.(false);
   restoreSettings();owned.setRenderTarget(null);owned.setScissorTest(false);owned.autoClear=true;
   const bounds=mount.container.getBoundingClientRect();
   const width=Math.max(1,Math.round(bounds.width||size.x)),height=Math.max(1,Math.round(bounds.height||size.y));
   const sampleDpr=Math.min(window.devicePixelRatio||1,software?1:1.75);
   owned.setPixelRatio(sampleDpr);owned.setSize(width,height,false);scene.resize(width,height,sampleDpr);
   scene.frame(0,elapsed.get(id)||0,mount.getState());
   hasFrame=id===active;
   try{onSnapshot(id,owned.domElement.toDataURL('image/png'));}catch{/* Retain the last usable capture. */}
  }
  try{
   // Synchronous sampling uses no extra animation loop and never moves the canvas.
   scenes.forEach((scene,id)=>{if(id!==active)sample(id,scene);});
   restoreSettings();owned.setPixelRatio(dpr);owned.setSize(size.x,size.y,false);
   const selected=active===undefined?undefined:scenes.get(active);
   if(selected&&active!==undefined){
    hasFrame=false;selected.setActive?.(false);
    owned.setRenderTarget(null);owned.setScissorTest(false);owned.autoClear=true;
    selected.resize(size.x,size.y,dpr);
    const mount=mounts.get(active);
    if(mount){selected.frame(0,elapsed.get(active)||0,mount.getState());hasFrame=true;snapshot();}
    selected.setActive?.(live);
   }
   restoreSettings();owned.setRenderTarget(target);owned.setViewport(viewport);owned.setScissor(scissor);owned.setScissorTest(scissorTest);
  }catch{fail();}
 }
 function documentVisibility(){if(document.hidden)pause();}
 function dispose(){
  if(disposed)return;
  deactivate();disposed=true;
  document.removeEventListener('visibilitychange',documentVisibility);
  releaseGraphics();mounts.clear();visibilityById.clear();active=undefined;
  if(currentPool===pool)currentPool=undefined;
 }
 const pool:CraftPool={activate,poke,pause,visibility,refresh,dispose};
 document.addEventListener('visibilitychange',documentVisibility);
 currentPool=pool;
 return pool;
}
