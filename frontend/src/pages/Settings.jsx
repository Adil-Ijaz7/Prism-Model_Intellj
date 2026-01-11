import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useHealth } from '@/api/hooks';
import { toast } from 'sonner';

const DEFAULT_WEIGHTS = {
  correctness: 0.25,
  relevance: 0.20,
  coherence: 0.15,
  faithfulness: 0.15,
  safety: 0.15,
  conciseness: 0.10,
};

export default function Settings() {
  const { data: health } = useHealth();
  const [apiUrl, setApiUrl] = useState('');
  const [savedUrl, setSavedUrl] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('aexl_api_url');
    if (stored) {
      setApiUrl(stored);
      setSavedUrl(stored);
    } else {
      const defaultUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';
      setApiUrl(defaultUrl);
      setSavedUrl(defaultUrl);
    }
  }, []);

  const handleSaveUrl = () => {
    localStorage.setItem('aexl_api_url', apiUrl);
    setSavedUrl(apiUrl);
    toast.success('API URL saved. Refresh the page to apply changes.');
  };

  return (
    <div className="space-y-6" data-testid="settings-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">
          Configure your AEXL MOL instance
        </p>
      </div>

      {/* API Configuration */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <SettingsIcon className="w-5 h-5" />
            API Configuration
          </CardTitle>
          <CardDescription className="text-slate-400">
            Configure the backend API connection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Backend API URL</Label>
            <div className="flex gap-2">
              <Input
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:8001"
                className="bg-slate-900 border-slate-700 text-white font-mono"
              />
              <Button 
                onClick={handleSaveUrl}
                className="bg-violet-600 hover:bg-violet-700"
                disabled={apiUrl === savedUrl}
              >
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
            <p className="text-xs text-slate-500">
              This URL is stored in your browser's localStorage. Changes require a page refresh.
            </p>
          </div>

          {health && (
            <div className="bg-slate-800/50 rounded-lg p-4 mt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-medium">{health.name}</p>
                  <p className="text-slate-500 text-sm">Version {health.version}</p>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                  Connected
                </Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Default Scoring Weights */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardHeader>
          <CardTitle className="text-white">Default Scoring Weights</CardTitle>
          <CardDescription className="text-slate-400">
            Default weights used for LLM-as-Judge evaluation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(DEFAULT_WEIGHTS).map(([metric, weight]) => (
              <div key={metric} className="bg-slate-800/50 rounded-lg p-4">
                <p className="text-slate-400 text-sm capitalize">{metric}</p>
                <p className="text-2xl font-bold text-white">{(weight * 100)}%</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-4">
            These weights can be customized per evaluation suite.
          </p>
        </CardContent>
      </Card>

      {/* Available Models Info */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardHeader>
          <CardTitle className="text-white">Default Models</CardTitle>
          <CardDescription className="text-slate-400">
            Pre-configured models for evaluation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { name: 'DeepSeek R1 (Free)', id: 'deepseek/deepseek-r1:free', role: 'Judge (Default)', paid: false, isDefault: true },
              { name: 'Claude Sonnet 4.5', id: 'anthropic/claude-sonnet-4.5', role: 'Judge (Premium)', paid: true },
              { name: 'Mistral Small 3.1 (Free)', id: 'mistralai/mistral-small-3.1-24b-instruct:free', role: 'Candidate', paid: false },
              { name: 'Google Gemma 3 4B (Free)', id: 'google/gemma-3-4b-it:free', role: 'Candidate', paid: false },
            ].map((model) => (
              <div key={model.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-white font-medium">{model.name}</p>
                    {model.isDefault && (
                      <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30 text-xs">
                        Default Judge
                      </Badge>
                    )}
                  </div>
                  <p className="text-slate-500 text-xs font-mono">{model.id}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-slate-700 text-slate-300">
                    {model.role}
                  </Badge>
                  <Badge className={model.paid 
                    ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  }>
                    {model.paid ? 'Paid' : 'Free'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Documentation Links */}
      <Card className="bg-[#0d1320] border-slate-800/50">
        <CardHeader>
          <CardTitle className="text-white">Documentation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <a 
              href="/docs" 
              target="_blank"
              className="flex items-center gap-3 p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-white font-medium">API Docs</p>
                <p className="text-slate-500 text-sm">OpenAPI / Swagger</p>
              </div>
            </a>
            <a 
              href="https://openrouter.ai/models" 
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-white font-medium">OpenRouter Models</p>
                <p className="text-slate-500 text-sm">Browse available models</p>
              </div>
            </a>
            <a 
              href="https://github.com" 
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <ExternalLink className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-white font-medium">GitHub Repo</p>
                <p className="text-slate-500 text-sm">Source code & issues</p>
              </div>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
