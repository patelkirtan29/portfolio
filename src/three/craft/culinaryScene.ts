import * as THREE from 'three';
import type { CraftFactory } from './types';

/** A small, allocation-free rope solver drives the actual extruded pasta mesh. */
export const createCulinaryScene: CraftFactory = (renderer, environment, software) => {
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
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 4.5, 7.7);
    camera.lookAt(0, 0.65, 0);
    const _vec3 = new THREE.Vector3();
    const _mat4 = new THREE.Matrix4();
    const _color = new THREE.Color();
    const background = new THREE.Color('#0B0B0C');
    scene.background = background;
    const ambient = new THREE.HemisphereLight('#FDE68A', '#242125', 2.1);
    scene.add(ambient);
    const key = new THREE.DirectionalLight('#fff1d0', 5);
    key.position.set(-3, 6, 3);
    scene.add(key);
    const rim = new THREE.PointLight('#EF4444', 16, 12);
    rim.position.set(3, 2.4, -2);
    scene.add(rim);
    const tableMaterial = ownMaterial(new THREE.MeshStandardMaterial({ color: '#131316', roughness: 0.8 }));
    const table = new THREE.Mesh(ownGeometry(new THREE.CylinderGeometry(3.4, 3.55, 0.2, 64)), tableMaterial);
    table.position.y = -0.22;
    scene.add(table);
    const steel = ownMaterial(new THREE.MeshStandardMaterial({ color: '#a5aaad', metalness: 0.96, roughness: 0.24, envMapIntensity: 1.7, side: THREE.DoubleSide }));
    const profile = [new THREE.Vector2(0, 0.01), new THREE.Vector2(1.43, 0.01), new THREE.Vector2(1.67, 0.13), new THREE.Vector2(1.86, 0.46), new THREE.Vector2(1.91, 0.6), new THREE.Vector2(1.96, 0.62), new THREE.Vector2(1.98, 0.58)];
    const pan = new THREE.Mesh(ownGeometry(new THREE.LatheGeometry(profile, software ? 48 : 80)), steel);
    pan.position.y = 0.08;
    scene.add(pan);
    const handle = new THREE.Mesh(ownGeometry(new THREE.CapsuleGeometry(0.085, 1.1, 5, 12)), steel);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(2.35, 0.5, 0);
    scene.add(handle);
    const ringMaterial = ownMaterial(new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#F59E0B', emissiveIntensity: 3.2, roughness: 0.3 }));
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(ownGeometry(new THREE.TorusGeometry(1.08 + i * 0.22, 0.015, 6, 64)), ringMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.085;
      scene.add(ring);
    }
    const pastaMaterial = ownMaterial(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.38, metalness: 0.02, side: THREE.DoubleSide }));
    const stripCount = software ? 12 : 16;
    const nodes = 25;
    const current = new Float32Array(stripCount * nodes * 3);
    const previous = new Float32Array(current.length);
    const lengths = new Float32Array(stripCount * (nodes - 1));
    const positions = new Float32Array(stripCount * nodes * 4 * 3);
    const normals = new Float32Array(positions.length);
    const indices: number[] = [];
    const sampled = new THREE.Vector3();
    for (let s = 0; s < stripCount; s++) {
      const phase = s * 2.399963;
      const radius = 0.33 + (s % 5) * 0.19;
      const points: THREE.Vector3[] = [];
      for (let k = 0; k < 7; k++) {
        const angle = phase + k * 0.65;
        points.push(new THREE.Vector3(Math.cos(angle) * radius, 0.25 + s * 0.022 + Math.sin(k * 1.3 + phase) * 0.065, Math.sin(angle) * radius));
      }
      const curve = new THREE.CatmullRomCurve3(points);
      for (let n = 0; n < nodes; n++) {
        curve.getPoint(n / (nodes - 1), sampled);
        const p = (s * nodes + n) * 3;
        current[p] = previous[p] = sampled.x;
        current[p + 1] = previous[p + 1] = sampled.y;
        current[p + 2] = previous[p + 2] = sampled.z;
        if (n) lengths[s * (nodes - 1) + n - 1] = Math.hypot(current[p] - current[p - 3], current[p + 1] - current[p - 2], current[p + 2] - current[p - 1]);
        if (n < nodes - 1) {
          const v = (s * nodes + n) * 4;
          for (let c = 0; c < 4; c++) {
            const next = (c + 1) % 4;
            indices.push(v + c, v + 4 + c, v + next, v + next, v + 4 + c, v + 4 + next);
          }
        }
      }
    }
    const pastaGeometry = ownGeometry(new THREE.BufferGeometry());
    const positionAttribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
    const normalAttribute = new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage);
    pastaGeometry.setAttribute('position', positionAttribute);
    pastaGeometry.setAttribute('normal', normalAttribute);
    pastaGeometry.setIndex(indices);
    const pasta = new THREE.Mesh(pastaGeometry, pastaMaterial);
    pasta.frustumCulled = false;
    scene.add(pasta);
    const steamCount = software ? 24 : 64;
    const steamMaterial = ownMaterial(new THREE.MeshBasicMaterial({ color: '#FDE68A', transparent: true, opacity: 0.055, depthWrite: false, blending: THREE.AdditiveBlending }));
    const steam = new THREE.InstancedMesh(ownGeometry(new THREE.IcosahedronGeometry(0.095, 0)), steamMaterial, steamCount);
    steam.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    steam.frustumCulled = false;
    scene.add(steam);
    let lastToss = 0;
    let dark: boolean | undefined;
    let active = true;
    const updateMesh = () => {
      for (let s = 0; s < stripCount; s++) for (let n = 0; n < nodes; n++) {
        const p = (s * nodes + n) * 3;
        const a = n === 0 ? p : p - 3;
        const b = n === nodes - 1 ? p : p + 3;
        const dx = current[b] - current[a];
        const dz = current[b + 2] - current[a + 2];
        const inv = 1 / (Math.hypot(dx, dz) || 1);
        const wx = -dz * inv * 0.052;
        const wz = dx * inv * 0.052;
        for (let c = 0; c < 4; c++) {
          const v = ((s * nodes + n) * 4 + c) * 3;
          const side = c === 0 || c === 3 ? -1 : 1;
          positions[v] = current[p] + wx * side;
          positions[v + 1] = current[p + 1] + (c < 2 ? 0.012 : -0.012);
          positions[v + 2] = current[p + 2] + wz * side;
        }
      }
      normals.fill(0);
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
        const abx = positions[b] - positions[a], aby = positions[b + 1] - positions[a + 1], abz = positions[b + 2] - positions[a + 2];
        const acx = positions[c] - positions[a], acy = positions[c + 1] - positions[a + 1], acz = positions[c + 2] - positions[a + 2];
        const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
        normals[a] += nx; normals[a + 1] += ny; normals[a + 2] += nz;
        normals[b] += nx; normals[b + 1] += ny; normals[b + 2] += nz;
        normals[c] += nx; normals[c + 1] += ny; normals[c + 2] += nz;
      }
      for (let i = 0; i < normals.length; i += 3) {
        const inv = 1 / (Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1);
        normals[i] *= inv; normals[i + 1] *= inv; normals[i + 2] *= inv;
      }
      positionAttribute.needsUpdate = normalAttribute.needsUpdate = true;
    };
    updateMesh();
    return {
      frame(dt, elapsed, state) {
        if (disposed || (!active && dt !== 0)) return;
        dt = Math.min(0.033, Math.max(0, dt));
        if (state.dark !== dark) {
          dark = state.dark;
          background.set(dark ? '#0B0B0C' : '#fff7e6');
          tableMaterial.color.set(dark ? '#131316' : '#e7d8bc');
          ambient.intensity = dark ? 2.1 : 2.8;
          _color.set(dark ? '#F59E0B' : '#d68a15');
          pastaMaterial.color.copy(_color);
          steamMaterial.color.set(dark ? '#FDE68A' : '#9a7051');
        }
        if (state.toss !== lastToss) {
          lastToss = state.toss;
          for (let s = 0; s < stripCount; s++) for (let n = 0; n < nodes; n++) {
            const p = (s * nodes + n) * 3;
            previous[p] = current[p] - (-current[p + 2] * 0.021 + Math.sin(n * 0.45 + s) * 0.012);
            previous[p + 1] = current[p + 1] - (0.065 + 0.022 * Math.sin(s * 2 + n * 0.18));
            previous[p + 2] = current[p + 2] - current[p] * 0.021;
          }
        }
        // Two short substeps keep the non-pinned ropes stable against the vessel.
        const h = dt * 0.5;
        for (let sub = 0; sub < (dt > 0 ? 2 : 0); sub++) {
          const decay = Math.exp(-3 * h);
          for (let p = 0; p < current.length; p += 3) {
            const x = current[p], y = current[p + 1], z = current[p + 2];
            current[p] += (x - previous[p]) * decay;
            current[p + 1] += (y - previous[p + 1]) * decay - 5.4 * h * h;
            current[p + 2] += (z - previous[p + 2]) * decay;
            previous[p] = x; previous[p + 1] = y; previous[p + 2] = z;
          }
          for (let pass = 0; pass < 6; pass++) {
            for (let s = 0; s < stripCount; s++) for (let n = 0; n < nodes - 1; n++) {
              const a = (s * nodes + n) * 3, b = a + 3;
              const dx = current[b] - current[a], dy = current[b + 1] - current[a + 1], dz = current[b + 2] - current[a + 2];
              const length = Math.hypot(dx, dy, dz) || 1;
              const correction = (length - lengths[s * (nodes - 1) + n]) / length * 0.5;
              current[a] += dx * correction; current[a + 1] += dy * correction; current[a + 2] += dz * correction;
              current[b] -= dx * correction; current[b + 1] -= dy * correction; current[b + 2] -= dz * correction;
            }
            for (let p = 0; p < current.length; p += 3) {
              const radius = Math.hypot(current[p], current[p + 2]);
              const floor = 0.14 + Math.max(0, radius - 1.35) * 0.8;
              if (current[p + 1] < floor) current[p + 1] = floor;
              if (radius > 1.78 && current[p + 1] < 0.7) {
                current[p] *= 1.78 / radius; current[p + 2] *= 1.78 / radius;
              }
            }
          }
        }
        updateMesh();
        for (let i = 0; i < steamCount; i++) {
          const life = (elapsed * (0.18 + (i % 7) * 0.008) + i * 0.618034) % 1;
          const angle = i * 2.399963 + life * 3.2;
          const r = 0.3 + (i % 11) * 0.075;
          // A rising helical field: radial expansion plus cross-axis curl.
          _vec3.set(Math.cos(angle) * r + Math.sin(life * 8 + i) * life * 0.18, 0.65 + life * 2.5, Math.sin(angle) * r + Math.cos(life * 7 + i) * life * 0.18);
          const scale = Math.sin(life * Math.PI) * (0.35 + life * 1.4);
          _mat4.makeScale(scale, scale * 1.8, scale);
          _mat4.setPosition(_vec3);
          steam.setMatrixAt(i, _mat4);
        }
        steam.instanceMatrix.needsUpdate = true;
        ringMaterial.emissiveIntensity = 2.5 + Math.sin(elapsed * 1.7) * 0.35;
        renderer.render(scene, camera);
      },
      resize(width, height) { camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix(); },
      setActive(value) { active = value; },
      dispose,
    };
  } catch (error) { dispose(); throw error; }
};
