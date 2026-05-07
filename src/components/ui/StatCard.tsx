import { type LucideIcon } from 'lucide-react';
import { GlassCard } from './GlassCard';
import { useAnimatedCounter } from '@/hooks/useAnimatedCounter';
import { cn } from '@/utils/cn';

interface Props {
  title: string;
  value: number;
  icon: LucideIcon;
  trend?: number;
  color: 'purple' | 'emerald' | 'rose' | 'amber';
  suffix?: string;
  delay?: number;
}

const colorMap = {
  purple: {
    icon: 'text-brand-purple',
    bg: 'bg-brand-purple/10',
    glow: 'shadow-brand-purple/20',
    gradient: 'gradient-text',
  },
  emerald: {
    icon: 'text-brand-emerald',
    bg: 'bg-brand-emerald/10',
    glow: 'shadow-brand-emerald/20',
    gradient: 'gradient-text-income',
  },
  rose: {
    icon: 'text-brand-rose',
    bg: 'bg-brand-rose/10',
    glow: 'shadow-brand-rose/20',
    gradient: 'gradient-text-expense',
  },
  amber: {
    icon: 'text-brand-amber',
    bg: 'bg-brand-amber/10',
    glow: 'shadow-brand-amber/20',
    gradient: 'gradient-text',
  },
};

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  color,
  suffix = '\u20AC',
  delay = 0,
}: Props) {
  const animatedValue = useAnimatedCounter(value);
  const colors = colorMap[color];

  return (
    <GlassCard hover delay={delay}>
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            {title}
          </p>
          <p className={cn('text-2xl md:text-3xl font-bold', colors.gradient)}>
            {animatedValue}
            <span className="text-lg ml-0.5">{suffix}</span>
          </p>
          {trend !== undefined && (
            <p
              className={cn(
                'text-xs font-semibold',
                trend >= 0 ? 'text-brand-emerald' : 'text-brand-rose'
              )}
            >
              {trend >= 0 ? '+' : ''}
              {trend.toFixed(1)}% vs. mes anterior
            </p>
          )}
        </div>
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl',
            colors.bg
          )}
        >
          <Icon size={24} className={colors.icon} />
        </div>
      </div>
    </GlassCard>
  );
}
