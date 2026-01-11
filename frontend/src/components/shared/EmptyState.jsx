import { Inbox, Sparkles } from 'lucide-react';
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
    <div className={cn("flex flex-col items-center justify-center py-16", className)}>
      <div className="relative">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-teal-500/10 to-purple-500/10 flex items-center justify-center border border-teal-500/20">
          <Icon className="w-8 h-8 text-slate-500" />
        </div>
        <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br from-teal-400 to-purple-500 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-white" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-white mt-6">{title}</h3>
      <p className="text-slate-400 text-sm mt-2 text-center max-w-md">{message}</p>
      {actionLabel && onAction && (
        <Button 
          onClick={onAction}
          className="mt-6 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-white rounded-xl shadow-lg shadow-teal-500/20"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
