# 澳大利亚交互地形项目：重整与后续开发规划

> 文档状态：**草案 v1.0，等待项目所有者审阅**  
> 编制日期：2026-08-28  
> 当前基线提交：`77a0e86`  
> 原则：**本文件获确认前，不删除、不迁移、不重写现有源码与数据。**

---

## 0. 如何审阅本文件

请直接在本文中修改内容，或在对应条目后追加：

- `【同意】`
- `【不同意：原因……】`
- `【改为：……】`
- `【暂缓】`

文中标为 **P0** 的问题会影响数据真实性或基本可靠性，建议优先处理；标为 **待确认** 的内容不会在未经确认时实施。

---

## 1. 项目重新定义

### 1.1 建议的产品定位

本项目是一款以澳大利亚为首个区域的、具有游戏地图视觉语言的交互式地理探索应用。

当前阶段只聚焦两项核心体验：

1. **澳大利亚主地图**
   - 2D 地形图
   - 卫星图
   - 基于真实 DEM 的 3D 地形
   - 城市、坐标、南回归线等地理信息
2. **南回归线地形剖面**
   - 沿南纬 23.5°从西向东展示经度—海拔曲线
   - 标注主要地貌、关键高程和统计信息

### 1.2 当前阶段明确不做

- 堪培拉全景页及农牧、矿产、动物分类内容
- 多国家或世界地图入口
- 复杂战争玩法、单位系统、资源系统
- 账户、联网同步、服务端数据库
- Tauri EXE 正式打包（保留配置，但在 Web 主线稳定前暂缓）

### 1.3 建议保留为远期 Backlog

- 堪培拉真实全景
- 中国等其他国家/区域
- 州级战略信息、资源分布、战争游戏图层
- 离线地图瓦片与完整桌面端发行

---

## 2. 当前项目真实状态

### 2.1 当前启用路由

| 路由 | 当前页面 | 状态 |
|---|---|---|
| `#/` | 澳大利亚主地图 | 已启用 |
| `#/profile` | 南回归线 2D 剖面 | 已启用 |

`CityDetailPage.tsx` 仍在源码中，但没有注册路由，属于遗留功能。

### 2.2 当前主地图功能

- Leaflet 2D 地图
- OpenTopoMap 在线地形瓦片
- ESRI 在线卫星影像
- Three.js / React Three Fiber 3D 地形
- 主要城市标记
- 南纬 23.5°南回归线入口
- 可拖动、可折叠图例
- 经纬度 HUD
- 3D 垂直夸张切换、相机旋转/缩放/平移、视角保存

### 2.3 当前数据来源

| 用途 | 当前来源 | 是否本地 | 是否可直接代表数值高程 |
|---|---|---:|---:|
| 2D 地形底图 | OpenTopoMap PNG 瓦片 | 否 | 否，属于已渲染图片 |
| 卫星影像 | ESRI World Imagery | 否 | 否 |
| 3D 高程 | `public/elevation.bin` + 程序化回退 | 是 | 当前不可确认，见 P0 |
| 州界 | `src/assets/australia_states.json` | 是 | 当前未被主地图引用 |
| 剖面高程 | `australiaElevation()` | 混合 | 当前可能使用程序化回退 |

### 2.4 当前部署

- GitHub 仓库：`liboran2024/australia-map`
- GitHub Pages：`https://liboran2024.github.io/australia-map/`
- GitHub Actions 自动构建并部署
- 使用 `HashRouter` 兼容 GitHub Pages 子路径
- 国内访问 GitHub Pages、OpenTopoMap、ESRI 的稳定性不能保证

---

## 3. 审计发现：必须先解决的问题

## 3.1 P0：中文源码与文档已发生编码损坏

多个文件中的中文已经变成乱码，例如：

- `src/components/Map/LeafletMap.tsx`
- `src/components/Map/Terrain3DView.tsx`
- `src/pages/ProfilePage.tsx`
- `src/data/categories.ts`
- `src/data/cities.ts`
- `scripts/download_elevation.py`
- `.trae/documents/*.md`

这不是普通的终端显示差异；文本内容已经被错误编码写入。继续开发会导致：

- UI 出现乱码
- 注释失去可读性
- 地名和单位不可信
- 后续无法区分原始中文与错误转换内容

**处理建议：**

1. 创建安全标签：`pre-restructure-2026-08-28`
2. 对启用中的文件人工恢复中文，不做自动“猜测式转码”
3. 全项目统一 UTF-8（无 BOM）
4. 新增编码扫描脚本，在构建前检查常见乱码特征
5. 旧文档只提取仍有效的需求，不直接修补全文

## 3.2 P0：`elevation.bin` 数据契约已经损坏

当前文件检查结果：

```text
文件大小：18,284,568 bytes
网格尺寸：2304 × 1984
头部边界：126, 137, 136, 154
```

上述边界不可能表示澳大利亚的经纬度范围。澳大利亚 DEM 预期范围应接近：

```text
经度：110°E ～ 160°E
纬度：45°S ～ 8°S
```

此外：

- 下载脚本写入 **24 字节头部**：`int32 width, int32 height, float32 × 4 bounds`
- 前端读取代码将头部按 **48 字节**处理
- 前端对头部的类型和偏移解释也不一致
- 当前文件曾被错误降采样脚本重写，边界值已被样本值污染

因此，当前 3D 地形和剖面不能声称正在可靠使用真实 SRTM 数据。

**处理建议：建立 DEM v1 数据契约：**

```text
public/data/elevation/v1/
├── elevation.f32          # 纯 float32 网格
├── metadata.json          # 宽高、边界、NoData、字节序、来源、版本
├── checksum.sha256        # 完整性校验
└── validation.json        # 已知点误差报告
```

不再把元数据和大数组塞入一个缺乏版本号的自定义二进制头。

## 3.3 P0：DEM 异步加载与 React 渲染不同步

当前 DEM 在模块加载时异步 `fetch`，但 3D 几何体通过 `useMemo` 立即生成。DEM 后到达时没有可靠触发几何体重建，因此：

- 首屏可能仍使用程序化模型
- 切换垂直夸张后才偶然刷新
- 剖面页和 3D 页可能使用不同数据源

**处理建议：** 新建显式的 `ElevationProvider` / `useElevationDataset()`：

```ts
type ElevationStatus = "idle" | "loading" | "ready" | "error";

interface ElevationDataset {
  status: ElevationStatus;
  metadata?: ElevationMetadata;
  sample(lon: number, lat: number): number | null;
  source: "srtm" | "fallback" | "none";
}
```

只有状态为 `ready` 后才生成 3D 网格和剖面；严禁静默切换数据源。

## 3.4 P0：2D 地形色带图例不可直接当作精确高程图例

OpenTopoMap 是渲染完成的地图瓦片，颜色同时受以下因素影响：

- 高程分层设色
- 地表覆盖/土地利用
- 山体阴影
- 道路、边界、水系和文字
- 缩放级别与渲染样式

因此目前手工估计的颜色—海拔图例不能称为“OpenTopoMap 官方精确对应”。

**建议二选一：**

1. 图例明确标为“地形设色示意”，不用于精确读数；精确高度由 DEM 悬停查询提供。
2. 使用本地 DEM 自己生成严格受控的分层设色覆盖层，并让图例与该覆盖层一一对应。

推荐采用第 2 种方案，但保留 OpenTopoMap 作为地图底图。

## 3.5 P1：主文件过大且职责混杂

| 文件 | 当前行数 | 主要问题 |
|---|---:|---|
| `LeafletMap.tsx` | 347 | 数据、图标 HTML、地图、HUD、图层切换混在一起 |
| `Terrain3DView.tsx` | 261 | 数据采样、颜色、相机、UI、持久化混在一起 |
| `ProfilePage.tsx` | 237 | Canvas 绘制、交互、布局、统计混在页面组件中 |
| `useTerrainModel.ts` | 232 | DEM、程序模型、剖面、颜色映射混在一个模块中 |
| `index.css` | 176 | 地图、标记、公共样式缺少分层 |

## 3.6 P1：存在未启用或重复实现的遗留代码

当前无路由或无调用链的候选文件：

- `src/pages/CityDetailPage.tsx`
- `src/components/VR/*`
- `src/data/cities.ts`
- `src/data/categories.ts`
- `src/components/common/DraggablePanel.tsx`
- `src/hooks/useDraggable.ts`
- `src/components/Profile/Profile3D.tsx`
- `src/components/Profile/ProfileChart.tsx`
- `src/assets/australia_states.json`

相关候选依赖：

- `pannellum`
- `@tauri-apps/api`（当前 Web 源码未调用）
- `@tauri-apps/plugin-shell`（当前 Web 源码未调用）

这些内容不应立即删除；建议先打标签，再从主线移除或转入未来功能分支。

## 3.7 P1：文档与实际代码严重不一致

- `README.md` 与当前功能部分过时
- `Plan.md` 已不能反映当前路线
- `.trae/documents/PRD.md` 与 `TechnicalArchitecture.md` 同时存在乱码和旧架构
- 旧文档仍描述已暂停的堪培拉全景和过时组件

## 3.8 P1：构建与性能风险

- 当前生产 JS 约 1.36 MB，gzip 后约 404 KB
- 构建提示 `three-mesh-bvh` 与当前 Three.js 的 `BatchedMesh` 导出不匹配
- Three.js、Leaflet、剖面页尚未做路由级代码分割
- `elevation.bin` 约 18 MB，首屏不应无条件加载
- 在线瓦片服务有访问稳定性、服务条款和离线能力问题

---

## 4. 建议的目标架构

```text
australia_map/
├── docs/
│   ├── PROJECT_PLAN.md              # 本规划批准后的正式版
│   ├── PRODUCT_SCOPE.md             # 产品边界、页面与交互
│   ├── DATA_SOURCES.md              # 数据来源、授权、分辨率、日期
│   ├── DATA_VALIDATION.md           # DEM 和关键点验证报告
│   ├── ARCHITECTURE.md              # 技术架构与模块边界
│   └── DEPLOYMENT.md                # GitHub Pages / 国内部署 / Tauri
├── public/
│   └── data/
│       └── elevation/v1/
│           ├── elevation.f32
│           ├── metadata.json
│           ├── validation.json
│           └── checksum.sha256
├── scripts/
│   ├── data/
│   │   ├── download_dem.py
│   │   ├── build_dem.py
│   │   └── validate_dem.py
│   └── quality/
│       ├── check_encoding.py
│       └── check_data_manifest.py
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── routes.tsx
│   ├── features/
│   │   ├── map-2d/
│   │   │   ├── components/
│   │   │   │   ├── MapView.tsx
│   │   │   │   ├── LayerSwitcher.tsx
│   │   │   │   ├── CityMarkers.tsx
│   │   │   │   ├── TropicLine.tsx
│   │   │   │   ├── CoordinateHud.tsx
│   │   │   │   └── TerrainLegend.tsx
│   │   │   ├── data/cities.ts
│   │   │   └── mapConfig.ts
│   │   ├── terrain-3d/
│   │   │   ├── components/
│   │   │   │   ├── Terrain3DView.tsx
│   │   │   │   ├── TerrainMesh.tsx
│   │   │   │   ├── CameraControls.tsx
│   │   │   │   └── Terrain3DToolbar.tsx
│   │   │   ├── terrainColors.ts
│   │   │   └── terrainConfig.ts
│   │   └── profile/
│   │       ├── components/
│   │       │   ├── ElevationProfileChart.tsx
│   │       │   ├── ProfileLandmarks.tsx
│   │       │   └── ProfileStats.tsx
│   │       ├── profileConfig.ts
│   │       └── ProfilePage.tsx
│   ├── data/
│   │   └── elevation/
│   │       ├── ElevationProvider.tsx
│   │       ├── elevationTypes.ts
│   │       ├── loadElevation.ts
│   │       └── sampleElevation.ts
│   ├── shared/
│   │   ├── ui/
│   │   ├── hooks/
│   │   ├── geo/
│   │   └── styles/
│   ├── main.tsx
│   └── vite-env.d.ts
├── src-tauri/                         # 暂时保留、冻结
├── .github/workflows/deploy.yml
├── README.md
└── package.json
```

### 4.1 架构原则

1. **数据层与显示层分离**：地图组件不负责解析 DEM。
2. **唯一高程来源**：3D 与剖面必须调用同一个 `sampleElevation()`。
3. **禁止静默回退**：使用了程序模型必须在 UI 明确显示“演示数据”。
4. **图例必须有来源**：颜色与高程映射存入配置和文档，不散落在 JSX。
5. **页面组件只负责布局**：绘图与控制拆成独立组件。
6. **未来功能不污染当前构建**：全景功能进入独立分支或 backlog。

---

## 5. 文件整理清单

## 5.1 保留并重写

| 当前文件 | 目标处理 |
|---|---|
| `src/App.tsx` | 移至 `src/app/App.tsx`，保留两条路由 |
| `MainMapPage.tsx` | 保留为页面壳 |
| `LeafletMap.tsx` | 拆成 6 个地图子组件 |
| `Terrain3DView.tsx` | 拆分网格、相机、工具栏、标签 |
| `ProfilePage.tsx` | 拆分曲线、地貌列表、统计栏 |
| `useTerrainModel.ts` | 废除混合职责，拆成标准数据层 |
| `DraggableLegend.tsx` | 整理为公共 FloatingPanel/Legend |
| `index.css` | 拆为 tokens、global、feature styles |
| `src-tauri/` | 保留但暂时不开发 |
| `.github/workflows/deploy.yml` | 保留并增加构建/数据检查 |

## 5.2 校验后决定是否使用

| 文件 | 建议 |
|---|---|
| `src/assets/australia_states.json` | 若需要州界，必须换成可追溯官方/开源数据并记录许可证；否则移除 |
| `scripts/download_tiles.py` | 仅在确定离线瓦片策略后保留 |
| `scripts/gen_states.py` | 不应生成“手绘近似州界”；建议删除 |
| `data/terrain_data.md` | 提取有效内容后改写为 `docs/DATA_SOURCES.md` |
| `无标题.png` | 重命名为 `docs/references/profile-concept.png`，或确认无用后删除 |

## 5.3 建议从主线移除（打标签后）

| 内容 | 原因 |
|---|---|
| `CityDetailPage.tsx` | 无路由，当前不在产品范围 |
| `components/VR/*` | 当前无真实全景资源 |
| `data/cities.ts`, `data/categories.ts` | 仅服务暂停的全景页 |
| `common/DraggablePanel.tsx`, `hooks/useDraggable.ts` | 只被暂停功能使用且实现重复 |
| `Profile3D.tsx`, `ProfileChart.tsx` | 当前剖面页未引用，属于旧实现 |
| `scripts/download_pano.py` | 当前阶段不做全景 |
| `.trae/documents/*` | 乱码且架构过时，迁移有效需求后删除 |

## 5.4 依赖整理建议

| 依赖 | 处理建议 |
|---|---|
| `pannellum` | 移除 |
| `@tauri-apps/api` | 若 Web 阶段不用，移至未来桌面阶段再加 |
| `@tauri-apps/plugin-shell` | 同上 |
| `three` / `@react-three/*` | 对齐兼容版本，消除 BatchedMesh 构建警告 |
| `framer-motion` | 保留，但只用于必要动效 |
| `leaflet` / `react-leaflet` | 保留 2D 地图主线 |

---

## 6. 实施阶段

## 阶段 0：冻结、备份与恢复可读性

**目标：** 不丢失历史，同时得到可读、可验证的基线。

任务：

1. 创建 Git 标签 `pre-restructure-2026-08-28`
2. 创建分支 `codex/restructure-v1`
3. 恢复启用文件中的中文和符号
4. 删除重复注释和无意义乱码分隔线
5. 添加 `.editorconfig`，统一 UTF-8、LF、2 空格
6. 添加编码检查脚本

验收：

- 页面中文无乱码
- `rg` 扫描不到已知乱码特征
- `npm run build` 通过

## 阶段 1：重建真实高程数据基线

**目标：** 3D 和剖面共享同一份、可证明有效的 DEM。

任务：

1. 废弃当前损坏的 `elevation.bin`
2. 重新下载或生成 DEM，并保留原始来源信息
3. 输出 `metadata.json` 与 SHA-256
4. 编写 `validate_dem.py`
5. 使用澳大利亚已知点验证：
   - Mount Kosciuszko
   - Lake Eyre / Kati Thanda
   - Alice Springs
   - Canberra
   - Sydney、Perth、Darwin 等沿海点
6. 定义 NoData、水体与海拔负值处理
7. 前端显示 DEM 加载状态和来源版本

验收：

- 数据边界覆盖澳大利亚大陆与塔斯马尼亚
- 关键点误差阈值有明确标准
- 3D 与剖面同一点读数一致
- 数据加载失败时明确报错，不伪装成真实数据

## 阶段 2：项目目录重构与死代码清理

**目标：** 建立清晰模块边界，降低继续开发成本。

任务：

1. 按第 4 节目标目录迁移
2. 拆分 `LeafletMap.tsx`
3. 拆分 `Terrain3DView.tsx`
4. 拆分 `ProfilePage.tsx`
5. 移出暂停功能与无引用文件
6. 清理依赖与脚本
7. 更新 import 路径和文档

验收：

- 页面组件不直接解析二进制数据
- 单个核心组件建议不超过约 180 行
- 无孤立模块、无未使用依赖
- TypeScript 严格检查通过

## 阶段 3：完善澳大利亚主地图

**目标：** 获得稳定、真实、具有游戏地图质感的主入口。

任务：

1. 明确三种图层的语义：地形 / 卫星 / 3D 地形
2. 统一城市、南回归线、州界、坐标 HUD 的视觉层级
3. 决定州界是否启用，并采用可追溯数据
4. 使用 DEM 提供悬停高程，不从瓦片颜色反推
5. 将定量高程图例绑定到受控 DEM 覆盖层
6. 处理加载、错误、弱网和全屏状态
7. 做 1280×720、1920×1080 两档布局验证

验收：

- 图层切换不遮挡、不跳位
- 城市标签和图标易区分
- 南回归线清晰且容易点击
- 2D 与 3D 的经纬度方向一致
- 所有定量信息可追溯到数据源

## 阶段 4：完善 3D 地形

**目标：** 真实 DEM + 分层设色 + 流畅自由相机。

任务：

1. 依据 DEM 建网格，不再使用高斯地形作为默认值
2. 正确处理海岸线、海平面、负海拔、NoData
3. 保留 `×1` 真实比例与 `×5` 教学夸张
4. 添加北向、比例、数据源与夸张状态提示
5. 支持：左键旋转、右键平移、滚轮缩放、重置、保存视角
6. 悬停显示经纬度与 DEM 高程
7. 根据设备性能切换网格精度

验收：

- 澳大利亚轮廓正确，南北方向无误
- 真实比例和夸张比例标注清楚
- 已知峰谷在正确位置
- 中档电脑交互目标 45–60 FPS

## 阶段 5：完善南回归线剖面

**目标：** 科学展示 23.5°S 从西到东的地形规律。

任务：

1. 直接从统一 DEM 按固定间距采样
2. 横轴经度，纵轴真实海拔
3. 增加距离轴或经度—距离切换
4. 标注主要地貌和海岸交点
5. 鼠标悬停显示经度、距离、海拔
6. 增加真实比例/纵向夸张说明
7. 导出 CSV / PNG（后续可选）

验收：

- 剖面点值与主地图、3D 地形一致
- 海岸、山地、盆地位置合理
- 坐标轴、单位、数据源清楚
- 返回主地图交互明确

## 阶段 6：性能、部署与文档

任务：

1. 路由级懒加载和 Three.js 代码分包
2. DEM 按需加载、进度显示、缓存
3. 更新 README 和正式架构文档
4. GitHub Pages 验证
5. 评估国内静态托管
6. Web 稳定后再恢复 Tauri EXE 计划

---

## 7. 建议新增的质量命令

```json
{
  "scripts": {
    "dev": "vite",
    "typecheck": "tsc --noEmit",
    "check:encoding": "python scripts/quality/check_encoding.py",
    "check:data": "python scripts/data/validate_dem.py",
    "check": "npm run check:encoding && npm run check:data && npm run typecheck",
    "build": "npm run check && vite build"
  }
}
```

建议后续再补：

- Vitest：坐标转换、DEM 插值、色带映射
- Playwright：主地图加载、图层切换、进入/退出剖面页
- 视觉基线截图：主地图 2D、卫星、3D、剖面各一张

---

## 8. 数据真实性规则

今后所有数据与图层必须遵守：

1. 在 `DATA_SOURCES.md` 记录来源 URL、许可证、发布日期、分辨率和下载时间。
2. 地理数据不得用“看起来像”的手绘多边形替代。
3. 程序化地形只能作为明确标注的演示回退，不得宣称为 SRTM。
4. 图例必须对应实际渲染配置；若只是示意，必须标注“示意”。
5. 2D、3D、剖面采用相同坐标系、相同 DEM 和相同 NoData 规则。
6. 南北、经纬顺序、坐标轴方向必须有自动测试。
7. 每次更新 DEM 都生成校验报告和 SHA-256。

---

## 9. 用户体验与美术规则

1. 地图是主体，工具面板默认不遮挡关键区域。
2. 可折叠、可拖动的面板要有统一组件与停靠规则。
3. 图标、文字、交互热区三者要明确分离。
4. 2D、卫星、3D 使用同一套导航与状态反馈。
5. 所有异步数据有加载进度、失败提示和重试按钮。
6. 3D 相机操作要在界面中说明，并提供一键复位。
7. 游戏化视觉服务于信息层级，不牺牲地理真实性。

---

## 10. 待项目所有者确认的决策

请在这里直接修改选择：

### 10.1 当前产品范围

- [x] 澳大利亚主地图
- [x] 南回归线 2D 剖面
- [x] 3D 地形作为主地图图层
- [ ] 堪培拉全景（建议暂缓）
- [ ] 世界地图入口（建议暂缓）
- [ ] Tauri EXE（建议 Web 稳定后恢复）

### 10.2 2D 地图数据策略

- [x] OpenTopoMap 作为在线底图
- [ ] 增加本地 DEM 分层设色覆盖层（推荐）
- [ ] 保存州界（需重新获取可追溯数据）
- [ ] 彻底离线瓦片（后续阶段）

### 10.3 3D 数据策略

- [x] 真实 DEM 为默认数据
- [ ] 程序化模型作为明确标注的演示回退
- [ ] 数据加载失败时直接阻止 3D 并提示错误（真实性最高，推荐）

### 10.4 遗留功能处理

- [ ] 打标签后从主分支删除全景/城市详情源码（推荐）
- [ ] 保留在主分支但不注册路由
- [ ] 移至独立 future-panorama 分支

### 10.5 部署优先级

- [x] GitHub Pages 演示
- [ ] 国内静态托管
- [ ] Tauri Windows EXE

---

## 11. 批准后的第一批操作

如果本规划获批准，第一轮只执行以下安全操作：

1. 创建 Git 标签和重构分支
2. 创建 `docs/` 并迁移有效文档
3. 恢复当前启用页面的中文编码
4. 建立 DEM v1 数据格式与验证脚本
5. 用验证通过的 DEM 替换损坏的 `elevation.bin`
6. 在完成数据验证前，不继续美化 3D 或剖面

完成后提交一份“阶段 0–1 验收报告”，再开始目录重构。

---

## 12. 本次规划阶段不会执行的操作

- 不删除现有文件
- 不移动现有源码
- 不替换 `elevation.bin`
- 不调整当前页面 UI
- 不修改线上部署
- 不恢复或扩展全景功能

以上操作均等待你审阅本文件后再开始。
