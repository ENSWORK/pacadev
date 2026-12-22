# -*- coding: utf-8 -*-
from odoo import fields, models


class ResCompany(models.Model):
    _inherit = "res.company"

    # M-088 : options du releve d'echeances (R1, R3, R8, R9)
    statement_header_type = fields.Selection(
        [("standard", "Mise en page standard"),
         ("logo", "Logo seul"),
         ("image", "Image d'en-tête de la société")],
        string="En-tête du relevé", default="standard", required=True,
        help="Standard : mise en page actuelle. Logo / Image : mise en page du relevé d'échéances M-088.")
    statement_footer_type = fields.Selection(
        [("text", "Texte de pied de page de la société"),
         ("image", "Image de pied de page de la société")],
        string="Pied de page du relevé", default="text", required=True)
    statement_intro_text = fields.Text(string="Texte d'ouverture du relevé")
    statement_closing_text = fields.Text(string="Texte de fin du relevé (paiement)")
