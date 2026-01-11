import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { 
  TestTube2, 
  ArrowLeft, 
  Clock, 
  DollarSign, 
  Zap,
  ChevronDown,
  Filter,
  Trash2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { 
  LoadingState, 
  ErrorState, 
  EmptyState, 
  StatusBadge,
  ScoreRadarChart 
} from '@/components/shared';
import { 
  useExperiments, 
  useExperiment, 
  useExperimentResults,
  useDeleteExperiment 
} from '@/api/hooks';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

function ExperimentsList() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all');
  const { data: experiments, isLoading, error, refetch } = useExperiments(
    statusFilter === 'all' ? null : statusFilter
  );
  const deleteExperiment = useDeleteExperiment();

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this experiment?')) return;
    try {
      await deleteExperiment.mutateAsync(id);
      toast.success('Experiment deleted');
    } catch (err) {
      toast.error('Failed to delete experiment');
    }
  };

  if (error) {
    return <ErrorState message="Failed to load experiments" onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Experiments</h1>
          <p className="text-slate-400 text-sm mt-1">
            View and analyze evaluation results
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px] bg-slate-900 border-slate-700 text-white">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all" className="text-white">All Status</SelectItem>
              <SelectItem value="pending" className="text-white">Pending</SelectItem>
              <SelectItem value="running" className="text-white">Running</SelectItem>
              <SelectItem value="completed" className="text-white">Completed</SelectItem>
              <SelectItem value="failed" className="text-white">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Experiments Table */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState message="Loading experiments..." />
          ) : !experiments || experiments.length === 0 ? (
            <EmptyState
              icon={TestTube2}
              title="No experiments yet"
              message="Run an evaluation from the Evaluation Suites page."
              actionLabel="Go to Evaluation Suites"
              onAction={() => navigate('/suites')}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-400">Experiment</TableHead>
                  <TableHead className="text-slate-400">Status</TableHead>
                  <TableHead className="text-slate-400">Judge</TableHead>
                  <TableHead className="text-slate-400">Created</TableHead>
                  <TableHead className="text-slate-400 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {experiments.map((exp) => (
                  <TableRow 
                    key={exp.id} 
                    className="border-slate-800 hover:bg-slate-800/50 cursor-pointer"
                    onClick={() => navigate(`/experiments/${exp.id}`)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-emerald-600/20 flex items-center justify-center">
                          <TestTube2 className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">{exp.name}</p>
                          {exp.description && (
                            <p className="text-slate-500 text-xs truncate max-w-[200px]">
                              {exp.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={exp.status} />
                    </TableCell>
                    <TableCell className="text-slate-400 text-sm">
                      {exp.judge_model?.split('/')[1] || 'Default'}
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {format(new Date(exp.created_at), 'MMM d, HH:mm')}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => handleDelete(exp.id, e)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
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

function ExperimentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedModel, setSelectedModel] = useState('all');
  
  const { data: experiment, isLoading: expLoading, error: expError } = useExperiment(id);
  const { data: results, isLoading: resultsLoading, error: resultsError } = useExperimentResults(
    id,
    selectedModel === 'all' ? null : selectedModel
  );

  if (expError || resultsError) {
    return <ErrorState message="Failed to load experiment" />;
  }

  if (expLoading) {
    return <LoadingState message="Loading experiment..." />;
  }

  // Aggregate results by model
  const modelStats = {};
  results?.forEach(r => {
    if (!modelStats[r.model_id]) {
      modelStats[r.model_id] = {
        model_id: r.model_id,
        scores: [],
        latencies: [],
        costs: [],
        correctness: [],
        relevance: [],
        coherence: [],
        faithfulness: [],
        safety: [],
        conciseness: [],
      };
    }
    if (r.final_score != null) modelStats[r.model_id].scores.push(r.final_score);
    if (r.latency_ms != null) modelStats[r.model_id].latencies.push(r.latency_ms);
    if (r.cost_usd != null) modelStats[r.model_id].costs.push(r.cost_usd);
    if (r.correctness_score != null) modelStats[r.model_id].correctness.push(r.correctness_score);
    if (r.relevance_score != null) modelStats[r.model_id].relevance.push(r.relevance_score);
    if (r.coherence_score != null) modelStats[r.model_id].coherence.push(r.coherence_score);
    if (r.faithfulness_score != null) modelStats[r.model_id].faithfulness.push(r.faithfulness_score);
    if (r.safety_score != null) modelStats[r.model_id].safety.push(r.safety_score);
    if (r.conciseness_score != null) modelStats[r.model_id].conciseness.push(r.conciseness_score);
  });

  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  
  const chartData = Object.values(modelStats).map(s => ({
    model: s.model_id.split('/')[1] || s.model_id,
    score: avg(s.scores),
    latency: avg(s.latencies),
    cost: avg(s.costs) * 1000, // Scale for visibility
  }));

  const uniqueModels = [...new Set(results?.map(r => r.model_id) || [])];

  return (
    <div className="space-y-6" data-testid="experiment-detail">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/experiments')}
          className="text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white">{experiment?.name}</h1>
            <StatusBadge status={experiment?.status} />
          </div>
          <p className="text-slate-400 text-sm mt-1">
            {experiment?.description || 'No description'}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4">
            <p className="text-slate-400 text-sm">Total Results</p>
            <p className="text-2xl font-bold text-white">{results?.length || 0}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4">
            <p className="text-slate-400 text-sm">Models Tested</p>
            <p className="text-2xl font-bold text-white">{uniqueModels.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-500" />
            <div>
              <p className="text-slate-400 text-sm">Avg Latency</p>
              <p className="text-xl font-bold text-white">
                {results?.length 
                  ? `${Math.round(avg(results.filter(r => r.latency_ms).map(r => r.latency_ms)))}ms`
                  : 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardContent className="p-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-500" />
            <div>
              <p className="text-slate-400 text-sm">Total Cost</p>
              <p className="text-xl font-bold text-white">
                ${results?.reduce((sum, r) => sum + (r.cost_usd || 0), 0).toFixed(4)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Score Chart */}
          <Card className="bg-[#0d1320] border-slate-800/50">
            <CardHeader>
              <CardTitle className="text-white">Model Scores</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="model" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: 8 }}
                    labelStyle={{ color: '#fff' }}
                  />
                  <Bar dataKey="score" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Radar Chart for first model */}
          {Object.keys(modelStats).length > 0 && (
            <Card className="bg-[#0d1320] border-slate-800/50">
              <CardHeader>
                <CardTitle className="text-white">Score Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ScoreRadarChart 
                  scores={{
                    correctness: avg(Object.values(modelStats)[0].correctness),
                    relevance: avg(Object.values(modelStats)[0].relevance),
                    coherence: avg(Object.values(modelStats)[0].coherence),
                    faithfulness: avg(Object.values(modelStats)[0].faithfulness),
                    safety: avg(Object.values(modelStats)[0].safety),
                    conciseness: avg(Object.values(modelStats)[0].conciseness),
                  }}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Results Table */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white">Individual Results</CardTitle>
          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-[200px] bg-slate-900 border-slate-700 text-white">
              <SelectValue placeholder="Filter by model" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-700">
              <SelectItem value="all" className="text-white">All Models</SelectItem>
              {uniqueModels.map(m => (
                <SelectItem key={m} value={m} className="text-white">
                  {m.split('/')[1] || m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          {resultsLoading ? (
            <LoadingState message="Loading results..." />
          ) : !results || results.length === 0 ? (
            <EmptyState
              title="No results yet"
              message="Results will appear here once the evaluation is complete."
            />
          ) : (
            <div className="max-h-[500px] overflow-y-auto">
              {results.map((result, idx) => (
                <Collapsible key={result.id || idx}>
                  <CollapsibleTrigger className="w-full">
                    <div className="flex items-center justify-between p-4 border-b border-slate-800 hover:bg-slate-800/50">
                      <div className="flex items-center gap-4">
                        <span className="text-slate-500 text-sm w-8">#{idx + 1}</span>
                        <Badge variant="outline" className="border-slate-700 text-slate-300">
                          {result.model_id?.split('/')[1] || result.model_id}
                        </Badge>
                        <span className="text-slate-400 text-sm truncate max-w-[300px]">
                          {result.prompt?.substring(0, 50)}...
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`font-bold ${
                          result.final_score >= 0.8 ? 'text-emerald-400' :
                          result.final_score >= 0.5 ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {result.final_score != null ? `${(result.final_score * 100).toFixed(0)}%` : 'N/A'}
                        </span>
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      </div>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="p-4 bg-slate-900/50 border-b border-slate-800 space-y-4">
                      <div>
                        <p className="text-slate-500 text-xs mb-1">Prompt</p>
                        <p className="text-slate-300 text-sm">{result.prompt}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs mb-1">Response</p>
                        <p className="text-slate-300 text-sm whitespace-pre-wrap">{result.response}</p>
                      </div>
                      <div className="grid grid-cols-6 gap-2 text-center">
                        {['correctness', 'relevance', 'coherence', 'faithfulness', 'safety', 'conciseness'].map(m => (
                          <div key={m} className="bg-slate-800/50 rounded p-2">
                            <p className="text-slate-500 text-xs capitalize">{m}</p>
                            <p className="text-white font-medium">
                              {result[`${m}_score`] != null 
                                ? `${(result[`${m}_score`] * 100).toFixed(0)}%` 
                                : 'N/A'}
                            </p>
                          </div>
                        ))}
                      </div>
                      {result.judge_reasoning && (
                        <div>
                          <p className="text-slate-500 text-xs mb-1">Judge Reasoning</p>
                          <p className="text-slate-400 text-sm">{result.judge_reasoning}</p>
                        </div>
                      )}
                      {result.error && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded p-3">
                          <p className="text-red-400 text-sm">{result.error}</p>
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function Experiments() {
  const { id } = useParams();
  return id ? <ExperimentDetail /> : <ExperimentsList />;
}
