/* A project's own mark, in ink, from the brand's artwork. */
import { useId, type ComponentType } from 'react';
import { DigitalEnterpriseMark } from '../components/marks/DigitalEnterpriseMark';
import { HandoffMark } from '../components/marks/HandoffMark';
import { HyreMark } from '../components/marks/HyreMark';
import { ReveMark } from '../components/marks/ReveMark';
import { ShoSoftMark } from '../components/marks/ShoSoftMark';
import { SightpaneMark } from '../components/marks/SightpaneMark';
import { SwireMark } from '../components/marks/SwireMark';
import { VeckaMark } from '../components/marks/VeckaMark';
import { WedgeMark } from '../components/marks/WedgeMark';
import type { MarkProps } from '../components/marks/types';

const MARKS: Record<string, ComponentType<MarkProps>> = {
  shosoft: ShoSoftMark, reve: ReveMark, sightpane: SightpaneMark, vecka: VeckaMark, handoff: HandoffMark, wedge: WedgeMark,
  'digital-enterprise': DigitalEnterpriseMark, hyre: HyreMark, swire: SwireMark,
};
export function Mark({ slug, size = 20 }: { slug: string; size?: number }) {
  const uid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const M = MARKS[slug] ?? MARKS[slug.split('-')[0]];
  return M ? <span className="mark" style={{ width: size, height: size }} aria-hidden="true"><M uid={uid} size={size} /></span> : null;
}
