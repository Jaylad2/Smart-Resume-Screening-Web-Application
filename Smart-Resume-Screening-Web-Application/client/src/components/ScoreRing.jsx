export default function ScoreRing({ score, size = 80, strokeWidth = 6, label }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  let color = '#ef4444';
  if (score >= 70) color = '#10b981';
  else if (score >= 40) color = '#f59e0b';

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#e5e7eb" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          stroke={color} strokeWidth={strokeWidth} fill="none"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <span className="text-lg font-bold" style={{ color, marginTop: -(size / 2 + 8) + 'px', position: 'relative' }}>
        {score}
      </span>
      {label && <span className="text-xs text-gray-500 mt-4">{label}</span>}
    </div>
  );
}
