'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Binder, Game } from '@/types/card';

interface Props {
  game: Game;
  binders: Binder[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
}

export default function BinderBar({ game, binders, selectedId, onSelect }: Props) {
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selected = binders.find((b) => b.id === selectedId);

  async function createBinder(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setPending(true);
    setError(null);
    try {
      const res = await fetch('/api/binders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), game }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not create binder');
        return;
      }
      setName('');
      onSelect(data.binder_id);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  async function deleteBinder() {
    if (!selected || !window.confirm(`Delete binder "${selected.name}"? Its cards stay in your collection.`)) return;

    setPending(true);
    try {
      await fetch(`/api/binders/${selected.id}`, { method: 'DELETE' });
      onSelect(null);
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
      <select
        value={selectedId ?? ''}
        onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : null)}
        aria-label="Binder"
        className="form-select form-select-sm w-auto"
      >
        <option value="">All cards</option>
        {binders.map((binder) => (
          <option key={binder.id} value={binder.id}>
            {binder.name} ({binder.item_count})
          </option>
        ))}
      </select>

      {selected && (
        <button type="button" onClick={deleteBinder} disabled={pending} className="btn btn-link btn-sm text-danger p-0">
          delete binder
        </button>
      )}

      <form onSubmit={createBinder} className="d-flex gap-1 ms-auto">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New binder…"
          aria-label="New binder name"
          className="form-control form-control-sm"
          style={{ width: 160 }}
        />
        <button type="submit" disabled={pending || !name.trim()} className="btn btn-outline-primary btn-sm">
          Create
        </button>
      </form>

      {error && <span className="text-danger small w-100">{error}</span>}
    </div>
  );
}
