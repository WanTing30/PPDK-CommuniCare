import { useState, useEffect } from 'react';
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
import { categories, symbols } from './data/symbols';

function CommunicationBoard(){
  const [activeStudent] = useState(() => {
    return JSON.parse(localStorage.getItem('activeStudent') || 'null');
  });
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
    localStorage.setItem('favourites', JSON.stringify(favourites));
  }, [favourites]);

  const filteredSymbols = 
    selectedCategory === 'All' ? 
    symbols : selectedCategory === 'Favourites' ?
    symbols.filter((symbol)=> favourites.includes(symbol.id)):
    symbols.filter((symbol)=> symbol.category === selectedCategory);

  const addSymbol = (symbol) => {
    setSentence([
      ...sentence,
      { ...symbol, sentenceId: crypto.randomUUID() }
    ]);

    const speech = new SpeechSynthesisUtterance(symbol.name);
    window.speechSynthesis.speak(speech);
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
              filteredSymbols.map((symbol)=> (
                <div className="symbol-card" key={symbol.id}>
                  <button className='favourite-btn' onClick={() => toggleFavourites(symbol.id)}>
                    {favourites.includes(symbol.id) ? '⭐' : '☆' }
                  </button>

                  <button className='symbol-content' onClick={() => addSymbol(symbol)}>
                    <span className="symbol-emoji">{symbol.emoji}</span>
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