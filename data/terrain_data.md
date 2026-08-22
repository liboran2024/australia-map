# 澳大利亚地形数据说明

> 更新: 2026-07-27 | 覆盖三组视图的完整数据来源

---

## 总览

应用提供三组澳大利亚视图，数据来源和渲染方式各不相同：

| 视图 | 标签 | 数据来源 | 需要网络 | 分辨率 |
|------|------|---------|----------|--------|
| 2D 地形图 | 🏔️ 地形 | OpenTopoMap 瓦片（在线） | 是 | ~30m（原始SRTM） |
| 2D 卫星图 | 🛰️ 卫星 | ESRI World Imagery（在线） | 是 | ~0.5m |
| 3D 地形 | 🏔️ 3D地形 | SRTM DEM 本地文件 | 否 | ~2km/像素（降采样后） |

---

## 1. 地形图 `🏔️ 地形` — 2D OpenTopoMap 瓦片

### 数据来源

从 OpenTopoMap 服务器实时加载预渲染的 PNG 瓦片（256×256 像素），非本地生成。

```
浏览器 → tile.opentopomap.org/{z}/{x}/{y}.png → 渲染好的地形图瓦片
```

### 瓦片层级

| 层 | 来源 | URL | 透明度 | 说明 |
|----|------|-----|--------|------|
| 主地形层 | OpenTopoMap | `tile.opentopomap.org/{z}/{x}/{y}.png` | 100% | 等高线+山体阴影+地名 |
| 山体阴影 | ESRI | `World_Shaded_Relief/MapServer` | 18% | 叠加增强立体感 |

### OpenTopoMap 底层 DEM 数据

OpenTopoMap 的每张渲染瓦片，底层来源于以下高程数据集：

| 数据集 | 来源机构 | 分辨率(弧秒) | 分辨率(米) | 覆盖范围 |
|--------|---------|-------------|-----------|---------|
| **SRTM v3** | NASA / USGS | 1" | ~30m | 全球 56°S–60°N |
| **ASTER GDEM v3** | NASA / METI | 1" | ~30m | 全球 83°S–83°N |
| **GMTED2010** | USGS | 7.5" | ~230m | 全球 |
| **EU-DEM** | Copernicus (ESA) | 1" | ~25m | 欧洲 |

> **SRTM** (Shuttle Radar Topography Mission) — 2000 年奋进号航天飞机搭载雷达测绘，是迄今为止最完整的全球高程数据集。
> **ASTER GDEM** — Terra 卫星搭载的 ASTER 传感器通过立体像对生成 DEM，覆盖南北纬 83°。

### OpenTopoMap 渲染内容

在 DEM 数据基础上，OpenTopoMap 渲染以下内容到每张瓦片：

- **等高线**: 每 20m（高缩放级别）/ 50m / 100m 间隔
- **山体阴影**: 模拟西北方向（315°）光源，海拔 45°
- **高程着色**: 采用 Imhof 制图色表，12 级渐变
- **水系**: 来自 OpenStreetMap — 河流、湖泊、海岸线
- **地名标注**: 来自 OpenStreetMap 多语言标签

### 海拔色表

OpenTopoMap 使用标准 Imhof 制图约定进行高程着色：

```
  海拔        颜色     色值       对应地貌
 ─────────────────────────────────────────
 2200+ m    雪白    #f8f4f0    科修斯科山峰
 2100 m     浅灰    #e8e0d8    高山顶部
 1800 m     灰褐    #d0c8b8    高山
 1500 m     深棕    #a89050    大分水岭南段
 1100 m     棕色    #b09850    山脉
  800 m     浅棕    #b8a858    麦克唐奈山脉
  500 m     黄褐    #c0b468    沙漠/高原
  300 m     黄绿    #c0c478    丘陵
  150 m     浅绿    #b8c878    缓丘
   50 m     草绿    #98b860    沿海低地
    0 m     深绿    #80b050    海岸线
  -15 m     蓝绿    #78a898    艾尔湖盆地
```

### 数据局限性（2D 地形图）

- **格式**: 渲染好的 PNG 图片，不是原始高程数据
- **精度**: 受瓦片分辨率限制（256×256 像素/瓦片），缩小级别有限
- **网络**: 依赖在线瓦片服务器，无网络则无法显示
- **不可编辑**: 瓦片是预渲染的静态图片，无法修改颜色、样式

---

## 2. 卫星图 `🛰️ 卫星` — 2D ESRI 卫星影像

### 数据来源

ESRI World Imagery 服务，提供全球卫星影像瓦片。

| 属性 | 说明 |
|------|------|
| 提供商 | ESRI (Environmental Systems Research Institute) |
| 影像来源 | Maxar (WorldView/GeoEye)、Airbus (Pleiades/SPOT) |
| URL | `server.arcgisonline.com/.../World_Imagery/MapServer/tile/{z}/{y}/{x}` |
| 分辨率 | 最高 ~0.3m/像素（城市区域） |
| 更新频率 | 不定期更新 |

### 数据局限性（卫星图）

- 大范围模式下（zoom 3-6），卫星图分辨率较低，显示效果不如地形图
- 无地形标注、无等高线、无地名
- 依赖在线服务

---

## 3. 3D 地形 `🏔️ 3D地形` — 本地 SRTM DEM + 实时高程渲染

### 数据来源

本地文件 `public/elevation.bin`，数据来自 **AWS Terrain Tiles**（SRTM 衍生数据）。

### 数据获取流程

```
AWS Terrain Tiles (terrarium PNG)
  ↓  scripts/download_elevation.py  下载并解码
  ↓  PNG 像素 RGB → 高程公式解码
  ↓  原始: 9216×7936 网格 (279 MB)
  ↓  降采样 4×: 2304×1984 网格 (17.4 MB)
  ↓  保存为: public/elevation.bin
  ↓ 
  ↓  useTerrainModel.ts 启动时 fetch("/elevation.bin")
  ↓  双线性插值查询任意经纬度的高程
  ↓
  ↓  Terrain3DView.tsx 160×160 顶点网格
  ├── 每个顶点: australiaElevation(lon,lat) → 真实高程
  ├── Y 轴位移 = 高程 × 5.2（垂直夸张）
  ├── 顶点着色 = 12 级 OpenTopoMap 同款色表
  └── Three.js 三点光照 + 阴影 + 海洋平面
  = 3D 地形视图
```

### Terrarium 编码格式

AWS Terrain Tiles 使用 PNG 格式存储高程数据，但**不是渲染图片**——每个像素的 RGB 值编码了实际高程数字：

```
高程(米) = R × 256 + G + B/256 - 32768

示例:
  R=10,  G=20,  B=50  →  elevation = -30,196m (海洋)
  R=128, G=128, B=128 →  elevation = 0m (海平面)
  R=200, G=50,  B=100 →  elevation = +18,482m (超出澳大利亚范围)
```

### elevation.bin 文件格式

| 偏移 | 类型 | 字段 | 说明 |
|------|------|------|------|
| 0-3 | int32 | grid_w | 网格宽度 (2304) |
| 4-7 | int32 | grid_h | 网格高度 (1984) |
| 8-11 | int32 | _unused | 保留 |
| 12-15 | int32 | _unused | 保留 |
| 16-19 | int32 | _unused | 保留 |
| 20-23 | int32 | _unused | 保留 |
| 24-27 | float32 | lon_min | 最小经度 (110.0) |
| 28-31 | float32 | lat_min | 最小纬度 (-45.0) |
| 32-35 | float32 | lon_max | 最大经度 (160.0) |
| 36-39 | float32 | lat_max | 最大纬度 (-8.0) |
| 40-43 | int32 | _unused | 保留 |
| 44-47 | int32 | _unused | 保留 |
| 48-... | float32[] | elevation | 行优先高程值 (2304×1984 = 4,571,136 个) |

> **总大小**: 17.4 MB | **网格分辨率**: ~2.2 km/像素 | **高程范围**: -497m ~ 3998m

### SRTM 原始数据说明

AWS Terrain Tiles 的高程数据最终源自：

| 属性 | 说明 |
|------|------|
| 原始数据集 | NASA SRTM v3 (Shuttle Radar Topography Mission) |
| 采集方式 | 航天飞机 C 波段干涉合成孔径雷达 |
| 采集时间 | 2000 年 2 月 |
| 原始分辨率 | 1 arc-second (~30m) |
| 数据精度 | 绝对垂直精度 <16m，相对垂直精度 <10m |
| 覆盖范围 | 56°S–60°N（覆盖整个澳大利亚） |
| 数据集大小 | ~60 GB（全球原始数据） |

> SRTM 数据是公共领域数据 (Public Domain)，可自由使用、修改和分发。

### 3D 渲染参数

| 参数 | 值 | 说明 |
|------|-----|------|
| 网格分辨率 | 200×200 | Three.js PlaneGeometry 顶点数 |
| 垂直夸张 | ×5.2 | 增强地形起伏的视觉感知 |
| 高程查询 | 双线性插值 | 从 2304×1984 DEM 网格取样 |
| 顶点着色 | 12 级 Imhof 色表 | 与 2D 地形图一致的配色 |
| 光照 | 3 点光照 | 环境光 + 主方向光 + 补光 |
| 海洋 | 半透明平面 | y=-0.06，深蓝色 |

### 数据局限性（3D 地形）

- **分辨率降级**: 原始 SRTM ~30m → 降采样后 ~2.2km，丢失了微观地形细节
- **垂直夸张**: ×5.2 增强了视觉起伏，但并非真实比例
- **无纹理**: 使用顶点着色（基于高程的颜色映射），非真实卫星影像纹理
- **海洋区域**: 未包含海底地形数据

---

## 4. 应用程序叠加层

在底图/3D 场景之上，应用程序添加了以下内容：

| 元素 | 数据来源 | 说明 |
|------|---------|------|
| 7 州标签 | 本地脚本生成 | `scripts/gen_states.py` — 308 顶点 GeoJSON |
| 8 个主要城市 | 硬编码经纬度 | 城市圆点 + 中英文标签 |
| 堪培拉首都 | 硬编码经纬度 | 红色脉冲星标 |
| 南回归线 | 地理常数 23.5°S | 橙色虚线 + 标签 |
| 指南针 | SVG 内联 | 右下角装饰 |
| 海拔图例 | 硬编码 12 级色表 | 左下角可拖拽面板 |
| 坐标 HUD | 实时鼠标位置 | 底部中央 |

---

## 5. 文件清单

```
data/
├── terrain_data.md              # 本文档

public/
├── elevation.bin                # SRTM DEM (17.4 MB, 2304×1984)
└── tiles/                       # (待下载) 离线瓦片缓存

scripts/
├── download_elevation.py        # 下载+解码 AWS Terrain Tiles → elevation.bin
├── download_tiles.py            # 下载 OpenTopoMap 瓦片到本地
└── gen_states.py                # 生成澳大利亚州界 GeoJSON

src/
├── components/
│   ├── Map/
│   │   ├── LeafletMap.tsx       # 2D 地图（地形+卫星标签切换）
│   │   ├── Terrain3DView.tsx    # 3D 地形视图（R3F Canvas）
│   │   └── DraggableLegend.tsx  # 可拖拽图例
│   └── Profile/
│       ├── useTerrainModel.ts   # 高程引擎（DEM优先，程序化回退）
│       └── Profile3D.tsx        # 旧版剖面图（未使用）
```

---

## 6. 离线部署指南

当前 2D 地形图和卫星图依赖在线瓦片服务器。实现完全离线：

### 第 1 步：下载地形瓦片

```bash
python scripts/download_tiles.py
# → public/tiles/topo/{z}/{x}/{y}.png (~4800 张, ~35MB)
# → public/tiles/hillshade/{z}/{x}/{y}.png (~35MB)
```

### 第 2 步：下载高程数据

```bash
python scripts/download_elevation.py
# → public/elevation.bin (原始 279MB → 降采样到 17.4MB)
```

### 第 3 步：切换本地 URL

修改 `LeafletMap.tsx` 中 TileLayer URL 从在线地址改为 `/tiles/topo/{z}/{x}/{y}.png`。

### 第 4 步：Tauri 打包

`public/` 目录自动打包进应用，实现完全离线运行。

---

*最后更新: 2026-07-27*
