# -*- coding: utf-8 -*-
from odoo import fields, models


class ResCompany(models.Model):
    """
    Extension du modèle Company pour la gestion des templates
    d'impression.

    Ce modèle ajoute la configuration globale des rapports pour toute
    la société. Les templates disponibles sont :

    - ENS : Template simple et épuré
    - DB (DoliBarr) : Template professionnel avec infos fiscales
      détaillées
    - MEC (Template MEC) : Template hautement personnalisable avec images
    - Odoo : Template natif d'Odoo

    Configuration accessible via : Paramètres > Sociétés > Options
    d'impression
    """

    _inherit = "res.company"

    # Images communes a tous les modeles (M-071 : 11 champs ; en-tete general, livraison/reception,
    # facturation, pied de page, cachet plus bas). Messages et conditions generales : vide = rien.
    intro_image_sale = fields.Binary(
        string="Message Devis",
        attachment=True,
        help="Image sous l'en-tete client du devis. Laisser vide : aucune.",
    )
    intro_image_rfq = fields.Binary(
        string="Message Demande de prix",
        attachment=True,
        help="Image sous l'en-tete fournisseur de la demande de prix. Laisser vide : aucune.",
    )
    cg_image_sale = fields.Binary(
        string="Conditions generales Devis",
        attachment=True,
        help="Imprimee en bas de la derniere page du devis. Laisser vide : aucune.",
    )
    cg_image_invoice = fields.Binary(
        string="Conditions generales Facture",
        attachment=True,
        help="Imprimee en bas de la derniere page de la facture / de l'avoir. Laisser vide : aucune.",
    )
    cg_image_delivery = fields.Binary(
        string="Conditions generales Bon de livraison",
        attachment=True,
        help="Imprimee en bas du bon de livraison. Laisser vide : aucune.",
    )
    cg_image_purchase = fields.Binary(
        string="Conditions generales Bon de commande",
        attachment=True,
        help="Page 2 du bon de commande quand l'option \"Imprimer avec conditions generales\" est cochee. Laisser vide : aucune.",
    )

    print_template = fields.Selection(
        [
            ("ens", "Template ENS"),
            ("db", "Template DB"),
            ("mec", "Template MEC"),
            ("dm", "Template DM (Mecafric)"),
            ("water", "Template WATER"),
            ("mw", "Template MW"),
            ("odoo", "Template Odoo"),
        ],
        string="Template d'impression",
        default="ens",
        help="Choisir le template d'impression par défaut pour tous "
        "les documents (devis, factures, livraisons, achats). "
        "Ce choix peut être combiné avec les options spécifiques "
        "de chaque document.",
    )

    closing_message = fields.Text(
        string="Message de clôture",
        default="Nous vous remercions de votre attention",
        help="Message personnalisé affiché après le tableau des articles. "
        "Recommandé : 2-3 lignes maximum pour une meilleure lisibilité.",
    )

    # Images Template MEC
    header_image_mec = fields.Binary(
        string="En-tete general",
        attachment=True,
        help="En-tete de tous les documents. MEC/DM/WATER : utilisee si le type d'en-tete est 'Image pleine largeur'.",
    )
    header_image_delivery_mec = fields.Binary(
        string="En-tete Livraison / Reception",
        attachment=True,
        help="En-tete des bons de livraison et de reception (DM, MW). Vide : en-tete general.",
    )
    footer_image_mec = fields.Binary(
        string="Pied de page",
        attachment=True,
        help="Pied de page de tous les documents. DB : si le type de pied de page est 'Image'.",
    )

    primary_color = fields.Char(
        string="Couleur primaire",
        default="#000000",
        help="Couleur primaire utilisée dans les rapports "
        "(format hexadécimal #RRGGBB). "
        "Appliquée aux titres, textes importants et éléments "
        "de mise en valeur. "
        "Utilisée dans tous les templates.",
    )

    # Couleur d'arrière-plan de l'entête
    header_background_color = fields.Char(
        string="Couleur arrière-plan entête",
        default="#00BFFF",
        help="Couleur d'arrière-plan pour la zone d'entête "
        "(format hexadécimal #RRGGBB). "
        "Particulièrement visible dans le template MEC avec "
        "style 'colored'. "
        "Conseil : Utiliser une couleur contrastée avec le texte "
        "blanc.",
    )

    # Options de configuration pour le rapport MEC
    mec_header_type = fields.Selection(
        [("logo", "Logo normal"), ("image", "Image pleine largeur")],
        string="Type de header MEC",
        default="image",
        help="Type d'en-tête pour le template MEC :\n"
        "- Logo normal : Utilise le logo de la société "
        "(company_id.logo)\n"
        "- Image pleine largeur : Utilise l'image personnalisée "
        "(header_image_mec)",
    )

    mec_header_style = fields.Selection(
        [("colored", "Avec arrière-plan coloré"), ("simple", "Simple/Sans couleur")],
        string="Style de l'entête MEC",
        default="colored",
        help="Style de la zone d'informations (Offre N°, Date, Client) :\n"
        "- Avec arrière-plan coloré : Fond coloré avec texte blanc (header_background_color)\n"
        "- Simple/Sans couleur : Affichage épuré sans fond coloré",
    )

    mec_show_closing_message = fields.Boolean(
        string="Afficher le message de clôture",
        default=True,
        help="Afficher ou masquer le message de clôture dans le rapport MEC. "
        "Le message est défini dans le champ 'closing_message'. "
        "Utile pour désactiver le message sur certains types de documents.",
    )

    report_show_project = fields.Boolean(
        string="Afficher le champ Projet dans les rapports",
        default=True,
        help="Afficher le champ 'Projet' dans tous les rapports de vente. "
        "Si décoché, le champ projet sera masqué dans les formulaires ET les impressions. "
        "Applicable à tous les templates (ENS, DB, MEC).",
    )

    # Configuration spécifique pour les factures MEC
    invoice_mec_header_type = fields.Selection(
        [("logo", "Logo normal"), ("image", "Image pleine largeur")],
        string="Type de header Facture MEC",
        default="logo",
        help="Type d'en-tête pour les factures MEC :\n"
        "- Logo normal : Utilise le logo de la société (company_id.logo)\n"
        "- Image pleine largeur : Utilise l'image personnalisée (header_image_invoice_mec)",
    )

    header_image_invoice_mec = fields.Binary(
        string="En-tete Facturation",
        attachment=True,
        help="En-tete des factures et avoirs. Vide : en-tete general. MEC/WATER : si le type d'en-tete facture est 'Image pleine largeur'.",
    )

    # Configuration du pied de page DB
    footer_db_type = fields.Selection(
        [
            ("text", "Texte (informations fiscales)"),
            ("image", "Image pleine largeur"),
            ("none", "Aucun pied de page"),
        ],
        string="Type de pied de page DB",
        default="text",
        help="Type de pied de page pour le template DB :\n"
        "- Texte : Affiche les informations fiscales de la "
        "société (par défaut)\n"
        "- Image : Utilise l'image personnalisée "
        "(footer_image_db)\n"
        "- Aucun : N'affiche pas de pied de page",
    )

    footer_text_db = fields.Html(
        string="Texte Pied de page DB",
        help="Texte personnalisé pour le pied de page DB. "
        "Si laissé vide, les informations fiscales par défaut "
        "seront affichées. "
        "Utilisé uniquement si footer_db_type='text'.",
    )

    # Image de tampon pour les factures MEC
    stamp_image = fields.Binary(
        string="Cachet de la societe",
        attachment=True,
        help="Cachet imprime avec l'option 'Imprimer avec signature'.",
    )

    # Texte du delai de livraison imprime sur les devis DM et MW (M-088)
    quote_delivery_delay_text = fields.Char(
        string="Délai de livraison (devis)",
        help="Texte imprime sur la ligne 'Delai de livraison' des devis DM et MW, "
        "par exemple 'Disponible sauf vente'. Vide : date d'engagement de la commande.",
    )

    # Position du bloc infos facture (Template DB)
    invoice_info_position = fields.Selection(
        [
            ("default", "Position par défaut (en haut à droite)"),
            ("top_left", "Remplace le bloc Émetteur"),
        ],
        string="Position infos facture DB",
        default="default",
        help="Choisir l'emplacement du bloc d'informations facture (Réf, Date, etc.) "
        "pour le template DB. "
        "Si 'Remplace le bloc Émetteur' : les infos facture s'affichent à la place du bloc Émetteur.",
    )

    # ==========================================
    # Configuration des tailles de logos
    # ==========================================

    logo_height = fields.Integer(
        string="Hauteur du logo (px)",
        default=85,
        help="Hauteur maximale du logo dans tous les templates (en pixels). "
        "Valeur par défaut : 85px. "
        "Appliquée à tous les documents (devis, factures, BL, achats) "
        "et tous les templates (ENS, DB, MEC). "
        "Après modification, pensez à vider le cache Odoo et régénérer les PDFs.",
    )
    logo_width = fields.Integer(
        string="Largeur du logo (px)",
        default=350,
        help="Largeur maximale du logo dans tous les templates (en pixels). "
        "Valeur par défaut : 350px. "
        "Appliquée à tous les documents (devis, factures, BL, achats) "
        "et tous les templates (ENS, DB, MEC). "
        "Après modification, pensez à vider le cache Odoo et régénérer les PDFs.",
    )
