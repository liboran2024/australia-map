"""Create compact browser assets from the verified DEM and panorama sources."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEM_DIR = ROOT / "public/data/elevation/v1"
MEDIA_DIR = ROOT / "public/media/panoramas"
NO_DATA_F32 = -9999.0
NO_DATA_I16 = -32768

STOPS = np.array([-20, 0, 100, 250, 500, 750, 1000, 1500, 2000], dtype=np.float32)
COLORS = np.array([
    [49, 92, 116], [84, 134, 107], [125, 161, 108], [168, 178, 118],
    [198, 163, 106], [183, 125, 88], [142, 95, 77], [119, 97, 92], [230, 224, 214],
], dtype=np.float32)


def build_dem_assets() -> None:
    meta_path = DEM_DIR / "metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    source = np.fromfile(DEM_DIR / "elevation.f32", dtype="<f4").reshape(meta["height"], meta["width"])
    valid = np.isfinite(source) & (source != NO_DATA_F32)

    compact = np.full(source.shape, NO_DATA_I16, dtype="<i2")
    compact[valid] = np.clip(np.rint(source[valid]), -32767, 32767).astype(np.int16)
    compact_path = DEM_DIR / "elevation.i16"
    compact.tofile(compact_path)

    color = np.zeros((*source.shape, 3), dtype=np.float32)
    clipped = np.clip(source, STOPS[0], STOPS[-1])
    for channel in range(3):
        color[..., channel] = np.interp(clipped, STOPS, COLORS[:, channel])

    filled = np.where(valid, source, 0)
    dy, dx = np.gradient(filled)
    slope = np.pi / 2 - np.arctan(np.hypot(dx, dy) * 1.8)
    aspect = np.arctan2(-dx, dy)
    azimuth, altitude = np.deg2rad(315), np.deg2rad(42)
    shade = np.sin(altitude) * np.sin(slope) + np.cos(altitude) * np.cos(slope) * np.cos(azimuth - aspect)
    shade = np.clip(0.64 + 0.5 * shade, 0.48, 1.18)
    rgb = np.clip(color * shade[..., None], 0, 255).astype(np.uint8)
    alpha = np.where(valid, 255, 0).astype(np.uint8)
    relief = np.dstack([rgb, alpha])
    Image.fromarray(relief, "RGBA").save(DEM_DIR / "terrain-relief.webp", "WEBP", quality=88, method=6)

    raw = compact_path.read_bytes()
    meta.update({
        "version": 2,
        "storage": "little-endian signed Int16 metres",
        "dataFile": "elevation.i16",
        "reliefFile": "terrain-relief.webp",
        "noDataValue": NO_DATA_I16,
        "minElevation": int(compact[valid].min()),
        "maxElevation": int(compact[valid].max()),
        "sha256": hashlib.sha256(raw).hexdigest(),
    })
    meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    (DEM_DIR / "elevation.f32").unlink()
    print(f"DEM: {compact_path.stat().st_size / 1024 / 1024:.2f} MiB (Float32 intermediate removed)")
    print(f"Relief: {(DEM_DIR / 'terrain-relief.webp').stat().st_size / 1024:.0f} KiB")


def optimize_existing_panoramas() -> None:
    for source in MEDIA_DIR.glob("*.png"):
        target = source.with_suffix(".webp")
        with Image.open(source) as image:
            image.convert("RGB").save(target, "WEBP", quality=84, method=6)
        print(f"Panorama: {target.name} {target.stat().st_size / 1024:.0f} KiB")


if __name__ == "__main__":
    build_dem_assets()
    optimize_existing_panoramas()
