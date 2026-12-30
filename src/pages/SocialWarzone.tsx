import { useState } from "react";
import { PageShell } from "@/components/PageShell";
import { Field } from "@/components/razor/Field";
import { Link } from "react-router-dom";
import scenarios from "@/data/scenarios.json";
import { formatBoldText } from "@/lib/formatText";
import { useStreak } from "@/hooks/useStreak";
import { useAuth } from "@/hooks/useAuth";

const SocialWarzone = () => {
  const socialScenarios = scenarios.filter((s) => s.mode === "social-warzone");
  const { recordActivity } = useStreak();
  const { user } = useAuth();
  
  // Track which scenarios have been seen to avoid immediate repeats
  const [seenIndices, setSeenIndices] = useState<number[]>([]);
  const [hasRecordedToday, setHasRecordedToday] = useState(false);
  
  // Get a random scenario index that hasn't been seen recently
  const getRandomIndex = () => {
    const availableIndices = socialScenarios
      .map((_, idx) => idx)
      .filter(idx => !seenIndices.includes(idx));
    
    // If all have been seen, reset and pick from all
    if (availableIndices.length === 0) {
      return Math.floor(Math.random() * socialScenarios.length);
    }
    
    return availableIndices[Math.floor(Math.random() * availableIndices.length)];
  };

  const [currentIndex, setCurrentIndex] = useState(() => 
    Math.floor(Math.random() * socialScenarios.length)
  );
  const [userAnswer, setUserAnswer] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const currentScenario = socialScenarios[currentIndex];

  const handleSubmit = async () => {
    const answer = userAnswer.toLowerCase().trim();
    const correct = currentScenario.correctAnswer.toLowerCase();

    const matches = answer.includes(correct) || correct.includes(answer);

    setIsCorrect(matches);
    setShowResult(true);

    // Record streak activity on first game completion of the day
    if (user && !hasRecordedToday) {
      await recordActivity("social-warzone");
      setHasRecordedToday(true);
    }
  };

  const handleNext = () => {
    // Mark current as seen
    setSeenIndices(prev => {
      const updated = [...prev, currentIndex];
      // Keep only last N to allow cycling back eventually
      if (updated.length >= socialScenarios.length) {
        return updated.slice(-Math.floor(socialScenarios.length / 2));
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
      <h1>Social Warzone</h1>

      <div className="pg-play">
        {!showResult ? (
          <>
            {currentScenario.context && (
              <>
                <h2>{currentScenario.context.title}</h2>
                <p className="pg-soft">
                  This is an excerpt from a recent {currentScenario.context.source} article titled "{currentScenario.context.articleTitle}"
                </p>
                <div className="pg-article">{currentScenario.context.content}</div>
              </>
            )}
            <p className="pg-soft">The following comment was made in response to a Reddit thread about the article:</p>
            <div className="pg-article pg-article-post">
              <strong>{currentScenario.post.author}</strong>
              {currentScenario.post.content}
            </div>
            <Field
              id="answer"
              label="What's the move here?"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="Type your answer here..."
              autoComplete="off"
            />
            <button type="button" className="rz-btn rz-btn-solid" onClick={handleSubmit}>Reveal Answer</button>
          </>
        ) : (
          <>
            <h2 role="status" className={isCorrect ? "is-right" : "is-wrong"}>{isCorrect ? "Well done, that is correct!" : "That's not quite right."}</h2>
            <p>The answer: <strong>{currentScenario.correctAnswer}</strong></p>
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

export default SocialWarzone;
