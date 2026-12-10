import { DerivedRoadGrid } from './DerivedRoads';

export function CockroachRoad({ cells = [], compact = false }) {
  return <DerivedRoadGrid cells={cells} kind="cockroachRoad" label="Cockroach Road" compact={compact} />;
}
