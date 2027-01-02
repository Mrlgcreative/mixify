import { useId, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { create } from 'zustand';

import { t } from '../../../i18n';
import { useCopy } from '../parts';
import type { Sample } from './samples';

/** Pièces de mise en page de la documentation. */

export function Chapter({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-titre`}
      className="scroll-mt-20 space-y-4 border-t border-line pb-12 pt-10 first:border-0 first:pt-0 xl:scroll-mt-6"
    >
      <h2 id={`${id}-titre`} className="text-balance text-[26px] font-black leading-tight md:text-[30px]">
        {title}
      </h2>
      {children}
    </section>
  );
}

export const H = ({ children }: { children: ReactNode }) => (
  <h3 className="pt-4 text-lg font-bold leading-snug">{children}</h3>
);

export const P = ({ children }: { children: ReactNode }) => (
  <p className="max-w-[68ch] leading-relaxed text-subtle [&_b]:text-text">{children}</p>
);

export const C = ({ children }: { children: ReactNode }) => (
  <code className="break-words rounded-[5px] bg-elevated px-1.5 py-0.5 font-mono text-[0.88em] text-text">{children}</code>
);

export const Go = ({ to, children }: { to: string; children: ReactNode }) => (
  <a href={`#${to}`} className="font-bold text-accent-text underline underline-offset-4">
    {children}
  </a>
);

export function Bullets({ items, ordered }: { items: ReactNode[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul';
  return (
    <List
      className={`max-w-[68ch] space-y-2.5 pl-5 leading-relaxed text-subtle marker:text-muted [&_b]:text-text ${
        ordered ? 'list-decimal marker:font-bold' : 'list-disc'
      }`}
    >
      {items.map((item, index) => (
        <li key={index} className="pl-1">
          {item}
        </li>
      ))}
    </List>
  );
}

export const Note = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="max-w-[72ch] rounded-panel bg-primary/10 px-5 py-4 leading-relaxed text-subtle [&_b]:text-text">
    <p className="mb-1 font-bold text-text">{title}</p>
    {children}
  </div>
);

/** Tableau « nom, explication », qui s'empile sur téléphone. */
export function Fields({ head, rows }: { head: [string, string]; rows: Array<[ReactNode, ReactNode]> }) {
  return (
    <div role="table" className="text-[15px]">
      <div role="row" className="hidden border-b border-line pb-2 text-[13px] text-muted c-lg:flex c-lg:gap-6">
        <span role="columnheader" className="w-[210px] shrink-0">{head[0]}</span>
        <span role="columnheader">{head[1]}</span>
      </div>
      {rows.map(([name, detail], index) => (
        <div role="row" key={index} className="border-b border-line py-3 c-lg:flex c-lg:gap-6">
          <div role="cell" className="shrink-0 break-words font-bold c-lg:w-[210px]">{name}</div>
          <div role="cell" className="mt-1 min-w-0 leading-relaxed text-subtle c-lg:mt-0 [&_b]:text-text">{detail}</div>
        </div>
      ))}
    </div>
  );
}

/** Adresse d'une route, avec sa méthode. */
export const Endpoint = ({ method = 'GET', path }: { method?: string; path: string }) => (
  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card bg-elevated px-4 py-3 font-mono text-[14px]">
    <b className="text-accent-text">{method}</b>
    <span className="min-w-0 break-all">{path}</span>
  </p>
);

/** Commentaires en gris, textes en doré : assez pour se repérer, lisible dans les deux modes. */
const TOKENS =
  /((?:^|(?<=\s))(?:\/\/|#\s).*$|<!--.*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/gm;

function paint(code: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of code.matchAll(TOKENS)) {
    parts.push(code.slice(last, match.index));
    parts.push(
      <span key={match.index} className={match[1] ? 'text-muted' : 'text-accent-text'}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  parts.push(code.slice(last));
  return parts;
}

export function Code({ code, title, tools }: { code: string; title?: string; tools?: ReactNode }) {
  const { copied, copy } = useCopy();
  const Icon = copied ? Check : Copy;
  return (
    <figure className="overflow-hidden rounded-panel border border-line bg-panel">
      <figcaption className="flex min-h-[46px] items-center justify-between gap-3 border-b border-line pl-4 pr-1.5">
        {tools ?? <span className="truncate text-sm font-bold text-muted">{title}</span>}
        <button
          type="button"
          onClick={() => void copy(code)}
          aria-label={title ? t('Copier : {name}', { name: title }) : t('Copier le code')}
          className={`flex h-9 shrink-0 items-center gap-2 rounded-card px-2.5 text-sm font-bold transition hover:bg-elevated ${
            copied ? 'text-success' : 'text-subtle'
          }`}
        >
          <Icon size={16} aria-hidden="true" />
          <span className="hidden c-md:inline">{copied ? t('Copié') : t('Copier')}</span>
        </button>
      </figcaption>
      <pre tabIndex={0} className="scrollbar-thin max-h-[560px] overflow-auto p-4 font-mono text-[13.5px] leading-[1.65]">
        <code>{paint(code)}</code>
      </pre>
    </figure>
  );
}

/** Langage choisi, gardé d'un exemple à l'autre. */
const useLanguage = create<{ lang: string; choose: (lang: string) => void }>((set) => ({
  lang: 'JavaScript',
  choose: (lang) => set({ lang }),
}));

export function CodeTabs({ samples }: { samples: Sample[] }) {
  const { lang, choose } = useLanguage();
  const sample = samples.find((item) => item.lang === lang) ?? samples[0];
  return (
    <Code
      code={sample.code}
      tools={
        <div role="group" aria-label={t('Langage')} className="no-scrollbar -ml-2 flex min-w-0 gap-1 overflow-x-auto">
          {samples.map((item) => (
            <button
              key={item.lang}
              type="button"
              aria-pressed={item === sample}
              onClick={() => choose(item.lang)}
              className={`h-9 shrink-0 whitespace-nowrap rounded-card px-2.5 text-sm font-bold transition ${
                item === sample ? 'bg-elevated text-text' : 'text-muted hover:text-text'
              }`}
            >
              {item.lang}
            </button>
          ))}
        </div>
      }
    />
  );
}

export function Question({ ask, children }: { ask: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-b border-line">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-4 py-4 text-left font-bold"
        >
          {ask}
          <span aria-hidden="true" className="text-xl leading-none text-muted">{open ? '−' : '+'}</span>
        </button>
      </h3>
      <div id={id} hidden={!open} className="space-y-3 pb-5">
        {children}
      </div>
    </div>
  );
}
