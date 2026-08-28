import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { elevationColor, useElevationDataset } from "../../data/elevation";

type PolygonSet = number[][][][];

function pointInRing(lon:number,lat:number,ring:number[][]){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;}return inside;}
function onLand(lon:number,lat:number,polygons:PolygonSet){return polygons.some((polygon)=>pointInRing(lon,lat,polygon[0])&&!polygon.slice(1).some((hole)=>pointInRing(lon,lat,hole)));}

function TerrainMesh({ exaggeration, onCoordinate }: { exaggeration: number; onCoordinate: (value:string|null)=>void }) {
  const state = useElevationDataset();
  const [polygons,setPolygons]=useState<PolygonSet|null>(null);
  useEffect(()=>{fetch(`${import.meta.env.BASE_URL}data/boundaries/australia-states-2021.geojson`).then(r=>r.json()).then((collection)=>{
    const result:PolygonSet=[];
    for(const feature of collection.features){if(!/^[1-8]$/.test(feature.properties.state_code_2021))continue;const geometry=feature.geometry;if(geometry.type==='Polygon')result.push(geometry.coordinates);else if(geometry.type==='MultiPolygon')result.push(...geometry.coordinates);}
    setPolygons(result);
  });},[]);
  const geometry = useMemo(() => {
    if (state.status !== "ready" || !polygons) return null;
    const cols=240, rows=199, width=41, depth=34;
    const positions:number[]=[]; const colors:number[]=[]; const indices:number[]=[]; const land:boolean[]=[];
    const color=new THREE.Color();
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
      const lon=113+(x/(cols-1))*41, lat=-10-(y/(rows-1))*34;
      const isLand=onLand(lon,lat,polygons); const elevation=isLand?(state.dataset.elevationAt(lon,lat)??0):-80; land.push(isLand);
      positions.push((x/(cols-1)-.5)*width, elevation*.00001*exaggeration, (y/(rows-1)-.5)*depth);
      color.set(elevation<0?'#163947':elevationColor(elevation)); colors.push(color.r,color.g,color.b);
    }
    for(let y=0;y<rows-1;y++) for(let x=0;x<cols-1;x++) { const a=y*cols+x,b=a+1,c=a+cols,d=c+1;if(land[a]&&land[b]&&land[c])indices.push(a,c,b);if(land[b]&&land[c]&&land[d])indices.push(b,c,d); }
    const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3)); geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); geo.setIndex(indices); geo.computeVertexNormals();
    return geo;
  },[state,exaggeration,polygons]);
  if(state.status==='loading'||!polygons) return <Html center><div className="terrain-message">正在读取澳大利亚 DEM 与陆地边界…</div></Html>;
  if(state.status==='error') return <Html center><div className="terrain-message error"><b>真实高程数据未就绪</b><span>{state.error}</span></div></Html>;
  return geometry ? <mesh geometry={geometry} rotation={[0,0,0]} onPointerMove={(event)=>{event.stopPropagation();const lon=133.5+event.point.x;const lat=-27-event.point.z;const elevation=state.status==='ready'?state.dataset.elevationAt(lon,lat):null;onCoordinate(`${Math.abs(lat).toFixed(2)}°S · ${lon.toFixed(2)}°E · ${elevation===null?'海域':`${Math.round(elevation)} m`}`);}} onPointerOut={()=>onCoordinate(null)}><meshStandardMaterial vertexColors roughness={.82} metalness={0} side={THREE.DoubleSide}/></mesh> : null;
}

export default function Terrain3D() {
  const [exaggeration,setExaggeration]=useState(100);
  const [coordinate,setCoordinate]=useState<string|null>(null);
  return <div className="terrain-3d"><Canvas camera={{position:[0,26,31],fov:45}} shadows dpr={[1,1.6]}><color attach="background" args={['#153843']}/><fog attach="fog" args={['#153843',42,78]}/><hemisphereLight args={['#f8d89a','#15343a',1.4]}/><directionalLight position={[-15,28,12]} intensity={2.6} color="#fff0cf" castShadow/><directionalLight position={[18,12,-15]} intensity={.7} color="#76aabd"/><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.22,0]}><planeGeometry args={[46,39]}/><meshStandardMaterial color="#174b5a" roughness={.45} metalness={.12}/></mesh><TerrainMesh exaggeration={exaggeration} onCoordinate={setCoordinate}/><OrbitControls makeDefault enablePan minDistance={18} maxDistance={72} target={[0,0,0]} maxPolarAngle={Math.PI*.48}/></Canvas>
    <div className="terrain-toolbar"><span>垂直夸张</span><button className={exaggeration===1?'active':''} onClick={()=>setExaggeration(1)}>×1 真实</button><button className={exaggeration===100?'active':''} onClick={()=>setExaggeration(100)}>×100 教学</button></div>
    <div className="terrain-directions"><b className="north">N · 北</b><span className="west">W</span><span className="east">E</span><b className="south">S · 南</b></div>
    {coordinate&&<div className="terrain-coordinate">{coordinate}</div>}
  </div>;
}
