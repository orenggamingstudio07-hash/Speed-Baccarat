import { DealerHandRight } from './DealerHandRight';

export function DealerArmRight({ stateClass = 'state-idle' }) {
  return (
    <div className={`dhs-arm-wrap right ${stateClass}`} aria-hidden="true">
      <DealerHandRight />
    </div>
  );
}
