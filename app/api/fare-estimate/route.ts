import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase';

export async function GET(req: NextRequest) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'missing_env' }, { status: 500 });
  }

  const from = req.nextUrl.searchParams.get('from')?.trim();
  const to = req.nextUrl.searchParams.get('to')?.trim();
  const timeBand = (req.nextUrl.searchParams.get('time_band') || 'day').toLowerCase();

  if (!from || !to) {
    return NextResponse.json({ ok: false, error: 'missing_params', message: 'from and to are required' }, { status: 400 });
  }

  if (!['day', 'night'].includes(timeBand)) {
    return NextResponse.json({ ok: false, error: 'invalid_time_band' }, { status: 400 });
  }

  const { data: route, error: routeError } = await supabase
    .from('routes')
    .select('id, city, from_label, to_label')
    .eq('active', true)
    .ilike('from_label', from)
    .ilike('to_label', to)
    .maybeSingle();

  if (routeError) {
    return NextResponse.json({ ok: false, error: 'db_error', details: routeError.message }, { status: 500 });
  }

  if (!route) {
    return NextResponse.json({ ok: false, error: 'route_not_found' }, { status: 404 });
  }

  const { data: quote, error: quoteError } = await supabase
    .from('fare_quotes')
    .select('fare_min, fare_fair, fare_max, confidence, sample_count, last_updated')
    .eq('route_id', route.id)
    .eq('time_band', timeBand)
    .maybeSingle();

  if (quoteError) {
    return NextResponse.json({ ok: false, error: 'db_error', details: quoteError.message }, { status: 500 });
  }

  if (!quote) {
    return NextResponse.json({ ok: false, error: 'quote_not_found' }, { status: 404 });
  }

  return NextResponse.json({
    city: route.city,
    route: { from: route.from_label, to: route.to_label },
    time_band: timeBand,
    fare: {
      min: Number(quote.fare_min),
      fair: Number(quote.fare_fair),
      max: Number(quote.fare_max),
    },
    confidence: quote.confidence,
    sample_count: quote.sample_count,
    last_updated: quote.last_updated,
  });
}
