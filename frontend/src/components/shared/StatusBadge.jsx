import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const statusStyles = {
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  running: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  failed: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export function StatusBadge({ status, className }) {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        "capitalize",
        statusStyles[status] || 'bg-slate-500/20 text-slate-400 border-slate-500/30',
        className
      )}
    >
      {status}
    </Badge>
  );
}
