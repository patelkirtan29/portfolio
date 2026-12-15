import {PMREMGenerator,type Texture,type WebGLRenderer,type WebGLRenderTarget} from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

type CachedEnvironment={target:WebGLRenderTarget;references:number};
const environments=new WeakMap<WebGLRenderer,CachedEnvironment>();

/** PMREM textures belong to their renderer's context and are shared only within it. */
export function acquireRoomEnvironment(renderer:WebGLRenderer):{texture:Texture;release:()=>void}{
 let cached=environments.get(renderer);
 if(!cached){
  const room=new RoomEnvironment();
  let generator:PMREMGenerator|undefined;
  try{
   generator=new PMREMGenerator(renderer);
   cached={target:generator.fromScene(room,.04),references:0};
   environments.set(renderer,cached);
  }finally{room.dispose();generator?.dispose();}
 }
 const owned=cached;
 owned.references++;
 let released=false;
 return {texture:owned.target.texture,release:()=>{
  if(released)return;
  released=true;
  if(--owned.references===0){environments.delete(renderer);owned.target.dispose();}
 }};
}
