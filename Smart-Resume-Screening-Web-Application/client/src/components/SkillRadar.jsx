import { Radar } from 'react-chartjs-2';
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const LABELS = ['Frontend', 'Backend', 'Database', 'DevOps', 'Mobile', 'Soft Skills'];
const KEYS = ['frontend', 'backend', 'database', 'devops', 'mobile', 'softSkills'];

export default function SkillRadar({ skillCategories, label = 'Skills', color = 'rgba(99, 102, 241, 0.6)', compareCategories, compareLabel }) {
  const values = KEYS.map(k => skillCategories?.[k]?.length || 0);
  const maxVal = Math.max(...values, 5);

  const datasets = [
    {
      label,
      data: values,
      backgroundColor: color.replace('0.6', '0.2'),
      borderColor: color,
      borderWidth: 2,
      pointBackgroundColor: color,
    },
  ];

  if (compareCategories) {
    const compareValues = KEYS.map(k => compareCategories?.[k]?.length || 0);
    datasets.push({
      label: compareLabel || 'Candidate B',
      data: compareValues,
      backgroundColor: 'rgba(16, 185, 129, 0.2)',
      borderColor: 'rgba(16, 185, 129, 0.6)',
      borderWidth: 2,
      pointBackgroundColor: 'rgba(16, 185, 129, 0.6)',
    });
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <Radar
        data={{ labels: LABELS, datasets }}
        options={{
          responsive: true,
          plugins: { legend: { position: 'bottom' } },
          scales: {
            r: {
              beginAtZero: true,
              max: maxVal + 1,
              ticks: { stepSize: 1, display: false },
              pointLabels: { font: { size: 12, weight: '500' } },
              grid: { color: 'rgba(0,0,0,0.06)' },
              angleLines: { color: 'rgba(0,0,0,0.06)' },
            },
          },
        }}
      />
    </div>
  );
}
