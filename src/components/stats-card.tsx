import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

type StatsCardProps = {
  title: string;
  value: number;
  icon: LucideIcon;
  change?: number;
  description?: string;
};

export function StatsCard({ title, value, icon: Icon, change, description }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{formatCurrency(value)}</div>
        {change !== undefined && (
          <p
            className={cn(
              'text-xs text-muted-foreground',
              change > 0 ? 'text-green-600' : 'text-red-600'
            )}
          >
            {change > 0 ? '+' : ''}
            {change.toFixed(2)}% from last month
          </p>
        )}
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
