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
  time_band: "day" | "night";
  auto_time_band?: boolean;
};

type Lang = "en" | "fr" | "ar";
type Band = "auto" | "day" | "night";

const I18N: Record<Lang, Record<string, string>> = {
  en: {
    title: "FairPrice Marrakech",
    subtitle: "Check taxi price before you ride",
    route: "Route",
    time: "Time",
    auto: "Auto (local time)",
    day: "Day",
    night: "Night",
    checking: "Checking...",
    check: "Check fair price",
    estimate: "Estimated fair range",
    min: "Min",
    fair: "Fair",
    max: "Max",
    confidence: "Confidence",
    paid: "I paid (optional)",
    paidPlaceholder: "ex: 170",
    submit: "Submit what I paid",
    saveError: "Could not save your input.",
    loadError: "Could not load price. Try another route.",
    saved: "Saved. Verdict",
  },
  fr: {
    title: "FairPrice Marrakech",
    subtitle: "Vérifiez le prix du taxi avant de partir",
    route: "Trajet",
    time: "Heure",
    auto: "Auto (heure locale)",
    day: "Jour",
    night: "Nuit",
    checking: "Vérification...",
    check: "Vérifier le prix juste",
    estimate: "Fourchette estimée",
    min: "Min",
    fair: "Juste",
    max: "Max",
    confidence: "Confiance",
    paid: "J’ai payé (optionnel)",
    paidPlaceholder: "ex: 170",
    submit: "Envoyer mon prix payé",
    saveError: "Impossible d’enregistrer.",
    loadError: "Impossible de charger le prix.",
    saved: "Enregistré. Verdict",
  },
  ar: {
    title: "FairPrice مراكش",
    subtitle: "تحقق من سعر الطاكسي قبل الركوب",
    route: "المسار",
    time: "الوقت",
    auto: "تلقائي (الوقت المحلي)",
    day: "نهار",
    night: "ليل",
    checking: "جاري التحقق...",
    check: "تحقق من السعر العادل",
    estimate: "النطاق العادل المتوقع",
    min: "أدنى",
    fair: "عادل",
    max: "أعلى",
    confidence: "الثقة",
    paid: "كم دفعت (اختياري)",
    paidPlaceholder: "مثال: 170",
    submit: "إرسال السعر المدفوع",
    saveError: "تعذر حفظ البيانات.",
    loadError: "تعذر تحميل السعر.",
    saved: "تم الحفظ. الحكم",
  },
};

export default function HomePage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null);
  const [timeBand, setTimeBand] = useState<Band>("auto");
  const [lang, setLang] = useState<Lang>("en");
  const [fare, setFare] = useState<FareResponse | null>(null);
  const [paid, setPaid] = useState("");
  const [feedbackResult, setFeedbackResult] = useState("");
  const [loading, setLoading] = useState(false);

  const t = I18N[lang];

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
      });

      if (timeBand !== "auto") q.set("time_band", timeBand);

      const res = await fetch(`/api/fare-estimate?${q.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "failed");
      setFare(data);
    } catch {
      setFare(null);
      alert(t.loadError);
    } finally {
      setLoading(false);
    }
  }

  async function submitPaid() {
    if (!selectedRoute || !paid) return;
    const amount = Number(paid);
    if (!Number.isFinite(amount) || amount <= 0) return;

    const payload: Record<string, string | number> = {
      from: selectedRoute.from_label,
      to: selectedRoute.to_label,
      paid_amount: amount,
      language: lang,
    };

    if (timeBand !== "auto") payload.time_band = timeBand;

    const res = await fetch("/api/fare-feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      setFeedbackResult(t.saveError);
      return;
    }

    const verdict = data?.verdict || "unknown";
    setFeedbackResult(`${t.saved}: ${verdict}.`);
  }

  return (
    <main className="fp-wrap" dir={lang === "ar" ? "rtl" : "ltr"}>
      <section className="fp-phone">
        <header className="fp-top">
          <div className="fp-lang-row">
            <h1>{t.title}</h1>
            <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="fp-lang">
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="ar">AR</option>
            </select>
          </div>
          <p>{t.subtitle}</p>
        </header>

        <div className="fp-card">
          <label>{t.route}</label>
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

          <label style={{ marginTop: 10 }}>{t.time}</label>
          <select value={timeBand} onChange={(e) => setTimeBand(e.target.value as Band)}>
            <option value="auto">{t.auto}</option>
            <option value="day">{t.day}</option>
            <option value="night">{t.night}</option>
          </select>

          <button onClick={checkPrice} disabled={loading || !selectedRoute}>
            {loading ? t.checking : t.check}
          </button>
        </div>

        {fare && (
          <div className="fp-card">
            <div className="fp-sub">
              {t.estimate} {fare.auto_time_band ? `(${t.auto}: ${fare.time_band})` : `(${fare.time_band})`}
            </div>
            <div className="fp-fare-grid">
              <div className="fp-pill"><span>{t.min}</span><b>{fare.fare.min}</b><small>MAD</small></div>
              <div className="fp-pill"><span>{t.fair}</span><b>{fare.fare.fair}</b><small>MAD</small></div>
              <div className="fp-pill"><span>{t.max}</span><b>{fare.fare.max}</b><small>MAD</small></div>
            </div>
            <p className="fp-ok">{t.confidence}: {fare.confidence}</p>
          </div>
        )}

        <div className="fp-card">
          <label>{t.paid}</label>
          <input
            type="number"
            placeholder={t.paidPlaceholder}
            value={paid}
            onChange={(e) => setPaid(e.target.value)}
          />
          <button onClick={submitPaid}>{t.submit}</button>
          {feedbackResult && <p className="fp-small">{feedbackResult}</p>}
        </div>
      </section>
    </main>
  );
}
