/**
 * ProfilePage — 南回归线 23.5°S 地形剖面图
 *
 * 横轴: 经度 113°E → 154°E
 * 纵轴: 海拔 -15m → 2228m
 * 标注: 9 个关键地貌
 */

import { useRef, useEffect, useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useTerrainModel, LANDMARKS, australiaElevation } from "../components/Profile/useTerrainModel";

const PROFILE_LAT = -23.5;

export default function ProfilePage() {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeLm, setActiveLm] = useState<number | null>(null);

  const model = useTerrainModel(PROFILE_LAT);

  // ── 绘制 ────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !model.profileData.length) return;

    const dpr = window.devicePixelRatio || 1;
    const W = container.clientWidth;
    const H = container.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    const m = { top: 40, right: 30, bottom: 50, left: 65 };
    const pw = W - m.left - m.right;
    const ph = H - m.top - m.bottom;

    const LON_MIN = 113, LON_MAX = 154;
    const data = model.profileData;
    const elevations = data.map((p) => p.elevation);
    const minE = Math.floor(Math.min(-15, ...elevations) / 100) * 100;
    const maxE = Math.ceil(Math.max(2228, ...elevations) / 100) * 100;

    const xS = (lon: number) => m.left + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * pw;
    const yS = (elev: number) => m.top + ph - ((elev - minE) / (maxE - minE)) * ph;

    // 背景
    ctx.fillStyle = "#faf6ed";
    ctx.fillRect(0, 0, W, H);

    // 网格
    ctx.strokeStyle = "rgba(0,0,0,0.05)";
    ctx.lineWidth = 0.5;
    for (let e = minE; e <= maxE; e += 200) {
      ctx.beginPath(); ctx.moveTo(m.left, yS(e)); ctx.lineTo(m.left + pw, yS(e)); ctx.stroke();
    }
    for (let lon = 115; lon <= 150; lon += 5) {
      ctx.beginPath(); ctx.moveTo(xS(lon), m.top); ctx.lineTo(xS(lon), m.top + ph); ctx.stroke();
    }

    // 零线
    ctx.strokeStyle = "rgba(80,140,200,0.4)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(m.left, yS(0)); ctx.lineTo(m.left + pw, yS(0)); ctx.stroke();
    ctx.setLineDash([]);

    // 剖面填充
    const zeroY = yS(0);
    ctx.beginPath();
    ctx.moveTo(xS(LON_MIN), zeroY);
    data.forEach((p) => ctx.lineTo(xS(p.lon), yS(p.elevation)));
    ctx.lineTo(xS(LON_MAX), zeroY);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, m.top, 0, m.top + ph);
    grad.addColorStop(0, "rgba(200,160,80,0.3)");
    grad.addColorStop(0.3, "rgba(180,150,100,0.2)");
    grad.addColorStop(0.6, "rgba(150,140,80,0.15)");
    grad.addColorStop(1, "rgba(80,120,60,0.1)");
    ctx.fillStyle = grad;
    ctx.fill();

    // 剖面曲线
    ctx.strokeStyle = "#c04030";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "rgba(192,64,48,0.3)";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    data.forEach((p, i) => {
      const x = xS(p.lon), y = yS(p.elevation);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 地貌标注点
    LANDMARKS.forEach((lm, idx) => {
      const elev = australiaElevation(lm.lon, PROFILE_LAT);
      const x = xS(lm.lon), y = yS(elev);
      const isActive = idx === activeLm;

      ctx.fillStyle = isActive ? "#c04030" : "#d4a030";
      ctx.shadowColor = isActive ? "#c04030" : "#d4a030";
      ctx.shadowBlur = isActive ? 8 : 4;
      ctx.beginPath();
      ctx.arc(x, y, isActive ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // 标签
      const name = lm.name.split(" / ")[0];
      ctx.fillStyle = isActive ? "#5a1a10" : "#3d2e1e";
      ctx.font = `${isActive ? "bold 12" : "11"}px "Noto Sans SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(name, x + (idx % 2 ? 10 : -ctx.measureText(name).width - 10), y - 10);

      // 高程标签
      ctx.fillStyle = "#8a7a60";
      ctx.font = '9px "Noto Sans SC", sans-serif';
      ctx.fillText(`${elev.toFixed(0)}m`, x - 12, y + 16);
    });

    // 轴标签
    ctx.fillStyle = "#5a4a3a";
    ctx.font = 'bold 12px "Noto Sans SC", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("经度 Longitude (E)", m.left + pw / 2, m.top + ph + 35);
    for (let lon = 115; lon <= 150; lon += 5) {
      ctx.fillStyle = "#8a7a60";
      ctx.font = '9px "Noto Sans SC", sans-serif';
      ctx.fillText(`${lon}°`, xS(lon), m.top + ph + 16);
    }

    ctx.save();
    ctx.translate(14, m.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillStyle = "#5a4a3a";
    ctx.font = 'bold 12px "Noto Sans SC", sans-serif';
    ctx.fillText("海拔 Elevation (m)", 0, 0);
    ctx.restore();

    for (let e = minE; e <= maxE; e += 200) {
      ctx.fillStyle = "#8a7a60";
      ctx.font = '9px "Noto Sans SC", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(`${e}`, m.left - 6, yS(e) + 4);
    }
  }, [model, activeLm]);

  useEffect(() => { draw(); window.addEventListener("resize", draw); return () => window.removeEventListener("resize", draw); }, [draw]);

  // ── 点击检测 ────────────────────────────────────────
  const handleClick = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const W = rect.width;
    const pw = W - 95; // margin

    let best = -1, bestD = 30;
    LANDMARKS.forEach((lm, idx) => {
      const sx = 65 + ((lm.lon - 113) / 41) * pw;
      if (Math.abs(mx - sx) < bestD) { bestD = Math.abs(mx - sx); best = idx; }
    });
    setActiveLm(best >= 0 ? best : null);
  }, []);

  return (
    <div className="w-full h-full flex flex-col bg-[#faf6ed]">
      {/* Header */}
      <header className="h-12 flex items-center px-5 shrink-0 border-b border-[#e0d0b0]/60" style={{ background: "linear-gradient(180deg, #f5ecd7 0%, #ede0c8 100%)" }}>
        <button onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-[#6b5a3e] hover:text-[#3d2e1e] transition-colors text-sm">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>返回地图</span>
        </button>
        <div className="ml-5">
          <h1 className="font-display font-bold text-sm text-[#3d2e1e] tracking-wide">南回归线 23.5°S · 地形纵剖面</h1>
          <p className="text-[10px] text-[#8a7a60]">Tropic of Capricorn — West-East Elevation Profile</p>
        </div>
        <span className="ml-auto text-[10px] text-[#b0a090]">点击标注点查看详情</span>
      </header>

      {/* 主图 */}
      <div ref={containerRef} className="flex-1 cursor-crosshair" onClick={handleClick}>
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>

      {/* 底部统计栏 */}
      <div className="h-14 flex items-center px-6 gap-8 shrink-0 border-t border-[#e0d0b0]/60" style={{ background: "linear-gradient(0deg, #f5ecd7 0%, #ede0c8 100%)" }}>
        {[
          ["最高点", `${model.stats.maxElev.toFixed(0)} m`],
          ["平均海拔", `${model.stats.avgElev.toFixed(0)} m`],
          ["剖面长度", `${model.stats.distanceKm.toFixed(0)} km`],
          ["麦克唐奈山脉", "~870m · 133°E"],
          ["大分水岭", "~660m · 146°E"],
          ["艾尔湖盆地", "-12m · 137°E"],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <span className="text-[10px] text-[#a09080]">{label}</span>
            <span className="text-sm font-bold text-[#3d2e1e] font-display">{value}</span>
          </div>
        ))}
      </div>

      {/* 侧边地貌列表 */}
      <div className="absolute right-4 top-16 z-50 w-[200px]">
        <div className="rounded-lg p-3" style={{ background:"rgba(255,250,240,0.9)", border:"1px solid rgba(180,140,100,0.2)", backdropFilter:"blur(8px)" }}>
          <h3 className="text-[10px] font-semibold text-[#8a7a60] uppercase tracking-wider mb-2">关键地貌 (西→东)</h3>
          {LANDMARKS.map((lm, idx) => (
            <motion.div key={lm.lon}
              className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${
                idx === activeLm ? "bg-[#c04030]/10" : "hover:bg-[#e8d8b8]/30"
              }`}
              onClick={() => setActiveLm(idx)}
              whileHover={{ x: 2 }}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${idx === activeLm ? "bg-[#c04030]" : "bg-[#d4a030]"}`} />
              <div>
                <div className="text-[11px] text-[#3d2e1e] font-medium leading-tight">{lm.name.split(" / ")[0]}</div>
                <div className="text-[9px] text-[#a09080]">{lm.lon.toFixed(1)}°E · {australiaElevation(lm.lon, PROFILE_LAT).toFixed(0)}m</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
