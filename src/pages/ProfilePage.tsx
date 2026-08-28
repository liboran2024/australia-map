import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TROPIC_LAT } from "../data/geography";
import { useElevationDataset } from "../data/elevation";

const ZONES = [
  { from:113,to:121,name:"西部沿岸与高原边缘",short:"西部",color:"#d8c69b",summary:"由印度洋沿岸低地进入古老的西部高原，地势总体抬升。" },
  { from:121,to:136,name:"西部高原与沙漠内陆",short:"西部高原",color:"#d7ad73",summary:"剖面宽广、起伏较缓；沙漠广布，但并不等于海拔最低。" },
  { from:136,to:144,name:"中部低地与河道乡地",short:"中部低地",color:"#9db79b",summary:"地势转低，季节性河道把径流引向内流盆地。" },
  { from:144,to:151,name:"东部高地（大分水岭）",short:"东部高地",color:"#c37c5b",summary:"临近东岸地势明显升高、起伏增强，是大陆东部的重要分水岭。" },
  { from:151,to:154,name:"太平洋沿岸低地",short:"东岸",color:"#8eb7b4",summary:"越过东部高地后迅速下降，进入较狭窄的沿海低地。" },
];

const LANDMARKS = [
  {lon:114.2,name:"印度洋岸"},{lon:119.4,name:"皮尔巴拉"},{lon:126,name:"大沙沙漠"},
  {lon:133.7,name:"麦克唐奈山地"},{lon:140.3,name:"河道乡地"},{lon:146.5,name:"大分水岭"},{lon:151,name:"东海岸"},
];

export default function ProfilePage(){
  const navigate=useNavigate();
  const state=useElevationDataset();
  const [hover,setHover]=useState<number|null>(null);
  const points=useMemo(()=>state.status!=="ready"?[]:Array.from({length:900},(_,i)=>{
    const lon=113+(i/899)*41;
    return {lon,elevation:state.dataset.elevationAt(lon,TROPIC_LAT)};
  }),[state]);
  const valid=points.filter((p):p is {lon:number;elevation:number}=>p.elevation!==null);
  const max=Math.max(1,...valid.map(p=>p.elevation));
  const avg=valid.length?valid.reduce((sum,p)=>sum+p.elevation,0)/valid.length:0;
  const W=1200,H=500,pad={l:72,r:30,t:54,b:62};
  const yMax=Math.max(1000,Math.ceil(max/500)*500);
  const x=(lon:number)=>pad.l+((lon-113)/41)*(W-pad.l-pad.r);
  const y=(e:number)=>pad.t+(1-e/yMax)*(H-pad.t-pad.b);
  const segments:string[]=[];
  let current="";
  points.forEach((p)=>{if(p.elevation===null){if(current){segments.push(current);current="";}return;}current+=`${current?'L':'M'}${x(p.lon).toFixed(1)},${y(Math.max(0,p.elevation)).toFixed(1)}`;});
  if(current)segments.push(current);
  const hoverPoint=hover===null?null:points[Math.max(0,Math.min(points.length-1,hover))];

  return <main className="profile-screen">
    <header className="subpage-header"><button className="back-button" onClick={()=>navigate('/')}>← 返回澳大利亚地图</button><div><p>TRANSECT · 23.5°S</p><h1>穿越南回归线</h1></div><div className="route-direction"><span>西 · 印度洋</span><i>→</i><span>东 · 太平洋</span></div></header>
    <section className="profile-intro"><div><span className="chapter-number">01</span><div><p className="eyebrow">地理课堂 · 读图任务</p><h2>澳大利亚大陆为什么呈现“东西较高、中部较低”？</h2></div></div><p>沿 23.5°S 从西向东读图。先辨方向和坐标，再比较海拔与起伏，最后联系河流、气候和聚落。</p></section>

    <section className="lesson-strip" aria-label="读图步骤">
      <article><span>1</span><div><b>定位</b><p>横轴经度，纵轴海拔；剖面方向为西→东。</p></div></article>
      <article><span>2</span><div><b>比较</b><p>观察各区平均高度、坡度和地势起伏。</p></div></article>
      <article><span>3</span><div><b>归纳</b><p>概括西部高原、中部低地、东部高地格局。</p></div></article>
      <article><span>4</span><div><b>联系</b><p>思考地形如何影响水系、降水和城市分布。</p></div></article>
    </section>

    <section className="profile-card">
      <div className="chart-heading"><div><span>西 → 东大陆剖面</span><b>南纬 23.5°</b></div><small>移动指针读取经度与 DEM 高程</small></div>
      {state.status==='loading'&&<div className="profile-state">正在读取权威高程数据…</div>}
      {state.status==='error'&&<div className="profile-state error"><b>高程数据校验未通过</b><span>{state.error}</span><small>页面拒绝用程序生成曲线代替真实数据。</small></div>}
      {state.status==='ready'&&<>
        <svg className="profile-chart" viewBox={`0 0 ${W} ${H}`} onMouseMove={(event)=>{const rect=event.currentTarget.getBoundingClientRect();const sx=(event.clientX-rect.left)/rect.width*W;setHover(Math.round(((sx-pad.l)/(W-pad.l-pad.r))*(points.length-1)));}} onMouseLeave={()=>setHover(null)}>
          <defs><linearGradient id="profileFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c66f49" stopOpacity=".78"/><stop offset="1" stopColor="#547d6d" stopOpacity=".2"/></linearGradient></defs>
          {ZONES.map(zone=><g key={zone.from} className="terrain-zone"><rect x={x(zone.from)} y={pad.t} width={x(zone.to)-x(zone.from)} height={H-pad.t-pad.b} fill={zone.color}/><text x={(x(zone.from)+x(zone.to))/2} y={pad.t-17} textAnchor="middle">{zone.short}</text></g>)}
          {[0,500,1000,1500,2000,2500].filter(v=>v<=yMax).map(v=><g key={v}><line x1={pad.l} x2={W-pad.r} y1={y(v)} y2={y(v)} className="grid-line"/><text x={pad.l-12} y={y(v)+4} textAnchor="end">{v} m</text></g>)}
          {[115,120,125,130,135,140,145,150].map(v=><g key={v}><line x1={x(v)} x2={x(v)} y1={pad.t} y2={H-pad.b} className="grid-line vertical"/><text x={x(v)} y={H-pad.b+28} textAnchor="middle">{v}°E</text></g>)}
          {segments.map((d,i)=>{const parts=d.split('L');const endX=parts[parts.length-1].split(',')[0];const startX=d.slice(1).split(',')[0];return <path key={i} d={`${d} L${endX},${H-pad.b} L${startX},${H-pad.b} Z`} fill="url(#profileFill)" stroke="none"/>})}
          {segments.map((d,i)=><path key={`line-${i}`} d={d} className="terrain-line"/>)}
          {LANDMARKS.map(r=><g key={r.lon} className="region-marker"><line x1={x(r.lon)} x2={x(r.lon)} y1={pad.t+8} y2={H-pad.b}/><circle cx={x(r.lon)} cy={pad.t+8} r="4"/><text x={x(r.lon)+7} y={pad.t+17}>{r.name}</text></g>)}
          {hoverPoint?.elevation!=null&&<g className="hover-readout"><line x1={x(hoverPoint.lon)} x2={x(hoverPoint.lon)} y1={pad.t} y2={H-pad.b}/><circle cx={x(hoverPoint.lon)} cy={y(hoverPoint.elevation)} r="6"/><g transform={`translate(${Math.min(x(hoverPoint.lon)+12,W-190)},${Math.max(y(hoverPoint.elevation)-62,20)})`}><rect width="174" height="50" rx="7"/><text x="12" y="20">{hoverPoint.lon.toFixed(2)}°E · 23.5°S</text><text x="12" y="39">海拔 {Math.round(hoverPoint.elevation)} m</text></g></g>}
        </svg>
        <div className="profile-stats"><div><small>剖面长度</small><b>约 4,190 km</b></div><div><small>剖面最高采样点</small><b>{Math.round(max)} m</b></div><div><small>陆地平均高程</small><b>{Math.round(avg)} m</b></div><div><small>高程基准</small><b>平均海平面</b></div></div>
      </>}
    </section>

    <section className="teacher-summary">
      <article className="big-idea"><p className="eyebrow">CORE IDEA · 核心结论</p><h3>西部高原宽广，中部相对低平，东部高地狭长而起伏显著</h3><p>这条剖面不是“从西到东一路升高”。最值得学生识别的是三级地形结构，以及东部高地靠近海岸、坡度变化更集中的特点。</p><div className="pattern-line"><span>西部高原</span><i>→</i><span>中部低地</span><i>→</i><span>东部高地</span><i>→</i><span>沿海低地</span></div></article>
      <aside className="inquiry-card"><p className="eyebrow">课堂探究</p><ol><li>为什么中部河流容易形成内流或季节性水系？</li><li>东部高地对太平洋湿润气流可能产生什么影响？</li><li>仅凭这一条剖面，能否代表整个澳大利亚？为什么？</li></ol></aside>
    </section>

    <section className="zone-notes">{ZONES.map((zone,i)=><article key={zone.from} style={{borderTopColor:zone.color}}><span>{String(i+1).padStart(2,'0')}</span><div><b>{zone.name}</b><p>{zone.summary}</p></div></article>)}</section>
    <aside className="profile-caution"><b>读图边界：</b>曲线来自 Geoscience Australia DEM 的浏览器降采样版；可用于认识大陆尺度地势规律，但窄小山峰与局地谷地会被平滑。剖面只代表南纬 23.5° 一线，不能替代整片区域的地形图。</aside>
    <footer className="source-strip">高程来源：Geoscience Australia · SRTM-derived 1 Second DEM · CC BY 4.0　｜　数值为本地 DEM 采样</footer>
  </main>;
}
