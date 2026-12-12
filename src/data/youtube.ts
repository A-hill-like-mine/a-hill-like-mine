import type { Sport } from "./climbs";

export interface YouTubeVideo {
  videoId: string;
  title: string;
  channel: string;
  length: string;
  viewsCount?: number | null;
  publishedAt?: string | null;
}

/** Hand-picked real YouTube videos per climb; checked against YouTube on 12 Dec 2026 */
const FULL_CLIMB_VIDEOS: Record<string, Partial<Record<Sport | "default", YouTubeVideo[]>>> = {
  "stelvio-prato": {
    "default": [
      {
        "videoId": "1hDj23a9y1c",
        "title": "Passo dello Stelvio (Prato) - Cycling Inspiration & Education",
        "channel": "The Col Collective",
        "length": "4:48"
      },
      {
        "videoId": "doGoLrMkGhc",
        "title": "Everesting The World's Greatest Road: The Stelvio Pass",
        "channel": "Global Cycling Network",
        "length": "31:59"
      },
      {
        "videoId": "q29RP4j-xgo",
        "title": "Passo dello Stelvio from Prato (Italy) - Indoor Cycling Training",
        "channel": "Bike the World",
        "length": "1:27:10"
      }
    ]
  },
  "alpe-dhuez": {
    "default": [
      {
        "videoId": "nSjzaWKC_LU",
        "title": "Alpe d'Huez - Cycling Inspiration & Education",
        "channel": "The Col Collective",
        "length": "5:17"
      },
      {
        "videoId": "-4MiGjvs0k0",
        "title": "The Most ICONIC Tour De France Climb | Alpe D'Huez",
        "channel": "Global Cycling Network",
        "length": "8:49"
      },
      {
        "videoId": "MIfCicLSItU",
        "title": "Alpe d'Huez - 1 hour 19 seconds - Full Climb - Cycling Motivation",
        "channel": "21 Bends Guy",
        "length": "1:01:22"
      }
    ]
  },
  "mont-ventoux-bedoin": {
    "default": [
      {
        "videoId": "zD-CjcwwU_w",
        "title": "Mont Ventoux (Bédoin) - Cycling Inspiration & Education",
        "channel": "The Col Collective",
        "length": "6:31"
      },
      {
        "videoId": "_NkkG2DfoS0",
        "title": "Climb Mont Ventoux by bike from Bédoin: a legendary climb!",
        "channel": "Cols Cyclisme",
        "length": "8:56"
      },
      {
        "videoId": "2pectt7qV64",
        "title": "Mount Ventoux from Bedoin - Indoor Cycling Training",
        "channel": "Bike the World",
        "length": "2:43:22"
      }
    ],
    "running": [
      {
        "videoId": "DLq2Z0cTrWk",
        "title": "😰 Le semi-marathon le plus DUR de notre vie ? Mont Ventoux 2025 🔥",
        "channel": "RUN'IX",
        "length": "20:46"
      },
      {
        "videoId": "s32VNeNWZ0A",
        "title": "Semi-Marathon du Mont-Ventoux 2022",
        "channel": "JC Run 84",
        "length": "5:03"
      }
    ]
  },
  "tmb-fenetre-darpette": {
    "default": [
      {
        "videoId": "QHp4MWNjqGk",
        "title": "Hiking the Tour du Mont Blanc - Fenêtre d’Arpette the Toughest Variant | Day 10",
        "channel": "gfyadventures",
        "length": "18:26"
      },
      {
        "videoId": "1kAHU05B7a4",
        "title": "Climbing the Fenetre D'Arpette! Col de la Forclaz to Champex | The Haute Route | Ch.5",
        "channel": "Journey with Brandon",
        "length": "6:38"
      },
      {
        "videoId": "0J9PrmmJ6II",
        "title": "Haute Route - Fenetre d'Arpette",
        "channel": "Clarence Tang",
        "length": "4:44"
      }
    ],
    "running": [
      {
        "videoId": "aArnmt3fczQ",
        "title": "SwissPeaks 400 Day 5 — Fenêtre d'Arpette",
        "channel": "Raphaël - Coach trail & ultra trail",
        "length": "10:36"
      },
      {
        "videoId": "7fxvaoeAl_M",
        "title": "Variante TMB la fenêtre d'Arpette",
        "channel": "Ludovic Berrier",
        "length": "14:54"
      }
    ]
  },
  "kilimanjaro-barranco": {
    "default": [
      {
        "videoId": "jn2GFgSfgbo",
        "title": "CLIMBING THE MOST DANGEROUS SECTION ON MOUNT KILIMANJARO | THE BARANCO WALL (kilimanjaro day 4)",
        "channel": "dan and chelle",
        "length": "11:55"
      },
      {
        "videoId": "k05J8cK8-7w",
        "title": "Episode 5: Barranco Wall (Kilimanjaro 2023)",
        "channel": "Homemade Wanderlust",
        "length": "10:14"
      },
      {
        "videoId": "eIY3I8NrvBw",
        "title": "How hard is to climb Kilimanjaro Barranco wall?",
        "channel": "Kilimanjaro Brothers Climbing and Adventure Company Ltd.",
        "length": "2:02"
      }
    ]
  },
  "jebel-jais": {
    "default": [
      {
        "videoId": "im0yDgt8O6c",
        "title": "A beginners guide to hiking Jebel Jais including safety tips | United Arab Emirates",
        "channel": "Sports Travel Tom",
        "length": "8:03"
      },
      {
        "videoId": "OPzHsttg24g",
        "title": "JEBEL JAIS hike | Samar Trail Lower Segment | 4k |",
        "channel": "kage.",
        "length": "15:39"
      },
      {
        "videoId": "Y69rTjgCoTw",
        "title": "Hiking Jebel Jais: What It’s Really Like (UAE’s Highest Mountain)",
        "channel": "Sports Travel Tom",
        "length": "8:59"
      }
    ],
    "cycling": [
      {
        "videoId": "kHKMEOVMx50",
        "title": "Cycling climb to the tallest mountain of the UAE - Jebel Jais",
        "channel": "Cyclist_martin",
        "length": "10:01"
      },
      {
        "videoId": "AcVIfjXeQb4",
        "title": "Cycling in Dubai: Climbing Jebel Jais — The Toughest Mountain in the UAE!",
        "channel": "VEL NEMODEN",
        "length": "10:14"
      },
      {
        "videoId": "RR4Go691Mms",
        "title": "JEBEL JAIS (tips & info’s for firstime riders)",
        "channel": "Bike with ViNViN",
        "length": "32:09"
      }
    ]
  },
  "jebel-hafeet": {
    "default": [
      {
        "videoId": "O_FNrq9Pk2o",
        "title": "Jebel Hafeet - The Abu Dhabi Tour's Desert Mountain | GCN's Epic Climbs",
        "channel": "Global Cycling Network",
        "length": "6:29"
      },
      {
        "videoId": "1FNyG8hvdUY",
        "title": "UAE By Bike  | Episode 1: Cycling Jebel Hafeet (Al Ain, Abu Dhabi)",
        "channel": "Leah Broger",
        "length": "12:35"
      },
      {
        "videoId": "AM0-LR7ng50",
        "title": "Ferocious mountain attacks 💥 | UAE Tour 2026 Stage 6 Highlights | Jebel Hafeet",
        "channel": "Velon",
        "length": "6:53"
      }
    ]
  },
  "wadi-shawka-ridge": {
    "default": [
      {
        "videoId": "clCSD7dSVGU",
        "title": "WADI SHAWKA HIKING | Ras Al Khaimah UAE 🇦🇪",
        "channel": "kage.",
        "length": "6:13"
      },
      {
        "videoId": "ZS9w8urfMlk",
        "title": "The Shawka Dam Hiking Trail. This is an absolute beauty! 🚶‍♀️🚶‍♂️🚶‍♀️🚶‍♂️🧡🧡",
        "channel": "The English Explorer",
        "length": "40:30"
      },
      {
        "videoId": "rmi3dlAFAjM",
        "title": "Wadi Shawka Pool | Hiking Trail | Ras Al Khaimah | UAE",
        "channel": "treknomora",
        "length": "10:25"
      }
    ],
    "running": [
      {
        "videoId": "FKmVLYSQR_E",
        "title": "15km TRAIL RUN @ Wadi Shawkah Ras Al Khaimah, UAE",
        "channel": "Jacaa Media",
        "length": "2:52"
      }
    ]
  },
  "hatta-mountain-trail": {
    "default": [
      {
        "videoId": "_UY_8zvJlKE",
        "title": "How to hike to the Hatta Sign (best route from Hatta Wadi Hub) | UAE",
        "channel": "Sports Travel Tom",
        "length": "9:37"
      },
      {
        "videoId": "3KUX2cXoS7Y",
        "title": "The Hatta Sign Hike - Don't Get Lost - The Essential Guide",
        "channel": "The English Explorer",
        "length": "12:46"
      },
      {
        "videoId": "_-XPIQ-Bm70",
        "title": "Hiking in UAE: Hatta Wadi Hub - Dubai's Mountain Adventure Paradise | Ultimate Trail Guide 2024",
        "channel": "RawCuts",
        "length": "28:08"
      }
    ],
    "running": [
      {
        "videoId": "ILb042vo-EU",
        "title": "Ultra Trail Dubai. 5-7 Dec 2025 | Hatta, UAE.",
        "channel": "Ultra Trail Dubai",
        "length": "0:56"
      },
      {
        "videoId": "vyq7BduwNPI",
        "title": "Hatta Trail Run | Hatta, Dubai, U.A.E.",
        "channel": "kRicE Outdoors",
        "length": "11:40"
      },
      {
        "videoId": "OUttBoH57OM",
        "title": "Ultra Trail Dubai Vlog | Brutal Heat, Hatta Mountains + BRP Racing Highlights",
        "channel": "Blair Roden Run Coaching",
        "length": "14:04"
      }
    ]
  }
};

export function getFullClimbVideos(climbId: string, sport: Sport): YouTubeVideo[] {
  const byClimb = FULL_CLIMB_VIDEOS[climbId];
  if (!byClimb) return [];
  return byClimb[sport] ?? byClimb.default ?? [];
}
