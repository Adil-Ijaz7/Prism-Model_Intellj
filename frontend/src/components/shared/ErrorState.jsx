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
    <div className={cn("flex flex-col items-center justify-center py-12", className)}>
      <AlertCircle className="w-12 h-12 text-red-500/70" />
      <h3 className="text-lg font-semibold text-white mt-4">{title}</h3>
      <p className="text-slate-400 text-sm mt-1 text-center max-w-md">{message}</p>
      {onRetry && (
        <Button 
          onClick={onRetry} 
          variant="outline" 
          className="mt-4 border-slate-700 text-slate-300 hover:bg-slate-800"
        >
          Try Again
        </Button>
      )}
    </div>
  );
}
