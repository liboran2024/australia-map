export type FieldSite = {
  id: string;
  number: string;
  city: string;
  region: string;
  theme: string;
  panorama: string;
  accent: string;
  facts: string[];
  prompt: string;
};

export const FIELD_SITES: FieldSite[] = [
  {
    id: "canberra", number: "01", city: "堪培拉", region: "澳大利亚首都领地",
    theme: "山谷草地与野生动物", panorama: "canberra-learning-panorama.webp", accent: "#e4b455",
    facts: ["开阔草地与桉树林交界形成多样栖息空间", "袋鼠常在晨昏于草地取食，并借林地遮蔽", "城市扩张与野生动物通道需要协同规划"],
    prompt: "为什么草地—林地交界处比单一植被区更容易观察到袋鼠？",
  },
  {
    id: "cairns", number: "02", city: "凯恩斯", region: "昆士兰湿热带",
    theme: "热带雨林与生物多样性", panorama: "cairns-rainforest-panorama.webp", accent: "#66b184",
    facts: ["高温多雨支持多层次、常绿的热带雨林", "树冠层、林下层和地表层提供不同生态位", "旅游活动需要步道管理和野生动物保护"],
    prompt: "从植被层次和水分条件判断：这里为什么比内陆拥有更高的生物多样性？",
  },
  {
    id: "pilbara", number: "03", city: "皮尔巴拉", region: "西澳大利亚州西北部",
    theme: "铁矿、地质与资源运输", panorama: "pilbara-mining-panorama.webp", accent: "#d5764c",
    facts: ["古老岩层蕴藏世界级铁矿资源", "露天开采形成台阶式矿坑和大型运输系统", "资源开发需同时关注水、土地修复与原住民文化遗产"],
    prompt: "从矿坑、道路和输送设施判断：矿产从开采地运往港口需要哪些空间条件？",
  },
  {
    id: "wheat-sheep", number: "04", city: "东南牧区", region: "新南威尔士州小麦—绵羊带",
    theme: "旱作农业与畜牧业组合", panorama: "wheat-sheep-panorama.webp", accent: "#c8a35c",
    facts: ["较稳定降水和缓坡有利于耕作与放牧", "小麦田与绵羊牧场组合可分散经营风险", "干旱年份需要控制载畜量并提高用水效率"],
    prompt: "为什么同一农场会同时经营种植业和畜牧业，而不是只生产一种产品？",
  },
];

export function fieldSiteById(id?: string) {
  return FIELD_SITES.find((site) => site.id === id) ?? FIELD_SITES[0];
}
