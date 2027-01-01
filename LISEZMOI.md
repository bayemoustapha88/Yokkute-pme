# Yokkute PME · CADE / CCIAK

Application de diagnostic 360°, de Plan de Développement Individuel (PDI), de suivi et de rapports d'activités.
Elle fonctionne sur ordinateur, tablette et téléphone, avec ou sans connexion.

## Essai immédiat (mode local)
Tant que `js/config.js` contient `A_REMPLACER`, l'application tourne en **mode local** : les données restent dans le navigateur de l'appareil.
Pour l'essayer, publiez le dossier sur GitHub Pages (étape 2), ou ouvrez-le avec un petit serveur local
(`python -m http.server` dans le dossier, puis http://localhost:8000).

## 1. Créer la base Firebase (compte baye.moustaphandiaye88@gmail.com)
1. Allez sur https://console.firebase.google.com avec ce compte Google, puis « Créer un projet » (ex. `yokkute-pme`). Google Analytics n'est pas nécessaire.
2. Menu **Build › Firestore Database** › « Créer une base de données » › mode **production** › région `eur3 (europe-west)`.
3. Onglet **Règles** : remplacez tout par le contenu du fichier `firestore.rules`, puis « Publier ».
4. Menu **Build › Authentication** › « Commencer » › fournisseur **Google** › Activer › e-mail d'assistance : votre adresse › Enregistrer.
5. **Paramètres du projet** (roue dentée) › « Vos applications » › icône **Web `</>`** › nom `Yokkute PME` (sans Hosting) › copiez le bloc `firebaseConfig`.
6. Dans `js/config.js`, remplacez les valeurs `A_REMPLACER` par celles du bloc copié (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).

## 2. Publier sur GitHub Pages
1. Sur https://github.com, créez un dépôt (ex. `yokkute-pme`). Il peut être public : les données ne sont pas dans le code mais dans Firebase, protégées par les règles.
2. « Add file › Upload files » : déposez **le contenu** du dossier (index.html à la racine), puis « Commit ».
3. **Settings › Pages** › Source : « Deploy from a branch » › branche `main`, dossier `/ (root)` › Save.
   L'adresse sera `https://VOTRE-COMPTE.github.io/yokkute-pme/` (quelques minutes).
4. Retour dans Firebase › **Authentication › Settings › Domaines autorisés** › « Ajouter un domaine » : `VOTRE-COMPTE.github.io`.

## 3. Première connexion et mise en route
1. Ouvrez l'adresse, « Se connecter avec Google » avec baye.moustaphandiaye88@gmail.com : vous êtes **propriétaire**. La bibliothèque d'actions par défaut est créée automatiquement.
2. **Entreprises › Importer l'export CCIAK** : choisissez le fichier « Liste des adhérents » (.xls). Vérifiez le résumé, arbitrez les différences, confirmez.
   Réimportez chaque nouvel export : le matricule évite tout doublon et vos saisies ne sont jamais écrasées.
3. **Équipe et partage** : ajoutez chaque membre avec son adresse Gmail et un rôle :
   - **Conseiller** : réalise les diagnostics, suit les PDI et fait les visites des entreprises qui lui sont attribuées ; reçoit et met à jour ses tâches.
   - **Lecteur** : consulte tout sans rien modifier (hiérarchie).
4. **Tâches › Nouvelle tâche** : attribuez une tâche (diagnostic, visite, formation…) à un membre, avec une échéance, et cochez « Attribuer aussi l'entreprise » pour lui donner le droit de la diagnostiquer.
   On peut aussi changer le « Conseiller référent » sur la fiche d'une entreprise.
5. Sur chaque appareil : ouvrez l'adresse une fois avec internet et connectez-vous. Ensuite l'application marche sans réseau ; tout se synchronise au retour de la connexion.
   Sur téléphone ou tablette : menu du navigateur › « Ajouter à l'écran d'accueil ».

## Rapports d'activités
Menu **Rapports** : mensuel, trimestriel, semestriel ou annuel. Faits marquants, indicateurs (entreprises inscrites, diagnostics, PDI validés, visites, actions réalisées et en retard, évolution du CA, tâches), situation du portefeuille, besoins de formation, activités par conseiller et journal daté. « Imprimer / PDF » ou « Exporter en Excel ».

## Masterclasses, outils et pièces justificatives (version 1.1)
- **Masterclasses et outils** (menu) : les dix masterclasses classées par segment, avec deux niveaux (« recommandée » et « selon le diagnostic »). Chaque masterclass propose le classeur Excel des participants, téléchargeable par tous.
- Les **guides du formateur, les diaporamas et le Kit de mise en œuvre des PDI** sont réservés au propriétaire et aux conseillers. Le propriétaire les téléverse depuis cette page (bloc « Téléverser les supports du formateur ») : le nom de chaque fichier doit contenir MC1 à MC10 et « Guide » ou « Diaporama », ou « Kit ».
- Dans chaque PDI, chaque action affiche la masterclass qui l'outille et le lien vers son classeur.
- **Pièces justificatives** : photo, PDF, Word ou Excel (5 Mo au plus), à joindre pendant le diagnostic (par dimension), dans le PDI ou lors d'une visite (par action). Les photos sont allégées automatiquement. Elles sont rangées dans la fiche de l'entreprise. Stockage gratuit dans la base Firestore, découpé en morceaux ; le quota gratuit (1 Gio) suffit pour plusieurs milliers de pièces.
- Trois actions « marchés publics » (MC10) s'ajoutent à la bibliothèque dans la dimension « Marketing et vente » : elles s'installent automatiquement à la première connexion du propriétaire.
- **Important** : les règles `firestore.rules` ont changé. Recopiez-les dans Firebase › Firestore Database › Règles › Publier, sinon les pièces jointes et les supports seront refusés.

## Activités CADE : planification et suivi (version 1.2, phase 1)
Nouveau menu **Activités CADE**, organisé selon les 9 activités de la fiche de poste (axes A1 à A9). Quatre onglets :
- **Tableau de bord** : objectifs financiers (cartes d'adhésion, prestations, financements obtenus) avec jauge, cible de la période et projection ; prévu et réalisé pour chaque indicateur des 9 axes ; cartes à renouveler ; activités par membre ; dernières activités. Période au choix : mois, trimestre, semestre ou année.
- **Journal des activités** : chaque action menée est saisie en moins d'une minute (date, axe, type d'action, entreprise, participants, montant encaissé, financement demandé et obtenu, observation). Les diagnostics, les PDI validés et les visites de suivi déjà enregistrés dans Yokkute sont comptés automatiquement : ne pas les ressaisir. Export Excel.
- **Cartes d'adhésion** : vente ou renouvellement (catégorie, tarif, reçu, date de validité), liste des cartes à relancer, taux de renouvellement. Une vente ne se supprime pas : le propriétaire l'annule avec un motif. Export Excel.
- **Plan annuel et référentiel** : le propriétaire fixe les cibles annuelles de chaque indicateur, les tarifs et cibles des cartes, et les objectifs de recettes ; il peut ajouter des types d'actions propres au CADE. Tant que le plan n'est pas enregistré, des **valeurs d'exemple** s'affichent.

Nouveau rôle **Accueil / caisse** (Équipe et partage) : il enregistre les visiteurs (axe A1) et les ventes de cartes, sans accès aux diagnostics. Une saisie reste modifiable par son auteur pendant 7 jours ; ensuite seul le propriétaire peut la corriger.

**Important** : les règles `firestore.rules` ont changé (collections `realisations`, `adhesions`, `cade_param`). Recopiez-les dans Firebase › Firestore Database › Règles › Publier, sinon le module affiche « Accès refusé par la base ».

## Pilotage de l'équipe (version 1.3, phase 2)
- Nouveau rôle **Responsable gestion portefeuille des entreprises (programme Yokkute)** (Équipe et partage) : il est aussi conseiller (diagnostics, PDI, visites) et peut s'attribuer des tâches ; en plus, il pilote l'équipe. Il voit et attribue toutes les tâches, réattribue les entreprises, fixe le plan annuel, corrige les saisies et annule les ventes de cartes.
- **Tâches** : chaque tâche peut être rattachée à un axe (A1 à A9), avoir une priorité (haute, normale, basse) et se répéter chaque semaine ou chaque mois. La suivante se crée seule quand la précédente est terminée. Un conseiller peut créer ses propres tâches. Le bouton « Terminer et saisir l'activité réalisée » ouvre le journal déjà rempli et ferme la tâche. Vue **Semaine** : une ligne par membre, une colonne par jour.
- **Activités CADE** : trois nouveaux onglets. **Mon espace** (mes tâches en retard, du jour et de la semaine, mes entreprises triées par dernier contact, mes résultats du mois). **Pilotage de l'équipe** (charge et résultats par membre, alertes : tâches en retard, entreprises suivies sans contact depuis 60 jours, cartes à relancer, plan non enregistré). **Accueil / caisse** (visiteur ou carte en un clic, arrêté de caisse du jour par mode de paiement, imprimable).
- Les années proposées vont de 2026 à l'année prochaine, sans limite : les données des années passées restent consultables.
- **Important** : les règles `firestore.rules` ont encore changé. Recopiez-les dans Firebase › Firestore Database › Règles › Publier.

## Masterclass MC11 : dynamique organisationnelle et gestion participative (version 1.4)
- Onzième masterclass, destinée aux **GIE, coopératives et associations** : fondamentaux, organes de gouvernance, statuts et règlement intérieur, communication et conflits, planification et registres, transparence de la caisse, pérennisation et autodiagnostic. Recommandée en segments A et B, à proposer en C selon le diagnostic.
- Classeur **MC11_Outils_participants.xlsx** (9 onglets) : carte d'identité, organes et rôles, conflits, réunions et PV, plan d'action, cotisations et caisse, autodiagnostic sur 24 critères, cas pratique « GIE Jappo Ndoffane » corrigé.
- Cinq actions MC11 dans la bibliothèque (dimension « Leadership, RH et gouvernance »). Elles ne sont proposées dans le PDI que si la forme juridique de l'entreprise est GIE, coopérative ou association, et passent alors avant les actions individuelles. Elles s'ajoutent automatiquement à la bibliothèque à la première connexion du propriétaire.
- Le guide du formateur se téléverse dans Masterclasses et outils, avec un nom de fichier contenant « MC11 » et « Guide » (par exemple `MC11_Guide_formateur.pdf`).

## Travail participatif et exports PDF / Word (version 1.5)
- **Tableaux de bord ouverts à toute l'équipe** : dans Activités CADE, le Tableau de bord et le Pilotage de l'équipe sont visibles par tous les membres (conseillers, responsable portefeuille, accueil, lecteurs). Sur le Tableau de bord principal, le bloc « Charge par conseiller » est aussi visible par tous.
- **Rapports téléchargeables en PDF, en Word (.docx) et en Excel** : Rapports d'activités (mensuel, trimestriel, semestriel, annuel), rapport de la période dans Activités CADE (Tableau de bord ou Pilotage) et arrêté de caisse. Les fichiers sont produits sur l'appareil, sans connexion nécessaire.
- Nouveaux fichiers : `export.js`, `jspdf.umd.min.js` et `jspdf.plugin.autotable.min.js` (bibliothèque jsPDF, licence MIT). Les règles Firestore ne changent pas.

## Import du journal des recettes de la caisse (version 1.8)

- Dans « Activités CADE › Accueil / caisse », le propriétaire ou le responsable portefeuille peut **importer le journal des recettes** tenu dans Excel (classeur organisé, feuille « Journal ») :
  - les recettes de la **Plateforme électronique** vont dans « Recettes PE », rangées par prestation ;
  - les **business plans et prestations** (agrément local…) comptent dans « Recettes des prestations du CADE » ; une ligne « 15000*15 » compte 15 business plans ;
  - les **renouvellements** absents de la liste des adhérents comptent dans les cartes d'adhésion ;
  - les **adhésions** ne sont pas importées : elles viennent déjà de la liste des adhérents CCIAK.
- Un nouvel import de la même année **remplace** le précédent. Les lignes importées sont visibles mais non modifiables dans l'application.
- **Tableau de bord** : nouveau tableau « Recettes propres par mois » (adhésions, renouvellements, PE, BP et prestations).
- **Catalogue PE** aligné sur les prestations réelles : étiquettes ; cartes de visite et flyers ; grand format (bâches, banderoles, kakémonos, tableaux PVC) ; cartes PVC ; impressions et papeterie ; logo ; visuels réseaux sociaux. Les plans enregistrés avec l'ancien catalogue d'exemple passent automatiquement au nouveau.
- **Règles Firestore à republier** (nouvelle collection `recettes_import`).

## Adhésions gratuites des programmes partenaires (version 1.7.1)

- Les adhésions obtenues par l'enrôlement d'un programme partenaire (Nataal Sine Saloum) sont **gratuites** : elles comptent comme adhérents et comme cartes, mais à 0 FCFA dans les recettes.
- Elles sont repérées par le **coach** de la liste CCIAK : Yatte Diagne, Sophie Diack et Mohammeth Dany Niouky Niouky. La liste des coachs et le nom du programme se modifient dans le plan annuel (« Autres objectifs »).
- La règle s'applique aussitôt aux adhésions déjà importées : inutile de réimporter la liste.
- Dans la base des adhérents, un filtre « Paiement » sépare les adhésions payantes et gratuites.
- Aucune règle Firestore à republier.

## Base des adhérents et cohortes du programme (version 1.7)

- Nouvel onglet **Base des adhérents** dans « Activités CADE » : tous les adhérents de la CCIAK, pour le suivi financier des adhésions. On l'alimente en important la liste des adhérents (export CCIAK ou classeur de vérification avec la colonne « Forme juridique »). Un nouvel import **remplace** celui de la même année : on peut réimporter un fichier corrigé sans créer de doublons.
- Les adhésions importées comptent dans le tableau de bord, l'onglet « Cartes d'adhésion », les relances de renouvellement et les rapports. Elles sont rangées par lots mensuels : une douzaine de lectures au lieu d'une par adhérent, pour rester dans l'offre gratuite de Firebase.
- **Nouveaux tarifs** : EI et SUARL 3 000 FCFA ; GIE et coopérative 10 000 FCFA ; SARL et SA 10 000 FCFA. Cible indicative : 700 cartes par an (600 EI, 90 GIE, 10 sociétés), dépassable. Les plans enregistrés avec les anciens tarifs d'exemple passent automatiquement aux nouveaux.
- **Entreprises suivies** : le module Entreprises ne contient plus que les entreprises accompagnées par le programme. Elles sont choisies dans la base des adhérents (« Inscrire au programme », une par une ou par sélection) et rattachées à une **cohorte** annuelle.
- **Places du programme** : le plan annuel fixe le nombre d'entreprises à suivre (50 par défaut). Au-delà, l'application demande confirmation.
- **Retirer du suivi** : sur la fiche d'une entreprise, le propriétaire ou le responsable portefeuille peut la retirer du suivi avec un motif. Sa fiche, ses diagnostics et son PDI sont conservés ; elle peut être réintégrée.
- **Règles Firestore à republier** (nouvelle collection `adherents`).

## Recettes de la Plateforme électronique, PE (version 1.6)

- Nouvel onglet **Recettes PE** dans « Activités CADE » : chaque prestation numérique encaissée (étiquettes, logo, factures, supports de communication, cartes de visite, visuels pour réseaux sociaux…) est enregistrée avec le client, la quantité, le montant, le mode de paiement, le reçu et l'état de la commande (en cours ou livrée).
- Les recettes PE s'ajoutent aux cartes d'adhésion et aux prestations du CADE dans le **total des recettes propres** : tableau de bord (4e objectif financier), Mon espace, Pilotage de l'équipe, arrêté de caisse et rapports PDF / Word / Excel.
- Le **plan annuel** contient un catalogue PE modifiable (prestations, tarif moyen, nombre de commandes visées). Valeurs d'exemple : 3 150 000 FCFA par an.
- Nouveau rôle **Agent Plateforme électronique (PE)** : il saisit les recettes PE et voit les tableaux de bord. L'accueil / caisse, les conseillers, le responsable portefeuille et le propriétaire peuvent aussi encaisser une recette PE.
- Comme les cartes, une recette PE ne se supprime pas : le propriétaire ou le responsable portefeuille l'annule avec un motif.
- **Règles Firestore à republier** (nouvelle collection `recettes_pe`).

## Mettre à jour l'application
Remplacez les fichiers dans le dépôt GitHub et changez `VERSION` en haut de `sw.js` (ex. `yokkute-v1.1.1`) pour que les appareils reprennent la nouvelle version.

## Sauvegarde et données personnelles
- **Équipe et partage › Export complet** chaque mois : archive Excel de toute la base.
- Le fichier des adhérents contient des données personnelles (noms, téléphones). Si l'outil devient officiel, faire la déclaration auprès de la CDP (loi n° 2008-12 sur la protection des données à caractère personnel).
- Si le propriétaire change d'adresse : modifier `ownerEmail` dans `js/config.js` et l'adresse dans `firestore.rules`.

## À valider avant usage généralisé
Les repères en wolof, la bibliothèque d'actions, les réponses proposées dans le formulaire de diagnostic, le rattachement des communes de Ndiébel et Keur Madiabel.

## Prestations de service au tableau de bord (version 1.8.1)
- Le tableau de bord « Activités CADE » affiche une nouvelle section « Prestations de service du CADE » : nombre et montant par type (Business plan, Agrément local, Dossier d'agrément FRA, Dossier de crédit, Appui à la formalisation, Conseil au forfait), y compris les lignes reprises du journal de caisse.
- Nouveaux types de prestation dans l'axe A3 : « Agrément local », « Dossier d'agrément FRA », « Appui à la formalisation », « Conseil approfondi (forfait) ».
- Une prestation payante peut concerner une entreprise suivie, un adhérent de la base ou tout autre client (nom libre).
- Les business plans repris du journal de caisse comptent désormais dans l'indicateur I05.
- Boutons rapides : « + Saisir une prestation » (tableau de bord) et « + Prestation CADE (BP, agrément, FRA) » (caisse).
- Aucune nouvelle règle Firestore.

## Journal des recettes à remplir et importer (versions 1.9 et 1.9.1)
- Nouveau classeur « Journal des recettes » (modèle vide : Modele_Journal_des_recettes_CADE.xlsx, lien dans Activités CADE → Caisse). Une ligne par recette, listes déroulantes, colonne Contrôle, récapitulatifs mensuels et par prestation.
- À l'import, chaque recette va dans sa section : Adhésion et Renouvellement → Adhésions et cartes ; Plateforme électronique (PE) → catalogue PE ; Prestation de service CADE → Prestations de service (business plan, agrément local, dossier FRA, dossier de crédit…).
- Les adhésions du journal sont désormais reprises, sauf si l'adhérent est déjà dans la liste CCIAK (même matricule ou même nom, même année).
- Quantité, mode de paiement et n° de reçu sont lus. Les dossiers FRA ne sont plus confondus avec l'agrément local ; les dossiers de crédit comptent dans l'indicateur I05.
- Version 1.9.1 : le classeur a une feuille par mois (Janvier à Décembre) ; l'application lit les 12 feuilles en un seul import. L'année se règle dans la feuille « Paramètres » : le même modèle sert pour 2027, 2028, etc.
- Un fichier = une année entière : le réimport d'une même année remplace le précédent.
- Aucune nouvelle règle Firestore.

## Droits des conseillers (version 1.9.2)
- Les conseillers peuvent désormais : importer et réimporter le journal des recettes (onglet Caisse), importer la liste des adhérents (onglet Base des adhérents) et modifier le plan annuel (cibles, tarifs, catalogue PE).
- Chaque import garde le nom de la personne qui l'a fait, et le plan affiche « Enregistré le … par … ».
- Restent réservés au propriétaire et au responsable portefeuille : inscription d'adhérents dans la cohorte suivie, retrait du suivi, annulation d'une recette, correction de la saisie d'un collègue.
- Règles Firestore modifiées (adherents, recettes_import, cade_param) : à publier dans Firebase.

## Recettes comptées depuis le début de la gestion financière du CADE (version 1.10)
- Le plan annuel a un nouveau champ « Début de la gestion financière par le CADE » (1er mars par défaut pour 2026, 1er janvier pour les autres années). Les recettes (cartes, PE, prestations) ne comptent qu'à partir de cette date.
- Les recettes des cartes viennent désormais de la caisse du CADE : lignes Adhésion et Renouvellement du journal des recettes, plus les cartes vendues dans l'application. La liste CCIAK reste la base des adhérents (nombre d'adhérents, cible de 700, cohorte) mais n'entre plus dans les recettes.
- Nouvelle colonne « Statut du paiement » dans le journal des recettes (Encaissé / À recevoir). Les lignes « À recevoir » ne comptent pas dans les recettes ; elles sont listées sous le tableau des prestations. Le jour du paiement, passer la ligne à « Encaissé » et réimporter.
- Aucune nouvelle règle Firestore.
- Version 1.10.1 : la base des adhérents ne compte plus que la liste CCIAK et les cartes vendues dans l'application (709 en 2026) ; les lignes de caisse du journal servent uniquement aux recettes. L'aperçu d'import montre le total encaissé et, à part, les montants « À recevoir ».
- Version 1.10.2 : l'onglet Base des adhérents affiche en premier les cartes encaissées à la caisse du CADE depuis le début de la gestion financière ; la valeur au tarif de la liste CCIAK (toutes caisses, dès janvier) est indiquée pour information.

## Retirer un adhérent de la base (version 1.10.3)
- Chaque ligne de la base des adhérents (liste CCIAK importée) a un bouton « Retirer de la base » : motif obligatoire (doublon, saisie par erreur…). La ligne sort de la base, des compteurs et de la valeur des cartes.
- Filtre « Contrôle » : « Doublons possibles » (même matricule ou même nom dans l'année) et « Retirés de la base » (motif, auteur, date, bouton « Réintégrer dans la base »).
- Les retraits restent valables après un nouvel import de la liste. Une entreprise suivie doit d'abord être retirée du suivi.
- Accessible au propriétaire, au responsable portefeuille et aux conseillers. Aucune nouvelle règle Firestore.

## Voir et modifier les informations d'un adhérent (version 1.10.4)
- Sous chaque nom de la base des adhérents : « Voir les informations » (fiche complète : matricule, date, forme, organisation, promoteur, téléphone, adresse, commune, activité, coach, montant, suivi) et « Modifier les informations ».
- Les corrections sont tracées (auteur, date, mention « corrigé »), inscrites au journal d'activité, et restent valables après un nouvel import de la liste CCIAK. Le montant de la carte suit la forme juridique et la gratuité du coach.
- « Modifier » : propriétaire, responsable portefeuille et conseillers. « Voir » : toute l'équipe. Aucune nouvelle règle Firestore.

## Rapports avec graphiques, total des recettes, parcours des masterclasses (version 1.11)
- Activités CADE → Tableau de bord : choisir la période (mois, trimestre, semestre, année) puis « Générer le rapport mensuel / trimestriel / semestriel / annuel avec graphiques » en PDF, Word ou Excel.
- Graphiques (dans l'application et dans les rapports PDF et Word) : recettes encaissées par mois (cartes, PE, prestations), courbe cumulée des recettes et de la cible, taux de réalisation des objectifs financiers, activités par axe, taux de réalisation des indicateurs.
- Nouvelle fenêtre « Total des recettes du CADE » en tête du tableau de bord : total encaissé, détail cartes / PE / prestations, montants à recevoir, taux et projection.
- Tableau de bord du portefeuille : carte « Parcours des masterclasses · MC1 à MC11 » (entreprises concernées par le PDI, parcours terminés, potentiel par segment), à côté des six volets FVE.
- Aucune nouvelle règle Firestore.
- Version 1.11.1 : choix « Contenu » à côté des boutons PDF / Word / Excel : Synthèse (chiffres clés, graphiques, indicateurs, équipe, PE par prestation ; environ 5 pages pour l'année) ou Complet (avec en annexe les adhésions de la base, les cartes à relancer, les recettes PE et le journal des activités). Synthèse par défaut pour l'année, Complet pour les autres périodes.

## Thèmes et confort d'affichage (version 1.12)
- Bouton « Thème » en haut de chaque écran → écran « Apparence ».
- 8 thèmes : Automatique (suit le mode clair/sombre de l'appareil), Saloum (vert et or, par défaut), Océan Atlantique, Terre du Sahel, Bissap, Ardoise, Nuit, Nuit bleue.
- Taille du texte (normale, confort, grande) et densité (aérée, compacte).
- Le choix est gardé sur l'appareil : chaque membre de l'équipe peut avoir le sien. Les graphiques reprennent les couleurs du thème (fond blanc pour l'impression).
- Finitions : cartes en léger relief, barre latérale en dégradé, champs de saisie mis en valeur, tableaux plus lisibles.
- Aucune nouvelle règle Firestore.
- Version 1.12.1 : un support dont le nom contient « Kit » remplace toujours le kit de mise en œuvre des PDI, même si son nom cite des masterclasses (MC1…).
- Version 1.12.2 : contrôle général — fiche entreprise sans « undefined » quand le promoteur n'est pas renseigné, recherche d'entreprises plus robuste, modèle du journal des recettes disponible hors connexion.

## Programmation mensuelle, relances, sommes à recevoir, inclusion (version 1.13)
- Activités CADE → « Programmation mensuelle » : plan d'action du mois (date, heure, axe, type, intitulé, lieu, responsable, masterclass, participants prévus), calendrier, statut Prévu / Réalisé / Reporté / Annulé, taux d'exécution à date, reprise du non-réalisé du mois précédent, export PDF / Word / Excel du plan du mois.
- Sessions (formations, masterclasses, ateliers) : inscription d'entreprises suivies, d'adhérents de la base ou de participants libres ; présences ; femmes, personnes handicapées, migrants de retour ; fiche de présence PDF. « Marquer réalisé » pré-remplit l'activité du journal.
- Cartes d'adhésion → « À relancer » : boutons WhatsApp et SMS avec message pré-rédigé, « Appel / visite », historique des relances (qui, quand, comment), filtre.
- Sommes à recevoir (caisse et tableau de bord) : échéance, jours de retard, relances notées ; alerte dans le pilotage de l'équipe.
- Inclusion : sur la fiche entreprise, « Promoteur en situation de handicap » et « Migrant de retour (FMRRK) » ; carte « Inclusion dans le portefeuille » ; activités avec participants handicapés et migrants ; repris dans les rapports et les exports Excel des entreprises.
- Nouvelles collections Firestore « programme » et « suivis » : publier les nouvelles règles.

## Recettes des prestations du CADE (version 1.13.1)

Dans **Activités CADE**, un onglet **« Recettes prestations CADE »** se trouve juste à côté de « Recettes PE ». Il réunit les prestations payantes du CADE, qu'elles viennent du journal des recettes importé ou d'une saisie dans l'application :

- **trois cartes, une par prestation : Business plan (BP), Agrément local, Dossier d'agrément FRA**. Chacune donne le nombre de dossiers et le montant encaissé de l'année, ainsi que les sommes à recevoir ;
- sur chaque carte, un bouton **« + Enregistrer… »** ouvre la saisie de l'activité avec la bonne prestation déjà choisie. Après l'enregistrement, on revient dans l'onglet ;
- le total encaissé est comparé à l'objectif « Prestations du CADE » du plan annuel. Les montants « À recevoir » sont affichés à part et ne comptent pas ;
- le détail peut être filtré (toutes, BP, agrément local, FRA, autres prestations) et exporté vers **Excel**.

## Nouvelle grille de diagnostic à 360° (version 1.14)

Le diagnostic suit désormais la **grille de diagnostic à 360° du Programme Yokkute PME** :

- **Étape « Identification »** : fiche A (identification, avec année de création, effectif femmes et hommes, chiffre d'affaires annuel estimé) et fiche B (produits, clientèle, marchés, fournisseurs, équipements, difficultés, perspectives), suivies du barème de notation.
- **Huit dimensions, 47 critères** notés de **0 à 4** (inexistant, très faible, faible, satisfaisant, avancé), avec la question en français et en wolof (traductions à valider) et une case « preuve ou observation ». **NA** (non applicable) retire un critère du calcul, par exemple la gouvernance pour une entreprise individuelle.
- Chaque dimension affiche ses points et son **score en %**. Le **score global** est la **moyenne des huit dimensions** : chacune pèse autant.
- **Profil de maturité** : très faible (jusqu'à 25 %), faible (jusqu'à 50 %), intermédiaire (jusqu'à 75 %), avancée (au-delà).
- **Segment suggéré** : Structuration sous 50 %, Consolidation de 50 à 75 %, Croissance au-delà de 75 %. Garde-fou : si la gestion administrative ou la formalisation est sous 50 %, l'entreprise va en Structuration. Le conseiller peut retenir un autre segment, avec un **motif obligatoire**.
- La synthèse liste les **besoins prioritaires** (critères notés 0 ou 1). Le PDI est généré comme avant.
- Sur la fiche de l'entreprise : bouton **« Imprimer la fiche de diagnostic »** (fiches A et B, les 47 critères, la synthèse, les besoins, les signatures) et, dès le deuxième diagnostic, la **comparaison entre le premier et le dernier diagnostic** (radar et tableau des écarts).
- Les diagnostics réalisés avant la version 1.14 sont conservés et affichés comme « ancienne grille ». Un brouillon commencé avec l'ancienne grille peut être terminé tel quel, ou repris avec la nouvelle grille par « Recommencer à zéro ».

## Lien entre critères et actions, matrices, masterclasses MC12 et MC13 (version 1.15)

- **Chaque action de la bibliothèque est liée aux critères de la grille 360° qu'elle corrige.** Le PDI propose en priorité les actions dont un critère lié est noté 0, puis 1. Un critère noté 0 ou 1 sans action prévue pour le segment reçoit quand même l'action liée la plus proche. Une action dont tous les critères liés sont notés 4 n'est plus proposée.
- **Seuils alignés pour la grille 360°** : une action prévue « note ≤ 2 » se déclenche sous 50 %, « note ≤ 3 » sous 75 %, « note ≤ 4 » sous 90 %. Le garde-fou « gestion » suit la même règle (moins de 50 %).
- **Segment Croissance** : aucune action ne dépasse 6 mois, la durée du parcours.
- **16 nouvelles actions** (L140 à L155) couvrent les critères qui n'en avaient pas : tableau de bord mensuel, calendrier annuel, plan commercial, fidélisation, foires et B2B, export, fiche de processus, capacité et équipements, hygiène et contrôle qualité, classement des pièces, règles de dépense, réunion d'équipe, plan de formation, motivation, outil de gestion numérique, sauvegarde. Elles s'ajoutent automatiquement à la bibliothèque enregistrée au premier chargement.
- **Matrice des besoins prioritaires** (synthèse du diagnostic et fiche imprimable) : difficulté, note, priorité, action corrective, accompagnement nécessaire.
- **Matrice de passage au PDI** (PDI à l'écran et imprimé) : problème identifié, objectif, activités, indicateur, échéance. Chaque action affiche les critères qu'elle corrige.
- **Masterclasses MC12** « Produire mieux : organisation, qualité et normes » et **MC13** « Vendre au-delà de son marché : foires, B2B et export », avec leurs classeurs `MC12_Outils_participants.xlsx` et `MC13_Outils_participants.xlsx`. Les autorisations (FRA, licence, agrément) sont désormais rattachées à MC12.
- Les guides et diaporamas MC12 et MC13 se téléversent comme les autres, dans « Masterclasses et outils » (nom du fichier contenant MC12 ou MC13 et « Guide » ou « Diaporama »).

## Diagnostic sur la structure Précision DIAG (version 1.16)

Le diagnostic reprend désormais la **structure de Précision DIAG**, plus détaillée :

- **Étape « Identification »** inchangée : fiches A et B, puis le barème.
- **Six axes, 46 questions** : Juridique et gouvernance, Organisation et ressources humaines, Commercial et marché, Production et opérations, Gestion financière et comptable, Accès au financement et partenariats.
- Chaque question est notée de **0 à 3** (absent, embryonnaire, partiel, maîtrisé). **Chacun des quatre niveaux est décrit** : le conseiller choisit la description qui correspond à ce qu'il a vu, ce qui rend les notes comparables d'un conseiller à l'autre. **NA** retire une question du calcul.
- Chaque question a un **poids de 1 à 3** selon son importance. Le score d'un axe = somme (poids × note) / somme (poids × 3). Le **score global** est la moyenne des six axes.
- Le questionnaire s'adapte au **statut juridique** : formulations propres aux GIE et aux coopératives ou associations, et question sur l'engagement des membres réservée aux structures collectives.
- **Wolof** : la question proche de la grille 360° est proposée quand elle existe (11 questions n'en ont pas encore ; traductions à valider).
- **Segment suggéré** : mêmes seuils (Structuration sous 50 %, Consolidation jusqu'à 75 %, Croissance au-delà). Garde-fou : si l'axe juridique ou l'axe financier est sous 50 %, l'entreprise va en Structuration. Le conseiller peut retenir un autre segment avec un motif obligatoire.
- **Nouveau sur l'axe Finances** : saisie facultative des **états financiers** des deux derniers exercices (bilan et compte de résultat). L'application calcule les **ratios clés** (croissance, marge nette, CAF, autonomie financière, endettement, liquidité, délais clients et fournisseurs, capacité de remboursement, BFR) avec une appréciation. Ils ne modifient pas le score.
- **Nouveau dans la synthèse** : **préparation aux financements** (IMF, banque, FONGIP, DER/FJ, ADEPME, CPS, financements agricoles selon le secteur) : ce qui est prêt et ce qui reste à lever. Lecture indicative, à vérifier auprès de chaque guichet.
- **PDI, matrices, masterclasses, volets FVE, rapports** : inchangés. Les actions de la bibliothèque sont reliées aux nouvelles questions ; le PDI retient en priorité les actions liées aux questions notées 0, puis 1. **10 nouvelles actions** (L156 à L165) couvrent les questions qui n'en avaient pas (délégation, prospection, méthodes de production, normes et autorisations, maintenance, budget prévisionnel, relation bancaire, dossier de financement, garanties, réseaux et partenaires). Elles s'ajoutent automatiquement à la bibliothèque au premier chargement.
- La dimension « Digitalisation » de la grille 360° est couverte par les questions sur l'outil de gestion (F8) et la présence en ligne (C6).
- **Fiche imprimable**, **comparaison entre diagnostics** et **export Excel** (colonnes des six axes ajoutées dans la feuille « Diagnostics ») suivent la nouvelle grille.
- Les diagnostics déjà réalisés (grille 360° ou ancienne grille) restent affichés et imprimables tels quels ; leur PDI ne change pas. Un brouillon commencé avec une ancienne grille peut être terminé tel quel, ou repris avec la grille Précision par « Recommencer à zéro ».

Fichiers à remplacer : `referentiel.js`, `app.js`, `excel.js`, `app.css`, `sw.js` (et ce `LISEZMOI.md`).

## Dossier de diagnostic à onglets, comme Précision DIAG (version 1.17)

Le diagnostic s'ouvre désormais dans un **dossier** organisé comme Précision DIAG, aux couleurs de Yokkute.

- **En-tête du dossier** : nom de l'entreprise, date du diagnostic, avancement (questions notées sur 46), score sur 100, niveau de maturité et segment. Boutons **Diagnostic de suivi**, **Modifier**, **Exporter** et, pour un brouillon, **Supprimer le brouillon**.
- **Six onglets, dans l'ordre** :
  1. **Identification** : type d'entité en cartes (PME / Entreprise, GIE, Coopérative ou association) et forme juridique, informations de la fiche, dirigeants et effectifs, déroulement du diagnostic (date, conseiller, personnes rencontrées), informations générales sur l'activité, volets FVE et freins.
  2. **Questionnaire** : les six axes dans une colonne à gauche, avec le nombre de questions notées et une barre de progression ; les questions de l'axe choisi à droite, avec leur poids, les quatre niveaux décrits, « Sans objet » et une zone pour les constats. Observations et pièces justificatives de l'axe en bas de page.
  3. **Données financières** : chiffres clés déclarés, états financiers des deux derniers exercices et ratios.
  4. **Résultats** : score global et scores par axe, radar, points forts, points faibles prioritaires, indicateurs financiers, segment (et segment retenu par le conseiller), matrice des besoins, préparation aux financements, points d'attention. Le bouton **« Enregistrer le diagnostic et générer le PDI »** est ici.
  5. **PDI et plan d'actions** : avant l'enregistrement, aperçu des actions proposées ; ensuite, le PDI complet (modifiable et à valider comme avant) et la **synthèse du conseiller** (avec « Insérer la synthèse automatique »).
  6. **Rapport** : aperçu du rapport de diagnostic et exports **Imprimer**, **PDF**, **Word** et **PowerPoint** (8 diapositives : couverture, synthèse, profil par axe, points forts et faibles, indicateurs financiers, besoins prioritaires, PDI, préparation aux financements). Les exports fonctionnent sans connexion.
- **Diagnostic enregistré** : il s'affiche en lecture. « Diagnostic de suivi » ouvre un nouveau passage en reprenant les réponses précédentes, à mettre à jour ; « Modifier » corrige le dernier diagnostic sans en créer un nouveau (le PDI déjà validé est conservé).
- Le menu **Diagnostic** et le bouton de la fiche de l'entreprise ouvrent ce dossier. Les diagnostics des anciennes grilles restent consultables comme avant.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js` (et ce `LISEZMOI.md`). Ce dossier contient aussi les fichiers de la version 1.16 : il suffit à passer directement de la version 1.15 à la version 1.17.

## Huit axes, plan d'actions et rapport au format Précision DIAG (version 1.18)

- **Huit axes au lieu de six** : les deux dimensions de la grille 360° qui manquaient sont rétablies.
  - **Stratégie et planification** (axe 3) : vision et objectifs (O1, déplacée ici), plan d'action annuel (S1), programmation des activités (S2), suivi des objectifs (S3), anticipation des risques et opportunités (S4), projet de développement (S5).
  - **Digitalisation et outils numériques** (axe 8) : équipement numérique (N1), outils numériques de gestion (F8, déplacée ici), présence en ligne (N2), vente et paiement numériques (N3), sauvegarde et archivage numériques (N4), maîtrise des outils (N5).
  - La question C6 devient « Promotion et image » (le numérique est noté dans l'axe 8).
  - Ordre des axes : Juridique, Organisation, Stratégie, Commercial, Production, Finances, Financement, Numérique. **56 questions** (55 hors question réservée aux structures collectives). Le score global est la moyenne des huit axes ; le garde-fou du segment (juridique ou finances sous 50 %) ne change pas.
- **Plan d'actions prioritaires** (modèle Précision DIAG), dans l'onglet « PDI et plan d'actions », au-dessus du PDI :
  - chaque question notée 0, 1 ou 2 propose une action (sa recommandation), avec une **priorité** (haute, moyenne, basse : poids × écart au niveau 3), une **échéance** (court, moyen ou long terme), un **responsable** et un **statut** ;
  - les **12 actions de niveau 0 ou 1 au plus fort enjeu** sont retenues d'office ; on coche ou décoche les autres ; tout est modifiable ; « + Ajouter une action » ajoute une action libre ;
  - la colonne **Appui CADE** indique l'action du PDI qui accompagne la mise en œuvre ;
  - le plan est repris dans le rapport, le PowerPoint et l'export Excel (nouvelle feuille « Plan d'actions »). Un diagnostic de suivi reprend le plan précédent (statuts et responsables).
- **Rapport au format Précision DIAG** : page de garde, puis une page par partie : 1. Présentation de l'entité et méthode, 2. Synthèse, 3. Résultats par axe (radar, points forts et faibles, ratios), 4. Constats détaillés, 5. Plan d'actions et PDI, 6. Préparation aux financements, signatures. Même mise en page à l'impression, en PDF (page de garde en couleur) et en Word (sauts de page). Le PowerPoint remplace la diapositive « Besoins prioritaires » par « Plan d'actions prioritaires ».
- **Entreprises fictives** (propriétaire seulement) : dans Entreprises, « Charger 3 entreprises fictives » crée DEMO-001 (GIE de transformation de céréales, segment A), DEMO-002 (SARL de transformation d'arachide avec états financiers, segment C) et DEMO-003 (coopérative maraîchère, segment A), avec diagnostic complet, PDI et plan d'actions. « Supprimer les entreprises fictives » les retire de la base (et seulement elles).
- **Diagnostics déjà enregistrés sur six axes** (v1.16-1.17) : ils restent lisibles ; les axes Stratégie et Numérique apparaissent vides jusqu'au prochain diagnostic de suivi, qui pose les nouvelles questions.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js` (et ce `LISEZMOI.md`). Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou 1.16, 1.17) à la version 1.18.

## Cohérence bibliothèque, masterclasses, PDI et plan d'actions ; suivi du plan (version 1.19)

- **Bibliothèque d'actions** : chaque question de la grille à huit axes a désormais au moins une action dans chaque segment (A, B, C).
  - Six actions ajoutées (L166 à L171) : analyse du marché et de la concurrence ; plan de communication annuel ; formalisation des approvisionnements ; solution de secours eau et électricité (segment A) ; domiciliation des recettes sur un compte ; plan d'action d'une page (segment A).
  - Segments élargis pour 14 actions (L103, L109, L113, L114, L116, L118, L123, L130, L141, L147, L152, L153, L154, L164). La bibliothèque déjà enregistrée est mise à jour au premier chargement par le propriétaire : on ajoute seulement des segments, sans rien retirer ni modifier les textes.
  - Liens ajoutés : O1 (vision) avec l'action SWOT et objectifs SMART (L102) ; S5 (projet de développement) avec le plan d'affaires (L103).
- **Masterclasses** : chaque action renvoie à une masterclass proposée pour ses segments. Ajouts « selon le diagnostic » : MC1 en C, MC4 en A, MC6 en C, MC7 en A, MC10 en B, MC13 en A, avec leur motif. Le rapport et le PowerPoint citent la masterclass de chaque action du PDI.
- **Plan d'actions et PDI reliés** :
  - sont retenues d'office les actions de niveau 0 ou 1 que le PDI accompagne, complétées jusqu'à 12 par celles au plus fort enjeu ;
  - chaque action du PDI a au moins une action correspondante retenue dans le plan ;
  - la colonne « Appui CADE » indique l'action du PDI concernée.
- **Suivi du plan** :
  - **fiche de l'entreprise** : carte « Plan d'actions de l'entreprise » (barre d'avancement, actions réalisées, en cours, à faire, en retard, prochaines actions avec leur date limite) ; la date limite est la date du diagnostic + 3, 6 ou 12 mois selon l'échéance ;
  - **visite de suivi** : nouvelle rubrique « Avancement du plan d'actions de l'entreprise » pour mettre à jour le statut de chaque action ; la date de réalisation est notée et la visite l'indique au journal ;
  - le rapport affiche le statut des actions ; l'export Excel ajoute la date limite, la date de réalisation et l'appui CADE.
- Voir `Audit_coherence_v1.19.md` pour le détail de la vérification.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js` (et ce `LISEZMOI.md`). Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.19.

## Conseiller signataire des rapports (version 1.20)

- **Équipe** (propriétaire) : chaque personne a désormais un **nom** et une **fonction**, modifiables directement dans la liste, y compris le propriétaire (première ligne). La fonction s'affiche dans les rapports. Le formulaire « Ajouter un membre » demande aussi la fonction.
- **Dossier de diagnostic, onglet Identification** : « Conseiller signataire du rapport » se choisit dans une liste (propriétaire, conseillers, responsable portefeuille). Par défaut, c'est la personne connectée. Il est enregistré avec le diagnostic.
- **Rapports** (aperçu, impression, PDF, Word, PowerPoint) : la page de garde indique « Conseiller : nom, fonction », et le bloc des signatures donne le nom et la fonction du conseiller, puis le promoteur ou le responsable de l'entité.
- Le rapport et le PowerPoint citent la masterclass de chaque action du PDI entre parenthèses.
- **À faire une fois** : Équipe › ligne du propriétaire (ou ligne du membre concerné) : nom « Elhadji Mamadou Moustapha », fonction « Conseiller en gestion d'entreprise (CADE) ».

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js` (et ce `LISEZMOI.md`). Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.20.

## Grille validée par le CADE, connexion avec toute adresse e-mail (version 1.21)

### Décisions de la fiche de validation appliquées

- **Questions** : les 13 questions nouvelles ou modifiées sont validées. Pour éviter les répétitions :
  - **S2 « Programmation des activités » est fusionnée dans S1**, qui devient « Plan d'action annuel et calendrier ». La grille compte désormais **55 questions** (54 pour une entreprise, la question O6 étant réservée aux GIE et coopératives).
  - **O1** porte seulement sur la vision et les objectifs ; le plan d'affaires relève de S5 (projet de développement) et de A5 (dossier de financement).
  - **S3** devient « Suivi des objectifs et tableau de bord », et **F6** « Budget prévisionnel ». Les deux questions ne se recoupent plus.
  - **S4** porte seulement sur les risques et les opportunités ; le projet relève de S5.
  - **O7** ne parle plus de l'approbation des comptes, déjà notée en J3.
- **Ordre des questions** :
  - Stratégie : vision (O1), risques et opportunités (S4), projet (S5), plan annuel (S1), suivi (S3).
  - Numérique : équipement (N1), maîtrise (N5), outils de gestion (F8), présence en ligne (N2), vente et paiement (N3), sauvegarde (N4).
  - Les codes ne changent pas : les diagnostics déjà enregistrés restent lisibles.
- **Wolof** :
  - chaque question a maintenant son propre repère ;
  - les doublons rejetés sont réécrits : C6 et N2, et aussi S4 et S5, S3 et F6, C1 et C4, C7 et F1, J3, O6 et O7 ;
  - les 10 questions qui n'en avaient pas ont reçu un repère : O8, C2, P2, P7, P8, F2, A2, A3, A4, A7.
  - Une relecture par un locuteur reste conseillée.
- **Bibliothèque** : 6 actions sont reclassées dans la dimension des questions qu'elles corrigent :
  - L110 (autorisations), L123 (IPRES et CSS) et L124 (déclaration d'établissement) passent en Formalisation ;
  - L113 (séparer les caisses) et L114 (prix de revient) passent en Finance ;
  - L137 (caisse présentée et double signature) passe en Gestion.
  
  Une bibliothèque déjà enregistrée est mise à jour à la première ouverture par le propriétaire, sauf si sa dimension a été modifiée entre-temps.
- **Diagnostics existants** : l'ancienne réponse à S2 n'est plus comptée. Le score de l'axe Stratégie d'une entreprise déjà diagnostiquée peut donc varier un peu à l'affichage. Les rapports déjà imprimés ne changent pas.
- **Correctif** : pendant un nouveau diagnostic, le PDI actuel, qui sera remplacé, n'affiche plus le bouton « Valider le PDI ».

### Se connecter avec Hotmail, Outlook, Yahoo ou une adresse professionnelle

L'écran de connexion propose maintenant deux façons de se connecter :
- **Se connecter avec Google**, comme avant ;
- **Recevoir un lien de connexion par e-mail**, pour toute autre adresse. La personne saisit son adresse et reçoit un courrier. En ouvrant le lien sur le même appareil, elle est connectée, sans mot de passe.

Ce lien prouve que la personne reçoit bien les courriers de cette adresse. Les règles Firestore, qui exigent déjà une adresse vérifiée, n'ont donc pas à changer.

**À faire une fois dans la console Firebase**, avec le compte du projet :
1. Allez dans **Authentication › Méthode de connexion (Sign-in method) › Ajouter un fournisseur › E-mail/Mot de passe**.
2. Activez le fournisseur, puis l'option **Lien envoyé par e-mail (connexion sans mot de passe)**, et enregistrez.
3. Dans **Authentication › Paramètres › Domaines autorisés**, vérifiez que le domaine du site (…github.io) y figure. C'est déjà le cas si la connexion Google fonctionne.
4. *(Facultatif)* Dans **Authentication › Modèles › Validation de l'adresse e-mail / Lien de connexion**, mettez « Yokkute PME · CADE » comme nom d'expéditeur.

Ensuite, ajoutez la personne dans **Équipe** avec son adresse exacte (par exemple prenom.nom@hotmail.com ou prenom.nom@cciak.sn).

**Bon à savoir :**
- Le courrier arrive parfois dans les **courriers indésirables**.
- Le lien n'est valable qu'une fois et pour une durée limitée.
- Sur iPhone, si l'application est installée sur l'écran d'accueil, demandez le lien depuis Safari et ouvrez-le dans Safari.
- Sans cette étape dans Firebase, l'application affiche « La connexion par lien e-mail n'est pas encore activée dans Firebase ».

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js`, **`store.js` (nouveau dans cette livraison)** et ce `LISEZMOI.md`. Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.21.

## Rapports d'activités du CADE limités à la période choisie (version 1.22)

Dans **Activités CADE › Tableau de bord** et dans les rapports **PDF, Word et Excel**, un rapport mensuel, trimestriel ou semestriel ne montre plus que sa période.

- **Tableau « Recettes propres par mois »** : seulement les mois de la période (3 pour un trimestre), avec une ligne « Total de la période ». Le rapport annuel montre toujours toute l'année.
- **Graphique des recettes par mois** : seulement les mois de la période.
- **Courbe cumulée** : le cumul part du début de la période et se compare à la cible de la période.
- **Rappel du cumul de l'année**, séparé et annoncé comme tel. Par exemple : « recettes propres encaissées du 1er mars au 30 septembre : … FCFA, soit … % de la cible annuelle ». Ce chiffre n'entre pas dans les résultats de la période. Il n'apparaît ni dans le rapport annuel, ni pour une période antérieure au début de la gestion par le CADE.
- **Cibles des recettes** (cartes, Plateforme électronique, prestations, total) : la cible annuelle est répartie sur les mois gérés par le CADE (à partir du 1er mars en 2026). Le 1er trimestre 2026, qui ne compte que mars, vise donc 1/10 de la cible annuelle ; les trimestres suivants visent chacun 3/10. Le tableau de bord, la courbe et le rapport appliquent désormais la même règle.
- Les financements obtenus et les indicateurs de la fiche de poste restent répartis sur les 12 mois de l'année.
- **Sommes à recevoir** : le titre précise « à ce jour, toutes périodes ». Ce bloc montre toutes les créances en cours, pas seulement celles de la période.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js`, `store.js`, **`cade.js` (nouveau dans cette livraison)** et ce `LISEZMOI.md`. Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.22.

## Nombre d'adhésions de la période (version 1.23)

Dans **Activités CADE**, le nombre d'adhésions suit la période choisie : mois, trimestre, semestre ou année.

- **Tableau de bord** : une carte « Adhésions de la période » donne le total, les nouvelles adhésions, les renouvellements et les adhésions gratuites, avec le taux par rapport aux cartes visées et le détail par catégorie et par mois.
- **Rapport de synthèse (sans annexes)** : une section « Adhésions de la période » donne seulement les nombres :
  - nouvelles adhésions, renouvellements, total, dont gratuites ;
  - cartes visées et taux de réalisation ;
  - répartition par catégorie, et par mois pour un trimestre, un semestre ou une année ;
  - pour mémoire, le nombre de cartes encaissées par la caisse du CADE.
- **Rapport complet (avec annexes)** : la même section, plus l'annexe « Liste des adhésions de la période (n) ». La liste est numérotée et triée par date. Les adhésions annulées sont listées à part et ne sont pas comptées.
- **Excel** : une feuille « Adhesions » (récapitulatif) dans les deux cas, et une feuille « Liste adhesions » dans le rapport complet.

**Comment c'est compté** :
- Les adhésions viennent de la **base des adhérents** : liste CCIAK importée, cartes vendues dans l'application, journal des recettes. Les adhésions annulées sont exclues.
- La cible est le nombre de cartes du plan annuel, ramené aux mois de la période.
- Les cartes encaissées par la caisse du CADE relèvent des recettes. Leur nombre peut différer : cartes gratuites, cartes payées à la CCIAK avant le début de la gestion par le CADE, montants à recevoir.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js`, `store.js`, `cade.js` et ce `LISEZMOI.md`. Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.23. Depuis la v1.22, seuls `cade.js` et `sw.js` ont changé.

## Renouvellements, programme Nataal Sine Saloum et promoteurs (version 1.24)

### Renouvellements dans les adhésions de la période

Jusqu'à la v1.23, la carte « Adhésions de la période » affichait 0 renouvellement. La cause : les renouvellements ne figurent que dans le **journal des recettes**. La liste CCIAK ne contient que des matricules de l'année, donc des nouvelles adhésions.

- Les lignes « Renouvellement » encaissées du journal sont maintenant comptées dans les adhésions de la période (tableau de bord, rapports, Excel). Elles n'entrent pas dans la base des adhérents.
- Quand la CCIAK réenregistre une entreprise qui renouvelle (nouveau matricule de l'année), la ligne de la liste CCIAK est classée en renouvellement, sans double compte. Le rapprochement se fait par le matricule ou, à défaut de matricule dans le journal, par le nom.
- Sur les fichiers 2026 : 30 renouvellements sur l'année, dont 3 en novembre et 9 au 4e trimestre.

### Deux imports, deux rôles

- **Liste CCIAK** → onglet **Base des adhérents** (nom inchangé). C'est la base de sélection des entreprises à accompagner : cochez-les puis « Inscrire la sélection » pour les intégrer au programme.
- **Journal des recettes** → contrôle et suivi des recettes du CADE. Il n'ajoute aucune entreprise à la base. Les adhésions encaissées en caisse mais absentes de la liste CCIAK sont signalées « à rapprocher » : elles ne sont pas comptées dans les adhésions.

### Programme Nataal Sine Saloum

Les adhésions gratuites sont présentées comme « entreprises appartenant au programme Nataal Sine Saloum (NSS) », avec les noms des coachs. Cette mention apparaît :
- au tableau de bord ;
- dans la Base des adhérents : une étiquette « NSS » et un filtre « Programme NSS (gratuites) » ;
- dans les rapports et l'Excel.

Le nom du programme et les coachs se règlent dans le plan annuel. Les noms des coachs doivent rester écrits comme dans la liste CCIAK, car ils servent à reconnaître les entreprises du programme.

### Annexe des rapports complets

La liste des adhésions de la période a les colonnes suivantes : N°, date, raison sociale, **promoteur**, matricule, catégorie, nature, gratuité (NSS) et montant. Pour un renouvellement repris du journal, le nom du client du journal est placé dans la colonne Promoteur. Dans le PDF, les tableaux larges sont mis en page plus serrés.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js`, `store.js`, `cade.js` et ce `LISEZMOI.md`. Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.24. Depuis la v1.23, seuls `cade.js`, `export.js` et `sw.js` ont changé.

## Prévision financière répartie et import des activités non saisies (version 1.25)

### Plan annuel : prévision financière et répartition

Le plan annuel commence par une section « Prévision financière et répartition entre les sources de recettes ».

- **Ce que vous saisissez** : la prévision financière du CADE (par exemple 5 000 000 FCFA) et la part de chaque source : Plateforme électronique, cartes d'adhésion, prestations du CADE. Les parts doivent faire 100 %, sinon le plan ne s'enregistre pas.
- **Ce que le tableau affiche** pour chaque source : l'enveloppe, le montant visé par le détail, l'écart et le réalisé de l'année précédente.
- **Bouton « Répartir les nombres visés selon les réalisations »** : pour chaque source, l'enveloppe est partagée entre ses prestations au prorata de ce que chacune a rapporté l'année précédente (2026 pour le plan 2027), puis divisée par le tarif. Le résultat est le nombre visé : commandes PE, cartes, dossiers.
  - Une prestation qui n'a rien rapporté l'année précédente (FRA, dossier de crédit…) garde le nombre saisi. Le reste de l'enveloppe va aux autres prestations.
  - Tous les nombres restent modifiables avant d'enregistrer.
- **Prestations du CADE** : elles ont maintenant leur propre liste, comme la PE, avec un tarif et un nombre visé pour chaque prestation : business plan, dossier de crédit, agrément local, dossier d'agrément FRA, appui à la formalisation, conseil au forfait, formation payante. Les tarifs proposés sont des exemples, à remplacer par les vôtres.
- **Tableau de bord** : le bloc « Prestations de service du CADE » donne, pour la période choisie, le nombre et le montant visés de chaque prestation, ainsi que le taux.
- **Plans déjà enregistrés** (2026) : ils sont conservés tels quels. L'ancien montant global des prestations apparaît comme une ligne unique.
- **Cartes visées** : il s'agit des cartes payantes. Les adhésions gratuites du programme partenaire s'y ajoutent, sans recette.

### Journal des activités : import des actions menées mais non saisies

Dans Activités CADE › Journal des activités, deux boutons sont ajoutés : **« Télécharger le modèle Excel »** et **« Importer des activités »**.

- **Le modèle** (`Modele_Journal_des_activites_CADE.xlsx`, aussi joint à cette livraison) contient trois feuilles :
  - « Mode d'emploi » ;
  - « Activités » : une ligne par action. Colonnes : date, axe, type d'action, entreprise, matricule, participants (dont femmes, personnes handicapées, migrants de retour), institution et montants, observation ;
  - « Types d'actions » : tous les types, avec l'indicateur du plan qu'ils alimentent.
- **Avant d'enregistrer**, un aperçu affiche :
  - le nombre d'activités par type et l'indicateur concerné ;
  - la répartition par mois ;
  - les lignes refusées, avec leur numéro et la raison : date illisible ou dans le futur, type inconnu, entreprise manquante pour les axes A2, A3, A6 et A7, plus de femmes que de participants ;
  - les doublons : une ligne déjà enregistrée n'est pas reprise.
- **Les activités importées** comptent dans les indicateurs et les rapports de leur mois. Elles sont marquées « importé » dans le journal.
- **Les recettes** restent suivies par le journal des recettes : le modèle n'a pas de colonne « Montant encaissé ». Un business plan déjà inscrit au journal des recettes est déjà compté dans l'indicateur I05 : ne le reprenez pas dans le modèle.
- **Annuler un import** : le bloc « Imports Excel d'activités » permet de supprimer en une fois toutes les activités d'un fichier. La personne qui a fait l'import peut le faire pendant 7 jours ; le propriétaire et le responsable portefeuille, sans limite.

Fichiers à remplacer : `referentiel.js`, `excel.js`, `app.js`, `app.css`, `export.js`, `sw.js`, `store.js`, `cade.js` et ce `LISEZMOI.md`. Ce dossier est **complet** : il suffit à passer de la version 1.15 (ou suivantes) à la version 1.25. Depuis la v1.24, seuls `cade.js` et `sw.js` ont changé. Le fichier `Modele_Journal_des_activites_CADE.xlsx` n'est pas à déployer : il est fourni pour l'équipe.

## Le tableau de bord suit la prévision du plan annuel (version 1.26)

- **Objectifs financiers** : une fois la prévision et les parts enregistrées dans le plan annuel, le tableau de bord, les onglets de recettes et les rapports prennent pour objectif de chaque source la prévision × sa part. Par exemple, avec 4 000 000 FCFA et 45 % pour la PE, l'objectif PE est de 1 800 000 FCFA. Pour un mois, un trimestre ou un semestre, cet objectif est réparti sur les mois gérés par le CADE (à partir du 1er mars en 2026).
- **Répartition automatique** : quand vous changez la prévision ou une part et que les parts font 100 %, les nombres visés de chaque prestation sont recalculés tout de suite. Ils restent modifiables. Enregistrez ensuite le plan.
- **Ancien plan avec un montant global des prestations** : cette ligne prend toute l'enveloppe des prestations.
- Le tableau de bord rappelle la prévision de l'année sous le taux global.

Depuis la v1.25, seuls `cade.js` et `sw.js` ont changé. Le dossier reste complet (de la v1.15 à la v1.26).

## Synthèse visuelle du tableau de bord (version 1.27)

Dans Activités CADE › Tableau de bord, une synthèse interactive s'affiche en tête de l'écran. Le détail de la période reste en dessous, inchangé.

- **Filtres** : période, année, commune, secteur, forme juridique, coach et programme. Sur ordinateur, ils restent visibles quand on descend dans la page. Sur téléphone, le bouton « Filtres » les affiche.
- **Six chiffres clés** : recettes encaissées, adhésions, entreprises suivies, activités saisies, participants formés, financements obtenus. Sans filtre, le taux compare à la cible du plan annuel. Avec un filtre, il donne la part du total de la période, car le plan n'a pas de cible par commune ou par coach.
- **Recettes, Adhésions, Activités** : trois boutons changent ce que montrent les graphiques (par mois, par source ou programme, par commune, secteur, coach et forme juridique).
- **Graphiques cliquables** : un clic sur un mois, une commune ou une source filtre tout l'écran ; un second clic retire le filtre. Plusieurs filtres se combinent. Le chiffre exact s'affiche au survol. Pour une période d'un mois, le graphique passe à la semaine.
- **Voir le détail de la sélection** : affiche les lignes qui composent les chiffres (100 au plus).
- **« Non rattaché »** : recettes dont le client n'est pas retrouvé dans la base des adhérents, ni par son matricule, ni par un nom unique. Elles restent dans les totaux. Inscrire le matricule dans le journal des recettes, puis réimporter, les rattache.
- **Rapports PDF, Word et Excel** : inchangés. Ils portent toujours sur toute la période, sans les filtres de la synthèse.

Depuis la v1.26, `cade.js`, `app.css` et `sw.js` ont changé. Le dossier reste complet (de la v1.15 à la v1.27).

## Synthèse visuelle : téléchargement et rapports (version 1.27.1)

- **Un graphique** : le bouton « Image », en haut à droite de chaque graphique, le télécharge en PNG haute résolution, prêt à coller dans Word ou PowerPoint. L'image porte la période et les filtres actifs.
- **Toute la synthèse** : « Télécharger toute la synthèse (image) », sous les graphiques, donne une seule image avec les six chiffres clés et les six graphiques de la vue affichée.
- **Rapports PDF et Word** : un choix « Synthèse visuelle » s'ajoute à côté de « Contenu » :
  - « Inclure (toute la période) », choix par défaut : une page par vue (recettes, adhésions, activités), sans filtre ;
  - « Inclure la vue affichée, avec ses filtres » : une seule page, avec les filtres écrits dessus. Le reste du rapport porte toujours sur toute la période ;
  - « Ne pas inclure ».
- **Détail de la sélection** : « Exporter en Excel » donne toutes les lignes, et pas seulement les 100 affichées.
- Les images ont toujours un fond blanc, même avec un thème sombre. Le rapport Excel ne contient pas d'images.

Depuis la v1.27, seuls `cade.js`, `app.css` et `sw.js` ont changé. Le dossier reste complet (de la v1.15 à la v1.27.1).

## Page de garde, carte des communes et nouvel accueil (version 1.28)

- **Page de garde CCIAK / CADE** : les rapports du CADE et le rapport d'activités d'accompagnement (PDF et Word) s'ouvrent sur une page de garde avec les deux logos, le type de rapport, la période, l'auteur et la date. Le rapport de diagnostic prend la même couverture. Pour les rapports du CADE, la case « Page de garde » permet de la retirer ; l'export Excel reçoit une feuille « Page de garde » (texte seul).
- **Carte des communes** (Activités CADE et accueil) : une bulle par commune, de surface proportionnelle aux recettes, adhésions, activités ou entreprises. Un clic filtre l'écran. Elle est dessinée dans l'application et marche hors connexion. Une page « Carte des communes » s'ajoute aux rapports avec la synthèse visuelle.
  - Positions : OpenStreetMap. Les limites administratives ne sont pas tracées.
  - Une commune inconnue est citée sous la carte (« Hors carte »). Pour l'ajouter : liste `COM28` de `cade.js`, avec son nom, sa latitude et sa longitude.
- **Accueil** : même présentation que le tableau de bord du CADE (filtres, six chiffres clés, carte, graphiques cliquables, téléchargement en image). Le détail du portefeuille, en dessous, suit les filtres.

Depuis la v1.27.1 : `cade.js`, `app.js`, `export.js`, `app.css` et `sw.js` ont changé. Le dossier reste complet (de la v1.15 à la v1.28).
