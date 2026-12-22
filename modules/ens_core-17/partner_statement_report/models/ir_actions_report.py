# -*- coding: utf-8 -*-
from odoo import models


class IrActionsReport(models.Model):
    _inherit = "ir.actions.report"

    def get_paperformat(self):
        # M-088 : format dedie seulement si la societe n'utilise pas la mise en page standard
        if (self.report_name == "partner_statement_report.customer_report_template"
                and (self.env.company.statement_header_type or "standard") != "standard"):
            # meme format que le modele DM quand custom_reports est installe, sinon format propre
            fmt = (self.env.ref("custom_reports.paperformat_dm", raise_if_not_found=False)
                   or self.env.ref("partner_statement_report.paperformat_statement_mec", raise_if_not_found=False))
            if fmt:
                return fmt
        return super().get_paperformat()
