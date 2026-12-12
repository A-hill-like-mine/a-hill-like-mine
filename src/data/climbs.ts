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

export interface MatchResult {
  hill: ClimbProfile;
  score: number;
  summary: string;
}

export function matchLocalHills(target: ClimbProfile, sport: Sport): MatchResult[] {
  const candidates = LOCAL_HILLS.filter((h) => h.sports.includes(sport));
  const pool = candidates.length > 0 ? candidates : LOCAL_HILLS;

  return pool
    .map((hill) => {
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

      return { hill, score, summary };
    })
    .sort((a, b) => b.score - a.score);
}

export interface SessionBlock {
  label: string;
  hill: ClimbProfile;
  repeats: number;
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
}

export function buildCombinedSession(target: ClimbProfile, sport: Sport): TrainingSessionPlan {
  const ranked = matchLocalHills(target, sport);
  const steepest = [...ranked].sort((a, b) => b.hill.avgGradePct - a.hill.avgGradePct)[0].hill;
  const longest = [...ranked].sort((a, b) => b.hill.distanceKm - a.hill.distanceKm)[0].hill;

  if (steepest.id === longest.id) {
    const repeats = Math.max(1, Math.floor(target.elevationGainM / steepest.elevationGainM));
    const mainGain = repeats * steepest.elevationGainM;
    const blocks: SessionBlock[] = [
      {
        label: "Block 1 · Main climb repeats",
        hill: steepest,
        repeats,
        elevationGainM: mainGain,
        distanceKm: +(repeats * steepest.distanceKm).toFixed(1),
        purpose: `Matches ${target.name} climbing load on the closest available local grade`,
      },
    ];
    // One hill can't cover the target alone: top up with the next best-matching hill
    const remainingGain = target.elevationGainM - mainGain;
    const second = ranked.find((m) => m.hill.id !== steepest.id)?.hill;
    if (second && remainingGain > target.elevationGainM * 0.1) {
      const topUp = Math.max(1, Math.round(remainingGain / second.elevationGainM));
      blocks.push({
        label: "Block 2 · Top-up climb",
        hill: second,
        repeats: topUp,
        elevationGainM: topUp * second.elevationGainM,
        distanceKm: +(topUp * second.distanceKm).toFixed(1),
        purpose: `Covers the last ${remainingGain} m of ${target.name} (${second.distanceKm} km at ${second.avgGradePct}%)`,
      });
    }
    const totalElevationM = blocks.reduce((sum, b) => sum + b.elevationGainM, 0);
    return {
      target,
      blocks,
      totalElevationM,
      totalDistanceKm: +blocks.reduce((sum, b) => sum + b.distanceKm, 0).toFixed(1),
      coveragePct: Math.min(100, Math.round((totalElevationM / target.elevationGainM) * 100)),
    };
  }

  const steepRepeats = Math.max(
    1,
    Math.min(4, Math.round((target.elevationGainM * 0.6) / steepest.elevationGainM))
  );
  const steepGain = steepRepeats * steepest.elevationGainM;
  const remainingGain = Math.max(0, target.elevationGainM - steepGain);
  const finishRepeats = remainingGain > 0 ? Math.max(1, Math.round(remainingGain / longest.elevationGainM)) : 0;

  const blocks: SessionBlock[] = [
    {
      label: "Block 1 · Steep gradient repeats",
      hill: steepest,
      repeats: steepRepeats,
      elevationGainM: steepGain,
      distanceKm: +(steepRepeats * steepest.distanceKm).toFixed(1),
      purpose: `Builds leg strength at ${steepest.avgGradePct}% avg (max ${steepest.maxGradePct}%)`,
    },
  ];

  if (finishRepeats > 0) {
    blocks.push({
      label: "Block 2 · Longer steady finish",
      hill: longest,
      repeats: finishRepeats,
      elevationGainM: finishRepeats * longest.elevationGainM,
      distanceKm: +(finishRepeats * longest.distanceKm).toFixed(1),
      purpose: `Adds sustained climbing volume on fatigued legs (${longest.distanceKm} km at ${longest.avgGradePct}%)`,
    });
  }

  const totalElevationM = blocks.reduce((sum, b) => sum + b.elevationGainM, 0);
  const totalDistanceKm = +blocks.reduce((sum, b) => sum + b.distanceKm, 0).toFixed(1);

  return {
    target,
    blocks,
    totalElevationM,
    totalDistanceKm,
    coveragePct: Math.min(100, Math.round((totalElevationM / target.elevationGainM) * 100)),
  };
}
