import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function StatCard({ title, value, icon: Icon, description, trend, className, variant = 'default' }) {
  const variants = {
    default: 'glass-card hover-lift',
    teal: 'glass-card hover-lift border-teal-500/20 glow-teal',
    purple: 'glass-card hover-lift border-purple-500/20 glow-purple',
  };

  return (
    <Card className={cn(variants[variant], className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-slate-400">{title}</CardTitle>
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/20 to-purple-500/20 flex items-center justify-center">
            <Icon className="h-4 w-4 text-teal-400" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold gradient-text">{value}</div>
        {description && (
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        )}
        {trend !== undefined && (
          <p className={cn(
            "text-xs mt-2 font-medium",
            trend > 0 ? "text-teal-400" : trend < 0 ? "text-red-400" : "text-slate-500"
          )}>
            {trend > 0 ? '↑ +' : trend < 0 ? '↓ ' : ''}{Math.abs(trend)}% from last period
          </p>
        )}
      </CardContent>
    </Card>
  );
}
