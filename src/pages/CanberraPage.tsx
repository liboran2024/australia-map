import { Suspense, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PanoramaViewer from "../features/canberra/PanoramaViewer";
import { FIELD_SITES, fieldSiteById } from "../data/fieldSites";

export default function FieldClassroomPage(){
  const navigate=useNavigate();
  const {siteId}=useParams();
  const [active,setActive]=useState(()=>fieldSiteById(siteId));
  useEffect(()=>setActive(fieldSiteById(siteId)),[siteId]);
  const choose=(id:string)=>{setActive(fieldSiteById(id));navigate(`/field/${id}`,{replace:true});};

  return <main className="canberra-screen field-screen" style={{"--scene-accent":active.accent} as CSSProperties}>
    <header className="subpage-header dark"><button className="back-button" onClick={()=>navigate('/')}>← 返回澳大利亚地图</button><div><p>AUSTRALIA FIELD CLASSROOM</p><h1>澳大利亚 · 实地课堂</h1></div><div className="scene-badge"><span>4 个代表性地区</span><small>本地教学重建全景</small></div></header>
    <section className="canberra-stage">
      <Suspense fallback={<div className="panel-loading">正在载入本地 360° 场景…</div>}><PanoramaViewer key={active.id} src={`${import.meta.env.BASE_URL}media/panoramas/${active.panorama}`}/></Suspense>
      <div className="canberra-title"><p className="eyebrow">FIELD SITE {active.number} · {active.region}</p><h2>{active.city}｜{active.theme}</h2><p>转动视角寻找自然与人类活动的空间线索，再用右侧资料完成地理解释。</p></div>
      <nav className="hotspot-rail field-site-rail" aria-label="切换实地课堂地点">{FIELD_SITES.map(site=><button key={site.id} className={active.id===site.id?'active':''} onClick={()=>choose(site.id)}><span>{site.number}</span><span><b>{site.city}</b><small>{site.theme}</small></span></button>)}</nav>
      <aside className="observation-card field-card"><p className="eyebrow">GEOGRAPHY NOTE {active.number}</p><h3>{active.theme}</h3><strong>{active.region}</strong><ul>{active.facts.map(fact=><li key={fact}>{fact}</li>)}</ul><div className="class-question"><small>课堂问题</small><b>{active.prompt}</b></div></aside>
    </section>
    <footer className="source-strip dark">全景为本地教学重建图，不是现场实拍；内容依据澳大利亚官方地形、农业与资源资料编写，可随时替换为团队自有或明确授权的 2:1 实景全景。</footer>
  </main>;
}
