import './StepStamp.css';

interface StepStampProps {
  badge: string;
  size?: 'sm' | 'md';
}

export function StepStamp({ badge, size = 'md' }: StepStampProps) {
  return (
    <span className={`step-stamp step-stamp--${size}`} aria-hidden="true">
      <span className="step-stamp__num">{badge}</span>
    </span>
  );
}
