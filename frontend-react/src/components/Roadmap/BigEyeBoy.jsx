import { DerivedRoadGrid } from './DerivedRoads';

export function BigEyeBoy({ cells = [], compact = false }) {
  return <DerivedRoadGrid cells={cells} kind="bigEyeBoy" label="Big Eye Boy" compact={compact} />;
}
