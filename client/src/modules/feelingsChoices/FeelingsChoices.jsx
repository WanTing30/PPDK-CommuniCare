import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { activities } from './activityData';
import { saveActivityAttempt } from './activityStorage';

import {
  getPreparedPicture,
  preparePicture,
  preloadActivityPictures
} from './activityPictureCache';

import './FeelingsChoices.css';

// Reusable picture component
function OptionPicture({ option }) {
  const [src, setSrc] = useState(
    () => getPreparedPicture(option.image)
  );

  useEffect(() => {
    let active = true;

    preparePicture(option.image).then(url => {
      if (active) setSrc(url);
    });

    return () => {
      active = false;
    };
  }, [option.image]);

if (!src) {
  return null;
}

  return (
    <img
      className="fc-picture"
      src={src}
      alt=""
      onError={() => setSrc(null)}
    />
  );
}

// Main Feelings & Choices component
export default function FeelingsChoices() {
  const navigate = useNavigate();

  const [mode, setMode] = useState(null);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [finished, setFinished] = useState(false);
  const [answers, setAnswers] = useState([]);
  const [saveMessage, setSaveMessage] = useState('');

  const [student] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('activeStudent'));
    } catch {
      return null;
    }
  });

  const [isOnline, setIsOnline] = useState(navigator.onLine);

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

  // Preload pictures for offline access
  useEffect(() => {
    preloadActivityPictures();

    window.addEventListener(
      'online',
      preloadActivityPictures
    );

    return () => {
      window.removeEventListener(
        'online',
        preloadActivityPictures
      );
    };
  }, []);

  // Audio feedback
  const speak = (text, startedAt = null) => {
    if (
      student?.audio_enabled === 0 ||
      student?.audio_enabled === false ||
      !('speechSynthesis' in window)
    ) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'en-US';
    speech.rate = 0.85;

    const voices = window.speechSynthesis.getVoices();

    const voice = voices.find(
      v => v.lang.startsWith('en') && v.localService
    );

    if (voice) speech.voice = voice;

    // Measure audio response time
    if (startedAt !== null) {
      speech.onstart = () => {
        const elapsed = performance.now() - startedAt;

        console.log(
          `Audio feedback: ${elapsed.toFixed(2)} ms`
        );
      };
    }

    window.speechSynthesis.speak(speech);
  };

  // Start a new activity
  const startActivity = (type) => {
    setMode(type);
    setIndex(0);
    setSelected(null);
    setFinished(false);
    setAnswers([]);
    setSaveMessage('');
  };

  const question = mode
    ? activities[mode][index]
    : null;

  // Handle student answer selection
  const selectAnswer = (option) => {
    if (selected) return;

    const startedAt = performance.now();

    setSelected(option);

    setAnswers(previous => [
      ...previous,
      {
        activity_code: question.code,
        question: question.question,
        answer: option.label,
        correct: mode === 'feelings'
          ? option.label === question.answer
          : null
      }
    ]);

    // Measure visual response time
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const elapsed = performance.now() - startedAt;

        console.log(
          `Visual feedback: ${elapsed.toFixed(2)} ms`
        );
      });
    });

    speak(option.label, startedAt);
  };

  // Move to the next question or finish
  const nextQuestion = () => {
    if (index + 1 >= activities[mode].length) {

      if (student?.student_id) {
        try {
          saveActivityAttempt(student, mode, answers);

          setSaveMessage(
            'Activity saved on this device.'
          );

        } catch (error) {
          console.error('Unable to save activity:', error);

          setSaveMessage(
            'Unable to save. Please try again.'
          );

          return;
        }

      } else {
        setSaveMessage(
          'Preview mode: no student record saved.'
        );
      }

      setFinished(true);
      speak(`Well done! You earned ${answers.length} stars!`);

    } else {
      setIndex(index + 1);
      setSelected(null);
    }
  };

  // Return to activity menu
  const goHome = () => {
    setMode(null);
    setFinished(false);
    setSelected(null);
    setSaveMessage('');
  };

  return (
    <div className="fc-page">

<header className="fc-header">
  <button
    className="fc-back"
    onClick={() => navigate(student ? '/child/board' : '/')}
  >
    Back
  </button>

  <div className="fc-header-right">
    <div className="fc-student">
      <span className="fc-avatar">
        {(student?.name || 'S').charAt(0).toUpperCase()}
      </span>

      <div>
        <strong>{student?.name || 'Student'}</strong>
        {student?.communication_level && (
          <small>{student.communication_level}</small>
        )}
      </div>
    </div>

    <div className="fc-connection" role="status">
      <span
        className={`fc-status-dot ${isOnline ? 'online' : 'offline'}`}
      />
      {isOnline ? 'Online' : 'Offline'}
    </div>
  </div>
</header>

      {/* Activity menu */}
      {!mode ? (

        <main className="fc-content">

          <h1>Feelings & Choices</h1>

          <p>Choose an activity to begin.</p>

          {!student && <p>Preview mode</p>}

<div className="fc-grid">

  <button
    className="fc-card fc-feelings"
    onClick={() => startActivity('feelings')}
  >
    <div className="fc-menu-pictures">
      <OptionPicture option={{ image: '/symbols/happy.png' }} />
      <OptionPicture option={{ image: '/symbols/sad.png' }} />
    </div>
    <strong>Learn Feelings</strong>
  </button>

  <button
    className="fc-card fc-choices"
    onClick={() => startActivity('choices')}
  >
    <div className="fc-menu-pictures">
      <OptionPicture option={{ image: '/symbols/apple.png' }} />
      <OptionPicture option={{ image: '/symbols/water.png' }} />
    </div>
    <strong>Make a Choice</strong>
  </button>

</div>

        </main>

      ) : finished ? (

        /* Completion screen */
        <main className="fc-content">

          {/* One star for every question answered */}
          <div className="fc-stars" role="img" aria-label={`${answers.length} stars`}>
            {answers.map((answer, position) => (
              <span
                key={answer.activity_code}
                style={{ animationDelay: `${position * 0.15}s` }}
              >
                ⭐
              </span>
            ))}
          </div>

          <h1>Well done!</h1>

          <p>You earned {answers.length} stars!</p>

          <p role="status">
            {saveMessage}
          </p>

          <button
            className="fc-button"
            onClick={goHome}
          >
            Choose another activity
          </button>

        </main>

      ) : (

        /* Activity question screen */
        <main className="fc-content">

          <p>
            Question {index + 1} of {activities[mode].length}
          </p>

          <h1>{question.question}</h1>

          <button
            className="fc-button"
            onClick={() => speak(question.question)}
          >
            Listen
          </button>

          {/* Answer options */}
          <div className="fc-grid">

            {question.options.map(option => (
              <button
                key={option.label}

                className={`fc-card ${
                  selected?.label === option.label
                    ? 'fc-selected'
                    : ''
                }`}

                onClick={() => selectAnswer(option)}

                aria-pressed={
                  selected?.label === option.label
                }

                disabled={Boolean(selected)}
              >

                <OptionPicture option={option} />

                <strong>{option.label}</strong>

              </button>
            ))}

          </div>

          {/* Answer feedback */}
          {selected && (
            <div className="fc-feedback" role="status">

              {mode === 'choices'
                ? `You chose ${selected.label}!`
                : selected.label === question.answer
                  ? 'Great job!'
                  : `Let's learn! The answer is ${question.answer}.`
              }

            </div>
          )}

          {/* Display saving error if necessary */}
          {saveMessage && (
            <p role="status">
              {saveMessage}
            </p>
          )}

          {/* Navigation buttons */}
          <div className="fc-actions">

            <button
              className="fc-button"
              onClick={goHome}
            >
              Activity menu
            </button>

            <button
              className="fc-button"
              disabled={!selected}
              onClick={nextQuestion}
            >
              {index + 1 === activities[mode].length
                ? 'Finish'
                : 'Next'}
            </button>

          </div>

        </main>

      )}

    </div>
  );
}