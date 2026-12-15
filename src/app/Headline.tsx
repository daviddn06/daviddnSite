/* The headline. Its words come in one after another out of a soft blur,
   every time a page opens. Plain text, so without the script it is simply
   there. */
import { Fragment, useState } from 'react';
import { quick } from './lib';

export function Headline({ text, soft, big, note }: { text: string; soft?: string; big?: boolean; note?: [string, string] }) {
  /* a line break in the text starts a new line */
  const words = text.split(/ |(?<=\n)/).filter(Boolean);
  /* returned to, it is already written */
  const [cls] = useState(() => (quick.back ? 'w done' : 'w'));
  return (
    <div className={big ? 'head big' : 'head'}>
      <h1>
        {words.map((word, i) => (
          <Fragment key={i}>
            <span className={cls} style={{ '--i': i } as React.CSSProperties}>{word.trim()}{i === words.length - 1 && '.'}</span>
            {word.endsWith('\n') ? <br /> : i < words.length - 1 && ' '}
          </Fragment>
        ))}
      </h1>
      {soft && <p className={`soft ${cls}`} style={{ '--i': words.length + 2 } as React.CSSProperties}>{soft}</p>}
      {note && <p className={`note ${cls}`} style={{ '--i': words.length + 5 } as React.CSSProperties}><a href={note[1]}>{note[0]}<span aria-hidden="true"> →</span></a></p>}
    </div>
  );
}
