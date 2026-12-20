import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseId } from '@/lib/api';

interface RouteParams {
  params: Promise<{ id: string; itemId: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { id, itemId } = await params;
  const binderId = parseId(id);
  const collectionItemId = parseId(itemId);
  if (binderId === null || collectionItemId === null) {
    return NextResponse.json({ error: 'Invalid binder or collection item id' }, { status: 400 });
  }

  db.prepare(`DELETE FROM binder_items WHERE binder_id = ? AND collection_item_id = ?`).run(binderId, collectionItemId);

  return NextResponse.json({ ok: true });
}
