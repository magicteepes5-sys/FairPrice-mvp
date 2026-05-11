import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase';

type FeedbackPayload = {
  from?: string;
  to?: string;
  paid_amount?: number;
  time_band?: 'day' | 'night';
  language?: string;
};

function verdict(paid: number, fair: number) {
  if (paid > fair * 1.15) return 'overpriced';
  if (paid > fair) return 'slightly_high';
  return 'ok';
}

function detectMarrakechTimeBand() {
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Casablanca',
      hour: '2-digit',
      hour12: false,
    }).format(now)
  );

  return hour >= 6 && hour < 21 ? 'day' : 'night';
}

export async function POST(req: NextRequest) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'missing_env' }, { status: 500 });
  }

  let body: FeedbackPayload;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const from = body.from?.trim();
  const to = body.to?.trim();
  const paidAmount = Number(body.paid_amount);
  const requestedTimeBand = body.time_band?.toLowerCase();
  const timeBand = requestedTimeBand && ['day', 'night'].includes(requestedTimeBand)
    ? requestedTimeBand
    : detectMarrakechTimeBand();
  const language = (body.language || 'en').slice(0, 8);

  if (!from || !to) {
    return NextResponse.json({ ok: false, error: 'missing_route' }, { status: 400 });
  }

  if (!Number.isFinite(paidAmount) || paidAmount <= 0) {
    return NextResponse.json({ ok: false, error: 'invalid_paid_amount' }, { status: 400 });
  }

  if (requestedTimeBand && !['day', 'night'].includes(requestedTimeBand)) {
    return NextResponse.json({ ok: false, error: 'invalid_time_band' }, { status: 400 });
  }

  const { data: route, error: routeError } = await supabase
    .from('routes')
    .select('id')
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
    .select('fare_fair')
    .eq('route_id', route.id)
    .eq('time_band', timeBand)
    .maybeSingle();

  if (quoteError) {
    return NextResponse.json({ ok: false, error: 'db_error', details: quoteError.message }, { status: 500 });
  }

  const fair = Number(quote?.fare_fair ?? 0);
  const computedVerdict = fair > 0 ? verdict(paidAmount, fair) : 'unknown';

  const { data: inserted, error: insertError } = await supabase
    .from('fare_feedback')
    .insert({
      route_id: route.id,
      paid_amount: paidAmount,
      time_band: timeBand,
      language,
    })
    .select('id')
    .single();

  if (insertError) {
    return NextResponse.json({ ok: false, error: 'db_error', details: insertError.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      ok: true,
      feedback_id: inserted.id,
      verdict: computedVerdict,
      fair_price: fair || null,
      paid_amount: paidAmount,
    },
    { status: 201 }
  );
}
