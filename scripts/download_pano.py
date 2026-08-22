"""
Google Street View 全景下载器
用法:
    python download_pano.py <PANO_ID> <输出文件名>

示例:
    python download_pano.py CIHM0ogKEICAgICEltqqUw kangaroo-park.jpg
"""

import sys
import requests
from PIL import Image
from io import BytesIO

ZOOM = 4  # zoom 4 = 16×8 块 = 8192×4096 最终图，够用了
TILE_SIZE = 512
TILES_X = 2 ** ZOOM   # 16
TILES_Y = TILES_X // 2  # 8

def download_pano(pano_id: str, output: str):
    print(f"正在下载全景 {pano_id} ...")
    print(f"分辨率: {TILES_X * TILE_SIZE}×{TILES_Y * TILE_SIZE}")

    # 创建空白画布
    canvas = Image.new("RGB", (TILES_X * TILE_SIZE, TILES_Y * TILE_SIZE))

    total = TILES_X * TILES_Y
    done = 0

    for y in range(TILES_Y):
        for x in range(TILES_X):
            url = (
                "https://streetviewpixels-pa.googleapis.com/v1/tile"
                f"?cb_client=maps_sv.tactile"
                f"&panoid={pano_id}"
                f"&output=tile"
                f"&x={x}&y={y}&zoom={ZOOM}"
                f"&nbt=1"
            )

            try:
                headers = {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
                    "Referer": "https://www.google.com/maps/",
                }
                resp = requests.get(url, headers=headers, timeout=15)
                resp.raise_for_status()
                tile = Image.open(BytesIO(resp.content))
                canvas.paste(tile, (x * TILE_SIZE, y * TILE_SIZE))
                done += 1
                print(f"\r[{done}/{total}] 进度", end="", flush=True)
            except Exception as e:
                print(f"\n  块 ({x},{y}) 下载失败: {e}")

    canvas.save(output, quality=90)
    file_size = __import__('os').path.getsize(output) / 1024 / 1024
    print(f"\n✅ 完成 → {output} ({file_size:.1f} MB)")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("用法: python download_pano.py <PANO_ID> <输出文件.jpg>")
        sys.exit(1)

    download_pano(sys.argv[1], sys.argv[2])
