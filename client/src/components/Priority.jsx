const LEVELS = { low: 1, medium: 2, high: 3, critical: 4 };

export default function Priority({ level }) {
  return (
    <span className={`priority priority-${level}`}>
      <span className="bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <i key={n} className={n <= LEVELS[level] ? "on" : ""} />
        ))}
      </span>
      {level}
    </span>
  );
}