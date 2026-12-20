import { NextRequest, NextResponse } from 'next/server';
import { compareDecklist } from '@/lib/compare';
import type { Game } from '@/types/card';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { text, game } = body as { text?: string; game?: Game };
  const resolvedGame: Game = game ?? 'mtg';

  if (!text || !text.trim()) {
    return NextResponse.json({ error: 'text is required' }, { status: 400 });
  }

  if (resolvedGame !== 'mtg' && resolvedGame !== 'yugioh') {
    return NextResponse.json({ error: 'game must be mtg or yugioh' }, { status: 400 });
  }

  const result = await compareDecklist(text, resolvedGame);
  return NextResponse.json(result);
}
