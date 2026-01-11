import { Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function EmptyState({ 
  className, 
  title = 'No data yet', 
  message = 'Get started by creating your first item.',
  actionLabel,
  onAction,
  icon: Icon = Inbox
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-12", className)}>
      <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center">
        <Icon className="w-8 h-8 text-slate-500" />
      </div>
      <h3 className="text-lg font-semibold text-white mt-4">{title}</h3>
      <p className="text-slate-400 text-sm mt-1 text-center max-w-md">{message}</p>
      {actionLabel && onAction && (
        <Button 
          onClick={onAction}
          className="mt-4 bg-violet-600 hover:bg-violet-700"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
