import { useState, useEffect, useRef } from 'react';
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

function CommunicationBoard(){
  const [sessionId, setSessionId] = useState(null);
  const sessionIdRef = useRef(null);
  const sessionPromiseRef = useRef(null);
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
    const CACHE_KEY = 'communicationSymbols';

    try {
      const response = await fetch(
        'http://localhost:5000/api/communication-board/symbols'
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
        category: symbol.category_name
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
      const speech = new SpeechSynthesisUtterance(symbol.name); //create the text that should be spoken
      window.speechSynthesis.speak(speech); //play the spoken output 

    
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

  return (
    <div className="app">
      <header className='header'>
        <div className="header-content">
          <div className="header-title">
            <h1>My Communication Board</h1>
            <p>Choose a picture to express yourself</p>
          </div>

          <div className="student-profile">
            <span className="student-avatar">🧒</span>
            <span className="student-name">
              {activeStudent?.name || 'Student'}
            </span>
          </div>
          <div className="connection-status">
  {isOnline ? '🟢 Online' : '🔴 Offline'}
</div>
        </div>
      </header>

      {loading && <p>Loading symbols...</p>}

      {error && <p className="error-message">{error}</p>}

        <main className='container'>
          <section className='sentence-section'>
            <h2>My Sentence</h2>

        <div className='sentences-box'>
      {
    sentence.length === 0 ? (
      <p className='placeholder'>
        Your selected pictures will appear here...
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
          {sentence.map((item, index) => (
            <SortableItem
              key={item.sentenceId}
              item={item}
              index={index}
              sentence={sentence}
              setSentence={setSentence}
            />
          ))}
        </SortableContext>
      </DndContext>
    )
  }
        </div>
          <div className='sentence-actions'>
            <button className='speak-btn' onClick={speakSentence}>
              🔊 Speak
            </button>
            <button className='clear-btn' onClick={clearSentence}>
              ✖ Clear
            </button>
          </div>
        </section>
        
        <section className='board-section'>
          <h2>Choose a Category</h2>

          <div className="categories">
            {
              categories.map((category) => (
                <button key ={category} className={selectedCategory === category ? 'category active' : 'category'}
                  onClick={() => setSelectedCategory(category)}>
                    {category}
                  </button>
              ))
            }
          </div>

          <h2>Choose a Picture</h2>

          <div className='symbol-grid'>
            {
              !loading && !error && filteredSymbols.map((symbol) => (
                <div className={`symbol-card ${symbolSize.toLowerCase()}`} key={symbol.id}>
                  <button className='favourite-btn' onClick={() => toggleFavourites(symbol.id)}>
                    {favourites.includes(symbol.id) ? '⭐' : '☆' }
                  </button>

                  <button className='symbol-content' onClick={() => addSymbol(symbol)}>
                    {/*<img
                      src={symbol.image}
                      className="symbol-image"
                    />*/}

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
              )) 
            }
          </div>
        </section>
      </main>
    </div>
  )
}

export default CommunicationBoard;