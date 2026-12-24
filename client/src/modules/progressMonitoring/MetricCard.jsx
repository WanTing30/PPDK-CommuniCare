import { useState } from 'react';
import SymbolPicture from './SymbolPicture';
import { formatDay, formatStat } from './format';

function Change({ value, previous, unit }) {
  if (typeof value !== 'number' || typeof previous !== 'number') {
    return <small>No earlier data to compare</small>;
  }
  const change = Math.round((value - previous) * 10) / 10;
  if (change === 0) return <small>Same as the period before</small>;
  return (
    <small>
      {change > 0 ? '▲' : '▼'} {Math.abs(change)}{unit === '%' ? ' points' : ''} from{' '}
      {formatStat(previous, unit)}
    </small>
  );
}

function Stats({ data }) {
  return (
    <dl className="pm-stats">
      {data.map((stat) => (
        <div key={stat.id}>
          <dt>{stat.label}</dt>
          <dd>{formatStat(stat.value, stat.unit)}</dd>
          <Change {...stat} />
        </div>
      ))}
    </dl>
  );
}

function Series({ data, title }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...data.map((point) => point.value));
  const total = data.reduce((sum, point) => sum + point.value, 0);
  if (total === 0) return <Empty />;

  const point = data[active];
  return (
    <>
      <div
        className="pm-series"
        role="img"
        aria-label={`${title}: ${total} in total, highest day ${max}`}
        onMouseLeave={() => setActive(null)}
      >
        <span className="pm-series-max">{max}</span>
        {data.map(({ label, value }, index) => (
          <div
            key={label}
            className={`pm-column ${active === index ? 'is-active' : ''}`}
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            {value > 0 && <span style={{ height: `${(value / max) * 100}%` }} />}
          </div>
        ))}
        {point && (
          <div
            className="pm-tooltip"
            style={{ left: `${Math.min(92, Math.max(8, ((active + 0.5) / data.length) * 100))}%` }}
          >
            <strong>{point.value}</strong> {formatDay(point.label)}
          </div>
        )}
      </div>
      <div className="pm-axis">
        <span>{formatDay(data[0].label)}</span>
        <span>{formatDay(data[data.length - 1].label)}</span>
      </div>
      <details className="pm-details">
        <summary>Show as table</summary>
        <table className="pm-table">
          <thead><tr><th>Day</th><th>Total</th></tr></thead>
          <tbody>
            {data.filter(({ value }) => value > 0).map(({ label, value }) => (
              <tr key={label}><td>{formatDay(label)}</td><td>{value}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

function Bars({ data }) {
  const max = Math.max(...data.map((item) => item.value));
  const hasPictures = data.some((item) => item.image || item.emoji);
  return (
    <ol className="pm-bars">
      {data.map((item) => (
        <li key={item.label}>
          {hasPictures && <SymbolPicture image={item.image} emoji={item.emoji} />}
          <span className="pm-bar-label">{item.label}</span>
          <span className="pm-bar-track">
            <span className="pm-bar" style={{ width: `${(item.value / max) * 100}%` }} />
            <span>{item.value}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Empty() {
  return <p className="pm-muted">No data in this period.</p>;
}

const VIEWS = { stats: Stats, series: Series, bars: Bars };

// Draws any metric by its kind, so a new metric on the server needs no change here
export default function MetricCard({ metric }) {
  const View = VIEWS[metric.kind];
  return (
    <section className="pm-card">
      <h2>{metric.title}</h2>
      {metric.failed || !View ? (
        <p className="pm-muted">This part could not be calculated.</p>
      ) : metric.data.length === 0 ? (
        <Empty />
      ) : (
        <View data={metric.data} title={metric.title} />
      )}
    </section>
  );
}