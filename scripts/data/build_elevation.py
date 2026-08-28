"""Build the browser DEM from Geoscience Australia's official COG.

The source is the SRTM-derived 1 Second DEM v1.0 published by Digital Earth
Australia. Rasterio reads a COG overview through HTTP range requests; the
32 GB source file is never downloaded in full.
"""

from __future__ import annotations

import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
from rasterio.enums import Resampling

SOURCE = "https://data.dea.ga.gov.au/projects/elevation/ga_srtm_dem1sv1_0/dem1sv1_0.tif"
OUT_DIR = Path("public/data/elevation/v1")
WIDTH = 2048
HEIGHT = 1700
NO_DATA = -9999.0


def main() -> None:
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("Opening official Geoscience Australia COG…")
    with rasterio.open(SOURCE) as src:
        if str(src.crs) != "EPSG:4326":
            raise RuntimeError(f"Unexpected CRS: {src.crs}")
        data = src.read(
            1,
            out_shape=(HEIGHT, WIDTH),
            resampling=Resampling.average,
            masked=True,
        ).astype("float32")
        bounds = src.bounds

    array = np.ma.filled(data, NO_DATA).astype("<f4", copy=False)
    output = OUT_DIR / "elevation.f32"
    array.tofile(output)
    digest = hashlib.sha256(output.read_bytes()).hexdigest()
    valid = array[(array != NO_DATA) & np.isfinite(array)]
    metadata = {
        "id": "ga-srtm-dem-1sec-browser-v1",
        "version": 1,
        "width": WIDTH,
        "height": HEIGHT,
        "bounds": {"west": bounds.left, "south": bounds.bottom, "east": bounds.right, "north": bounds.top},
        "minElevation": float(valid.min()),
        "maxElevation": float(valid.max()),
        "noDataValue": NO_DATA,
        "source": "Geoscience Australia SRTM-derived 1 Second DEM Version 1.0",
        "sourceUrl": SOURCE,
        "catalogueId": "72759",
        "license": "CC BY 4.0",
        "horizontalDatum": "WGS 84 / EPSG:4326",
        "verticalDatum": "Australian Height Datum (source product)",
        "sourceResolution": "1 arc-second (~30 m)",
        "outputResolution": f"{WIDTH} × {HEIGHT}, approximately 4.4 km at the equator",
        "resampling": "GDAL average using the COG overview pyramid",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sha256": digest,
    }
    (OUT_DIR / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {output} ({output.stat().st_size / 1024 / 1024:.2f} MiB)")
    print(f"Elevation range: {metadata['minElevation']:.1f} to {metadata['maxElevation']:.1f} m")
    print(f"SHA-256: {digest}")


if __name__ == "__main__":
    main()
