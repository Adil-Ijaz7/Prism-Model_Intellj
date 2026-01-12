import { useState } from 'react';
import { Cpu, Plus, Trash2, Star, DollarSign, Check, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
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
import { useModels, useCreateModel, useDeleteModel, useSeedModels, useUpdateModel } from '@/api/hooks';
import { toast } from 'sonner';

export default function Models() {
  const [createOpen, setCreateOpen] = useState(false);
  const [newModel, setNewModel] = useState({
    name: '',
    provider: 'openrouter',
    model_id: '',
    description: '',
    is_free: false,
    is_judge_capable: false,
  });

  const { data: models, isLoading, error, refetch } = useModels(false);
  const createModel = useCreateModel();
  const deleteModel = useDeleteModel();
  const seedModels = useSeedModels();
  const updateModel = useUpdateModel();

  const handleCreate = async () => {
    if (!newModel.name.trim() || !newModel.model_id.trim()) {
      toast.error('Please fill in required fields');
      return;
    }
    try {
      await createModel.mutateAsync(newModel);
      toast.success('Model created successfully');
      setCreateOpen(false);
      setNewModel({
        name: '',
        provider: 'openrouter',
        model_id: '',
        description: '',
        is_free: false,
        is_judge_capable: false,
      });
    } catch (err) {
      toast.error('Failed to create model');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to deactivate this model?')) return;
    try {
      await deleteModel.mutateAsync(id);
      toast.success('Model deactivated');
    } catch (err) {
      toast.error('Failed to deactivate model');
    }
  };

  const handleSeed = async () => {
    try {
      const result = await seedModels.mutateAsync();
      toast.success(result.message);
    } catch (err) {
      toast.error('Failed to seed models');
    }
  };

  const handleToggleActive = async (model) => {
    try {
      await updateModel.mutateAsync({
        id: model.id,
        data: { is_active: !model.is_active }
      });
      toast.success(`Model ${model.is_active ? 'deactivated' : 'activated'}`);
    } catch (err) {
      toast.error('Failed to update model');
    }
  };

  if (error) {
    return <ErrorState message="Failed to load models" onRetry={refetch} />;
  }

  return (
    <div className="space-y-6" data-testid="models-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Models</h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage LLM models for evaluation
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleSeed}
            variant="outline"
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
            disabled={seedModels.isPending}
          >
            {seedModels.isPending ? 'Seeding...' : 'Seed Default Models'}
          </Button>
          <Button 
            onClick={() => setCreateOpen(true)}
            className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
            data-testid="create-model-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Model
          </Button>
        </div>
      </div>

      {/* Models Table */}
      <Card className="glass-card border-teal-500/10">
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState message="Loading models..." />
          ) : !models || models.length === 0 ? (
            <EmptyState
              icon={Cpu}
              title="No models yet"
              message="Add models to start evaluating. Click 'Seed Default Models' to add common models."
              actionLabel="Seed Default Models"
              onAction={handleSeed}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-teal-500/10 hover:bg-transparent">
                  <TableHead className="text-slate-400">Model</TableHead>
                  <TableHead className="text-slate-400">Provider</TableHead>
                  <TableHead className="text-slate-400">Role</TableHead>
                  <TableHead className="text-slate-400">Cost</TableHead>
                  <TableHead className="text-slate-400">Active</TableHead>
                  <TableHead className="text-slate-400 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {models.map((model) => (
                  <TableRow 
                    key={model.id} 
                    className="border-teal-500/5 hover:bg-teal-500/5"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                          <Cpu className="w-4 h-4 text-teal-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-white font-medium">{model.name}</p>
                            {model.is_judge_capable && (
                              <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          <p className="text-slate-500 text-xs font-mono">{model.model_id}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-slate-700 text-slate-300 capitalize">
                        {model.provider}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Badge 
                          variant="outline" 
                          className="border-blue-500/30 text-blue-400 text-xs"
                        >
                          Candidate
                        </Badge>
                        {model.is_judge_capable && (
                          <Badge 
                            variant="outline" 
                            className="border-yellow-500/30 text-yellow-400 text-xs"
                          >
                            Judge
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {model.is_free ? (
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                          Free
                        </Badge>
                      ) : (
                        <span className="text-slate-400 text-sm flex items-center gap-1">
                          <DollarSign className="w-3 h-3" />
                          Paid
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={model.is_active}
                        onCheckedChange={() => handleToggleActive(model)}
                        className="data-[state=checked]:bg-violet-600"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(model.id)}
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

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
          <span>Judge capable</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">
            Free
          </Badge>
          <span>No API cost</span>
        </div>
      </div>

      {/* Create Model Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-[#0d1320] border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Add New Model</DialogTitle>
            <DialogDescription className="text-slate-400">
              Register a new LLM model for evaluation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-300">Display Name *</Label>
                <Input
                  value={newModel.name}
                  onChange={(e) => setNewModel({ ...newModel, name: e.target.value })}
                  placeholder="e.g., GPT-4o"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-300">Provider</Label>
                <Input
                  value={newModel.provider}
                  onChange={(e) => setNewModel({ ...newModel, provider: e.target.value })}
                  placeholder="openrouter"
                  className="bg-slate-900 border-slate-700 text-white"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Model ID *</Label>
              <Input
                value={newModel.model_id}
                onChange={(e) => setNewModel({ ...newModel, model_id: e.target.value })}
                placeholder="e.g., openai/gpt-4o"
                className="bg-slate-900 border-slate-700 text-white font-mono"
              />
              <p className="text-xs text-slate-500">The OpenRouter model identifier</p>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Description</Label>
              <Input
                value={newModel.description}
                onChange={(e) => setNewModel({ ...newModel, description: e.target.value })}
                placeholder="Brief description..."
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  checked={newModel.is_free}
                  onCheckedChange={(checked) => setNewModel({ ...newModel, is_free: checked })}
                  className="data-[state=checked]:bg-emerald-600"
                />
                <Label className="text-slate-300">Free tier</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={newModel.is_judge_capable}
                  onCheckedChange={(checked) => setNewModel({ ...newModel, is_judge_capable: checked })}
                  className="data-[state=checked]:bg-yellow-600"
                />
                <Label className="text-slate-300">Can be judge</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} className="text-slate-400">
              Cancel
            </Button>
            <Button 
              onClick={handleCreate} 
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
              disabled={createModel.isPending}
            >
              {createModel.isPending ? 'Creating...' : 'Add Model'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
