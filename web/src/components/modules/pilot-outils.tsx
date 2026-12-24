'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface Outil {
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

interface EtatOutils {
  outils: Outil[]
  routes: { nom: string; adresse: string }[]
  totaux: { enMarche: number; arretes: number; routes: number }
}

const FAMILLES = ['ENSWORK-Pilot', 'Infrastructure', 'Clients Odoo']

export function PilotOutilsModule() {
  const [etat, setEtat] = useState<EtatOutils | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [chargement, setChargement] = useState(true)
  const [hote, setHote] = useState('')

  const lire = useCallback(async () => {
    try {
      const r = await fetch('/api/operations/outils', { cache: 'no-store' })
      if (r.status === 401) {
        setErreur('Session absente ou expiree. Saisissez le mot de passe du cockpit depuis le menu Taches Odoo.')
        setEtat(null)
        return
      }
      const j = await r.json()
      if (!j.success) {
        setErreur((j.errors || ['Lecture impossible.'])[0])
        return
      }
      setEtat(j.data as EtatOutils)
      setErreur(null)
    } catch (e) {
      setErreur('Appel impossible : ' + (e as Error).message)
    } finally {
      setChargement(false)
    }
  }, [])

  useEffect(() => {
    setHote(window.location.hostname)
    lire()
    const t = setInterval(lire, 30000)
    return () => clearInterval(t)
  }, [lire])

  if (chargement) {
    return <section className="p-6 text-sm text-muted-foreground">Lecture de l etat des outils...</section>
  }

  if (erreur) {
    return (
      <section className="p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Parametrage indisponible</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{erreur}</CardContent>
        </Card>
      </section>
    )
  }

  if (!etat) return null

  return (
    <section className="space-y-6 p-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">En marche</p>
            <p className="text-2xl font-medium text-emerald-600 dark:text-emerald-400">{etat.totaux.enMarche}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Arretes</p>
            <p className="text-2xl font-medium">{etat.totaux.arretes}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Acces web</p>
            <p className="text-2xl font-medium">{etat.totaux.routes}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs text-muted-foreground">Conteneurs</p>
            <p className="text-2xl font-medium">{etat.outils.length}</p>
          </CardContent>
        </Card>
      </div>

      {FAMILLES.map((f) => {
        const liste = etat.outils.filter((o) => o.famille === f)
        if (liste.length === 0) return null
        return (
          <Card key={f}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{f}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Outil</TableHead>
                    <TableHead>Image</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Etat</TableHead>
                    <TableHead>Acces web</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {liste.map((o) => (
                    <TableRow key={o.nom}>
                      <TableCell className="font-medium">{o.nom}</TableCell>
                      <TableCell className="text-muted-foreground">{o.image}</TableCell>
                      <TableCell className="font-mono text-xs">{o.version}</TableCell>
                      <TableCell>
                        <Badge variant={o.enMarche ? 'default' : 'destructive'}>
                          {o.enMarche ? 'en marche' : 'arrete'}
                        </Badge>
                        <span className="ml-2 text-xs text-muted-foreground">{o.etat}</span>
                      </TableCell>
                      <TableCell>
                        {o.portPublie > 0 && hote ? (
                          <a
                            href={o.protocole + '://' + hote + ':' + o.portPublie}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-sky-600 hover:underline dark:text-sky-400"
                          >
                            ouvrir :{o.portPublie}
                          </a>
                        ) : o.portLocal > 0 ? (
                          <span className="text-xs text-muted-foreground">
                            machine seulement :{o.portLocal}
                          </span>
                        ) : o.acces ? (
                          <a
                            href={o.acces}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm text-muted-foreground hover:underline"
                            title="Adresse interne : ne fonctionne que depuis un poste qui resout pacadev.local"
                          >
                            nom interne
                          </a>
                        ) : (
                          <span className="text-xs text-muted-foreground">aucun</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )
      })}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Toutes les adresses web servies par Traefik</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {etat.routes.map((r) => (
              <a
                key={r.adresse}
                href={r.adresse}
                target="_blank"
                rel="noreferrer"
                className="rounded border border-border px-3 py-2 text-sm hover:bg-accent"
              >
                <span className="text-muted-foreground">{r.nom}</span>
                <span className="block font-mono text-xs">{r.adresse}</span>
              </a>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Rafraichi toutes les 30 s. Un outil sans acces web n a pas de route Traefik : il tourne, mais aucune page ne
            lui est servie.
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
