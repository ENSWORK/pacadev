import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

// Lecture seule des compteurs de jetons OpenCode.
// Le detail de la lecture vit dans scripts/conso-opencode.py : la base est
// ouverte en mode ro, seule la table session est lue, et ni le titre ni le
// contenu des sessions ne sont jamais lus. Aucune dependance npm ajoutee :
// on appelle python3, exactement comme le carnet appelle psql.
const SCRIPT = path.join(process.cwd(), 'scripts', 'conso-opencode.py')

export async function lireConso(): Promise<unknown> {
  const { stdout } = await run('python3', [SCRIPT], {
    timeout: 25000,
    maxBuffer: 8 * 1024 * 1024,
  })
  return JSON.parse(stdout)
}
