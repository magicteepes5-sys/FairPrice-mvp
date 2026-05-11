import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '../../../lib/supabase';

export async function GET(req: NextRequest) {
  const city = req.nextUrl.searchParams.get('city') || 'Marrakech';
  const supabase = getSupabaseClient();

  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'missing_env' }, { status: 500 });
  }

  const { data, error } = await supabase
    .from('routes')
    .select('id, city, from_label, to_label, canonical_key')
    .eq('city', city)
    .eq('active', true)
    .order('from_label', { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: 'db_error', details: error.message }, { status: 500 });
  }

  return NextResponse.json({ city, routes: data ?? [] }, { status: 200 });
}
