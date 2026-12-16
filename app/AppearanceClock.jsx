"use client";

import { useEffect } from "react";
import { panamaTheme } from "@/lib/catalogPresentation.mjs";

export default function AppearanceClock() {
  useEffect(() => {
    const update = () => { document.documentElement.dataset.theme = panamaTheme(); };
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
