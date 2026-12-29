"use client";

import React, { useEffect, useState } from "react";

export function DynamicGreetingHeader({
  fullName,
  roles,
}: {
  fullName: string;
  roles: string[];
}) {
  const [greeting, setGreeting] = useState("Welcome");
  const [dateLine, setDateLine] = useState("");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const now = new Date();
      const hour = Number(
        new Intl.DateTimeFormat("en-IN", {
          hour: "numeric",
          hour12: false,
          timeZone: "Asia/Kolkata",
        }).format(now)
      );
      setGreeting(
        hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening"
      );
      setDateLine(
        new Intl.DateTimeFormat("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        }).format(now)
      );
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
        {dateLine || "BEIBAC New Delhi"} · {roles.join(", ")}
      </p>
      <h1 className="mt-1.5 font-serif text-3xl sm:text-5xl font-normal leading-tight">
        {greeting}, {fullName}
      </h1>
    </div>
  );
}
