/* Things come in out of a soft blur the first time they are seen. */
import { motion } from 'motion/react';
import { EASE, quick } from './lib';

export function Rise({ as = 'div', delay = 0, children, ...rest }: { as?: 'div' | 'p' | 'h2' | 'li' | 'section'; delay?: number; children: React.ReactNode } & Record<string, any>) {
  const M = motion[as] as any;
  return (
    <M {...rest} data-reveal="" initial={quick.back ? false : { opacity: 0, filter: 'blur(6px)' }} whileInView={{ opacity: 1, filter: 'blur(0px)' }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 0.5, delay, ease: EASE }}>
      {children}
    </M>
  );
}
