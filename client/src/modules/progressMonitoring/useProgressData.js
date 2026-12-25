import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchAndSave, getErrorType, getSaved, logout } from './progressApi';

const RETRY_MS = 15000;

// Shows the saved copy at once, then replaces it with the latest data.
// While the connection is down it keeps the copy and tries again by itself.
// A new version number loads the same url again, for example after saving a note.
export default function useProgressData(url, version = 0) {
  const navigate = useNavigate();
  const [state, setState] = useState({ url: null });

  useEffect(() => {
    let active = true;
    let timer;

    const load = async () => {
      clearTimeout(timer);
      try {
        const entry = await fetchAndSave(url);
        if (active) setState({ url, ...entry, error: null });
      } catch (err) {
        if (!active) return;
        const error = getErrorType(err);

        if (error === 'login') {
          logout();
          navigate('/teacher/login');
          return;
        }
        const saved = error === 'offline' ? getSaved(url) : null;
        setState({ url, data: saved?.data, savedAt: saved?.savedAt, error });
        if (error === 'offline') timer = setTimeout(load, RETRY_MS);
      }
    };

    load();
    window.addEventListener('online', load);

    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener('online', load);
    };
  }, [url, version, navigate]);

  // Just after switching to another url, the state still belongs to the old one
  if (state.url !== url) {
    const saved = getSaved(url);
    return { data: saved?.data, savedAt: saved?.savedAt, error: null };
  }
  return state;
}