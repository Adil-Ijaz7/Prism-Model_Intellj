import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LoadingState({ className, message = 'Loading...' }) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-12", className)}>
      <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
      <p className="text-slate-400 mt-3 text-sm">{message}</p>
    </div>
  );
}
