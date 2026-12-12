import { useState, useEffect, useRef } from 'react';
import './CommunicationBoard.css';

import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';

import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy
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
  
  const sensors = useSensors(
  useSensor(PointerSensor),
  useSensor(TouchSensor, {
    activationConstraint: {
      delay: 150,
      tolerance: 5
    }
    })
  );
  const [favourites, setFavourites] = useState(() => {
    const savedFavourites = localStorage.getItem('favourites');

    return savedFavourites ? JSON.parse(savedFavourites) : [];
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
      fetch(
        `http://localhost:5000/api/communication-board/sessions/${id}/end`,
        {
          method: 'PATCH',
          keepalive: true
        }
      ).catch(console.error);

      sessionIdRef.current = null;
      sessionPromiseRef.current = null;
    }
  };
}, [activeStudent?.student_id]);


  useEffect(() => {
    localStorage.setItem('favourites', JSON.stringify(favourites));
  }, [favourites]);

  useEffect(() => {
  const fetchSymbols = async () => {
    try {
      const response = await fetch(
        'http://localhost:5000/api/communication-board/symbols'
      );

      if (!response.ok) {
        throw new Error('Failed to fetch symbols');
      }

      const data = await response.json();

      // Convert database column names into the format
      // already used by your React components
      const formattedSymbols = data.map((symbol) => ({
        id: symbol.symbol_id,
        name: symbol.symbol_name,
        image: symbol.image_path,
        emoji: symbol.emoji,
        level: symbol.level,
        category: symbol.category_name
      }));

      setSymbols(formattedSymbols);

    } catch (err) {
      console.error('Error fetching symbols:', err);
      setError('Unable to load communication symbols.');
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
  const speech = new SpeechSynthesisUtterance(symbol.name);
  window.speechSynthesis.speak(speech);

  // Save selection to database
 let activeSessionId = sessionIdRef.current;

if (!activeSessionId && sessionPromiseRef.current) {
  activeSessionId = await sessionPromiseRef.current;
}

if (!activeSessionId) {
  console.error('No active communication session');
  return;
}

  try {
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
  }
};


  const toggleFavourites = (id) => {
    setFavourites((prev) => prev.includes(id)? 
    prev.filter((favId) => favId !== id): [...prev,id]);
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
                      {symbol.image ? (
                      <img
                        src={symbol.image}
                        className="symbol-image"
                      />
                    ) : (
                      <span className="symbol-emoji">{symbol.emoji}</span>
                    )}
                   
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