/**
 * useTerrainModel — 澳大利亚地形高程引擎
 *
 * 优先使用真实 SRTM DEM (public/elevation.bin)
 * 未下载时回退到 21 特征程序化模型
 */

import { useMemo } from "react";

// ── 真实 DEM 加载器 ──────────────────────────────────────────
let realDEM: Float32Array | null = null;
let demW = 0, demH = 0, demLon0 = 0, demLat0 = 0, demLon1 = 0, demLat1 = 0;

(async () => {
  try {
    const resp = await fetch(import.meta.env.BASE_URL + "elevation.bin");
    if (!resp.ok) return;
    const buf = await resp.arrayBuffer();
    const hdr = new Int32Array(buf.slice(0, 24));
    demW = hdr[0]; demH = hdr[1];
    const flt = new Float32Array(buf.slice(24, 28));
    demLon0 = flt[0]; demLat0 = flt[1]; demLon1 = flt[2]; demLat1 = flt[3];
    realDEM = new Float32Array(buf.slice(48));
    console.log(`DEM loaded: ${demW}x${demH}, ${realDEM.length} samples`);
  } catch { /* offline, use procedural */ }
})();

function realElevation(lon: number, lat: number): number | null {
  if (!realDEM) return null;
  if (lon < demLon0 || lon > demLon1 || lat < demLat0 || lat > demLat1) return null;
  const fx = ((lon - demLon0) / (demLon1 - demLon0)) * (demW - 1);
  const fy = ((lat - demLat0) / (demLat1 - demLat0)) * (demH - 1);
  const x0 = Math.max(0, Math.min(demW - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(demH - 1, Math.floor(fy)));
  const x1 = Math.min(demW - 1, x0 + 1);
  const y1 = Math.min(demH - 1, y0 + 1);
  const tx = fx - x0, ty = fy - y0;
  const v00 = realDEM[y0 * demW + x0], v10 = realDEM[y0 * demW + x1];
  const v01 = realDEM[y1 * demW + x0], v11 = realDEM[y1 * demW + x1];
  const vs = [v00, v10, v01, v11].filter(v => v > -500);
  if (vs.length === 0) return 0;
  const s = (a: number) => a > -500 ? a : vs[0];
  return (1-tx)*(1-ty)*s(v00) + tx*(1-ty)*s(v10) + (1-tx)*ty*s(v01) + tx*ty*s(v11);
}

// ── 地理边界 ──────────────────────────────────────────────────
export const LON_MIN = 113;
export const LON_MAX = 154;
export const LAT_MIN = -40;
export const LAT_MAX = -10;
const LON_MID = (LON_MIN + LON_MAX) / 2;
const LAT_MID = (LAT_MIN + LAT_MAX) / 2;
const GRID_W = LON_MAX - LON_MIN;

// ── 坐标转换 ──────────────────────────────────────────────────
export function lonToWorldX(lon: number) { return lon - LON_MID; }
export function latToWorldZ(lat: number) { return lat - LAT_MID; }
export function worldXToLon(wx: number) { return wx + LON_MID; }
export function worldZToLat(wz: number) { return wz + LAT_MID; }

// ── 关键地貌 ──────────────────────────────────────────────────
export interface Landmark {
  lon: number;
  name: string;
  desc: string;
}

export const LANDMARKS: Landmark[] = [
  { lon: 113.9, name: "Cape Range / 埃克斯茅斯", desc: "西海岸" },
  { lon: 118.5, name: "Great Sandy Desert / 大沙沙漠", desc: "~400m" },
  { lon: 123.0, name: "Gibson Desert / 吉布森沙漠", desc: "~500m" },
  { lon: 128.5, name: "Central Desert / 中部荒漠", desc: "~500m" },
  { lon: 133.0, name: "MacDonnell Ranges / 麦克唐奈山脉", desc: "最高点 ~900m" },
  { lon: 137.5, name: "Simpson Desert / 辛普森沙漠", desc: "~300m" },
  { lon: 141.0, name: "Channel Country / 河道地区", desc: "~150m" },
  { lon: 146.0, name: "Great Dividing Range / 大分水岭", desc: "~600m" },
  { lon: 150.5, name: "Rockhampton / 罗克汉普顿", desc: "东海岸" },
];

// ── 工具函数 ──────────────────────────────────────────────────
function gaussGeo(
  lon: number, lat: number,
  cx: number, cy: number,
  sx: number, sy: number
): number {
  const dx = (lon - cx) / (sx || 0.5);
  const dy = (lat - cy) / (sy || 0.5);
  return Math.exp(-(dx * dx + dy * dy));
}

function coastDist(lon: number, lat: number): number {
  const coast: [number, number][] = [
    [142.5, -10.5], [141, -11.5], [137, -11], [132, -11.5], [130, -12.5],
    [127, -13.5], [124, -14], [121, -15], [118, -17], [114, -21.5],
    [113.5, -23], [113.5, -25], [114.5, -28], [115, -31], [115.5, -34],
    [118, -35], [125, -33], [130, -32], [137, -35.5], [140, -38],
    [146, -38.5], [150, -37], [151, -34], [153, -31], [153, -28],
    [152, -25], [151, -23], [150, -21], [148, -17], [146, -15],
    [144, -13], [143, -10.5],
  ];
  let d = Infinity;
  for (const [clon, clat] of coast) {
    const dd = Math.hypot(lon - clon, lat - clat);
    if (dd < d) d = dd;
  }
  return d;
}

// ── 核心高程函数 ──────────────────────────────────────────────
export function australiaElevation(lon: number, lat: number): number {
  const real = realElevation(lon, lat);
  if (real !== null) return real;

  let e = 0;

  // 内陆基线
  e += 85 * gaussGeo(lon, lat, 130, -26, 16, 14);
  // 西部斜坡
  e += 170 * gaussGeo(lon, lat, 116.8, -23.3, 2.8, 4.5);
  // Pilbara / Hamersley
  e += 160 * gaussGeo(lon, lat, 118.5, -21.5, 3.5, 2.5);
  e += 190 * gaussGeo(lon, lat, 117, -22, 2.5, 2.0);
  // Cape Range
  e += 80 * gaussGeo(lon, lat, 114.2, -22, 0.7, 0.8);
  // 沙漠
  e += 130 * gaussGeo(lon, lat, 122, -21.5, 5.5, 4.5);  // Great Sandy
  e += 245 * gaussGeo(lon, lat, 126.5, -24, 5.5, 5);     // Gibson
  e += 160 * gaussGeo(lon, lat, 131.5, -20.3, 5, 4);     // Tanami
  // 中央过渡带
  e += 130 * gaussGeo(lon, lat, 130, -23.5, 4.5, 4);
  // 麦克唐奈山脉
  const mdMain = 460 * gaussGeo(lon, lat, 133.5, -23.5, 2.8, 0.6);
  const mdWest = 200 * gaussGeo(lon, lat, 131.5, -23.5, 1.5, 0.55);
  const mdEast = 200 * gaussGeo(lon, lat, 135.2, -23.6, 1.6, 0.55);
  e += (mdMain + mdWest + mdEast) * (1 + 0.15 * Math.sin(lon * 27 + 2.1));
  // Musgrave Ranges
  e += 350 * gaussGeo(lon, lat, 131.5, -26.2, 2.5, 1.0);
  // Simpson Desert
  e += 120 * gaussGeo(lon, lat, 137.5, -25, 6, 5);
  // Channel Country / Lake Eyre
  e += 50 * gaussGeo(lon, lat, 140, -27, 7, 6);
  e += -265 * gaussGeo(lon, lat, 137.5, -28.5, 1.8, 1.3);  // Lake Eyre
  // 大分水岭
  e += 400 * gaussGeo(lon, lat, 146.5, -23.5, 1.2, 3.0);
  e += 360 * gaussGeo(lon, lat, 147.0, -21.5, 1.2, 2.2);
  e += 360 * gaussGeo(lon, lat, 147.5, -25, 1.0, 2.8);
  e += 1000 * gaussGeo(lon, lat, 148.3, -36.4, 1.8, 2.2); // Kosciuszko
  e += 550 * gaussGeo(lon, lat, 145.7, -17, 1.5, 2.5);   // Atherton
  // 东部沿海平原
  e += 40 * gaussGeo(lon, lat, 150.5, -23.5, 3, 4);
  // 南部特征
  e += 400 * gaussGeo(lon, lat, 138.5, -31.2, 0.9, 2.2); // Flinders
  e += 150 * gaussGeo(lon, lat, 129, -31.5, 7, 3.5);     // Nullarbor
  // 北部特征
  e += 200 * gaussGeo(lon, lat, 133.5, -13.5, 3, 2.5);   // Arnhem Land
  e += 220 * gaussGeo(lon, lat, 127, -16.5, 3, 3);       // Kimberley

  // 海岸衰减
  const dC = coastDist(lon, lat);
  e *= Math.max(0, Math.min(1, 1 - Math.exp(-dC * dC / 0.45)));

  // 微地形噪声
  e += 20 * (
    Math.sin(lon * 17.3 + lat * 11.7) * Math.cos(lon * 13.1 - lat * 7.9) +
    Math.sin(lat * 19.1 + lon * 5.3)  * Math.cos(lat * 8.7  - lon * 15.1) +
    0.6 * Math.sin(lon * 7.7  - lat * 13.3) * Math.sin(lon * 9.3  + lat * 21.1)
  );

  return Math.max(-15, Math.min(2228, e));
}

// ── 高程→颜色映射 ─────────────────────────────────────────────
export function elevationToColor(elev: number): { r: number; g: number; b: number } {
  const e = Math.max(-15, Math.min(2200, elev));
  if (e < 0) return { r: 0.1, g: 0.35, b: 0.5 };
  const t = Math.min(1, e / 1200);
  let r: number, g: number, b: number;
  if (t < 0.1)       { const s = t / 0.1;       r = 0.18 + s * 0.2;  g = 0.55 + s * 0.15; b = 0.2; }
  else if (t < 0.3)  { const s = (t - 0.1)/0.2;  r = 0.38 + s * 0.35; g = 0.7 - s * 0.15;  b = 0.2 - s * 0.05; }
  else if (t < 0.55) { const s = (t - 0.3)/0.25; r = 0.73 + s * 0.1;  g = 0.55 - s * 0.2;  b = 0.15 + s * 0.05; }
  else if (t < 0.8)  { const s = (t - 0.55)/0.25;r = 0.83 - s * 0.05; g = 0.35 - s * 0.1;  b = 0.2 - s * 0.05; }
  else               { const s = (t - 0.8)/0.2;  r = 0.78 + s * 0.2;  g = 0.25 + s * 0.55; b = 0.15 + s * 0.65; }
  return { r, g, b };
}

// ── 剖面数据采样 ──────────────────────────────────────────────
export interface ProfilePoint {
  lon: number;
  elevation: number;
}

export function sampleProfile(lat: number, samples: number = 500): ProfilePoint[] {
  const result: ProfilePoint[] = [];
  for (let i = 0; i < samples; i++) {
    const lon = LON_MIN + (i / (samples - 1)) * GRID_W;
    result.push({ lon, elevation: australiaElevation(lon, lat) });
  }
  return result;
}

// ── React Hook ────────────────────────────────────────────────
export interface TerrainStats {
  maxElev: number;
  avgElev: number;
  distanceKm: number;
}

export function useTerrainModel(profileLat: number = -23.5) {
  return useMemo(() => {
    const profileData = sampleProfile(profileLat);
    const elevations = profileData.map((p) => p.elevation);
    const maxElev = Math.max(...elevations);
    const avgElev = elevations.reduce((a, b) => a + b) / elevations.length;
    const distanceKm =
      GRID_W * 111.32 * Math.cos((profileLat * Math.PI) / 180);

    const stats: TerrainStats = { maxElev, avgElev, distanceKm };

    return {
      getElevation: australiaElevation,
      profileData,
      profileLat,
      landmarks: LANDMARKS,
      stats,
      elevationToColor,
      bounds: {
        lonMin: LON_MIN, lonMax: LON_MAX,
        latMin: LAT_MIN, latMax: LAT_MAX,
      } as const,
    };
  }, [profileLat]);
}
