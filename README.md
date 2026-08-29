# 澳大利亚地理探索

面向中学地理课堂和团队演示的交互式网页。第一阶段发布 GitHub Pages 预览版；确认课程内容与体验后，第二阶段再封装 Tauri 桌面应用。

## 已实现

- 澳大利亚主地图：OpenTopoMap＋本地 DEM 兜底、联网卫星、真实 DEM 三维地形。
- 官方州界：Australian Bureau of Statistics ASGS 2021。
- 主要城市与四个代表性实地课堂入口。
- 南纬 23.5° 南回归线点击入口和西—东高程剖面。
- 3D 旋转、平移、缩放、经纬度/高程查询、×1 与 ×100 垂直夸张。
- 堪培拉、凯恩斯、皮尔巴拉、东南牧区四个本地 360° 教学重建场景。
- GitHub Actions 自动部署 GitHub Pages。

当前预览：<https://liboran2024.github.io/australia-map/>

## 本地运行

要求 Node.js 20+。Python 仅在重新生成或校验 DEM 时需要。

项目根目录的 `index.html` 是 Vite 的“应用入口模板”：它负责挂载 React，并引用 `src/main.tsx`。它不是已经编译好的独立网页，因此不要用资源管理器双击、以 `file://` 方式打开。TypeScript/React 转换、资源路径和前端路由都需要开发服务器或静态网站服务器处理。

```bash
npm install
npm run dev
```

浏览器打开 <http://localhost:1420>。局域网访问：

```bash
npm run dev -- --host
```

若要检查与 GitHub Pages 相同的生产构建，请运行：

```bash
npm run build
npm run preview
```

随后打开终端显示的本地地址。GitHub Pages 部署的是构建生成的 `dist/` 内容，而不是直接打开根目录的 `index.html`。

发布前检查：

```bash
npm run validate:data
npm run build
npm run preview
```

## 数据与联网

| 功能 | 数据 | 本地/联网 | 中国大陆说明 |
|---|---|---|---|
| 2D 地形兜底、3D 与剖面 | Geoscience Australia 1 秒 DEM 的浏览器降采样版 | 本地 | 与网页同源；不依赖海外 API |
| 州界 | ABS ASGS 2021 generalized boundary | 本地 | 与网页同源 |
| 地形视觉层 | OpenTopoMap | 联网＋按浏览缓存 | 大陆可能失败；失败自动露出本地 DEM |
| 卫星底图 | Esri World Imagery | 联网 | 跨境网络可能不稳定 |
| 四个实地课堂 | AI 教学重建全景 | 本地 | 明确标为非现场实拍；可替换为授权实景 |
| 网页托管 | GitHub Pages | 联网 | 不承诺中国大陆稳定，可部署国内镜像 |

3D 和剖面共享同一份本地 DEM。OpenTopoMap 色彩属于其地图样式，不能按项目高程图例直接读数；精确高程以 3D 指针和剖面读数为准。

## 项目结构

```text
docs/                           规划、数据策略、审查记录
public/data/catalog.json        数据来源清单
public/data/elevation/v1/       DEM 栅格与元数据
public/data/boundaries/         ABS 州界 GeoJSON
public/media/panoramas/         本地 360° 场景
scripts/data/                   DEM 构建与校验脚本
src/data/                       地理常量、高程加载与校验
src/features/map/               主地图
src/features/terrain/           3D 地形
src/features/canberra/          360° 查看器
src/pages/                      地图、剖面、堪培拉页面
src/styles/                     全局视觉系统
src-tauri/                      第二阶段桌面封装预留
```

## 重新生成高程数据

安装 Rasterio 后运行：

```bash
python -m pip install "rasterio==1.5.1" "affine<3"
python scripts/data/build_elevation.py
npm run validate:data
```

脚本通过 Cloud Optimized GeoTIFF 的 HTTP 范围读取官方数据，不会下载完整的约 32 GB 源文件。输出为 2048×1700 Float32 栅格，当前约 13.3 MB，并带 SHA-256。

## 文档

- [第一阶段实施规划](docs/PROJECT_PLAN.md)
- [数据与中国大陆访问策略](docs/DATA_STRATEGY.md)
- [OpenTopoMap 缓存与离线边界](docs/OPENTOPOMAP_CACHING.md)
- [审查与重构记录](docs/AUDIT_REPORT.md)

## Git 存档

- 旧版原型分支：`codex/archive-claude-prototype-2026-08-28`
- 旧版原型标签：`archive-claude-prototype-2026-08-28`
- 当前重构分支：`codex/australia-education-rebuild`
