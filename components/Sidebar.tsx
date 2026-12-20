'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Game } from '@/types/card';
import { GAMES } from '@/lib/games';

interface ViewDef {
  segment: string;
  label: string;
  games?: Game[];
}

const VIEWS: ViewDef[] = [
  { segment: 'collection', label: 'Collection' },
  { segment: 'import', label: 'Bulk Entry' },
  { segment: 'compare', label: 'Shopping List', games: ['mtg', 'yugioh'] },
  { segment: 'add', label: 'Add Cards' },
  { segment: 'decks', label: 'Decks' },
];

interface Props {
  currentGame: Game;
}

export default function Sidebar({ currentGame }: Props) {
  const pathname = usePathname();
  const visibleViews = VIEWS.filter((view) => !view.games || view.games.includes(currentGame));

  return (
    <nav className="d-flex flex-column gap-4 p-3 border-end h-100">
      <div>
        <h6 className="text-uppercase text-secondary small fw-bold mb-2">Game</h6>
        <div className="list-group">
          {GAMES.map((g) => (
            <Link
              key={g.key}
              href={`/${g.key}/collection`}
              className={`list-group-item list-group-item-action ${g.key === currentGame ? 'active' : ''}`}
            >
              {g.label}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <h6 className="text-uppercase text-secondary small fw-bold mb-2">View</h6>
        <div className="list-group">
          {visibleViews.map((view) => {
            const href = `/${currentGame}/${view.segment}`;
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={view.segment}
                href={href}
                className={`list-group-item list-group-item-action ${active ? 'active' : ''}`}
              >
                {view.label}
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <h6 className="text-uppercase text-secondary small fw-bold mb-2">Tools</h6>
        <div className="list-group">
          <Link
            href="/life"
            className={`list-group-item list-group-item-action ${pathname.startsWith('/life') ? 'active' : ''}`}
          >
            Life Counter
          </Link>
        </div>
      </div>
    </nav>
  );
}
