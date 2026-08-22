import { useRef, useEffect, useCallback, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Sphere } from "@react-three/drei";
import * as THREE from "three";
import { motion } from "framer-motion";

interface ThreePanoramaProps {
  imageUrl: string;
  titleCn: string;
  descriptionCn: string;
}

// 全景球体 - 使用 Three.js TextureLoader 加载全景图映射到球体内表面
function PanoramaSphere({ imageUrl }: { imageUrl: string }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(
      imageUrl,
      (tex) => {
        setTexture(tex);
      },
      undefined,
      () => {} // silently handle load errors — placeholder already shown
    );
    return () => { if (texture) texture.dispose(); };
  }, [imageUrl]);

  if (!texture) {
    return (
      <mesh>
        <sphereGeometry args={[50, 24, 24]} />
        <meshBasicMaterial color="#1e293b" side={THREE.BackSide} />
      </mesh>
    );
  }

  return (
    <Sphere args={[50, 32, 32]}>
      <meshBasicMaterial map={texture} side={THREE.BackSide} toneMapped={false} />
    </Sphere>
  );
}

// 全景控制器
function PanoramaControls() {
  const { camera } = useThree();
  useEffect(() => { camera.position.set(0, 0, 0.1); }, [camera]);
  return (
    <OrbitControls
      enableZoom={true}
      enablePan={false}
      enableRotate={true}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      minDistance={0.1}
      maxDistance={0.5}
      target={[0, 0, 0]}
    />
  );
}

export default function ThreePanorama({ imageUrl, titleCn, descriptionCn }: ThreePanoramaProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(0); // 用于强制重新挂载 Canvas 实现重置

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    keyRef.current += 1;
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-slate-900">
      <Canvas
        key={keyRef.current}
        camera={{ position: [0, 0, 0.1], fov: 75 }}
        gl={{ antialias: true }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => gl.setClearColor('#1e293b')}
      >
        <PanoramaSphere imageUrl={imageUrl} />
        <PanoramaControls />
      </Canvas>

      {/* 标题 */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-4 left-4 bg-slate-900/90 backdrop-blur-sm px-4 py-3 rounded-lg shadow-xl border border-slate-700 z-10 pointer-events-none"
      >
        <h2 className="font-display font-bold text-white text-lg">{titleCn}</h2>
        <p className="text-sm text-slate-300 mt-1">{descriptionCn}</p>
      </motion.div>

      {/* 控制按钮 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-800/95 backdrop-blur-md px-4 py-2 rounded-full shadow-xl border border-slate-700 z-10"
      >
        <motion.button
          onClick={handleReset}
          className="p-2 hover:bg-slate-700 rounded-full transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="重置视角"
        >
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </motion.button>
        <div className="w-px h-6 bg-slate-600" />
        <motion.button
          onClick={toggleFullscreen}
          className="p-2 hover:bg-slate-700 rounded-full transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title={isFullscreen ? "退出全屏" : "全屏"}
        >
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isFullscreen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            )}
          </svg>
        </motion.button>
      </motion.div>

      {/* 操作提示 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute top-4 right-4 bg-slate-800/80 backdrop-blur-sm px-3 py-2 rounded-lg text-sm text-slate-400 z-10 pointer-events-none"
      >
        拖拽查看 · 滚轮缩放
      </motion.div>
    </div>
  );
}