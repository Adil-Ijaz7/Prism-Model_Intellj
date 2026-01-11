import { Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LoadingState({ className, message = 'Loading...' }) {
  return (
    <div className={cn("flex flex-col items-center justify-center py-16", className)}>
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-teal-500/20 border-t-teal-500 animate-spin" />
        <Sparkles className="w-5 h-5 text-teal-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      </div>
      <p className="text-slate-400 mt-4 text-sm">{message}</p>
    </div>
  );
}
