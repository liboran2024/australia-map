/// <reference types="vite/client" />


// Leaflet 图片资源类型声明
declare module "leaflet/dist/images/marker-icon.png" {
  const src: string;
  export default src;
}

declare module "leaflet/dist/images/marker-shadow.png" {
  const src: string;
  export default src;
}

// CSS 模块声明
declare module "leaflet/dist/leaflet.css" {
  const content: string;
  export default content;
}

// 已清理：Pannellum 相关声明已移除
