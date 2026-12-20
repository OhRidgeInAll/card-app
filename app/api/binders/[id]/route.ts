import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseId } from '@/lib/api';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const binderId = parseId((await params).id);
  if (binderId === null) {
    return NextResponse.json({ error: 'Invalid binder id' }, { status: 400 });
  }

  // Cascades to binder_items; the cards themselves stay in the collection.
  const result = db.prepare(`DELETE FROM binders WHERE id = ?`).run(binderId);
  if (result.changes === 0) {
    return NextResponse.json({ error: 'Binder not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
