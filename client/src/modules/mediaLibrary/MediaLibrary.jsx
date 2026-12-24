import { useEffect, useState } from 'react';
import { api } from './mediaApi';
import SymbolModal from './SymbolModal';
import './MediaLibrary.css';

// Temporary page for testing the form. step 6 replaces it with the full page.
export default function MediaLibrary() {
  const [categories, setCategories] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [modal, setModal] = useState(null); // { item }
  const [message, setMessage] = useState('');

  const loadLibrary = async () => {
    try {
      setCategories(await api('/media-library/categories'));
      setSymbols(await api('/media-library/symbols'));
    } catch (err) {
      setMessage(err.message);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, []);

  const handleSaved = (text) => {
    setModal(null);
    setMessage(text);
    loadLibrary();
  };

  return (
    <main className="ml-page">
      <button className="ml-btn ml-btn-primary" onClick={() => setModal({ item: null })}>＋ Add Symbol</button>
      <p>{message}</p>

      <div className="ml-symbol-grid">
        {symbols.map((symbol) => (
          <article className="ml-symbol-card" key={symbol.id}>
            <div className="ml-symbol-art">
              <img src={symbol.imagePath} alt={symbol.name} />
            </div>
            <h3>{symbol.name}</h3>
            <button className="ml-btn ml-btn-light" onClick={() => setModal({ item: symbol })}>Edit</button>
          </article>
        ))}
      </div>

      {modal && (
        <SymbolModal
          symbol={modal.item}
          categories={categories}
          onSaved={handleSaved}
          onClose={() => setModal(null)}
        />
      )}
    </main>
  );
}