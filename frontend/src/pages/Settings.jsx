import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, ExternalLink, Sparkles, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
    const stored = localStorage.getItem('prism_api_url');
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
    localStorage.setItem('prism_api_url', apiUrl);
    setSavedUrl(apiUrl);
    toast.success('API URL saved. Refresh the page to apply changes.');
  };

  return (
    <div className="space-y-6 animate-fade-in pb-8" data-testid="settings-page">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-400 to-purple-500 flex items-center justify-center">
          <SettingsIcon className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">Settings</h1>
          <p className="text-slate-400 text-sm mt-0.5">Configure your PRISM instance</p>
        </div>
      </div>

      {/* API Configuration */}
      <Card className="glass-card border-teal-500/10">
        <CardHeader className="border-b border-teal-500/10">
          <CardTitle className="text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-teal-400" />
            API Configuration
          </CardTitle>
          <CardDescription className="text-slate-400">
            Configure the backend API connection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label className="text-slate-300">Backend API URL</Label>
            <div className="flex gap-2">
              <Input
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:8001"
                className="bg-slate-900/50 border-slate-700 text-white font-mono rounded-xl focus:border-teal-500/50 focus:ring-teal-500/20"
              />
              <Button 
                onClick={handleSaveUrl}
                className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 rounded-xl"
                disabled={apiUrl === savedUrl}
              >
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
          </div>

          {health && (
            <div className="glass rounded-xl p-4 mt-4 border border-teal-500/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-teal-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{health.name}</p>
                    <p className="text-slate-500 text-sm">Version {health.version}</p>
                  </div>
                </div>
                <Badge className="bg-teal-500/20 text-teal-400 border-teal-500/30">
                  Connected
                </Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Default Scoring Weights */}
      <Card className="glass-card border-purple-500/10">
        <CardHeader className="border-b border-purple-500/10">
          <CardTitle className="text-white">Scoring Weights</CardTitle>
          <CardDescription className="text-slate-400">
            Default weights for LLM-as-Judge evaluation
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(DEFAULT_WEIGHTS).map(([metric, weight]) => (
              <div key={metric} className="glass rounded-xl p-4 border border-slate-700/50 hover-lift">
                <p className="text-slate-400 text-sm capitalize">{metric}</p>
                <p className="text-2xl font-bold gradient-text">{(weight * 100)}%</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Default Models */}
      <Card className="glass-card border-teal-500/10">
        <CardHeader className="border-b border-teal-500/10">
          <CardTitle className="text-white">Default Models</CardTitle>
          <CardDescription className="text-slate-400">
            Pre-configured models for evaluation
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-3">
            {[
              { name: 'DeepSeek R1 (Free)', id: 'deepseek/deepseek-r1:free', role: 'Judge', paid: false, isDefault: true },
              { name: 'Claude Sonnet 4.5', id: 'anthropic/claude-sonnet-4.5', role: 'Premium Judge', paid: true },
              { name: 'Mistral Small 3.1 (Free)', id: 'mistralai/mistral-small-3.1-24b-instruct:free', role: 'Candidate', paid: false },
              { name: 'Google Gemma 3 4B (Free)', id: 'google/gemma-3-4b-it:free', role: 'Candidate', paid: false },
            ].map((model) => (
              <div key={model.id} className="flex items-center justify-between p-4 glass rounded-xl border border-slate-700/30 hover-lift">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    model.isDefault 
                      ? 'bg-gradient-to-br from-teal-500/20 to-purple-500/20 border border-teal-500/30' 
                      : 'bg-slate-800/50'
                  }`}>
                    <Sparkles className={`w-5 h-5 ${model.isDefault ? 'text-teal-400' : 'text-slate-500'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-white font-medium">{model.name}</p>
                      {model.isDefault && (
                        <Badge className="bg-gradient-to-r from-teal-500/20 to-purple-500/20 text-teal-400 border-teal-500/30 text-xs">
                          Default Judge
                        </Badge>
                      )}
                    </div>
                    <p className="text-slate-500 text-xs font-mono">{model.id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-slate-700 text-slate-400">
                    {model.role}
                  </Badge>
                  <Badge className={model.paid 
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                    : 'bg-teal-500/20 text-teal-400 border-teal-500/30'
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
      <Card className="glass-card border-slate-700/30">
        <CardHeader className="border-b border-slate-700/30">
          <CardTitle className="text-white">Documentation</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { href: '/docs', title: 'API Docs', desc: 'OpenAPI / Swagger' },
              { href: 'https://openrouter.ai/models', title: 'OpenRouter', desc: 'Browse models' },
              { href: '#', title: 'GitHub', desc: 'Source code' },
            ].map((link) => (
              <a 
                key={link.title}
                href={link.href} 
                target={link.href.startsWith('http') ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 glass rounded-xl border border-slate-700/30 hover:border-teal-500/30 hover-lift transition-all"
              >
                <ExternalLink className="w-5 h-5 text-teal-400" />
                <div>
                  <p className="text-white font-medium">{link.title}</p>
                  <p className="text-slate-500 text-sm">{link.desc}</p>
                </div>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
