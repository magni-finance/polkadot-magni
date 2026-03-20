import { cn } from '@/lib/utils';

import { X } from 'lucide-react';
import React from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  badge?: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  onClose?: (id: string) => void;
  duration?: number;
}

const variantStyles: Record<ToastVariant, string> = {
  success: '',
  error: '',
  warning: '',
  info: '',
};

const badgeVariantStyles: Record<ToastVariant, string> = {
  success: 'border-green-500/50 text-green-200',
  error: 'border-red-500/50 text-red-200',
  warning: 'border-yellow-500/50 text-yellow-200',
  info: 'border-blue-500/50 text-blue-200',
};

export const Toast: React.FC<ToastProps> = ({ id, badge, title, description, variant = 'info', onClose }) => {
  return (
    <div
      className={cn(
        'relative flex flex-col gap-[6px] rounded-2xl backdrop-blur-[72px] transition-all duration-300',
        'animate-in slide-in-from-right-full fade-in-0',
      )}
      style={{
        width: '320px',
        padding: '16px 20px',
        backgroundColor: 'rgba(153, 153, 153, 0.2)',
      }}
    >
      {badge && (
        <div
          className={cn(
            'inline-flex h-5 w-fit items-center justify-center rounded-full border px-2',
            'border-[#999999] text-[#CCCCCC]',
            badgeVariantStyles[variant],
          )}
          style={{
            fontSize: '10px',
            fontFamily: 'Clash Grotesk, sans-serif',
            fontWeight: 500,
            lineHeight: '1.04em',
            height: '20px',
          }}
        >
          {badge}
        </div>
      )}

      <div className="flex flex-col gap-[2px]">
        <div className="flex items-center gap-2">
          <h3
            className="text-white"
            style={{
              fontFamily: 'Clash Grotesk, sans-serif',
              fontSize: '16px',
              fontWeight: 500,
              lineHeight: '1.3em',
            }}
          >
            {title}
          </h3>
        </div>

        {description && (
          <p
            style={{
              fontFamily: 'Clash Grotesk, sans-serif',
              fontSize: '14px',
              fontWeight: 400,
              lineHeight: '1.5em',
              color: 'rgba(255, 255, 255, 0.8)',
            }}
          >
            {description}
          </p>
        )}
      </div>

      {onClose && (
        <button
          onClick={() => onClose(id)}
          className="absolute right-3 top-3 rounded-full p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Close notification"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
};
