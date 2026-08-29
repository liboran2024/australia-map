import { useEffect, useState } from "react";

export type ElevationMetadata = {
  id: string; version: 1 | 2; width: number; height: number;
  bounds: { west: number; south: number; east: number; north: number };
  minElevation: number; maxElevation: number; noDataValue: number;
  source: string; sourceUrl: string; license: string;
  horizontalDatum: string; verticalDatum: string; outputResolution: string;
};

export class ElevationDataset {
  constructor(readonly metadata: ElevationMetadata, readonly values: Float32Array) {
    if (metadata.version !== 2) throw new Error("不支持的高程数据版本");
    if (metadata.width * metadata.height !== values.length) throw new Error("高程样本数与元数据不一致");
    const { west, east, south, north } = metadata.bounds;
    if (west < 110 || west > 115 || east < 153 || east > 156 || south > -42 || north < -12 || north > -8) {
      throw new Error("高程数据边界未覆盖澳大利亚");
    }
  }

  elevationAt(lon: number, lat: number): number | null {
    const { west, east, south, north } = this.metadata.bounds;
    if (lon < west || lon > east || lat < south || lat > north) return null;
    const fx = ((lon - west) / (east - west)) * (this.metadata.width - 1);
    const fy = ((north - lat) / (north - south)) * (this.metadata.height - 1);
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const x1 = Math.min(x0 + 1, this.metadata.width - 1), y1 = Math.min(y0 + 1, this.metadata.height - 1);
    const tx = fx - x0, ty = fy - y0;
    const at = (x: number, y: number) => this.values[y * this.metadata.width + x];
    const cells = [at(x0, y0), at(x1, y0), at(x0, y1), at(x1, y1)];
    if (cells.some((v) => !Number.isFinite(v) || v === this.metadata.noDataValue)) return null;
    return cells[0] * (1 - tx) * (1 - ty) + cells[1] * tx * (1 - ty) + cells[2] * (1 - tx) * ty + cells[3] * tx * ty;
  }
}

let cached: ElevationDataset | null = null;
let pending: Promise<ElevationDataset> | null = null;

export function loadElevationDataset(): Promise<ElevationDataset> {
  if (cached) return Promise.resolve(cached);
  if (pending) return pending;
  const base = `${import.meta.env.BASE_URL}data/elevation/v1`;
  pending = Promise.all([
    fetch(`${base}/metadata.json`).then((r) => { if (!r.ok) throw new Error(`高程元数据加载失败（${r.status}）`); return r.json() as Promise<ElevationMetadata>; }),
    fetch(`${base}/elevation.i16`).then((r) => { if (!r.ok) throw new Error(`高程栅格加载失败（${r.status}）`); return r.arrayBuffer(); }),
  ]).then(([metadata, buffer]) => (cached = new ElevationDataset(metadata, Float32Array.from(new Int16Array(buffer)))));
  return pending;
}

export type ElevationState =
  | { status: "loading"; dataset: null; error: null }
  | { status: "ready"; dataset: ElevationDataset; error: null }
  | { status: "error"; dataset: null; error: string };

export function useElevationDataset(): ElevationState {
  const [state, setState] = useState<ElevationState>({ status: "loading", dataset: null, error: null });
  useEffect(() => {
    let active = true;
    loadElevationDataset().then((dataset) => active && setState({ status: "ready", dataset, error: null }))
      .catch((error: unknown) => active && setState({ status: "error", dataset: null, error: error instanceof Error ? error.message : "未知数据错误" }));
    return () => { active = false; };
  }, []);
  return state;
}

export const ELEVATION_STOPS = [
  { value: -20, color: "#315c74", label: "低于海平面" }, { value: 0, color: "#54866b", label: "0 m" },
  { value: 100, color: "#7da16c", label: "100 m" }, { value: 250, color: "#a8b276", label: "250 m" },
  { value: 500, color: "#c6a36a", label: "500 m" }, { value: 750, color: "#b77d58", label: "750 m" },
  { value: 1000, color: "#8e5f4d", label: "1,000 m" }, { value: 1500, color: "#77615c", label: "1,500 m" },
  { value: 2000, color: "#e6e0d6", label: "2,000 m+" },
] as const;

export function elevationColor(value: number): string {
  let stop: (typeof ELEVATION_STOPS)[number] = ELEVATION_STOPS[0];
  for (const candidate of ELEVATION_STOPS) if (value >= candidate.value) stop = candidate;
  return stop.color;
}
