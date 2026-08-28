# 澳大利亚地理探索（Australia Map）

第一阶段交付 GitHub Pages 网页预览版；确认后第二阶段再封装 Tauri EXE。

## 第一阶段范围

- 澳大利亚主地图：地形、卫星、3D 地形。
- 南回归线剖面：南纬 23.5° 西—东高程曲线。
- 堪培拉周边自然环境 360° 场景、热点和教学卡片。
- 数据标明来源、许可、联网状态及中国大陆访问风险。

预览：<https://liboran2024.github.io/australia-map/>

## 运行

```bash
npm install
npm run dev
npm run build
```

开发地址为 `http://localhost:1420`；局域网使用 `npm run dev -- --host`。

## 文档

- [项目实施规划](docs/PROJECT_PLAN.md)
- [数据与联网策略](docs/DATA_STRATEGY.md)
- [审查记录](docs/AUDIT_REPORT.md)

当前分支：`codex/phase1-rebuild`；重构前标签：`pre-phase1-rebuild-2026-08-28`。
