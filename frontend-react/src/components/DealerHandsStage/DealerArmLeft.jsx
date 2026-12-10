import { DealerHandLeft } from './DealerHandLeft';

export function DealerArmLeft({ stateClass = 'state-idle' }) {
  return (
    <div className={`dhs-arm-wrap left ${stateClass}`} aria-hidden="true">
      <DealerHandLeft />
    </div>
  );
}
