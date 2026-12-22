interface SessionSummaryProps {
  patternName: string;
  time: string;
  cycles: number;
  onAgain: () => void;
  onDone: () => void;
}

export function SessionSummary({
  patternName,
  time,
  cycles,
  onAgain,
  onDone,
}: SessionSummaryProps) {
  return (
    <div className="finish">
      <div className="recap" role="status">
        <h2>{time}</h2>
        <p>
          {patternName}
          {cycles > 0 && ' · ' + cycles + (cycles === 1 ? ' cycle' : ' cycles')}
        </p>
      </div>
      <div className="finishKeys">
        <button autoFocus className="complete" onClick={onDone}>
          Done
        </button>
        <button className="more" onClick={onAgain}>
          Repeat
        </button>
      </div>
    </div>
  );
}
