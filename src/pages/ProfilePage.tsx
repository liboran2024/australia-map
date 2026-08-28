import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TROPIC_LAT } from "../data/geography";
import { useElevationDataset } from "../data/elevation";

const REGIONS = [
  { lon:114.2,name:"西海岸",note:"印度洋沿岸低地" }, { lon:119.4,name:"皮尔巴拉",note:"古老高原与山地" },
  { lon:126.0,name:"大沙沙漠",note:"广阔内陆台地" }, { lon:133.7,name:"麦克唐奈山地",note:"中部褶皱山地" },
  { lon:140.3,name:"河道乡地",note:"内流河与低地" }, { lon:146.5,name:"大分水岭",note:"东部高地" },
  { lon:151.0,name:"东海岸",note:"太平洋沿岸平原" },
];

export default function ProfilePage(){
  const navigate=useNavigate(); const state=useElevationDataset(); const [hover,setHover]=useState<number|null>(null);
  const points=useMemo(()=>{
    if(state.status!=="ready") return [];
    return Array.from({length:900},(_,i)=>{const lon=113+(i/899)*41;return {lon,elevation:state.dataset.elevationAt(lon,TROPIC_LAT)}});
  },[state]);
  const valid=points.filter((p):p is {lon:number;elevation:number}=>p.elevation!==null);
  const max=Math.max(1,...valid.map(p=>p.elevation)); const avg=valid.length?valid.reduce((s,p)=>s+p.elevation,0)/valid.length:0;
  const W=1200,H=500,pad={l:72,r:30,t:28,b:62}; const yMax=Math.max(1000,Math.ceil(max/500)*500);
  const x=(lon:number)=>pad.l+((lon-113)/41)*(W-pad.l-pad.r); const y=(e:number)=>pad.t+(1-e/yMax)*(H-pad.t-pad.b);
  const segments:string[]=[]; let current="";
  points.forEach((p)=>{if(p.elevation===null){if(current){segments.push(current);current="";}return;} const command=`${current?'L':'M'}${x(p.lon).toFixed(1)},${y(Math.max(0,p.elevation)).toFixed(1)}`;current+=command;}); if(current)segments.push(current);
  const hoverPoint=hover===null?null:points[Math.max(0,Math.min(points.length-1,hover))];

  return <main className="profile-screen">
    <header className="subpage-header"><button className="back-button" onClick={()=>navigate('/')}>← 返回澳大利亚地图</button><div><p>TRANSECT · 23.5°S</p><h1>穿越南回归线</h1></div><div className="route-direction"><span>西 · 印度洋</span><i>→</i><span>东 · 太平洋</span></div></header>
    <section className="profile-intro"><div><span className="chapter-number">01</span><div><p className="eyebrow">地形剖面任务</p><h2>从海岸低地，穿过干旱内陆，再抵达东部高地</h2></div></div><p>横轴表示经度，纵轴表示海拔。将指针移到曲线上，读取南纬 23.5° 的实际 DEM 采样值。</p></section>
    <section className="profile-card">
      {state.status==='loading'&&<div className="profile-state">正在读取权威高程数据…</div>}
      {state.status==='error'&&<div className="profile-state error"><b>高程数据校验未通过</b><span>{state.error}</span><small>页面拒绝使用程序生成曲线代替真实数据。</small></div>}
      {state.status==='ready'&&<>
        <svg className="profile-chart" viewBox={`0 0 ${W} ${H}`} onMouseMove={(event)=>{const rect=event.currentTarget.getBoundingClientRect();const sx=(event.clientX-rect.left)/rect.width*W;setHover(Math.round(((sx-pad.l)/(W-pad.l-pad.r))*(points.length-1)));}} onMouseLeave={()=>setHover(null)}>
          <defs><linearGradient id="profileFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d58b55" stopOpacity=".72"/><stop offset="1" stopColor="#4e7667" stopOpacity=".18"/></linearGradient></defs>
          {[0,500,1000,1500,2000,2500].filter(v=>v<=yMax).map(v=><g key={v}><line x1={pad.l} x2={W-pad.r} y1={y(v)} y2={y(v)} className="grid-line"/><text x={pad.l-12} y={y(v)+4} textAnchor="end">{v} m</text></g>)}
          {[115,120,125,130,135,140,145,150].map(v=><g key={v}><line x1={x(v)} x2={x(v)} y1={pad.t} y2={H-pad.b} className="grid-line vertical"/><text x={x(v)} y={H-pad.b+28} textAnchor="middle">{v}°E</text></g>)}
          {segments.map((d,i)=>{const parts=d.split('L');const endX=parts[parts.length-1].split(',')[0];const startX=d.slice(1).split(',')[0];return <path key={i} d={`${d} L${endX},${H-pad.b} L${startX},${H-pad.b} Z`} fill="url(#profileFill)" stroke="none"/>})}
          {segments.map((d,i)=><path key={`line-${i}`} d={d} className="terrain-line"/>)}
          {REGIONS.map(r=><g key={r.lon} className="region-marker"><line x1={x(r.lon)} x2={x(r.lon)} y1={pad.t+8} y2={H-pad.b}/><circle cx={x(r.lon)} cy={pad.t+8} r="4"/><text x={x(r.lon)+7} y={pad.t+5}>{r.name}</text></g>)}
          {hoverPoint?.elevation!=null&&<g className="hover-readout"><line x1={x(hoverPoint.lon)} x2={x(hoverPoint.lon)} y1={pad.t} y2={H-pad.b}/><circle cx={x(hoverPoint.lon)} cy={y(hoverPoint.elevation)} r="6"/><g transform={`translate(${Math.min(x(hoverPoint.lon)+12,W-190)},${Math.max(y(hoverPoint.elevation)-62,20)})`}><rect width="174" height="50" rx="7"/><text x="12" y="20">{hoverPoint.lon.toFixed(2)}°E</text><text x="12" y="39">海拔 {Math.round(hoverPoint.elevation)} m</text></g></g>}
        </svg>
        <div className="profile-stats"><div><small>剖面长度</small><b>约 4,190 km</b></div><div><small>剖面最高点</small><b>{Math.round(max)} m</b></div><div><small>陆地平均高程</small><b>{Math.round(avg)} m</b></div><div><small>数据纬线</small><b>23.5°S</b></div></div>
      </>}
    </section>
    <section className="region-notes">{REGIONS.map((r,i)=><article key={r.lon}><span>{String(i+1).padStart(2,'0')}</span><div><b>{r.name}</b><p>{r.note}</p></div></article>)}</section>
    <footer className="source-strip">高程来源：Geoscience Australia · SRTM-derived 1 Second DEM · CC BY 4.0　｜　展示数据为浏览器降采样版本</footer>
  </main>;
}
