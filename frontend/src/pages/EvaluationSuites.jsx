import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, Plus, Play, Settings2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { LoadingState, ErrorState, EmptyState } from '@/components/shared';
import { useDatasets, useModels, useCreateExperiment, useRunEvaluation } from '@/api/hooks';
import { toast } from 'sonner';

const DEFAULT_WEIGHTS = {
  correctness: 0.25,
  relevance: 0.20,
  coherence: 0.15,
  faithfulness: 0.15,
  safety: 0.15,
  conciseness: 0.10,
};

const DEFAULT_JUDGE_MODEL = 'deepseek/deepseek-r1:free';

export default function EvaluationSuites() {
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [quickRunOpen, setQuickRunOpen] = useState(false);
  const [newSuite, setNewSuite] = useState({
    name: '',
    description: '',
    dataset_id: '',
    judge_model: DEFAULT_JUDGE_MODEL,
    models: [],
    rubric: '',
    scoring_weights: { ...DEFAULT_WEIGHTS },
  });
  const [quickPrompts, setQuickPrompts] = useState('');

  const { data: datasets, isLoading: datasetsLoading } = useDatasets();
  const { data: models, isLoading: modelsLoading } = useModels();
  const createExperiment = useCreateExperiment();
  const runEvaluation = useRunEvaluation();

  const judgeModels = models?.filter(m => m.is_judge_capable && m.is_active) || [];
  const candidateModels = models?.filter(m => m.is_active) || [];

  const handleModelToggle = (modelId) => {
    setNewSuite(prev => ({
      ...prev,
      models: prev.models.includes(modelId)
        ? prev.models.filter(id => id !== modelId)
        : [...prev.models, modelId]
    }));
  };

  const handleWeightChange = (metric, value) => {
    setNewSuite(prev => ({
      ...prev,
      scoring_weights: {
        ...prev.scoring_weights,
        [metric]: value[0],
      }
    }));
  };

  const handleCreateAndRun = async () => {
    if (!newSuite.name.trim()) {
      toast.error('Please enter a suite name');
      return;
    }
    if (newSuite.models.length === 0) {
      toast.error('Please select at least one model');
      return;
    }

    try {
      // Create experiment
      const experiment = await createExperiment.mutateAsync({
        name: newSuite.name,
        description: newSuite.description,
        dataset_id: newSuite.dataset_id || null,
        judge_model: newSuite.judge_model || null,
        rubric: newSuite.rubric || null,
        scoring_weights: newSuite.scoring_weights,
      });

      // Run evaluation
      await runEvaluation.mutateAsync({
        experiment_id: experiment.id,
        models: newSuite.models,
        dataset_id: newSuite.dataset_id || null,
        judge_model: newSuite.judge_model || null,
      });

      toast.success('Evaluation started!');
      setCreateOpen(false);
      navigate(`/experiments/${experiment.id}`);
    } catch (err) {
      toast.error('Failed to start evaluation');
    }
  };

  const handleQuickRun = async () => {
    const prompts = quickPrompts.split('\n').filter(p => p.trim());
    if (prompts.length === 0) {
      toast.error('Please enter at least one prompt');
      return;
    }

    try {
      const result = await runEvaluation.mutateAsync({
        prompts,
        models: candidateModels.slice(0, 3).map(m => m.model_id),
      });
      toast.success('Quick evaluation started!');
      setQuickRunOpen(false);
      navigate(`/experiments/${result.experiment_id}`);
    } catch (err) {
      toast.error('Failed to run quick evaluation');
    }
  };

  return (
    <div className="space-y-6" data-testid="suites-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Evaluation Suites</h1>
          <p className="text-slate-400 text-sm mt-1">
            Create and run model evaluation experiments
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setQuickRunOpen(true)}
            variant="outline"
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <Play className="w-4 h-4 mr-2" />
            Quick Run
          </Button>
          <Button 
            onClick={() => setCreateOpen(true)}
            className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
            data-testid="create-suite-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Evaluation Suite
          </Button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card border-teal-500/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                <FlaskConical className="w-6 h-6 text-teal-400" />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Available Datasets</p>
                <p className="text-2xl font-bold gradient-text">{datasets?.length || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card border-teal-500/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                <Settings2 className="w-6 h-6 text-teal-400" />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Active Models</p>
                <p className="text-2xl font-bold gradient-text">{candidateModels.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card border-teal-500/10">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                <Play className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <p className="text-slate-400 text-sm">Judge Models</p>
                <p className="text-2xl font-bold gradient-text">{judgeModels.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* How to use */}
      <Card className="glass-card border-teal-500/10">
        <CardHeader>
          <CardTitle className="text-white">How to Run an Evaluation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-3">
                <span className="text-teal-400 font-bold">1</span>
              </div>
              <p className="text-white font-medium">Select Dataset</p>
              <p className="text-slate-500 text-sm mt-1">Choose prompts to evaluate</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-3">
                <span className="text-teal-400 font-bold">2</span>
              </div>
              <p className="text-white font-medium">Pick Models</p>
              <p className="text-slate-500 text-sm mt-1">Select models to compare</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-3">
                <span className="text-teal-400 font-bold">3</span>
              </div>
              <p className="text-white font-medium">Choose Judge</p>
              <p className="text-slate-500 text-sm mt-1">Select the evaluator model</p>
            </div>
            <div className="text-center">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-3">
                <span className="text-teal-400 font-bold">4</span>
              </div>
              <p className="text-white font-medium">Run & Analyze</p>
              <p className="text-slate-500 text-sm mt-1">View results & leaderboard</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create Suite Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-[#0d1320] border-slate-800 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-white">Create Evaluation Suite</DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure and run a new model evaluation experiment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Suite Name *</Label>
                <Input
                  value={newSuite.name}
                  onChange={(e) => setNewSuite({ ...newSuite, name: e.target.value })}
                  placeholder="e.g., Code Review Comparison"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Description</Label>
                <Textarea
                  value={newSuite.description}
                  onChange={(e) => setNewSuite({ ...newSuite, description: e.target.value })}
                  placeholder="What are you evaluating?"
                  className="bg-slate-900 border-slate-700 text-white"
                  rows={2}
                />
              </div>
            </div>

            {/* Dataset Selection */}
            <div className="space-y-2">
              <Label className="text-slate-300">Dataset</Label>
              <Select
                value={newSuite.dataset_id}
                onValueChange={(value) => setNewSuite({ ...newSuite, dataset_id: value })}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue placeholder="Select a dataset (optional)" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {datasets?.map((ds) => (
                    <SelectItem key={ds.id} value={ds.id} className="text-white">
                      {ds.name} ({ds.entry_count} entries)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Judge Model */}
            <div className="space-y-2">
              <Label className="text-slate-300">Judge Model</Label>
              <Select
                value={newSuite.judge_model}
                onValueChange={(value) => setNewSuite({ ...newSuite, judge_model: value })}
              >
                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                  <SelectValue placeholder="Select judge model (default: DeepSeek R1 Free)" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-700">
                  {judgeModels.map((m) => (
                    <SelectItem key={m.id} value={m.model_id} className="text-white">
                      {m.name} {m.is_free && '(Free)'} {m.model_id === DEFAULT_JUDGE_MODEL && '★ Default'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Model Selection */}
            <div className="space-y-2">
              <Label className="text-slate-300">Models to Evaluate *</Label>
              <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto p-2 bg-slate-900/50 rounded-lg border border-slate-800">
                {candidateModels.map((model) => (
                  <div
                    key={model.id}
                    className="flex items-center gap-2 p-2 rounded hover:bg-slate-800/50"
                  >
                    <Checkbox
                      checked={newSuite.models.includes(model.model_id)}
                      onCheckedChange={() => handleModelToggle(model.model_id)}
                      className="border-slate-600 data-[state=checked]:bg-violet-600"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm truncate">{model.name}</p>
                      <p className="text-slate-500 text-xs truncate">{model.model_id}</p>
                    </div>
                    {model.is_free && (
                      <Badge className="bg-emerald-500/20 text-emerald-400 text-xs">Free</Badge>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                {newSuite.models.length} model(s) selected
              </p>
            </div>

            {/* Scoring Weights */}
            <div className="space-y-4">
              <Label className="text-slate-300">Scoring Weights</Label>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(newSuite.scoring_weights).map(([metric, weight]) => (
                  <div key={metric} className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-sm capitalize">{metric}</span>
                      <span className="text-white text-sm">{(weight * 100).toFixed(0)}%</span>
                    </div>
                    <Slider
                      value={[weight]}
                      onValueChange={(value) => handleWeightChange(metric, value)}
                      max={1}
                      step={0.05}
                      className="[&_[role=slider]]:bg-violet-600"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Rubric */}
            <div className="space-y-2">
              <Label className="text-slate-300">Custom Rubric (optional)</Label>
              <Textarea
                value={newSuite.rubric}
                onChange={(e) => setNewSuite({ ...newSuite, rubric: e.target.value })}
                placeholder="Add custom evaluation criteria..."
                className="bg-slate-900 border-slate-700 text-white"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} className="text-slate-400">
              Cancel
            </Button>
            <Button 
              onClick={handleCreateAndRun} 
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
              disabled={createExperiment.isPending || runEvaluation.isPending}
            >
              <Play className="w-4 h-4 mr-2" />
              {createExperiment.isPending || runEvaluation.isPending ? 'Starting...' : 'Run Evaluation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Quick Run Dialog */}
      <Dialog open={quickRunOpen} onOpenChange={setQuickRunOpen}>
        <DialogContent className="bg-[#0d1320] border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Quick Evaluation</DialogTitle>
            <DialogDescription className="text-slate-400">
              Run a quick evaluation with custom prompts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Prompts (one per line)</Label>
              <Textarea
                value={quickPrompts}
                onChange={(e) => setQuickPrompts(e.target.value)}
                placeholder="What is machine learning?&#10;Explain quantum computing&#10;Write a Python hello world"
                className="bg-slate-900 border-slate-700 text-white min-h-[200px]"
              />
            </div>
            <p className="text-xs text-slate-500">
              Will evaluate using the first 3 active models with default judge.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setQuickRunOpen(false)} className="text-slate-400">
              Cancel
            </Button>
            <Button 
              onClick={handleQuickRun} 
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
              disabled={runEvaluation.isPending}
            >
              <Play className="w-4 h-4 mr-2" />
              {runEvaluation.isPending ? 'Starting...' : 'Run Quick Eval'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
