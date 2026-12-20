import type { Game } from '@/types/card';

export const GAME_LABELS: Record<Game, string> = {
  mtg: 'Magic: The Gathering',
  yugioh: 'Yu-Gi-Oh!',
  hololive: 'Hololive',
};

export const GAMES: { key: Game; label: string }[] = [
  { key: 'mtg', label: GAME_LABELS.mtg },
  { key: 'yugioh', label: GAME_LABELS.yugioh },
  { key: 'hololive', label: GAME_LABELS.hololive },
];

export function gameLabel(game: string): string {
  return GAME_LABELS[game as Game] ?? game;
}
