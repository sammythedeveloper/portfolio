"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  useAnimations,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import * as THREE from "three";
import { AnimatePresence, motion } from "framer-motion";
import { smooth } from "@/lib/story-timeline";

type Ref = { current: number };

const MODELS = {
  tree: "/models/web/tree_gn.glb",
  fuelCar: "/models/web/cyberpunk_car.glb",
  fuelSedan: "/models/web/1978_sedan.glb",
  bus: "/models/japanese_bus_nagoya_city_bus_aichi.glb",
  evCar: "/models/web/ev_car.glb",
  evSemi: "/models/web/tesla_semi.glb",
  tesla: "/models/web/tesla.glb",
  bird: "/models/birds.glb",
};

const SKY_DEAD = new THREE.Color("#7d766a");
const SKY_DAY = new THREE.Color("#a9d0e4");

const GROUND_DEAD = new THREE.Color("#7a7266");
const GROUND_HEALTHY = new THREE.Color("#ffffff");

const ROAD_COLOR = "#3a3a3a";

const ROAD_Z = 2;
const ROAD_TILE = 320 / 60;

const TREE_COUNT = 46;
const BIRD_COUNT = 6;
const RAIN_COUNT = 900;
const SMOKE_COUNT = 300;

const TIME_SCALE = 0.35;

const sim = { t: 0 };

// Cinematic camera movement copied from the visual direction of scene.tsx.
const CAMERA_KEYS = [
  {
    p: 0,
    pos: [0, 2.2, 10],
    look: [0, 3, -30],
  },
  {
    p: 0.26,
    pos: [-6, 4, 4],
    look: [0, 5, -35],
  },
  {
    p: 0.46,
    pos: [0, 10, 18],
    look: [0, 3, -20],
  },
  {
    p: 0.64,
    pos: [14, 22, 30],
    look: [0, 6, -10],
  },
  {
    p: 0.84,
    pos: [-4, 30, 48],
    look: [0, 4, -10],
  },
  {
    p: 1,
    pos: [0, 44, 70],
    look: [0, 0, -10],
  },
];

function cameraAt(progress: number) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);

  let index = CAMERA_KEYS.findIndex((key, i) => {
    return (
      i < CAMERA_KEYS.length - 1 && p >= key.p && p <= CAMERA_KEYS[i + 1].p
    );
  });

  if (index < 0) index = CAMERA_KEYS.length - 2;

  const a = CAMERA_KEYS[index];
  const b = CAMERA_KEYS[index + 1];

  const local = THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1);

  const eased = smooth(0, 1, local);

  return {
    position: new THREE.Vector3(...a.pos).lerp(
      new THREE.Vector3(...b.pos),
      eased
    ),
    look: new THREE.Vector3(...a.look).lerp(
      new THREE.Vector3(...b.look),
      eased
    ),
  };
}

const STAGES = [
  {
    title: "Restoration",
    from: 0,
    to: 0.22,
    line: "We plant where forests once stood. One tree at a time, restoring the roots, the soil, and the life that depends on them.",
  },
  {
    title: "Clean Energy",
    from: 0.22,
    to: 0.48,
    line: "We move beyond fossil fuels. Electric vehicles offer cleaner journeys, reducing emissions and giving the air room to breathe.",
  },
  {
    title: "Innovation",
    from: 0.48,
    to: 0.7,
    line: "Technology becomes a resource for change. Smart sensors, cleaner systems, and better data help us use less and protect more.",
  },
  {
    title: "Reconnection",
    from: 0.7,
    to: 0.9,
    line: "As habitats recover, wildlife returns. Protected green corridors give species the space to move, grow, and thrive.",
  },
  {
    title: "A Better Future",
    from: 0.9,
    to: 1.01,
    line: "The future isn't about choosing between technology and nature. It's about using innovation to protect the world we share.",
  },
];

function rng(seed: number) {
  let s = seed;

  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;

    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

function tintMaterials(obj: THREE.Object3D, color: string) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;

    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];

    materials.forEach((material) => {
      const mat = material as THREE.MeshStandardMaterial;

      if (mat.map) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
      }

      mat.color.set(color);
      mat.needsUpdate = true;
    });
  });
}

function paintMaterials(obj: THREE.Object3D, color: string) {
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;

    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];

    materials.forEach((material) => {
      const mat = material as THREE.MeshStandardMaterial;

      mat.map = null;
      mat.emissive = new THREE.Color(0x000000);
      mat.emissiveIntensity = 0;
      mat.color.set(color);
      mat.metalness = 0.2;
      mat.roughness = 0.45;
      mat.transparent = false;
      mat.opacity = 1;
      mat.needsUpdate = true;
    });
  });
}

function prepare(
  source: THREE.Object3D,
  length: number,
  opts: { tint?: string; paint?: string } = {}
) {
  const obj = source.clone(true);

  enableShadows(obj);

  if (opts.tint) tintMaterials(obj, opts.tint);
  if (opts.paint) paintMaterials(obj, opts.paint);

  obj.updateMatrixWorld(true);

  const size = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());

  obj.scale.setScalar(length / Math.max(size.x, size.y, size.z, 0.001));

  obj.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(obj);
  const center = box.getCenter(new THREE.Vector3());

  obj.position.set(-center.x, -box.min.y, -center.z);

  const root = new THREE.Group();
  root.add(obj);

  return root;
}

function alignAlongRoad(root: THREE.Object3D, flip = false) {
  root.updateMatrixWorld(true);

  const dimensions = new THREE.Box3()
    .setFromObject(root)
    .getSize(new THREE.Vector3());

  root.rotation.y =
    (dimensions.z > dimensions.x ? Math.PI / 2 : 0) + (flip ? Math.PI : 0);

  return root;
}

function useTemplate(
  path: string,
  length: number,
  opts: { tint?: string; paint?: string } = {}
) {
  const gltf = useGLTF(path);

  return useMemo(
    () => prepare(gltf.scene, length, opts),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gltf.scene, length, opts.tint, opts.paint]
  );
}

function Bird({ index, progress }: { index: number; progress: Ref }) {
  const gltf = useGLTF(MODELS.bird);

  const template = useMemo(() => prepare(gltf.scene, 2.4), [gltf.scene]);

  const ref = useRef<THREE.Group>(null!);

  const { actions } = useAnimations(gltf.animations, ref);

  useEffect(() => {
    Object.values(actions)[0]?.play();
  }, [actions]);

  useFrame(() => {
    const visible = smooth(0.66, 0.8, progress.current);
    const t = sim.t;

    const speed = 5 + (index % 3) * 1.5;

    ref.current.position.set(
      ((t * speed + index * 11) % 90) - 45,
      10 + Math.sin(t * 0.7 + index) * 1.5 + (index % 3) * 1.5,
      -26 - (index % 4) * 4
    );

    ref.current.scale.setScalar(Math.max(0.0001, visible));
  });

  return <primitive ref={ref} object={template} />;
}

function Restoration({ progress }: { progress: Ref }) {
  const { scene } = useThree();

  const groundMat = useRef<THREE.MeshStandardMaterial>(null!);

  const roadMat = useRef<THREE.MeshStandardMaterial>(null!);

  const rainMat = useRef<THREE.PointsMaterial>(null!);

  const smokeMat = useRef<THREE.PointsMaterial>(null!);

  const smokeSprite = useMemo(() => {
    const canvas = document.createElement("canvas");

    canvas.width = canvas.height = 64;

    const ctx = canvas.getContext("2d")!;

    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);

    gradient.addColorStop(0, "rgba(255,255,255,1)");

    gradient.addColorStop(1, "rgba(255,255,255,0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.CanvasTexture(canvas);
  }, []);

  const tree = useTemplate(MODELS.tree, 18, { tint: "#6f9f4a" });

  const fuelCar = useTemplate(MODELS.fuelCar, 4.4);

  const fuelSedan = useTemplate(MODELS.fuelSedan, 4.4);

  const bus = useTemplate(MODELS.bus, 11);

  const evCar = useTemplate(MODELS.evCar, 7.6);

  const evSemi = useTemplate(MODELS.evSemi, 9);

  const tesla = useTemplate(MODELS.tesla, 7);

  const grass = useTexture({
    map: "/textures/grass-diff.jpg",
    normalMap: "/textures/grass-normal.png",
    roughnessMap: "/textures/grass-rough.png",
  });

  const asphalt = useTexture({
    map: "/textures/asphalt-diff.jpg",
    normalMap: "/textures/asphalt-diff.jpg",
    roughnessMap: "/textures/asphalt-diff.jpg",
  });

  useEffect(() => {
    [grass, asphalt].forEach((set, i) => {
      Object.values(set).forEach((texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(i === 0 ? 40 : 60, i === 0 ? 40 : 4);
      });
    });
  }, [grass, asphalt]);

  // Trees appear one after another as the environment recovers.
  const forest = useMemo(() => {
    const random = rng(7);

    return Array.from({ length: TREE_COUNT }, (_, i) => {
      const obj = tree.clone(true);

      obj.position.set((random() - 0.5) * 120, 0, -10 - random() * 80);

      obj.scale.setScalar(0.0001);

      return {
        obj,
        size: 0.7 + random() * 0.6,
        order: i / TREE_COUNT,
      };
    });
  }, [tree]);

  // Traffic is arranged in two lanes.

  const vehicles = useMemo(() => {
    const fuelSources = [
      { src: fuelCar, flip: false },
      { src: fuelSedan, flip: false },
      { src: bus, flip: false },
    ];

    const evSources = [
      { src: evCar, flip: true },
      { src: evSemi, flip: true },
      { src: tesla, flip: false },
    ];

    const SPACING = 24;

    return Array.from({ length: 8 }, (_, i) => {
      const isFuel = i % 2 === 0;

      const pick = isFuel
        ? fuelSources[Math.floor(i / 2) % fuelSources.length]
        : evSources[Math.floor(i / 2) % evSources.length];

      const lane = i % 4 < 2 ? -1 : 1;

      const obj = alignAlongRoad(pick.src.clone(true), pick.flip);

      obj.userData = {
        kind: isFuel ? "fuel" : "ev",
        lane,
        speed: lane < 0 ? 6.5 : 6.5,
        offset: i * SPACING,
        spacing: SPACING,
      };

      return obj;
    });
  }, [fuelCar, fuelSedan, bus, evCar, evSemi, tesla]);

  const rainGeo = useMemo(() => {
    const random = rng(21);

    const positions = new Float32Array(RAIN_COUNT * 3);

    for (let i = 0; i < RAIN_COUNT; i++) {
      positions[i * 3] = (random() - 0.5) * 120;

      positions[i * 3 + 1] = random() * 30;

      positions[i * 3 + 2] = -60 + random() * 70;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    return geometry;
  }, []);

  const smokeGeo = useMemo(() => {
    const random = rng(33);

    const positions = new Float32Array(SMOKE_COUNT * 3);

    for (let i = 0; i < SMOKE_COUNT; i++) {
      positions[i * 3] = (random() - 0.5) * 140;

      positions[i * 3 + 1] = random() * 14;

      positions[i * 3 + 2] = -2 + random() * 8;
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    return geometry;
  }, []);

  useFrame((state, dt) => {
    const p = progress.current;

    const step = dt * TIME_SCALE;

    sim.t += step;

    const t = sim.t;

    // --------------------------------------------------
    // Atmosphere and environment
    // --------------------------------------------------

    const heal = smooth(0, 0.6, p);

    if (!(scene.background instanceof THREE.Color)) {
      scene.background = new THREE.Color();
    }

    const sky = scene.background as THREE.Color;

    sky.copy(SKY_DEAD).lerp(SKY_DAY, heal);

    if (!scene.fog) {
      scene.fog = new THREE.Fog(new THREE.Color(), 40, 170);
    }

    const fog = scene.fog as THREE.Fog;

    fog.color.copy(sky);
    fog.near = 40;
    fog.far = 120 + heal * 60;

    groundMat.current.color.copy(GROUND_DEAD).lerp(GROUND_HEALTHY, heal);

    // --------------------------------------------------
    // Forest growth
    // --------------------------------------------------

    const plant = smooth(0, 0.3, p);

    forest.forEach((tr) => {
      const growth = smooth(tr.order * 0.7, tr.order * 0.7 + 0.3, plant);

      tr.obj.scale.setScalar(Math.max(0.0001, tr.size * growth));
    });

    // --------------------------------------------------
    // Fuel and electric traffic
    // --------------------------------------------------

    const ev = smooth(0.2, 0.46, p);
    const fuel = 1 - ev;

    vehicles.forEach((car) => {
      const isFuel = car.userData.kind === "fuel";

      const amount = isFuel ? fuel : ev;

      const speed = car.userData.speed;

      const spacing = car.userData.spacing;
      const offset = car.userData.offset;

      const travel = (((offset - t * speed) % 192) + 192) % 192;

      car.position.set(travel - 96, 0, ROAD_Z + car.userData.lane);

      car.scale.setScalar(Math.max(0.0001, amount));

      car.visible = amount > 0.02;
    });

    // --------------------------------------------------
    // Smoke
    // --------------------------------------------------

    smokeMat.current.opacity = fuel * 0.4 * (1 - heal * 0.3);

    const smokePositions = smokeGeo.attributes
      .position as THREE.BufferAttribute;

    const smokeArray = smokePositions.array as Float32Array;

    for (let i = 0; i < SMOKE_COUNT; i++) {
      smokeArray[i * 3 + 1] += step * 3;

      if (smokeArray[i * 3 + 1] > 14) {
        smokeArray[i * 3 + 1] = 0;
      }
    }

    smokePositions.needsUpdate = true;

    // --------------------------------------------------
    // Rain
    // --------------------------------------------------

    const rain = smooth(0.66, 0.85, p);

    rainMat.current.opacity = rain * 0.6;

    const rainPositions = rainGeo.attributes.position as THREE.BufferAttribute;

    const rainArray = rainPositions.array as Float32Array;

    for (let i = 0; i < RAIN_COUNT; i++) {
      rainArray[i * 3 + 1] -= step * 22;

      if (rainArray[i * 3 + 1] < 0) {
        rainArray[i * 3 + 1] = 30;
      }
    }

    rainPositions.needsUpdate = true;

    // --------------------------------------------------
    // Road texture movement
    // --------------------------------------------------

    const roadOffset = (t * 7.25) / ROAD_TILE;

    asphalt.map.offset.x = roadOffset;

    if (asphalt.normalMap) {
      asphalt.normalMap.offset.x = roadOffset;
    }

    if (asphalt.roughnessMap) {
      asphalt.roughnessMap.offset.x = roadOffset;
    }

    // --------------------------------------------------
    // Cinematic camera
    // --------------------------------------------------

    const camera = cameraAt(p);

    const drift = new THREE.Vector3(
      Math.sin(t * 0.05) * 1.5,
      Math.sin(t * 0.035) * 0.4,
      Math.cos(t * 0.04) * 0.8
    );

    const targetPosition = camera.position.clone().add(drift);

    const targetLook = camera.look
      .clone()
      .add(drift.clone().multiplyScalar(0.5));

    const damping = 1 - Math.pow(0.02, dt);

    state.camera.position.lerp(targetPosition, damping);

    const currentLook = new THREE.Vector3();

    state.camera.getWorldDirection(currentLook);

    const currentTarget = state.camera.position.clone().add(currentLook);

    currentTarget.lerp(targetLook, damping);

    state.camera.lookAt(currentTarget);
  });

  return (
    <>
      {/* Lighting */}

      <hemisphereLight args={["#dfeefa", "#4d4236", 0.8]} />

      <directionalLight
        castShadow
        position={[-30, 40, -40]}
        color="#fff1d0"
        intensity={2.2}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-160}
        shadow-camera-right={160}
        shadow-camera-top={160}
        shadow-camera-bottom={-160}
        shadow-camera-far={300}
      />

      <ambientLight intensity={0.25} />

      {/* Ground */}

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 320]} />

        <meshStandardMaterial
          ref={groundMat}
          map={grass.map}
          normalMap={grass.normalMap}
          roughnessMap={grass.roughnessMap}
        />
      </mesh>

      {/* Road - same proportions as scene.tsx */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, ROAD_Z]}
        receiveShadow
      >
        <planeGeometry args={[320, 12]} />

        <meshStandardMaterial
          ref={roadMat}
          color={ROAD_COLOR}
          map={asphalt.map}
          normalMap={asphalt.normalMap}
          roughnessMap={asphalt.roughnessMap}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      {/* Forest */}

      {forest.map((tr, i) => (
        <primitive key={`tree-${i}`} object={tr.obj} />
      ))}

      {/* Vehicles */}

      {vehicles.map((car, i) => (
        <primitive key={`car-${i}`} object={car} />
      ))}

      {/* Wildlife */}

      {Array.from({ length: BIRD_COUNT }, (_, i) => (
        <Bird key={`bird-${i}`} index={i} progress={progress} />
      ))}

      {/* Rain */}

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

      {/* Smoke */}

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

export default function Recovery() {
  const progress = useRef(0);

  const containerRef = useRef<HTMLDivElement>(null);

  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const element = containerRef.current;

      if (!element) return;

      const travel = element.offsetHeight - window.innerHeight;

      const p = Math.min(
        1,
        Math.max(0, -element.getBoundingClientRect().top / Math.max(1, travel))
      );

      progress.current = p;

      const index = STAGES.findIndex(
        (stage) => p >= stage.from && p < stage.to
      );

      setStageIndex(index === -1 ? STAGES.length - 1 : index);
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const stage = STAGES[stageIndex];

  return (
    <section
      ref={containerRef}
      className="relative bg-black"
      style={{ height: "600vh" }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div className="absolute inset-0">
          <Canvas
            shadows
            camera={{
              fov: 50,
              position: [0, 2.2, 10],
              near: 0.1,
              far: 400,
            }}
            dpr={[1, 1.75]}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.9,
            }}
          >
            <Suspense fallback={null}>
              <Environment files="/hdri/qwantani_dawn.hdr" background={false} />

              <Restoration progress={progress} />
            </Suspense>
          </Canvas>
        </div>

        {/* Story text */}

        <AnimatePresence mode="wait">
          <motion.div
            key={stage.title}
            initial={{
              opacity: 0,
              y: 12,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -12,
            }}
            transition={{
              duration: 0.6,
            }}
            className="pointer-events-none absolute inset-x-0 bottom-12 flex justify-center px-6"
          >
            <div className="max-w-xl rounded-2xl border border-white/10 bg-black/45 px-6 py-5 text-center text-white shadow-2xl backdrop-blur-md">
              <p className="mb-2 text-[11px] uppercase tracking-[0.3em] text-white/60">
                The turn: {stage.title}
              </p>

              <p
                className="text-2xl leading-snug md:text-3xl"
                style={{
                  fontFamily: "var(--font-instrument-serif), Georgia, serif",
                }}
              >
                {stage.line}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
