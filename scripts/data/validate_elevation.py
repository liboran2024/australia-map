"""Validate the browser DEM contract and broad geographic control points."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = ROOT / "public/data/elevation/v1"


def bilinear(data: np.ndarray, meta: dict, lon: float, lat: float) -> float:
    bounds = meta["bounds"]
    fx = (lon - bounds["west"]) / (bounds["east"] - bounds["west"]) * (meta["width"] - 1)
    fy = (bounds["north"] - lat) / (bounds["north"] - bounds["south"]) * (meta["height"] - 1)
    x0, y0 = int(fx), int(fy)
    x1, y1 = min(x0 + 1, meta["width"] - 1), min(y0 + 1, meta["height"] - 1)
    tx, ty = fx - x0, fy - y0
    return float(data[y0, x0] * (1 - tx) * (1 - ty) + data[y0, x1] * tx * (1 - ty) + data[y1, x0] * (1 - tx) * ty + data[y1, x1] * tx * ty)


def main() -> None:
    meta = json.loads((DATA_DIR / "metadata.json").read_text(encoding="utf-8"))
    raw = (DATA_DIR / "elevation.i16").read_bytes()
    assert hashlib.sha256(raw).hexdigest() == meta["sha256"], "SHA-256 mismatch"
    values = np.frombuffer(raw, dtype="<i2").astype(np.float32)
    assert values.size == meta["width"] * meta["height"], "sample count mismatch"
    grid = values.reshape(meta["height"], meta["width"])
    assert 112 <= meta["bounds"]["west"] <= 114
    assert 153 <= meta["bounds"]["east"] <= 155
    assert -45 <= meta["bounds"]["south"] <= -43
    assert -11 <= meta["bounds"]["north"] <= -9

    controls = [
        ("Mount Kosciuszko area", 148.263, -36.456, 1600, 2300),
        ("Kati Thanda–Lake Eyre", 137.40, -28.35, -30, 50),
        ("Canberra", 149.13, -35.28, 450, 850),
        ("Perth", 115.86, -31.95, 0, 150),
    ]
    for name, lon, lat, low, high in controls:
        value = bilinear(grid, meta, lon, lat)
        assert low <= value <= high, f"{name}: {value:.1f} m outside {low}..{high}"
        print(f"PASS  {name:24s} {value:7.1f} m")
    print(f"PASS  contract {meta['width']}×{meta['height']} · {len(raw)/1024/1024:.2f} MiB")


if __name__ == "__main__":
    main()
