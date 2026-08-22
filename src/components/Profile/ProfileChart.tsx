/**
 * ProfileChart — 2D 高程剖面图
 *
 * 用原生 Canvas 2D 绘制沿指定纬线的地形剖面。
 * 标注关键地貌点，可点击触发相机飞行。
 */

import { useRef, useEffect, useCallback } from "react";
import type { ProfilePoint, Landmark } from "./useTerrainModel";
import { LON_MIN, LON_MAX, australiaElevation } from "./useTerrainModel";

interface ProfileChartProps {
  data: ProfilePoint[];
  landmarks: Landmark[];
  profileLat: number;
  onLandmarkClick?: (lon: number, lat: number) => void;
}

export default function ProfileChart({
  data,
  landmarks,
  profileLat,
  onLandmarkClick,
}: ProfileChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    const W = rect.width;
    const H = 220;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);

    const m = { top: 22, right: 12, bottom: 32, left: 50 };
    const pw = W - m.left - m.right;
    const ph = H - m.top - m.bottom;

    // 背景
    ctx.fillStyle = "rgba(10,14,20,0.9)";
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 8);
    ctx.fill();

    // 计算高程范围
    const elevations = data.map((p) => p.elevation);
    const minE = Math.min(-10, Math.floor(Math.min(...elevations) / 100) * 100);
    const maxE = Math.max(1000, Math.ceil(Math.max(...elevations) / 100) * 100 + 100);

    const xS = (v: number) => m.left + ((v - LON_MIN) / (LON_MAX - LON_MIN)) * pw;
    const yS = (v: number) => m.top + ph - ((v - minE) / (maxE - minE)) * ph;

    // 网格线
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 0.5;
    for (let e = minE; e <= maxE; e += 200) {
      ctx.beginPath();
      ctx.moveTo(m.left, yS(e));
      ctx.lineTo(m.left + pw, yS(e));
      ctx.stroke();
    }
    for (let lon = 115; lon <= 150; lon += 5) {
      ctx.beginPath();
      ctx.moveTo(xS(lon), m.top);
      ctx.lineTo(xS(lon), m.top + ph);
      ctx.stroke();
    }

    // 零线
    ctx.strokeStyle = "rgba(100,160,220,0.4)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    const zeroY = yS(0);
    ctx.beginPath();
    ctx.moveTo(m.left, zeroY);
    ctx.lineTo(m.left + pw, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 剖面填充
    ctx.beginPath();
    ctx.moveTo(xS(LON_MIN), zeroY);
    data.forEach((p) => ctx.lineTo(xS(p.lon), yS(p.elevation)));
    ctx.lineTo(xS(LON_MAX), zeroY);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, m.top, 0, m.top + ph);
    grad.addColorStop(0, "rgba(255,180,80,0.35)");
    grad.addColorStop(0.5, "rgba(160,120,60,0.25)");
    grad.addColorStop(1, "rgba(50,100,50,0.15)");
    ctx.fillStyle = grad;
    ctx.fill();

    // 剖面线
    ctx.strokeStyle = "#ff4444";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    data.forEach((p, i) => {
      const x = xS(p.lon);
      const y = yS(p.elevation);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 地貌标注点
    landmarks.forEach((lm) => {
      const elev = australiaElevation(lm.lon, profileLat);
      const x = xS(lm.lon);
      const y = yS(elev);

      ctx.fillStyle = "#f0a040";
      ctx.shadowColor = "#f0a040";
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#ffffffcc";
      ctx.font = '9px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      const label = lm.name.split(" / ")[0];
      ctx.fillText(label, x + 8, y - 6);
    });

    // X 轴标签
    ctx.fillStyle = "#8899aa";
    ctx.font = '9px "Noto Sans SC", sans-serif';
    ctx.textAlign = "center";
    for (let lon = 115; lon <= 150; lon += 5) {
      ctx.fillText(lon + "°E", xS(lon), m.top + ph + 14);
    }
    ctx.fillText("经度 Longitude", m.left + pw / 2, m.top + ph + 28);

    // Y 轴标签
    ctx.textAlign = "right";
    for (let e = minE; e <= maxE; e += 200) {
      ctx.fillText(e + "m", m.left - 6, yS(e) + 4);
    }
    ctx.save();
    ctx.translate(12, m.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center";
    ctx.fillText("海拔 Elevation", 0, 0);
    ctx.restore();
  }, [data, landmarks, profileLat]);

  useEffect(() => {
    draw();
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [draw]);

  // 处理点击 → 识别最近的地貌标记
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (!onLandmarkClick || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // 找最近的标记
      let bestLm: Landmark | null = null;
      let bestDist = 30;
      const W = rect.width;
      const pw = W - 62;
      const elevations = data.map((p) => p.elevation);
      const minE = Math.min(-10, Math.floor(Math.min(...elevations) / 100) * 100);
      const maxE = Math.max(1000, Math.ceil(Math.max(...elevations) / 100) * 100 + 100);
      const ph = 220 - 54;

      for (const lm of landmarks) {
        const sx = 50 + ((lm.lon - LON_MIN) / (LON_MAX - LON_MIN)) * pw;
        const elev = australiaElevation(lm.lon, profileLat);
        const sy = 22 + ph - ((elev - minE) / (maxE - minE)) * ph;
        const dist = Math.hypot(mx - sx, my - sy);
        if (dist < bestDist) {
          bestDist = dist;
          bestLm = lm;
        }
      }

      if (bestLm) onLandmarkClick(bestLm.lon, profileLat);
    },
    [data, landmarks, profileLat, onLandmarkClick]
  );

  return (
    <div ref={containerRef} className="w-full" onClick={handleClick}>
      <canvas ref={canvasRef} className="w-full cursor-pointer" />
    </div>
  );
}
