import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ErrorState({ 
  className, 
  title = 'Something went wrong', 
  message = 'Failed to load data. Please try again.',
  onRetry 
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-16", className)}>
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-8 h-8 text-red-400" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="text-slate-400 text-sm mt-2 text-center max-w-md">{message}</p>
      {onRetry && (
        <Button 
          onClick={onRetry} 
          variant="outline" 
          className="mt-6 border-teal-500/30 text-teal-400 hover:bg-teal-500/10 hover:border-teal-500/50 rounded-xl"
        >
          Try Again
        </Button>
      )}
    </div>
  );
}
