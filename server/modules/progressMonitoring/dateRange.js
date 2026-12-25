// Dates are stored in UTC, but teachers read the dashboard in Malaysian time.
const TIME_ZONE_OFFSET = '+8 hours';
const OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366;

const toDay = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day, count) => toDay(Date.parse(day) + count * DAY_MS);
const today = () => toDay(Date.now() + OFFSET_MS);

const isDay = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  toDay(Date.parse(value)) === value;

const countDays = ({ from, to }) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;

// Accepts ?days=30, or ?from=2026-12-01&to=2026-12-24. Returns null if invalid.
function readRange(query = {}) {
  if (query.from !== undefined || query.to !== undefined) {
    const range = { from: query.from, to: query.to };
    if (!isDay(range.from) || !isDay(range.to)) return null;

    const days = countDays(range);
    return days >= 1 && days <= MAX_DAYS ? range : null;
  }

  const days = query.days === undefined ? 30 : Number(query.days);
  if (!Number.isInteger(days) || days < 1 || days > MAX_DAYS) return null;

  const to = today();
  return { from: addDays(to, 1 - days), to };
}

// The period of the same length just before this one, used to show progress
function previousRange(range) {
  const days = countDays(range);
  return { from: addDays(range.from, -days), to: addDays(range.from, -1) };
}

function listDays(range) {
  return Array.from({ length: countDays(range) }, (_, i) => addDays(range.from, i));
}

module.exports = { TIME_ZONE_OFFSET, readRange, previousRange, listDays };