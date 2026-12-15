import * as THREE from 'three';
import type { CraftFactory } from './types';

const liquidVertex = /* glsl */ `
  uniform float uTime;
  uniform float uMomentum;
  uniform float uPhase;
  uniform float uSurface;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying float vCrest;
  float wave(vec2 p) {
    float r = length(p);
    float theta = atan(p.y, p.x);
    float rim = smoothstep(0.48, 0.79, r);
    float crest = sin(theta - uPhase) * r * uMomentum * 0.13;
    float harmonic = sin(2.0 * theta - uPhase * 1.7 + r * 5.0) * r * r * uMomentum * 0.021;
    float meniscus = 0.035 * exp(-max(0.0, 0.79 - r) * 34.0);
    return crest + harmonic * rim + meniscus + sin(r * 12.0 - uTime * 2.0) * 0.003 * abs(uMomentum);
  }
  void main() {
    vec3 p = position;
    float heightWeight = uSurface > 0.5 ? 1.0 : pow(clamp((p.y - 0.9) / 0.75, 0.0, 1.0), 5.0);
    float crest = wave(p.xz);
    p.y += crest * heightWeight;
    // Keep the travelling rim inside the narrowing crystal wall.
    float radial = length(p.xz);
    float wallRadius = 0.795 - max(0.0, p.y - 1.7) * 0.25;
    p.xz *= min(1.0, wallRadius / max(radial, 0.001));
    vCrest = crest;
    vLocal = p;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const liquidFragment = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uMomentum;
  uniform float uBody;
  uniform float uDark;
  uniform float uSurface;
  varying vec3 vLocal;
  varying vec3 vWorld;
  varying float vCrest;
  void main() {
    vec3 viewDirection = normalize(cameraPosition - vWorld);
    vec3 normal = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (!gl_FrontFacing) normal = -normal;
    float radius = length(vLocal.xz);
    float edge = clamp(radius / 0.79, 0.0, 1.0);
    // Optical path increases through the bowl; absorption is Beer–Lambert.
    float chord = sqrt(max(0.0, 1.0 - edge * edge));
    float depth = (0.12 + chord * 1.35) * mix(1.0, 1.32, uBody);
    vec3 absorption = vec3(0.42, 3.65, 2.65);
    vec3 transmission = exp(-absorption * depth);
    vec3 ruby = vec3(0.882, 0.114, 0.282);
    vec3 garnet = vec3(0.24, 0.012, 0.052);
    vec3 color = mix(garnet, ruby, transmission.r * (0.36 + edge * 0.6));
    color += transmission * vec3(0.34, 0.10, 0.035) * 0.35;
    float fresnel = pow(1.0 - abs(dot(normal, viewDirection)), 3.0);
    vec3 lightDirection = normalize(vec3(-2.0, 5.0, 3.0));
    float highlight = pow(max(0.0, dot(reflect(-lightDirection, normal), viewDirection)), 90.0);
    float theta = atan(vLocal.z, vLocal.x);
    float legs = pow(max(0.0, sin(theta * 19.0 + uPhase * 0.18 + sin(vLocal.y * 8.0))), 22.0);
    legs *= smoothstep(1.25, 1.65, vLocal.y) * smoothstep(0.68, 0.79, radius) * (1.0 - uSurface);
    color += vec3(0.85, 0.32, 0.17) * legs * 0.065;
    color += vec3(1.0, 0.75, 0.43) * (highlight * 0.65 + fresnel * 0.11);
    color *= mix(1.18, 0.9, uDark);
    if (uSurface > 0.5) {
      float streak = pow(max(0.0, sin(theta - uPhase + radius * 3.0)), 14.0);
      color += vec3(0.8, 0.35, 0.14) * streak * abs(uMomentum) * 0.025;
      color += vec3(0.18, 0.015, 0.045) * (1.0 - edge) * 0.13;
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Orbital slosh is visual physics; the controls do not imply tasting metrics. */
export const createWineScene: CraftFactory = (renderer, environment, software) => {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
  };
  try {
    const ownGeometry = <T extends THREE.BufferGeometry>(g: T): T => { geometries.add(g); return g; };
    const ownMaterial = <T extends THREE.Material>(m: T): T => { materials.add(m); return m; };
    const scene = new THREE.Scene();
    scene.environment = environment;
    const background = new THREE.Color('#0B0B0C');
    scene.background = background;
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 30);
    camera.position.set(3.6, 3.2, 6.6);
    camera.lookAt(0, 1.25, 0);
    const _vec3 = new THREE.Vector3();
    const _mat4 = new THREE.Matrix4();
    const _color = new THREE.Color();
    const ambient = new THREE.HemisphereLight('#ffe6c2', '#201321', 2.1);
    scene.add(ambient);
    const key = new THREE.DirectionalLight('#fff4df', 5);
    key.position.set(-3, 5, 3);
    scene.add(key);
    const amber = new THREE.PointLight('#D97706', 20, 10);
    amber.position.set(-2, 2.8, -2);
    scene.add(amber);
    const crimson = new THREE.PointLight('#E11D48', 9, 8);
    crimson.position.set(2, 1.5, -1);
    scene.add(crimson);
    const tableMaterial = ownMaterial(new THREE.MeshStandardMaterial({ color: '#191215', roughness: 0.47, metalness: 0.15 }));
    const table = new THREE.Mesh(ownGeometry(new THREE.CylinderGeometry(2.2, 2.3, 0.18, 64)), tableMaterial);
    table.position.y = -0.14;
    scene.add(table);
    const glass = ownMaterial(new THREE.MeshPhysicalMaterial({
      color: '#fff8ee', transmission: software ? 0.84 : 0.98, thickness: 0.075,
      roughness: software ? 0.12 : 0.045, metalness: 0, ior: 1.52,
      clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8,
      attenuationColor: new THREE.Color('#fff0df'), attenuationDistance: 6,
      side: THREE.DoubleSide,
    }));
    const bowlProfile = [
      new THREE.Vector2(0.045, 0.66), new THREE.Vector2(0.24, 0.72),
      new THREE.Vector2(0.52, 0.86), new THREE.Vector2(0.73, 1.12),
      new THREE.Vector2(0.82, 1.45), new THREE.Vector2(0.81, 1.7),
      new THREE.Vector2(0.73, 2.03), new THREE.Vector2(0.65, 2.28),
      new THREE.Vector2(0.625, 2.32), new THREE.Vector2(0.61, 2.315),
      new THREE.Vector2(0.635, 2.27), new THREE.Vector2(0.715, 2.02),
      new THREE.Vector2(0.795, 1.7), new THREE.Vector2(0.805, 1.45),
      new THREE.Vector2(0.715, 1.13), new THREE.Vector2(0.51, 0.88),
      new THREE.Vector2(0.23, 0.745), new THREE.Vector2(0.045, 0.69),
    ];
    const bowl = new THREE.Mesh(ownGeometry(new THREE.LatheGeometry(bowlProfile, software ? 48 : 96)), glass);
    scene.add(bowl);
    const stemProfile = [new THREE.Vector2(0, 0.015), new THREE.Vector2(0.55, 0.015), new THREE.Vector2(0.58, 0.04), new THREE.Vector2(0.48, 0.075), new THREE.Vector2(0.11, 0.11), new THREE.Vector2(0.035, 0.2), new THREE.Vector2(0.035, 0.66), new THREE.Vector2(0.07, 0.71)];
    scene.add(new THREE.Mesh(ownGeometry(new THREE.LatheGeometry(stemProfile, software ? 40 : 72)), glass));
    const sharedUniforms = {
      uTime: { value: 0 }, uMomentum: { value: 0.3 }, uPhase: { value: 0 },
      uBody: { value: 0 }, uDark: { value: 1 },
    };
    const volumeMaterial = ownMaterial(new THREE.ShaderMaterial({
      vertexShader: liquidVertex, fragmentShader: liquidFragment,
      uniforms: { ...sharedUniforms, uSurface: { value: 0 } },
      side: THREE.DoubleSide,
    }));
    const surfaceMaterial = ownMaterial(new THREE.ShaderMaterial({
      vertexShader: liquidVertex, fragmentShader: liquidFragment,
      uniforms: { ...sharedUniforms, uSurface: { value: 1 } },
      side: THREE.DoubleSide,
    }));
    const liquidProfile = [new THREE.Vector2(0, 0.76), new THREE.Vector2(0.22, 0.77), new THREE.Vector2(0.49, 0.9), new THREE.Vector2(0.69, 1.14), new THREE.Vector2(0.785, 1.45), new THREE.Vector2(0.79, 1.65)];
    const volume = new THREE.Mesh(ownGeometry(new THREE.LatheGeometry(liquidProfile, software ? 48 : 96)), volumeMaterial);
    volume.frustumCulled = false;
    scene.add(volume);
    const segments = software ? 48 : 96;
    const rings = software ? 12 : 24;
    const vertices = new Float32Array((rings + 1) * (segments + 1) * 3);
    const indices: number[] = [];
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= segments; s++) {
      const p = (r * (segments + 1) + s) * 3;
      const angle = s / segments * Math.PI * 2;
      vertices[p] = Math.cos(angle) * 0.79 * r / rings;
      vertices[p + 1] = 1.65;
      vertices[p + 2] = Math.sin(angle) * 0.79 * r / rings;
      if (r < rings && s < segments) {
        const a = r * (segments + 1) + s, b = a + segments + 1;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const surfaceGeometry = ownGeometry(new THREE.BufferGeometry());
    surfaceGeometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    surfaceGeometry.setIndex(indices);
    const surface = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
    surface.frustumCulled = false;
    scene.add(surface);
    // A quiet amber halo anchors the glass without an external texture.
    const haloMaterial = ownMaterial(new THREE.MeshBasicMaterial({ color: '#D97706', transparent: true, opacity: 0.16, depthWrite: false }));
    const halo = new THREE.Mesh(ownGeometry(new THREE.TorusGeometry(1.17, 0.012, 6, 96)), haloMaterial);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.035;
    scene.add(halo);
    let region = 'napa';
    let body = 'medium';
    let dark: boolean | undefined;
    let momentum = 0.35;
    let phase = 0;
    let active = true;
    return {
      frame(dt, elapsed, state) {
        if (disposed || (!active && dt !== 0)) return;
        dt = Math.min(0.033, Math.max(0, dt));
        if (state.region !== region || state.body !== body) {
          // A control change provides the swirl impulse. Body changes viscosity,
          // with no claim that an origin determines a physical tasting property.
          momentum += state.body === 'full' ? 1.12 : 1.42;
          momentum = Math.min(momentum, 2.4);
          region = state.region;
          body = state.body;
        }
        const viscosity = state.body === 'full' ? 1.35 : 0.85;
        momentum = THREE.MathUtils.damp(momentum, 0.12, viscosity, dt);
        phase += momentum * dt * 2.3;
        sharedUniforms.uTime.value = elapsed;
        sharedUniforms.uMomentum.value = momentum;
        sharedUniforms.uPhase.value = phase;
        sharedUniforms.uBody.value = THREE.MathUtils.damp(sharedUniforms.uBody.value, state.body === 'full' ? 1 : 0, 3, dt);
        if (dark !== state.dark) {
          dark = state.dark;
          background.set(dark ? '#0B0B0C' : '#fff5e8');
          _color.set(dark ? '#191215' : '#dfc6ac');
          tableMaterial.color.copy(_color);
          sharedUniforms.uDark.value = dark ? 1 : 0;
          ambient.intensity = dark ? 2.1 : 2.8;
          haloMaterial.opacity = dark ? 0.16 : 0.35;
        }
        // Reuse scratch storage even for the subtle light orbit.
        _vec3.set(-2 + Math.cos(phase) * 0.15, 2.8, -2 + Math.sin(phase) * 0.15);
        _mat4.makeTranslation(_vec3.x, _vec3.y, _vec3.z);
        amber.position.setFromMatrixPosition(_mat4);
        renderer.render(scene, camera);
      },
      resize(width, height) { camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); },
      setActive(value) { active = value; },
      dispose,
    };
  } catch (error) { dispose(); throw error; }
};
