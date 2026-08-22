/**
 * Profile3D — 澳大利亚 3D 地形剖面（流畅版）
 *
 * 问题修复：
 *   1. 飞行相机从全局变量 → useRef 命令队列
 *   2. 降低地形分辨率，避免主线程阻塞
 *   3. 地形只在 exaggeration 改变时才重建
 */

import { useRef, useMemo, forwardRef, useImperativeHandle, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { australiaElevation, elevationToColor } from "./useTerrainModel";

// ── 常量 ──────────────────────────────────────────────────────
const TERRAIN_RES = 100;
const PROFILE_SAMPLES = 200;
const DEFAULT_EXAG = 5;

// ── 暴露给父组件的 API ────────────────────────────────────────
export interface Profile3DHandle {
  flyTo(lon: number, lat: number): void;
  resetView(): void;
  exportScreenshot(): string;
}

// ══════════════════════════════════════════════════════════════
//  CameraCommand — 相机动画命令队列（ref 驱动，无全局状态）
// ══════════════════════════════════════════════════════════════

interface CameraCmd {
  targetPos: THREE.Vector3;
  targetLook: THREE.Vector3;
  startTime: number;
  duration: number;
}

function CameraAnimator({ cmdRef }: { cmdRef: React.MutableRefObject<CameraCmd | null> }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as any;
  const startRef = useRef<{ pos: THREE.Vector3; tgt: THREE.Vector3 } | null>(null);

  useFrame(() => {
    const cmd = cmdRef.current;
    if (!cmd) return;

    if (!startRef.current) {
      startRef.current = {
        pos: camera.position.clone(),
        tgt: controls?.target?.clone() || new THREE.Vector3(),
      };
    }

    const elapsed = performance.now() - cmd.startTime;
    const t = Math.min(1, elapsed / cmd.duration);
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

    camera.position.lerpVectors(startRef.current.pos, cmd.targetPos, ease);
    if (controls?.target) {
      controls.target.lerpVectors(startRef.current.tgt, cmd.targetLook, ease);
    }

    if (t >= 1) {
      cmdRef.current = null;
      startRef.current = null;
    }
  });

  return null;
}

// ══════════════════════════════════════════════════════════════
//  TerrainSurface — 地形网格（memo 化，只在依赖变化时重建）
// ══════════════════════════════════════════════════════════════

interface TerrainSurfaceProps {
  showOcean: boolean;
  exaggeration: number;
}

function TerrainSurface({ showOcean, exaggeration }: TerrainSurfaceProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const w = 154 - 113; // lonMax - lonMin
    const h = -10 - (-40); // latMax - latMin
    const geo = new THREE.PlaneGeometry(w, h, TERRAIN_RES - 1, TERRAIN_RES - 1);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      const lon = wx + (113 + 154) / 2;
      const lat = wz + (-40 + -10) / 2;
      let elev = australiaElevation(lon, lat);
      if (elev < 0 && showOcean) elev = 0;

      pos.setY(i, (elev * exaggeration) / 1000);
      const c = elevationToColor(elev);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showOcean, exaggeration]);

  return (
    <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.7} metalness={0.05} />
    </mesh>
  );
}

// ══════════════════════════════════════════════════════════════
//  ProfileGlowLine — 23.5°S 红光剖面线
// ══════════════════════════════════════════════════════════════

function ProfileGlowLine({ exaggeration }: { exaggeration: number }) {
  const lineRef = useRef<THREE.Mesh>(null);

  const tubeGeo = useMemo(() => {
    const lat = -23.5;
    const pts: THREE.Vector3[] = [];
    const step = (154 - 113) / (PROFILE_SAMPLES - 1);
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const lon = 113 + i * step;
      const elev = australiaElevation(lon, lat);
      pts.push(new THREE.Vector3(
        lon - (113 + 154) / 2,
        Math.max(0, elev) * exaggeration / 1000 + 0.15,
        lat - (-40 + -10) / 2,
      ));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.08, 8, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exaggeration]);

  useFrame(() => {
    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.55 + Math.sin(performance.now() * 0.003) * 0.15;
    }
  });

  return (
    <mesh ref={lineRef} geometry={tubeGeo} renderOrder={1}>
      <meshStandardMaterial
        color="#ff3333" roughness={0.2} metalness={0.1}
        emissive="#ff0000" emissiveIntensity={0.6} depthTest depthWrite
      />
    </mesh>
  );
}

// ══════════════════════════════════════════════════════════════
//  Loading fallback
// ══════════════════════════════════════════════════════════════

function LoadingFallback() {
  return (
    <mesh>
      <sphereGeometry args={[1, 16, 16]} />
      <meshBasicMaterial color="#1a2a3a" />
    </mesh>
  );
}

// ══════════════════════════════════════════════════════════════
//  SceneContent — Canvas 内部的全部内容
// ══════════════════════════════════════════════════════════════

interface SceneContentProps {
  showOcean: boolean;
  exaggeration: number;
  cmdRef: React.MutableRefObject<CameraCmd | null>;
}

function SceneContent({ showOcean, exaggeration, cmdRef }: SceneContentProps) {
  return (
    <>
      <ambientLight intensity={1.2} color="#445566" />
      <directionalLight position={[30, 25, 10]} intensity={4.5} color="#fff8e7" />
      <directionalLight position={[-10, 5, -5]} intensity={0.8} color="#8899cc" />
      <directionalLight position={[0, 3, -20]} intensity={1.0} color="#ffccaa" />
      <fog attach="fog" args={["#0a1628", 80, 200]} />

      <Suspense fallback={<LoadingFallback />}>
        <TerrainSurface showOcean={showOcean} exaggeration={exaggeration} />
      </Suspense>
      <ProfileGlowLine exaggeration={exaggeration} />

      {showOcean && (
        <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
          <planeGeometry args={[45, 34]} />
          <meshStandardMaterial
            color="#1a5c8a" roughness={0.3} metalness={0.4}
            transparent opacity={0.65} depthWrite={false}
          />
        </mesh>
      )}

      <CameraAnimator cmdRef={cmdRef} />
      <OrbitControls
        enableDamping dampingFactor={0.08}
        minDistance={8} maxDistance={80}
        maxPolarAngle={Math.PI * 0.55} minPolarAngle={0.1}
        target={[18, 1, 15]}
      />
    </>
  );
}

// ══════════════════════════════════════════════════════════════
//  Profile3D — 主组件（forwardRef 暴露 flyTo / resetView / exportScreenshot）
// ══════════════════════════════════════════════════════════════

interface Profile3DProps {
  showOcean?: boolean;
  exaggeration?: number;
}

const Profile3D = forwardRef<Profile3DHandle, Profile3DProps>(function Profile3D(
  { showOcean = true, exaggeration = DEFAULT_EXAG },
  ref
) {
  const cmdRef = useRef<CameraCmd | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const flyTo = (lon: number, lat: number) => {
    const wx = lon - (113 + 154) / 2;
    const wz = lat - (-40 + -10) / 2;
    const ey = Math.max(0, australiaElevation(lon, lat)) * exaggeration / 1000 + 5;
    cmdRef.current = {
      targetPos: new THREE.Vector3(wx + 3, ey + 3, wz + 5),
      targetLook: new THREE.Vector3(wx, ey, wz),
      startTime: performance.now(),
      duration: 1200,
    };
  };

  const resetView = () => {
    cmdRef.current = {
      targetPos: new THREE.Vector3(15, 22, 28),
      targetLook: new THREE.Vector3(18, 1, 15),
      startTime: performance.now(),
      duration: 1000,
    };
  };

  useImperativeHandle(ref, () => ({
    flyTo,
    resetView,
    exportScreenshot() {
      return canvasRef.current?.toDataURL("image/png") || "";
    },
  }));

  return (
    <Canvas
      ref={canvasRef as any}
      camera={{ position: [15, 22, 28], fov: 50 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      style={{ background: "radial-gradient(ellipse at center, #1a2a3a 0%, #0a0e14 100%)" }}
    >
      <SceneContent showOcean={showOcean} exaggeration={exaggeration} cmdRef={cmdRef} />
    </Canvas>
  );
});

export default Profile3D;
