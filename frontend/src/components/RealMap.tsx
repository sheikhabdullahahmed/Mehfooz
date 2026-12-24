"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibre, Marker } from "maplibre-gl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { along, circle, offset, type LngLat } from "@/lib/geo";
import { PlusIcon } from "./icons";

// Muft map, kisi key ke baghair. Data OpenStreetMap ka hai.
const STYLE = "https://tiles.openfreemap.org/styles/positron";

export type MapPin = { id: string; at: LngLat; node: ReactNode; front?: boolean };
export type MapPadding = { top: number; bottom: number; left: number; right: number };

type RealMapProps = {
  label: string;
  className: string;
  center: LngLat;
  // Hospital ke gird search ke daire, km mein.
  rings?: number[];
  pins?: MapPin[];
  // Donor ka seedha raasta (asli sarak maloom nahi, is liye nuqte) aur wo us par kahan tak pohancha (0 se 1). mover raaste par chalta hai.
  route?: LngLat[];
  progress?: number;
  mover?: ReactNode;
  // Map kitni door tak dikhe, jab raasta na ho.
  viewKm: number;
  // Map ke upar rakhe panels ki jagah.
  padding: (width: number) => MapPadding;
};

type Lib = typeof import("maplibre-gl");
type Ready = { lib: Lib; map: MapLibre };

const MOVE_MS = 2200;
const NO_KM: number[] = [];
const NO_PINS: MapPin[] = [];

const collection = (features: GeoJSON.Feature[]): GeoJSON.FeatureCollection => ({ type: "FeatureCollection", features });
const line = (coordinates: LngLat[]): GeoJSON.Feature => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } });
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RealMap({ label, className, center, rings = NO_KM, pins = NO_PINS, route, progress = 0, mover, viewKm, padding }: RealMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState(false);
  const [lng, lat] = center;
  const map = ready?.map;

  useEffect(() => {
    const container = box.current;
    if (!container) return;
    let gone = false;
    let made: MapLibre | undefined;
    // Library bari hai, is liye sirf map wale page par load hoti hai.
    import("maplibre-gl")
      .then((lib) => {
        if (gone) return;
        lib.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
        const m = new lib.Map({
          container,
          style: STYLE,
          center: [lng, lat],
          zoom: 11,
          // Page scroll karte hue map na pakre: phone par do ungliyan, computer par Ctrl + scroll.
          cooperativeGestures: true,
          dragRotate: false,
          pitchWithRotate: false,
          attributionControl: false,
        });
        made = m;
        m.touchZoomRotate.disableRotation();
        m.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
        m.addControl(new lib.AttributionControl({ compact: true }), "top-right");
        m.once("load", () => {
          // Page khulte waqt dabba chhupa hua ho to map 400x300 ban jata hai: ab asli size.
          m.resize();
          // Map ka credit "i" button mein rahe, warna phone par map ko dhak leta hai.
          container.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
          const accent = getComputedStyle(container).getPropertyValue("--accent").trim();
          m.addSource("rings", { type: "geojson", data: collection([]) });
          m.addSource("route", { type: "geojson", data: collection([]) });
          m.addLayer({ id: "rings-fill", type: "fill", source: "rings", paint: { "fill-color": accent, "fill-opacity": 0.07 } });
          m.addLayer({ id: "rings-line", type: "line", source: "rings", paint: { "line-color": accent, "line-width": 2 } });
          const round = { "line-cap": "round", "line-join": "round" } as const;
          m.addLayer({ id: "route-line", type: "line", source: "route", layout: round, paint: { "line-color": accent, "line-width": 6, "line-dasharray": [0.1, 1.9] } });
          setReady({ lib, map: m });
        });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      setReady(null);
      made?.remove();
    };
  }, [lng, lat]);

  useEffect(() => {
    map?.getSource<GeoJSONSource>("rings")?.setData(
      collection(rings.map((km) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circle([lng, lat], km)] } }))),
    );
  }, [map, rings, lng, lat]);

  useEffect(() => {
    map?.getSource<GeoJSONSource>("route")?.setData(collection(route ? [line(route)] : []));
  }, [map, route]);

  // Map wahi hissa dikhaye jo is waqt zaroori hai: poora raasta ya search ka daira.
  useEffect(() => {
    if (!map) return;
    const points = route ?? [0, 90, 180, 270].map((angle) => offset([lng, lat], viewKm, angle));
    const lngs = points.map((p) => p[0]);
    const lats = points.map((p) => p[1]);
    const fit = (duration: number) =>
      map.fitBounds([Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)], {
        padding: padding(map.getContainer().clientWidth),
        duration,
      });
    fit(calm() ? 0 : 900);
    const onResize = () => fit(0);
    map.on("resize", onResize);
    return () => {
      map.off("resize", onResize);
    };
  }, [map, route, viewKm, lng, lat, padding]);

  return (
    <div role="region" aria-label={label} className={`isolate bg-map ${className}`}>
      <div ref={box} className="size-full" />
      {failed && <p className="absolute inset-x-0 top-24 text-center text-[15px] text-muted">The map could not load.</p>}
      {ready && (
        <>
          <Pin map={ready} at={center} z={2}>
            <span className="flex size-14 items-center justify-center rounded-full border-4 border-white bg-ink text-white shadow-[0_10px_24px_rgba(0,0,0,0.3)]">
              <PlusIcon size={24} />
            </span>
          </Pin>
          {pins.map((p) => (
            <Pin key={p.id} map={ready} at={p.at} z={p.front ? 1 : 0}>
              {p.node}
            </Pin>
          ))}
          {route && mover && (
            <Mover map={ready} route={route} progress={progress}>
              {mover}
            </Mover>
          )}
        </>
      )}
    </div>
  );
}

// React ka content map ke marker ke andar.
function Pin({ map: { lib, map }, at: [lng, lat], z, children }: { map: Ready; at: LngLat; z: number; children: ReactNode }) {
  const [element] = useState(() => document.createElement("div"));
  useEffect(() => {
    const marker = new lib.Marker({ element }).setLngLat([lng, lat]).addTo(map);
    marker.getElement().style.zIndex = String(z);
    return () => {
      marker.remove();
    };
  }, [lib, map, element, lng, lat, z]);
  return createPortal(children, element);
}

// Raaste par chalta hua donor: purani jagah se nayi tak aahista jata hai.
function Mover({ map: { lib, map }, route, progress, children }: { map: Ready; route: LngLat[]; progress: number; children: ReactNode }) {
  const [element] = useState(() => document.createElement("div"));
  const marker = useRef<Marker | null>(null);
  const shown = useRef(0);

  useEffect(() => {
    const m = new lib.Marker({ element }).setLngLat(along(route, shown.current)).addTo(map);
    m.getElement().style.zIndex = "3";
    marker.current = m;
    return () => {
      m.remove();
    };
  }, [lib, map, element, route]);

  useEffect(() => {
    const from = shown.current;
    const start = performance.now();
    const length = calm() ? 0 : MOVE_MS;
    let frame = requestAnimationFrame(function step(now) {
      const t = length ? Math.min(Math.max((now - start) / length, 0), 1) : 1;
      shown.current = from + (progress - from) * t * (2 - t);
      marker.current?.setLngLat(along(route, shown.current));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [route, progress]);

  return createPortal(children, element);
}
