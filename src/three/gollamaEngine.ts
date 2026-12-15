import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type {ChamberFactory} from './chamberTypes';
import {workerPosition,type GoLlamaState} from './gollamaModel';
let ready:Promise<typeof RAPIER>|undefined;
function physics(){return ready??=import('@dimforge/rapier3d-compat').then(async module=>{const api=module.default;await api.init();return api;}).catch(error=>{ready=undefined;throw error;});}
/** Rapier owns packet dynamics; ThreeHost is the only animation clock. */
export const createGoLlamaEngine:ChamberFactory<GoLlamaState>=async renderer=>{
 const R=await physics();
 const world=new R.World({x:0,y:0,z:0});
 let events:RAPIER.EventQueue|undefined;
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 const scene=new THREE.Scene();let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;try{events?.free();}finally{try{world.free();}finally{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.clear();}}};
 try{
 events=new R.EventQueue(true);
 const geo=<T extends THREE.BufferGeometry>(g:T)=>{geometries.add(g);return g;};
 const mat=<T extends THREE.Material>(m:T)=>{materials.add(m);return m;};
 const camera=new THREE.PerspectiveCamera(35,1,.1,70);
 scene.add(new THREE.HemisphereLight('#eef5ff','#343c49',2.8));
 const key=new THREE.DirectionalLight('#ffffff',4);key.position.set(3,7,5);scene.add(key);
 const rim=new THREE.DirectionalLight('#a7c4e8',3);rim.position.set(-4,2,-3);scene.add(rim);
 const silver=mat(new THREE.MeshStandardMaterial({color:'#9ba7b4',metalness:.85,roughness:.32}));
 const obsidian=mat(new THREE.MeshStandardMaterial({color:'#171e27',metalness:.65,roughness:.36}));
 const conduit=mat(new THREE.MeshStandardMaterial({color:'#a9bacf',emissive:'#8ea8ce',emissiveIntensity:.6,metalness:.65,roughness:.3}));
 function mesh(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0){const object=new THREE.Mesh(geo(g),m);object.position.set(x,y,z);scene.add(object);return object;}
 mesh(new THREE.CylinderGeometry(4.4,4.5,.12,96),obsidian,0,-.12,0);
 const plate=mesh(new THREE.CylinderGeometry(.94,1.04,.25,64),silver,0,.1,0);
 const hub=mesh(new THREE.CylinderGeometry(.61,.72,.55,48),obsidian,0,.48,0);
 const halo=mesh(new THREE.TorusGeometry(.77,.018,8,96),conduit,0,.27,0);halo.rotation.x=Math.PI/2;
 const workers=Array.from({length:4},(_,i)=>{const [x,y,z]=workerPosition(i);const base=mesh(new THREE.CylinderGeometry(.44,.49,.14,32),silver,x,y-.15,z);base.userData.worker=i;const node=mesh(new THREE.BoxGeometry(.58,.48,.48),obsidian,x,y+.12,z);node.rotation.y=-Math.atan2(x,z);node.userData.worker=i;for(let row=0;row<3;row++){const slot=mesh(new THREE.BoxGeometry(.34,.025,.017),conduit);slot.position.set(x,y+.02+row*.1,z+.25);slot.rotation.y=node.rotation.y;}const path=new THREE.LineCurve3(new THREE.Vector3(x,.025,z),new THREE.Vector3(0,.025,0));mesh(new THREE.TubeGeometry(path,1,.017,6,false),conduit);return node;});
 const domeRadius=1.18,domeCenter=new THREE.Vector3(0,.18,0);
 const aperturePhase={value:0};
 const glass=mat(new THREE.MeshPhysicalMaterial({color:'#b6c8de',metalness:.12,roughness:.4,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false,clearcoat:1}));
 glass.onBeforeCompile=shader=>{shader.uniforms.uGoAperture=aperturePhase;shader.vertexShader='varying vec3 vGoDome;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGoDome=position;');shader.fragmentShader='uniform float uGoAperture;varying vec3 vGoDome;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(uGoAperture>0.5 && distance(vGoDome,vec3(0.0,0.52,1.06))<0.27)discard;');};
 glass.customProgramCacheKey=()=> 'gollama-phase-aperture-v1';
 mesh(new THREE.SphereGeometry(domeRadius,64,32,0,Math.PI*2,0,Math.PI/2),glass,0,domeCenter.y,0);
 const domeEdge=mesh(new THREE.TorusGeometry(domeRadius,.013,8,96),silver,0,domeCenter.y,0);domeEdge.rotation.x=Math.PI/2;
 // The physical full sphere is below the floor at its lower half: the visible boundary is a dome.
 const boundary=world.createCollider(R.ColliderDesc.ball(domeRadius).setTranslation(0,domeCenter.y,0).setRestitution(.92).setFriction(.3).setCollisionGroups((1<<16)|4));
 world.createCollider(R.ColliderDesc.cuboid(4.5,.08,4.5).setTranslation(0,-.06,0).setCollisionGroups((2<<16)|12));
 const apertureMaterial=mat(new THREE.MeshBasicMaterial({color:'#c6e3ed',transparent:true,opacity:.15,depthWrite:false}));
 const apertures=Array.from({length:3},(_,i)=>{const a=(i-1)*.16;const object=mesh(new THREE.TorusGeometry(.21,.016,8,48),apertureMaterial,Math.sin(a)*domeRadius,.7,Math.sqrt(domeRadius*domeRadius-.52*.52)*Math.cos(a));object.rotation.y=a;return object;});
 const waveUniforms={uAge:{value:10},uPoint:{value:new THREE.Vector3(0,.7,1)},uInk:{value:new THREE.Color('#d8e6f6')}};
 const shock=mat(new THREE.ShaderMaterial({uniforms:waveUniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec3 vWorld; varying vec3 vNormal; void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}',
 fragmentShader:`uniform float uAge;uniform vec3 uPoint;uniform vec3 uInk;varying vec3 vWorld;varying vec3 vNormal;
 void main(){float d=length(vWorld-uPoint);float front=uAge*1.6;float ring=exp(-pow((d-front)*15.0,2.0));float rings=pow(.5+.5*cos(d*39.0-uAge*14.0),12.0)*exp(-d*2.2)*exp(-uAge*1.8);float fresnel=pow(1.0-abs(dot(normalize(cameraPosition-vWorld),normalize(vNormal))),2.5);float fade=exp(-uAge*1.9)*step(0.0,uAge);float alpha=(ring*.85+rings*.5)*(0.35+fresnel)*fade;gl_FragColor=vec4(uInk,alpha);}`
 }));
 const shockMesh=mesh(new THREE.SphereGeometry(domeRadius+.006,64,32,0,Math.PI*2,0,Math.PI/2),shock,0,domeCenter.y,0);
 const packetMaterial=mat(new THREE.MeshPhysicalMaterial({color:'#aebac9',metalness:.65,roughness:.24,clearcoat:1}));
 const packet=mesh(new THREE.CapsuleGeometry(.085,.25,6,12),packetMaterial);packet.visible=false;
 const seal=mesh(new THREE.TorusGeometry(.13,.012,6,32),conduit);seal.visible=false;
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,.7,3.8).setCcdEnabled(true).setAngularDamping(.2).setLinearDamping(.04));
 const capsule=world.createCollider(R.ColliderDesc.capsule(.125,.085).setDensity(1).setRestitution(.94).setFriction(.3).setCollisionGroups((4<<16)|3).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body);
 body.setEnabled(false);
 const ray=new THREE.Raycaster();let sequence=-1,lastDark:boolean|undefined,lastReduced:boolean|undefined,age=0,accumulator=0,launched=false,hitAge=10,passing=false,arrived=false;
 function reset(state:GoLlamaState){sequence=state.sequence;age=0;accumulator=0;launched=false;passing=false;arrived=false;hitAge=10;waveUniforms.uAge.value=10;packet.visible=false;seal.visible=false;body.setEnabled(false);body.setBodyType(R.RigidBodyType.Dynamic,true);body.setTranslation({x:-.21,y:.7,z:3.8},true);body.setRotation({x:0,y:0,z:Math.sin(.35),w:Math.cos(.35)},true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);capsule.setCollisionGroups((4<<16)|3);events?.drainCollisionEvents(()=>{});}
 function launch(signed:boolean){launched=true;packet.visible=true;body.setEnabled(true);capsule.setCollisionGroups(signed?(8<<16)|2:(4<<16)|3);body.setLinvel({x:signed?.14:.48,y:0,z:-3.9},true);body.setAngvel({x:2.4,y:1.6,z:1.2},true);packetMaterial.color.set(signed?'#d8e3ef':'#aebac9');}
 return {mode:'rapier-ballistics',cellCount:4,
  frame(dt,_elapsed,state){if(disposed)return;if(state.sequence!==sequence||lastReduced!==state.reducedMotion){reset(state);lastReduced=state.reducedMotion;}
   if(lastDark!==state.dark){scene.background=new THREE.Color(state.dark?'#090909':'#FAFAFA');obsidian.color.set(state.dark?'#171e27':'#d5dce4');glass.opacity=state.dark?.2:.28;waveUniforms.uInk.value.set(state.dark?'#d8e6f6':'#527ca7');lastDark=state.dark;}
   camera.position.set(Math.sin(.38+state.cameraYaw)*11,7+state.cameraPitch*2,Math.cos(.38+state.cameraYaw)*11);camera.lookAt(0,.3,0);
   aperturePhase.value=state.action==='signed'&&state.phase>=3?1:0;plate.rotation.y=.08;hub.rotation.y=.1;apertures.forEach((a,i)=>{const open=state.action==='signed'&&state.phase>=i+1;a.scale.setScalar(open?1.12:.72);a.visible=state.phase>i;});apertureMaterial.opacity=state.phase>=3?.85:.3;
   if(state.action!=='idle'){
    age+=state.reducedMotion?0:Math.min(dt,.05);
    if(!launched&&(state.action==='unsigned'||state.phase>=3))launch(state.action==='signed');
    if(state.reducedMotion){packet.visible=true;seal.visible=state.action==='signed'&&state.phase>=3;const target=workerPosition(state.worker);packet.position.set(...(state.action==='unsigned'?[-.15,.7,1.28] as [number,number,number]:state.phase>=4?[target[0],.7,target[2]] as [number,number,number]:state.phase>=3?[0,.7,.15] as [number,number,number]:[-.21,.7,3.8] as [number,number,number]));packet.rotation.set(.3,0,.8);body.setEnabled(false);}
    else if(launched){
     accumulator+=Math.min(dt,.05);let steps=0;
     while(accumulator>=1/60&&steps++<3){world.timestep=1/60;world.step(events);events?.drainCollisionEvents((a,b,started)=>{if(!started||state.action!=='unsigned'||!((a===capsule.handle&&b===boundary.handle)||(b===capsule.handle&&a===boundary.handle)))return;
       // Rapier contact manifolds supply the surface normal and solved world contact.
       world.contactPair(capsule,boundary,(manifold,flipped)=>{const n=manifold.normal();const point=manifold.numSolverContacts()>0?manifold.solverContactPoint(0):null;const outward=new THREE.Vector3(n.x,n.y,n.z).multiplyScalar(flipped?1:-1);if(point)waveUniforms.uPoint.value.set(point.x,point.y,point.z);else waveUniforms.uPoint.value.copy(domeCenter).addScaledVector(outward,domeRadius);hitAge=0;});
      });accumulator-=1/60;}
     const p=body.translation();
     if(state.action==='signed'&&!passing&&p.z<.12){passing=true;const target=workerPosition(state.worker);const direction=new THREE.Vector3(target[0]-p.x,.7-p.y,target[2]-p.z).normalize().multiplyScalar(2.9);body.setLinvel({x:direction.x,y:direction.y,z:direction.z},true);}
     if(state.action==='signed'&&passing&&!arrived){const target=workerPosition(state.worker);if(Math.hypot(p.x-target[0],p.z-target[2])<.2){arrived=true;body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);body.setBodyType(R.RigidBodyType.Fixed,true);}}
     const q=body.rotation();packet.position.set(p.x,p.y,p.z);packet.quaternion.set(q.x,q.y,q.z,q.w);packet.visible=Math.hypot(p.x,p.z)<7;seal.visible=state.action==='signed'&&state.phase>=3&&packet.visible;
    }
   }
   hitAge+=state.reducedMotion?0:dt;waveUniforms.uAge.value=hitAge;shockMesh.visible=!state.reducedMotion&&hitAge<3;seal.position.copy(packet.position);seal.quaternion.copy(camera.quaternion);workers.forEach((node,i)=>{node.scale.setScalar(i===state.worker?1.08:1);});renderer.render(scene,camera);
  },resize(w,h){camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();},pick(x,y){ray.setFromCamera(new THREE.Vector2(x,y),camera);return ray.intersectObjects(workers)[0]?.object.userData.worker??null;},dispose,
 };
 }catch(error){dispose();throw error;}
};
