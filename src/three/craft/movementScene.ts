import * as THREE from 'three';
import type { CraftFactory } from './types';

/** Six continuous lanes turn walking and running cadence into a moving horizon. */
export const createMovementScene: CraftFactory = (renderer, _environment, software) => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, 1, .1, 90);
  camera.position.set(0, 3.8, 13);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const background = new THREE.Color();
  const vector = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    scene.clear();
  };
  try {
    const ribbonGeometry = new THREE.PlaneGeometry(.64, 55, 3, software ? 90 : 200);
    geometries.push(ribbonGeometry);
    ribbonGeometry.rotateX(-Math.PI / 2);
    ribbonGeometry.translate(0, 0, -15);
    const uniforms = {
      uTravel: { value: 0 }, uFrequency: { value: 1 }, uPitch: { value: .5 },
      uDark: { value: 1 }, uLane: { value: 0 },
      uBlue: { value: new THREE.Color('#2563EB') },
      uMint: { value: new THREE.Color('#34D399') },
    };
    for (let lane = 0; lane < 6; lane++) {
      const material = new THREE.ShaderMaterial({
        uniforms: { ...uniforms, uLane: { value: lane } },
        side: THREE.DoubleSide,
        vertexShader: `
          uniform float uTravel,uFrequency,uPitch,uLane;
          varying float vWave; varying float vDepth; varying vec2 vUv;
          void main(){
            vec3 p=position; float t=p.z*.35*uFrequency+uTravel;
            float wave=sin(t+uLane*.52)+.35*sin(t*1.83-uLane*.4);
            p.y+=wave*uPitch+sin(p.z*.12+uTravel*.3)*.35;
            p.x+=sin(t*.47+uLane*.3)*.18;
            vWave=wave;vDepth=p.z;vUv=uv;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader: `
          uniform vec3 uBlue,uMint;uniform float uDark,uLane;
          varying float vWave;varying float vDepth;varying vec2 vUv;
          void main(){
            vec3 c=mix(uBlue,uMint,clamp(vWave*.23+.5+sin(uLane)*.15,0.,1.));
            float edge=pow(abs(vUv.x-.5)*2.,5.);
            c=mix(c,vec3(.65,.9,1.),edge*.65);
            float fog=smoothstep(-42.,8.,vDepth);
            vec3 bg=mix(vec3(.92,.95,.98),vec3(.035,.039,.059),uDark);
            gl_FragColor=vec4(mix(bg,c,fog*.9+.1),1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      materials.push(material);
      const ribbon = new THREE.Mesh(ribbonGeometry, material);
      ribbon.position.x = (lane - 2.5) * 1.05;
      ribbon.position.y = -.9;
      scene.add(ribbon);
    }
    const ringGeometry = new THREE.TorusGeometry(.42, .025, 5, software ? 24 : 48);
    geometries.push(ringGeometry);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: '#60A5FA', transparent: true, opacity: .65 });
    materials.push(ringMaterial);
    const count = software ? 18 : 36;
    const rings = new THREE.InstancedMesh(ringGeometry, ringMaterial, count);
    rings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rings.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      color.set(i % 2 ? '#34D399' : '#60A5FA');
      rings.setColorAt(i, color);
    }
    scene.add(rings);
    let speed = .7, frequency = .8, pitch = .36, travel = 0, distance = 0;
    return {
      frame(dt, _elapsed, state) {
        if (disposed) return;
        dt = Math.min(dt, .033);
        const running = state.movement === 'run';
        speed = THREE.MathUtils.damp(speed, running ? 2.4 : .65, 3, dt);
        frequency = THREE.MathUtils.damp(frequency, running ? 1.7 : .75, 3, dt);
        pitch = THREE.MathUtils.damp(pitch, running ? .92 : .32, 3, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, running ? 53 : 43, 3, dt);
        camera.updateProjectionMatrix();
        travel += dt * speed;
        distance += dt * speed * 3;
        uniforms.uTravel.value = travel;
        uniforms.uFrequency.value = frequency;
        uniforms.uPitch.value = pitch;
        uniforms.uDark.value = state.dark ? 1 : 0;
        background.set(state.dark ? '#090A0F' : '#EDF3FA');
        scene.background = background;
        for (let i = 0; i < count; i++) {
          const z = ((i / count * 45 + distance) % 45) - 34;
          vector.set(((i % 6) - 2.5) * 1.05, -.4 + Math.sin(i + travel) * .25, z);
          matrix.makeScale(1, 1, 1);
          matrix.setPosition(vector);
          rings.setMatrixAt(i, matrix);
        }
        rings.instanceMatrix.needsUpdate = true;
        camera.lookAt(0, -.3, -10);
        renderer.render(scene, camera);
      },
      resize(width, height) { camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); },
      dispose,
    };
  } catch (error) { dispose(); throw error; }
};
