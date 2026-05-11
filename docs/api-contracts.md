# FairPrice MVP API Contracts

## 1) GET /routes?city=Marrakech
Returns active routes for selector.

Response 200:
```json
{
  "city": "Marrakech",
  "routes": [
    {"id": 1, "from_label": "Marrakech Airport (RAK)", "to_label": "Jemaa el-Fna", "canonical_key": "marrakech-airport-rak__jemaa-el-fna"}
  ]
}
```

## 2) GET /fare-estimate?from=...&to=...&time_band=day
Returns min/fair/max + confidence.

Response 200:
```json
{
  "city": "Marrakech",
  "route": {"from": "Marrakech Airport (RAK)", "to": "Jemaa el-Fna"},
  "time_band": "day",
  "fare": {"min": 80, "fair": 110, "max": 150},
  "confidence": "medium",
  "sample_count": 22,
  "last_updated": "2026-05-09T12:00:00Z"
}
```

Errors:
- 404 route not found
- 404 no quote for time_band
- 400 invalid time_band

## 3) POST /fare-feedback
Capture "I paid X" input.

Request:
```json
{
  "from": "Marrakech Airport (RAK)",
  "to": "Jemaa el-Fna",
  "paid_amount": 170,
  "time_band": "day",
  "language": "en"
}
```

Response 201:
```json
{"ok": true, "feedback_id": 123}
```

Validation:
- paid_amount > 0
- time_band in [day, night]
- route must exist

## Overpricing verdict helper
Rule:
- overpriced if paid_amount > fair * 1.15
- slightly_high if paid_amount > fair and <= fair * 1.15
- ok otherwise
