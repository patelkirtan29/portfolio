import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CraftFactory } from './types';

// Deterministic 2D simplex noise; all terrain is generated once at construction.
function simplex(x: number, y: number): number {
  const f = .366025403784, g = .211324865405;
  const s = (x + y) * f, i = Math.floor(x + s), j = Math.floor(y + s);
  const t = (i + j) * g, x0 = x - i + t, y0 = y - j + t;
  const ix = x0 > y0 ? 1 : 0, iy = 1 - ix;
  const contribution = (a: number, b: number, gx: number, gy: number) => {
    const q = .5 - a * a - b * b;
    if (q <= 0) return 0;
    const hash = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
    const angle = (hash - Math.floor(hash)) * Math.PI * 2;
    return q * q * q * q * (Math.cos(angle) * a + Math.sin(angle) * b);
  };
  return 70 * (contribution(x0, y0, i, j) + contribution(x0 - ix + g, y0 - iy + g, i + ix, j + iy) + contribution(x0 - 1 + 2 * g, y0 - 1 + 2 * g, i + 1, j + 1));
}

export const createHikingScene: CraftFactory = (renderer, environment, software) => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 100);
  camera.position.set(12, 10, 16);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const point = new THREE.Vector3(), target = new THREE.Vector3(), desired = new THREE.Vector3();
  const background = new THREE.Color();
  let controls: OrbitControls | undefined;
  let active = true, manual = false, disposed = false;
  const onPointer = () => { if (active) manual = true; };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    renderer.domElement.removeEventListener('pointerdown', onPointer, true);
    renderer.domElement.removeEventListener('wheel', onPointer, true);
    controls?.dispose();
    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    textures.forEach(texture => texture.dispose());
    scene.clear();
  };
  try {
    renderer.domElement.addEventListener('pointerdown', onPointer, true);
    renderer.domElement.addEventListener('wheel', onPointer, { capture: true, passive: true });
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 8; controls.maxDistance = 35;
    controls.maxPolarAngle = Math.PI * .48;
    controls.target.set(0, 2, 0);
    const terrainHeight = (x: number, z: number) => {
      let amplitude = .65, scale = .28, noise = 0;
      for (let octave = 0; octave < 4; octave++) { noise += simplex(x * scale + 13, z * scale + 7) * amplitude; amplitude *= .48; scale *= 2.05; }
      return Math.max(-.7, 6.8 * Math.exp(-(x * x * .026 + z * z * .034)) + noise - .9);
    };
    const geometry = new THREE.PlaneGeometry(23, 21, software ? 70 : 150, software ? 65 : 140);
    geometries.push(geometry);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) positions.setY(i, terrainHeight(positions.getX(i), positions.getZ(i)));
    geometry.computeVertexNormals();
    const terrainMaterial = new THREE.ShaderMaterial({
      uniforms: { uDark: { value: 1 } },
      side: THREE.DoubleSide,
      vertexShader: `varying float vHeight;varying vec3 vNormal;varying vec3 vPosition;
        void main(){vHeight=position.y;vPosition=position;vNormal=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float uDark;varying float vHeight;varying vec3 vNormal;varying vec3 vPosition;
        void main(){float h=clamp((vHeight+.7)/6.7,0.,1.);
        vec3 c=mix(vec3(.02,.59,.41),vec3(.055,.65,.91),smoothstep(.1,.65,h));
        c=mix(c,vec3(.984,.443,.522),smoothstep(.63,1.,h));
        float contour=abs(fract(vHeight*2.6)-.5);float line=1.-smoothstep(.025,.055,contour);
        c*=.55+.45*max(dot(normalize(vNormal),normalize(vec3(-.4,.85,.4))),0.);
        c+=line*mix(.075,.16,uDark);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    materials.push(terrainMaterial);
    scene.add(new THREE.Mesh(geometry, terrainMaterial));
    const trailPoints: THREE.Vector3[] = [];
    // An abstract switchback, not a representation of a named hike.
    for (let i = 0; i <= 80; i++) {
      const t = i / 80, x = Math.sin(t * Math.PI * 7) * (1 - t) * 4.2, z = 8 * (1 - t);
      trailPoints.push(new THREE.Vector3(x, terrainHeight(x, z) + .18, z));
    }
    const trail = new THREE.CatmullRomCurve3(trailPoints);
    const trailSegments = software ? 160 : 320;
    const ribbonPositions = new Float32Array((trailSegments + 1) * 6);
    const ribbonIndices = new Uint16Array(trailSegments * 6);
    const tangent = new THREE.Vector3();
    for (let i = 0; i <= trailSegments; i++) {
      trail.getPoint(i / trailSegments, point);
      trail.getTangent(i / trailSegments, tangent);
      const length = Math.max(.001, Math.hypot(tangent.x, tangent.z));
      const dx = -tangent.z / length * .075, dz = tangent.x / length * .075;
      ribbonPositions[i * 6] = point.x + dx;
      ribbonPositions[i * 6 + 1] = point.y;
      ribbonPositions[i * 6 + 2] = point.z + dz;
      ribbonPositions[i * 6 + 3] = point.x - dx;
      ribbonPositions[i * 6 + 4] = point.y;
      ribbonPositions[i * 6 + 5] = point.z - dz;
      if (i < trailSegments) ribbonIndices.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    }
    const trailGeometry = new THREE.BufferGeometry();
    trailGeometry.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
    trailGeometry.setIndex(new THREE.BufferAttribute(ribbonIndices, 1));
    trailGeometry.computeVertexNormals();
    geometries.push(trailGeometry);
    const trailMaterial = new THREE.MeshBasicMaterial({ color: '#A7F3D0', side: THREE.DoubleSide });
    materials.push(trailMaterial);
    scene.add(new THREE.Mesh(trailGeometry, trailMaterial));
    const beadGeometry = new THREE.SphereGeometry(.18, 16, 12);
    geometries.push(beadGeometry);
    const beadMaterial = new THREE.MeshPhysicalMaterial({ color: '#FB7185', emissive: '#FB7185', emissiveIntensity: .8, metalness: .2, roughness: .2, envMap: environment, clearcoat: software ? 0 : 1 });
    materials.push(beadMaterial);
    const bead = new THREE.Mesh(beadGeometry, beadMaterial);
    scene.add(bead);
    const beaconGeometry = new THREE.CylinderGeometry(.025, .06, 1, 8);
    const beaconMaterial = new THREE.MeshBasicMaterial({ color: '#67E8F9', transparent: true, opacity: .85 });
    geometries.push(beaconGeometry);materials.push(beaconMaterial);
    const beacons = new THREE.Group();
    for (const fraction of [1 / 3, 1]) {
      trail.getPoint(fraction, point);
      const beacon = new THREE.Mesh(beaconGeometry, beaconMaterial);
      beacon.position.copy(point);beacon.position.y += .5;beacons.add(beacon);
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=100;const context=canvas.getContext('2d');
      if(context){context.fillStyle='rgba(9,9,11,.7)';context.fillRect(0,0,512,100);context.fillStyle=fraction===1?'#FFE4E6':'#CFFAFE';context.font='42px "DM Mono",monospace';context.textAlign='center';context.fillText(fraction===1?'15,000 ft peak':'5,000 ft avg',256,65);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);const labelMaterial=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});materials.push(labelMaterial);const label=new THREE.Sprite(labelMaterial);label.position.copy(point);label.position.y+=1.2;label.scale.set(3.5,.68,1);beacons.add(label);}
    }
    scene.add(beacons);
    const mistCount = software ? 75 : 240;
    const mistPositions = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) { mistPositions[i * 3] = Math.sin(i * 12.9898) * 12; mistPositions[i * 3 + 1] = 1 + (i % 19) * .18; mistPositions[i * 3 + 2] = Math.cos(i * 7.233) * 10; }
    const mistGeometry = new THREE.BufferGeometry();
    mistGeometry.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));geometries.push(mistGeometry);
    const mistMaterial = new THREE.PointsMaterial({ color: '#BAE6FD', size: .08, transparent: true, opacity: .32, depthWrite: false });
    materials.push(mistMaterial);
    const mist = new THREE.Points(mistGeometry, mistMaterial);scene.add(mist);
    scene.add(new THREE.HemisphereLight('#E0F2FE', '#064E3B', 2));
    const sun = new THREE.DirectionalLight('#FFF1F2', 3);sun.position.set(-5, 14, 7);scene.add(sun);
    let lastAltitude = NaN, lastTour: boolean | undefined, tourStart = 0, progress = 0;
    return {
      frame(dt, elapsed, state) {
        if (disposed || (!active && dt !== 0)) return;
        dt = Math.min(dt, .033);
        if (lastAltitude !== state.altitude || lastTour !== state.tour) {
          manual = false;
          if (state.tour && lastTour !== true) tourStart = elapsed;
          lastAltitude = state.altitude;lastTour = state.tour;
        }
        const requested = state.tour ? .5 - .5 * Math.cos((elapsed - tourStart) * .45) : THREE.MathUtils.clamp(state.altitude / 15000, 0, 1);
        progress = THREE.MathUtils.damp(progress, requested, 4, dt);
        trail.getPoint(progress, point);bead.position.copy(point);bead.position.y += .12;
        if (!manual) {
          const angle = .65 + progress * .65 + (state.tour ? Math.sin((elapsed - tourStart) * .08) * .2 : 0);
          desired.set(Math.sin(angle) * 19, 10 + progress * 3.5, Math.cos(angle) * 19);
          camera.position.lerp(desired, 1 - Math.exp(-2 * dt));
          target.set(point.x * .25, 2 + progress * 1.8, point.z * .2);
          controls!.target.lerp(target, 1 - Math.exp(-3 * dt));
        }
        if (active && dt > 0) controls!.update();
        mist.rotation.y = elapsed * .014;
        mist.position.x = Math.sin(elapsed * .07) * .5;
        background.set(state.dark ? '#090A0F' : '#EAF4F6');scene.background = background;
        terrainMaterial.uniforms.uDark.value = state.dark ? 1 : 0;
        mistMaterial.opacity = state.dark ? .32 : .2;
        sun.intensity = state.dark ? 3 : 2;
        renderer.render(scene, camera);
      },
      resize(width, height) { camera.aspect = width / Math.max(1, height);camera.updateProjectionMatrix(); },
      setActive(value) { active = value;if (controls) controls.enabled = value; },
      dispose,
    };
  } catch (error) { dispose();throw error; }
};
