import { Compass } from 'lucide-react';
import './StatusMessage.css';

interface StatusMessageProps {
  variant?: 'loading' | 'error';
  message: string;
}

export function StatusMessage({ variant = 'loading', message }: StatusMessageProps) {
  return (
    <div
      className={`status-message status-message--${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      {variant === 'loading' && (
        <Compass className="status-message__icon" size={24} aria-hidden="true" />
      )}
      <p>{message}</p>
    </div>
  );
}
