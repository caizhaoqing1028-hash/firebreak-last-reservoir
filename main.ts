import * as fs from 'node:fs';
import { resolve } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const target = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const shots = fs.readdirSync(resolve(import.meta.dirname,'screenshots'));
if (shots.length !== 4 || shots.some(name => !/^0[1-4]-[a-z-]+\.jpg$/.test(name))) {
  throw Error('Expected four numbered JPEG captures');
}
fs.mkdirSync(target, {recursive:true});
for (const directory of ['game', 'screenshots']) {
  const origin = resolve(import.meta.dirname, directory);
  fs.cpSync(origin, resolve(target,directory), {recursive:true, errorOnExist:true, force:false});
}
const dossier = buildDossier(target, {
  game_max_files: 993, game_path_max_bytes: 1000,
  game_max_bytes: 48 * 1024 ** 2,
  screenshots: {max:4, max_bytes:256 * 1024},
  text_max_bytes: 160 * 1024
});
if (dossier.length > 1572864) throw Error('Dossier too large');
fs.writeFileSync(resolve(target,'dossier.json'),dossier);
