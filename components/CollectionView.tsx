'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import type { Binder, CollectionListItem, Game } from '@/types/card';
import { groupByTag, sortColumnNames } from '@/lib/group-by-tag';
import BinderBar from './BinderBar';
import BinderEditor from './BinderEditor';
import QuantityControls from './QuantityControls';
import PrintPicker from './PrintPicker';
import TagEditor from './TagEditor';

interface Props {
  game: Game;
  items: CollectionListItem[];
  allTags: string[];
  binders: Binder[];
}

type SortKey = 'name' | 'set' | 'condition' | 'quantity';
type SortDirection = 'asc' | 'desc';
type PageSize = number | 'all';

const PAGE_SIZE_OPTIONS: PageSize[] = [25, 50, 100, 250, 'all'];
const DEFAULT_PAGE_SIZE: PageSize = 50;

const BOARD_COLUMN_LIMIT = 100;

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function displaySet(item: CollectionListItem): string | null {
  return item.printing_set_code ?? item.set_code;
}

function displayImage(item: CollectionListItem): string | null {
  return item.printing_image_url ?? item.image_url;
}

function compareNullableText(a: string | null, b: string | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

function compare(a: CollectionListItem, b: CollectionListItem, key: SortKey): number {
  switch (key) {
    case 'set':
      return compareNullableText(displaySet(a), displaySet(b));
    case 'condition':
      return a.condition.localeCompare(b.condition);
    case 'quantity':
      return a.quantity_owned - b.quantity_owned;
    case 'name':
      return a.name.localeCompare(b.name);
  }
}

export default function CollectionView({ game, items, allTags, binders }: Props) {
  const [view, setView] = useState<'table' | 'board'>('table');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE);
  const [requestedPage, setRequestedPage] = useState(1);
  const [binderId, setBinderId] = useState<number | null>(null);

  // Keeps typing responsive: the input updates immediately, the table catches up.
  const deferredQuery = useDeferredValue(query);

  const binderItems = useMemo(
    () => (binderId === null ? items : items.filter((item) => item.binder_ids.includes(binderId))),
    [items, binderId]
  );

  const searchable = useMemo(
    () =>
      binderItems.map((item) => ({
        item,
        haystack: [item.name, displaySet(item), item.condition, ...item.tags.map((t) => t.label)]
          .filter(Boolean)
          .join(' ')
          .toLowerCase(),
      })),
    [binderItems]
  );

  // Space-separated terms are ANDed, so "bolt nm" narrows rather than widens.
  const visible = useMemo(() => {
    const terms = deferredQuery.toLowerCase().split(/\s+/).filter(Boolean);
    const matched =
      terms.length === 0
        ? binderItems
        : searchable
            .filter((entry) => terms.every((term) => entry.haystack.includes(term)))
            .map((entry) => entry.item);

    const direction = sortDirection === 'asc' ? 1 : -1;
    return [...matched].sort((a, b) => {
      const primary = compare(a, b, sortKey) * direction;
      // Name is always the ascending tiebreaker.
      return primary !== 0 || sortKey === 'name' ? primary : a.name.localeCompare(b.name);
    });
  }, [binderItems, searchable, deferredQuery, sortKey, sortDirection]);

  const perPage = pageSize === 'all' ? Math.max(visible.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  // Clamped so narrowing the results can't leave the page past the end.
  const page = Math.min(requestedPage, totalPages);
  const firstIndex = (page - 1) * perPage;
  const pageItems = visible.slice(firstIndex, firstIndex + perPage);

  function sortBy(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
    setRequestedPage(1);
  }

  function search(value: string) {
    setQuery(value);
    setRequestedPage(1);
  }

  function changePageSize(value: PageSize) {
    setPageSize(value);
    setRequestedPage(1);
  }

  function selectBinder(id: number | null) {
    setBinderId(id);
    setRequestedPage(1);
  }

  if (items.length === 0) {
    return <p className="text-secondary">No cards yet. Add your first one.</p>;
  }

  const columns = groupByTag(visible);
  const columnNames = sortColumnNames(Array.from(columns.keys()));
  const totalCopies = visible.reduce((sum, item) => sum + item.quantity_owned, 0);

  return (
    <div>
      <BinderBar game={game} binders={binders} selectedId={binderId} onSelect={selectBinder} />

      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <div className="btn-group btn-group-sm" role="group">
          <button
            type="button"
            className={`btn ${view === 'table' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setView('table')}
          >
            Table
          </button>
          <button
            type="button"
            className={`btn ${view === 'board' ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => setView('board')}
          >
            Board (by tag)
          </button>
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search name, set, condition, tag..."
          aria-label="Search collection"
          className="form-control form-control-sm flex-grow-1"
          style={{ maxWidth: 320 }}
        />

        {view === 'table' && (
          <select
            value={String(pageSize)}
            onChange={(e) => changePageSize(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            aria-label="Cards per page"
            className="form-select form-select-sm w-auto"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={String(size)} value={String(size)}>
                {size === 'all' ? 'Show all' : `${size} per page`}
              </option>
            ))}
          </select>
        )}
      </div>

      <p className="text-secondary small mb-2">
        {visible.length === binderItems.length
          ? `${plural(binderItems.length, 'row')}, ${plural(totalCopies, 'card')}`
          : `${visible.length} of ${plural(binderItems.length, 'row')}, ${plural(totalCopies, 'card')}`}
        {view === 'table' && visible.length > pageItems.length
          ? ` — showing ${firstIndex + 1}–${firstIndex + pageItems.length}`
          : ''}
      </p>

      {visible.length === 0 ? (
        <p className="text-secondary">No cards match that search.</p>
      ) : view === 'table' ? (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th></th>
                  <SortableHeader
                    label="Name"
                    sortKey="name"
                    activeKey={sortKey}
                    direction={sortDirection}
                    onSort={sortBy}
                  />
                  <SortableHeader
                    label="Set"
                    sortKey="set"
                    activeKey={sortKey}
                    direction={sortDirection}
                    onSort={sortBy}
                  />
                  <SortableHeader
                    label="Condition"
                    sortKey="condition"
                    activeKey={sortKey}
                    direction={sortDirection}
                    onSort={sortBy}
                  />
                  <SortableHeader
                    label="Qty"
                    sortKey="quantity"
                    activeKey={sortKey}
                    direction={sortDirection}
                    onSort={sortBy}
                  />
                  <th>Tags</th>
                  <th>Binders</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item) => {
                  const image = displayImage(item);
                  return (
                    <tr key={item.id}>
                      <td>
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image}
                            alt={item.name}
                            width={32}
                            height={45}
                            loading="lazy"
                            decoding="async"
                            className="rounded"
                            style={{ objectFit: 'contain' }}
                          />
                        ) : (
                          <div className="rounded bg-body-secondary" style={{ width: 32, height: 45 }} />
                        )}
                      </td>
                      <td>{item.name}</td>
                      <td>{displaySet(item) ?? '—'}</td>
                      <td>{item.condition}</td>
                      <td>
                        <QuantityControls itemId={item.id} quantity={item.quantity_owned} />
                        {item.game === 'mtg' && (
                          <PrintPicker itemId={item.id} cardName={item.name} quantityOwned={item.quantity_owned} />
                        )}
                      </td>
                      <td style={{ minWidth: 180 }}>
                        <TagEditor kind="card" entityId={item.card_id} tags={item.tags} allTags={allTags} />
                      </td>
                      <td style={{ minWidth: 180 }}>
                        <BinderEditor itemId={item.id} binders={binders} memberIds={item.binder_ids} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav className="d-flex align-items-center gap-2" aria-label="Collection pages">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setRequestedPage(page - 1)}
                disabled={page <= 1}
              >
                Prev
              </button>
              <span className="small text-secondary">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setRequestedPage(page + 1)}
                disabled={page >= totalPages}
              >
                Next
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="d-flex gap-3 overflow-auto pb-3">
          {columnNames.map((columnName) => {
            const columnItems = columns.get(columnName)!;
            const shown = columnItems.slice(0, BOARD_COLUMN_LIMIT);
            return (
              <div key={columnName} className="card" style={{ minWidth: 200, flexShrink: 0 }}>
                <div className="card-header d-flex justify-content-between align-items-center py-2">
                  <span className="fw-semibold small">{columnName}</span>
                  <span className="text-secondary small">{columnItems.length}</span>
                </div>
                <ul className="list-group list-group-flush">
                  {shown.map((item) => (
                    <li key={item.id} className="list-group-item d-flex justify-content-between small py-2">
                      <span>{item.name}</span>
                      <span className="text-secondary">&times;{item.quantity_owned}</span>
                    </li>
                  ))}
                  {columnItems.length > shown.length && (
                    <li className="list-group-item small py-2 text-secondary">
                      + {columnItems.length - shown.length} more &mdash; search to narrow this down
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface SortableHeaderProps {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  direction: SortDirection;
  onSort: (key: SortKey) => void;
}

function SortableHeader({ label, sortKey, activeKey, direction, onSort }: SortableHeaderProps) {
  const active = sortKey === activeKey;
  return (
    <th aria-sort={active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold text-body"
      >
        {label}
        <span className={`ms-1 ${active ? '' : 'opacity-25'}`} aria-hidden="true">
          {active && direction === 'desc' ? '▼' : '▲'}
        </span>
      </button>
    </th>
  );
}
