import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseId } from '@/lib/api';

interface RouteParams {
  params: Promise<{ cardId: string; tagId: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { cardId: cardIdParam, tagId: tagIdParam } = await params;
  const cardId = parseId(cardIdParam);
  const tagId = parseId(tagIdParam);
  if (cardId === null || tagId === null) {
    return NextResponse.json({ error: 'Invalid card or tag id' }, { status: 400 });
  }

  db.prepare(`DELETE FROM card_tags WHERE card_id = ? AND tag_id = ?`).run(cardId, tagId);

  return NextResponse.json({ ok: true });
}
