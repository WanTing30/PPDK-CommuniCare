import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './FeelingsChoices.css';
import { activities } from './activityData';
import { saveActivityAttempt } from './activityStorage';


function OptionPicture({ option }) {
  const [failed, setFailed] = useState(false);

  if (!option.image || failed) {
    return (
      <span className="fc-emoji">
        {option.emoji}
      </span>
    );
  }

  return (
    <img
      className="fc-picture"
      src={option.image}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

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

  const speak = (text) => {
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

    window.speechSynthesis.speak(speech);
  };

  const startActivity = (type) => {
    setMode(type);
    setIndex(0);
    setSelected(null);
    setFinished(false);
    setAnswers([]);
    setSaveMessage('');
  };

  const question = mode ? activities[mode][index] : null;

  const selectAnswer = (option) => {
    if (selected) return;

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

    speak(option.label);
  };

const nextQuestion = () => {
  if (index + 1 >= activities[mode].length) {

    if (student?.student_id) {
      try {
        saveActivityAttempt(student, mode, answers);
        setSaveMessage('Activity saved on this device.');
      } catch (error) {
        console.error('Unable to save activity:', error);
        setSaveMessage('Unable to save. Please try again.');
        return;
      }
    } else {
      setSaveMessage('Preview mode: no student record saved.');
    }

    setFinished(true);
    speak('Well done!');

  } else {
    setIndex(index + 1);
    setSelected(null);
  }
};

  const goHome = () => {
    setMode(null);
    setFinished(false);
    setSelected(null);
  };

  return (
    <div className="fc-page">

      <header className="fc-header">
        <span className="fc-brand">PPDK CommuniCare</span>

        <button
          className="fc-button"
          onClick={() => navigate(
            student ? '/child/board' : '/'
          )}
        >
          Back
        </button>
      </header>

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
              <span className="fc-emoji">😊</span>
              <strong>Learn Feelings</strong>
            </button>

            <button
              className="fc-card fc-choices"
              onClick={() => startActivity('choices')}
            >
              <span className="fc-emoji">🌈</span>
              <strong>Make a Choice</strong>
            </button>
          </div>
        </main>

      ) : finished ? (
        <main className="fc-content">
          <span className="fc-emoji">⭐</span>
          <h1>Well done!</h1>

          <p>You completed the activity.</p>
          <p role="status">{saveMessage}</p>

          <button className="fc-button" onClick={goHome}>
            Choose another activity
          </button>
        </main>

      ) : (
        <main className="fc-content">

          <p>
            Question {index + 1} of {activities[mode].length}
          </p>

          <h1>{question.question}</h1>

          <button
            className="fc-button"
            onClick={() => speak(question.question)}
          >
            🔊 Listen
          </button>

          <div className="fc-grid">
            {question.options.map(option => (
              <button
                key={option.label}
                className={`fc-card ${
                  selected?.label === option.label
                    ? 'fc-selected' : ''
                }`}
                onClick={() => selectAnswer(option)}
                aria-pressed={selected?.label === option.label}
                disabled={Boolean(selected)}
              >
                <OptionPicture option={option} />

                <strong>{option.label}</strong>
              </button>
            ))}
          </div>

          {selected && (
            <div className="fc-feedback" role="status">
              {mode === 'choices'
                ? `You chose ${selected.label}!`
                : selected.label === question.answer
                  ? 'Great job!'
                  : `Let’s learn! The answer is ${question.answer}.`}
            </div>
          )}

            {saveMessage && (
                <p role="status">{saveMessage}</p>
            )}

          <div className="fc-actions">
            <button className="fc-button" onClick={goHome}>
              Activity menu
            </button>

            <button
              className="fc-button"
              disabled={!selected}
              onClick={nextQuestion}
            >
              {index + 1 === activities[mode].length
                ? 'Finish' : 'Next'}
            </button>
          </div>

        </main>
      )}

    </div>
  );
}