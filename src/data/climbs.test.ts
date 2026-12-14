import { describe, expect, it } from "vitest";
import {
  LOCAL_HILLS,
  MAX_SESSION_SPREAD_KM,
  TARGET_CLIMBS,
  buildCombinedSession,
  buildSessionOptions,
  distanceKm,
  matchLocalHills,
  targetSections,
} from "./climbs";

describe("distanceKm", () => {
  it("returns 0 for identical coordinates", () => {
    expect(distanceKm([25.2, 55.27], [25.2, 55.27])).toBe(0);
  });

  it("computes approximate great-circle distance between Dubai and Jebel Jais", () => {
    const km = distanceKm([25.2048, 55.2708], [25.89112, 56.12661]);
    expect(km).toBeGreaterThan(100);
    expect(km).toBeLessThan(130);
  });
});

describe("matchLocalHills", () => {
  const cyclingTarget = TARGET_CLIMBS.find((c) => c.sports.includes("cycling")) ?? TARGET_CLIMBS[0];

  it("filters to hills matching the selected sport and sorts best first", () => {
    const matches = matchLocalHills(cyclingTarget, "cycling");
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(m.hill.sports).toContain("cycling");
      expect(m.score).toBeGreaterThanOrEqual(0);
      expect(m.score).toBeLessThanOrEqual(100);
    }
    for (let i = 1; i < matches.length; i++) {
      expect(matches[i - 1].score).toBeGreaterThanOrEqual(matches[i].score);
    }
  });

  it("populates fromHomeKm when a home location is provided", () => {
    const matches = matchLocalHills(cyclingTarget, "cycling", [25.2048, 55.2708]);
    expect(matches.some((m) => typeof m.fromHomeKm === "number" && m.fromHomeKm >= 0)).toBe(true);
  });
});

describe("targetSections", () => {
  it("splits a climb profile into contiguous stretches covering the full distance", () => {
    const target = TARGET_CLIMBS[0];
    const sections = targetSections(target);
    expect(sections.length).toBeGreaterThanOrEqual(1);
    expect(sections.length).toBeLessThanOrEqual(4);
    expect(sections[0].fromKm).toBe(0);
    expect(sections[sections.length - 1].toKm).toBeCloseTo(target.distanceKm, 0);
    for (let i = 1; i < sections.length; i++) {
      expect(sections[i].fromKm).toBeCloseTo(sections[i - 1].toKm, 1);
    }
  });
});

describe("session builders", () => {
  const target = TARGET_CLIMBS[0];

  it("buildCombinedSession creates at least one block within MAX_SESSION_SPREAD_KM", () => {
    const plan = buildCombinedSession(target, "cycling");
    expect(plan.blocks.length).toBeGreaterThan(0);
    expect(plan.totalElevationM).toBeGreaterThan(0);
    expect(plan.spreadKm).toBeLessThanOrEqual(MAX_SESSION_SPREAD_KM);
  });

  it("buildSessionOptions returns up to max distinct gradient-matched options", () => {
    const options = buildSessionOptions(target, "cycling", null, "continuous", 3);
    expect(options.length).toBeGreaterThan(0);
    expect(options.length).toBeLessThanOrEqual(3);
    expect(LOCAL_HILLS.length).toBeGreaterThan(0);
    for (const option of options) {
      expect(option.blocks.length).toBeGreaterThan(0);
    }
  });
});
