import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CircleMarker, GeoJSON, MapContainer, Polyline, TileLayer, Tooltip, useMapEvents } from "react-leaflet";
import type { FeatureCollection } from "geojson";
import "leaflet/dist/leaflet.css";
import { CITIES, TROPIC_LAT } from "../../data/geography";
import { ELEVATION_STOPS } from "../../data/elevation";

const Terrain3D = lazy(() => import("../terrain/Terrain3D"));
type ViewMode = "terrain" | "satellite" | "3d";

function CoordinateReader({ onChange }: { onChange: (value: string) => void }) {
  useMapEvents({
    mousemove(event) { onChange(`${Math.abs(event.latlng.lat).toFixed(2)}°S · ${event.latlng.lng.toFixed(2)}°E`); },
    mouseout() { onChange("移动指针查看经纬度"); },
  });
  return null;
}

function ElevationLegend({mode}:{mode:ViewMode}) {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 600);
  const [position,setPosition]=useState<{x:number;y:number}|null>(null);
  const drag=useRef<{dx:number;dy:number;startX:number;startY:number}|null>(null); const moved=useRef(false);
  useEffect(()=>{const move=(event:PointerEvent)=>{if(!drag.current)return;if(Math.hypot(event.clientX-drag.current.startX,event.clientY-drag.current.startY)>3)moved.current=true;setPosition({x:Math.max(8,Math.min(window.innerWidth-220,event.clientX-drag.current.dx)),y:Math.max(86,Math.min(window.innerHeight-90,event.clientY-drag.current.dy))});};const up=()=>{drag.current=null;};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};},[]);
  return (
    <aside className={`map-legend ${collapsed ? "is-collapsed" : ""}`} style={position?{left:position.x,top:position.y,right:'auto'}:undefined}>
      <button className="legend-heading" onClick={() => {if(!moved.current)setCollapsed((v)=>!v);moved.current=false;}} onPointerDown={(event)=>{const rect=event.currentTarget.parentElement!.getBoundingClientRect();moved.current=false;drag.current={dx:event.clientX-rect.left,dy:event.clientY-rect.top,startX:event.clientX,startY:event.clientY};if(!position)setPosition({x:rect.left,y:rect.top});}} aria-expanded={!collapsed} title="拖动位置；点击折叠">
        <span><b>图例</b><small>{mode==='3d'?'本地 DEM 高程':'地图符号与边界'}</small></span><span>{collapsed ? "＋" : "−"}</span>
      </button>
      {!collapsed && <div className={`legend-body ${mode!=='3d'?'symbols-only':''}`}>
        {mode==='3d'&&<><div className="legend-scale" style={{ background: `linear-gradient(to top, ${ELEVATION_STOPS.map((s) => s.color).join(",")})` }} /><div className="legend-labels">{[...ELEVATION_STOPS].reverse().map((stop) => <span key={stop.value}>{stop.label}</span>)}</div></>}
        {mode!=='3d'&&<div className="legend-symbols"><span><i className="state-symbol" />州及领地边界</span><span><i className="city-symbol" />主要城市</span><span><i className="capital-symbol">★</i>国家首都</span><span><i className="tropic-symbol" />南回归线</span><small>底图色彩由在线地图服务绘制，不对应固定海拔刻度。</small></div>}
      </div>}
    </aside>
  );
}

export default function AustraliaMap({ onOpenProfile, onOpenCanberra }: { onOpenProfile: () => void; onOpenCanberra: () => void }) {
  const [mode, setMode] = useState<ViewMode>("terrain");
  const [coordinates, setCoordinates] = useState("移动指针查看经纬度");
  const [states, setStates] = useState<FeatureCollection | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [tilesFailed,setTilesFailed]=useState(false);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/boundaries/australia-states-2021.geojson`).then((r) => r.json()).then(setStates).catch(() => setStates(null));
  }, []);
  useEffect(()=>setTilesFailed(false),[mode]);
  const tropic = useMemo(() => [[TROPIC_LAT, 112.8], [TROPIC_LAT, 154.2]] as [number, number][], []);

  return <main className="map-screen">
    <header className="map-header">
      <div className="brand-lockup"><div className="brand-roundel">AU</div><div><p>AUSTRALIA · 地理课堂</p><h1>澳大利亚地形探索</h1></div></div>
      <nav className="mode-switch" aria-label="地图视图">
        {([['terrain','地形'],['satellite','卫星'],['3d','3D 地形']] as [ViewMode,string][]).map(([id,label]) => <button key={id} className={mode===id?'active':''} onClick={()=>setMode(id)}>{label}</button>)}
      </nav>
      <button className="icon-button" onClick={()=>setInfoOpen((v)=>!v)} aria-label="数据说明">i</button>
    </header>

    <section className="map-stage">
      {mode === "3d" ? <Suspense fallback={<div className="panel-loading">正在建立三维地形…</div>}><Terrain3D /></Suspense> :
      <MapContainer className="leaflet-map" center={[-27.4, 134.3]} zoom={4} minZoom={4} maxZoom={9} maxBounds={[[-47,107],[-7,160]]} zoomControl attributionControl>
        {mode === "terrain" ? <TileLayer url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png" maxZoom={17} attribution="Map data © OpenStreetMap contributors, SRTM | Map style © OpenTopoMap (CC-BY-SA)" eventHandlers={{tileerror:()=>setTilesFailed(true)}} /> :
          <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles © Esri — Source: Esri and imagery providers" eventHandlers={{tileerror:()=>setTilesFailed(true)}} />}
        {states && <GeoJSON data={states} style={{ color: mode==='satellite'?'#f4d889':'#fff7dc', weight:1.5, opacity:.95, fillColor:'#d9b678', fillOpacity: mode==='terrain'?.07:.02 }} />}
        <Polyline positions={tropic} pathOptions={{ color:'#ffcf5a', weight:2, dashArray:'8 7', opacity:.95 }} />
        <Polyline positions={tropic} pathOptions={{ color:'transparent', weight:18 }} eventHandlers={{ click:onOpenProfile }}>
          <Tooltip sticky direction="top"><b>南回归线 · 23.5°S</b><br/>点击查看西—东地形剖面</Tooltip>
        </Polyline>
        {CITIES.map((city) => <Fragment key={city.id}>
          {city.id==='canberra'&&<CircleMarker center={[city.lat,city.lon]} radius={22} pathOptions={{color:'transparent',fillColor:'transparent',fillOpacity:0,weight:0}} eventHandlers={{click:onOpenCanberra}} />}
          <CircleMarker center={[city.lat,city.lon]} radius={city.capital?7:4} pathOptions={{ color:'#fff7e2',weight:2,fillColor:city.capital?'#e85d3f':'#183f4b',fillOpacity:1 }} eventHandlers={city.id==='canberra'?{click:onOpenCanberra}:undefined}>
            <Tooltip permanent interactive={city.id==='canberra'} direction="right" offset={[6,0]} className={`city-label ${city.id==='canberra'?'city-label-action':''}`} eventHandlers={city.id==='canberra'?{click:onOpenCanberra}:undefined}><b>{city.nameZh}</b><small>{city.nameEn}</small>{city.capital&&<em>点击探索 →</em>}</Tooltip>
          </CircleMarker>
        </Fragment>)}
        <CoordinateReader onChange={setCoordinates}/>
      </MapContainer>}
      {tilesFailed&&mode!=='3d'&&<div className="tile-warning"><b>在线底图部分加载失败</b><span>州界、城市与教学入口仍可使用；请检查网络，或切换到本地 3D 地形。</span></div>}
      <div className="map-coordinates">{mode==='3d'?'拖拽旋转 · 右键平移 · 滚轮缩放':coordinates}</div>
      <div className="north-arrow"><b>N</b><span>◆</span></div>
      <ElevationLegend mode={mode} />
      {mode!=='3d'&&<button className="canberra-quest" onClick={onOpenCanberra}><span>★</span><b>堪培拉生态观察</b><small>进入 360° 教学场景 →</small></button>}
      <button className="profile-quest" onClick={onOpenProfile}><span>23.5°S</span><b>横穿大陆</b><small>开启南回归线剖面任务 →</small></button>
      {infoOpen && <aside className="data-note"><button onClick={()=>setInfoOpen(false)}>×</button><p className="eyebrow">DATA NOTE</p><h2>这一页的数据怎样工作？</h2><p>州界来自澳大利亚统计局 ASGS 2021。二维地形与卫星是联网视觉图层；3D 与剖面读取本地 Geoscience Australia DEM。</p><p>二维地形瓦片的颜色不能直接按右侧高程色带读数。要读取高程，请进入 3D 或剖面视图。</p></aside>}
    </section>
  </main>;
}
