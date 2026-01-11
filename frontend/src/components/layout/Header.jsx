import { useLocation } from 'react-router-dom';
import { useHealth } from '@/api/hooks';
import { Badge } from '@/components/ui/badge';
import { Circle } from 'lucide-react';

const pageTitles = {
  '/': 'Dashboard',
  '/datasets': 'Datasets',
  '/models': 'Models',
  '/suites': 'Evaluation Suites',
  '/experiments': 'Experiments',
  '/leaderboard': 'Leaderboard',
  '/settings': 'Settings',
};

export function Header() {
  const location = useLocation();
  const { data: health, isLoading, isError } = useHealth();

  const title = pageTitles[location.pathname] || 
    Object.entries(pageTitles).find(([path]) => 
      path !== '/' && location.pathname.startsWith(path)
    )?.[1] || 'AEXL MOL';

  return (
    <header className="h-16 border-b border-slate-800/50 bg-[#0a0f1a]/80 backdrop-blur-sm flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <h2 className="text-xl font-semibold text-white">{title}</h2>
      </div>
      
      <div className="flex items-center gap-4">
        {/* API Status */}
        <Badge 
          variant="outline" 
          className={`flex items-center gap-2 ${
            isError ? 'border-red-500/50 text-red-400' : 
            isLoading ? 'border-yellow-500/50 text-yellow-400' : 
            'border-emerald-500/50 text-emerald-400'
          }`}
        >
          <Circle className={`w-2 h-2 fill-current ${
            isError ? 'text-red-500' : 
            isLoading ? 'text-yellow-500' : 
            'text-emerald-500'
          }`} />
          {isError ? 'API Offline' : isLoading ? 'Connecting...' : 'API Online'}
        </Badge>
        
        {health && (
          <span className="text-xs text-slate-500">
            v{health.version}
          </span>
        )}
      </div>
    </header>
  );
}
