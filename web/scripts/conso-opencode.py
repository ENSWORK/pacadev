#!/usr/bin/env python3
"""Consommation OpenCode, pour la vue Parametrage du cockpit PACADEV.

Lecture seule stricte. Ce script :
  - ouvre opencode.db en mode ro (jamais en ecriture) ;
  - ne lit QUE la table session ;
  - ne lit QUE les colonnes de compteurs, de modele, d agent et de dates ;
  - ne lit JAMAIS le titre, le resume, le chemin ni le contenu d une session,
    qui peuvent porter des informations clients ;
  - ne touche JAMAIS aux tables account, control_account et credential,
    qui contiennent des jetons d authentification.

Sortie : un objet JSON sur la sortie standard.
"""

import json
import os
import sqlite3
import sys

DB = os.environ.get(
    'OPENCODE_DB', '/home/pacadev/.local/share/opencode/opencode.db')

# Colonnes autorisees, et elles seules.
PERMIS = ('cost', 'tokens_input', 'tokens_output', 'tokens_reasoning',
          'tokens_cache_read', 'tokens_cache_write', 'model', 'agent',
          'time_created', 'time_updated')


def nom_modele(brut):
    """Le modele est stocke en JSON. On en sort un libelle court et lisible."""
    if not brut:
        return ('(non precise)', '')
    try:
        d = json.loads(brut)
        return (str(d.get('id') or '(sans id)'), str(d.get('providerID') or ''))
    except Exception:
        return (str(brut)[:40], '')


def jour(ms):
    if not ms:
        return ''
    import datetime
    try:
        return datetime.datetime.fromtimestamp(int(ms) / 1000, datetime.timezone.utc).strftime('%Y-%m-%d')
    except Exception:
        return ''


def main():
    if not os.path.isfile(DB):
        print(json.dumps({'erreur': 'base introuvable'}))
        return 0

    try:
        cx = sqlite3.connect('file:%s?mode=ro' % DB, uri=True, timeout=8)
    except Exception as e:
        print(json.dumps({'erreur': 'ouverture impossible : %s' % e}))
        return 0

    cur = cx.cursor()
    presentes = [r[1] for r in cur.execute('PRAGMA table_info("session")')]
    cols = [c for c in PERMIS if c in presentes]
    if not cols:
        print(json.dumps({'erreur': 'table session inattendue'}))
        return 0

    lignes = list(cur.execute('SELECT %s FROM session'
                              % ', '.join('"%s"' % c for c in cols)))
    cx.close()
    idx = {c: i for i, c in enumerate(cols)}

    def v(l, c):
        i = idx.get(c)
        return (l[i] or 0) if i is not None else 0

    totaux = {'sessions': len(lignes), 'entree': 0, 'sortie': 0,
              'raisonnement': 0, 'cache_lu': 0, 'cache_ecrit': 0, 'cout': 0.0}
    par_modele, par_agent, par_jour, sessions = {}, {}, {}, []

    for l in lignes:
        e, s = int(v(l, 'tokens_input')), int(v(l, 'tokens_output'))
        r, cl = int(v(l, 'tokens_reasoning')), int(v(l, 'tokens_cache_read'))
        ce = int(v(l, 'tokens_cache_write'))
        cout = float(v(l, 'cost') or 0)
        total = e + s + r + cl + ce

        totaux['entree'] += e
        totaux['sortie'] += s
        totaux['raisonnement'] += r
        totaux['cache_lu'] += cl
        totaux['cache_ecrit'] += ce
        totaux['cout'] += cout

        mid, fournisseur = nom_modele(l[idx['model']] if 'model' in idx else None)
        m = par_modele.setdefault(
            mid, {'modele': mid, 'fournisseur': fournisseur, 'sessions': 0,
                  'entree': 0, 'sortie': 0, 'cache_lu': 0, 'total': 0, 'cout': 0.0})
        m['sessions'] += 1
        m['entree'] += e
        m['sortie'] += s
        m['cache_lu'] += cl
        m['total'] += total
        m['cout'] += cout

        ag = str((l[idx['agent']] if 'agent' in idx else None) or '(aucun)')
        a = par_agent.setdefault(ag, {'agent': ag, 'sessions': 0, 'total': 0})
        a['sessions'] += 1
        a['total'] += total

        j = jour(l[idx['time_created']] if 'time_created' in idx else None)
        if j:
            d = par_jour.setdefault(j, {'jour': j, 'sessions': 0, 'total': 0})
            d['sessions'] += 1
            d['total'] += total

        sessions.append({'jour': j, 'modele': mid, 'agent': ag, 'entree': e,
                         'sortie': s, 'cache_lu': cl, 'total': total, 'cout': cout})

    totaux['total'] = (totaux['entree'] + totaux['sortie'] + totaux['raisonnement']
                       + totaux['cache_lu'] + totaux['cache_ecrit'])
    totaux['cout'] = round(totaux['cout'], 4)
    totaux['part_cache'] = (round(100.0 * totaux['cache_lu'] / totaux['total'], 1)
                            if totaux['total'] else 0.0)

    sessions.sort(key=lambda x: x['total'], reverse=True)

    print(json.dumps({
        'totaux': totaux,
        'par_modele': sorted(par_modele.values(), key=lambda x: -x['total']),
        'par_agent': sorted(par_agent.values(), key=lambda x: -x['total']),
        'par_jour': sorted(par_jour.values(), key=lambda x: x['jour']),
        'sessions': sessions[:40],
        'base': {'fichier': os.path.basename(DB),
                 'taille_mo': round(os.path.getsize(DB) / 1048576, 1)},
    }, ensure_ascii=False))
    return 0


if __name__ == '__main__':
    sys.exit(main())
