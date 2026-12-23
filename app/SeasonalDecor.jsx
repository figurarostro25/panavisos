"use client";

import { useEffect, useState } from "react";

const christmasIcons = [
  {
    name: "gift",
    content: (
      <>
        <path className="gift-body" d="M8 20h32v22H8z" />
        <path className="gift-lid" d="M6 16h36v8H6z" />
        <path className="gift-ribbon" d="M21 16h6v26h-6zM6 17h36v4H6z" />
        <path className="gift-bow" d="M24 16c-8-1-11-5-9-8 3-4 9 1 9 8Zm0 0c8-1 11-5 9-8-3-4-9 1-9 8Z" />
      </>
    )
  },
  {
    name: "bauble-red",
    content: (
      <>
        <path className="bauble-cap" d="M20 9h8v6h-8z" />
        <circle className="bauble-red-fill" cx="24" cy="29" r="15" />
        <path className="bauble-glint" d="M17 21c2-4 5-6 8-6" />
        <path className="bauble-string" d="M24 9V5" />
      </>
    )
  },
  {
    name: "snowflake",
    content: (
      <>
        <path d="M24 5v38M7.5 14.5l33 19M7.5 33.5l33-19" />
        <path d="m19 10 5 5 5-5M19 38l5-5 5 5M9 21l7-1-1-7M39 27l-7 1 1 7M9 27l7 1-1 7M39 21l-7-1 1-7" />
      </>
    )
  },
  {
    name: "star",
    content: <path className="seasonal-star" d="m24 4 5.8 12.2L43 18l-9.5 9 2.3 13L24 33.8 12.2 40l2.3-13L5 18l13.2-1.8z" />
  },
  {
    name: "bauble-teal",
    content: (
      <>
        <path className="bauble-cap" d="M20 9h8v6h-8z" />
        <circle className="bauble-teal-fill" cx="24" cy="29" r="15" />
        <path className="bauble-glint" d="M17 21c2-4 5-6 8-6" />
        <path className="bauble-string" d="M24 9V5" />
      </>
    )
  },
  {
    name: "bell",
    content: (
      <>
        <path className="bell-body" d="M11 34h26l-3-5V21c0-6-4-10-9-10s-9 4-9 10v8z" />
        <path className="bell-rim" d="M8 35h32M21 40c1 4 5 4 6 0" />
        <circle className="bell-clapper" cx="24" cy="9" r="3" />
      </>
    )
  }
];

export function currentSeason(now = Date.now()) {
  const month = Number(
    new Intl.DateTimeFormat("en", {
      timeZone: "America/Panama",
      month: "numeric"
    })
      .formatToParts(new Date(now))
      .find((part) => part.type === "month")?.value
  );

  if (month === 11) return "patria";
  if (month === 12) return "navidad";
  return "";
}

export default function SeasonalDecor() {
  const [season, setSeason] = useState("");

  useEffect(() => {
    function updateSeason() {
      const nextSeason = currentSeason();
      setSeason(nextSeason);
      if (nextSeason) {
        document.documentElement.dataset.season = nextSeason;
      } else {
        delete document.documentElement.dataset.season;
      }
    }

    updateSeason();
    const interval = window.setInterval(updateSeason, 15 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  if (season !== "navidad") return null;

  return (
    <div className="seasonal-decor seasonal-decor-christmas" aria-hidden="true">
      {Array.from({ length: 28 }, (_, index) => (
        <span
          key={`snow-${index}`}
          className="seasonal-snow-dot"
          style={{
            left: `${(index * 37) % 100}%`,
            width: `${2 + index % 3}px`,
            height: `${2 + index % 3}px`,
            animationDuration: `${14 + index % 13}s`,
            animationDelay: `${-((index * 7) % 26)}s`,
            "--snow-drift": `${(index % 2 ? 1 : -1) * (12 + index % 27)}px`
          }}
        />
      ))}
      {christmasIcons.map((icon, index) => (
        <span className={`seasonal-icon seasonal-icon-${index + 1} seasonal-icon-${icon.name}`} key={icon.name}>
          <svg viewBox="0 0 48 48" focusable="false">
            {icon.content}
          </svg>
        </span>
      ))}
    </div>
  );
}
