import { Link } from 'react-router-dom';
import { 
  Database, 
  Cpu, 
  TestTube2, 
  TrendingUp, 
  Play,
  ArrowRight,
  Clock,
  Sparkles,
  Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { StatCard, LoadingState, ErrorState, EmptyState, StatusBadge } from '@/components/shared';
import { useMetrics, useExperiments, useDatasets, useModels } from '@/api/hooks';
import { format } from 'date-fns';

export default function Dashboard() {
  const { data: metrics, isLoading: metricsLoading, error: metricsError } = useMetrics('month');
  const { data: experiments, isLoading: experimentsLoading } = useExperiments(null, 5);
  const { data: datasets, isLoading: datasetsLoading } = useDatasets();
  const { data: models, isLoading: modelsLoading } = useModels();

  if (metricsError) {
    return <ErrorState message="Failed to load dashboard metrics" />;
  }

  return (
    <div className="space-y-8 animate-fade-in" data-testid="dashboard-page">
      {/* Welcome Section */}
      <div className="glass-card rounded-2xl p-6 border-teal-500/20 glow-teal">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400 to-purple-500 flex items-center justify-center shadow-lg shadow-teal-500/30">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Welcome to PRISM</h1>
              <p className="text-slate-400 mt-1">Model evaluation & intelligence platform</p>
            </div>
          </div>
          <Link to="/suites">
            <Button className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-white rounded-xl shadow-lg shadow-teal-500/20 gap-2">
              <Play className="w-4 h-4" />
              New Evaluation
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Datasets"
          value={datasetsLoading ? '...' : datasets?.length || 0}
          icon={Database}
          description="Available for evaluation"
          variant="default"
        />
        <StatCard
          title="Models"
          value={modelsLoading ? '...' : models?.length || 0}
          icon={Cpu}
          description="Registered models"
          variant="default"
        />
        <StatCard
          title="Experiments"
          value={metricsLoading ? '...' : metrics?.total_experiments || 0}
          icon={TestTube2}
          description="Evaluation runs"
          variant="default"
        />
        <StatCard
          title="Top Score"
          value={metricsLoading ? '...' : 
            metrics?.top_models?.[0]?.avg_score 
              ? `${(metrics.top_models[0].avg_score * 100).toFixed(0)}%` 
              : 'N/A'
          }
          icon={TrendingUp}
          description="Best model performance"
          variant="teal"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Experiments */}
        <Card className="lg:col-span-2 glass-card border-teal-500/10">
          <CardHeader className="flex flex-row items-center justify-between border-b border-teal-500/10 pb-4">
            <CardTitle className="text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-teal-400" />
              Recent Experiments
            </CardTitle>
            <Link to="/experiments">
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-teal-400 gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-4">
            {experimentsLoading ? (
              <LoadingState message="Loading experiments..." />
            ) : !experiments || experiments.length === 0 ? (
              <EmptyState 
                title="No experiments yet"
                message="Run your first evaluation to see results here."
                icon={TestTube2}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-teal-500/10 hover:bg-transparent">
                    <TableHead className="text-slate-400">Name</TableHead>
                    <TableHead className="text-slate-400">Status</TableHead>
                    <TableHead className="text-slate-400">Judge</TableHead>
                    <TableHead className="text-slate-400">Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {experiments.slice(0, 5).map((exp) => (
                    <TableRow 
                      key={exp.id} 
                      className="border-teal-500/5 hover:bg-teal-500/5 cursor-pointer transition-colors"
                    >
                      <TableCell className="text-white font-medium">
                        <Link to={`/experiments/${exp.id}`} className="hover:text-teal-400 transition-colors">
                          {exp.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={exp.status} />
                      </TableCell>
                      <TableCell className="text-slate-400 text-sm font-mono">
                        {exp.judge_model?.split('/')[1] || 'N/A'}
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(exp.created_at), 'MMM d, HH:mm')}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="glass-card border-purple-500/10">
          <CardHeader className="border-b border-purple-500/10 pb-4">
            <CardTitle className="text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            <Link to="/suites" className="block">
              <Button 
                className="w-full justify-start bg-gradient-to-r from-teal-500/20 to-purple-500/20 hover:from-teal-500/30 hover:to-purple-500/30 text-white border border-teal-500/20 rounded-xl h-12"
                data-testid="run-evaluation-btn"
              >
                <Play className="w-4 h-4 mr-3 text-teal-400" />
                Run New Evaluation
              </Button>
            </Link>
            <Link to="/datasets" className="block">
              <Button 
                variant="outline" 
                className="w-full justify-start border-slate-700/50 text-slate-300 hover:bg-white/5 hover:border-teal-500/30 rounded-xl h-12"
              >
                <Database className="w-4 h-4 mr-3 text-slate-400" />
                Upload Dataset
              </Button>
            </Link>
            <Link to="/models" className="block">
              <Button 
                variant="outline" 
                className="w-full justify-start border-slate-700/50 text-slate-300 hover:bg-white/5 hover:border-teal-500/30 rounded-xl h-12"
              >
                <Cpu className="w-4 h-4 mr-3 text-slate-400" />
                Manage Models
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Top Models */}
      {metrics?.top_models && metrics.top_models.length > 0 && (
        <Card className="glass-card border-teal-500/10">
          <CardHeader className="border-b border-teal-500/10 pb-4">
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-teal-400" />
              Top Performing Models
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-4">
              {metrics.top_models.map((model, index) => (
                <div 
                  key={model.model_id}
                  className="flex items-center gap-4 px-5 py-4 rounded-xl bg-gradient-to-r from-teal-500/5 to-purple-500/5 border border-teal-500/10 hover-lift"
                >
                  <span className={`text-3xl font-bold ${
                    index === 0 ? 'gradient-text-gold' : 
                    index === 1 ? 'text-slate-300' : 
                    index === 2 ? 'text-amber-600' : 'text-slate-500'
                  }`}>
                    #{index + 1}
                  </span>
                  <div>
                    <p className="text-white font-semibold">{model.model_id.split('/')[1]}</p>
                    <p className="text-slate-400 text-sm">
                      Score: <span className="text-teal-400 font-medium">{(model.avg_score * 100).toFixed(1)}%</span>
                      <span className="text-slate-600 mx-2">•</span>
                      {model.evaluations} evals
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
