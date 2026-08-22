/**
 * 城市数据 — 只保留堪培拉 Canberra
 *
 * 全景图由 panoramaGenerator 在 app 启动时离屏渲染生成。
 * 首次加载如果 imageUrl 为空字符串，ThreePanorama 会触发按需生成。
 */

export interface City {
  id: string;
  name: string;
  nameCn: string;
  position: [number, number];
  coordinates: string;
  description: string;
  descriptionCn: string;
  categories: {
    agriculture: PanoramaItem[];
    mining: PanoramaItem[];
    wildlife: PanoramaItem[];
  };
}

export interface PanoramaItem {
  id: string;
  title: string;
  titleCn: string;
  imageUrl: string;
  description: string;
  descriptionCn: string;
}

// ── 堪培拉 Canberra ───────────────────────────────────────────
// 澳大利亚首都，坐标 -35.2809, 149.1300
// 位于澳大利亚首都领地（ACT），悉尼西南约 280km
// 周边地貌：莫隆格洛河谷、铁宾比拉自然保护区、纳玛吉国家公园

export const canberra: City = {
  id: "canberra",
  name: "Canberra",
  nameCn: "堪培拉",
  position: [-35.2809, 149.1300],
  coordinates: "35°17'S, 149°08'E",
  description:
    "Australia's capital city, located in the Australian Capital Territory between Sydney and Melbourne. Known for its planned layout, national museums, and surrounding nature reserves.",
  descriptionCn:
    "澳大利亚首都，位于悉尼和墨尔本之间的澳大利亚首都领地。以精心规划的城市布局、国家级博物馆和周边的自然保护区闻名。周边是广袤的牧区和原始森林。",
  categories: {
    // ── 农牧 ──────────────────────────────────────────────
    agriculture: [
      {
        id: "cbr-agri-1",
        title: "Canberra Region Sheep Station",
        titleCn: "堪培拉牧区·绵羊牧场",
        imageUrl: "",
        description:
          "The Canberra region is one of Australia's finest wool-producing areas. Merino sheep graze on the rolling hills of the southern tablelands, producing some of the world's highest quality wool. The area around Canberra has supported sheep farming since the early 19th century.",
        descriptionCn:
          "堪培拉周边是澳大利亚优质羊毛产区之一。美利奴绵羊在南部高地的起伏丘陵上放牧，产出世界顶级的羊毛。19世纪初以来，堪培拉周边地区就以绵羊养殖闻名，是澳大利亚羊毛产业的核心区域。",
      },
    ],
    // ── 矿产 ──────────────────────────────────────────────
    mining: [
      {
        id: "cbr-mining-1",
        title: "Captains Flat Copper-Gold Mine",
        titleCn: "上尉平原铜金矿区",
        imageUrl: "",
        description:
          "Captains Flat, 50km southeast of Canberra, was a significant copper, lead and gold mining centre from the 1880s to 1960s. The Lake George Mine here was one of the largest base metal mines in NSW. The area remains geologically active with mineral exploration continuing today.",
        descriptionCn:
          "堪培拉东南50公里的上尉平原矿区，自1880年代到1960年代是重要的铜、铅、金开采中心。乔治湖矿场是新南威尔士州最大的基础金属矿之一。该地区至今仍有活跃的矿产勘探。",
      },
    ],
    // ── 动物 ──────────────────────────────────────────────
    wildlife: [
      {
        id: "cbr-wild-1",
        title: "Tidbinbilla Nature Reserve",
        titleCn: "铁宾比拉自然保护区",
        imageUrl: "",
        description:
          "Tidbinbilla Nature Reserve, 40km southwest of Canberra, is home to kangaroos, koalas, emus, platypus and over 150 bird species. Set against the backdrop of the Brindabella Ranges, the reserve protects significant Aboriginal cultural sites and endangered species breeding programs.",
        descriptionCn:
          "堪培拉西南40公里的铁宾比拉自然保护区，栖息着袋鼠、考拉、鸸鹋、鸭嘴兽和超过150种鸟类。保护区背靠布林达贝拉山脉，既是重要的原住民文化遗址，也承担着濒危物种繁育计划。",
      },
    ],
  },
};

// ── 城市列表 ─────────────────────────────────────────────────
export const cities: City[] = [canberra];

export const getCityById = (id: string): City | undefined => {
  return cities.find((city) => city.id === id);
};
