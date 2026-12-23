# -*- coding: utf-8 -*-
from odoo import api, models

# Formats papier MW : 144 dpi, sans reduction ni zoom (banc d'essai M-071).
MW_PAPERFORMATS = (
    'custom_reports.paperformat_mw',
    'custom_reports.paperformat_mw_devis',
    'custom_reports.paperformat_mw_facture',
    'custom_reports.paperformat_mw_bl',
)

# Rapports dynamiques (ceux du bouton Imprimer) : quand la societe imprime en modele MW,
# ils rendent les gabarits MW et doivent donc prendre le format papier MW correspondant,
# pas le format WATER (zoom + reduction : 19/13/10 pt sortaient 16/10,9/8,3 pt).
MW_DYNAMIC = {
    'custom_reports.report_sale_dynamic': 'custom_reports.paperformat_mw_devis',
    'custom_reports.report_invoice_dynamic': 'custom_reports.paperformat_mw_facture',
    'custom_reports.report_delivery_dynamic': 'custom_reports.paperformat_mw_bl',
    'custom_reports.report_receipt_dynamic': 'custom_reports.paperformat_mw',
    'custom_reports.report_purchase_dynamic': 'custom_reports.paperformat_mw',
    'custom_reports.report_rfq_dynamic': 'custom_reports.paperformat_mw',
    'custom_reports.report_return_dynamic': 'custom_reports.paperformat_mw',
}


# Meme aiguillage pour le modele DM (M-088) : format DM commun, sauf devis et facture
# (marge basse agrandie pour l'image des conditions generales en pied de derniere page).
DM_DYNAMIC = {
    'custom_reports.report_sale_dynamic': 'custom_reports.paperformat_dm_devis',
    'custom_reports.report_invoice_dynamic': 'custom_reports.paperformat_dm_facture',
    'custom_reports.report_delivery_dynamic': 'custom_reports.paperformat_dm',
    'custom_reports.report_receipt_dynamic': 'custom_reports.paperformat_dm',
    'custom_reports.report_purchase_dynamic': 'custom_reports.paperformat_dm',
    'custom_reports.report_rfq_dynamic': 'custom_reports.paperformat_dm',
    'custom_reports.report_return_dynamic': 'custom_reports.paperformat_dm',
}


# Bon de commande anglais (une seule entree du menu Imprimer) : format papier du rapport anglais de la marque.
EN_DYNAMIC = 'custom_reports.report_purchase_en_dynamic'
EN_ACTION_BY_TEMPLATE = {
    'mw': 'custom_reports.action_report_purchase_mw_en',
    'dm': 'custom_reports.action_report_purchase_order_dm_en',
    'mec': 'custom_reports.action_report_purchase_order_mec_en',
    'water': 'custom_reports.action_report_purchase_order_mec_en',
}


class IrActionsReport(models.Model):
    _inherit = 'ir.actions.report'

    def get_paperformat(self):
        if len(self) == 1 and self.report_name == EN_DYNAMIC:
            xmlid = EN_ACTION_BY_TEMPLATE.get(self.env.company.print_template)
            act = self.env.ref(xmlid, raise_if_not_found=False) if xmlid else None
            if act and act.paperformat_id:
                return act.paperformat_id
        if len(self) == 1 and self.report_name in MW_DYNAMIC and self.env.company.print_template == 'mw':
            pf = self.env.ref(MW_DYNAMIC[self.report_name], raise_if_not_found=False)
            if pf:
                return pf
        if len(self) == 1 and self.report_name in DM_DYNAMIC and self.env.company.print_template == 'dm':
            pf = self.env.ref(DM_DYNAMIC[self.report_name], raise_if_not_found=False)
            if pf:
                return pf
        return super().get_paperformat()

    @api.model
    def _build_wkhtmltopdf_args(self, paperformat_id, landscape, specific_paperformat_args=None,
                                set_viewport_size=False):
        """Formats papier MW : pas de --zoom.

        Odoo ajoute --zoom 96/dpi (wkhtmltopdf >= 0.12.2). Avec ce zoom, le moteur arrondit
        chaque police a un nombre entier de pixels puis la remet a l'echelle : un corps 13
        de la maquette sortait en 12,75 ou 13,6. Sans zoom et a 144 dpi, 1 pt CSS = 2 px
        exacts : 10 / 13 / 19 pt sortent exactement 10 / 13 / 19 pt (banc d'essai M-071).
        """
        args = super()._build_wkhtmltopdf_args(
            paperformat_id, landscape, specific_paperformat_args=specific_paperformat_args,
            set_viewport_size=set_viewport_size)
        if paperformat_id and '--zoom' in args:
            ids = {pf.id for pf in (self.env.ref(x, raise_if_not_found=False) for x in MW_PAPERFORMATS) if pf}
            if paperformat_id.id in ids:
                i = args.index('--zoom')
                del args[i:i + 2]
        return args
