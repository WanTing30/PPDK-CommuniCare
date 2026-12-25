import { useState } from 'react';
import useProgressData from './useProgressData';
import SymbolPicture from './SymbolPicture';
import { formatDate, formatTime } from './format';

const TYPES = [
  ['all', 'All'],
  ['symbol', 'Symbols'],
  ['activity', 'Activities']
];

export default function HistoryList({ studentId, days }) {
  const [type, setType] = useState('all');
  const [page, setPage] = useState(1);
  const { data, error } = useProgressData(
    `/students/${studentId}/history?days=${days}&type=${type}&page=${page}`
  );

  const groups = [];
  data?.items.forEach((item) => {
    const date = formatDate(item.time);
    if (groups.at(-1)?.date !== date) groups.push({ date, items: [] });
    groups.at(-1).items.push(item);
  });

  return (
    <section className="pm-card">
      <div className="pm-card-head">
        <h2>Communication history</h2>
        <div className="pm-periods" role="group" aria-label="History type">
          {TYPES.map(([value, label]) => (
            <button
              key={value}
              className="pm-btn"
              aria-pressed={type === value}
              onClick={() => { setType(value); setPage(1); }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {!data && (
        <p className="pm-muted">{error ? 'This page of the history is not saved offline.' : 'Loading…'}</p>
      )}
      {data?.items.length === 0 && <p className="pm-muted">No history in this period.</p>}

      {groups.map((group) => (
        <div key={group.date}>
          <h3>{group.date}</h3>
          <ul className="pm-history">
            {group.items.map((item) => (
              <li key={`${item.type}-${item.id}`}>
                <time dateTime={item.time}>{formatTime(item.time)}</time>
                <SymbolPicture image={item.image} emoji={item.emoji} />
                <strong>{item.label || 'Deleted symbol'}</strong>
                <span className="pm-muted">{item.source}</span>
                {item.is_correct !== null && (
                  <span className="pm-tag">{item.is_correct ? '✓ Correct' : 'Still learning'}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}

      {(page > 1 || data?.hasMore) && (
        <div className="pm-pager">
          <button className="pm-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Newer
          </button>
          <span>Page {page}</span>
          <button className="pm-btn" disabled={!data?.hasMore} onClick={() => setPage(page + 1)}>
            Older
          </button>
        </div>
      )}
    </section>
  );
}