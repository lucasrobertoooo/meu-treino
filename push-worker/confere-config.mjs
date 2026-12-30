// Roda antes de publicar: sem isto no wrangler.toml, /schedule responde 500 e ninguem recebe aviso.
import { readFileSync } from 'node:fs';
const t = readFileSync(process.argv[2] || new URL('./wrangler.toml', import.meta.url), 'utf8').replace(/#.*$/gm, '');
const falta = [
  [/\[\[durable_objects\.bindings\]\][^[]*name\s*=\s*"DESCANSO"/, 'binding DESCANSO'],
  [/new_sqlite_classes\s*=\s*\["Descanso"\]/, 'migracao new_sqlite_classes'],
  [/crons\s*=\s*\[\s*\]/, 'crons = [] (apagar a linha deixa o cron antigo no ar)'],
].filter(([r]) => !r.test(t)).map(([, n]) => n);
if (falta.length) { console.error('wrangler.toml incompleto, falta: ' + falta.join('; ') + '. Copie do wrangler.example.toml.'); process.exit(1); }
console.log('wrangler.toml ok');
