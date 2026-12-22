import { step } from '@/lib/evidence';
/** A citation. Links to the step in the timeline and fails the build if the step is missing. */
export function Ref({ id }: { id: string }) {
  return <a className="ref" href={`#${step(id).id}`} title={step(id).intent}>{id}</a>;
}
