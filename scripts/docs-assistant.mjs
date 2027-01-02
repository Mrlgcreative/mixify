// Écrit le texte de la documentation développeur pour l'assistant du serveur.
// Mêmes chapitres que le site : l'assistant ne peut pas dire autre chose.
// À relancer après chaque changement de la documentation : npm run docs:assistant
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const front = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docs = join(front, 'src/views/developer/docs');
const output = resolve(front, '../src/lib/developerDocs.json');

/** Mêmes noms que kit.tsx, mais chaque pièce écrit du Markdown. */
const TEXT_KIT = `
import { Fragment } from 'react';
const Out = ({ children }) => <>{children}</>;
export const Chapter = ({ id, title, children }) => <>{'\\n@@' + id + '|' + title + '\\n'}{children}</>;
export const H = ({ children }) => <>{'\\n### '}{children}{'\\n'}</>;
export const P = ({ children }) => <>{'\\n'}{children}{'\\n'}</>;
export const C = ({ children }) => <>{'\`'}{children}{'\`'}</>;
export const Go = Out;
export const Bullets = ({ items, ordered }) => <>{'\\n'}{items.map((c, i) => <Fragment key={i}>{ordered ? i + 1 + '. ' : '- '}{c}{'\\n'}</Fragment>)}</>;
export const Note = ({ title, children }) => <>{'\\n**' + title + '** : '}{children}{'\\n'}</>;
export const Fields = ({ rows }) => <>{'\\n'}{rows.map(([a, b], i) => <Fragment key={i}>{'- '}{a}{' : '}{b}{'\\n'}</Fragment>)}</>;
export const Endpoint = ({ method = 'GET', path }) => <>{'\\n**' + method + ' ' + path + '**\\n'}</>;
export const Code = ({ title, code }) => <>{'\\n' + title + ' :\\n\`\`\`\\n' + code + '\\n\`\`\`\\n'}</>;
export const CodeTabs = ({ samples }) => <>{samples.map((s) => <Code key={s.lang} title={s.lang} code={s.code} />)}</>;
export const Question = ({ ask, children }) => <>{'\\n### ' + ask + '\\n'}{children}</>;
`;

const bundle = join(mkdtempSync(join(tmpdir(), 'mixify-docs-')), 'docs.mjs');
await build({
  stdin: {
    contents: `
      import { renderToStaticMarkup } from 'react-dom/server';
      import { Chapters } from './chapters';
      export const html = renderToStaticMarkup(
        <Chapters keys={{ base: 'https://api.mixify.invalid/api', clientId: 'MXF_IDENTIFIANT' }}
          site="https://mixify.imasomo.com" clientId={null} appsButton={null} />);`,
    resolveDir: docs,
    loader: 'tsx',
  },
  outfile: bundle,
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  plugins: [
    {
      name: 'texte',
      setup(context) {
        context.onResolve({ filter: /^\.\/(kit|TryIt)$/ }, ({ path }) => ({ path, namespace: 'texte' }));
        context.onLoad({ filter: /.*/, namespace: 'texte' }, ({ path }) => ({
          contents: path === './kit' ? TEXT_KIT : 'export const TryIt = () => null;',
          loader: 'tsx',
          resolveDir: docs,
        }));
      },
    },
  ],
});

const { html } = await import(pathToFileURL(bundle).href);
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&amp;': '&' };
const text = html
  .replace(/<br\/?>/g, ' ')
  .replace(/<\/?b>/g, '**')
  .replace(/<\/?div[^>]*>/g, '')
  .replace(/&(?:lt|gt|quot|#x27|amp);/g, (entity) => ENTITIES[entity]);

const chapters = text
  .split('\n@@')
  .slice(1)
  .map((part) => {
    const [head, ...body] = part.split('\n');
    const [id, title] = head.split('|');
    return { id, title, text: body.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  });

writeFileSync(output, `${JSON.stringify(chapters, null, 2)}\n`);
console.log(`${chapters.length} chapitres, ${chapters.reduce((sum, { text: t }) => sum + t.length, 0)} caractères`);
