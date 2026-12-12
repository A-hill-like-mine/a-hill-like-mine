export type Sport = "cycling" | "running" | "hiking";

import { HILL_ROUTES, LINKS, TRANSFERS } from "./routes";

export interface ClimbProfile {
  id: string;
  name: string;
  location: string;
  country: string;
  sports: Sport[];
  distanceKm: number;
  elevationGainM: number;
  avgGradePct: number;
  maxGradePct: number;
  surface: string;
  orianeQuery: string;
  orianeHashtag: string;
  /** Exact caption phrases to search instead of orianeQuery */
  orianeCaptions?: string[];
  summitM?: number;
  /** Short factual description shown in the target card */
  description?: string;
  /** Foot of the climb [lat, lon], from the measured OSM route */
  start?: [number, number];
  /** Real elevation samples (meters above start) spaced evenly along the climb */
  profileMeters: number[];
}

export const TARGET_CLIMBS: ClimbProfile[] = [
  {
    id: "stelvio-prato",
    description: "The classic north side of the Passo dello Stelvio climbs from Prato allo Stelvio through 48 numbered hairpins to 2,757 m, the second-highest paved pass in the Alps. Built in the 1820s, it is a regular summit of the Giro d'Italia, and its stacked hairpins near the top are among the most photographed roads in cycling.",
    name: "Stelvio Pass (Prato)",
    location: "South Tyrol, Italian Alps",
    country: "Italy",
    sports: ["cycling"],
    distanceKm: 25.2,
    elevationGainM: 1853,
    avgGradePct: 7.3,
    maxGradePct: 11.5,
    surface: "Tarmac · 48 numbered hairpins",
    orianeQuery: "Stelvio Pass",
    orianeHashtag: "stelviopass",
    orianeCaptions: ["Stelvio Pass", "Passo dello Stelvio", "Passo Stelvio", "Stilfserjoch"],
    summitM: 2759,
    // Sampled every ~1 km from EU-DEM along the SS38 road from Prato allo Stelvio
    profileMeters: [0, 15, 67, 135, 193, 240, 317, 380, 439, 535, 580, 650, 735, 829, 908, 1004, 1078, 1182, 1266, 1352, 1428, 1525, 1603, 1689, 1779, 1853],
  },
  {
    id: "alpe-dhuez",
    description: "Starts in Le Bourg-d'Oisans and climbs to the ski resort of Alpe d'Huez through 21 numbered hairpins, each named after a stage winner. It has been a Tour de France fixture since 1952, when Fausto Coppi won the first summit finish there.",
    name: "Alpe d'Huez",
    location: "Isere, French Alps",
    country: "France",
    sports: ["cycling", "running"],
    distanceKm: 13.6,
    elevationGainM: 1106,
    avgGradePct: 8.2,
    maxGradePct: 11.1,
    surface: "Tarmac · 21 hairpins",
    orianeQuery: "Alpe d'Huez",
    orianeHashtag: "alpedhuez",
    summitM: 1826,
    // Measured: EU-DEM heights every 50 m along the D211 road (OSM route), Bourg d'Oisans junction to Alpe d'Huez; max grade = steepest km
    profileMeters: [0, 60, 159, 251, 343, 412, 493, 575, 663, 749, 833, 910, 970, 1064, 1109],
  },
  {
    id: "mont-ventoux-bedoin",
    description: "The “Giant of Provence”: the classic south side climbs from Bédoin through forest to Chalet Reynard, then crosses bare white limestone to the 1,910 m summit. Exposed to the mistral wind, it is one of the Tour de France's most feared climbs, and a memorial to Tom Simpson, who died there in 1967, stands near the top.",
    name: "Mont Ventoux (Bedoin)",
    location: "Provence",
    country: "France",
    sports: ["cycling", "running"],
    distanceKm: 21.7,
    elevationGainM: 1587,
    avgGradePct: 7.3,
    maxGradePct: 12.1,
    surface: "Tarmac · Forest to lunar summit",
    orianeQuery: "Mont Ventoux",
    orianeHashtag: "montventoux",
    summitM: 1890,
    // Measured: EU-DEM heights every 50 m along the D974 road (OSM route) from Bedoin via Chalet Reynard to the summit; max grade = steepest km
    profileMeters: [0, 24, 56, 99, 158, 214, 257, 374, 460, 566, 660, 738, 842, 929, 1023, 1100, 1126, 1193, 1273, 1330, 1406, 1491, 1580],
  },
  {
    id: "tmb-fenetre-darpette",
    description: "A high alternative stage of the Tour du Mont Blanc between Champex and Trient in Switzerland, crossing a 2,665 m notch above the Trient Glacier. The final stretch is a steep boulder field, so it is only recommended in good weather.",
    name: "Fenetre d'Arpette (TMB)",
    location: "Valais · from Relais d'Arpette, Champex",
    country: "Switzerland",
    sports: ["hiking", "running"],
    distanceKm: 4.9,
    elevationGainM: 974,
    avgGradePct: 19.9,
    maxGradePct: 38.8,
    surface: "Rocky alpine trail · Steep scree",
    orianeQuery: "Tour du Mont Blanc",
    orianeHashtag: "tourdumontblanc",
    summitM: 2619,
    // Measured: EU-DEM heights every 50 m along the OSM-mapped path from Relais d'Arpette to the col; max grade = steepest 200 m
    profileMeters: [0, 66, 148, 259, 443, 593, 739, 974],
  },
  {
    id: "kilimanjaro-barranco",
    description: "A steep rock wall on Kilimanjaro's Machame and Lemosho routes, climbed on the morning after leaving Barranco Camp at nearly 4,000 m. It is a short, hands-on scramble and the most technical part of the standard routes.",
    name: "Barranco Wall (Kilimanjaro)",
    location: "Kilimanjaro · Barranco Camp to top of the wall",
    country: "Tanzania",
    sports: ["hiking"],
    distanceKm: 1.1,
    elevationGainM: 231,
    avgGradePct: 20.1,
    maxGradePct: 33.1,
    surface: "Exposed rock scramble · High altitude",
    orianeQuery: "Barranco Wall",
    orianeHashtag: "kilimanjaro",
    summitM: 4202,
    // Measured: SRTM 30 m heights every 50 m along the OSM-mapped Barranco Wall path, Barranco Camp to top of the wall; max grade = steepest 200 m
    profileMeters: [0, 1, 47, 96, 147, 181, 211, 231],
  },
];

export const LOCAL_HILLS: ClimbProfile[] = [
  {
    id: "jebel-jais",
    name: "Jebel Jais",
    location: "Ras Al Khaimah · Jais Road up to Jais Flight",
    country: "UAE",
    sports: ["cycling", "running", "hiking"],
    start: [25.89112, 56.12661],
    distanceKm: 22.2,
    elevationGainM: 1229,
    avgGradePct: 5.4,
    maxGradePct: 9.3,
    surface: "Wide tarmac · Steady switchbacks",
    orianeQuery: "Jebel Jais",
    orianeHashtag: "jebeljais",
    summitM: 1492,
    // Measured: SRTM 30 m heights every 50 m along Jais Road (OSM route), from where the steady climb starts (302 m) to Jais Flight; max grade = steepest km
    profileMeters: [0, 25, 108, 114, 170, 229, 280, 321, 371, 426, 483, 539, 614, 667, 725, 782, 839, 890, 950, 1017, 1087, 1138, 1190],
  },
  {
    id: "jebel-hafeet",
    name: "Jebel Hafeet",
    location: "Al Ain",
    country: "UAE",
    sports: ["cycling", "running"],
    start: [24.10234, 55.74947],
    distanceKm: 12.5,
    elevationGainM: 842,
    avgGradePct: 6.6,
    maxGradePct: 10.5,
    surface: "Tarmac · Punchy ramps",
    orianeQuery: "Jebel Hafeet",
    orianeHashtag: "jebelhafeet",
    summitM: 1109,
    // Measured: SRTM 30 m heights every 50 m along the Jebel Hafeet road (OSM route), Green Mubazzarah to the summit car park; max grade = steepest km
    profileMeters: [0, 15, 68, 155, 226, 318, 405, 497, 581, 665, 705, 736, 827],
  },
  {
    id: "wadi-shawka-ridge",
    name: "Wadi Shawka Staircase & Ridge",
    location: "Ras Al Khaimah · from Wadi Shawka Dam",
    country: "UAE",
    sports: ["hiking", "running"],
    start: [25.10565, 56.04254],
    distanceKm: 2.8,
    elevationGainM: 248,
    avgGradePct: 6.0,
    maxGradePct: 32.1,
    surface: "Stone steps & rocky Hajar ridge",
    orianeQuery: "Wadi Shawka",
    orianeHashtag: "wadishawka",
    summitM: 474,
    // Measured: SRTM 30 m heights every 50 m along OSM-mapped steps and paths from Wadi Shawka Dam to the ridge high point; max grade = steepest 200 m
    profileMeters: [0, 96, 137, 127, 133, 97, 153, 168],
  },
  {
    id: "hatta-mountain-trail",
    name: "Hatta Wadi Hub Hill Trail",
    location: "Hatta, Dubai · from Hatta Wadi Hub",
    country: "UAE",
    sports: ["hiking", "running"],
    start: [24.81411, 56.15996],
    distanceKm: 3.1,
    elevationGainM: 332,
    avgGradePct: 10.6,
    maxGradePct: 34.4,
    surface: "Mapped tracks & rocky paths · Hajar foothills",
    orianeQuery: "Hatta hike",
    orianeHashtag: "hattahiking",
    summitM: 605,
    // Measured: SRTM 30 m heights every 50 m along OSM-mapped tracks and paths from Hatta Wadi Hub to the hill high point; max grade = steepest 200 m
    profileMeters: [0, 6, 27, 42, 75, 171, 235, 335],
  },
  {
    id: "al-suhub",
    name: "Al Suhub Climb",
    location: "Khor Fakkan, Sharjah · to Al Suhub Rest Area",
    country: "UAE",
    sports: ["cycling", "running"],
    start: [25.35731, 56.33768],
    distanceKm: 8.7,
    elevationGainM: 624,
    avgGradePct: 6.4,
    maxGradePct: 11.7,
    surface: "Tarmac · Mountain road to a viewpoint",
    orianeQuery: "Al Suhub",
    orianeHashtag: "khorfakkan",
    orianeCaptions: ["Al Suhub", "Khorfakkan"],
    summitM: 570,
    // Measured: SRTM 30 m heights every 50 m along the OSM road from Khor Fakkan to Al Suhub Rest Area; max grade = steepest km
    profileMeters: [0, 54, 21, 48, 146, 222, 291, 385, 487, 553],
  },
  {
    id: "yafnah-road",
    name: "Al Yafnah Road",
    location: "Ras Al Khaimah · towards Jabal Yanas",
    country: "UAE",
    sports: ["cycling", "running"],
    start: [25.70501, 56.06608],
    distanceKm: 12.3,
    elevationGainM: 895,
    avgGradePct: 6.0,
    maxGradePct: 14.6,
    surface: "Mountain road, partly gravel · check before riding",
    orianeQuery: "Yafnah",
    orianeHashtag: "rasalkhaimah",
    orianeCaptions: ["Yafnah", "Jabal Yanas", "Jebel Yanas"],
    summitM: 856,
    // Measured: SRTM 30 m heights every 50 m along OSM-mapped Al Yafnah Road up to the start of Jabal Yanas Road; max grade = steepest km
    profileMeters: [0, 65, 116, 181, 208, 300, 340, 413, 510, 587, 677, 635, 739],
  },
  {
    id: "wadi-naqab",
    name: "Wadi Naqab Hiking Trail",
    location: "Ras Al Khaimah · Wadi Naqab",
    country: "UAE",
    sports: ["hiking", "running"],
    start: [25.72115, 56.12478],
    distanceKm: 2.4,
    elevationGainM: 240,
    avgGradePct: 10.1,
    maxGradePct: 33.2,
    surface: "Rocky wadi path",
    orianeQuery: "Wadi Naqab",
    orianeHashtag: "wadinaqab",
    summitM: 490,
    // Measured: SRTM 30 m heights every 50 m along the OSM-mapped Wadi Naqab Hiking Trail; max grade = steepest 200 m
    profileMeters: [0, 25, 45, 127, 129, 130, 171, 242],
  },
  {
    id: "shairi-trail",
    name: "Shairi Hiking Trail",
    location: "Ras Al Khaimah · above Wadi Naqab",
    country: "UAE",
    sports: ["hiking"],
    start: [25.71411, 56.11497],
    distanceKm: 2.5,
    elevationGainM: 550,
    avgGradePct: 21.8,
    maxGradePct: 40.6,
    surface: "Steep mountain path",
    orianeQuery: "Shairi",
    orianeHashtag: "wadinaqab",
    orianeCaptions: ["Shairi", "Wadi Naqab"],
    summitM: 775,
    // Measured: SRTM 30 m heights every 50 m along the OSM-mapped Shairi Hiking Trail to its high point; max grade = steepest 200 m
    profileMeters: [0, 13, 62, 101, 227, 349, 442, 550],
  },
  {
    id: "fossil-rock",
    name: "Fossil Rock",
    location: "Mleiha, Sharjah · sand track to the rock",
    country: "UAE",
    sports: ["hiking", "running"],
    start: [25.14214, 55.85153],
    distanceKm: 2.4,
    elevationGainM: 154,
    avgGradePct: 6.6,
    maxGradePct: 14.8,
    surface: "Sand track & desert rock",
    orianeQuery: "Fossil Rock",
    orianeHashtag: "fossilrock",
    summitM: 287,
    // Measured: SRTM 30 m heights every 50 m along the OSM-mapped Fossil Rock sand track; max grade = steepest 200 m
    profileMeters: [0, 17, 19, 28, 50, 92, 119, 155],
  },
];

export type LatLon = [number, number];

export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLon = (b[1] - a[1]) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** Hills further apart than this can't be combined into one session */
export const MAX_SESSION_SPREAD_KM = 40;

export interface MatchResult {
  hill: ClimbProfile;
  score: number;
  summary: string;
  fromHomeKm?: number;
}

export function matchLocalHills(target: ClimbProfile, sport: Sport, home?: LatLon | null): MatchResult[] {
  const candidates = LOCAL_HILLS.filter((h) => h.sports.includes(sport));
  const pool = candidates.length > 0 ? candidates : LOCAL_HILLS;

  const results = pool.map((hill) => {
    const gainRatio = Math.min(hill.elevationGainM, target.elevationGainM) /
      Math.max(hill.elevationGainM, target.elevationGainM);
    const gradeRatio = Math.min(hill.avgGradePct, target.avgGradePct) /
      Math.max(hill.avgGradePct, target.avgGradePct);
    const distRatio = Math.min(hill.distanceKm, target.distanceKm) /
      Math.max(hill.distanceKm, target.distanceKm);

    const score = Math.round((gainRatio * 0.45 + gradeRatio * 0.4 + distRatio * 0.15) * 100);
    const gradeDiff = +(hill.avgGradePct - target.avgGradePct).toFixed(1);
    const summary =
      Math.abs(gradeDiff) <= 1.2
        ? "Similar average gradient"
        : gradeDiff < 0
          ? `${Math.abs(gradeDiff)}% gentler than target`
          : `${gradeDiff}% steeper than target`;
    const fromHomeKm = home && hill.start ? Math.round(distanceKm(home, hill.start)) : undefined;

    return { hill, score, summary, fromHomeKm };
  });

  // With a home location, rank by shape match (70%) and closeness (30%, zero beyond 150 km)
  const rank = (m: MatchResult) =>
    m.fromHomeKm === undefined ? m.score : m.score * 0.7 + Math.max(0, 1 - m.fromHomeKm / 150) * 30;
  return results.sort((a, b) => rank(b) - rank(a));
}

export interface SessionBlock {
  label: string;
  hill: ClimbProfile;
  repeats: number;
  /** Shown instead of "N× hill" for partial climbs */
  title: string;
  elevationGainM: number;
  distanceKm: number;
  purpose: string;
  /** Part of the hill used, in km from its start (gradient sessions) */
  fromKm?: number;
  toKm?: number;
  gradePct?: number;
  /** Target section this block stands in for */
  match?: TargetSection;
}

export interface TargetSection {
  fromKm: number;
  toKm: number;
  gainM: number;
  gradePct: number;
}

export type TravelMode = "continuous" | "drive";

export interface TrainingSessionPlan {
  target: ClimbProfile;
  blocks: SessionBlock[];
  totalElevationM: number;
  totalDistanceKm: number;
  coveragePct: number;
  /** Furthest distance between two hills in the session (0 = one hill) */
  spreadKm: number;
  mode?: TravelMode;
  sections?: TargetSection[];
  /** Average gap between target and UAE gradients, in percentage points */
  gradeGapPct?: number;
}

function fullBlock(label: string, hill: ClimbProfile, repeats: number, purpose: string): SessionBlock {
  return {
    label,
    hill,
    repeats,
    title: `${repeats}× ${hill.name}`,
    elevationGainM: repeats * hill.elevationGainM,
    distanceKm: +(repeats * hill.distanceKm).toFixed(1),
    purpose,
  };
}

/** Shortest top section of a hill that gives at least `gainM` of climbing, from its measured profile */
function topSection(hill: ClimbProfile, gainM: number): { distanceKm: number; gainM: number } {
  const p = hill.profileMeters;
  const step = hill.distanceKm / (p.length - 1);
  const top = p[p.length - 1];
  let i = p.length - 2;
  while (i > 0 && top - p[i] < gainM) i--;
  return { distanceKm: +((p.length - 1 - i) * step).toFixed(1), gainM: Math.round(top - p[i]) };
}

export function buildCombinedSession(
  target: ClimbProfile,
  sport: Sport,
  home?: LatLon | null,
  anchorId?: string
): TrainingSessionPlan {
  const ranked = matchLocalHills(target, sport, home);
  const anchor = ranked.find((m) => m.hill.id === anchorId)?.hill ?? ranked[0].hill;
  let repeats = Math.max(1, Math.floor(target.elevationGainM / anchor.elevationGainM));
  // A "top section" that is nearly the whole hill is just another full climb
  if (target.elevationGainM - repeats * anchor.elevationGainM > anchor.elevationGainM * 0.85) repeats++;
  const blocks: SessionBlock[] = [
    fullBlock(
      "Block 1 · Main climb",
      anchor,
      repeats,
      `Closest match to ${target.name}: ${anchor.distanceKm} km at ${anchor.avgGradePct}%`
    ),
  ];
  let spreadKm = 0;

  const remainingGain = target.elevationGainM - blocks[0].elevationGainM;
  if (remainingGain > target.elevationGainM * 0.1) {
    // Only combine hills close enough to ride/drive between in one session; pick the one that best fills the gap
    const nearby = ranked
      .map((m) => m.hill)
      .filter(
        (h) =>
          h.id !== anchor.id &&
          h.start &&
          anchor.start &&
          distanceKm(h.start, anchor.start) <= MAX_SESSION_SPREAD_KM
      )
      .map((h) => {
        const topUp = Math.max(1, Math.round(remainingGain / h.elevationGainM));
        return { h, topUp, err: Math.abs(topUp * h.elevationGainM - remainingGain) / remainingGain };
      })
      .sort((a, b) => a.err - b.err);
    const best = nearby[0];
    if (best && best.h.start && anchor.start) {
      const partner = best.h;
      spreadKm = Math.round(distanceKm(partner.start!, anchor.start));
      const section = topSection(partner, remainingGain);
      if (best.err <= 0.5 || section.distanceKm >= partner.distanceKm * 0.95) {
        blocks.push(
          fullBlock(
            "Block 2 · Nearby top-up",
            partner,
            best.topUp,
            `${spreadKm} km from ${anchor.name}; covers the last ${remainingGain} m`
          )
        );
      } else {
        blocks.push({
          label: "Block 2 · Nearby top-up",
          hill: partner,
          repeats: 1,
          title: `Top ${section.distanceKm} km of ${partner.name}`,
          elevationGainM: section.gainM,
          distanceKm: section.distanceKm,
          purpose: `${spreadKm} km from ${anchor.name}; climb just the top part to cover the last ${remainingGain} m`,
        });
      }
    } else {
      // No other hill nearby: go back down and climb the top part of the same hill again
      const section = topSection(anchor, remainingGain);
      blocks.push({
        label: "Block 2 · Top-section repeat",
        hill: anchor,
        repeats: 1,
        title: `Top ${section.distanceKm} km of ${anchor.name}`,
        elevationGainM: section.gainM,
        distanceKm: section.distanceKm,
        purpose: `No other hill within ${MAX_SESSION_SPREAD_KM} km, so descend ${section.distanceKm} km and climb it again`,
      });
    }
  }

  const totalElevationM = blocks.reduce((sum, b) => sum + b.elevationGainM, 0);
  return {
    target,
    blocks,
    totalElevationM,
    totalDistanceKm: +blocks.reduce((sum, b) => sum + b.distanceKm, 0).toFixed(1),
    coveragePct: Math.min(100, Math.round((totalElevationM / target.elevationGainM) * 100)),
    spreadKm,
  };
}

/** Split a climb into 2–4 stretches of similar gradient */
export function targetSections(target: ClimbProfile): TargetSection[] {
  const p = target.profileMeters;
  const step = target.distanceKm / (p.length - 1);
  let secs: TargetSection[] = p.slice(1).map((m, i) => ({
    fromKm: i * step,
    toKm: (i + 1) * step,
    gainM: m - p[i],
    gradePct: 0,
  }));
  const grade = (x: TargetSection) => (x.gainM / ((x.toKm - x.fromKm) * 1000)) * 100;
  const merge = (i: number) => {
    const a = secs[i];
    const b = secs[i + 1];
    secs.splice(i, 2, { fromKm: a.fromKm, toKm: b.toKm, gainM: a.gainM + b.gainM, gradePct: 0 });
  };
  const maxSecs = target.distanceKm < 2 ? 2 : Math.min(4, Math.max(2, Math.round(target.distanceKm / 4)));
  const minLen = Math.max(step * 1.5, target.distanceKm * 0.15);
  while (secs.length > 1) {
    const short = secs.findIndex((x) => x.toKm - x.fromKm < minLen - 1e-6);
    if (secs.length <= maxSecs && short < 0) break;
    let best = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < secs.length - 1; i++) {
      const diff =
        Math.abs(grade(secs[i]) - grade(secs[i + 1])) - (i === short || i + 1 === short ? 1000 : 0);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    }
    merge(best);
  }
  // Neighbouring stretches within 0.7 points of gradient feel the same: treat them as one
  for (let i = 0; i < secs.length - 1; ) {
    if (Math.abs(grade(secs[i]) - grade(secs[i + 1])) < 0.7) merge(i);
    else i++;
  }
  return secs.map((x) => ({
    fromKm: +x.fromKm.toFixed(1),
    toKm: +x.toKm.toFixed(1),
    gainM: Math.round(x.gainM),
    gradePct: +grade(x).toFixed(1),
  }));
}

interface ClimbSegment {
  hill: ClimbProfile;
  fromKm: number;
  toKm: number;
  gainM: number;
  gradePct: number;
}

/** Every steady uphill stretch of a hill (no big dips, ends near its high point) */
function hillSegments(hill: ClimbProfile): ClimbSegment[] {
  const route = HILL_ROUTES[hill.id];
  if (!route) return [];
  const { km, elev } = route;
  const out: ClimbSegment[] = [];
  for (let i = 0; i < km.length; i++) {
    let lo = elev[i];
    let hi = elev[i];
    for (let j = i + 1; j < km.length; j++) {
      lo = Math.min(lo, elev[j]);
      hi = Math.max(hi, elev[j]);
      const len = km[j] - km[i];
      const gain = elev[j] - elev[i];
      if (len < 0.4 || gain < 20) continue;
      if (lo < elev[i] - 15 || hi > elev[j] + 15) continue;
      out.push({ hill, fromKm: km[i], toKm: km[j], gainM: gain, gradePct: (gain / (len * 1000)) * 100 });
    }
  }
  return out;
}

const LINK_LIMIT_KM: Record<Sport, number> = { cycling: 20, running: 5, hiking: 3 };

/** Ride/run/walk or drive between two hill starts, if it fits the travel mode */
export function hillLink(fromId: string, toId: string, sport: Sport, mode: TravelMode) {
  if (fromId === toId) return { km: 0, min: 0, path: [] as [number, number][] };
  if (mode === "drive") return TRANSFERS[`${fromId}>${toId}`] ?? null;
  const link = LINKS[sport === "cycling" ? "bike" : "foot"][`${fromId}>${toId}`];
  return link && link.km <= LINK_LIMIT_KM[sport] ? link : null;
}

function gradientSession(
  target: ClimbProfile,
  sport: Sport,
  anchor: ClimbProfile,
  pool: ClimbProfile[],
  mode: TravelMode
): TrainingSessionPlan & { cost: number } {
  // Hills reachable from the anchor (and from each other) under the travel mode
  const group = [anchor];
  for (const h of pool) {
    if (h.id !== anchor.id && group.every((g) => hillLink(g.id, h.id, sport, mode) && hillLink(h.id, g.id, sport, mode)))
      group.push(h);
  }
  const segments = group.flatMap(hillSegments);
  const sections = targetSections(target);
  const blocks: SessionBlock[] = [];
  let cost = 0;
  let gap = 0;
  sections.forEach((sec, k) => {
    const secLen = sec.toKm - sec.fromKm;
    let best: { seg: ClimbSegment; reps: number; c: number } | null = null;
    for (const seg of segments) {
      const reps = Math.min(6, Math.max(1, Math.round(sec.gainM / seg.gainM)));
      const c =
        (Math.abs(seg.gradePct - sec.gradePct) / Math.max(3, sec.gradePct)) * 2 +
        Math.abs(Math.log((reps * seg.gainM) / Math.max(1, sec.gainM))) +
        (reps - 1) * 0.08 +
        (seg.toKm - seg.fromKm > secLen * 1.25 ? 0.5 : 0) +
        (seg.hill.id === anchor.id ? 0 : 0.05);
      if (!best || c < best.c) best = { seg, reps, c };
    }
    if (!best) return;
    cost += best.c;
    const { seg, reps } = best;
    gap += Math.abs(seg.gradePct - sec.gradePct);
    const from = +seg.fromKm.toFixed(1);
    const to = +seg.toKm.toFixed(1);
    const len = +(to - from).toFixed(1);
    const whole = from <= 0.2 && to >= seg.hill.distanceKm - 0.3;
    const name = whole ? seg.hill.name : `${seg.hill.name} km ${from}–${to}`;
    const prev = blocks[blocks.length - 1];
    if (prev && prev.hill.id === seg.hill.id && prev.fromKm === from && prev.toKm === to) {
      prev.repeats += reps;
      prev.title = `${prev.repeats}× ${name}`;
      prev.elevationGainM = Math.round(prev.repeats * seg.gainM);
      prev.distanceKm = +(prev.repeats * len).toFixed(1);
      prev.match = { ...prev.match!, toKm: sec.toKm, gainM: prev.match!.gainM + sec.gainM };
      prev.match.gradePct = +((prev.match.gainM / ((prev.match.toKm - prev.match.fromKm) * 1000)) * 100).toFixed(1);
      return;
    }
    blocks.push({
      label: `Section ${k + 1}`,
      hill: seg.hill,
      repeats: reps,
      title: `${reps > 1 ? `${reps}× ` : ""}${name}`,
      elevationGainM: Math.round(reps * seg.gainM),
      distanceKm: +(reps * len).toFixed(1),
      purpose: `${len} km at ${seg.gradePct.toFixed(1)}%`,
      fromKm: from,
      toKm: to,
      gradePct: +seg.gradePct.toFixed(1),
      match: sec,
    });
  });
  blocks.forEach((b, i) => (b.label = `Section ${i + 1}`));
  let spreadKm = 0;
  for (let i = 1; i < blocks.length; i++) {
    const l = hillLink(blocks[i - 1].hill.id, blocks[i].hill.id, sport, mode);
    if (l) spreadKm = Math.max(spreadKm, l.km);
  }
  const totalElevationM = blocks.reduce((sum, b) => sum + b.elevationGainM, 0);
  return {
    target,
    blocks,
    totalElevationM,
    totalDistanceKm: +blocks.reduce((sum, b) => sum + b.distanceKm, 0).toFixed(1),
    coveragePct: Math.min(100, Math.round((totalElevationM / target.elevationGainM) * 100)),
    spreadKm: Math.round(spreadKm),
    mode,
    sections,
    gradeGapPct: +(gap / Math.max(1, sections.length)).toFixed(1),
    cost: cost / Math.max(1, sections.length),
  };
}

/** Up to `max` sessions that copy the target's changing gradient, each built around a different home hill */
export function buildSessionOptions(
  target: ClimbProfile,
  sport: Sport,
  home?: LatLon | null,
  mode: TravelMode = "continuous",
  max = 3
): TrainingSessionPlan[] {
  const ranked = matchLocalHills(target, sport, home).map((m) => m.hill);
  const seen = new Set<string>();
  const options: (TrainingSessionPlan & { cost: number })[] = [];
  for (const anchor of ranked) {
    const plan = gradientSession(target, sport, anchor, ranked, mode);
    if (!plan.blocks.length) continue;
    const key = plan.blocks.map((b) => `${b.hill.id}:${b.fromKm}-${b.toKm}x${b.repeats}`).join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(plan);
  }
  // Best gradient match first; with a home location, nearby options get a head start
  const away = (p: TrainingSessionPlan) =>
    home && p.blocks[0].hill.start ? distanceKm(home, p.blocks[0].hill.start) : 0;
  options.sort((a, b) => a.cost + away(a) / 300 - (b.cost + away(b) / 300));
  return options.slice(0, max);
}
