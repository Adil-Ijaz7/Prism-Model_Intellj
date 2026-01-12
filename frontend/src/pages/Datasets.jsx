import { useState } from 'react';
import { 
  Database, 
  Plus, 
  Upload, 
  Trash2, 
  FileText,
  Eye,
  X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
import { 
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
import { 
  useDatasets, 
  useCreateDataset, 
  useDeleteDataset,
  useUploadDatasetCSV,
  useUploadDatasetJSONL,
  useDatasetEntries 
} from '@/api/hooks';
import { toast } from 'sonner';
import { format } from 'date-fns';

export default function Datasets() {
  const [createOpen, setCreateOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [newDataset, setNewDataset] = useState({ name: '', description: '' });
  const [uploadFile, setUploadFile] = useState(null);

  const { data: datasets, isLoading, error, refetch } = useDatasets();
  const { data: entries, isLoading: entriesLoading } = useDatasetEntries(
    selectedDataset?.id, 10, 0
  );

  const createDataset = useCreateDataset();
  const deleteDataset = useDeleteDataset();
  const uploadCSV = useUploadDatasetCSV();
  const uploadJSONL = useUploadDatasetJSONL();

  const handleCreate = async () => {
    if (!newDataset.name.trim()) {
      toast.error('Please enter a dataset name');
      return;
    }
    try {
      const created = await createDataset.mutateAsync(newDataset);
      toast.success('Dataset created successfully');
      setCreateOpen(false);
      setNewDataset({ name: '', description: '' });
      // Open upload dialog for the new dataset
      setSelectedDataset(created);
      setUploadOpen(true);
    } catch (err) {
      toast.error('Failed to create dataset');
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !selectedDataset) {
      toast.error('Please select a file');
      return;
    }
    
    try {
      const isCSV = uploadFile.name.endsWith('.csv');
      const isJSONL = uploadFile.name.endsWith('.jsonl');
      
      if (!isCSV && !isJSONL) {
        toast.error('Please upload a CSV or JSONL file');
        return;
      }

      if (isCSV) {
        await uploadCSV.mutateAsync({ 
          id: selectedDataset.id, 
          file: uploadFile,
          options: {}
        });
      } else {
        await uploadJSONL.mutateAsync({ 
          id: selectedDataset.id, 
          file: uploadFile,
          options: {}
        });
      }
      
      toast.success('File uploaded successfully');
      setUploadOpen(false);
      setUploadFile(null);
      refetch();
    } catch (err) {
      toast.error('Failed to upload file');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this dataset?')) return;
    try {
      await deleteDataset.mutateAsync(id);
      toast.success('Dataset deleted');
    } catch (err) {
      toast.error('Failed to delete dataset');
    }
  };

  const handlePreview = (dataset) => {
    setSelectedDataset(dataset);
    setPreviewOpen(true);
  };

  if (error) {
    return <ErrorState message="Failed to load datasets" onRetry={refetch} />;
  }

  return (
    <div className="space-y-6" data-testid="datasets-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Datasets</h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage evaluation datasets for your experiments
          </p>
        </div>
        <Button 
          onClick={() => setCreateOpen(true)}
          className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
          data-testid="create-dataset-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Dataset
        </Button>
      </div>

      {/* Datasets Table */}
      <Card className="glass-card border-teal-500/10">
        <CardContent className="p-0">
          {isLoading ? (
            <LoadingState message="Loading datasets..." />
          ) : !datasets || datasets.length === 0 ? (
            <EmptyState
              icon={Database}
              title="No datasets yet"
              message="Create your first dataset to start evaluating models."
              actionLabel="Create Dataset"
              onAction={() => setCreateOpen(true)}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-teal-500/10 hover:bg-transparent">
                  <TableHead className="text-slate-400">Name</TableHead>
                  <TableHead className="text-slate-400">Format</TableHead>
                  <TableHead className="text-slate-400">Entries</TableHead>
                  <TableHead className="text-slate-400">Created</TableHead>
                  <TableHead className="text-slate-400 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {datasets.map((dataset) => (
                  <TableRow 
                    key={dataset.id} 
                    className="border-teal-500/5 hover:bg-teal-500/5"
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                          <Database className="w-4 h-4 text-teal-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">{dataset.name}</p>
                          {dataset.description && (
                            <p className="text-slate-500 text-xs truncate max-w-[200px]">
                              {dataset.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-slate-700 text-slate-300">
                        {dataset.format || 'N/A'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {dataset.entry_count || 0}
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">
                      {format(new Date(dataset.created_at), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreview(dataset)}
                          className="text-slate-400 hover:text-white"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedDataset(dataset);
                            setUploadOpen(true);
                          }}
                          className="text-slate-400 hover:text-white"
                        >
                          <Upload className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(dataset.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dataset Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-[#0d1320] border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Create New Dataset</DialogTitle>
            <DialogDescription className="text-slate-400">
              Create a dataset to store evaluation prompts and expected outputs.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Name</Label>
              <Input
                value={newDataset.name}
                onChange={(e) => setNewDataset({ ...newDataset, name: e.target.value })}
                placeholder="e.g., code-review-prompts"
                className="bg-slate-900 border-slate-700 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Description (optional)</Label>
              <Textarea
                value={newDataset.description}
                onChange={(e) => setNewDataset({ ...newDataset, description: e.target.value })}
                placeholder="Describe the dataset..."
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
              onClick={handleCreate} 
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
              disabled={createDataset.isPending}
            >
              {createDataset.isPending ? 'Creating...' : 'Create & Upload'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="bg-[#0d1320] border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-white">Upload Data</DialogTitle>
            <DialogDescription className="text-slate-400">
              Upload a CSV or JSONL file with your evaluation data.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="border-2 border-dashed border-slate-700 rounded-lg p-8 text-center">
              <input
                type="file"
                accept=".csv,.jsonl"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <FileText className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                <p className="text-slate-300 font-medium">
                  {uploadFile ? uploadFile.name : 'Click to upload'}
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  CSV or JSONL files supported
                </p>
              </label>
            </div>
            <div className="text-xs text-slate-500">
              <p className="font-medium mb-1">Expected columns/keys:</p>
              <p>• <code className="text-teal-400">prompt</code> - The input prompt (required)</p>
              <p>• <code className="text-teal-400">expected_output</code> - Expected response</p>
              <p>• <code className="text-teal-400">context</code> - Additional context</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setUploadOpen(false)} className="text-slate-400">
              Cancel
            </Button>
            <Button 
              onClick={handleUpload} 
              className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
              disabled={!uploadFile || uploadCSV.isPending || uploadJSONL.isPending}
            >
              {(uploadCSV.isPending || uploadJSONL.isPending) ? 'Uploading...' : 'Upload'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Sheet */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent className="bg-[#0d1320] border-slate-800 w-[500px] sm:max-w-[500px]">
          <SheetHeader>
            <SheetTitle className="text-white">
              {selectedDataset?.name}
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {selectedDataset && (
              <>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-slate-500">Format</p>
                    <p className="text-white">{selectedDataset.format || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Entries</p>
                    <p className="text-white">{selectedDataset.entry_count || 0}</p>
                  </div>
                </div>
                {selectedDataset.description && (
                  <div>
                    <p className="text-slate-500 text-sm">Description</p>
                    <p className="text-slate-300 text-sm mt-1">{selectedDataset.description}</p>
                  </div>
                )}
                <div className="border-t border-slate-800 pt-4">
                  <p className="text-slate-400 text-sm font-medium mb-3">Preview (first 10 entries)</p>
                  {entriesLoading ? (
                    <LoadingState message="Loading entries..." />
                  ) : !entries || entries.length === 0 ? (
                    <p className="text-slate-500 text-sm">No entries yet</p>
                  ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {entries.map((entry, idx) => (
                        <div key={entry.id || idx} className="bg-slate-800/50 rounded-lg p-3">
                          <p className="text-xs text-slate-500 mb-1">Prompt #{idx + 1}</p>
                          <p className="text-slate-300 text-sm line-clamp-3">{entry.prompt}</p>
                          {entry.expected_output && (
                            <>
                              <p className="text-xs text-slate-500 mt-2 mb-1">Expected</p>
                              <p className="text-slate-400 text-xs line-clamp-2">{entry.expected_output}</p>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
