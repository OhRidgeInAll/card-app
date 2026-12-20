'use client';

import { useEffect, useState } from 'react';

interface PlayerState {
  life: number;
  poison: number;
  commander: number;
}

const DEFAULT_START_LIFE = 20;
const LIFE_PRESETS = [20, 25, 30, 40, 8000];
const STORAGE_KEY = 'life-counter.start-life';

function loadStartLife(): number {
  if (typeof window === 'undefined') return DEFAULT_START_LIFE;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_START_LIFE;
}

export default function LifeCounter() {
  const [startLife, setStartLife] = useState<number>(DEFAULT_START_LIFE);
  const [players, setPlayers] = useState<[PlayerState, PlayerState]>([
    { life: DEFAULT_START_LIFE, poison: 0, commander: 0 },
    { life: DEFAULT_START_LIFE, poison: 0, commander: 0 },
  ]);
  const [flipped, setFlipped] = useState(false);

  // Load the saved start-life once after hydration (avoid an SSR/client mismatch).
  useEffect(() => {
    const saved = loadStartLife();
    if (saved !== DEFAULT_START_LIFE) applyStartLife(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyStartLife(n: number) {
    setStartLife(n);
    setPlayers([
      { life: n, poison: 0, commander: 0 },
      { life: n, poison: 0, commander: 0 },
    ]);
    if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, String(n));
  }

  function adjust(playerIndex: number, field: keyof PlayerState, delta: number) {
    setPlayers((prev) => {
      const next: [PlayerState, PlayerState] = [prev[0], prev[1]];
      const value = Math.max(0, next[playerIndex][field] + delta);
      next[playerIndex] = { ...next[playerIndex], [field]: value };
      return next;
    });
  }

  function reset() {
    setPlayers([
      { life: startLife, poison: 0, commander: 0 },
      { life: startLife, poison: 0, commander: 0 },
    ]);
  }

  const order: [0, 1] | [1, 0] = flipped ? [1, 0] : [0, 1];

  return (
    <div className="d-flex flex-column min-vh-100 p-3">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3 flex-wrap">
        <h1 className="h5 fw-semibold mb-0">Life Counter</h1>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setFlipped((f) => !f)}>
            Flip
          </button>
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={reset}>
            Reset
          </button>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 mb-4 flex-wrap">
        <span className="small text-secondary text-nowrap">Start life:</span>
        {LIFE_PRESETS.map((n) => (
          <button
            key={n}
            type="button"
            className={`btn btn-sm ${startLife === n ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => applyStartLife(n)}
          >
            {n}
          </button>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = (e.currentTarget.elements.namedItem('custom-life') as HTMLInputElement | null);
            const n = input ? Number(input.value) : NaN;
            if (Number.isFinite(n) && n > 0) applyStartLife(n);
          }}
          className="d-flex gap-1"
        >
          <input
            type="number"
            name="custom-life"
            min={1}
            placeholder="Custom"
            aria-label="Custom starting life"
            className="form-control form-control-sm"
            style={{ width: 96 }}
          />
          <button type="submit" className="btn btn-outline-secondary btn-sm">
            Set
          </button>
        </form>
      </div>

      <div className="flex-grow-1 d-flex flex-column gap-3">
        {order.map((playerIndex) => {
          const p = players[playerIndex];
          const label = `Player ${playerIndex + 1}`;
          return (
            <div key={playerIndex} className="card flex-grow-1">
              <div className="card-body d-flex flex-column justify-content-center gap-3 py-4">
                <div className="text-center text-uppercase text-secondary small fw-semibold">{label}</div>

                <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-lg px-3"
                    onClick={() => adjust(playerIndex, 'life', -5)}
                    aria-label={`${label} minus five life`}
                  >
                    −5
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-lg px-3"
                    onClick={() => adjust(playerIndex, 'life', -1)}
                    aria-label={`${label} minus one life`}
                  >
                    −1
                  </button>
                  <div
                    className="text-center fw-bold"
                    style={{ fontSize: '4rem', lineHeight: 1, minWidth: '7rem', fontVariantNumeric: 'tabular-nums' }}
                    aria-label={`${label} life total`}
                  >
                    {p.life}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-success btn-lg px-3"
                    onClick={() => adjust(playerIndex, 'life', 1)}
                    aria-label={`${label} plus one life`}
                  >
                    +1
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-success btn-lg px-3"
                    onClick={() => adjust(playerIndex, 'life', 5)}
                    aria-label={`${label} plus five life`}
                  >
                    +5
                  </button>
                </div>

                <div className="d-flex justify-content-center gap-4 flex-wrap">
                  <LifeStat
                    label="Poison"
                    value={p.poison}
                    onAdjust={(d) => adjust(playerIndex, 'poison', d)}
                  />
                  <LifeStat
                    label="Commander"
                    value={p.commander}
                    onAdjust={(d) => adjust(playerIndex, 'commander', d)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LifeStat({ label, value, onAdjust }: { label: string; value: number; onAdjust: (delta: number) => void }) {
  return (
    <div className="d-flex align-items-center gap-2">
      <span className="small text-secondary text-nowrap">{label}</span>
      <div className="btn-group btn-group-sm">
        <button type="button" className="btn btn-outline-secondary" onClick={() => onAdjust(-1)} aria-label={`${label} minus`}>
          −
        </button>
        <span
          className="btn btn-outline-secondary disabled"
          style={{ minWidth: '2.75rem', fontVariantNumeric: 'tabular-nums' }}
        >
          {value}
        </span>
        <button type="button" className="btn btn-outline-secondary" onClick={() => onAdjust(1)} aria-label={`${label} plus`}>
          +
        </button>
      </div>
    </div>
  );
}
