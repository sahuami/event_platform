import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Sheet = DialogPrimitive.Root;

export const SheetContent: React.FC<{
  side?: 'left' | 'right';
  className?: string;
  children: React.ReactNode;
}> = ({ side = 'right', className, children }) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45" />
    <DialogPrimitive.Content
      className={cn(
        'fixed top-0 bottom-0 z-50 w-full max-w-md bg-white p-6 shadow-xl overflow-y-auto focus:outline-none',
        side === 'left' ? 'left-0 border-r border-slate-200 max-w-xs' : 'right-0 border-l border-slate-200',
        className
      )}
    >
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
        <X className="h-4 w-4" />
      </DialogPrimitive.Close>
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
);

export const SheetTitle = DialogPrimitive.Title;
