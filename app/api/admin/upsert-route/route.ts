import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../../lib/supabase';

type Body = {
  admin_token?: string;
  city?: string;
  from_label?: string;
  to_label?: string;
  canonical_key?: string;
  fares?: {
    day?: { min: number; fair: number; max: number; confidence?: 'low' | 'medium' | 'high' };
    night?: { min: number; fair: number; max: number; confidence?: 'low' | 'medium' | 'high' };
  };
};

function normalizeKey(v: string) {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCanonical(fromLabel: string, toLabel: string) {
  return `${normalizeKey(fromLabel)}__${normalizeKey(toLabel)}`;
}

export async function POST(req: NextRequest) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'missing_env' }, { status: 500 });
  }

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const requiredToken = process.env.ADMIN_TOKEN;
  if (requiredToken && body.admin_token !== requiredToken) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const city = (body.city || 'Marrakech').trim();
  const fromLabel = body.from_label?.trim();
  const toLabel = body.to_label?.trim();

  if (!fromLabel || !toLabel) {
    return NextResponse.json({ ok: false, error: 'missing_params', message: 'from_label and to_label are required' }, { status: 400 });
  }

  const canonicalKey = (body.canonical_key?.trim() || toCanonical(fromLabel, toLabel));

  const { data: route, error: routeError } = await supabase
    .from('routes')
    .upsert(
      { city, from_label: fromLabel, to_label: toLabel, canonical_key: canonicalKey, active: true },
      { onConflict: 'canonical_key' }
    )
    .select('id, city, from_label, to_label, canonical_key')
    .single();

  if (routeError || !route) {
    return NextResponse.json({ ok: false, error: 'db_error', details: routeError?.message || 'route_upsert_failed' }, { status: 500 });
  }

  const day = body.fares?.day;
  const night = body.fares?.night;
  const quoteRows = [];

  if (day) {
    quoteRows.push({
      route_id: route.id,
      time_band: 'day',
      fare_min: day.min,
      fare_fair: day.fair,
      fare_max: day.max,
      sample_count: 1,
      confidence: day.confidence || 'medium',
      source_type: 'admin',
      last_updated: new Date().toISOString(),
    });
  }

  if (night) {
    quoteRows.push({
      route_id: route.id,
      time_band: 'night',
      fare_min: night.min,
      fare_fair: night.fair,
      fare_max: night.max,
      sample_count: 1,
      confidence: night.confidence || 'medium',
      source_type: 'admin',
      last_updated: new Date().toISOString(),
    });
  }

  if (quoteRows.length > 0) {
    const { error: quoteError } = await supabase
      .from('fare_quotes')
      .upsert(quoteRows, { onConflict: 'route_id,time_band' });

    if (quoteError) {
      return NextResponse.json({ ok: false, error: 'db_error', details: quoteError.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true, route, quotes_saved: quoteRows.length });
}
