"use client";

import { useEffect, useMemo, useState } from "react";

type RouteItem = {
  id: number;
  from_label: string;
  to_label: string;
};

type FareResponse = {
  fare: { min: number; fair: number; max: number };
  confidence: "low" | "medium" | "high";
};

export default function HomePage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null);
  const [timeBand, setTimeBand] = useState<"day" | "night">("day");
  const [fare, setFare] = useState<FareResponse | null>(null);
  const [paid, setPaid] = useState("");
  const [feedbackResult, setFeedbackResult] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/routes?city=Marrakech")
      .then((r) => r.json())
      .then((data) => {
        setRoutes(data.routes || []);
        if (data.routes?.length) setSelectedRouteId(data.routes[0].id);
      })
      .catch(() => setRoutes([]));
  }, []);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) || null,
    [routes, selectedRouteId]
  );

  async function checkPrice() {
    if (!selectedRoute) return;
    setLoading(true);
    setFeedbackResult("");
    try {
      const q = new URLSearchParams({
        from: selectedRoute.from_label,
        to: selectedRoute.to_label,
        time_band: timeBand,
      });
      const res = await fetch(`/api/fare-estimate?${q.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "failed");
      setFare(data);
    } catch {
      setFare(null);
      alert("Could not load price. Try another route.");
    } finally {
      setLoading(false);
    }
  }

  async function submitPaid() {
    if (!selectedRoute || !paid) return;
    const amount = Number(paid);
    if (!Number.isFinite(amount) || amount <= 0) return;

    const res = await fetch("/api/fare-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from: selectedRoute.from_label,
        to: selectedRoute.to_label,
        paid_amount: amount,
        time_band: timeBand,
        language: "en",
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setFeedbackResult("Could not save your input.");
      return;
    }

    const verdict = data?.verdict || "unknown";
    setFeedbackResult(`Saved. Verdict: ${verdict}.`);
  }

  return (
    <main className="fp-wrap">
      <section className="fp-phone">
        <header className="fp-top">
          <h1>FairPrice Marrakech</h1>
          <p>Check taxi price before you ride</p>
        </header>

        <div className="fp-card">
          <label>Route</label>
          <select
            value={selectedRouteId ?? ""}
            onChange={(e) => setSelectedRouteId(Number(e.target.value))}
          >
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.from_label} → {r.to_label}
              </option>
            ))}
          </select>

          <label style={{ marginTop: 10 }}>Time</label>
          <select value={timeBand} onChange={(e) => setTimeBand(e.target.value as "day" | "night")}>
            <option value="day">Day</option>
            <option value="night">Night</option>
          </select>

          <button onClick={checkPrice} disabled={loading || !selectedRoute}>
            {loading ? "Checking..." : "Check fair price"}
          </button>
        </div>

        {fare && (
          <div className="fp-card">
            <div className="fp-sub">Estimated fair range</div>
            <div className="fp-fare-grid">
              <div className="fp-pill"><span>Min</span><b>{fare.fare.min}</b><small>MAD</small></div>
              <div className="fp-pill"><span>Fair</span><b>{fare.fare.fair}</b><small>MAD</small></div>
              <div className="fp-pill"><span>Max</span><b>{fare.fare.max}</b><small>MAD</small></div>
            </div>
            <p className="fp-ok">Confidence: {fare.confidence}</p>
          </div>
        )}

        <div className="fp-card">
          <label>I paid (optional)</label>
          <input
            type="number"
            placeholder="ex: 170"
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
          <button onClick={submitPaid}>Submit what I paid</button>
          {feedbackResult && <p className="fp-small">{feedbackResult}</p>}
        </div>
      </section>
    </main>
  );
}
