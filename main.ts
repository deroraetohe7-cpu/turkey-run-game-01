// main.ts — the entrypoint the grader runs (Node 22, standard
// library only). It hands the game in: it copies game/ and
// screenshots/ from this repository into the output directory and
// writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts, exactly as the kit's library writes it.
// It runs twice in the grader and both runs must write the same
// bytes, so there is no clock, no randomness and no network here:
// a plain recursive copy, then the dossier.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = new URL('.', import.meta.url).pathname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function handIn(): void {
  if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  process.stderr.write(
    `turkey run: handed in game/ and screenshots/ to ${outDir}, dossier ${dossier.length} bytes\n`,
  );
}

handIn();
