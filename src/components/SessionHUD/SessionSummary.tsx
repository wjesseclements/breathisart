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
    <div className="after" role="status">
      <h2>{patternName}</h2>
      <p>
        {time}
        {cycles > 0 && ' · ' + cycles + (cycles === 1 ? ' cycle' : ' cycles')}
      </p>
      <div>
        <button autoFocus className="continue" onClick={onDone}>
          Done
        </button>
        <button className="again" onClick={onAgain}>
          Repeat
        </button>
      </div>
    </div>
  );
}
