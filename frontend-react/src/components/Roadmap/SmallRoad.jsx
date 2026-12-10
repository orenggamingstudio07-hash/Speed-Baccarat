import { DerivedRoadGrid } from './DerivedRoads';

export function SmallRoad({ cells = [], compact = false }) {
  return <DerivedRoadGrid cells={cells} kind="smallRoad" label="Small Road" compact={compact} />;
}
