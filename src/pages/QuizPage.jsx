import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAnatomy } from '../context/AnatomyContext.jsx';
import quizData from '../data/quiz.json';

function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

function buildQuestions() {
  const mcq = quizData.mcq.map(q => ({ ...q, type: 'mcq' }));
  const id  = quizData.identify.map(q => ({ ...q, type: 'identify' }));
  return shuffle([...mcq, ...id]).slice(0, 10);
}

export default function QuizPage() {
  const navigate = useNavigate();
  const { sceneRef, organData, setSelectedOrgan } = useAnatomy();
  const [questions] = useState(() => buildQuestions());
  const [qIdx,       setQIdx]       = useState(0);
  const [answered,   setAnswered]   = useState(null);  // selected option index / organId
  const [score,      setScore]      = useState(0);
  const [finished,   setFinished]   = useState(false);
  const [showExpl,   setShowExpl]   = useState(false);

  useEffect(() => {
    sceneRef.current?.setPageMode?.('quiz');
    sceneRef.current?.showAllOrgans?.();
  }, [sceneRef]);

  const q = questions[qIdx];
  const isCorrect = q?.type === 'mcq'
    ? answered === q.answer
    : answered === q.targetOrganId;

  function handleMcqAnswer(i) {
    if (answered !== null) return;
    setAnswered(i);
    setShowExpl(true);
    if (i === q.answer) setScore(s => s + 1);
  }

  function handleIdentify(organId) {
    if (answered !== null) return;
    setAnswered(organId);
    setShowExpl(true);
    sceneRef.current?.selectOrgan?.(organId);
    setSelectedOrgan(organId);
    if (organId === q.targetOrganId) {
      setScore(s => s + 1);
      sceneRef.current?.selectOrgan?.(organId);
    } else {
      sceneRef.current?.selectOrgan?.(q.targetOrganId);
    }
  }

  function next() {
    if (qIdx + 1 >= questions.length) {
      setFinished(true);
    } else {
      setQIdx(i => i + 1);
      setAnswered(null);
      setShowExpl(false);
      sceneRef.current?.showAllOrgans?.();
      setSelectedOrgan(null);
    }
  }

  function restart() {
    window.location.reload();
  }

  const pct = Math.round((score / questions.length) * 100);
  const grade = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Studying!';

  if (finished) {
    return (
      <div className="quiz-wrap">
        <div className="quiz-card">
          <div className="quiz-results">
            <div style={{ fontSize: 48 }}>{pct >= 80 ? '🏆' : pct >= 60 ? '⭐' : '📖'}</div>
            <div className="quiz-score-big">{pct}%</div>
            <div className="quiz-score-label">{grade} You scored {score} / {questions.length}</div>
            <div style={{ width: '100%', height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg, ${pct >= 80 ? '#2ECC71' : pct >= 60 ? '#F39C12' : '#E74C3C'}, var(--accent))`, transition: 'width 1s ease', borderRadius: 2 }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="panel-btn primary" onClick={restart}>↺ Try Again</button>
              <button className="panel-btn" onClick={() => navigate('/explore')}>🔬 Explore Anatomy</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-wrap">
      <div className="quiz-card">
        {/* Header */}
        <div className="quiz-header">
          <div className="quiz-progress" style={{ flex: 1, gap: 10 }}>
            <span style={{ fontSize: 11, color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
              {qIdx + 1} / {questions.length}
            </span>
            <div className="quiz-prog-bar">
              <div className="quiz-prog-fill" style={{ width: `${((qIdx + 1) / questions.length) * 100}%` }} />
            </div>
          </div>
          <span className="quiz-score">Score: {score}</span>
        </div>

        <div className="quiz-type-badge">
          {q.type === 'mcq' ? '🧠 Multiple Choice' : '👆 Identify in 3D'}
        </div>

        <div className="quiz-q">{q.question}</div>

        {q.type === 'mcq' && (
          <div className="quiz-options">
            {q.options.map((opt, i) => {
              let cls = 'quiz-opt';
              if (answered !== null) {
                if (i === q.answer)   cls += ' correct';
                if (i === answered && i !== q.answer) cls += ' wrong';
              }
              return (
                <button key={i} className={cls} onClick={() => handleMcqAnswer(i)}>
                  <span style={{ color: 'var(--text-dim)', marginRight: 8 }}>{String.fromCharCode(65 + i)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {q.type === 'identify' && (
          <div>
            <p className="info-txt" style={{ marginBottom: 10 }}>
              Click an organ in the 3D viewer, or choose from the list:
            </p>
            {q.hint && <div className="quiz-hint">💡 Hint: {q.hint}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {organData.slice(0, 7).map(o => {
                let cls = 'quiz-opt';
                if (answered !== null) {
                  if (o.id === q.targetOrganId) cls += ' correct';
                  if (o.id === answered && o.id !== q.targetOrganId) cls += ' wrong';
                }
                return (
                  <button key={o.id} className={cls} onClick={() => handleIdentify(o.id)}>
                    {o.icon} {o.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {showExpl && q.explanation && (
          <div className="quiz-explanation">
            <strong>{isCorrect ? '✅ Correct!' : '❌ Incorrect.'}</strong>{' '}
            {q.explanation}
          </div>
        )}
        {showExpl && !q.explanation && (
          <div className="quiz-explanation">
            {isCorrect ? '✅ Correct!' : `❌ The correct answer was: ${q.targetOrganId ? organData.find(o => o.id === q.targetOrganId)?.name : q.options[q.answer]}`}
          </div>
        )}

        <div className="quiz-nav">
          {answered !== null && (
            <button className="panel-btn primary" onClick={next}>
              {qIdx + 1 >= questions.length ? '🏁 See Results' : 'Next Question →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
