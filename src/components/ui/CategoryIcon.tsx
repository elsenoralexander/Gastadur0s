import * as LucideIcons from 'lucide-react';
import { cn } from '@/utils/cn';

interface Props {
  iconName: string;
  color: string;
  size?: number;
  withBg?: boolean;
  className?: string;
}

export function CategoryIcon({
  iconName,
  color,
  size = 20,
  withBg = true,
  className,
}: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const icons = LucideIcons as unknown as Record<string, React.ComponentType<{ size?: number; style?: React.CSSProperties; className?: string }>>;
  const IconComponent = icons[iconName] || LucideIcons.CircleDot;

  if (!withBg) {
    return <IconComponent size={size} style={{ color }} className={className} />;
  }

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-xl',
        className
      )}
      style={{
        backgroundColor: `${color}15`,
        width: size + 16,
        height: size + 16,
      }}
    >
      <IconComponent size={size} style={{ color }} />
    </div>
  );
}
