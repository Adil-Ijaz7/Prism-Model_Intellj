import { Link } from 'react-router-dom';
import { 
  Database, 
  Cpu, 
  TestTube2, 
  TrendingUp, 
  Play,
  ArrowRight,
  Clock
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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

  const isLoading = metricsLoading || experimentsLoading || datasetsLoading || modelsLoading;

  if (metricsError) {
    return <ErrorState message="Failed to load dashboard metrics" />;
  }

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Datasets"
          value={datasetsLoading ? '...' : datasets?.length || 0}
          icon={Database}
          description="Available for evaluation"
        />
        <StatCard
          title="Total Models"
          value={modelsLoading ? '...' : models?.length || 0}
          icon={Cpu}
          description="Registered models"
        />
        <StatCard
          title="Total Experiments"
          value={metricsLoading ? '...' : metrics?.total_experiments || 0}
          icon={TestTube2}
          description="Evaluation runs"
        />
        <StatCard
          title="Avg Score"
          value={metricsLoading ? '...' : 
            metrics?.top_models?.[0]?.avg_score 
              ? `${(metrics.top_models[0].avg_score * 100).toFixed(1)}%` 
              : 'N/A'
          }
          icon={TrendingUp}
          description="Top model performance"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Experiments */}
        <Card className="lg:col-span-2 bg-[#0d1320] border-slate-800/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">Recent Experiments</CardTitle>
            <Link to="/experiments">
              <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                View all <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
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
                  <TableRow className="border-slate-800 hover:bg-transparent">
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
                      className="border-slate-800 hover:bg-slate-800/50 cursor-pointer"
                    >
                      <TableCell className="text-white font-medium">
                        <Link to={`/experiments/${exp.id}`} className="hover:text-violet-400">
                          {exp.name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={exp.status} />
                      </TableCell>
                      <TableCell className="text-slate-400 text-sm">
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
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/suites" className="block">
              <Button 
                className="w-full justify-start bg-violet-600 hover:bg-violet-700"
                data-testid="run-evaluation-btn"
              >
                <Play className="w-4 h-4 mr-2" />
                Run New Evaluation
              </Button>
            </Link>
            <Link to="/datasets" className="block">
              <Button 
                variant="outline" 
                className="w-full justify-start border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                <Database className="w-4 h-4 mr-2" />
                Upload Dataset
              </Button>
            </Link>
            <Link to="/models" className="block">
              <Button 
                variant="outline" 
                className="w-full justify-start border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                <Cpu className="w-4 h-4 mr-2" />
                Manage Models
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Top Models */}
      {metrics?.top_models && metrics.top_models.length > 0 && (
        <Card className="bg-[#0d1320] border-slate-800/50">
          <CardHeader>
            <CardTitle className="text-white">Top Performing Models</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {metrics.top_models.map((model, index) => (
                <div 
                  key={model.model_id}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-800/50 border border-slate-700/50"
                >
                  <span className="text-2xl font-bold text-violet-400">#{index + 1}</span>
                  <div>
                    <p className="text-white font-medium">{model.model_id.split('/')[1]}</p>
                    <p className="text-slate-400 text-sm">
                      Score: {(model.avg_score * 100).toFixed(1)}% • {model.evaluations} evals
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
