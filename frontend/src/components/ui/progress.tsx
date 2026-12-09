import * as React from 'react';
import { cn } from '../../lib/utils';

export const Progress: React.FC<{ value: number; className?: string }> = ({
  value,
  className,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div
        className="h-full bg-blue-600 transition-all"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
