import { Canvas, useLoader } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

function Sphere({src}:{src:string}){const texture=useLoader(THREE.TextureLoader,src);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;return <mesh scale={[-1,1,1]}><sphereGeometry args={[12,48,32]}/><meshBasicMaterial map={texture} side={THREE.BackSide}/></mesh>}

export default function PanoramaViewer({src}:{src:string}){
  const controls=useRef<OrbitControlsImpl>(null);
  return <div className="panorama-viewer"><Canvas camera={{position:[0,0,.1],fov:68}}><Sphere src={src}/><OrbitControls ref={controls} enablePan={false} enableZoom minDistance={.05} maxDistance={.2} rotateSpeed={-.35}/></Canvas><button className="panorama-reset" onClick={()=>controls.current?.reset()}>↻ 重置视角</button><div className="panorama-help">拖拽观察 · 滚轮缩放</div></div>;
}
