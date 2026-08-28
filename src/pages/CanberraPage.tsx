import { Suspense, useState } from "react";
import { useNavigate } from "react-router-dom";
import PanoramaViewer from "../features/canberra/PanoramaViewer";

const HOTSPOTS=[
  {id:'kangaroo',number:'01',title:'东部灰袋鼠',subtitle:'草地边缘的晨昏访客',body:'袋鼠常在开阔草地取食，并利用邻近林地躲避高温。观察它们与地形、植被和水源之间的关系。',question:'为什么开阔草地和林地交界处更容易观察到袋鼠？'},
  {id:'woodland',number:'02',title:'桉树林地',subtitle:'适应火与干旱的植被',body:'堪培拉周边的桉树疏林形成树冠、灌木和草本多个层次，为动物提供食物与遮蔽。',question:'稀疏树冠怎样影响林下草本植物获得的阳光？'},
  {id:'landform',number:'03',title:'山谷与水系',subtitle:'地形塑造微环境',body:'谷地汇集坡面径流，土壤水分通常高于坡顶。地势差异会改变植被密度和动物活动路线。',question:'如果连续干旱，动物会优先向哪类地形移动？'},
  {id:'care',number:'04',title:'共处与保护',subtitle:'保持距离，不投喂',body:'观察野生动物要保持安全距离，不投喂、不围堵，让动物保留自然行为。',question:'人工投喂为什么可能降低野生动物的生存能力？'},
];

export default function CanberraPage(){const navigate=useNavigate();const [active,setActive]=useState(HOTSPOTS[0]);return <main className="canberra-screen">
  <header className="subpage-header dark"><button className="back-button" onClick={()=>navigate('/')}>← 返回澳大利亚地图</button><div><p>CANBERRA FIELD CLASSROOM</p><h1>堪培拉 · 自然观察站</h1></div><div className="scene-badge"><span>教学重建场景</span><small>不是现场实拍</small></div></header>
  <section className="canberra-stage"><Suspense fallback={<div className="panel-loading">正在载入 360° 场景…</div>}><PanoramaViewer src={`${import.meta.env.BASE_URL}media/panoramas/canberra-learning-panorama.png`}/></Suspense>
    <div className="canberra-title"><p className="eyebrow">NAMADGI / TIDBINBILLA LANDSCAPE STUDY</p><h2>在山谷草地寻找生态线索</h2><p>转动视角，选择观察任务。场景用于教学构图，地理知识以资料卡为准。</p></div>
    <nav className="hotspot-rail">{HOTSPOTS.map(h=><button key={h.id} className={active.id===h.id?'active':''} onClick={()=>setActive(h)}><span>{h.number}</span><b>{h.title}</b></button>)}</nav>
    <aside className="observation-card"><p className="eyebrow">OBSERVATION {active.number}</p><h3>{active.title}</h3><strong>{active.subtitle}</strong><p>{active.body}</p><div className="class-question"><small>课堂问题</small><b>{active.question}</b></div></aside>
  </section>
  <footer className="source-strip dark">教学场景需在正式发布前替换为团队自有或明确授权的 2:1 全景；生态文字需由课程负责人复核。</footer>
  </main>}
