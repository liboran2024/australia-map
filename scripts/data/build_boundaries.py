"""Download the generalized ASGS 2021 state/territory polygons from ABS."""

from __future__ import annotations

import json
import urllib.parse
import urllib.request
from pathlib import Path

ENDPOINT = "https://geo.abs.gov.au/arcgis/rest/services/ASGS2021/STE/MapServer/1/query"
OUTPUT = Path("public/data/boundaries/australia-states-2021.geojson")


def main() -> None:
    params = {
        "where": "state_code_2021 IN ('1','2','3','4','5','6','7','8')",
        "outFields": "state_code_2021,state_name_2021,area_albers_sqkm",
        "returnGeometry": "true",
        "outSR": "4326",
        "maxAllowableOffset": "0.02",
        "geometryPrecision": "5",
        "f": "geojson",
    }
    request = urllib.request.Request(
        f"{ENDPOINT}?{urllib.parse.urlencode(params)}",
        headers={"User-Agent": "AustraliaGeographyEducation/1.1"},
    )
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            collection = json.load(response)
    except OSError:
        if not OUTPUT.exists():
            raise
        print("ABS service unavailable; validating and filtering the existing local download.")
        collection = json.loads(OUTPUT.read_text(encoding="utf-8"))
    collection["features"] = [
        feature for feature in collection.get("features", [])
        if feature.get("properties", {}).get("state_code_2021") in set("12345678")
    ]
    if len(collection["features"]) != 8:
        raise RuntimeError(f"Expected 8 state/territory features, received {len(collection['features'])}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {OUTPUT} with 8 features ({OUTPUT.stat().st_size / 1024:.1f} KiB)")


if __name__ == "__main__":
    main()
