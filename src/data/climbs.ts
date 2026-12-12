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
    distanceKm: 13.8,
    elevationGainM: 1120,
    avgGradePct: 8.1,
    maxGradePct: 13.0,
    surface: "Tarmac · 21 hairpins",
    orianeQuery: "Alpe d'Huez",
    orianeHashtag: "alpedhuez",
    profileMeters: [0, 115, 220, 315, 425, 535, 625, 730, 845, 960, 1065, 1120],
  },
  {
    id: "mont-ventoux-bedoin",
    name: "Mont Ventoux (Bedoin)",
    location: "Provence",
    country: "France",
    sports: ["cycling", "running"],
    distanceKm: 21.5,
    elevationGainM: 1610,
    avgGradePct: 7.5,
    maxGradePct: 12.0,
    surface: "Tarmac · Forest to lunar summit",
    orianeQuery: "Mont Ventoux",
    orianeHashtag: "montventoux",
    profileMeters: [0, 95, 195, 340, 510, 695, 885, 1065, 1230, 1370, 1495, 1610],
  },
  {
    id: "tmb-fenetre-darpette",
    name: "Fenetre d'Arpette (TMB)",
    location: "Valais, Tour du Mont Blanc",
    country: "Switzerland",
    sports: ["hiking", "running"],
    distanceKm: 8.4,
    elevationGainM: 1190,
    avgGradePct: 14.2,
    maxGradePct: 24.0,
    surface: "Rocky alpine trail · Steep scree",
    orianeQuery: "Tour du Mont Blanc",
    orianeHashtag: "tourdumontblanc",
    profileMeters: [0, 85, 190, 310, 445, 590, 745, 910, 1065, 1190],
  },
  {
    id: "kilimanjaro-barranco",
    name: "Barranco Wall (Kilimanjaro)",
    location: "Kilimanjaro National Park",
    country: "Tanzania",
    sports: ["hiking"],
    distanceKm: 5.2,
    elevationGainM: 680,
    avgGradePct: 13.1,
    maxGradePct: 28.0,
    surface: "Exposed rock scramble · High altitude",
    orianeQuery: "Barranco Wall",
    orianeHashtag: "kilimanjaro",
    profileMeters: [0, 55, 130, 245, 385, 510, 605, 680],
  },
];

export const LOCAL_HILLS: ClimbProfile[] = [
  {
    id: "jebel-jais",
    name: "Jebel Jais",
    location: "Ras Al Khaimah",
    country: "UAE",
    sports: ["cycling", "running", "hiking"],
    distanceKm: 20.5,
    elevationGainM: 1090,
    avgGradePct: 5.3,
    maxGradePct: 9.0,
    surface: "Wide tarmac · Steady switchbacks",
    orianeQuery: "Jebel Jais",
    orianeHashtag: "jebeljais",
    profileMeters: [0, 85, 175, 275, 385, 490, 600, 710, 815, 920, 1015, 1090],
  },
  {
    id: "jebel-hafeet",
    name: "Jebel Hafeet",
    location: "Al Ain",
    country: "UAE",
    sports: ["cycling", "running"],
    distanceKm: 10.8,
    elevationGainM: 760,
    avgGradePct: 7.0,
    maxGradePct: 11.0,
    surface: "Tarmac · Punchy ramps",
    orianeQuery: "Jebel Hafeet",
    orianeHashtag: "jebelhafeet",
    profileMeters: [0, 65, 145, 235, 330, 420, 520, 615, 695, 760],
  },
  {
    id: "wadi-shawka-ridge",
    name: "Wadi Shawka Staircase & Ridge",
    location: "Ras Al Khaimah",
    country: "UAE",
    sports: ["hiking", "running"],
    distanceKm: 4.6,
    elevationGainM: 390,
    avgGradePct: 8.5,
    maxGradePct: 19.0,
    surface: "Stone steps & rocky Hajar ridge",
    orianeQuery: "Wadi Shawka",
    orianeHashtag: "wadishawka",
    profileMeters: [0, 45, 110, 180, 245, 310, 355, 390],
  },
  {
    id: "hatta-mountain-trail",
    name: "Hatta Mountain Summit Trail",
    location: "Hatta, Dubai",
    country: "UAE",
    sports: ["hiking", "running"],
    distanceKm: 6.2,
    elevationGainM: 440,
    avgGradePct: 7.1,
    maxGradePct: 16.0,
    surface: "Gravel & singletrack · Rolling climbs",
    orianeQuery: "Hatta hike",
    orianeHashtag: "hattahiking",
    profileMeters: [0, 40, 95, 155, 225, 290, 365, 440],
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
    const repeats = Math.max(1, Math.round(target.elevationGainM / steepest.elevationGainM));
    const totalElevationM = repeats * steepest.elevationGainM;
    const totalDistanceKm = +(repeats * steepest.distanceKm).toFixed(1);
    return {
      target,
      blocks: [
        {
          label: "Main climb repeats",
          hill: steepest,
          repeats,
          elevationGainM: totalElevationM,
          distanceKm: totalDistanceKm,
          purpose: `Matches ${target.name} climbing load on the closest available local grade`,
        },
      ],
      totalElevationM,
      totalDistanceKm,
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
