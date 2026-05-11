"use client";

import { useState } from "react";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [fromLabel, setFromLabel] = useState("");
  const [toLabel, setToLabel] = useState("");
  const [dayFair, setDayFair] = useState("");
  const [nightFair, setNightFair] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function saveRoute() {
    setLoading(true);
    setResult("");
    try {
      const day = Number(dayFair);
      const night = Number(nightFair);

      const body = {
        admin_token: token || undefined,
        city: "Marrakech",
        from_label: fromLabel,
        to_label: toLabel,
        fares: {
          day: Number.isFinite(day) && day > 0
            ? { min: Math.max(day - 15, 1), fair: day, max: day + 20, confidence: "medium" as const }
            : undefined,
          night: Number.isFinite(night) && night > 0
            ? { min: Math.max(night - 15, 1), fair: night, max: night + 20, confidence: "medium" as const }
            : undefined,
        },
      };

      const res = await fetch("/api/admin/upsert-route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setResult(`Error: ${data?.error || "failed"}`);
        return;
      }

      setResult(`Saved ✅ ${data.route.from_label} → ${data.route.to_label}`);
      setFromLabel("");
      setToLabel("");
      setDayFair("");
      setNightFair("");
    } catch {
      setResult("Error: network issue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="fp-wrap">
      <section className="fp-phone">
        <header className="fp-top">
          <h1>FairPrice Admin</h1>
          <p>Add route + day/night fair prices (no SQL)</p>
        </header>

        <div className="fp-card">
          <label>Admin token (optional)</label>
          <input value={token} onChange={(e) => setToken(e.target.value)} placeholder="if ADMIN_TOKEN is set" />

          <label style={{ marginTop: 10 }}>From</label>
          <input value={fromLabel} onChange={(e) => setFromLabel(e.target.value)} placeholder="ex: Menara Mall" />

          <label style={{ marginTop: 10 }}>To</label>
          <input value={toLabel} onChange={(e) => setToLabel(e.target.value)} placeholder="ex: Jemaa el-Fna" />

          <label style={{ marginTop: 10 }}>Day fair price (MAD)</label>
          <input type="number" value={dayFair} onChange={(e) => setDayFair(e.target.value)} placeholder="ex: 40" />

          <label style={{ marginTop: 10 }}>Night fair price (MAD)</label>
          <input type="number" value={nightFair} onChange={(e) => setNightFair(e.target.value)} placeholder="ex: 55" />

          <button disabled={loading || !fromLabel || !toLabel} onClick={saveRoute}>
            {loading ? "Saving..." : "Save route"}
          </button>

          {result && <p className="fp-small">{result}</p>}
        </div>
      </section>
    </main>
  );
}
