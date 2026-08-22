# 澳大利亚交互地形图应用 - 技术架构文档

## 1. 架构设计

### 1.1 部署模式
**纯本地客户端应用** - 无需云端服务器，完全离线可用

```
┌─────────────────────────────────────────────────────────────────┐
│                     PC桌面应用程序 (客户端)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                    React 前端应用                         │   │
│   │  ┌───────────┐  ┌───────────┐  ┌───────────┐           │   │
│   │  │  地图渲染   │  │ VR全景模块 │  │ 三维剖面模块 │           │   │
│   │  └─────┬─────┘  └─────┬─────┘  └─────┬─────┘           │   │
│   │        │              │              │                  │   │
│   │        ▼              ▼              ▼                  │   │
│   │  ┌───────────┐  ┌───────────┐  ┌───────────┐           │   │
│   │  │  Leaflet  │  │ Pannellum │  │ Three.js  │           │   │
│   │  └───────────┘  └───────────┘  └─────┬─────┘           │   │
│   │                                      │                  │   │
│   │                               ┌──────┴──────┐          │   │
│   │                               │ @react-three │          │   │
│   │                               │   /fiber     │          │   │
│   │                               └─────────────┘          │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                    本地资源 (随应用打包)                   │   │
│   │  • 澳大利亚地形图图片                                     │   │
│   │  • VR全景图片资源                                        │   │
│   │  • 城市坐标数据                                           │   │
│   │  • 地形剖面模型数据                                        │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 技术架构特点
- **纯前端架构**：无后端依赖，无需API调用
- **离线可用**：所有资源打包在应用中
- **桌面打包**：使用Tauri/Electron编译为本地可执行文件

## 2. 技术选型

### 2.1 核心框架
* **前端框架**：React@18 + Vite
* **样式方案**：Tailwind CSS@3
* **桌面打包**：Tauri@2 (轻量级，比Electron更小)

### 2.2 功能库
* **地图渲染**：Leaflet + React-Leaflet (本地图片模式)
* **VR全景**：Pannellum (开源全景库，支持本地图片)
* **三维渲染**：Three.js + @react-three/fiber + @react-three/drei
* **路由管理**：React Router DOM@6
* **状态管理**：React Context + Hooks
* **动画效果**：Framer Motion

### 2.3 数据说明
**所有资源均为本地打包，不依赖云端服务**：
- 地形图：使用澳大利亚本地高清地形图片
- VR全景：使用打包在本地的全景图片
- 城市坐标：JSON数据文件，随应用打包

## 3. 路由定义

| 路由              | 用途          | 组件             |
| --------------- | ----------- | -------------- |
| `/`             | 主页面-澳大利亚地形图 | MainMapPage    |
| `/city/:cityId` | 城市详情页       | CityDetailPage |
| `/profile`      | 南回归线剖面图     | ProfilePage    |

## 4. 页面组件结构

```
australia-map/                    # 项目根目录
├── src/                         # React前端源码
│   ├── components/
│   │   ├── Map/
│   │   │   ├── AustraliaMap.tsx        # 主地图组件
│   │   │   ├── CityMarker.tsx          # 城市标记组件
│   │   │   └── TropicMarker.tsx        # 南回归线标记
│   │   ├── VR/
│   │   │   ├── PanoramaViewer.tsx      # 全景查看器
│   │   │   └── CategoryNav.tsx         # 分类导航
│   │   ├── Profile/
│   │   │   └── Profile3D.tsx            # 三维剖面组件
│   │   └── Layout/
│   │       └── AppLayout.tsx           # 应用布局
│   ├── pages/
│   │   ├── MainMapPage.tsx             # 主页面
│   │   ├── CityDetailPage.tsx          # 城市详情页
│   │   └── ProfilePage.tsx             # 剖面图页面
│   ├── data/
│   │   ├── cities.ts                   # 城市坐标数据
│   │   └── categories.ts                # 分类数据
│   ├── assets/                         # 本地静态资源
│   │   ├── map.jpg                     # 澳大利亚地形图
│   │   ├── panoramas/                  # VR全景图片
│   │   └── profile/                    # 剖面图数据
│   ├── hooks/
│   │   └── usePanorama.ts              # 全景操作钩子
│   ├── styles/
│   │   └── index.css                   # 全局样式
│   └── App.tsx                         # 应用入口
├── src-tauri/                    # Tauri桌面应用配置
│   ├── src/
│   │   └── main.rs                # Tauri入口
│   ├── Cargo.toml                # Rust依赖
│   └── tauri.conf.json           # Tauri配置
├── package.json
├── vite.config.ts
└── SPEC.md                       # 应用规格说明
```

## 5. 数据定义

### 5.1 城市数据结构

```typescript
interface City {
  id: string;
  name: string;
  nameCn: string;
  position: [number, number]; // [纬度, 经度]
  coordinates: string;
  categories: {
    agriculture: string[];  // 全景图URL数组
    mining: string[];
    wildlife: string[];
  };
}
```

### 5.2 分类数据结构

```typescript
interface Category {
  id: 'agriculture' | 'mining' | 'wildlife';
  name: string;
  nameCn: string;
  panoramas: Panorama[];
}

interface Panorama {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
}
```

### 5.3 剖面图数据结构

```typescript
interface ProfileData {
  title: string;
  description: string;
  terrainPoints: [number, number, number][]; // 3D坐标点
  annotations: Annotation[];
}
```

## 6. 技术实现细节

### 6.1 地图模块

* 使用Leaflet的CRS.Simple模式显示图片地图

* 自定义城市标记图层

* 南回归线使用折线组件

### 6.2 VR全景模块

* 使用Pannellum开源库

* 支持鼠标拖拽视角控制

* 提供热点导航功能

* 全屏模式支持

### 6.3 三维剖面模块

* 使用Three.js构建

* BufferGeometry创建地形剖面

* OrbitControls实现交互

* 地理标注使用CSS2DRenderer

## 7. 性能优化

* 图片资源懒加载

* VR全景按需加载

* Three.js场景按需渲染

* React组件memo化

