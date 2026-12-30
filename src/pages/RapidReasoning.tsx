import { useState, useEffect } from "react";
import { PageShell } from "@/components/PageShell";
import { Field } from "@/components/razor/Field";
import { Link } from "react-router-dom";
import scenarios from "@/data/scenarios.json";
import { formatBoldText } from "@/lib/formatText";
import { useStreak } from "@/hooks/useStreak";
import { useAuth } from "@/hooks/useAuth";

const RapidReasoning = () => {
  const rapidScenarios = scenarios.filter(s => s.mode === "rapid-reasoning");
  const { recordActivity } = useStreak();
  const { user } = useAuth();
  
  // Track which scenarios have been seen to avoid immediate repeats
  const [seenIndices, setSeenIndices] = useState<number[]>([]);
  const [hasRecordedToday, setHasRecordedToday] = useState(false);
  
  // Get a random scenario index that hasn't been seen recently
  const getRandomIndex = () => {
    const availableIndices = rapidScenarios
      .map((_, idx) => idx)
      .filter(idx => !seenIndices.includes(idx));
    
    // If all have been seen, reset and pick from all
    if (availableIndices.length === 0) {
      return Math.floor(Math.random() * rapidScenarios.length);
    }
    
    return availableIndices[Math.floor(Math.random() * availableIndices.length)];
  };

  const [currentIndex, setCurrentIndex] = useState(() => 
    Math.floor(Math.random() * rapidScenarios.length)
  );
  const [userAnswer, setUserAnswer] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const currentScenario = rapidScenarios[currentIndex];

  const handleSubmit = async () => {
    const answer = userAnswer.toLowerCase().trim();
    const correct = currentScenario.correctAnswer.toLowerCase();
    
    // Check for exact match or partial match
    const matches = answer.includes(correct) || correct.includes(answer);
    
    setIsCorrect(matches);
    setShowResult(true);

    // Record streak activity on first game completion of the day
    if (user && !hasRecordedToday) {
      await recordActivity("rapid-reasoning");
      setHasRecordedToday(true);
    }
  };

  const handleNext = () => {
    // Mark current as seen
    setSeenIndices(prev => {
      const updated = [...prev, currentIndex];
      // Keep only last N to allow cycling back eventually
      if (updated.length >= rapidScenarios.length) {
        return updated.slice(-Math.floor(rapidScenarios.length / 2));
      }
      return updated;
    });
    
    // Get next random index
    const nextIndex = getRandomIndex();
    setCurrentIndex(nextIndex);
    setUserAnswer("");
    setShowResult(false);
    setIsCorrect(false);
  };

  return (
    <PageShell showStart={false}>
      <p className="pg-back"><Link className="rz-textlink" to="/train">Back to Training</Link></p>
      <h1>Rapid Reasoning</h1>

      <div className="pg-play">
        <p className="pg-big">{currentScenario.scenario}</p>
        {!showResult ? (
          <>
            <Field
              id="answer"
              label="What's the move here?"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && userAnswer.trim() && handleSubmit()}
              placeholder="Enter your answer..."
              autoComplete="off"
            />
            <button type="button" className="rz-btn rz-btn-solid" onClick={handleSubmit} disabled={!userAnswer.trim()}>Reveal Answer</button>
          </>
        ) : (
          <>
            <h2 role="status" className={isCorrect ? "is-right" : "is-wrong"}>{isCorrect ? "Well done, that is correct!" : "That's not quite right."}</h2>
            <div className="pg-prose">
              <p dangerouslySetInnerHTML={{ __html: formatBoldText(currentScenario.explanation) }} />
            </div>
            <div className="pg-row">
              <button type="button" className="rz-btn rz-btn-solid" onClick={handleNext}>Continue Playing</button>
              <Link className="rz-btn" to="/train">Other Training</Link>
              <Link className="rz-btn rz-btn-quiet" to="/learn">Study</Link>
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
};

export default RapidReasoning;
