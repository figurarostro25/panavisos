"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

let lastPage = "";
let lastTime = 0;

function sourceFor(value) {
  const s = String(value || "").toLowerCase();
  if (/facebook|fb\.com|^fb$|^meta$/.test(s)) return "facebook";
  if (/instagram|^ig$/.test(s)) return "instagram";
  if (/google/.test(s)) return "google";
  if (/whatsapp|wa\.me/.test(s)) return "whatsapp";
  return "";
}

function session() {
  try {
    const now = Date.now();
    let value = JSON.parse(sessionStorage.getItem("pa-traffic-session") || "null");
    if (!value || now - value.last > 30 * 60 * 1000) {
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      const utm = new URLSearchParams(location.search).get("utm_source");
      const source = sourceFor(utm) || sourceFor(ref) ||
        (utm || (ref && ref !== location.hostname) ? "otro" : "directo");
      value = { id: crypto.randomUUID(), source, last: now };
    }
    value.last = now;
    sessionStorage.setItem("pa-traffic-session", JSON.stringify(value));
    return value;
  } catch { return null; }
}

function send(kind, pathname, listingSlug) {
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  if (!["panavisos.com", "www.panavisos.com"].includes(location.hostname)) return;
  if (/^\/(admin|api|cuenta)(\/|$)/.test(pathname)) return;
  const visit = session();
  if (!visit) return;
  const body = JSON.stringify({
    kind, path: pathname, session: visit.id, source: visit.source,
    listingSlug: listingSlug || null
  });
  try {
    if (navigator.sendBeacon && navigator.sendBeacon("/api/traffic", new Blob([body], { type: "application/json" }))) return;
    fetch("/api/traffic", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {}
}

export function trackListingView(slug) {
  if (/^[a-z0-9][a-z0-9-]{0,199}$/.test(slug || "")) send("page_view", "/anuncio/" + slug);
}

export default function TrafficTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    if (lastPage !== pathname || Date.now() - lastTime > 1000) {
      send("page_view", pathname);
      lastPage = pathname;
      lastTime = Date.now();
    }
    function click(event) {
      const link = event.target?.closest?.("a[href]");
      if (!link) return;
      try {
        const host = new URL(link.href).hostname.toLowerCase();
        if (["wa.me", "api.whatsapp.com", "web.whatsapp.com", "whatsapp.com"].includes(host)) {
          send("whatsapp_click", pathname, link.dataset.listingSlug);
        }
      } catch {}
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [pathname]);
  return null;
}
