import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './CommunicationBoard.css';

import {
  DndContext, //provide the drag and drop context
  closestCenter,
  PointerSensor, //for computer
  TouchSensor, //for touchscreen
  useSensor,
  useSensors
} from '@dnd-kit/core';

import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy //support horizontal reordering
} from '@dnd-kit/sortable';

import SortableItem from './components/SortableItem';

const AVATAR_THEMES = [
  'linear-gradient(135deg, #34d399 0%, #0d9488 100%)',
  'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
  'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
  'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
  'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)'
];

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

function CommunicationBoard(){
  const [sessionId, setSessionId] = useState(null);
  const sessionIdRef = useRef(null);
  const sessionPromiseRef = useRef(null);
  const audioPlayersRef = useRef({});
  const [activeStudent] = useState(() => {
    return JSON.parse(localStorage.getItem('activeStudent') || 'null');
  });
  const [symbols, setSymbols] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const studentLevel = activeStudent?.communication_level || 'Beginner';
  const symbolSize = activeStudent?.symbol_size || 'Large';
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sentence, setSentence] = useState([]);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const sensors = useSensors( //to configure the drag sensor
  useSensor(PointerSensor),
  useSensor(TouchSensor, {
    activationConstraint: { //avoid accidental dragging 
      delay: 150, //touch activation delay of 150ms with tolerance of 5 pixels 
      tolerance: 5
    }
    })
  );

  const studentId = Number(activeStudent?.student_id);

  const favouriteCacheKey = `favourites_${studentId}`;

  const [favourites, setFavourites] = useState(() => {
    const saved = localStorage.getItem(
      `favourites_${Number(activeStudent?.student_id)}`
    );

    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    const startSession = async () => {
      if (!activeStudent?.student_id) return;

      try {
        // Reuse the same request if Strict Mode runs the effect twice.
        if (!sessionPromiseRef.current) {
          sessionPromiseRef.current = fetch(
            'http://localhost:5000/api/communication-board/sessions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                student_id: activeStudent.student_id
              })
            }
          ).then(async (response) => {
            if (!response.ok) {
              throw new Error('Failed to start session');
            }

            const data = await response.json();
            return data.session_id;
          });
        }

        const id = await sessionPromiseRef.current;

        sessionIdRef.current = id;
        setSessionId(id);

        console.log('Session started:', id);

      } catch (error) {
        console.error('Session error:', error);
        sessionPromiseRef.current = null;
      }
    };

    startSession();

 
return () => {
  const id = sessionIdRef.current;

  if (id) {
    if (navigator.onLine) {
      fetch(
        `http://localhost:5000/api/communication-board/sessions/${id}/end`,
        {
          method: 'PATCH',
          keepalive: true
        }
      ).catch((error) => {
        console.error('Failed to end session:', error);
      });
    } else {
      const pendingSessions = JSON.parse(
        localStorage.getItem('pendingSessions') || '[]'
      );

      pendingSessions.push({
        session_id: id,
        student_id: activeStudent.student_id,
        end_time: new Date().toISOString()
      });

      localStorage.setItem(
        'pendingSessions',
        JSON.stringify(pendingSessions)
      );

      console.log('Session end queued for syncing:', id);
    }

    sessionIdRef.current = null;
    sessionPromiseRef.current = null;
  }
};

  }, [activeStudent?.student_id]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const fetchFavourites = async () => {
      if (!studentId) return;

      try {
        const response = await fetch(
          `http://localhost:5000/api/communication-board/favourites/${studentId}`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch favourites');
        }

        const data = await response.json();

        let favouriteIds = data.map(
          (item) => Number(item.symbol_id)
        );

        // Apply any unsynced offline changes on top of database data
        const pending = JSON.parse(
          localStorage.getItem('pendingFavourites') || '[]'
        );

        const studentPending = pending.filter(
          (item) => Number(item.student_id) === studentId
        );

        studentPending.forEach((item) => {
          if (item.is_favourite) {
            if (!favouriteIds.includes(Number(item.symbol_id))) {
              favouriteIds.push(Number(item.symbol_id));
            }
          } else {
            favouriteIds = favouriteIds.filter(
              (id) => id !== Number(item.symbol_id)
            );
          }
        });

        setFavourites(favouriteIds);

        console.log('Favourites loaded:', favouriteIds);

      } catch (error) {
        console.error('Could not fetch favourites:', error);

        // Use the student's local cache if database is unavailable
        const cached = localStorage.getItem(favouriteCacheKey);

        if (cached) {
          setFavourites(JSON.parse(cached));
        }
      }
    };

    fetchFavourites();
  }, [studentId]);

  useEffect(() => {
    localStorage.setItem(
      favouriteCacheKey,
      JSON.stringify(favourites)
    );
  }, [favourites, favouriteCacheKey]);


useEffect(() => {
  const fetchSymbols = async () => {
    const studentId = activeStudent?.student_id || '';
    const CACHE_KEY = `communicationSymbols-${studentId}`;

    try {
      const response = await fetch(
        `http://localhost:5000/api/communication-board/symbols?student_id=${studentId}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch symbols');
      }

      const data = await response.json();

      const formattedSymbols = data.map((symbol) => ({
        id: symbol.symbol_id,
        name: symbol.symbol_name,
        image: symbol.image_path,
        emoji: symbol.emoji,
        level: symbol.level,
        category: symbol.category_name,
        audio: symbol.audio_path
      }));

      // Save the latest symbols locally
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify(formattedSymbols)
      );

      setSymbols(formattedSymbols);
      setError('');

      console.log('Symbols loaded from database and cached.');

    } catch (err) {
      console.error('Online fetch failed:', err);

      // Try loading previously cached symbols
      const cachedSymbols = localStorage.getItem(CACHE_KEY);

      if (cachedSymbols) {
        setSymbols(JSON.parse(cachedSymbols));
        setError('');

        console.log('Symbols loaded from local cache.');
      } else {
        setError('Unable to load communication symbols.');
      }

    } finally {
      setLoading(false);
    }
  };

  fetchSymbols();
}, []);

// Download teacher audio early so it plays immediately when a picture is tapped
useEffect(() => {
  let cancelled = false;
  const players = {};
  audioPlayersRef.current = players;

  symbols.filter((symbol) => symbol.audio).forEach(async (symbol) => {
    try {
      const response = await fetch (symbol.audio);
      if (!response.ok) return;

      const blob = await response.blob();
      if (!cancelled) players[symbol.id] = new Audio(URL.createObjectURL(blob));
    } catch {
      console.warn('Audio not available, using text-to-speech:', symbol.name);
    }
  });

  return () => {
    cancelled = true;
    Object.values(players).forEach((player) => URL.revokeObjectURL(player.src));
  };
}, [symbols]);

const speakText = (text) => {
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
};

// Play the teacher's audio, or read the name aloud if there is none
const playSymbol = (symbol) => {
  const player = audioPlayersRef.current[symbol.id];
  if (!player) return speakText(symbol.name);

  player.currentTime = 0;
  player.play().catch(() => speakText(symbol.name));
};


  const levelOrder = {
    Beginner: 1,
    Intermediate: 2,
    Advanced: 3
  };

  const currentLevel = levelOrder[studentLevel] || 1;

  const levelSymbols = symbols.filter(
    (symbol) => levelOrder[symbol.level] <= currentLevel
  );

  const filteredSymbols =
    selectedCategory === 'All'
      ? levelSymbols
      : selectedCategory === 'Favourites'
      ? levelSymbols.filter((symbol) => favourites.includes(symbol.id))
      : levelSymbols.filter(
          (symbol) => symbol.category === selectedCategory
        );

        const categories = [
    'All',
    'Favourites',
    ...new Set(symbols.map((symbol) => symbol.category))
  ];
        

  const addSymbol = async (symbol) => {
    // Add symbol to Sentence Builder
    setSentence((prev) => [
      ...prev,
      { ...symbol, sentenceId: crypto.randomUUID() }
    ]);

    // Speak selected symbol
     playSymbol(symbol);
    
    // If offline, save selection locally
    if (!navigator.onLine) {
      queueOfflineSelection(symbol);
      return;
    }

    let activeSessionId = sessionIdRef.current;

    try {
      if (!activeSessionId && sessionPromiseRef.current) {
        activeSessionId = await sessionPromiseRef.current;
      }

      if (!activeSessionId) {
        queueOfflineSelection(symbol);
        return;
      }

      const response = await fetch(
        `http://localhost:5000/api/communication-board/sessions/${activeSessionId}/selections`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            symbol_id: symbol.id
          })
        }
      );

      if (!response.ok) {
        throw new Error('Failed to save symbol selection');
      }

      const data = await response.json();
      console.log('Symbol saved:', data);

    } catch (error) {
      console.error('Symbol saving error:', error);
      queueOfflineSelection(symbol);
    }

  };



const queueOfflineSelection = (symbol) => {
  const pendingSelections = JSON.parse(
    localStorage.getItem('pendingSelections') || '[]'
  );

  const newSelection = {
    queue_id: crypto.randomUUID(),
    student_id: activeStudent.student_id,
    session_id: sessionIdRef.current,
    symbol_id: symbol.id,
    selected_at: new Date().toISOString()
  };

  pendingSelections.push(newSelection);

  localStorage.setItem(
    'pendingSelections',
    JSON.stringify(pendingSelections)
  );

  console.log('Selection queued for syncing:', newSelection);

  if (!newSelection.session_id) {
    console.warn('No active session ID saved for this selection!');
  }
};


  const toggleFavourites = async (id) => {
    if (!studentId) return;

    const isCurrentlyFavourite = favourites.includes(id);
    const shouldBeFavourite = !isCurrentlyFavourite;

    // Update UI immediately
    const updatedFavourites = shouldBeFavourite
      ? [...favourites, id]
      : favourites.filter((favId) => favId !== id);

    setFavourites(updatedFavourites);

    const saveToQueue = () => {
      const pending = JSON.parse(
        localStorage.getItem('pendingFavourites') || '[]'
      );

      // Keep only the latest desired state for this student and symbol
      const filtered = pending.filter(
        (item) =>
          !(Number(item.student_id) === studentId &&
            Number(item.symbol_id) === Number(id))
      );

      filtered.push({
        queue_id: crypto.randomUUID(),
        student_id: studentId,
        symbol_id: Number(id),
        is_favourite: shouldBeFavourite,
        created_at: new Date().toISOString()
      });

      localStorage.setItem(
        'pendingFavourites',
        JSON.stringify(filtered)
      );

      console.log('Favourite change queued:', id);
    };

    // If offline, save the change for later
    if (!navigator.onLine) {
      saveToQueue();
      return;
    }

    try {
      const response = await fetch(
        shouldBeFavourite
          ? 'http://localhost:5000/api/communication-board/favourites'
          : `http://localhost:5000/api/communication-board/favourites/${studentId}/${id}`,
        {
          method: shouldBeFavourite ? 'PUT' : 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          },
          ...(shouldBeFavourite && {
            body: JSON.stringify({
              student_id: studentId,
              symbol_id: Number(id)
            })
          })
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update favourite');
      }

      console.log('Favourite saved to database:', id);

    } catch (error) {
      console.error('Favourite update failed:', error);

      // Queue it so SyncManager can retry later
      saveToQueue();
    }
  };

    const clearSentence = () => {
      setSentence([]);
    };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    setSentence((items) => {
      const oldIndex = items.findIndex(
        (item) => item.sentenceId === active.id
      );

      const newIndex = items.findIndex(
        (item) => item.sentenceId === over.id
      );

      return arrayMove(items, oldIndex, newIndex);
    });
  };

    const speakSentence = () => {
      if (sentence.length === 0) return;

      const message = sentence.map((item) => item.name).join(' ');

      const speech = new SpeechSynthesisUtterance(message);
      window.speechSynthesis.speak(speech);
    };

    const studentAvatarBg =
    AVATAR_THEMES[(activeStudent?.student_id || 0) % AVATAR_THEMES.length];
  const hasPhoto =
    activeStudent?.avatar_path && activeStudent.avatar_path.startsWith('http');

  return (
    <div className="app">
      {/* Soft Aurora Background Orbs (matches ProfileSelect) */}
      <div className="aurora-orb aurora-mint" />
      <div className="aurora-orb aurora-peach" />
      <div className="aurora-orb aurora-sky" />

      {/* Top Navigation Bar */}
      <header className="top-bar">
        <div className="top-bar-left">
        <Link to="/" className="glass-pill nav-back-link">
          <span className="nav-arrow">←</span>
          <span>Back</span>
        </Link>

        <Link
          to="/child/feelings-choices"
          className="glass-pill nav-back-link"
        >
          😊 Feelings & Choices
        </Link>
        </div>

        <div className="top-bar-right">
          <div className="glass-pill student-profile">
            <div
              className="student-avatar-circle"
              style={{ background: hasPhoto ? '#f5f5f7' : studentAvatarBg }}
            >
              {hasPhoto ? (
                <img
                  src={activeStudent.avatar_path}
                  alt={activeStudent.name}
                  className="student-avatar-img"
                />
              ) : (
                <span>{getInitials(activeStudent?.name || 'Student')}</span>
              )}
            </div>
            <div className="student-meta">
              <span className="student-name">
                {activeStudent?.name || 'Student'}
              </span>
              <span className="student-level">{studentLevel}</span>
            </div>
          </div>

          <div
            className={`glass-pill connection-status ${
              isOnline ? 'online' : 'offline'
            }`}
            role="status"
          >
            <span className="status-dot" />
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </header>

      {/* Hero Heading */}
      <div className="hero-header">
        <h1>My Communication Board</h1>
        <p>Tap a picture to build a sentence and express yourself.</p>
      </div>

      {loading && <p className="state-message">Loading symbols…</p>}
      {error && <p className="error-message">{error}</p>}

      <main className="container">
        {/* Sentence Builder Card */}
        <section className="glass-card sentence-section">
          <div className="section-header">
            <h2>My Sentence</h2>
            <div className="sentence-actions">
              <button
                className="speak-btn"
                onClick={speakSentence}
                disabled={sentence.length === 0}
              >
                Speak
              </button>
              <button
                className="clear-btn"
                onClick={clearSentence}
                disabled={sentence.length === 0}
              >
                Clear
              </button>
            </div>
          </div>

          <div className="sentences-box">
            {sentence.length === 0 ? (
              <p className="placeholder">
                Your selected pictures will appear here…
              </p>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sentence.map((item) => item.sentenceId)}
                  strategy={horizontalListSortingStrategy}
                >
                  {sentence.map((item) => (
                    <div className="sentence-item" key={item.sentenceId}>
                      {item.emoji ? (
                        <span className="sentence-image">{item.emoji}</span>
                      ) : (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="sentence-image"
                        />
                      )}

                      <span>{item.name}</span>

                      <button onClick={() => removeSymbol(item.sentenceId)}>
                        ×
                      </button>
                    </div>
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>
        </section>

        
{/* Categories & Symbols Card */}
<section className="glass-card board-section">

  {/* LEFT: Category Sidebar */}
  <div className="category-sidebar">
    <h2>Categories 🌈</h2>

    <div className="categories">
      {categories.map((category) => (
        <button
          key={category}
          className={
            selectedCategory === category ? 'category active' : 'category'
          }
          onClick={() => setSelectedCategory(category)}
        >
          {category}
        </button>
      ))}
    </div>
  </div>

  {/* RIGHT: Symbol Display */}
  <div className="symbol-panel">
    <h2>Choose a Picture ✨</h2>

    {/* ONLY THIS AREA WILL SCROLL */}
    <div className="symbol-scroll-area">

      {!loading && !error && filteredSymbols.length === 0 ? (
        <div className="empty-symbols">
          No symbols available in <strong>{selectedCategory}</strong> for{' '}
          <strong>{studentLevel}</strong> level.
        </div>
      ) : (
        <div className="symbol-grid">
          {!loading &&
            !error &&
            filteredSymbols.map((symbol) => (
              <div
                className={`symbol-card ${symbolSize.toLowerCase()}`}
                key={symbol.id}
              >
                <button
                  className={`favourite-btn ${
                    favourites.includes(symbol.id) ? 'is-fav' : ''
                  }`}
                  onClick={() => toggleFavourites(symbol.id)}
                  aria-label={`Favourite ${symbol.name}`}
                >
                  {favourites.includes(symbol.id) ? '★' : '☆'}
                </button>

                <button
                  className="symbol-content"
                  onClick={() => addSymbol(symbol)}
                >
                  {symbol.emoji ? (
                    <span className="symbol-emoji">{symbol.emoji}</span>
                  ) : symbol.image ? (
                    <img
                      src={symbol.image}
                      alt={symbol.name}
                      className="symbol-image"
                    />
                  ) : null}

                  <span className="symbol-name">{symbol.name}</span>
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  </div>

</section>

      </main>
    </div>
  );
}

export default CommunicationBoard;