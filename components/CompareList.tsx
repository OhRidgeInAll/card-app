'use client';

import { useState } from 'react';
import type { Game } from '@/types/card';
import { GAME_CONFIG } from '@/lib/game-config';

interface CompareRow {
  name: string;
  set_code: string | null;
  image_url: string | null;
  quantity: number;
  owned: number;
  missing: number;
  price: number | null;
  price_label: string | null;
  line_cost: number | null;
}

interface CompareTotals {
  missing: number;
  priced_missing: number;
  unpriced_missing: number;
  cost: number;
}

interface CompareResult {
  rows: CompareRow[];
  not_found: string[];
  failed: string[];
  totals: CompareTotals;
}

interface Props {
  game: Game;
}

function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}

export default function CompareList({ game }: Props) {
  const { importPlaceholder, errorSource } = GAME_CONFIG[game];
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!text.trim()) {
      setError('Paste a decklist first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, game }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Compare failed');
        return;
      }

      setResult(data);
    } finally {
      setSubmitting(false);
    }
  }

  const totals = result?.totals;
  const rows = result?.rows ?? [];

  return (
    <div style={{ maxWidth: 860 }}>
      <h1 className="h4 fw-semibold mb-3">Shopping list</h1>

      <p className="text-secondary small mb-3">
        Paste a decklist to see what you already own and what the rest would cost to buy.
        Nothing is saved — this is just a price check against your collection.
      </p>

      <form onSubmit={handleSubmit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          placeholder={importPlaceholder}
          className="form-control font-monospace small"
        />

        {error && <p className="text-danger mt-3">{error}</p>}

        <button type="submit" disabled={submitting} className="btn btn-primary mt-3">
          {submitting ? 'Comparing… this can take a bit for long lists' : 'Compare to collection'}
        </button>
      </form>

      {result && (
        <div className="mt-4">
          {totals && (
            <div className="card mb-3">
              <div className="card-body">
                <div className="d-flex flex-wrap gap-4 align-items-baseline">
                  <div>
                    <div className="small text-secondary">Cards to acquire</div>
                    <div className="fs-5 fw-semibold">
                      {totals.missing} card{totals.missing === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div>
                    <div className="small text-secondary">Estimated cost</div>
                    <div className="fs-5 fw-semibold">
                      {totals.unpriced_missing > 0 ? '≥ ' : ''}
                      {formatMoney(totals.cost)}
                    </div>
                  </div>
                  {totals.unpriced_missing > 0 && (
                    <div className="small text-secondary align-self-center">
                      {totals.unpriced_missing} card{totals.unpriced_missing === 1 ? ' has' : 's have'} no
                      price data, so the total is a lower bound.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {rows.length > 0 ? (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th></th>
                    <th>Name</th>
                    <th>Needed</th>
                    <th>Owned</th>
                    <th>Missing</th>
                    <th className="text-end">Price</th>
                    <th className="text-end">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.name}>
                      <td>
                        {row.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={row.image_url}
                            alt={row.name}
                            width={32}
                            height={45}
                            loading="lazy"
                            decoding="async"
                            className="rounded"
                          />
                        ) : null}
                      </td>
                      <td>
                        <div>{row.name}</div>
                        {row.set_code && (
                          <div className="small text-secondary">{row.set_code.toUpperCase()}</div>
                        )}
                      </td>
                      <td>{row.quantity}</td>
                      <td>{row.owned}</td>
                      <td>
                        {row.missing > 0 ? (
                          <span className="text-danger">{row.missing}</span>
                        ) : (
                          <span className="text-success">0</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        {row.price !== null ? formatMoney(row.price) : '—'}
                        {row.price_label && (
                          <span className="small text-secondary d-block">{row.price_label}</span>
                        )}
                      </td>
                      <td className="text-end text-nowrap">
                        {row.line_cost !== null ? formatMoney(row.line_cost) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-secondary">No cards could be resolved.</p>
          )}

          {result.failed.length > 0 && (
            <div className="mt-2">
              <p className="text-danger small mb-1">
                {result.failed.length} line{result.failed.length === 1 ? '' : 's'} kept failing to
                reach {errorSource} (likely a brief rate limit) — try pasting just these again:
              </p>
              <ul className="small text-secondary">
                {result.failed.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {result.not_found.length > 0 && (
            <div className="mt-2">
              <p className="text-danger small mb-1">
                Couldn&apos;t find a match for {result.not_found.length} line
                {result.not_found.length === 1 ? '' : 's'} — these aren&apos;t included in the totals:
              </p>
              <ul className="small text-secondary">
                {result.not_found.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
