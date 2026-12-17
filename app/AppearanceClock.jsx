"use client";

import { useEffect } from "react";
export default function AppearanceClock() {
  useEffect(() => {
    const update = () => { document.documentElement.dataset.theme = "dark"; };
    update();
    const timer = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return null;
}

