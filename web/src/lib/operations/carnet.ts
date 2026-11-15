// Acces au carnet des missions (PostgreSQL enswork_gov) pour le cockpit.
// Voie : docker exec psql. Aucun port PostgreSQL n'est publie sur l'hote et
// aucun mot de passe ne circule : psql s'authentifie dans le conteneur.
// Les valeurs sont liees par variables psql (:'nom'), jamais concatenees.

import { spawn } from 'node:child_process'

const CONTENEUR = process.env.CARNET_CONTENEUR ?? 'enswork-postgres'
const BASE = process.env.CARNET_BASE ?? 'enswork_gov'
const UTILISATEUR = process.env.CARNET_UTILISATEUR ?? 'postgres'
const DELAI_MS = 10_000

export class CarnetError extends Error {}

export interface JalonCarnet {
  numero: number
  libelle: string
  statut: string
  soumis: string | null
  commentaire: string
}

export interface EvenementCarnet {
  h: string
  type: string
  details: string
}

export interface MissionCarnet {
  mission_id: string
  titre: string
  statut: string
  type: string
  client: string
  dernier_etat: string
  livrable: string
  executeur: string
  quand: string
  priorite: number
  jalons: JalonCarnet[]
  derniers: EvenementCarnet[]
}

export function psql(sql: string, variables: Record<string, string> = {}): Promise<string> {
  const args = ['exec', '-i', CONTENEUR, 'psql', '-U', UTILISATEUR, '-d', BASE, '-At', '-v', 'ON_ERROR_STOP=1']
  for (const [cle, valeur] of Object.entries(variables)) args.push('-v', cle + '=' + valeur)
  args.push('-f', '-')
  return new Promise((resolve, reject) => {
    const enfant = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] })
    let sortie = ''
    let erreur = ''
    const minuteur = setTimeout(() => {
      enfant.kill('SIGKILL')
      reject(new CarnetError('Le carnet n a pas repondu en 10 secondes.'))
    }, DELAI_MS)
    enfant.stdout.on('data', (d) => { sortie += String(d) })
    enfant.stderr.on('data', (d) => { erreur += String(d) })
    enfant.on('error', (e) => {
      clearTimeout(minuteur)
      reject(new CarnetError('Acces au carnet impossible : ' + e.message))
    })
    enfant.on('close', (code) => {
      clearTimeout(minuteur)
      if (code === 0) resolve(sortie)
      else reject(new CarnetError(erreur.trim().split('\n')[0] || ('psql a rendu le code ' + code)))
    })
    enfant.stdin.end(sql)
  })
}

const SQL_MISSIONS = `
SELECT coalesce(json_agg(x ORDER BY x.priorite DESC, x.quand DESC), '[]'::json)::text FROM (
  SELECT m.mission_id,
         coalesce(m.titre, m.mission_id)         AS titre,
         m.statut,
         coalesce(m.type, '')                    AS type,
         coalesce(m.client_projet, '')           AS client,
         coalesce(m.dernier_etat, '')            AS dernier_etat,
         coalesce(m.livrable_emplacement, '')    AS livrable,
         coalesce(m.executeur, m.tag_role, '')   AS executeur,
         to_char(coalesce(m.modifiee_le, m.creee_le), 'YYYY-MM-DD HH24:MI') AS quand,
         CASE m.statut WHEN 'en_attente_dirigeant' THEN 3 WHEN 'en_cours' THEN 2 ELSE 1 END AS priorite,
         (SELECT coalesce(json_agg(json_build_object(
                   'numero', j.numero, 'libelle', j.libelle, 'statut', j.statut,
                   'soumis', to_char(j.soumis_le, 'YYYY-MM-DD HH24:MI'),
                   'commentaire', coalesce(j.commentaire_dirigeant, '')) ORDER BY j.numero), '[]'::json)
            FROM mission_jalons j WHERE j.mission_id = m.mission_id) AS jalons,
         (SELECT coalesce(json_agg(json_build_object(
                   'h', to_char(e.horodatage, 'DD/MM HH24:MI'),
                   'type', e.type_evenement,
                   'details', left(replace(coalesce(e.details, ''), chr(10), ' '), 140))
                 ORDER BY e.horodatage DESC), '[]'::json)
            FROM (SELECT * FROM mission_events e2 WHERE e2.mission_id = m.mission_id
                  ORDER BY e2.horodatage DESC LIMIT 5) e) AS derniers
  FROM missions m
) x;
`

export async function lireMissions(): Promise<MissionCarnet[]> {
  const brut = (await psql(SQL_MISSIONS)).trim()
  if (!brut) return []
  return JSON.parse(brut) as MissionCarnet[]
}

// Ecriture de la decision du dirigeant sur un jalon.
// Le filtre statut='en_attente' EST le verrou : un jalon deja decide ne peut
// pas l etre deux fois, et un double clic ne produit qu une seule ecriture.
const SQL_DECISION = `
WITH maj AS (
  UPDATE mission_jalons
     SET statut = :'statut',
         decide_le = now(),
         decide_par = :'auteur',
         commentaire_dirigeant = nullif(:'commentaire', '')
   WHERE mission_id = :'mission'
     AND numero = (:'numero')::int
     AND statut = 'en_attente'
  RETURNING mission_id, numero, libelle
), trace AS (
  INSERT INTO mission_events (mission_id, acteur, type_evenement, details)
  SELECT mission_id, :'auteur',
         CASE WHEN :'statut' = 'approuve' THEN 'jalon_approuve_cockpit' ELSE 'jalon_refuse_cockpit' END,
         'Jalon ' || numero || ' (' || libelle || ') ' || :'statut' || ' par ' || :'auteur'
           || ' depuis le cockpit'
           || CASE WHEN :'commentaire' <> '' THEN ' - ' || :'commentaire' ELSE '' END
    FROM maj
  RETURNING 1
)
SELECT count(*)::text FROM maj;
`

export async function ecrireDecision(
  mission: string,
  numero: number,
  approuve: boolean,
  commentaire: string,
  auteur: string,
): Promise<boolean> {
  if (!Number.isInteger(numero) || numero < 0) throw new CarnetError('Numero de jalon invalide.')
  const sortie = await psql(SQL_DECISION, {
    mission,
    numero: String(numero),
    statut: approuve ? 'approuve' : 'refuse',
    commentaire,
    auteur,
  })
  return sortie.trim().split('\n').pop() === '1'
}

// ---------------------------------------------------------------------------
// Vue 1 : chronologie du travail. Lecture seule.
// L ecart avec l evenement precedent de la MEME mission est calcule en base
// (fonction de fenetrage), ce qui rend visible une attente a un jalon.
// ---------------------------------------------------------------------------

export interface LigneChronologie {
  event_id: number
  ts: number
  jour: string
  heure: string
  mission_id: string
  titre: string
  acteur: string
  type: string
  details: string
  ecart_s: number
}

const SQL_CHRONOLOGIE = `
WITH base AS (
  SELECT e.event_id, e.horodatage, e.mission_id, e.acteur, e.type_evenement, e.details,
         coalesce(extract(epoch FROM (e.horodatage
           - lag(e.horodatage) OVER (PARTITION BY e.mission_id
                                     ORDER BY e.horodatage, e.event_id)))::bigint, 0) AS ecart_s
    FROM mission_events e
)
SELECT coalesce(json_agg(x ORDER BY x.ts DESC, x.event_id DESC), '[]'::json)::text FROM (
  SELECT b.event_id,
         extract(epoch FROM b.horodatage)::bigint          AS ts,
         to_char(b.horodatage, 'YYYY-MM-DD')               AS jour,
         to_char(b.horodatage, 'HH24:MI:SS')               AS heure,
         b.mission_id,
         coalesce(m.titre, b.mission_id)                   AS titre,
         coalesce(b.acteur, '')                            AS acteur,
         b.type_evenement                                  AS type,
         left(replace(coalesce(b.details, ''), chr(10), ' '), 240) AS details,
         b.ecart_s
    FROM base b
    LEFT JOIN missions m ON m.mission_id = b.mission_id
   ORDER BY b.horodatage DESC, b.event_id DESC
   LIMIT 300
) x;
`

export async function lireChronologie(): Promise<LigneChronologie[]> {
  const brut = (await psql(SQL_CHRONOLOGIE)).trim()
  if (!brut) return []
  return JSON.parse(brut) as LigneChronologie[]
}

// ---------------------------------------------------------------------------
// Vue 2 : depenses en jetons. Lecture seule.
// Les jetons ne sont pas une colonne du carnet : l orchestrateur les ecrit
// dans le texte de l evenement etape_terminee, sous la forme
//   [etape] role (modele) - ENTREE/SORTIE jetons : ...
// On les extrait par motif. Un evenement qui ne suit pas cette forme est
// ignore : rien n est devine, rien n est estime.
// ---------------------------------------------------------------------------

export interface DepenseRole {
  role: string
  modeles: string
  etapes: number
  entree: number
  sortie: number
  total: number
}

export interface DepenseMission {
  mission_id: string
  titre: string
  etapes: number
  total: number
}

export interface DepenseEtape {
  ts: number
  quand: string
  mission_id: string
  etape: string
  role: string
  modele: string
  entree: number
  sortie: number
  total: number
}

export interface Depenses {
  par_role: DepenseRole[]
  par_mission: DepenseMission[]
  detail: DepenseEtape[]
  totaux: { etapes: number; entree: number; sortie: number; total: number }
}

const SQL_DEPENSES = String.raw`
WITH brut AS (
  SELECT e.mission_id, e.horodatage,
         regexp_match(coalesce(e.details, ''),
           '^\[([^\]]+)\]\s+([^\s(]+)\s+\(([^)]+)\)[^0-9]+([0-9]+)/([0-9]+)\s+jetons') AS p
    FROM mission_events e
   WHERE e.type_evenement = 'etape_terminee'
), lignes AS (
  SELECT mission_id, horodatage,
         p[1] AS etape, p[2] AS role, p[3] AS modele,
         (p[4])::bigint AS entree, (p[5])::bigint AS sortie
    FROM brut
   WHERE p IS NOT NULL
)
SELECT json_build_object(
  'par_role', (SELECT coalesce(json_agg(r ORDER BY r.total DESC), '[]'::json) FROM (
      SELECT role,
             string_agg(DISTINCT modele, ', ')       AS modeles,
             count(*)::int                           AS etapes,
             sum(entree)::bigint                     AS entree,
             sum(sortie)::bigint                     AS sortie,
             (sum(entree) + sum(sortie))::bigint     AS total
        FROM lignes GROUP BY role) r),
  'par_mission', (SELECT coalesce(json_agg(q ORDER BY q.total DESC), '[]'::json) FROM (
      SELECT l.mission_id,
             coalesce(m.titre, l.mission_id)           AS titre,
             count(*)::int                             AS etapes,
             (sum(l.entree) + sum(l.sortie))::bigint   AS total
        FROM lignes l LEFT JOIN missions m ON m.mission_id = l.mission_id
       GROUP BY l.mission_id, m.titre) q),
  'detail', (SELECT coalesce(json_agg(d ORDER BY d.ts DESC), '[]'::json) FROM (
      SELECT extract(epoch FROM horodatage)::bigint         AS ts,
             to_char(horodatage, 'YYYY-MM-DD HH24:MI')      AS quand,
             mission_id, etape, role, modele,
             entree, sortie, (entree + sortie)::bigint      AS total
        FROM lignes) d),
  'totaux', (SELECT json_build_object(
             'etapes', count(*)::int,
             'entree', coalesce(sum(entree), 0)::bigint,
             'sortie', coalesce(sum(sortie), 0)::bigint,
             'total',  coalesce(sum(entree) + sum(sortie), 0)::bigint) FROM lignes)
)::text;
`

export async function lireDepenses(): Promise<Depenses> {
  const brut = (await psql(SQL_DEPENSES)).trim()
  if (!brut) {
    return { par_role: [], par_mission: [], detail: [], totaux: { etapes: 0, entree: 0, sortie: 0, total: 0 } }
  }
  return JSON.parse(brut) as Depenses
}
