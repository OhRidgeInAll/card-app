import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseId } from '@/lib/api';

interface RouteParams {
  params: Promise<{ id: string; tagId: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { id, tagId: tagIdParam } = await params;
  const deckId = parseId(id);
  const tagId = parseId(tagIdParam);
  if (deckId === null || tagId === null) {
    return NextResponse.json({ error: 'Invalid deck or tag id' }, { status: 400 });
  }

  db.prepare(`DELETE FROM deck_tags WHERE deck_id = ? AND tag_id = ?`).run(deckId, tagId);

  return NextResponse.json({ ok: true });
}
