export type Sport = "cycling" | "running" | "hiking";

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
  /** Foot of the climb [lat, lon], from the measured OSM route */
  start?: [number, number];
  /** Real elevation samples (meters above start) spaced evenly along the climb */
  profileMeters: number[];
}

export const TARGET_CLIMBS: ClimbProfile[] = [
  {
    id: "stelvio-prato",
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
    location: "Ras Al Khaimah",
    country: "UAE",
    sports: ["cycling", "running", "hiking"],
    start: [25.80003, 56.00006],
    distanceKm: 19.0,
    elevationGainM: 1330,
    avgGradePct: 6.7,
    maxGradePct: 15.0,
    surface: "Wide tarmac · Steady switchbacks",
    orianeQuery: "Jebel Jais",
    orianeHashtag: "jebeljais",
    summitM: 1620,
    // Measured: SRTM 30 m heights every 50 m along the Jebel Jais road (OSM route), foot of the climb to the top of the road; max grade = steepest km
    profileMeters: [0, 11, 70, 188, 304, 435, 553, 623, 690, 708, 777, 820, 823, 815, 931, 1038, 1066, 1073, 1141, 1264],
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

  // With a home location, rank by shape match (70%) and closeness (30%, zero beyond 300 km)
  const rank = (m: MatchResult) =>
    m.fromHomeKm === undefined ? m.score : m.score * 0.7 + Math.max(0, 1 - m.fromHomeKm / 300) * 30;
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
}

export interface TrainingSessionPlan {
  target: ClimbProfile;
  blocks: SessionBlock[];
  totalElevationM: number;
  totalDistanceKm: number;
  coveragePct: number;
  /** Furthest distance between two hills in the session (0 = one hill) */
  spreadKm: number;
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
  home?: LatLon | null
): TrainingSessionPlan {
  const ranked = matchLocalHills(target, sport, home);
  const anchor = ranked[0].hill;
  const repeats = Math.max(1, Math.floor(target.elevationGainM / anchor.elevationGainM));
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
    // Only combine hills close enough to ride/drive between in one session
    const partner = ranked.find(
      (m) =>
        m.hill.id !== anchor.id &&
        m.hill.start &&
        anchor.start &&
        distanceKm(m.hill.start, anchor.start) <= MAX_SESSION_SPREAD_KM
    )?.hill;
    if (partner && partner.start && anchor.start) {
      const topUp = Math.max(1, Math.round(remainingGain / partner.elevationGainM));
      spreadKm = Math.round(distanceKm(partner.start, anchor.start));
      blocks.push(
        fullBlock(
          "Block 2 · Nearby top-up",
          partner,
          topUp,
          `${spreadKm} km from ${anchor.name}; covers the last ${remainingGain} m`
        )
      );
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
