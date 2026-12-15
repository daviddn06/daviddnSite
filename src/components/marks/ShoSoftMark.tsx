import { markSvg, type MarkProps } from './types';

// Two solid shapes leave the S open to the page. Widen the ribbon slightly
// so both turns stay clear at the caption's 20px size.
export function ShoSoftMark({ box }: MarkProps) {
  return (
    <svg {...markSvg('0 0 312 312', '0 0 312 312', box)} fill="currentColor">
      <path d="M214 11.2 A156 156 0 1 0 161 311.92
        C173 303 180 290 180 275
        C180 221 90 229 90 169
        A48 48 0 0 1 138 121
        C171 121 182 143 186 168
        C190 193 205 206 229 206
        A42 42 0 0 0 271 164
        C271 110 181 120 181 57
        C181 36 194 18 214 11.2Z" />
      <path d="M273 52.82 A156 156 0 0 1 196 306.79
        C201 298 204 287 204 275
        C204 205 114 213 114 169
        A24 24 0 0 1 138 145
        C156 145 159 156 163 176
        C169 210 194 230 229 230
        A66 66 0 0 0 295 164
        C295 95 205 103 205 57
        A24 24 0 0 1 251.5 48.6
        C255 59 266 63 273 52.82Z" />
    </svg>
  );
}
