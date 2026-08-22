/**
 * Terrain3DView — 3D 地形图
 *
 * SRTM 高程 + 12 级色表 + 自由相机
 * 陆地轮廓切削 + 方向标注 + 垂直夸张切换
 */

import { useMemo, Suspense, useState, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { australiaElevation } from "../Profile/useTerrainModel";

const RES  = 200;
const L0 = 113, L1 = 154, W = L1 - L0;
const B0 = -40, B1 = -10, H = B1 - B0;

// ── 12 级色表 ──────────────────────────────────────────
const STOPS: [number, number, number, number][] = [
  [-15,  0.47, 0.66, 0.60], [0, 0.50, 0.69, 0.31],
  [50,   0.60, 0.72, 0.38], [150, 0.72, 0.78, 0.47],
  [300,  0.75, 0.77, 0.47], [500, 0.75, 0.71, 0.41],
  [800,  0.72, 0.66, 0.35], [1100, 0.69, 0.60, 0.31],
  [1500, 0.66, 0.56, 0.31], [1800, 0.82, 0.78, 0.72],
  [2100, 0.91, 0.88, 0.85], [2228, 0.97, 0.96, 0.94],
];

function elevColor(e: number): [number, number, number] {
  if (e <= STOPS[0][0]) return [STOPS[0][1], STOPS[0][2], STOPS[0][3]];
  if (e >= STOPS[STOPS.length - 1][0])
    return [STOPS[STOPS.length - 1][1], STOPS[STOPS.length - 1][2], STOPS[STOPS.length - 1][3]];
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (e >= STOPS[i][0] && e <= STOPS[i + 1][0]) {
      const t = (e - STOPS[i][0]) / (STOPS[i + 1][0] - STOPS[i][0]);
      return [
        STOPS[i][1] + (STOPS[i + 1][1] - STOPS[i][1]) * t,
        STOPS[i][2] + (STOPS[i + 1][2] - STOPS[i][2]) * t,
        STOPS[i][3] + (STOPS[i + 1][3] - STOPS[i][3]) * t,
      ];
    }
  }
  return [0.5, 0.69, 0.31];
}

// ═══════════════════════════════════════════════════════

function TerrainMesh({ exag, onHover }: { exag: number; onHover?: (info: { lat: number; lon: number; elev: number } | null) => void }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, RES - 1, RES - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const OCEAN_Y = -0.1;
    const LAND_BUMP = 0.08; // 陆地最小凸起，确保海岸线可见

    for (let i = 0; i < pos.count; i++) {
      const lon = pos.getX(i) + (L0 + L1) / 2;
      // Z轴取反 — rotateX 后南在+Z，需要北在+Z（屏幕上方）
      const lat = -pos.getZ(i) + (B0 + B1) / 2;
      const elev = australiaElevation(lon, lat);

      // 陆地上升(含最小凸起)，海洋切削
      pos.setY(i, elev > 0 ? LAND_BUMP + elev * exag / 1000 : OCEAN_Y);

      const [r, g, b] = elevColor(elev);
      // 海岸线加深（海拔 0~20m 区域微暗，形成海岸轮廓线）
      const coastal = elev > 0 && elev < 20 ? 0.7 : 1.0;
      col[i * 3] = r * coastal;
      col[i * 3 + 1] = g * coastal;
      col[i * 3 + 2] = b * coastal;
    }

    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [exag]);

  return (
    <mesh geometry={geo} castShadow receiveShadow
      onPointerMove={(e: any) => {
        if (e.point) {
          const lon = e.point.x + (L0 + L1) / 2;
          const lat = -e.point.z + (B0 + B1) / 2;  // Z取反，和顶点一致
          onHover?.({ lat, lon, elev: australiaElevation(lon, lat) });
        }
      }}
      onPointerOut={() => onHover?.(null)}
    >
      <meshStandardMaterial vertexColors roughness={0.4} metalness={0.01} />
    </mesh>
  );
}

function Ocean() {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.1} receiveShadow>
      <planeGeometry args={[W + 2, H + 2]} />
      <meshStandardMaterial color="#225577" roughness={0.08} metalness={0.7}
        transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}

// ── 方向标注 (3D 文字) ──────────────────────────────────

const LABEL_Y = 0.15;
const LABEL_COLOR = "#8899aa";
const LABEL_SIZE = 1.2;

// ── 相机状态管理器 ──────────────────────────────────────
type CamState = { pos: [number,number,number]; tgt: [number,number,number] } | null;

function CamManager({ saved, onRestored }: { saved: React.MutableRefObject<CamState>; onRestored: () => void }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls as any);
  const hasRestored = useRef(false);

  // 首次进入时恢复视角
  useMemo(() => {
    if (!hasRestored.current && saved.current) {
      const { pos, tgt } = saved.current;
      setTimeout(() => {
        camera.position.set(...pos);
        controls?.target?.set(...tgt);
        controls?.update?.();
        hasRestored.current = true;
      }, 100);
    }
  }, [camera, controls, saved]);

  // 暴露保存方法到全局（供外部按钮调用）
  useMemo(() => {
    (window as any).__save3dCam = () => {
      saved.current = {
        pos: [camera.position.x, camera.position.y, camera.position.z],
        tgt: [controls?.target?.x ?? 18, controls?.target?.y ?? 1.2, controls?.target?.z ?? -15],
      };
      onRestored(); // trigger re-render so parent knows
    };
  }, [camera, controls, saved, onRestored]);

  return null;
}

// ── 方向标注 ────────────────────────────────────────────

function DirectionLabels() {
  const hw = W / 2 - 1.5;
  const hh = H / 2 - 1.5;
  return (
    <group>
      <Text position={[0, LABEL_Y, hh]} rotation-x={-Math.PI/2} fontSize={LABEL_SIZE}
        color={LABEL_COLOR} anchorX="center" anchorY="middle">S 南</Text>
      <Text position={[0, LABEL_Y, -hh]} rotation-x={-Math.PI/2} fontSize={LABEL_SIZE}
        color={LABEL_COLOR} anchorX="center" anchorY="middle">N 北</Text>
      <Text position={[-hw, LABEL_Y, 0]} rotation-x={-Math.PI/2} fontSize={LABEL_SIZE}
        color={LABEL_COLOR} anchorX="center" anchorY="middle">W 西</Text>
      <Text position={[hw, LABEL_Y, 0]} rotation-x={-Math.PI/2} fontSize={LABEL_SIZE}
        color={LABEL_COLOR} anchorX="center" anchorY="middle">E 东</Text>
    </group>
  );
}

// ══════════════════════════════════════════════════════

interface Props {
  exag?: number;
  onExagChange?: (v: number) => void;
  savedCamera: React.MutableRefObject<CamState>;
}

export default function Terrain3DView({ exag = 5.2, onExagChange, savedCamera }: Props) {
  const [hover, setHover] = useState<{ lat: number; lon: number; elev: number } | null>(null);
  const [, forceUpdate] = useState(0);

  return (
    <div className="w-full h-full relative" style={{
      background: "radial-gradient(ellipse at 50% 55%, #1e3a52 0%, #0b1622 100%)",
    }}>
      <Canvas
        camera={{ position: [8, 32, -20], fov: 36 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        shadows
      >
        <Suspense fallback={null}>
          <ambientLight intensity={1.45} color="#aabbcc" />
          <directionalLight position={[35, 38, 22]} intensity={3.8} color="#fffdf5" castShadow />
          <directionalLight position={[-12, 5, -8]} intensity={0.45} color="#8899cc" />
          <fog attach="fog" args={["#0b1622", 80, 250]} />

          <TerrainMesh exag={exag} onHover={setHover} />
          <Ocean />
          <DirectionLabels />
          <CamManager saved={savedCamera} onRestored={() => forceUpdate((n) => n + 1)} />

          <OrbitControls
            enableDamping dampingFactor={0.08}
            minDistance={4} maxDistance={150}
            enablePan={true}
            target={[18, 1.2, -15]}
          />
        </Suspense>
      </Canvas>

      {/* 底部中央 — 坐标 HUD */}
      {hover && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none"
          style={{
            background: "rgba(20,30,40,0.8)", backdropFilter: "blur(8px)",
            border: "1px solid rgba(160,120,80,0.25)", borderRadius: 6,
            padding: "3px 14px",
          }}>
          <span className="text-[10px] text-[#aabbcc] font-mono tracking-wider">
            {Math.abs(hover.lat).toFixed(1)}°S &nbsp;│&nbsp; {hover.lon.toFixed(1)}°E
            &nbsp;│&nbsp; {hover.elev.toFixed(0)}m
          </span>
        </div>
      )}

      {/* 右下角 — 控件 */}
      <div className="absolute bottom-4 right-4 z-[1000] flex flex-col gap-2 items-end">
        <div className="flex rounded-lg overflow-hidden shadow-lg"
          style={{ border:"1px solid rgba(160,120,80,0.3)", background:"rgba(20,30,40,0.8)", backdropFilter:"blur(8px)" }}>
          {[
            { v: 1.0, label: "×1 真实" },
            { v: 5.2, label: "×5 夸张" },
          ].map(({ v, label }) => (
            <button key={v}
              onClick={() => onExagChange?.(v)}
              className="px-3 py-1.5 text-[10px] font-medium transition-colors"
              style={{
                background: exag === v ? "rgba(200,160,80,0.25)" : "transparent",
                color: exag === v ? "#f0d080" : "#8899aa",
              }}
            >{label}</button>
          ))}
        </div>
        {savedCamera.current && (
          <button
            onClick={() => {
              savedCamera.current = null;
              forceUpdate((n) => n + 1);
            }}
            className="px-2.5 py-1 text-[10px] rounded-lg transition-colors"
            style={{ background:"rgba(20,30,40,0.7)", border:"1px solid rgba(160,120,80,0.2)", color:"#8899aa", backdropFilter:"blur(8px)" }}
          >清除视角</button>
        )}
      </div>

      {/* 右下角上方 — 保存视角按钮 */}
      <div className="absolute bottom-4 right-48 z-[1000]">
        <button
          onClick={() => (window as any).__save3dCam?.()}
          className="px-3 py-1.5 text-[10px] rounded-lg font-medium transition-colors"
          style={{ background:"rgba(20,30,40,0.8)", border:"1px solid rgba(160,120,80,0.3)", color:"#c0d0e0", backdropFilter:"blur(8px)" }}
        >📌 固定视角</button>
      </div>

    </div>
  );
}
