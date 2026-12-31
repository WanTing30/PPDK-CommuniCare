import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './mediaApi';
import SymbolModal from './SymbolModal';
import CategoryModal from './CategoryModal';
import AddToCategoryModal from './AddToCategoryModal';
import PersonaliseModal from './PersonaliseModal';
import ReplaceAudioModal from './ReplaceAudioModal';
import './MediaLibrary.css';

const EMPTY_LIBRARY = { categories: [], symbols: [], audio: [], personalised: [], students: [] };

const VIEWS = {
  symbols: { icon: '▧', label: 'Picture Symbols', hint: 'Browse and organise the symbols in your library.' },
  audio: { icon: '♫', label: 'Audio Files', hint: 'Listen to, replace or delete the audio used by symbols.' },
  personalise: { icon: '♡', label: 'Personalise', hint: 'Give one student their own label or voice for a symbol.' }
};

function getTeacherName() {
  try {
    const info = JSON.parse(sessionStorage.getItem('teacherInfo') || 'null');
    return info?.name || sessionStorage.getItem('teacherName') || 'Teacher';
  } catch {
    return 'Teacher';
  }
}

export default function MediaLibrary() {
  const navigate = useNavigate();
  const [library, setLibrary] = useState(EMPTY_LIBRARY);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null); // { text, isError }
  const [view, setView] = useState('symbols');
  const [categoryId, setCategoryId] = useState(null); // null = all categories
  const [searchTerm, setSearchTerm] = useState('');
  const [studentId, setStudentId] = useState('');
  const [modal, setModal] = useState(null); // { type, item }

  const { categories, symbols, audio, personalised, students } = library;

  const loadLibrary = async () => {
    try {
      const [categories, symbols, audio, personalised, students] = await Promise.all([
        api('/media-library/categories'),
        api('/media-library/symbols'),
        api('/media-library/audio'),
        api('/media-library/personalised'),
        api('/auth-profile/students')
      ]);
      setLibrary({ categories, symbols, audio, personalised, students });
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibrary();
  }, []);

  // start the fade out; message is removed when the animation ends
  const closeNotice = () => setNotice((current) => current && {...current, closing: true });

  // success messages fade out by themselves, errors stay until it is closed by user
  useEffect(() => {
    if (!notice || notice.isError || notice.closing) return undefined;
    const timer = setTimeout(closeNotice, 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const handleSaved = (message) => {
    setModal(null);
    setNotice({ text: message });
    loadLibrary();
  };

  const handleDelete = async (question, path) => {
    if (!window.confirm(question)) return;

    try {
      handleSaved((await api(path, 'DELETE')).message);
    } catch (err) {
      setNotice({ text: err.message, isError: true });
    }
  };

  const playAudio = (path) => {
    new Audio(path).play().catch(() => {
      setNotice({ text: 'This audio file is missing or cannot be played. Please replace it.', isError: true });
    });
  };

  const handleLogout = () => {
    ['teacherToken', 'teacherName', 'teacherInfo'].forEach((key) => sessionStorage.removeItem(key));
    navigate('/teacher/login');
  };

  const query = searchTerm.trim().toLowerCase();
  const activeCategory = categories.find((category) => category.id === categoryId);
  const filteredSymbols = symbols.filter((symbol) =>
    (!activeCategory || symbol.categoryId === categoryId) &&
    `${symbol.name} ${symbol.description || ''}`.toLowerCase().includes(query)
  );
  const filteredAudio = audio.filter((item) =>
    `${item.symbolName || ''} ${item.studentName || ''}`.toLowerCase().includes(query)
  );
  const student = students.find((item) => item.student_id === Number(studentId)) || students[0];
  const getPersonalised = (symbolId) => personalised.find(
    (item) => item.symbolId === symbolId && item.studentId === student?.student_id
  );

  const stats = [
    { icon: '▧', color: 'teal', label: 'Total picture symbols', value: symbols.length },
    { icon: '▦', color: 'purple', label: 'Categories', value: categories.length },
    { icon: '♫', color: 'blue', label: 'Symbols with audio', value: symbols.filter((symbol) => symbol.audioPath).length },
    { icon: '♡', color: 'orange', label: 'Personalised symbols', value: personalised.length }
  ];

  const renderPicture = (symbol) => (
    <div className="ml-symbol-art">
      {symbol.imagePath
        ? <img src={symbol.imagePath} alt={symbol.name} loading="lazy" />
        : <span className="ml-symbol-emoji">{symbol.emoji || '🖼️'}</span>}
    </div>
  );

  const renderSymbolCard = (symbol) => (
    <article className="ml-symbol-card" key={symbol.id}>
      <div className="ml-symbol-card-top">
        <span className="ml-symbol-category">{symbol.category}</span>
        <span className="ml-symbol-category">{symbol.level}</span>
      </div>
      {renderPicture(symbol)}
      <h3>{symbol.name}</h3>
      <p className="ml-symbol-description">{symbol.description || 'No description added yet.'}</p>
      <div className="ml-symbol-card-footer">
        {symbol.audioPath
          ? <button className="ml-audio-status ml-audio-ready" onClick={() => playAudio(symbol.audioPath)} aria-label={`Play ${symbol.name}`}>▶ Play audio</button>
          : <span className="ml-audio-status ml-audio-missing">○ No audio</span>}
        <div className="ml-card-actions">
          <button onClick={() => setModal({ type: 'symbol', item: symbol })} aria-label={`Edit ${symbol.name}`}>Edit</button>
          <button
            className="ml-delete-action"
            aria-label={`Delete ${symbol.name}`}
            onClick={() => handleDelete(`Delete the “${symbol.name}” symbol?`, `/media-library/symbols/${symbol.id}`)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );

  const renderPersonaliseCard = (symbol) => {
    const custom = getPersonalised(symbol.id);

    return (
      <article className="ml-symbol-card" key={symbol.id}>
        <div className="ml-symbol-card-top">
          <span className="ml-symbol-category">{custom ? '♡ Personalised' : 'Original'}</span>
        </div>
        {renderPicture(symbol)}
        <h3>{custom?.customLabel || symbol.name}</h3>
        <p className="ml-symbol-description">{custom?.customLabel ? `Original: ${symbol.name}` : ''}</p>
        <div className="ml-symbol-card-footer">
          {custom?.audioPath
            ? <button className="ml-audio-status ml-audio-ready" onClick={() => playAudio(custom.audioPath)} aria-label={`Play ${student.name}'s audio for ${symbol.name}`}>▶ Custom audio</button>
            : <span className="ml-audio-status ml-audio-missing">○ No custom audio</span>}
          <div className="ml-card-actions">
            <button onClick={() => setModal({ type: 'personalise', item: symbol })} aria-label={`Personalise ${symbol.name}`}>
              {custom ? 'Edit' : 'Personalise'}
            </button>
            {custom && (
              <button
                className="ml-delete-action"
                aria-label={`Reset ${symbol.name}`}
                onClick={() => handleDelete(
                  `Use the original “${symbol.name}” for ${student.name} again?`,
                  `/media-library/personalised/${student.student_id}/${symbol.id}`
                )}
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderAudioRow = (item) => (
    <li className="ml-audio-row" key={`${item.id}-${item.symbolName}`}>
      <div>
        <strong>{item.symbolName || 'Not used'}</strong>
        <small>{item.audioType}{item.studentName ? ` · for ${item.studentName}` : ''}</small>
      </div>
      <div className="ml-card-actions">
        <button onClick={() => playAudio(item.filePath)}>▶ Play</button>
        <button onClick={() => setModal({ type: 'audio', item })}>Replace</button>
        <button
          className="ml-delete-action"
          onClick={() => handleDelete(`Delete the audio of “${item.symbolName || 'this file'}”?`, `/media-library/audio/${item.id}`)}
        >
          Delete
        </button>
      </div>
    </li>
  );

  const renderContent = () => {
    if (loading) return <p className="ml-message">Loading library...</p>;
    if (loadError && symbols.length === 0) return null;

    const isAudio = view === 'audio';
    const items = isAudio ? filteredAudio : filteredSymbols;

    if (items.length === 0) {
      return (
        <div className="ml-empty-state">
          <span>🔎</span>
          <h3>Nothing found</h3>
          <p>Try another search term or choose a different category.</p>
          <button className="ml-btn ml-btn-light" onClick={() => { setSearchTerm(''); setCategoryId(null); }}>Clear filters</button>
        </div>
      );
    }
    if (isAudio) return <ul className="ml-audio-list">{items.map(renderAudioRow)}</ul>;
    if (view === 'personalise' && !student) {
      return <p className="ml-message">Add a student profile first.</p>;
    }

    return (
      <div className="ml-symbol-grid">
        {items.map(view === 'symbols' ? renderSymbolCard : renderPersonaliseCard)}
      </div>
    );
  };

  const modalProps = { onSaved: handleSaved, onClose: () => setModal(null) };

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
            <span className="ml-welcome">Welcome, {getTeacherName()}!</span>
          </div>
          <div className="ml-header-actions">
            <button className="ml-btn ml-btn-light" onClick={() => navigate('/teacher/profiles')}>Student Profiles</button>
            <button className="ml-btn ml-btn-blue" onClick={() => navigate('/')}>Child View</button>            <button className="ml-btn ml-btn-danger" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        {loadError && (
          <div className="ml-notice ml-notice-error ml-notice-inline" role="alert">
            <span>{loadError}</span>
            <button className="ml-btn ml-btn-light" onClick={loadLibrary}>Try again</button>
          </div>
        )}
        {notice && (
          <div
            className={`ml-notice ${notice.isError ? 'ml-notice-error' : ''} ${notice.closing ? 'ml-notice-closing' : ''}`}
            role="status"
            onAnimationEnd={() => setNotice(null)}
          >
            <span>{notice.text}</span>
            <button className="ml-btn ml-btn-light" onClick={closeNotice}>Close</button>
          </div>
        )}

        <section className="ml-stat-grid" aria-label="Library summary">
          {stats.map((stat) => (
            <article className="ml-stat-card" key={stat.label}>
              <span className={`ml-stat-icon ml-stat-${stat.color}`}>{stat.icon}</span>
              <div><p>{stat.label}</p><strong>{stat.value}</strong></div>
            </article>
          ))}
        </section>

        <section className="ml-workspace">
          <aside className="ml-sidebar">
            <div className="ml-sidebar-heading">LIBRARY</div>
            {Object.entries(VIEWS).map(([key, { icon, label }]) => (
              <button
                key={key}
                className={`ml-sidebar-link ${view === key ? 'ml-sidebar-link-active' : ''}`}
                onClick={() => setView(key)}
              >
                <span>{icon}</span> {label}
              </button>
            ))}

            {view !== 'audio' && (
              <>
                <div className="ml-sidebar-heading ml-sidebar-spaced">CATEGORIES</div>
                <button
                  className={`ml-category-link ${!activeCategory ? 'ml-category-link-active' : ''}`}
                  onClick={() => setCategoryId(null)}
                >
                  <span className="ml-category-dot" />All
                </button>
                {categories.map((category) => (
                  <button
                    key={category.id}
                    className={`ml-category-link ${category.id === categoryId ? 'ml-category-link-active' : ''}`}
                    onClick={() => setCategoryId(category.id)}
                  >
                    <span className="ml-category-dot" />{category.name}
                    <span className="ml-sidebar-count">{category.symbolCount}</span>
                  </button>
                ))}
                <button className="ml-category-link" onClick={() => setModal({ type: 'category', item: null })}>＋ Add category</button>
              </>
            )}
          </aside>

          <div className="ml-library-content">
            <div className="ml-content-top">
              <div>
                <h2>{(view !== 'audio' && activeCategory?.name) || VIEWS[view].label}</h2>
                <p>{VIEWS[view].hint}</p>
              </div>
              {view === 'symbols' && (
                <div className="ml-header-actions">
                  {activeCategory && (
                    <>
                      <button className="ml-btn ml-btn-light" onClick={() => setModal({ type: 'addToCategory', item: activeCategory })}>Add existing symbols</button>
                      <button className="ml-btn ml-btn-light" onClick={() => setModal({ type: 'category', item: activeCategory })}>Rename category</button>
                      <button
                        className="ml-btn ml-btn-light"
                        onClick={() => handleDelete(`Delete the “${activeCategory.name}” category?`, `/media-library/categories/${activeCategory.id}`)}
                      >
                        Delete category
                      </button>
                    </>
                  )}
                  <button className="ml-btn ml-btn-primary" disabled={categories.length === 0} onClick={() => setModal({ type: 'symbol', item: null })}>＋ Add Symbol</button>
                </div>
              )}
              {view === 'personalise' && student && (
                <label className="ml-student-select">
                  Student
                  <select value={student.student_id} onChange={(event) => setStudentId(event.target.value)}>
                    {students.map((item) => (
                      <option key={item.student_id} value={item.student_id}>{item.name}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="ml-toolbar">
              <label className="ml-search-box">
                <span>⌕</span>
                <input type="search" placeholder="Search..." value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
              </label>
            </div>

            {renderContent()}
          </div>
        </section>
      </div>

      {modal?.type === 'symbol' && <SymbolModal symbol={modal.item} categories={categories} {...modalProps} />}
      {modal?.type === 'category' && <CategoryModal category={modal.item} {...modalProps} />}
      {modal?.type === 'addToCategory' && <AddToCategoryModal category={modal.item} symbols={symbols} {...modalProps} />}
      {modal?.type === 'audio' && <ReplaceAudioModal audioFile={modal.item} {...modalProps} />}
      {modal?.type === 'personalise' && (
        <PersonaliseModal student={student} symbol={modal.item} current={getPersonalised(modal.item.id)} {...modalProps} />
      )}
    </main>
  );
}