import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { GAME_LABELS } from '@/lib/games';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const game = body?.game;

  if (!name || !(game in GAME_LABELS)) {
    return NextResponse.json({ error: 'name and a valid game are required' }, { status: 400 });
  }

  const result = db.prepare(`INSERT INTO binders (name, game) VALUES (?, ?) ON CONFLICT DO NOTHING`).run(name, game);
  if (result.changes === 0) {
    return NextResponse.json({ error: 'A binder with that name already exists' }, { status: 409 });
  }

  return NextResponse.json({ ok: true, binder_id: result.lastInsertRowid });
}
