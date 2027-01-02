import { useEffect, useRef, useState, type MouseEvent } from 'react';

import { BASE_URL } from '../../../api/musicApi';
import { developerApi } from '../../../api/developerApi';
import { Button, Select } from '../../../components/ui/ui';
import { t } from '../../../i18n';
import { useResource } from '../../admin/shared';
import { Chapters, CONTENTS } from './chapters';

const SITE = 'https://mixify.imasomo.com';
const IDS = CONTENTS.flatMap(({ items }) => items.map(([id]) => id));

/** Amène au chapitre et garde son ancre dans l'adresse, pour recharger ou partager. */
function jump(id: string) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  window.history.replaceState(window.history.state, '', `#${id}`);
}

export function Docs({ onApps }: { onApps: () => void }) {
  const apps = useResource(() => developerApi.apps(), []);
  const usable = apps.data?.filter((app) => app.status === 'active') ?? [];
  const [chosen, setChosen] = useState<string | null>(null);
  const app = usable.find((item) => item.id === chosen) ?? usable[0];
  const [current, setCurrent] = useState(IDS[0]);
  const body = useRef<HTMLDivElement>(null);
  const contents = useRef<HTMLElement>(null);

  // Le sommaire, parfois plus haut que l'écran, garde le chapitre lu en vue.
  useEffect(() => {
    const nav = contents.current;
    const link = nav?.querySelector('[aria-current]');
    if (!nav || !link) return;
    const offset = link.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    nav.scrollTop += offset - nav.clientHeight / 2;
  }, [current]);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (IDS.includes(id)) document.getElementById(id)?.scrollIntoView();
  }, []);

  // Chapitre lu : le dernier dont le haut a passé le premier quart de l'écran.
  useEffect(() => {
    const scroller = body.current?.closest('main');
    if (!scroller) return;
    const read = () => {
      const line = scroller.getBoundingClientRect().top + scroller.clientHeight / 4;
      const end = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
      const passed = IDS.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setCurrent(end ? IDS[IDS.length - 1] : (passed[passed.length - 1] ?? IDS[0]));
    };
    scroller.addEventListener('scroll', read, { passive: true });
    return () => scroller.removeEventListener('scroll', read);
  }, []);

  const follow = (event: MouseEvent) => {
    const href = (event.target as HTMLElement).closest('a')?.getAttribute('href');
    if (!href?.startsWith('#') || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    jump(href.slice(1));
  };

  return (
    <div onClick={follow}>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px] font-black leading-none md:text-[40px]">{t('Documentation')}</h1>
          <p className="mt-2 text-muted">{t('Mettre les extraits Mixify dans ton application')}</p>
        </div>
        {usable.length > 0 && (
          <Select
            label={t('Application des exemples')}
            value={app?.id}
            onChange={(event) => setChosen(event.target.value)}
            wrapClassName="w-full c-md:w-[240px]"
          >
            {usable.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        )}
      </header>

      <div className="sticky top-0 z-10 -mx-4 mb-6 bg-bg px-4 py-2.5 md:-mx-10 md:px-10 xl:hidden">
        <Select compact label={t('Aller à')} value={current} onChange={(event) => jump(event.target.value)}>
          {CONTENTS.map(({ group, items }) => (
            <optgroup key={group} label={group}>
              {items.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_230px] xl:gap-12">
        <div ref={body} lang="fr" className="cq min-w-0">
          <Chapters
            keys={{ base: `${BASE_URL}/api`, clientId: app?.client_id ?? 'mxf_ton_identifiant' }}
            site={SITE}
            clientId={app?.client_id ?? null}
            appsButton={
              <Button kind="soft" onClick={onApps}>
                {t('Ouvrir mes applications')}
              </Button>
            }
          />
        </div>
        <nav
          ref={contents}
          aria-label={t('Sommaire')}
          className="scrollbar-thin sticky top-6 hidden max-h-[calc(100dvh-150px)] self-start overflow-y-auto xl:block"
        >
          {CONTENTS.map(({ group, items }) => (
            <div key={group} className="mb-5">
              <p className="mb-1 text-sm font-bold">{group}</p>
              <ul className="border-l border-line">
                {items.map(([id, title]) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      aria-current={id === current ? 'location' : undefined}
                      className={`-ml-px block border-l-2 py-1.5 pl-3.5 text-sm transition ${
                        id === current
                          ? 'border-primary font-bold text-text'
                          : 'border-transparent text-muted hover:text-text'
                      }`}
                    >
                      {title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}
