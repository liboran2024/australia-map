export type City = { id: string; nameZh: string; nameEn: string; lat: number; lon: number; capital?: boolean; fieldSite?: string };

export const AUSTRALIA_BOUNDS = { west: 112.9, east: 154.0, south: -44.0, north: -10.0 } as const;
export const TROPIC_LAT = -23.5;

export const CITIES: City[] = [
  { id: "perth", nameZh: "珀斯", nameEn: "Perth", lat: -31.9523, lon: 115.8613 },
  { id: "darwin", nameZh: "达尔文", nameEn: "Darwin", lat: -12.4634, lon: 130.8456 },
  { id: "adelaide", nameZh: "阿德莱德", nameEn: "Adelaide", lat: -34.9285, lon: 138.6007 },
  { id: "melbourne", nameZh: "墨尔本", nameEn: "Melbourne", lat: -37.8136, lon: 144.9631 },
  { id: "hobart", nameZh: "霍巴特", nameEn: "Hobart", lat: -42.8821, lon: 147.3272 },
  { id: "sydney", nameZh: "悉尼", nameEn: "Sydney", lat: -33.8688, lon: 151.2093 },
  { id: "brisbane", nameZh: "布里斯班", nameEn: "Brisbane", lat: -27.4698, lon: 153.0251 },
  { id: "canberra", nameZh: "堪培拉", nameEn: "Canberra", lat: -35.2809, lon: 149.13, capital: true, fieldSite: "canberra" },
  { id: "cairns", nameZh: "凯恩斯", nameEn: "Cairns", lat: -16.9186, lon: 145.7781, fieldSite: "cairns" },
  { id: "pilbara", nameZh: "皮尔巴拉", nameEn: "Pilbara", lat: -22.0, lon: 118.0, fieldSite: "pilbara" },
  { id: "wheat-sheep", nameZh: "东南牧区", nameEn: "Wheat–sheep belt", lat: -35.12, lon: 147.37, fieldSite: "wheat-sheep" },
];
