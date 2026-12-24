const LOCALE = 'en-GB';
const TIME_ZONE = 'Asia/Kuala_Lumpur';

export const formatDay = (day, options = { day: 'numeric', month: 'short' }) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(LOCALE, { ...options, timeZone: 'UTC' });

export const formatDate = (time) =>
  new Date(time).toLocaleDateString(LOCALE, {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: TIME_ZONE
  });

export const formatTime = (time) =>
  new Date(time).toLocaleTimeString(LOCALE, {
    hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE
  });

export const formatStat = (value, unit = '') => {
  if (value === null || value === undefined) return '–';
  return unit === '%' ? `${value}%` : `${value}${unit && ` ${unit}`}`;
};