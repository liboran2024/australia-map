"""
下载真实 SRTM 高程数据 (AWS Terrain Tiles Terrarium 格式)

用法:
    pip install pillow        # 只需运行一次
    python scripts/download_elevation.py

输出:
    public/elevation.bin      # ~15 MB, 可直接用于 3D 地形
"""

import urllib.request, math, struct, os, time
from io import BytesIO

try:
    from PIL import Image
except ImportError:
    print("请先安装 Pillow: pip install pillow")
    exit(1)

# ── 澳大利亚范围 ──────────────────────────────────────────────
LAT_MIN, LAT_MAX = -45, -8
LON_MIN, LON_MAX = 110, 160
ZOOM = 8  # ~300m 分辨率

def lat_lon_to_tile(lat, lon, zoom):
    n = 2 ** zoom
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) +
          1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return x, y

x1, y1 = lat_lon_to_tile(LAT_MAX, LON_MIN, ZOOM)
x2, y2 = lat_lon_to_tile(LAT_MIN, LON_MAX, ZOOM)
x1, x2 = min(x1, x2), max(x1, x2)
y1, y2 = min(y1, y2), max(y1, y2)

TILE_SIZE = 256
GRID_W = (x2 - x1 + 1) * TILE_SIZE
GRID_H = (y2 - y1 + 1) * TILE_SIZE
TOTAL_TILES = (x2 - x1 + 1) * (y2 - y1 + 1)

print(f"范围: {LON_MIN}E-{LON_MAX}E, {abs(LAT_MIN)}S-{abs(LAT_MAX)}S")
print(f"分辨率: zoom {ZOOM} = ~300m/像素")
print(f"瓦片: {x2-x1+1}x{y2-y1+1} = {TOTAL_TILES} 张")
print(f"网格: {GRID_W}x{GRID_H} 像素 (~{GRID_W*GRID_H*4/1024/1024:.0f} MB)")
print()

# ── 下载 ──────────────────────────────────────────────────────
elevation = [0.0] * (GRID_W * GRID_H)
done = 0
failed = 0
start = time.time()

for ty in range(y1, y2 + 1):
    for tx in range(x1, x2 + 1):
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{tx}/{ty}.png"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "AustraliaMap/1.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                img = Image.open(BytesIO(resp.read()))
                pixels = img.load()
                for py in range(TILE_SIZE):
                    gy = (ty - y1) * TILE_SIZE + py
                    for px in range(TILE_SIZE):
                        gx = (tx - x1) * TILE_SIZE + px
                        r, g, b = pixels[px, py][:3]
                        # Terrarium 编码: height = R*256 + G + B/256 - 32768
                        h = r * 256 + g + b / 256 - 32768
                        if h > -500:  # 有效陆地数据
                            elevation[gy * GRID_W + gx] = h
            done += 1
        except Exception as e:
            failed += 1
            if failed <= 3:
                print(f"  ⚠ 瓦片 {tx},{ty} 失败: {e}")

        elapsed = time.time() - start
        progress = (done + failed) / TOTAL_TILES * 100
        if (done + failed) % 5 == 0:
            eta = elapsed / max(done + failed, 1) * (TOTAL_TILES - done - failed)
            print(f"  [{progress:.0f}%] {done}/{TOTAL_TILES} 完成, 剩余约 {eta:.0f}s", flush=True)

        time.sleep(0.05)  # 礼貌限速

# ── 统计 ──────────────────────────────────────────────────────
valid = [h for h in elevation if h > -500]
print(f"\n完成: {done} 下载, {failed} 失败")
print(f"高程范围: {min(valid):.0f}m ~ {max(valid):.0f}m")
print(f"有效像素: {len(valid)}/{len(elevation)}")

# ── 保存 ──────────────────────────────────────────────────────
out = "public/elevation.bin"
os.makedirs("public", exist_ok=True)
with open(out, "wb") as f:
    f.write(struct.pack("<i", GRID_W))
    f.write(struct.pack("<i", GRID_H))
    f.write(struct.pack("<f", LON_MIN))
    f.write(struct.pack("<f", LAT_MIN))
    f.write(struct.pack("<f", LON_MAX))
    f.write(struct.pack("<f", LAT_MAX))
    for h in elevation:
        f.write(struct.pack("<f", float(h)))

size = os.path.getsize(out) / 1024 / 1024
print(f"已保存: {out} ({size:.1f} MB)")
print("现在 npm run dev → 3D 地形自动使用真实 SRTM 数据")
