import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink } from "lucide-react";
import { hillLink, type SessionBlock, type Sport, type TrainingSessionPlan } from "../data/climbs";
import { HILL_ROUTES, type HillRoute } from "../data/routes";

type LatLng = [number, number];

function pointAtKm(route: HillRoute, km: number): LatLng {
  const { path, km: dist } = route;
  if (km <= 0) return path[0];
  for (let i = 1; i < path.length; i++) {
    if (dist[i] >= km) {
      const f = (km - dist[i - 1]) / Math.max(1e-6, dist[i] - dist[i - 1]);
      return [
        path[i - 1][0] + f * (path[i][0] - path[i - 1][0]),
        path[i - 1][1] + f * (path[i][1] - path[i - 1][1]),
      ];
    }
  }
  return path[path.length - 1];
}

function pathBetween(route: HillRoute, from: number, to: number): LatLng[] {
  const out: LatLng[] = [pointAtKm(route, from)];
  route.path.forEach((p, i) => {
    if (route.km[i] > from && route.km[i] < to) out.push(p);
  });
  out.push(pointAtKm(route, to));
  return out;
}

const range = (b: SessionBlock): [number, number] => [b.fromKm ?? 0, b.toKm ?? b.hill.distanceKm];
const fmtKm = (km: number) => `${+km.toFixed(1)} km`;
const mapsLink = ([lat, lon]: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

const WORDS: Record<Sport, { go: string; going: string; down: string; link: string }> = {
  cycling: { go: "Ride", going: "ride", down: "roll back down", link: "Ride" },
  running: { go: "Run", going: "run", down: "jog back down", link: "Jog" },
  hiking: { go: "Hike", going: "walk", down: "walk back down", link: "Walk" },
};

interface Step {
  pin?: number;
  kind: "climb" | "travel";
  title: string;
  text: string;
  match?: string;
  link?: LatLng;
}

function buildSteps(plan: TrainingSessionPlan, sport: Sport): { steps: Step[]; pins: LatLng[] } {
  const w = WORDS[sport];
  const mode = plan.mode ?? "drive";
  const steps: Step[] = [];
  const pins: LatLng[] = [];
  plan.blocks.forEach((block, i) => {
    const route = HILL_ROUTES[block.hill.id];
    const [from, to] = range(block);
    const len = to - from;
    const start = route ? pointAtKm(route, from) : block.hill.start ?? null;
    if (start) pins.push(start);
    const pin = start ? pins.length : undefined;
    const prev = plan.blocks[i - 1];

    if (prev && prev.hill.id !== block.hill.id) {
      const t = hillLink(prev.hill.id, block.hill.id, sport, mode);
      const onUp = from > 0.2 ? `, then ${mode === "drive" ? "drive" : w.going} on up to the ${fmtKm(from)} mark (pin ${pin})` : "";
      if (t && mode === "drive") {
        steps.push({
          kind: "travel",
          title: `Drive ${fmtKm(t.km)} to ${block.hill.name} (about ${t.min} min)`,
          text: `Head back down to the bottom of ${prev.hill.name} and drive to the start of ${block.hill.name}${onUp}.`,
          link: start ?? undefined,
        });
      } else if (t) {
        steps.push({
          kind: "travel",
          title: `${w.link} ${fmtKm(t.km)} to ${block.hill.name}`,
          text: `Head back down to the bottom of ${prev.hill.name} and ${w.going} easy to the start of ${block.hill.name}${onUp}. This counts as recovery.`,
          link: start ?? undefined,
        });
      }
    } else if (prev) {
      const [, prevTo] = range(prev);
      steps.push({
        kind: "travel",
        title: from >= prevTo - 0.05 ? `Keep going easy to the ${fmtKm(from)} mark` : `Go back down to the ${fmtKm(from)} mark`,
        text:
          from >= prevTo - 0.05
            ? `Carry on up ${block.hill.name} at an easy pace to pin ${pin}.`
            : `${w.down[0].toUpperCase()}${w.down.slice(1)} ${fmtKm(Math.abs(prevTo - from))} to pin ${pin}. This counts as recovery.`,
      });
    }

    const where = from <= 0.2 && to >= block.hill.distanceKm - 0.3 ? `${block.hill.name}, bottom to top` : `${block.hill.name} from ${from <= 0.2 ? "the bottom" : `the ${fmtKm(from)} mark`} to the ${fmtKm(to)} mark`;
    const one = `${fmtKm(len)} at ${block.gradePct ?? block.hill.avgGradePct}%`;
    steps.push({
      pin,
      kind: "climb",
      title: block.title,
      text:
        block.repeats > 1
          ? `${w.go} ${where} (${one}), ${w.down} to pin ${pin} and go again: ${block.repeats} times, +${block.elevationGainM} m in total.`
          : `${w.go} ${where}: ${one}, +${block.elevationGainM} m.`,
      match: block.match
        ? `Stands in for ${plan.target.name} km ${block.match.fromKm}–${block.match.toKm} at ${block.match.gradePct}%`
        : undefined,
      link: i === 0 ? start ?? undefined : undefined,
    });
  });
  return { steps, pins };
}

function SessionMap({ plan, pins }: { plan: TrainingSessionPlan; pins: LatLng[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 17,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    const layers: L.Layer[] = [];
    const seen = new Set<string>();
    plan.blocks.forEach((block, i) => {
      const route = HILL_ROUTES[block.hill.id];
      if (!route) return;
      if (!seen.has(block.hill.id)) {
        seen.add(block.hill.id);
        layers.push(L.polyline(route.path, { color: "#556b2f", weight: 3, opacity: 0.3 }));
      }
      const [from, to] = range(block);
      layers.push(
        L.polyline(pathBetween(route, from, to), { color: i % 2 ? "#5f7aa8" : "#556b2f", weight: 6, opacity: 0.9 })
      );
      const prev = plan.blocks[i - 1];
      if (prev && prev.hill.id !== block.hill.id) {
        const t = hillLink(prev.hill.id, block.hill.id, block.hill.sports.includes("cycling") ? "cycling" : "hiking", plan.mode ?? "drive");
        if (t?.path.length) layers.push(L.polyline(t.path, { color: "#8e98a8", weight: 3, dashArray: "6 8" }));
      }
    });
    pins.forEach((p, i) => {
      layers.push(
        L.marker(p, {
          icon: L.divIcon({ className: "map-pin", html: `<span>${i + 1}</span>`, iconSize: [26, 26] }),
        })
      );
    });
    const group = L.featureGroup(layers as L.Polyline[]).addTo(map);
    map.fitBounds(group.getBounds(), { padding: [30, 30], maxZoom: 15 });
    return () => {
      map.remove();
    };
  }, [plan, pins]);
  return <div ref={ref} className="session-map" aria-label="Map of the session" />;
}

function GradientMatch({ plan }: { plan: TrainingSessionPlan }) {
  const rows = plan.blocks.filter((b) => b.match);
  if (!rows.length) return null;
  const top = Math.max(...rows.flatMap((b) => [b.match!.gradePct, b.gradePct ?? 0]), 1);
  return (
    <div className="grade-match">
      <div className="grade-match-head">
        <span>Gradient match</span>
        <span className="grade-legend">
          <i className="lg-target" /> {plan.target.name} <i className="lg-local" /> UAE
        </span>
      </div>
      {rows.map((b, i) => (
        <div key={i} className="grade-row">
          <span className="grade-label">
            Km {b.match!.fromKm}–{b.match!.toKm}
          </span>
          <div className="grade-bars">
            <div className="grade-bar target" style={{ width: `${(b.match!.gradePct / top) * 100}%` }}>
              {b.match!.gradePct}%
            </div>
            <div className="grade-bar local" style={{ width: `${((b.gradePct ?? 0) / top) * 100}%` }}>
              {b.gradePct}%
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SessionRoute({ plan, sport }: { plan: TrainingSessionPlan; sport: Sport }) {
  const { steps, pins } = buildSteps(plan, sport);
  const hasMap = plan.blocks.some((b) => HILL_ROUTES[b.hill.id]);
  return (
    <>
      <div className="session-route">
        <div className="session-steps">
          <h3 className="steps-title">How to do it</h3>
          <p className="muted">
            Each section copies one stretch of {plan.target.name}, in the same order and at a similar gradient.
          </p>
          <ol>
            {steps.map((s, i) => (
              <li key={i} className={`step step-${s.kind}`}>
                <span className="step-num">{s.kind === "climb" ? s.pin ?? "•" : "→"}</span>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.text}</p>
                  {s.match && <p className="step-match">{s.match}</p>}
                  {s.link && (
                    <a className="desc-source" href={mapsLink(s.link)} target="_blank" rel="noreferrer">
                      Directions to pin {s.pin ?? pins.indexOf(s.link) + 1} <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <p className="steps-foot">
            Gradients come from satellite heights (SRTM, 30 m), so short steep bits may be smoothed out. Check road
            and trail conditions before you go.
          </p>
        </div>
        {hasMap && <SessionMap plan={plan} pins={pins} />}
      </div>
      <GradientMatch plan={plan} />
    </>
  );
}
