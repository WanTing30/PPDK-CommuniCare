import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './MediaLibrary.css';

const STARTER_CATEGORIES = ['All Symbols', 'Basic Needs', 'Emotions', 'Food & Drink'];

const STARTER_SYMBOLS = [
  { id: 1, name: 'Water', category: 'Basic Needs', description: 'I want to drink water', emoji: '💧', hasAudio: true },
  { id: 2, name: 'Help', category: 'Basic Needs', description: 'I need help', emoji: '🙋', hasAudio: true },
  { id: 3, name: 'Happy', category: 'Emotions', description: 'I feel happy', emoji: '😊', hasAudio: true },
  { id: 4, name: 'Sad', category: 'Emotions', description: 'I feel sad', emoji: '😢', hasAudio: true },
  { id: 5, name: 'Apple', category: 'Food & Drink', description: 'I want an apple', emoji: '🍎', hasAudio: false },
  { id: 6, name: 'Bread', category: 'Food & Drink', description: 'I want bread', emoji: '🍞', hasAudio: false },
  { id: 7, name: 'Toilet', category: 'Basic Needs', description: 'I need to use the toilet', emoji: '🚻', hasAudio: false },
  { id: 8, name: 'Angry', category: 'Emotions', description: 'I feel angry', emoji: '😠', hasAudio: false },
];

const EMPTY_FORM = { name: '', category: 'Basic Needs', description: '', imageName: '' };
const SYMBOL_EMOJIS = ['⭐', '💧', '🙋', '😊', '😢', '😠', '🍎', '🍞', '🚻', '🏠', '👨', '👩', '🎵', '📖', '🏃', '❤️'];

export default function MediaLibrary() {
  const navigate = useNavigate();
  const [symbols, setSymbols] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Symbols');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  let teacherName = 'Teacher';
  try {
    const teacherInfo = JSON.parse(localStorage.getItem('teacherInfo') || 'null');
    teacherName = teacherInfo?.name || localStorage.getItem('teacherName') || 'Teacher';
  } catch {
    teacherName = localStorage.getItem('teacherName') || 'Teacher';
  }

  useEffect(() => {
    const fetchLibraryData = async () => {
      try {
        const token = localStorage.getItem('teacherToken');

        const headers = {
          Authorization: `Bearer ${token}`
        };

        const [categoryResponse, symbolResponse] = await Promise.all([
          fetch('http://localhost:5000/api/media-library/categories', {
            headers
          }),
          fetch('http://localhost:5000/api/media-library/symbols', {
            headers
          })
        ]);

        if (!categoryResponse.ok || !symbolResponse.ok) {
          throw new Error('Failed to load media library data');
        }

        const categoryData = await categoryResponse.json();
        const symbolData = await symbolResponse.json();

        setCategories(
          categoryData.map(category => category.category_name)
        );

        setCategoryOptions(
          categoryData.map(category => ({
            id: category.category_id,
            name: category.category_name
          }))
        );

        setSymbols(
          symbolData.map(symbol => ({
            id: symbol.id,
            name: symbol.name,
            category: symbol.category,
            description: symbol.description || '',
            imagePath: symbol.imagePath,
            audioID: symbol.audioID,
            hasAudio: Boolean(symbol.hasAudio),
            audioPath: symbol.audioPath,
            audioType: symbol.audioType,
            durationSec: symbol.durationSec
          }))
        );

      } catch (err) {
        console.error('Failed to load media library', err);
        setError(err.message);

      } finally {
        setLoading(false);
      }
    };

    fetchLibraryData();
  }, []);

  const filteredSymbols = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return symbols.filter((symbol) => {
      const matchesCategory = activeCategory === 'All Symbols' || symbol.category === activeCategory;
      const matchesSearch = !query ||
        symbol.name.toLowerCase().includes(query) ||
        symbol.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [symbols, activeCategory, searchTerm]);

  const audioCount = symbols.filter((symbol) => symbol.hasAudio).length;

  const openAddModal = () => {
    setEditingId(null);
    setSaveError('');

    setForm({
      ...EMPTY_FORM,
      category: categoryOptions[0]?.name || ''
    });

    setModalOpen(true);
  };

  const openEditModal = (symbol) => {
    setEditingId(symbol.id);
    setForm({
      name: symbol.name,
      category: symbol.category,
      description: symbol.description,
      imageName: symbol.imagePath
        ? symbol.imagePath.split('/').pop()
        :''
    });

    setSaveError('');
    setModalOpen(true);
  };

  const handleSaveSymbol = async (event) => {
    event.preventDefault();

    const cleanName = form.name.trim();

    if (!cleanName) {
      setSaveError('Symbol name is required.');
      return;
    }

    if (editingId !== null) {
      setSymbols((current) => current.map((symbol) =>
        symbol.id === editingId ? { ...symbol, name: cleanName, category: form.category, description: form.description.trim() } : symbol
      )
    );

    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSaveError('');
    return;
  }

  const cleanImageName = form.imageName.trim();

  if (!cleanImageName) {
    setSaveError('Picture filename is required.');
    return;
  }

  try {
    setSaving(true);
    setSaveError('');

    const token = localStorage.getItem('teacherToken');

    if (!token) {
      throw new Error('Teacher login required. Please log in again.');
    }

    // get selected category ID
    const selectedCategory = categoryOptions.find(
      (category) => category.name === form.category
    );

    if (!selectedCategory) {
      throw new Error('Please select a valid category.');
    }

    // send new symbol to backend
    const response = await fetch(
      'http://localhost:5000/api/media-library/symbols',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },

        body: JSON.stringify({
          symbol_name: cleanName,
          category_id: selectedCategory.id,
          image_name: cleanImageName,
          description: form.description.trim()
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create picture symbol');
    }

    const createdSymbol = data.symbol;

    // add newly created symbol to the interface
    setSymbols((current) => [
      ...current,
      {
        id: createdSymbol.symbol_id,
        name: createdSymbol.symbol_name,
        category: selectedCategory.name,
        description: createdSymbol.description || '',
        imagePath: createdSymbol.image_path,
        audioID: createdSymbol.audio_id,
        hasAudio: Boolean(createdSymbol.audio_id),
        audioPath: null,
        audioType: null,
        durationSec: null
      }
    ]);

    //close modal and reset form
    setModalOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSaveError('');

    alert('Picture symbol created successfully!');

  } catch (err) {
    console.error('Failed to save picture symbol:', err);
    setSaveError(err.message);

  } finally {
    setSaving(false);
  }
};

  const handleDeleteSymbol = (symbol) => {
    if (!window.confirm(`Delete the “${symbol.name}” symbol from this preview?`)) return;
    setSymbols((current) => current.filter((item) => item.id !== symbol.id));
  };

  const handleLogout = () => {
    localStorage.removeItem('teacherToken');
    localStorage.removeItem('teacherName');
    localStorage.removeItem('teacherInfo');
    navigate('/teacher/login');
  };

  return (
    <main className="ml-page">
      <div className="ml-glow ml-glow-one" />
      <div className="ml-glow ml-glow-two" />

      <div className="ml-container">
        <header className="ml-header">
          <div className="ml-heading-copy">
            <span className="ml-eyebrow">PPDK CommuniCare · Teacher Portal</span>
            <h1>Picture &amp; Audio Library</h1>
            <p>Manage the visual symbols and audio resources used in communication.</p>
            <span className="ml-welcome">Welcome, {teacherName}</span>
          </div>
          <div className="ml-header-actions">
            <button className="ml-btn ml-btn-light" onClick={() => navigate('/teacher/profiles')}>
              ← Student Profiles
            </button>
            <button className="ml-btn ml-btn-light" onClick={() => navigate('/')}>
              Child View
            </button>
            <button className="ml-btn ml-btn-danger" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <div className="ml-preview-notice">
          <span className="ml-notice-icon">ⓘ</span>
          <span>
            <strong>Database connected: </strong>
            New picture symbols are saved permanently.
            Edit and Delete integration is still in progress.
          </span>
        </div>

        <section className="ml-stat-grid" aria-label="Library summary">
          <article className="ml-stat-card">
            <span className="ml-stat-icon ml-stat-teal">▧</span>
            <div><p>Total picture symbols</p><strong>{symbols.length}</strong></div>
          </article>
          <article className="ml-stat-card">
            <span className="ml-stat-icon ml-stat-purple">▦</span>
            <div><p>Categories</p><strong>{categories.length}</strong></div>
          </article>
          <article className="ml-stat-card">
            <span className="ml-stat-icon ml-stat-blue">♫</span>
            <div><p>Symbols with audio</p><strong>{audioCount}</strong></div>
          </article>
          <article className="ml-stat-card">
            <span className="ml-stat-icon ml-stat-orange">♡</span>
            <div><p>Personalised symbols</p><strong>0</strong><small>Next development step</small></div>
          </article>
        </section>

        <section className="ml-workspace">
          <aside className="ml-sidebar">
            <div className="ml-sidebar-heading">LIBRARY</div>
            <button className="ml-sidebar-link ml-sidebar-link-active" onClick={() => setActiveCategory('All Symbols')}>
              <span>▧</span> Picture Symbols <span className="ml-sidebar-count">{symbols.length}</span>
            </button>
            <div className="ml-sidebar-heading ml-sidebar-spaced">CATEGORIES</div>
            {categories.map((category) => (
              <button
                key={category}
                className={`ml-category-link ${activeCategory === category ? 'ml-category-link-active' : ''}`}
                onClick={() => setActiveCategory(category)}
              >
                <span className="ml-category-dot" />{category}
              </button>
            ))}
            <div className="ml-sidebar-tip">
              <span>💡</span>
              <div><strong>Quick tip</strong><p>Use clear, familiar pictures and short labels to support communication.</p></div>
            </div>
          </aside>

          <div className="ml-library-content">
            <div className="ml-content-top">
              <div>
                <h2>{activeCategory === 'All Symbols' ? 'All Picture Symbols' : activeCategory}</h2>
                <p>Browse and organise the symbols in your library.</p>
              </div>
              <button className="ml-btn ml-btn-primary" onClick={openAddModal}>＋ Add Symbol</button>
            </div>

            <div className="ml-toolbar">
              <label className="ml-search-box">
                <span>⌕</span>
                <input
                  type="search"
                  placeholder="Search symbols or descriptions..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </label>
              <span className="ml-result-count">{filteredSymbols.length} {filteredSymbols.length === 1 ? 'symbol' : 'symbols'}</span>
            </div>

            {filteredSymbols.length > 0 ? (
              <div className="ml-symbol-grid">
                {filteredSymbols.map((symbol) => (
                  <article className="ml-symbol-card" key={symbol.id}>
                    <div className="ml-symbol-card-top">
                      <span className="ml-symbol-category">{symbol.category}</span>
                      <button className="ml-more-button" title="Edit symbol" onClick={() => openEditModal(symbol)}>•••</button>
                    </div>
                    <div className = "ml-symbol-art">
                      <img
                        src = {symbol.imagePath}
                        alt = {symbol.name}
                      />
                    </div>
                    <h3>{symbol.name}</h3>
                    <p className="ml-symbol-description">{symbol.description || 'No description added yet.'}</p>
                    <div className="ml-symbol-card-footer">
                      <span className={`ml-audio-status ${symbol.hasAudio ? 'ml-audio-ready' : 'ml-audio-missing'}`}>
                        {symbol.hasAudio ? '♫ Audio linked' : '○ No audio'}
                      </span>
                      <div className="ml-card-actions">
                        <button onClick={() => openEditModal(symbol)} aria-label={`Edit ${symbol.name}`}>Edit</button>
                        <button className="ml-delete-action" onClick={() => handleDeleteSymbol(symbol)} aria-label={`Delete ${symbol.name}`}>Delete</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="ml-empty-state">
                <span>🔎</span>
                <h3>No symbols found</h3>
                <p>Try another search term or choose a different category.</p>
                <button className="ml-btn ml-btn-light" onClick={() => { setSearchTerm(''); setActiveCategory('All Symbols'); }}>Clear filters</button>
              </div>
            )}
          </div>
        </section>
      </div>

      {modalOpen && (
        <div className="ml-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModalOpen(false);
        }}>
          <section className="ml-modal" role="dialog" aria-modal="true" aria-labelledby="ml-modal-title">
            <div className="ml-modal-header">
              <div>
                <span className="ml-eyebrow">PICTURE SYMBOL</span>
                <h2 id="ml-modal-title">{editingId !== null ? 'Edit Symbol' : 'Add New Symbol'}</h2>
              </div>
              <button className="ml-modal-close" onClick={() => setModalOpen(false)} aria-label="Close">×</button>
            </div>
            <form onSubmit={handleSaveSymbol} className="ml-symbol-form">
              <label>
                Symbol name
                <input autoFocus maxLength={60} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. I want to eat" required />
              </label>
              <label>
                Category
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label>
                Description / communication phrase
                <textarea rows="3" maxLength={180} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A short phrase the student wants to communicate" />
              </label>
              <label>
                Picture filename

                <input
                  type = "text"
                  value = {form.imageName}
                  onChange = {(event) =>
                    setForm({
                      ...form,
                      imageName: event.target.value
                    })
                  }
                  placeholder = "e.g. cream cake.png"
                  required
                />

                <small>
                  Enter an existing image filename from client/public/symbols.
                </small>
              </label>

              {form.imageName.trim() && (
                <div className = "ml-symbol-art" >
                  <img
                    src = {`/symbols/${encodeURIComponent(form.imageName.trim())}`}
                    alt = "Symbol preview"
                  />
                </div>
              )}
              <div>
                <small>Real picture upload will be added in the file-management step.</small>
              </div>
              {saveError && (
                <p className = "ml-error-message" role = "alert">
                  {saveError}
                </p>
              )}
              <div className="ml-modal-actions">
                <button type="button" className="ml-btn ml-btn-light" onClick={() => setModalOpen(false)}>Cancel</button>
                <button
                  type="submit"
                  className="ml-btn ml-btn-primary"
                  disabled = {saving}
                >
                    {saving
                      ? 'Saving...'
                      : editingId !== null
                        ? 'Save Changes'
                        : 'Add Symbol'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
