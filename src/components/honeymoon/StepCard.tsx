import type { KeyboardEvent } from 'react';
import type { TripStep } from '../../types/trip';
import { assetUrl } from '../../utils/assets';
import { NordicPhotoPlaceholder } from './NordicPhotoPlaceholder';
import { StepStamp } from './StepStamp';
import './StepCard.css';

interface StepCardProps {
  step: TripStep;
  isActive?: boolean;
  onSelect?: (step: TripStep) => void;
}

export function StepCard({ step, isActive = false, onSelect }: StepCardProps) {
  const isInteractive = Boolean(onSelect);
  const ariaLabel = step.subtitle
    ? `Étape ${step.badge} — ${step.title} : ${step.subtitle}`
    : `Étape ${step.badge} — ${step.title}`;

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onSelect) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(step);
    }
  };

  return (
    <article
      data-step-id={step.id}
      className={`step-card${isInteractive ? ' step-card--interactive' : ''}${
        isActive ? ' step-card--active' : ''
      }`}
      onClick={onSelect ? () => onSelect(step) : undefined}
      onKeyDown={isInteractive ? handleKeyDown : undefined}
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      aria-current={isActive ? 'location' : undefined}
      aria-label={ariaLabel}
    >
      <div className="step-card__thumb">
        {step.photo ? (
          <img
            src={assetUrl(step.photo)}
            alt={
              step.photoAlt ||
              (step.subtitle ? `${step.title} — ${step.subtitle}` : step.title)
            }
            className="step-card__img"
            loading="lazy"
          />
        ) : (
          <NordicPhotoPlaceholder order={step.order} />
        )}
      </div>

      <div className="step-card__content">
        <StepStamp badge={step.badge} size="sm" />
        <div className="step-card__titles">
          <h3 className="step-card__title">{step.title}</h3>
          {step.subtitle && <p className="step-card__subtitle">{step.subtitle}</p>}
        </div>
      </div>
    </article>
  );
}
