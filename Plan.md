# 项目计划

> 更新: 2026-07 | 项目重启

---

## 现状速览

```
✅ 主地图 /      — 堪培拉星标 + 南回归线虚线，可点击跳转
✅ 3D 剖面 /profile — 真实地形，旋转缩放，2D 剖面图
⚠️ 全景 /city/canberra — 代码就绪，缺 3 张全景图片
❌ Tauri 打包      — 未测试
```

**TypeScript 编译零错误，Vite 开发服务器正常运行。**

---

## 第一步：搞到全景图（当前卡在这里）

这是唯一阻塞项。三个分类各需要一张 360° 全景：

| 分类 | 场景描述 | 图片路径 |
|------|---------|---------|
| 🌾 农牧 | 堪培拉牧区，绵羊牧场 | `src/assets/panoramas/canberra-agri.jpg` |
| ⛏️ 矿产 | 上尉平原铜金矿区 | `src/assets/panoramas/canberra-mine.jpg` |
| 🦘 动物 | 铁宾比拉自然保护区 | `src/assets/panoramas/canberra-wild.jpg` |

**获取方案**（按推荐顺序）：

1. **SkyBox AI** (https://skybox.blockadelabs.com) — 免费，5 分钟生成
2. **Google Street View** — 浏览器找街景 → pano ID → 下载（需要先修复下载脚本的 API 权限问题）
3. **Wikimedia Commons** — 手动搜索下载

拿到的图放好后，在 `src/data/cities.ts` 中把 3 个 `imageUrl: ""` 改成文件路径。

---

## 第二步：验证全景渲染

全景页面 `/city/canberra` 使用 Three.js 球体内壁贴图：

```
<Sphere args={[50, 32, 32]}>
  <meshBasicMaterial map={texture} side={THREE.BackSide} />
</Sphere>
```

只要图片是等距矩形格式（宽高比 2:1），贴上去就能 360° 拖拽旋转。

---

## 第三步：Tauri 打包（可选）

```bash
npm run tauri build
```

需要本地安装 Rust + Tauri CLI。打包后是 Windows/macOS/Linux 可执行文件，完全离线运行。

---

## 后续可做

| 优先级 | 事项 |
|--------|------|
| 🟡 | 增加更多城市（达尔文、珀斯等） |
| 🟡 | 地平线检测 → 自动生成 HDRI 环境光 |
| 🟢 | 全景页增加热点导航标记 |
| 🟢 | 移动端响应式适配 |
| 🟢 | 加载外部 DEM 数据替代程序化地形 |
