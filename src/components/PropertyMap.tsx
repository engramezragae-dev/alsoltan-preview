"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export default function PropertyMap({
  latitude,
  longitude,
  label,
  approximate,
}: {
  latitude: number;
  longitude: number;
  label: string;
  approximate: boolean;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !holder.current || mapRef.current) return;
      const map = L.map(holder.current, { scrollWheelZoom: false }).setView([latitude, longitude], approximate ? 14 : 16);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      L.circle([latitude, longitude], {
        radius: approximate ? 220 : 40,
        color: "#a2803c",
        weight: 2,
        fillColor: "#c8a558",
        fillOpacity: 0.22,
      }).addTo(map);
      mapRef.current = map;
    })();
    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [latitude, longitude, label, approximate]);

  return <div ref={holder} className="map-frame" role="img" aria-label={label} />;
}
