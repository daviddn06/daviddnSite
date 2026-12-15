/* One family: 16 px, a 1.5 px line, round ends. Each has one meaning and
   is the same everywhere it appears. */
const P: Record<string, React.ReactNode> = {
  mail: <><rect x="1.75" y="3.25" width="12.5" height="9.5" rx="2" /><path d="m2.25 4.5 5 3.9a1.2 1.2 0 0 0 1.5 0l5-3.9" /></>,
  doc: <><path d="M9 1.75H4.75a1.5 1.5 0 0 0-1.5 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5h6.5a1.5 1.5 0 0 0 1.5-1.5V5.5L9 1.75Z" /><path d="M9 1.75V5.5h3.75M5.75 8.5h4.5M5.75 11h3" /></>,
  linkedin: <><rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.5" /><path d="M5 7.25V11M5 5v.01M7.75 11V7.25M7.75 9c0-1 .7-1.75 1.65-1.75S11 7.9 11 9v2" /></>,
  github: <path d="M6 14.25v-2.1c-2.6.6-3.2-1.1-3.2-1.1M10 14.25v-2.3c0-.7-.1-1-.5-1.4 1.9-.2 3.6-1 3.6-4 0-.9-.3-1.6-.8-2.2.1-.3.3-1.1-.1-2.1 0 0-.7-.2-2.2.8a7.6 7.6 0 0 0-4 0c-1.5-1-2.2-.8-2.2-.8-.4 1-.2 1.8-.1 2.1-.5.6-.8 1.3-.8 2.2 0 3 1.7 3.8 3.6 4-.3.3-.5.700-.5 1.3" />,
  chat: <path d="M8 2.25c3.5 0 6.25 2.3 6.25 5.25S11.5 12.75 8 12.75c-.7 0-1.4-.1-2-.25L2.75 13.75l.8-2.6C2.4 10.2 1.75 8.9 1.75 7.5 1.75 4.55 4.5 2.25 8 2.25Z" />,
  open: <path d="M3 8h10M8.75 3.75 13 8l-4.25 4.25" />,
  back: <path d="M13 8H3M7.25 3.75 3 8l4.25 4.25" />,
  out: <path d="M4.5 11.5l7-7M5.75 4.5h5.75v5.75" />,
  down: <path d="M8 2.5v8M4.5 7.25 8 10.75l3.5-3.5M3 13.5h10" />,
  up: <path d="M8 13V3.25M3.75 7.25 8 3l4.25 4.25" />,
  stop: <rect x="4.5" y="4.5" width="7" height="7" rx="1.25" fill="currentColor" />,
  close: <path d="m4 4 8 8M12 4l-8 8" />,
  fresh: <path d="M8 3v10M3 8h10" />,
  slide: <path d="M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5" />,
  sound: <><path d="M2.25 6v4h2.5L8 12.75V3.25L4.75 6h-2.5Z" /><path d="M10.75 5.75a3.2 3.2 0 0 1 0 4.5M12.6 3.9a5.8 5.8 0 0 1 0 8.2" /></>,
  mute: <><path d="M2.25 6v4h2.5L8 12.75V3.25L4.75 6h-2.5Z" /><path d="m10.75 6.25 3.5 3.5M14.25 6.25l-3.5 3.5" /></>,
  check: <path d="m3.5 8.5 3 3 6-7" />,
};
export const Icon = ({ name }: { name: string }) => (
  <svg className="icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>
);
