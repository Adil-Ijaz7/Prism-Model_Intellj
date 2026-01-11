import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusStyles = {
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  running: 'bg-blue-500/10 text-blue-400 border-blue-500/30 animate-pulse',
  completed: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
  failed: 'bg-red-500/10 text-red-400 border-red-500/30',
};

export function StatusBadge({ status, className }) {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        "capitalize font-medium",
        statusStyles[status] || 'bg-slate-500/10 text-slate-400 border-slate-500/30',
        className
      )}
    >
      {status === 'running' && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-1.5 animate-pulse" />}
      {status}
    </Badge>
  );
}
