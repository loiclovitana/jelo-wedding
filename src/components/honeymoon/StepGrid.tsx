import type { RefObject } from 'react';
import type { TripStep } from '../../types/trip';
import { StepCard } from './StepCard';
import './StepGrid.css';

interface StepGridProps {
  steps: TripStep[];
  activeStepId?: string | null;
  onSelectStep?: (step: TripStep) => void;
  gridRef?: RefObject<HTMLDivElement | null>;
}

export function StepGrid({ steps, activeStepId, onSelectStep, gridRef }: StepGridProps) {
  return (
    <div className="step-grid-section" aria-labelledby="steps-heading">
      <div className="step-grid-section__header">
        <h3 id="steps-heading" className="step-grid-section__heading">
          Notre itinéraire
        </h3>
      </div>

      <div className="step-grid" ref={gridRef}>
        {steps.map((step) => (
          <div
            key={step.id}
            data-feed-step-id={step.id}
            className="step-feed-item"
          >
            <StepCard
              step={step}
              isActive={step.id === activeStepId}
              onSelect={onSelectStep}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
