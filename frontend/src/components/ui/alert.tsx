import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

type AlertVariant = 'error' | 'success' | 'warning' | 'info';

const STYLES: Record<AlertVariant, string> = {
  error: 'border-red-200 bg-red-50 text-red-800',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  info: 'border-blue-200 bg-blue-50 text-blue-800',
};

const ICONS: Record<AlertVariant, React.ReactNode> = {
  error: <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />,
  warning: <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />,
  info: <Info className="h-4 w-4 shrink-0 mt-0.5" />,
};

export const Alert: React.FC<{
  variant?: AlertVariant;
  title?: string;
  description?: React.ReactNode;
  className?: string;
}> = ({ variant = 'info', title, description, className }) => (
  <div
    className={cn(
      'flex items-start gap-2.5 rounded-lg border p-3.5 text-sm',
      STYLES[variant],
      className
    )}
  >
    {ICONS[variant]}
    <div className="space-y-0.5">
      {title && <div className="font-semibold">{title}</div>}
      {description && <div className="text-xs sm:text-sm opacity-90">{description}</div>}
    </div>
  </div>
);
