'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Binder } from '@/types/card';

interface Props {
  itemId: number;
  binders: Binder[];
  memberIds: number[];
}

export default function BinderEditor({ itemId, binders, memberIds }: Props) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  const members = binders.filter((b) => memberIds.includes(b.id));
  const available = binders.filter((b) => !memberIds.includes(b.id));

  async function change(binderId: number, method: 'POST' | 'DELETE') {
    setPending(true);
    try {
      const isAdd = method === 'POST';
      await fetch(isAdd ? `/api/binders/${binderId}/items` : `/api/binders/${binderId}/items/${itemId}`, {
        method,
        headers: isAdd ? { 'Content-Type': 'application/json' } : undefined,
        body: isAdd ? JSON.stringify({ collection_item_id: itemId }) : undefined,
      });
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="d-flex flex-wrap align-items-center gap-1">
      {members.map((binder) => (
        <span key={binder.id} className="badge rounded-pill text-bg-secondary d-inline-flex align-items-center gap-1">
          {binder.name}
          <button
            type="button"
            onClick={() => change(binder.id, 'DELETE')}
            disabled={pending}
            aria-label={`Remove from ${binder.name}`}
            className="btn-close btn-close-white"
            style={{ fontSize: '0.55rem' }}
          />
        </span>
      ))}
      {available.length > 0 && (
        <select
          value=""
          onChange={(e) => change(Number(e.target.value), 'POST')}
          disabled={pending}
          aria-label="Add to binder"
          className="form-select form-select-sm rounded-pill"
          style={{ width: 110 }}
        >
          <option value="">+ binder</option>
          {available.map((binder) => (
            <option key={binder.id} value={binder.id}>
              {binder.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
