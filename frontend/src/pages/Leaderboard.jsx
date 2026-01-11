import { useState } from 'react';
import { Trophy, ArrowUpDown, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { LoadingState, ErrorState, EmptyState } from '@/components/shared';
import { useLeaderboard, useExperiments } from '@/api/hooks';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export default function Leaderboard() {
  const [experimentFilter, setExperimentFilter] = useState('all');
  const [sortBy, setSortBy] = useState('score');

  const { data: leaderboard, isLoading, error, refetch } = useLeaderboard(
    experimentFilter === 'all' ? null : experimentFilter
  );
  const { data: experiments } = useExperiments();

  const sortedEntries = [...(leaderboard?.entries || [])].sort((a, b) => {
    switch (sortBy) {
      case 'latency':
        return a.avg_latency_ms - b.avg_latency_ms;
      case 'cost':
        return a.avg_cost_usd - b.avg_cost_usd;
      case 'evaluations':
        return b.total_evaluations - a.total_evaluations;
      default:
        return b.avg_score - a.avg_score;
    }
  });

  const chartData = sortedEntries.slice(0, 10).map((entry, idx) => ({
    name: entry.model_name || entry.model_id.split('/')[1],
    score: entry.avg_score,
    rank: idx + 1,
  }));

  if (error) {
    return <ErrorState message="Failed to load leaderboard" onRetry={refetch} />;
  }

  return (
    <div className="space-y-6" data-testid="leaderboard-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
          <p className="text-slate-400 text-sm mt-1">
            Model rankings based on evaluation performance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={experimentFilter} onValueChange={setExperimentFilter}>
            <SelectTrigger className="w-[200px] bg-slate-900 border-slate-700 text-white">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter by experiment" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all" className="text-white">All Experiments</SelectItem>
              {experiments?.map(exp => (
                <SelectItem key={exp.id} value={exp.id} className="text-white">
                  {exp.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[150px] bg-slate-900 border-slate-700 text-white">
              <ArrowUpDown className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="score" className="text-white">By Score</SelectItem>
              <SelectItem value="latency" className="text-white">By Latency</SelectItem>
              <SelectItem value="cost" className="text-white">By Cost</SelectItem>
              <SelectItem value="evaluations" className="text-white">By Evaluations</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4">
            <p className="text-slate-400 text-sm">Total Models</p>
            <p className="text-2xl font-bold text-white">{leaderboard?.total_models || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4">
            <p className="text-slate-400 text-sm">Total Evaluations</p>
            <p className="text-2xl font-bold text-white">{leaderboard?.total_evaluations || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4">
            <p className="text-slate-400 text-sm">Top Score</p>
            <p className="text-2xl font-bold text-emerald-400">
              {sortedEntries[0]?.avg_score 
                ? `${(sortedEntries[0].avg_score * 100).toFixed(1)}%`
                : 'N/A'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white">Top 10 Models by Score</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" domain={[0, 1]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  tick={{ fill: '#94a3b8', fontSize: 11 }} 
                  width={120}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8 }}
                  labelStyle={{ color: '#fff' }}
                  formatter={(value) => [`${(value * 100).toFixed(1)}%`, 'Score']}
                />
                <Bar dataKey="score" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Leaderboard Table */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState message="Loading leaderboard..." />
          ) : sortedEntries.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No rankings yet"
              message="Run some evaluations to see model rankings here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-400 w-16">Rank</TableHead>
                  <TableHead className="text-slate-400">Model</TableHead>
                  <TableHead className="text-slate-400">Score</TableHead>
                  <TableHead className="text-slate-400">Correctness</TableHead>
                  <TableHead className="text-slate-400">Relevance</TableHead>
                  <TableHead className="text-slate-400">Coherence</TableHead>
                  <TableHead className="text-slate-400">Latency</TableHead>
                  <TableHead className="text-slate-400">Cost</TableHead>
                  <TableHead className="text-slate-400">Evals</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedEntries.map((entry, idx) => (
                  <TableRow 
                    key={entry.model_id} 
                    className="border-slate-800 hover:bg-slate-800/50"
                  >
                    <TableCell>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        idx === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                        idx === 1 ? 'bg-slate-400/20 text-slate-300' :
                        idx === 2 ? 'bg-amber-600/20 text-amber-500' :
                        'bg-slate-800 text-slate-500'
                      }`}>
                        {idx + 1}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {idx === 0 && <Trophy className="w-4 h-4 text-yellow-500" />}
                        <div>
                          <p className="text-white font-medium">
                            {entry.model_name || entry.model_id.split('/')[1]}
                          </p>
                          <p className="text-slate-500 text-xs font-mono">{entry.model_id}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`font-bold ${
                        entry.avg_score >= 0.8 ? 'text-emerald-400' :
                        entry.avg_score >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {(entry.avg_score * 100).toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {(entry.avg_correctness * 100).toFixed(0)}%
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {(entry.avg_relevance * 100).toFixed(0)}%
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {(entry.avg_coherence * 100).toFixed(0)}%
                    </TableCell>
                    <TableCell className="text-slate-400">
                      {entry.avg_latency_ms.toFixed(0)}ms
                    </TableCell>
                    <TableCell className="text-slate-400">
                      ${entry.avg_cost_usd.toFixed(4)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-slate-700 text-slate-300">
                        {entry.total_evaluations}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
