import { useLocation } from 'react-router-dom';
import { useHealth } from '@/api/hooks';
import { Badge } from '@/components/ui/badge';
import { Sparkles } from 'lucide-react';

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
    )?.[1] || 'PRISM';

  return (
    <header className="h-16 border-b border-teal-500/10 glass flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <h2 className="text-xl font-semibold text-white">{title}</h2>
      </div>
      
      <div className="flex items-center gap-4">
        {/* API Status */}
        <div className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium",
          isError ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
          isLoading ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' : 
          'bg-teal-500/10 text-teal-400 border border-teal-500/20'
        )}>
          <span className={cn(
            "w-2 h-2 rounded-full",
            isError ? 'status-offline' : 
            isLoading ? 'bg-yellow-500' : 
            'status-online'
          )} />
          {isError ? 'Offline' : isLoading ? 'Connecting...' : 'Connected'}
        </div>
        
        {health && (
          <span className="text-xs text-slate-500 font-mono">
            v{health.version}
          </span>
        )}
      </div>
    </header>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
