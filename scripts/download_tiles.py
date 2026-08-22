"""
下载 OpenTopoMap 瓦片到本地，供离线使用。

用法:
    python scripts/download_tiles.py

输出:
    public/tiles/{z}/{x}/{y}.png   (~4800 张, ~70MB)
    public/tiles/hillshade/{z}/{x}/{y}.png  (ESRI 山体阴影, ~70MB)

下载完成后，地图自动切换为离线模式。
"""

import os, math, time, urllib.request, sys

# 澳大利亚范围
LAT_MIN, LAT_MAX = -45, -8
LON_MIN, LON_MAX = 110, 158
ZOOM_MIN, ZOOM_MAX = 3, 9

def lat_lon_to_tile(lat, lon, zoom):
    n = 2 ** zoom
    x = int((lon + 180) / 360 * n)
    y = int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)
    return x, y

def download_tiles(base_url, output_dir, name):
    os.makedirs(output_dir, exist_ok=True)
    total = 0
    failed = 0

    for z in range(ZOOM_MIN, ZOOM_MAX + 1):
        x1, y1 = lat_lon_to_tile(LAT_MAX, LON_MIN, z)
        x2, y2 = lat_lon_to_tile(LAT_MIN, LON_MAX, z)
        x1, x2 = min(x1, x2), max(x1, x2)
        y1, y2 = min(y1, y2), max(y1, y2)

        for x in range(x1, x2 + 1):
            for y in range(y1, y2 + 1):
                url = base_url.format(z=z, x=x, y=y)
                path = os.path.join(output_dir, str(z), str(x), f"{y}.png")
                if os.path.exists(path):
                    total += 1
                    continue

                os.makedirs(os.path.dirname(path), exist_ok=True)
                try:
                    req = urllib.request.Request(url, headers={
                        "User-Agent": "AustraliaMap/1.0 (offline tile cache)"
                    })
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        with open(path, "wb") as f:
                            f.write(resp.read())
                    total += 1
                except Exception as e:
                    failed += 1
                    if failed <= 3:
                        print(f"  skip {z}/{x}/{y}: {e}")

                if total % 100 == 0:
                    print(f"  {name}: {total} done (z={z})", flush=True)
                time.sleep(0.05)  # 礼貌限速

    print(f"  {name}: {total} downloaded, {failed} failed")
    return total

if __name__ == "__main__":
    print("Downloading OpenTopoMap tiles (zoom 3-9, Australia only)...")
    print(f"Estimated: ~4800 tiles, ~70MB\n")

    t1 = download_tiles(
        "https://tile.opentopomap.org/{z}/{x}/{y}.png",
        "public/tiles/topo",
        "Topo"
    )

    t2 = download_tiles(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}",
        "public/tiles/hillshade",
        "Hillshade"
    )

    print(f"\nDone. {t1} topo + {t2} hillshade tiles cached.")
    print("Map will now use local tiles when offline.")
