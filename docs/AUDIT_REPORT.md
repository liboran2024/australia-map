# 项目审查与修改记录

日期：2026-08-28

## P0 问题

1. `public/elevation.bin` 范围头错误，不能称为真实澳大利亚 DEM。
2. 旧加载器错把 24 字节头当 48 字节头并错误读取 Float32 范围。
3. 模块顶层异步加载不会可靠触发 React 重绘。
4. 下载脚本把 Web Mercator 瓦片直接标成线性经纬度，Y 方向数据契约错误。
5. 手工色带不能解释 OpenTopoMap 的渲染颜色。
6. 多个 TS、MD、PY 文件发生真实乱码。

## 架构问题

城市页无有效路由且素材为空；Profile3D/ProfileChart 与当前实现重复；pannellum 未引用；Three.js 同步进入首包；Tauri 不应进入第一阶段验收。

## 修改策略

- 先替换后清理，避免误删用户素材。
- 重建统一 `ElevationDataset`，明确 loading/ready/error。
- 数据失败即报错，程序生成地形不进入正式页面。
- 建立 `catalog.json`、校验脚本和路由级懒加载。

## 目标结构

```text
docs/                     规划、数据策略与审查
public/data/              清单、高程、边界
public/media/panoramas/   授权全景
scripts/data/             下载、转换、校验
src/app/                  路由与应用壳
src/features/             map、terrain3d、profile、canberra
src/data/                 数据加载器与校验
src/shared/               通用 UI
src-tauri/                第二阶段桌面封装
```

## 禁止事项

不抓取 Google Street View；不用手工州界冒充真实数据；不用高斯曲面冒充 SRTM；不让瓦片失败静默变灰；不展示与实际数据不匹配的高程图例。
