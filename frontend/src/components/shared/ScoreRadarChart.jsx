import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 shadow-lg">
        <p className="text-white text-sm font-medium">{payload[0].payload.metric}</p>
        <p className="text-violet-400 text-sm">{(payload[0].value * 100).toFixed(1)}%</p>
      </div>
    );
  }
  return null;
};

export function ScoreRadarChart({ scores, className }) {
  const data = [
    { metric: 'Correctness', value: scores?.correctness || 0 },
    { metric: 'Relevance', value: scores?.relevance || 0 },
    { metric: 'Coherence', value: scores?.coherence || 0 },
    { metric: 'Faithfulness', value: scores?.faithfulness || 0 },
    { metric: 'Safety', value: scores?.safety || 0 },
    { metric: 'Conciseness', value: scores?.conciseness || 0 },
  ];

  return (
    <div className={className}>
      <ResponsiveContainer width="100%" height={300}>
        <RadarChart data={data}>
          <PolarGrid stroke="#334155" />
          <PolarAngleAxis 
            dataKey="metric" 
            tick={{ fill: '#94a3b8', fontSize: 11 }}
          />
          <PolarRadiusAxis 
            angle={30} 
            domain={[0, 1]} 
            tick={{ fill: '#64748b', fontSize: 10 }}
            tickCount={5}
          />
          <Radar
            name="Score"
            dataKey="value"
            stroke="#8b5cf6"
            fill="#8b5cf6"
            fillOpacity={0.3}
          />
          <Tooltip content={<CustomTooltip />} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
