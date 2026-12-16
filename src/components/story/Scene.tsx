"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { amounts, smooth } from "@/lib/story-timeline";

type Ref = { current: number };

const MODELS = {
  tree: "/models/web/tree_gn.glb",
  deadTree: "/models/web/drytree.glb",
  city: "/models/low-poly_city_buildings.glb",
  carA: "/models/web/cyberpunk_car.glb",
  carC: "/models/web/car3.glb",
  carD: "/models/web/1978_sedan.glb",
  bus: "/models/japanese_bus_nagoya_city_bus_aichi.glb",
};

const SKY_DAY = new THREE.Color("#a9d0e4");
const SKY_SMOG = new THREE.Color("#b8ae98");
const SKY_DEAD = new THREE.Color("#7d766a");
const GROUND_GREEN = new THREE.Color("#ffffff");
const GROUND_DRY = new THREE.Color("#c9b48a");
const GROUND_DEAD = new THREE.Color("#7a7266");

const RAIN_COUNT = 1400;
const SMOKE_COUNT = 400;
const ROAD_Z = 2;
const ROAD_TILE = 320 / 60;

// Where the city block sits: far behind the forest, centered, and as wide as the view
const CITY_Z = -120;
const CITY_WIDTH = 170;
const CITY_MAX_HEIGHT = 70;

// Sun: rises from behind the tree line to a spot in the upper-left of the opening frame.
// X and Z keep it in view from the first camera position.
const SUN_X = -103;
const SUN_Z = -272;
const SUN_START_Y = 6;
const SUN_END_Y = 62;
const SUN_RADIUS = 14;

// Global slow motion: 1 is normal speed, lower is slower
const TIME_SCALE = 0.35;

// Shared clock that always advances, so motion continues without scrolling
const sim = { t: 0 };

// Fixed traffic order. Each entry is a model and whether it needs a 180° turn,
// because that file faces backward. No model repeats next to itself.
const LINEUP: { key: "carA" | "carC" | "carD" | "bus"; flip: boolean }[] = [
  { key: "carA", flip: true },
  { key: "bus", flip: true },
  { key: "carD", flip: true },
  { key: "carC", flip: false },
  { key: "bus", flip: true },
  { key: "carD", flip: true },
  { key: "carA", flip: true },
  { key: "carC", flip: false },
  { key: "carD", flip: true },
];

const CAMERA_KEYS: {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
}[] = [
  { p: 0, pos: [0, 2.2, 10], look: [0, 3, -30] },
  { p: 0.26, pos: [-6, 4, 4], look: [0, 5, -35] },
  { p: 0.46, pos: [0, 10, 18], look: [0, 3, -20] },
  { p: 0.64, pos: [14, 22, 30], look: [0, 6, -10] },
  { p: 0.84, pos: [-4, 30, 48], look: [0, 4, -10] },
  { p: 1, pos: [0, 44, 70], look: [0, 0, -10] },
];

function cameraAt(p: number) {
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[i + 1].p) i++;
  const a = CAMERA_KEYS[i];
  const b = CAMERA_KEYS[i + 1];
  const t = smooth(a.p, b.p, p);
  return {
    pos: new THREE.Vector3(...a.pos).lerp(new THREE.Vector3(...b.pos), t),
    look: new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look), t),
  };
}

// Sun position: climbs from the tree line during the sunrise, then holds
function sunPosition(p: number) {
  const y = THREE.MathUtils.lerp(SUN_START_Y, SUN_END_Y, smooth(0, 0.12, p));
  return new THREE.Vector3(SUN_X, y, SUN_Z);
}

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

// Multiply every material's color, so pale or missing textures take on the tint
function tintMaterials(obj: THREE.Object3D, color: string) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach((mat) => {
      const s = mat as THREE.MeshStandardMaterial;
      if (s.map) s.map.colorSpace = THREE.SRGBColorSpace;
      s.color.set(color);
      s.needsUpdate = true;
    });
  });
}

// Scale a model to a target size and stand it on the ground.
// Used for single objects: trees and cars.
function prepare(source: THREE.Object3D, length: number, tint?: string) {
  const obj = source.clone(true);
  enableShadows(obj);
  if (tint) tintMaterials(obj, tint);

  obj.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  obj.scale.setScalar(length / Math.max(size.x, size.y, size.z, 0.001));

  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x, -box.min.y, -c.z);

  const root = new THREE.Group();
  root.add(obj);
  return root;
}

// The city file is a whole block, so it is stood upright by its thinnest
// dimension, scaled to a set width, and placed on the ground as one backdrop.
function prepareCityBlock(source: THREE.Object3D) {
  const obj = source.clone(true);
  enableShadows(obj);
  obj.rotation.set(0, 0, 0);

  obj.updateMatrixWorld(true);
  const d = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());

  // The thinnest dimension is the vertical one for a city block
  if (d.y <= d.x && d.y <= d.z) {
    // already upright
  } else if (d.x <= d.y && d.x <= d.z) {
    obj.rotation.z = Math.PI / 2;
  } else {
    obj.rotation.x = -Math.PI / 2;
  }

  obj.updateMatrixWorld(true);
  const d2 = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  const horizontal = Math.max(d2.x, d2.z, 0.001);
  const vertical = Math.max(d2.y, 0.001);
  obj.scale.setScalar(
    Math.min(CITY_WIDTH / horizontal, CITY_MAX_HEIGHT / vertical)
  );

  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.set(-c.x, -box.min.y, -c.z);

  const root = new THREE.Group();
  root.add(obj);
  root.position.set(0, 0, CITY_Z);
  return root;
}

// Turn a car so its long side runs along X. Flip it 180° if its front faces backward.
function alignAlongRoad(root: THREE.Object3D, flip = false) {
  root.updateMatrixWorld(true);
  const d = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  root.rotation.y = (d.z > d.x ? Math.PI / 2 : 0) + (flip ? Math.PI : 0);
  return root;
}

function useTemplate(path: string, length: number, tint?: string) {
  const gltf = useGLTF(path);
  return useMemo(
    () => prepare(gltf.scene, length, tint),
    [gltf.scene, length, tint]
  );
}

function useCityBlock() {
  const gltf = useGLTF(MODELS.city);
  return useMemo(() => prepareCityBlock(gltf.scene), [gltf.scene]);
}

function World({ progress }: { progress: Ref }) {
  const { scene } = useThree();

  const sunLight = useRef<THREE.DirectionalLight>(null!);
  const sunGroup = useRef<THREE.Group>(null!);
  const sunDiscMat = useRef<THREE.MeshBasicMaterial>(null!);
  const sunHaloMat = useRef<THREE.MeshBasicMaterial>(null!);
  const groundMat = useRef<THREE.MeshStandardMaterial>(null!);
  const roadMat = useRef<THREE.MeshStandardMaterial>(null!);
  const rainMat = useRef<THREE.PointsMaterial>(null!);
  const smokeMat = useRef<THREE.PointsMaterial>(null!);
  const cityRef = useRef<THREE.Group>(null!);

  const smokeSprite = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);

  const tree = useTemplate(MODELS.tree, 12, "#6f9f4a");
  const deadTree = useTemplate(MODELS.deadTree, 7, "#8a7a5c");
  const carA = useTemplate(MODELS.carA, 4.4);
  const carC = useTemplate(MODELS.carC, 4.4);
  const carD = useTemplate(MODELS.carD, 4.4);
  const bus = useTemplate(MODELS.bus, 11);
  const cityBlock = useCityBlock();

  const grass = useTexture({
    map: "/textures/grass-diff.jpg",
    normalMap: "/textures/grass-normal.png",
    roughnessMap: "/textures/grass-rough.png",
  });
  const asphalt = useTexture({
    map: "/textures/asphalt-diff.jpg",
    normalMap: "/textures/asphalt-normal.png",
    roughnessMap: "/textures/asphalt-rough.jpg",
  });

  useEffect(() => {
    [grass, asphalt].forEach((set, i) => {
      Object.values(set).forEach((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(i === 0 ? 40 : 60, i === 0 ? 40 : 4);
      });
    });
  }, [grass, asphalt]);

  // Forest: each tree has a living version and a dry version, shown after it's cut
  const forest = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 46 }, () => {
      const x = (r() - 0.5) * 120;
      const z = -10 - r() * 80;
      const size = 0.7 + r() * 0.6;
      const cut = r() * 0.55;
      const live = tree.clone(true);
      const dry = deadTree.clone(true);
      live.position.set(x, 0, z);
      dry.position.set(x, 0, z);
      return { live, dry, size, cut };
    });
  }, [tree, deadTree]);

  // Traffic: a fixed lineup in two lanes. Cars in the same lane share a speed,
  // so the gaps between them stay even. The lanes are offset so they don't line up.
  const traffic = useMemo(() => {
    const sources = { carA, carC, carD, bus };
    return LINEUP.map((entry, i) => {
      const lane = i % 2 === 0 ? -1 : 1;
      const obj = alignAlongRoad(sources[entry.key].clone(true), entry.flip);

      obj.userData.lane = lane;
      obj.userData.speed = lane < 0 ? 6.5 : 8;
      // 25 units between cars in each lane, lanes staggered by 12
      obj.userData.offset = Math.floor(i / 2) * 25 + (lane > 0 ? 12 : 0);
      return obj;
    });
  }, [bus, carA, carC, carD]);

  const rainGeo = useMemo(() => {
    const r = rng(21);
    const arr = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr[i * 3] = (r() - 0.5) * 120;
      arr[i * 3 + 1] = r() * 30;
      arr[i * 3 + 2] = -60 + r() * 70;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  const smokeGeo = useMemo(() => {
    const r = rng(33);
    const arr = new Float32Array(SMOKE_COUNT * 3);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      arr[i * 3] = (r() - 0.5) * 140;
      arr[i * 3 + 1] = r() * 14;
      arr[i * 3 + 2] = -2 + r() * 8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useFrame((state, dt) => {
    const p = progress.current;
    const a = amounts(p);

    // Advance the shared clock at the slow-motion rate. Everything that moves uses it.
    const step = dt * TIME_SCALE;
    sim.t += step;
    const t = sim.t;

    // Sun: its disc and its light share one position, so the shadows match the sun
    const sunPos = sunPosition(p);
    sunGroup.current.position.copy(sunPos);
    sunLight.current.position.copy(
      sunPos.clone().normalize().multiplyScalar(120)
    );

    // Light warms up as the sun rises, then dims with smog and goes out with the ecosystem
    const dawn = 0.25 + 0.75 * smooth(0, 0.12, p);
    sunLight.current.intensity =
      (2.6 - a.smog * 1.2) * (1 - a.dead * 0.85) * dawn;

    // Sun disc and glow: dim with smog, fade out at the end
    const sunVisible = (1 - smooth(0.74, 0.92, p)) * (1 - a.smog * 0.5);
    sunDiscMat.current.opacity = sunVisible;
    sunHaloMat.current.opacity = sunVisible * 0.35;

    // Sky, fog, and environment light: clear day, then smog, then grey
    if (!(scene.background instanceof THREE.Color))
      scene.background = new THREE.Color();
    const sky = scene.background as THREE.Color;
    sky.copy(SKY_DAY).lerp(SKY_SMOG, a.smog).lerp(SKY_DEAD, a.dead);
    if (!scene.fog) scene.fog = new THREE.Fog(sky.clone(), 40, 170);
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(sky);
    fog.far = 170 - a.smog * 70 - a.dead * 60;
    scene.environmentIntensity = 1 - a.smog * 0.45 - a.dead * 0.5;

    // Ground changes color with the ecosystem
    groundMat.current.color
      .copy(GROUND_GREEN)
      .lerp(GROUND_DRY, smooth(0.78, 0.9, p))
      .lerp(GROUND_DEAD, a.dead);

    // Trees: living trees grow, then get cut. Dry trees replace the cut ones.
    forest.forEach((tr) => {
      const alive = 1 - smooth(tr.cut, tr.cut + 0.05, a.cut);
      const grow = a.growth * (1 - a.shrink * 0.6);
      tr.live.scale.setScalar(Math.max(0.0001, tr.size * grow * alive));
      tr.dry.scale.setScalar(
        Math.max(
          0.0001,
          tr.size * a.growth * (1 - alive) * (1 - a.shrink * 0.4)
        )
      );
      if (!tr.live.parent) scene.add(tr.live, tr.dry);
    });

    // City: the block rises out of the ground during the Towers stage
    const rise = smooth(0.5, 0.64, p);
    cityRef.current.scale.set(1, Math.max(0.001, rise), 1);

    // Road texture scrolls at the average car speed, so the road and cars agree
    const roadOffset = (t * 7.25) / ROAD_TILE;
    asphalt.map.offset.x = roadOffset;
    asphalt.normalMap.offset.x = roadOffset;
    asphalt.roughnessMap.offset.x = roadOffset;

    // Road appears once people arrive
    roadMat.current.opacity = a.road;

    // Cars: the count grows from one to a dozen, and slow as the ecosystem dies
    traffic.forEach((car, i) => {
      const speed = car.userData.speed * (1 - a.dead * 0.9);
      car.position.set(
        ((t * speed + car.userData.offset) % 150) - 75,
        0,
        ROAD_Z + car.userData.lane
      );
      car.visible = i < a.cars;
      if (!car.parent) scene.add(car);
    });

    // Rain falls, then stops
    const rp = rainGeo.attributes.position as THREE.BufferAttribute;
    const rArr = rp.array as Float32Array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      rArr[i * 3 + 1] -= step * 22;
      if (rArr[i * 3 + 1] < 0) rArr[i * 3 + 1] = 30;
    }
    rp.needsUpdate = true;
    rainMat.current.opacity = a.rain * 0.6;

    // Smoke rises from the road
    const sp = smokeGeo.attributes.position as THREE.BufferAttribute;
    const sArr = sp.array as Float32Array;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      sArr[i * 3 + 1] += step * 3;
      if (sArr[i * 3 + 1] > 14) sArr[i * 3 + 1] = 0;
    }
    sp.needsUpdate = true;
    smokeMat.current.opacity = a.smoke * 0.45 * (1 - a.dead * 0.4);

    // Camera follows the scripted path, with a slow drift so the scene keeps breathing
    const key = cameraAt(p);
    const drift = new THREE.Vector3(
      Math.sin(t * 0.05) * 1.5,
      Math.sin(t * 0.035) * 0.4,
      Math.cos(t * 0.04) * 0.8
    );
    const target = key.pos.clone().add(drift);
    const look = key.look.clone().add(drift.clone().multiplyScalar(0.5));
    const k = 1 - Math.pow(0.02, dt);
    state.camera.position.lerp(target, k);
    state.camera.lookAt(look);
  });

  return (
    <>
      <hemisphereLight args={["#dfeefa", "#4d4236", 0.5]} />
      <directionalLight
        ref={sunLight}
        castShadow
        color="#fff1d0"
        intensity={2.6}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-160}
        shadow-camera-right={160}
        shadow-camera-top={160}
        shadow-camera-bottom={-160}
        shadow-camera-far={300}
      />

      {/* Visible sun: a bright core with a soft glow. Fog is off so it stays bright at distance. */}
      <group ref={sunGroup}>
        <mesh>
          <sphereGeometry args={[SUN_RADIUS, 32, 32]} />
          <meshBasicMaterial
            ref={sunDiscMat}
            color="#fff6d0"
            transparent
            opacity={1}
            fog={false}
            depthWrite={false}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[SUN_RADIUS * 3.2, 32, 32]} />
          <meshBasicMaterial
            ref={sunHaloMat}
            color="#ffe9a8"
            transparent
            opacity={0.35}
            fog={false}
            depthWrite={false}
          />
        </mesh>
      </group>

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 320]} />
        <meshStandardMaterial
          ref={groundMat}
          map={grass.map}
          normalMap={grass.normalMap}
          roughnessMap={grass.roughnessMap}
        />
      </mesh>

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, ROAD_Z]}
        receiveShadow
      >
        <planeGeometry args={[320, 12]} />
        <meshStandardMaterial
          ref={roadMat}
          map={asphalt.map}
          normalMap={asphalt.normalMap}
          roughnessMap={asphalt.roughnessMap}
          transparent
        />
      </mesh>

      <primitive ref={cityRef} object={cityBlock} />

      <points geometry={rainGeo}>
        <pointsMaterial
          ref={rainMat}
          color="#9cc5de"
          size={0.18}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>

      <points geometry={smokeGeo}>
        <pointsMaterial
          ref={smokeMat}
          map={smokeSprite}
          color="#8e887a"
          size={6}
          sizeAttenuation
          transparent
          opacity={0}
          depthWrite={false}
        />
      </points>
    </>
  );
}

export default function Scene({ progress }: { progress: Ref }) {
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        camera={{ fov: 50, position: [0, 2.2, 10], near: 0.1, far: 400 }}
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.9,
        }}
      >
        <Suspense fallback={null}>
          <Environment files="/hdri/qwantani_dawn.hdr" background={false} />
          <World progress={progress} />
        </Suspense>
      </Canvas>
    </div>
  );
}
