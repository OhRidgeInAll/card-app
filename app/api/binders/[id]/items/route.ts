import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseId } from '@/lib/api';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const binderId = parseId((await params).id);
  const body = await request.json();
  const itemId = parseId(String(body?.collection_item_id));

  if (binderId === null || itemId === null) {
    return NextResponse.json({ error: 'Invalid binder or collection item id' }, { status: 400 });
  }

  // A binder only holds collection rows of its own game.
  const sameGame = db
    .prepare(
      `SELECT 1
       FROM binders b
       JOIN collection_items ci ON ci.id = ?
       JOIN cards c ON c.id = ci.card_id AND c.game = b.game
       WHERE b.id = ?`
    )
    .get(itemId, binderId);
  if (!sameGame) {
    return NextResponse.json({ error: 'Binder or collection item not found for this game' }, { status: 404 });
  }

  db.prepare(`INSERT INTO binder_items (binder_id, collection_item_id) VALUES (?, ?) ON CONFLICT DO NOTHING`).run(
    binderId,
    itemId
  );

  return NextResponse.json({ ok: true });
}
