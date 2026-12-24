// Lecture de l etat des outils ENSWORK sur VM 100. Lecture seule.
// Meme principe que carnet.ts : on appelle docker en ligne de commande.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export interface Outil {
  nom: string
  image: string
  version: string
  famille: string
  enMarche: boolean
  etat: string
  acces: string
  portPublie: number
  portLocal: number
  protocole: string
}

export interface EtatOutils {
  outils: Outil[]
  routes: { nom: string; adresse: string }[]
  totaux: { enMarche: number; arretes: number; routes: number }
}

function famille(nom: string): string {
  if (nom.includes('odoo')) return 'Clients Odoo'
  if (nom.startsWith('enswork')) return 'ENSWORK-Pilot'
  return 'Infrastructure'
}

async function sh(cmd: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await run(cmd, args, { maxBuffer: 4 * 1024 * 1024 })
    return stdout
  } catch {
    return ''
  }
}

export async function lireOutils(): Promise<EtatOutils> {
  const brut = await sh('docker', ['ps', '-a', '--format', '{{.Names}}\t{{.Image}}\t{{.State}}\t{{.Status}}\t{{.Ports}}'])

  const routesBrut = await sh('docker', ['exec', 'pacadev_traefik', 'wget', '-qO-', 'http://localhost:8080/api/http/routers'])
  const routes: { nom: string; adresse: string }[] = []
  if (routesBrut) {
    try {
      const j = JSON.parse(routesBrut) as { name?: string; rule?: string }[]
      for (const r of j) {
        const hotes = (r.rule || '').match(/Host\(`([^`]+)`\)/g) || []
        for (const h of hotes) {
          const hote = h.replace(/Host\(`/, '').replace(/`\)/, '')
          routes.push({ nom: (r.name || '').replace(/@.*/, ''), adresse: 'http://' + hote })
        }
      }
    } catch { /* API indisponible : on laisse la liste vide */ }
  }

  const outils: Outil[] = []
  for (const ligne of brut.split('\n')) {
    if (!ligne.trim()) continue
    const [nom, image, state, status, ports] = ligne.split('\t')
    const base = (nom || '').replace(/^(enswork|pacadev)[-_]/, '').replace(/[-_](odoo|worker|ce)$/, '')
    const route = routes.find((r) => r.nom && base && (r.nom.includes(base) || base.includes(r.nom)))
    let portPublie = 0
    let portLocal = 0
    for (const m of (ports || '').matchAll(/(\d+\.\d+\.\d+\.\d+|\[::\]):(\d+)->/g)) {
      const port = Number(m[2])
      if (m[1] === '127.0.0.1') {
        if (!portLocal) portLocal = port
      } else if (!portPublie) {
        portPublie = port
      }
    }

    outils.push({
      nom: nom || '',
      image: (image || '').replace(/^.*\//, ''),
      version: ((image || '').split(':')[1] || 'non precisee'),
      famille: famille(nom || ''),
      enMarche: state === 'running',
      etat: status || '',
      acces: route ? route.adresse : '',
      portPublie,
      portLocal,
      protocole: [443, 8443, 9443].includes(portPublie) ? 'https' : 'http',
    })
  }

  const vus = new Set<string>()
  const routesUniques = routes.filter((r) => {
    if (vus.has(r.adresse)) return false
    vus.add(r.adresse)
    return true
  })

  return {
    outils,
    routes: routesUniques,
    totaux: {
      enMarche: outils.filter((o) => o.enMarche).length,
      arretes: outils.filter((o) => !o.enMarche).length,
      routes: routesUniques.length,
    },
  }
}
