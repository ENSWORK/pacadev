# -*- coding: utf-8 -*-
"""M-071 : fusion des champs image de la fiche Societe en 11 champs communs.

Les images sont des pieces jointes (ir_attachment.res_field = nom du champ) : on rattache la piece
jointe retenue au nouveau champ. Pour chaque societe, l'image du modele d'impression choisi est
prioritaire. Les images non retenues ne sont PAS supprimees : elles sont renommees m071_old_<champ>.
"""
import logging

_logger = logging.getLogger(__name__)

# champ cible -> {modele: [anciens champs de ce modele, par priorite]}
SOURCES = {
    'header_image_mec': {'mw': ['header_image_mw'], 'dm': ['header_image_dm_sale', 'header_image_dm_purchase']},
    'header_image_delivery_mec': {'mw': ['header_image_mw_ops']},
    'header_image_invoice_mec': {'dm': ['header_image_dm_invoice']},
    'footer_image_mec': {'mw': ['footer_image_mw'], 'db': ['footer_image_db'],
                         'dm': ['footer_image_dm_sale', 'footer_image_dm_invoice', 'footer_image_dm_ops']},
    'stamp_image': {'mw': ['stamp_image_mw']},
    'intro_image_sale': {'mw': ['intro_image_mw_sale'], 'dm': ['intro_image_dm_sale']},
    'intro_image_rfq': {'mw': ['intro_image_mw_rfq'], 'dm': ['intro_image_dm_rfq']},
    'cg_image_sale': {'mw': ['cg_image_mw_sale']},
    'cg_image_invoice': {'mw': ['cg_image_mw_invoice']},
    'cg_image_delivery': {'mw': ['cg_image_mw_delivery'], 'dm': ['cg_image_dm_delivery']},
    'cg_image_purchase': {'mw': ['cg_image_mw_purchase']},
}


def migrate(cr, version):
    cr.execute("SELECT id, COALESCE(print_template, 'ens') FROM res_company")
    for company_id, tpl in cr.fetchall():
        for target, by_tpl in SOURCES.items():
            order = list(by_tpl.get(tpl, [])) + [target] + [f for t, fs in by_tpl.items() if t != tpl for f in fs]
            winner = None
            for fname in order:
                cr.execute(
                    "SELECT id FROM ir_attachment WHERE res_model = 'res.company' AND res_id = %s AND res_field = %s ORDER BY id DESC",
                    (company_id, fname))
                ids = [r[0] for r in cr.fetchall() if r[0] != winner]
                if not ids:
                    continue
                if winner is None:
                    winner, rest = ids[0], ids[1:]
                    cr.execute("UPDATE ir_attachment SET res_field = %s WHERE id = %s", (target, winner))
                    _logger.info("M-071 societe %s (%s) : %s <- %s (piece jointe %s)", company_id, tpl, target, fname, winner)
                else:
                    rest = ids
                if rest:
                    cr.execute("UPDATE ir_attachment SET res_field = %s WHERE id = ANY(%s)", ('m071_old_' + fname, rest))
                    _logger.info("M-071 societe %s : %s non retenu, conserve sous m071_old_%s (%s)", company_id, fname, fname, rest)
