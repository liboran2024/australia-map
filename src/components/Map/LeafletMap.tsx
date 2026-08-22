/**
 * LeafletMap — 澳大利亚地形图
 */

import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import DraggableLegend from "./DraggableLegend";
import Terrain3DView from "./Terrain3DView";

// ── Leaflet icon fix ────────────────────────────────────
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconShadowUrl from "leaflet/dist/images/marker-shadow.png";
L.Marker.prototype.options.icon = L.icon({
  iconUrl, shadowUrl: iconShadowUrl,
  iconSize: [25, 41], iconAnchor: [12, 41],
  popupAnchor: [1, -34], shadowSize: [41, 41],
});

const WORLD: L.LatLngBoundsLiteral = [[-50, 105], [-5, 162]];

const STATE_LABELS = [
  { n:"西澳大利亚州", en:"WA", lat:-26, lng:122 },
  { n:"北领地", en:"NT", lat:-20, lng:133 },
  { n:"南澳大利亚州", en:"SA", lat:-31, lng:135 },
  { n:"昆士兰州", en:"QLD", lat:-22, lng:145 },
  { n:"新南威尔士州", en:"NSW", lat:-33, lng:147 },
  { n:"维多利亚州", en:"VIC", lat:-37, lng:145 },
  { n:"塔斯马尼亚", en:"TAS", lat:-42, lng:147.5 },
];

const CITIES = [
  { n:"珀斯", en:"Perth", lat:-31.95, lng:115.86 },
  { n:"达尔文", en:"Darwin", lat:-12.46, lng:130.84 },
  { n:"阿德莱德", en:"Adelaide", lat:-34.93, lng:138.60 },
  { n:"墨尔本", en:"Melbourne", lat:-37.81, lng:144.96 },
  { n:"悉尼", en:"Sydney", lat:-33.87, lng:151.21 },
  { n:"布里斯班", en:"Brisbane", lat:-27.47, lng:153.03 },
  { n:"霍巴特", en:"Hobart", lat:-42.88, lng:147.33 },
  { n:"艾丽斯斯普林斯", en:"Alice Springs", lat:-23.70, lng:133.88 },
];

// ═══════════════════════════════════════════════════════
//  Icons
// ═══════════════════════════════════════════════════════

function capitalIcon() {
  return L.divIcon({
    className: "",
    html: `
      <div style="position:relative;width:70px;height:72px;display:flex;flex-direction:column;align-items:center;">
        <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
          <div style="position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle,rgba(220,50,40,0.4),transparent 70%);border:2px solid rgba(200,40,30,0.5);animation:capital-pulse 2.5s ease-in-out infinite;"></div>
          <svg width="26" height="26" viewBox="0 0 26 26" style="position:relative;z-index:2;filter:drop-shadow(0 1px 3px rgba(0,0,0,0.5)) drop-shadow(0 0 5px rgba(220,50,40,0.5));">
            <polygon points="13,1 15,10 25,10 17,16 19,24 13,18 7,24 9,16 1,10 11,10" fill="#dc3545" stroke="#fff" stroke-width="1.5"/>
          </svg>
        </div>
        <div style="font-size:11px;font-weight:700;color:#3d2e1e;text-shadow:0 1px 3px #fff;margin-top:3px;white-space:nowrap;">堪培拉</div>
        <div style="font-size:9px;color:#8a7a60;text-shadow:0 1px 2px #fff;white-space:nowrap;">Canberra ★</div>
      </div>`,
    iconSize: [80, 78], iconAnchor: [40, 38], popupAnchor: [0, -38],
  });
}

function cityLabelIcon(name: string, en: string) {
  return L.divIcon({
    className: "",
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;min-width:70px;">
        <div style="width:8px;height:8px;border-radius:50%;background:#5a3e20;border:2px solid #faf6ed;box-shadow:0 1px 3px rgba(0,0,0,0.3);flex-shrink:0;"></div>
        <div style="font-size:11px;font-weight:600;color:#3d2e1e;text-shadow:0 1px 2px #fff;margin-top:1px;white-space:nowrap;line-height:1.2;">${name}</div>
        <div style="font-size:9px;color:#8a7a60;text-shadow:0 1px 1px #fff;white-space:nowrap;line-height:1.1;">${en}</div>
      </div>`,
    iconSize: [90, 40], iconAnchor: [45, 4],
  });
}

function stateLabelIcon(name: string) {
  return L.divIcon({
    className: "",
    html: `<div style="color:rgba(60,40,20,0.4);font-size:14px;font-weight:700;white-space:nowrap;text-shadow:0 1px 2px rgba(255,255,255,0.5);letter-spacing:2px;">${name}</div>`,
    iconSize: [150, 24], iconAnchor: [75, 12],
  });
}

// ═══════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════
//  Tropic
// ═══════════════════════════════════════════════════════

function TropicLine({ onClick }: { onClick?: () => void }) {
  const map = useMap();
  const cb = useRef(onClick);
  cb.current = onClick;
  useEffect(() => {
    const pts: [number, number][] = [[-23.5,112],[-23.5,120],[-23.5,130],[-23.5,140],[-23.5,150],[-23.5,156]];
    L.polyline(pts, { color:"#d08030", weight:2, dashArray:"14,8", opacity:0.5, interactive: false }).addTo(map);
    // 透明宽线捕获点击
    const hit = L.polyline(pts, { color:"transparent", weight:14, opacity:0 }).addTo(map);
    hit.on("click", () => { if (cb.current) cb.current(); });
    hit.on("mouseover", () => map.getContainer().style.cursor = "pointer");
    hit.on("mouseout", () => map.getContainer().style.cursor = "");
    L.marker([-23.5, 152.5], {
      icon: L.divIcon({
        className: "",
        html: `<div style="color:#b87020;font-size:9px;font-weight:600;white-space:nowrap;text-shadow:0 1px 2px rgba(255,255,255,0.7);">23.5°S 南回归线</div>`,
        iconSize: [120, 14], iconAnchor: [120, 7],
      }), interactive: false,
    }).addTo(map);
    return () => { map.removeLayer(hit); };
  }, [map]);
  return null;
}

// ═══════════════════════════════════════════════════════
//  HUD
// ═══════════════════════════════════════════════════════

function CoordHUD() {
  const [p, setP] = useState({ lat:0, lng:0 });
  useMapEvents({ mousemove: (e) => setP({ lat:+e.latlng.lat.toFixed(2), lng:+e.latlng.lng.toFixed(2) }) });
  return (
    <div className="coord-hud">
      {Math.abs(p.lat).toFixed(1)}°S &nbsp;│&nbsp; {p.lng.toFixed(1)}°E
    </div>
  );
}

function MapInit() {
  const map = useMap();
  useEffect(() => { map.setView([-25, 134], 4); map.setMinZoom(3); map.setMaxZoom(9); }, [map]);
  return null;
}

// ══════════════════════════════════════════════════════
//  MAIN
// ══════════════════════════════════════════════════════

interface Props {
  onTropicClick?: () => void;
}

export default function LeafletMap({ onTropicClick }: Props) {
  const [layer, setLayer] = useState<"topo" | "satellite" | "3d">("topo");
  const [exag3d, setExag3d] = useState(5.2);
  const [showIntro, setShowIntro] = useState(true);
  const saved3dCam = useRef<any>(null);

  return (
    <div className="w-full h-full relative map-terrain">
      {layer === "3d" ? (
        <Terrain3DView exag={exag3d} onExagChange={setExag3d} savedCamera={saved3dCam} />
      ) : (
      <MapContainer
        center={[-25, 134]} zoom={4} minZoom={3} maxZoom={9}
        className="w-full h-full z-0"
        zoomControl={true} attributionControl={true}
        maxBounds={WORLD} maxBoundsViscosity={0.8}
      >
        {/* ── 底图 ────────────────────────────────────── */}
        {layer === "topo" ? (
          <>
            <TileLayer
              attribution='&copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              maxZoom={9}
            />
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com">ESRI</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}"
              maxZoom={9} opacity={0.18}
            />
          </>
        ) : (
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com">ESRI</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={9}
          />
        )}

        <MapInit />
        <CoordHUD />
        <TropicLine onClick={onTropicClick} />


        {/* ── 州标签 ──────────────────────────────────── */}
        {STATE_LABELS.map((s) => (
          <Marker key={s.en} position={[s.lat, s.lng]} icon={stateLabelIcon(s.n)} interactive={false} />
        ))}

        {/* ── 城市 ────────────────────────────────────── */}
        {CITIES.map((c) => (
          <Marker key={c.en} position={[c.lat, c.lng]} icon={cityLabelIcon(c.n, c.en)}>
            <Popup className="aussie-popup">
              <div className="text-sm font-semibold text-[#3d2e1e]">{c.n}</div>
              <div className="text-xs text-[#8a7a60]">{c.en}</div>
            </Popup>
          </Marker>
        ))}

        {/* ── 首都 ────────────────────────────────────── */}
        <Marker position={[-35.28, 149.13]} icon={capitalIcon()}>
          <Popup className="aussie-popup">
            <div className="text-center font-body min-w-[150px] py-1">
              <div className="text-[10px] text-red-500 font-semibold mb-1 tracking-wider">★ 首都 CAPITAL</div>
              <div className="text-lg font-bold text-[#3d2e1e] font-display">堪培拉</div>
              <div className="text-xs text-[#8a7a60]">Canberra</div>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
      )}

      {/* ═══════════════════════════════════════════════
          返回键 — 左上角，缩放控件下方
          ═══════════════════════════════════════════════ */}
      <button
        onClick={() => setShowIntro(true)}
        className="absolute z-[1100] flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all"
        style={{
          top: 84, left: 12,
          background:"rgba(255,250,240,0.85)", backdropFilter:"blur(10px)",
          border:"1px solid rgba(160,120,80,0.3)", color:"#5a3e20",
          boxShadow:"0 2px 10px rgba(0,0,0,0.08)",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M9 2L4 7l5 5"/>
        </svg>
        <span>返回</span>
      </button>

      {/* ═══════════════════════════════════════════════
          图层切换 — 顶部居中
          ═══════════════════════════════════════════════ */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] flex rounded-lg overflow-hidden shadow-lg"
        style={{ border:"1px solid rgba(160,120,80,0.3)", background:"rgba(255,250,240,0.85)", backdropFilter:"blur(10px)" }}>
        <button
          onClick={() => setLayer("topo")}
          className="px-4 py-2 text-xs font-medium transition-colors"
          style={{
            background: layer === "topo" ? "rgba(160,100,50,0.15)" : "transparent",
            color: layer === "topo" ? "#5a3020" : "#8a7a60",
            fontWeight: layer === "topo" ? 700 : 400,
          }}
        >🏔️ 地形</button>
        <button
          onClick={() => setLayer("satellite")}
          className="px-4 py-2 text-xs font-medium transition-colors"
          style={{
            background: layer === "satellite" ? "rgba(160,100,50,0.15)" : "transparent",
            color: layer === "satellite" ? "#5a3020" : "#8a7a60",
            fontWeight: layer === "satellite" ? 700 : 400,
          }}
        >🛰️ 卫星</button>
        <button
          onClick={() => setLayer("3d")}
          className="px-4 py-2 text-xs font-medium transition-colors"
          style={{
            background: layer === "3d" ? "rgba(160,100,50,0.15)" : "transparent",
            color: layer === "3d" ? "#5a3020" : "#8a7a60",
            fontWeight: layer === "3d" ? 700 : 400,
          }}
        >🏔️ 3D地形</button>
      </div>

      {/* ── 右上角标题 ────────────────────────────────── */}
      <div className="absolute top-4 right-4 z-[900] pointer-events-none text-right">
        <h1 className="font-display text-base text-[#3d2e1e] tracking-wide" style={{textShadow:"0 1px 3px rgba(255,255,255,0.6)"}}>澳大利亚地形图</h1>
        <p className="text-[10px] text-[#8a7050] tracking-wider" style={{textShadow:"0 1px 2px rgba(255,255,255,0.5)"}}>AUSTRALIAN TOPOGRAPHIC MAP</p>
      </div>



      {/* ── 可拖拽图例 ────────────────────────────────── */}
      <DraggableLegend>
        <div className="flex items-end gap-5">
        {/* 标记图例 */}
        <div className="text-[10px] text-[#8a7050] space-y-0.5">
          <div className="flex items-center gap-1.5">
            <svg width="11" height="11" viewBox="0 0 11 11"><polygon points="5.5,0 6.5,4 11,4 7.5,7 8.5,11 5.5,8.5 2.5,11 3.5,7 0,4 4.5,4" fill="#dc3545"/></svg>
            <span>首都 Canberra</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{width:6,height:6,borderRadius:"50%",background:"#5a3e20",border:"1.5px solid #faf6ed",display:"inline-block"}} />
            <span>主要城市</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{width:14,height:2,borderTop:"2px dashed #d08030",opacity:0.55,display:"inline-block"}} />
            <span>南回归线 23.5°S</span>
          </div>
        </div>

        {/* 海拔高程 bar — 左色条 + 右数值 */}
        <div className="flex items-stretch gap-2 text-[9px] text-[#8a7050]">
          <div style={{
            width:14,
            // OpenTopoMap hypsometric tints (Imhof convention)
            // Elevation range calibrated to Australia: -15m ~ 2228m
            background: "linear-gradient(to bottom,"
              + "#f8f4f0 0%,"    // 2228m   雪白  Kosciuszko
              + "#e8e0d8 5%,"    // 2100m   浅灰
              + "#d0c8b8 12%,"   // 1800m   灰褐
              + "#a89050 26%,"   // 1500m   深棕  大分水岭南段
              + "#b09850 38%,"   // 1100m   棕
              + "#b8a858 50%,"   // 800m    浅棕  麦克唐奈山脉
              + "#c0b468 65%,"   // 500m    黄褐  沙漠/高原
              + "#c0c478 76%,"   // 300m    黄绿
              + "#b8c878 85%,"   // 150m    浅绿
              + "#98b860 93%,"   // 50m     草绿  沿海低地
              + "#80b050 97%,"   // 0m      深绿  海岸线
              + "#78a898 100%"   // -15m    蓝绿  艾尔湖
              + ")",
            borderRadius: 3,
            border: "1px solid rgba(100,70,40,0.25)",
          }} />
          <div className="flex flex-col justify-between py-0.5">
            <span>2200+</span><span>1500</span><span>1000</span><span>500</span><span>200</span><span>50</span><span>0</span><span>-15</span>
            </div>
          </div>
        </div>
      </DraggableLegend>

      {/* ═══════════════════════════════════════════════
          开场封面
          ═══════════════════════════════════════════════ */}
      {showIntro && (
        <div className="intro-overlay absolute inset-0 z-[2000] flex items-center justify-center cursor-pointer"
          onClick={() => setShowIntro(false)}>
          <div className="text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-6xl mb-3">🦘</div>
            <h1 className="font-display text-2xl text-[#3d2e1e] mb-1 tracking-wide">澳大利亚探索地图</h1>
            <p className="text-[#a09080] text-sm mb-2">Australian Expedition Map</p>
            <p className="text-[#c0b0a0] text-xs mb-6 max-w-xs mx-auto leading-relaxed">
              769万平方公里 · 南半球大陆<br/>沙漠 · 雨林 · 大堡礁 · 雪山
            </p>
            <button className="aussie-btn text-base px-8 py-3" onClick={() => setShowIntro(false)}>
              进入地图
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
