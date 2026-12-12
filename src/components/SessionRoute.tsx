import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink } from "lucide-react";
import type { SessionBlock, Sport, TrainingSessionPlan } from "../data/climbs";
import { HILL_ROUTES, TRANSFERS, type HillRoute } from "../data/routes";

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

function pathFromKm(route: HillRoute, km: number): LatLng[] {
  const out: LatLng[] = [pointAtKm(route, km)];
  route.path.forEach((p, i) => {
    if (route.km[i] > km) out.push(p);
  });
  return out;
}

const isTopSection = (b: SessionBlock) => b.title.startsWith("Top ");
const sectionStartKm = (b: SessionBlock) => (isTopSection(b) ? +(b.hill.distanceKm - b.distanceKm).toFixed(1) : 0);
const fmtKm = (km: number) => `${+km.toFixed(1)} km`;
const mapsLink = ([lat, lon]: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;

const WORDS: Record<Sport, { go: string; down: string }> = {
  cycling: { go: "Ride", down: "ride back down" },
  running: { go: "Run", down: "jog or walk back down" },
  hiking: { go: "Hike", down: "walk back down" },
};

interface Step {
  pin?: number;
  kind: "climb" | "travel";
  title: string;
  text: string;
  link?: LatLng;
}

function buildSteps(plan: TrainingSessionPlan, sport: Sport): { steps: Step[]; pins: LatLng[] } {
  const w = WORDS[sport];
  const steps: Step[] = [];
  const pins: LatLng[] = [];
  plan.blocks.forEach((block, i) => {
    const route = HILL_ROUTES[block.hill.id];
    const startKm = sectionStartKm(block);
    const start = route ? pointAtKm(route, startKm) : block.hill.start ?? null;
    const prev = plan.blocks[i - 1];
    const sameHill = prev && prev.hill.id === block.hill.id;
    if (start) pins.push(start);
    const pin = start ? pins.length : undefined;

    if (prev && !sameHill) {
      const t = TRANSFERS[`${prev.hill.id}>${block.hill.id}`];
      const onUp = startKm > 0 ? `, then carry on up the road for ${fmtKm(startKm)} to pin ${pin}` : "";
      if (t && t.km < 2) {
        steps.push({
          kind: "travel",
          title: `Walk ${fmtKm(t.km)} to ${block.hill.name}`,
          text: `The two starts are close together, so walk or jog between them${onUp}.`,
          link: start ?? undefined,
        });
      } else if (t) {
        steps.push({
          kind: "travel",
          title: `Drive ${fmtKm(t.km)} to ${block.hill.name} (about ${t.min} min)`,
          text: `Drive back to the bottom of ${prev.hill.name} and on to the start of ${block.hill.name}${onUp}.${
            sport === "cycling" ? " Driving saves your legs for the climbing." : ""
          }`,
          link: start ?? undefined,
        });
      }
    }

    if (isTopSection(block)) {
      steps.push({
        pin,
        kind: "climb",
        title: block.title,
        text: sameHill
          ? `After your last full climb, ${w.down} only ${fmtKm(block.distanceKm)}, to the ${fmtKm(startKm)} mark (pin ${pin}). Turn round and climb the last ${fmtKm(block.distanceKm)} to the top again: +${block.elevationGainM} m.`
          : `${w.go} from pin ${pin}, ${fmtKm(startKm)} up the road, to the top: ${fmtKm(block.distanceKm)} and +${block.elevationGainM} m.`,
        link: sameHill ? undefined : start ?? undefined,
      });
    } else {
      const one = `${fmtKm(block.hill.distanceKm)}, +${block.hill.elevationGainM} m`;
      steps.push({
        pin,
        kind: "climb",
        title: block.title,
        text:
          block.repeats > 1
            ? `${w.go} from the bottom (pin ${pin}) to the top (${one}), then ${w.down} to the start. Do it ${block.repeats} times: ${fmtKm(block.distanceKm)} and +${block.elevationGainM} m of climbing.`
            : `${w.go} from the bottom (pin ${pin}) to the top: ${one}.`,
        link: i === 0 || !prev || sameHill ? start ?? undefined : undefined,
      });
    }
  });
  return { steps, pins };
}

function SessionMap({ plan, pins }: { plan: TrainingSessionPlan; pins: LatLng[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = L.map(ref.current, { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 17,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);
    const layers: L.Layer[] = [];
    const seen = new Set<string>();
    plan.blocks.forEach((block, i) => {
      const route = HILL_ROUTES[block.hill.id];
      if (!route) return;
      const colour = i === 0 ? "#1b2b4b" : "#5f7aa8";
      if (!seen.has(block.hill.id)) {
        seen.add(block.hill.id);
        layers.push(L.polyline(route.path, { color: "#1b2b4b", weight: 3, opacity: 0.35 }));
      }
      const part = isTopSection(block) ? pathFromKm(route, sectionStartKm(block)) : route.path;
      layers.push(L.polyline(part, { color: colour, weight: i === 0 ? 5 : 6, opacity: 0.9 }));
      const prev = plan.blocks[i - 1];
      if (prev && prev.hill.id !== block.hill.id) {
        const t = TRANSFERS[`${prev.hill.id}>${block.hill.id}`];
        if (t) layers.push(L.polyline(t.path, { color: "#8e98a8", weight: 3, dashArray: "6 8" }));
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
    map.fitBounds(group.getBounds(), { padding: [28, 28] });
    return () => {
      map.remove();
    };
  }, [plan, pins]);
  return <div ref={ref} className="session-map" aria-label="Map of the session" />;
}

export function SessionRoute({ plan, sport }: { plan: TrainingSessionPlan; sport: Sport }) {
  const { steps, pins } = buildSteps(plan, sport);
  const hasMap = plan.blocks.some((b) => HILL_ROUTES[b.hill.id]);
  return (
    <div className="session-route">
      <div className="session-steps">
        <h3 className="steps-title">How to do it</h3>
        {plan.blocks.length > 1 && plan.blocks[0].hill.id !== plan.blocks[1].hill.id && (
          <p className="muted">Do the bigger climb first, while your legs are fresh.</p>
        )}
        <ol>
          {steps.map((s, i) => (
            <li key={i} className={`step step-${s.kind}`}>
              <span className="step-num">{s.pin ?? "→"}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
                {s.link && (
                  <a className="desc-source" href={mapsLink(s.link)} target="_blank" rel="noreferrer">
                    Directions to pin {s.pin ?? pins.findIndex((p) => p === s.link) + 1} <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="steps-foot">
          Pins mark where each climb starts. Drive distances and times are road-router estimates; check road
          and trail conditions before you go.
        </p>
      </div>
      {hasMap && <SessionMap plan={plan} pins={pins} />}
    </div>
  );
}
