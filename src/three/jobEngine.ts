import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {acquireRoomEnvironment} from './sharedEnvironment';
import type {ChamberFactory} from './chamberTypes';
import {JOB_STAGES,jobProgress,jobQuadTransform,jobCamera,type JobState} from './jobModel';

export const createJobEngine:ChamberFactory<JobState>=renderer=>{
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,3.4,-3.4,.1,100);
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 let controls:OrbitControls|undefined,environment:ReturnType<typeof acquireRoomEnvironment>|undefined,disposed=false,manual=false,latest:JobState|undefined,lastEpoch=-1,lastDark:boolean|undefined,width=1,height=1;
 const geo=<A extends T.BufferGeometry>(g:A)=>{geometries.add(g);return g;},mat=<A extends T.Material>(m:A)=>{materials.add(m);return m;};
 const add=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=scene)=>{const mesh=new T.Mesh(geo(g),m);parent.add(mesh);return mesh;};
 const gesture=()=>{manual=true;latest?.onOrbit?.();};
 const dispose=()=>{if(disposed)return;disposed=true;controls?.dispose();renderer.domElement.removeEventListener('pointerdown',gesture);renderer.domElement.removeEventListener('wheel',gesture);environment?.release();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());scene.clear();};
 try{
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  environment=acquireRoomEnvironment(renderer);scene.environment=environment.texture;
  scene.add(new T.HemisphereLight('#ffffff','#b1b5bb',2.6));
  const key=new T.DirectionalLight('#ffffff',4);key.position.set(-3,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-9;key.shadow.camera.right=9;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.bias=-.001;key.shadow.normalBias=.03;key.shadow.radius=4;scene.add(key);
  const fill=new T.DirectionalLight('#e2e8ed',2);fill.position.set(5,4,-3);scene.add(fill);
  const shadow=add(new T.PlaneGeometry(200,200),mat(new T.ShadowMaterial({color:'#454953',opacity:.16})));shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.45;shadow.receiveShadow=true;
  const titanium=mat(new T.MeshStandardMaterial({color:'#dce0e5',metalness:.75,roughness:.29}));
  const rim=mat(new T.MeshStandardMaterial({color:'#f5f6f7',metalness:.45,roughness:.24}));
  const glass=mat(new T.MeshPhysicalMaterial({color:'#e1e5e8',metalness:0,roughness:.21,transmission:.55,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide,thickness:.4,ior:1.42,clearcoat:1,envMapIntensity:1.1}));
  const lineMat=mat(new T.LineBasicMaterial({color:'#a7adb6',transparent:true,opacity:.5}));
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=256;shadowCanvas.height=256;const shadowContext=shadowCanvas.getContext('2d');if(shadowContext){const gradient=shadowContext.createRadialGradient(128,128,0,128,128,128);gradient.addColorStop(0,'rgba(43,49,59,.24)');gradient.addColorStop(.45,'rgba(43,49,59,.14)');gradient.addColorStop(1,'rgba(43,49,59,0)');shadowContext.fillStyle=gradient;shadowContext.fillRect(0,0,256,256);}const softShadow=new T.CanvasTexture(shadowCanvas);textures.add(softShadow);const softMaterial=mat(new T.MeshBasicMaterial({map:softShadow,transparent:true,depthWrite:false,toneMapped:false}));for(const x of [-3.6,0,3.6]){const contact=add(new T.PlaneGeometry(x===0?3.1:4,2.5),softMaterial);contact.rotation.x=-Math.PI/2;contact.position.set(x,-1.4,.35);}
  const surfaces:T.Mesh[]=[];
  function rounded(w:number,h:number,r:number,depth:number){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:3,steps:1,curveSegments:12});}
  for(let i=0;i<2;i++){
   const tablet=new T.Group();tablet.position.set(i===0?-3.6:3.6,.55,i===0?.2:-.05);tablet.rotation.y=i===0?.65:-.3;scene.add(tablet);
   const casing=add(rounded(3.16,2.72,.2,.13),titanium,tablet);casing.castShadow=false;
   const bevel=add(rounded(3.04,2.59,.17,.025),rim,tablet);bevel.position.z=.14;
   const screen=add(new T.PlaneGeometry(2.9,2.43),mat(new T.MeshBasicMaterial({color:i===0?'#181c20':'#f6f8f8'})),tablet);screen.position.z=.194;surfaces.push(screen);
  }
  const cube=new T.Group();cube.position.set(0,1.02,-.2);cube.rotation.y=-.13;scene.add(cube);
  const shell=add(new T.BoxGeometry(1.65,1.9,1.65),glass,cube);shell.castShadow=false;
  const edges=new T.LineSegments(geo(new T.EdgesGeometry(shell.geometry)),lineMat);cube.add(edges);
  const core=add(new T.SphereGeometry(.35,24,16),mat(new T.MeshPhysicalMaterial({color:'#eef1f3',transparent:true,opacity:.12,roughness:.5})),cube);
  const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=600;const labelContext=labelCanvas.getContext('2d');if(!labelContext)throw new Error('The studio label canvas is unavailable.');
  const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;textures.add(labelTexture);
  const label=add(new T.PlaneGeometry(1.36,1.6),mat(new T.MeshBasicMaterial({map:labelTexture,transparent:true,depthWrite:false})),cube);label.position.z=.833;
  const mail=new T.Group();scene.add(mail);
  const mailMaterial=mat(new T.MeshPhysicalMaterial({color:'#f7f9fa',transparent:true,opacity:.55,metalness:.1,roughness:.24,side:T.DoubleSide,depthWrite:false}));
  for(let i=0;i<5;i++){
   const paper=new T.Group();paper.position.set(-2.35+i*.28,1.05-i*.13,-.15+i*.12);paper.rotation.y=-.22;paper.rotation.z=.08;mail.add(paper);
   add(new T.PlaneGeometry(.47,.62),mailMaterial,paper);
   const lines:number[]=[];for(let j=0;j<8;j++){const y=.19-j*.048;lines.push(-.17,y,.006,j%3===0?.09:.17,y,.006);}paper.add(new T.LineSegments(geo(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3))),lineMat));
   const outline=new T.LineSegments(geo(new T.EdgesGeometry(new T.PlaneGeometry(.47,.62))),lineMat);paper.add(outline);
  }
  const envelopes:T.Group[]=[],flaps:T.Group[]=[];
  for(let i=0;i<3;i++){
   const group=new T.Group();group.position.set(1.4+i*.4,1.1+i*.18,-.15);group.rotation.y=-.2;scene.add(group);envelopes.push(group);
   add(new T.PlaneGeometry(.59,.38),mailMaterial,group);
   const hinge=new T.Group();hinge.position.set(0,.19,.015);group.add(hinge);flaps.push(hinge);const flapGeometry=new T.BufferGeometry();flapGeometry.setAttribute('position',new T.Float32BufferAttribute([-.295,0,0,.295,0,0,0,-.23,.005],3));flapGeometry.computeVertexNormals();add(flapGeometry,mailMaterial,hinge);
   const points=[new T.Vector3(-.295,.19,.01),new T.Vector3(.295,.19,.01),new T.Vector3(.295,-.19,.01),new T.Vector3(-.295,-.19,.01),new T.Vector3(-.295,.19,.01),new T.Vector3(0,-.04,.012),new T.Vector3(.295,.19,.01)];group.add(new T.Line(geo(new T.BufferGeometry().setFromPoints(points)),lineMat));
  }
  // The calendar is in front of the cube, with a real curved, textured glass face.
  const count=96,calendarPositions:number[]=[],uv:number[]=[],indices:number[]=[],arcPoints:T.Vector3[]=[];
  for(let i=0;i<=count;i++){const theta=-1.12+i/count*2.24,x=Math.sin(theta)*2.8,z=1.3+Math.cos(theta)*1.05;calendarPositions.push(x,-.95,z,x,.05,z);uv.push(i/count,0,i/count,1);arcPoints.push(new T.Vector3(x,.06,z));if(i<count){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const calendarGeometry=new T.BufferGeometry();calendarGeometry.setAttribute('position',new T.Float32BufferAttribute(calendarPositions,3));calendarGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));calendarGeometry.setIndex(indices);calendarGeometry.computeVertexNormals();
  const calendarCanvas=document.createElement('canvas');calendarCanvas.width=1536;calendarCanvas.height=320;const ctx=calendarCanvas.getContext('2d');if(!ctx)throw new Error('The calendar canvas is unavailable.');const calendarTexture=new T.CanvasTexture(calendarCanvas);calendarTexture.colorSpace=T.SRGBColorSpace;textures.add(calendarTexture);
  const calendarMat=mat(new T.MeshBasicMaterial({map:calendarTexture,color:'#ffffff',transparent:true,opacity:.94,side:T.DoubleSide,toneMapped:false}));add(calendarGeometry,calendarMat);
  scene.add(new T.Line(geo(new T.BufferGeometry().setFromPoints(arcPoints)),lineMat));
  const handoff=add(new T.BoxGeometry(.12,.035,.12),mat(new T.MeshStandardMaterial({color:'#648d83',emissive:'#648d83',emissiveIntensity:.2})));handoff.position.set(.4,-.2,2.32);
  controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.enablePan=false;controls.minZoom=.65;controls.maxZoom=1.6;controls.maxPolarAngle=Math.PI*.48;controls.minPolarAngle=.45;controls.addEventListener('change',()=>{if(manual)latest?.onOrbit?.();});renderer.domElement.addEventListener('pointerdown',gesture);renderer.domElement.addEventListener('wheel',gesture,{passive:true});
  let calendarKey='';
  function paint(state:JobState){
   if(lastDark!==state.dark){lastDark=state.dark;scene.background=new T.Color(state.dark?'#11151a':'#eef0f2');rim.color.set(state.dark?'#646c76':'#f5f6f7');titanium.color.set(state.dark?'#737c89':'#dce0e5');lineMat.color.set(state.dark?'#b7c0cb':'#969fa9');
    labelContext!.clearRect(0,0,512,600);labelContext!.strokeStyle=state.dark?'#f2f4f6':'#79838e';labelContext!.lineWidth=5;labelContext!.beginPath();labelContext!.moveTo(190,255);labelContext!.lineTo(190,180);labelContext!.quadraticCurveTo(170,110,189,115);labelContext!.lineTo(219,167);labelContext!.lineTo(261,167);labelContext!.lineTo(283,106);labelContext!.quadraticCurveTo(309,102,295,185);labelContext!.lineTo(305,255);labelContext!.quadraticCurveTo(245,292,190,255);labelContext!.stroke();labelContext!.beginPath();labelContext!.arc(225,214,3,0,Math.PI*2);labelContext!.arc(275,214,3,0,Math.PI*2);labelContext!.stroke();labelContext!.fillStyle=state.dark?'#f2f4f6':'#79838e';labelContext!.textAlign='center';labelContext!.font='500 49px "DM Sans",Arial';labelContext!.fillText('Ollama',256,360);labelContext!.font='36px "DM Sans",Arial';labelContext!.fillText('Llama 3',256,412);labelTexture.needsUpdate=true;
   }
   const locked=state.timeline>=78,key=`${state.dark}/${state.stage}/${locked}`;if(calendarKey===key)return;calendarKey=key;
   ctx!.clearRect(0,0,1536,320);ctx!.fillStyle=state.dark?'#333e48':'#e6eaee';ctx!.fillRect(0,0,1536,320);ctx!.fillStyle=state.dark?'#e3e9ee':'#576473';ctx!.font='34px "DM Sans",Arial';ctx!.fillText('Google Calendar · OAuth2',63,57);ctx!.fillStyle='#72958e';ctx!.fillRect(23,28,24,25);ctx!.font='23px "DM Sans",Arial';ctx!.fillStyle=state.dark?'#c1ccd5':'#76838f';for(let i=0;i<8;i++){const x=20+i*190;ctx!.fillText(`${i+9}:00`,x+15,113);ctx!.strokeStyle=state.dark?'#586570':'#b9c3cc';ctx!.strokeRect(x,135,177,152);}ctx!.fillStyle=state.dark?'#7d9a91':'#bacdc6';ctx!.fillRect(600,175,540,60);ctx!.fillStyle=state.dark?'#14221c':'#354f47';ctx!.font='26px "DM Sans",Arial';ctx!.fillText(locked?`${JOB_STAGES[state.stage]!.name} · slot locked`:'Interview event · ready to place',615,215);calendarTexture.needsUpdate=true;
  }
  return {mode:'timeline-studio',cellCount:2,
   frame(_dt,_elapsed,state){latest=state;if(lastEpoch!==state.cameraEpoch){lastEpoch=state.cameraEpoch;manual=false;camera.zoom=1;camera.updateProjectionMatrix();}if(!manual){const keyframe=jobCamera(state.timeline);camera.position.set(4.5+keyframe.position[0]*.14,4.6+(keyframe.position[1]-4.2)*.4,14);controls!.target.set(0,.25,0);controls!.update();}paint(state);
    const phase=jobProgress(state.timeline,23,65);cube.rotation.y=-.13+phase*.14;core.scale.setScalar(.85+Math.sin(phase*Math.PI*4)*.12);mail.children.forEach((child,i)=>{child.position.y=1.05-i*.13+Math.sin(jobProgress(state.timeline,0,38)*Math.PI)*.16;});envelopes.forEach((group,i)=>{const fold=jobProgress(state.timeline,18+i*5,45+i*5);group.rotation.x=fold*.08;flaps[i]!.rotation.x=-fold*Math.PI*.85;});handoff.position.y=-.1+(1-jobProgress(state.timeline,50,78))*.45;
    renderer.render(scene,camera);
    state.onLayout?.(surfaces.map(screen=>{screen.updateWorldMatrix(true,false);const points=[[-1.45,1.215],[1.45,1.215],[1.45,-1.215],[-1.45,-1.215]].map(([x,y])=>{const point=new T.Vector3(x,y,.002).applyMatrix4(screen.matrixWorld).project(camera);return [(point.x+1)*width/2,(1-point.y)*height/2];});const transform=jobQuadTransform(points);return {left:0,top:0,width:640,height:540,visible:!!transform,...(transform?{transform}:{})};}));
   },resize(w,h){width=w;height=h;const aspect=w/Math.max(1,h),half=Math.max(2.4,5.7/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();},pick(){return null;},dispose};
 }catch(error){dispose();throw error;}
};
