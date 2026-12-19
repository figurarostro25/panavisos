"use client";

import { useEffect, useState } from "react";

const key = "panavisos-theme";
const eventName = "panavisos-theme-change";
const query = "(prefers-color-scheme: dark)";

function preference() {
  try {
    const value = localStorage.getItem(key);
    if (value === "light" || value === "dark") return value;
  } catch {}
  return "auto";
}

function applyTheme(value = preference()) {
  document.documentElement.dataset.theme =
    value === "auto" ? (window.matchMedia(query).matches ? "dark" : "light") : value;
}

export default function AppearanceClock() {
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => applyTheme();
    update();
    media.addEventListener?.("change", update);
    window.addEventListener("storage", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      media.removeEventListener?.("change", update);
      window.removeEventListener("storage", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return null;
}

export function AppearanceSelector() {
  const [mode, setMode] = useState("auto");
  useEffect(() => {
    const update = () => setMode(preference());
    update();
    window.addEventListener("storage", update);
    window.addEventListener(eventName, update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener(eventName, update);
    };
  }, []);
  function change(value) {
    try { localStorage.setItem(key, value); } catch {}
    applyTheme(value);
    setMode(value);
    window.dispatchEvent(new Event(eventName));
  }
  return (
    <label className="appearance-preference">
      <span>Apariencia</span>
      <select value={mode} onChange={(event) => change(event.target.value)}>
        <option value="auto">Automática</option>
        <option value="light">Día (claro)</option>
        <option value="dark">Noche (oscuro)</option>
      </select>
    </label>
  );
}
