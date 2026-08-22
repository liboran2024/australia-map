# 澳大利亚交互地形图

> Tauri 2 桌面应用 — React 18 + TypeScript + Vite 5 + Three.js

---

## 1. 这是什么

一款 PC 端离线桌面应用，探索澳大利亚地理：

| 页面 | 路由 | 功能 |
|------|------|------|
| **主地图** | `/` | Leaflet 2D 地图，堪培拉星标 + 南回归线虚线 |
| **3D 地形剖面** | `/profile` | Three.js 渲染，沿南纬 23.5° 东西向剖面，真实地形数据 |
| **堪培拉全景** | `/city/canberra` | 360° 球体全景，农牧/矿产/动物 三个分类 |

**互动关系**：主地图上点南回归线 → 跳到剖面图；点堪培拉 → 跳到全景页。

---

## 2. 快速启动

```bash
npm install     # 首次运行
npm run dev     # 启动开发服务器 → http://localhost:5173
```

```
npm run build   # 生产构建
npm run tauri   # Tauri 桌面打包（需要 Rust 环境）
```

---

## 3. 项目结构

```
australia_map/
├── index.html                    # Vite 入口 HTML
├── package.json                  # 依赖和脚本
├── vite.config.ts                # Vite 配置
├── tsconfig.json                 # TypeScript 配置
├── tailwind.config.js            # Tailwind CSS 配置
├── postcss.config.js             # PostCSS 配置
│
├── src/                          # 源代码
│   ├── main.tsx                  # React 挂载入口
│   ├── App.tsx                   # 路由定义 (BrowserRouter, 3 routes)
│   ├── vite-env.d.ts             # Vite 类型声明
│   ├── styles/
│   │   └── index.css             # Tailwind + 全局样式 + 脉冲动画
│   │
│   ├── pages/
│   │   ├── MainMapPage.tsx       # 主地图页 /
│   │   ├── ProfilePage.tsx       # 3D 地形剖面页 /profile
│   │   └── CityDetailPage.tsx    # 堪培拉全景页 /city/canberra
│   │
│   ├── components/
│   │   ├── Map/
│   │   │   └── LeafletMap.tsx    # Leaflet 地图（主页面核心）
│   │   ├── Profile/
│   │   │   ├── Profile3D.tsx     # React-Three-Fiber 3D 地形场景
│   │   │   ├── ProfileChart.tsx  # Canvas 2D 高程剖面图
│   │   │   └── useTerrainModel.ts # 地形高程引擎 Hook
│   │   ├── VR/
│   │   │   ├── ThreePanorama.tsx # Three.js 球体 360° 全景渲染
│   │   │   └── CategoryNav.tsx   # 农牧/矿产/动物 分类导航
│   │   ├── Layout/
│   │   │   └── AppLayout.tsx     # 应用全局布局
│   │   └── common/
│   │       └── DraggablePanel.tsx # 可拖拽面板
│   │
│   ├── data/
│   │   ├── cities.ts             # 堪培拉城市数据（全景 imageUrl 待填入）
│   │   └── categories.ts         # 3 个分类定义
│   │
│   └── hooks/
│       └── useDraggable.ts       # 拖拽 Hook
│
├── scripts/
│   └── download_pano.py          # Google Street View 全景下载脚本
│
├── src-tauri/                    # Tauri 2 桌面打包配置
│   ├── tauri.conf.json
│   ├── Cargo.toml
│   └── build.rs
│
└── public/
    └── vite.svg
```

---

## 4. 技术栈

| 层 | 技术 |
|----|------|
| 框架 | React 18 + TypeScript |
| 构建 | Vite 5 |
| 样式 | Tailwind CSS 3 + Framer Motion |
| 2D 地图 | Leaflet + react-leaflet（OSM 底图 + ESRI 地形叠加） |
| 3D 地形 | Three.js + @react-three/fiber + @react-three/drei |
| 360° 全景 | Three.js 球体内壁纹理映射 |
| 桌面打包 | Tauri 2（Rust 后端） |

---

## 5. 当前状态

### ✅ 可用的

| 模块 | 状态 |
|------|------|
| 项目脚手架 | ✅ tsc 零错误，vite dev 正常运行 |
| 路由 + 页面过渡 | ✅ 3 条路由，Framer Motion 动画 |
| 主地图页 `/` | ✅ 只显示澳大利亚，堪培拉星标 + 南回归线虚线 |
| 3D 地形剖面 `/profile` | ✅ 17 个地理特征的程序化地形，峰值 ~870m（麦克唐奈山脉），南回归线红光管标记，2D 剖面图 |
| 命令行全景下载 | ✅ `scripts/download_pano.py`（Google API 最近封了直连，待修复） |

### ⚠️ 待完成

| 模块 | 说明 |
|------|------|
| 堪培拉全景图 | `cities.ts` 中 `imageUrl` 为空，需要获取真实的 360° 等距矩形全景图填入 |
| Tauri 打包 | 配置就绪但未实际打包测试 |

---

## 6. 全景图怎么搞

`/city/canberra` 页面需要 3 张 **等距矩形（equirectangular）360° 全景图**，宽高比 2:1，对应农牧/矿产/动物三个分类。

**选项 A** — SkyBox AI 生成（推荐，最快）
1. 打开 https://skybox.blockadelabs.com/ 注册免费账号
2. 分别输入提示词生成 3 张全景（免费额度够用）
3. 下载后放到 `src/assets/panoramas/`，命名 `canberra-agri.jpg` / `canberra-mine.jpg` / `canberra-wild.jpg`
4. 修改 `src/data/cities.ts` 中 3 个 `imageUrl: ""` 为对应文件路径

**选项 B** — Google Street View 提取
1. 在 Google Maps 找到目标位置，进入街景
2. 从 URL 提取 pano ID（`!1s` 后面的字符串）
3. 运行 `python scripts/download_pano.py <PANO_ID> <output.jpg>`
4. （注意：Google 近期加强了 API 保护，脚本可能需要更新）

**选项 C** — Wikimedia Commons
1. 搜索 `equirectangular panorama Australia`
2. 下载 CC 授权的全景图

---

## 7. 关键架构决策

- **地形是程序化生成的** — 17 个高斯特征合成，不需要外部 DEM 数据
- **只做一个城市** — 堪培拉 Canberra，作为品质标杆
- **剖面线是南纬 23.5°** — 南回归线 (Tropic of Capricorn)，从西海岸埃克斯茅斯到东海岸罗克汉普顿
- **键盘快捷键** — 剖面页支持 R(重置) E(夸张) O(海洋) S(截图) M(飞到麦克唐奈)

---

## 8. 待定事项

- [ ] 获取 3 张堪培拉全景图
- [ ] Tauri 桌面打包测试
- [ ] 后续可扩展到更多城市
- [ ] 后续可接入真实 DEM 数据替代程序化地形

---

*最后更新: 2026-07*
