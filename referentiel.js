/* Yokkute PME — référentiels : modules, dimensions, questions, bibliothèque par défaut, règles de calcul.
   Ce fichier ne dépend d'aucune donnée enregistrée : il peut être relu et corrigé sans risque. */
"use strict";
var TODAY = new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
var MOD = {
  M1:"TAXAWU PME — Module 1 : Fondamentaux de la gestion d'entreprise",
  M2:"TAXAWU PME — Module 2 : Planification stratégique",
  M3:"TAXAWU PME — Module 3 : Marketing et vente",
  M4:"TAXAWU PME — Module 4 : Gestion financière et accès au financement",
  M5:"TAXAWU PME — Module 5 : Leadership et gestion des ressources humaines",
  M6:"TAXAWU PME — Module 6 : Formalisation et environnement réglementaire",
  U0:"FVE — Séance d'introduction : les avantages de la formalisation",
  U1:"FVE — Unité 1 : Enregistrement de l'entreprise",
  U2:"FVE — Unité 2 : Comptabilité",
  U3:"FVE — Unité 3 : Enregistrement fiscal",
  U4:"FVE — Unité 4 : Couverture sociale",
  U5:"FVE — Unité 5 : Enregistrement à l'inspection du travail",
  U6:"FVE — Unité 6 : Exigences spécifiques",
  CI:"Coaching individuel (sans module de formation)"
};
function recoText(code){
  if(!code || code==="CI") return "Accompagnement individuel par le conseiller, sans module de formation.";
  if(code.charAt(0)==="U") return "Besoin d'une formation : « "+MOD[code]+" ».";
  return "Doit suivre la formation : « "+MOD[code]+" ».";
}
var SEGLAB = {A:"Structuration", B:"Consolidation", C:"Croissance"};
var STATUTS = ["Non engagé","En cours","Obtenu","Non applicable"];
var VOLETS = [
  {nom:"Enregistrement de l'entreprise", u:"U1", preuve:"NINEA ; RCCM ou statuts (GIE, coopérative, société) ; forme juridique adaptée", bloq:true},
  {nom:"Comptabilité", u:"U2", preuve:"Registre des recettes et des dépenses, ou comptabilité SYSCOHADA selon le régime"},
  {nom:"Enregistrement fiscal", u:"U3", preuve:"Immatriculation au centre des services fiscaux, régime identifié (CGU ou réel), déclarations à jour", oblig:true},
  {nom:"Couverture sociale", u:"U4", preuve:"Immatriculation à l'IPRES et à la CSS, employés déclarés"},
  {nom:"Inspection du travail", u:"U5", preuve:"Déclaration d'établissement, contrats écrits, registre de l'employeur"},
  {nom:"Exigences spécifiques", u:"U6", preuve:"FRA, licence de transport, agrément ou norme selon l'activité"}
];
var FREINS = ["Méconnaissance des avantages de la formalisation","Peur des contraintes et des lourdeurs administratives","Formalisation perçue comme une surveillance de l'État","Coût des démarches jugé trop élevé","Manque de réassurance et d'accompagnement"];
var ATT = {saison:"Forte saisonnalité des ventes (campagne, Tabaski, Magal, rentrée)", dependance:"Forte dépendance au promoteur", credit:"Ventes à crédit non suivies"};

var DIMS = [
 {court:"Vision", nom:"Vision stratégique et planification", mods:["M2"],
  but:"Le promoteur sait-il où il veut conduire son entreprise et a-t-il un plan pour y arriver ?",
  q:[["Pourquoi avez-vous créé cette entreprise, et qu'est-ce qui a changé depuis ?","Lan moo tax nga sos liggéey bii ? Lan moo soppiku ba léegi ?"],
     ["Où voyez-vous votre entreprise dans trois ans ?","Fan nga bëgg sa liggéey nekk ci ñetti at ?"],
     ["Quels sont vos projets pour les douze prochains mois, et combien coûtent-ils ?","Lan nga bëgg def ci at mii di ñëw ? Ñaata lay jar ?"]],
  c:{A:["Sait dire ce qu'il vise dans un an","Connaît ses principaux concurrents"],
     B:["Objectifs SMART écrits","Analyse SWOT réalisée","Plan d'action annuel"],
     C:["Plan d'affaires chiffré","Projet d'investissement appuyé sur des devis"]},
  g:["Aucune vision, survie au jour le jour","Souhaits généraux sans chiffrage","Objectif clair à 1-2 ans, non écrit","Objectifs SMART et plan d'action écrits","Plan d'affaires chiffré, projet financé en partie"]},
 {court:"Marketing", nom:"Marketing, commercialisation et accès aux marchés", mods:["M3"],
  but:"L'entreprise connaît-elle ses clients, ses prix, et sait-elle aller chercher de nouveaux marchés ?",
  q:[["Qui sont vos clients principaux, et d'où viennent-ils ?","Ñan ñooy sa kiliyaan yu mag yi ? Fan lañu jóge ?"],
     ["Comment fixez-vous vos prix ? Connaissez-vous votre marge ?","Naka ngay taxawal sa njëg ? Xam nga li ngay gañe ?"],
     ["Vendez-vous à crédit ? Combien vous doit-on aujourd'hui ?","Ndax danga jaay ci bor ? Ñaata lañu la ameel tey ?"]],
  c:{A:["Connaît ses clients réguliers","Prix connus de tous les vendeurs"],
     B:["Client cible défini (fiche persona)","Catalogue WhatsApp Business ou équivalent","Créances clients notées par écrit"],
     C:["Distributeurs ou clients institutionnels","Marque, emballage ou étiquetage propres","A déjà répondu à un appel d'offres"]},
  g:["Ventes au hasard, prix copiés, crédits non notés","Clients connus de mémoire, prix sans calcul","Clients identifiés, prix connus, créances notées","Client cible, catalogue, promotion régulière","Distributeurs ou institutions, marque reconnue"]},
 {court:"Production", nom:"Production, approvisionnement et qualité", mods:["M1","U6"],
  but:"L'outil de production, le stock et l'approvisionnement sont-ils maîtrisés, et l'activité respecte-t-elle ses exigences sanitaires ?",
  q:[["Comment se déroule la production, du début à la fin ?","Naka ngay liggéeye, dale ko ci ndoorte ba ci mujj ?"],
     ["Vos équipements sont-ils en bon état et suffisants ?","Ndax sa jumtukaay yi baax nañu te doy nañu ?"],
     ["Quelles pertes subissez-vous (produits abîmés, invendus) ?","Ndax am na lu la yàqu walla lu des te jaayul ?"]],
  c:{A:["Stock rangé","Fournisseurs réguliers identifiés","Règles d'hygiène de base appliquées"],
     B:["Stock de sécurité calculé","Pertes mesurées","Produits conditionnés"],
     C:["FRA ou autorisation sectorielle obtenue","Démarche qualité ou norme engagée","Production planifiée"]},
  g:["Outil inadapté, ruptures, pertes importantes","Production irrégulière, stock non compté","Stock rangé, fournisseurs fiables, hygiène correcte","Stock de sécurité, pertes mesurées, conditionnement","Autorisations obtenues, production planifiée"]},
 {court:"Gestion", nom:"Gestion administrative et organisationnelle", mods:["M1","U2"],
  but:"L'entreprise note-t-elle ses mouvements d'argent, sépare-t-elle sa caisse du ménage et connaît-elle ses prix de revient ?",
  q:[["Notez-vous chaque jour vos entrées et sorties d'argent ?","Ndax danga bind bés bu nekk xaalis bu dugg ak bu génn ?"],
     ["L'argent de l'entreprise est-il séparé de celui de la famille ?","Ndax xaalisu liggéey bi ak xaalisu kër gi dañoo tàqalikoo ?"],
     ["Savez-vous combien vous coûte chaque produit que vous vendez ?","Xam nga ñaata la lu nekk lay jar balaa ngay jaay ?"]],
  c:{A:["Journal de caisse tenu chaque jour","Caisse de l'entreprise séparée de celle du ménage","Prix de revient d'au moins un produit"],
     B:["Prix de revient de tous les produits","Inventaire régulier","Salaire fixe du promoteur"],
     C:["Comptabilité conforme au régime (SYSCOHADA)","Pièces justificatives classées"]},
  bloq:{A:[0,1]},
  g:["Aucun écrit, caisses confondues","Notes irrégulières, pas de séparation","Journal tenu, caisse séparée, un prix de revient","Tous les prix de revient, inventaires, salaire fixe","Comptabilité conforme, pièces classées"]},
 {court:"Finance", nom:"Gestion financière et accès au financement", mods:["M4"],
  but:"L'entreprise connaît-elle son résultat, anticipe-t-elle sa trésorerie et peut-elle présenter un dossier de financement ?",
  q:[["Quel est votre chiffre d'affaires actuel : combien vendez-vous en moyenne par mois, et sur les 12 derniers mois ?","Ñaata ngay jaay ci weer ci diggante bi ? Te ñaata nga jaay ci fukki weer ak ñaar yi weesu ?"],
     ["Combien dépensez-vous par mois pour faire tourner l'activité, et combien vous reste-t-il ?","Ñaata ngay dépense ci weer ngir liggéey bi dox ? Ñaata lay des ?"],
     ["Avez-vous déjà obtenu un crédit ? L'avez-vous remboursé à temps ?","Ndax jot nga leb ba noppi ? Ndax fey nga ko ci jamono ?"],
     ["De quel financement auriez-vous besoin, et pour quoi faire ?","Ñaata xaalis ngay soxla, te ngir def lan ?"]],
  fin:true,
  c:{A:["Épargne régulière","Compte IMF ou bancaire au nom de l'entreprise"],
     B:["Compte de résultat simple établi","Plan de trésorerie sur 6 mois","Crédit remboursé sans incident"],
     C:["États financiers annuels","Plan de financement de l'investissement","Relation suivie avec une banque"]},
  g:["Aucun compte, aucune épargne, résultat inconnu","Tontine ou compte personnel seulement","Compte de l'entreprise, épargne, crédit IMF remboursé","Compte de résultat et trésorerie suivis, besoin chiffré","États financiers, dossier bancable prêt"]},
 {court:"RH", nom:"Leadership, ressources humaines et gouvernance", mods:["M5","U4","U5"],
  but:"L'entreprise peut-elle fonctionner sans la présence permanente du promoteur, et ses employés sont-ils en règle ?",
  q:[["Combien de personnes travaillent ici, et avec quel statut ?","Ñaata nit ñoo fi liggéey ? Naka lañu fi nekke ?"],
     ["Si vous vous absentez une semaine, l'entreprise continue-t-elle ?","Su nga demee ayu-bés, ndax liggéey bi dina dox ?"],
     ["Comment vos employés sont-ils payés, et à quelle régularité ?","Naka ngay fey say liggéeykat, te ban jamono ?"]],
  c:{A:["Tâches réparties","Un remplaçant identifié en cas d'absence"],
     B:["Fiches de poste","Contrats de travail écrits","Délégation effective de tâches"],
     C:["Encadrement intermédiaire","Organes de gouvernance qui fonctionnent (AG, réunions, PV)","Plan de formation du personnel"]},
  g:["Le promoteur fait tout seul","Tâches floues, dépendance totale au promoteur","Tâches réparties, remplaçant possible","Fiches de poste, contrats, délégation","Encadrement intermédiaire, gouvernance en place"]},
 {court:"Formalisation", nom:"Formalisation juridique et conformité réglementaire", mods:["M6","U1","U2","U3","U4","U5","U6"], volets:true,
  but:"L'entreprise existe-t-elle légalement sur les six volets du module FVE, et qu'est-ce qui freine sa formalisation ?",
  q:[["Votre entreprise est-elle enregistrée ? Avez-vous un NINEA, un RCCM ?","Ndax sa liggéey bi bindu na ? Am nga NINEA ak RCCM ?"],
     ["Si non, qu'est-ce qui vous a retenu jusqu'ici ?","Su bindoowul, lu la ko tee ba léegi ?"],
     ["Payez-vous la CGU ou un autre impôt ? Vos employés sont-ils déclarés ?","Ndax danga fey CGU walla beneen galag ? Ndax say liggéeykat bindu nañu ?"]],
  g:["Informelle, réticente","Informelle mais disposée, démarches à engager","NINEA et RCCM obtenus, fiscalité à régulariser","Enregistrée, à jour, autorisations obtenues","Pleinement conforme sur les six volets"]},
 {court:"Numérique", nom:"Digitalisation et outils numériques", mods:["M1","M3"],
  but:"L'entreprise utilise-t-elle des outils numériques simples pour vendre, encaisser et gérer ?",
  q:[["Utilisez-vous un smartphone pour votre activité ? Pour quoi faire ?","Ndax danga jëfandikoo sa portaabal ci sa liggéey ? Ngir def lan ?"],
     ["Vos clients peuvent-ils payer par Wave ou Orange Money ?","Ndax sa kiliyaan yi mën nañu la fey ci Wave walla Orange Money ?"],
     ["Montrez-vous vos produits sur WhatsApp ou Facebook ?","Ndax danga wone say marsandiis ci WhatsApp walla Facebook ?"]],
  c:{A:["Paiement mobile sur un numéro réservé à l'entreprise"],
     B:["Catalogue en ligne avec photos et prix","Ventes suivies sur tableur ou application"],
     C:["Logiciel de gestion","Vente en ligne"]},
  g:["Appels seulement, paiements en espèces","Paiement mobile sur numéro personnel","Numéro dédié, catalogue en ligne","Ventes suivies sur tableur, promotion régulière","Logiciel de gestion, vente en ligne"]}
];
var IDX_GESTION = 3, IDX_FORMAL = 6;
/* Formulaire de réponses : type par question (choix, multi, texte, nombre, info) ; lie = repères cochés automatiquement par une réponse */
var QFORM = {
 "0-0":{type:"texte"}, "0-1":{type:"texte"},
 "0-2":{type:"choix", opts:["Projet chiffré avec devis","Projet identifié sans chiffrage","Pas de projet précis"], lie:{0:["C1"]}},
 "1-0":{type:"multi", opts:["Ménages","Revendeurs","Institutions","Entreprises","Clients hors de la commune"], lie:{0:["A0"],1:["A0"],2:["C0"],3:["A0"]}},
 "1-1":{type:"choix", opts:["Prix calculé à partir du coût","Prix copié sur le marché","Au cas par cas"]},
 "1-2":{type:"choix", opts:["Ne vend pas à crédit","Crédits notés par écrit","Crédits non notés"], lie:{1:["B2"]}},
 "2-0":{type:"texte"},
 "2-1":{type:"choix", opts:["En bon état et suffisants","Vieillissants ou insuffisants","En panne ou absents"]},
 "2-2":{type:"choix", opts:["Pertes faibles et mesurées","Pertes importantes non mesurées","Ne sait pas"], lie:{0:["B1"]}},
 "3-0":{type:"choix", opts:["Oui, chaque jour","De temps en temps","Non"], lie:{0:["A0"]}},
 "3-1":{type:"choix", opts:["Oui, caisse séparée","En partie","Non, caisse commune avec le ménage"], lie:{0:["A1"]}},
 "3-2":{type:"choix", opts:["Oui, pour tous les produits","Pour certains produits","Non"], lie:{0:["A2","B0"],1:["A2"]}},
 "4-0":{type:"info", msg:"Réponse à saisir dans les chiffres clés ci-dessous."},
 "4-1":{type:"info", msg:"Réponse à saisir dans les chiffres clés ci-dessous."},
 "4-2":{type:"choix", opts:["Crédit remboursé à temps","Crédit en cours sans incident","Retard ou impayé","Jamais de crédit"], lie:{0:["B2"]}},
 "4-3":{type:"texte"},
 "5-0":{type:"multi", opts:["Salariés","Membres de la famille","Apprentis","Journaliers"]},
 "5-1":{type:"choix", opts:["Oui, quelqu'un peut me remplacer","Seulement quelques jours","Non, tout s'arrête"], lie:{0:["A1"]}},
 "5-2":{type:"choix", opts:["Salaire fixe chaque mois","À la tâche","Irrégulier ou en nature"]},
 "6-0":{type:"choix", opts:["NINEA et RCCM","NINEA seulement","Aucun"]},
 "6-1":{type:"texte"},
 "6-2":{type:"choix", opts:["Impôts (CGU) payés et employés déclarés","Impôts payés, employés non déclarés","Rien de déclaré"]},
 "7-0":{type:"multi", opts:["Appels seulement","WhatsApp","Paiement mobile","Réseaux sociaux","Tableur ou application"]},
 "7-1":{type:"choix", opts:["Oui, sur un numéro réservé à l'entreprise","Oui, sur mon numéro personnel","Non"], lie:{0:["A0"]}},
 "7-2":{type:"choix", opts:["Oui, régulièrement","De temps en temps","Non"], lie:{0:["B0"]}}
};
function qForm(st,k){ return QFORM[st+"-"+k] || {type:"texte"}; }
function repText(r, qf){ if(!r) return ""; var v=r.v; if(qf.type==="choix" && v!=null && v!=="") v=qf.opts[v]; if(qf.type==="multi" && v) v=v.map(function(i){return qf.opts[i];}).join(", "); return [v,r.p].filter(Boolean).join(" — "); }
function applyLie(d, st, k, idxs){
  var qf=qForm(st,k); if(!qf.lie || DIMS[st].volets) return;
  d.checks[st]=d.checks[st]||{};
  idxs.forEach(function(i){ (qf.lie[i]||[]).forEach(function(ck){ d.checks[st][ck]=true; }); });
}


/* Bibliothèque d'actions (modifiable). t = déclencheur : n (note max), v (volet FVE non obtenu), frein, att (point d'attention) */
var uid = 100;
function L(dim,segs,t,module,action,livrable,modalite,partenaire,mois,type,nature,outil){ return {id:"L"+(++uid),dim:dim,segs:segs,t:t,module:module,action:action,livrable:livrable,modalite:modalite,partenaire:partenaire,mois:mois,type:type,nature:nature,outil:outil||"",actif:true}; }
var LIB = [
 L(0,["A"],{n:2},"M2","Formuler avec le conseiller un objectif simple et chiffré à 12 mois","Objectif écrit et affiché dans l'entreprise","Coaching sur site","CADE",3,"essentiel","coaching",""),
 L(0,["B","C"],{n:3},"M2","Remplir la grille SWOT de l'entreprise et fixer 3 objectifs SMART avec un plan d'action","SWOT et tableau SMART remplis","Formation collective + coaching","CADE",4,"essentiel","modele","Grille SWOT et tableau des objectifs SMART (modèles TAXAWU M2)"),
 L(0,["C"],{n:4},"M2","Actualiser le plan d'affaires et chiffrer le projet d'investissement","Plan d'affaires chiffré, devis joints","Coaching conseil","CADE, expert financier",3,"essentiel","modele","Canevas de plan d'affaires CADE"),
 L(1,["A"],{n:2},"M3","Lister les clients réguliers et afficher les prix","Liste de clients et prix affichés","Coaching sur site","CADE",2,"rapide","outil","Fichier clients simple (cahier ou répertoire)"),
 L(1,["A","B"],{n:3},"M3","Définir le client cible et ouvrir un catalogue WhatsApp Business","Fiche client cible remplie, catalogue en ligne","Formation collective","CADE",4,"essentiel","modele","Fiche client cible (persona) et formule de positionnement (modèles TAXAWU M3)"),
 L(1,["A","B","C"],{att:"credit"},"M3","Noter toutes les ventes à crédit et organiser le recouvrement","Cahier des créances à jour","Coaching sur site","CADE",3,"rapide","outil","Cahier des créances clients"),
 L(1,["C"],{n:4},"M3","Obtenir le référencement chez deux distributeurs hors région","2 contrats de référencement","Rendez-vous acheteurs","CADE, ASEPEX",9,"essentiel","relation",""),
 L(2,["A"],{n:2},"M1","Mettre en place la fiche de stock, compter le stock chaque semaine et identifier deux fournisseurs fiables","Fiche de stock à jour","Coaching sur site","CADE",3,"rapide","outil","Fiche de stock (modèle TAXAWU M1)"),
 L(2,["B"],{n:3},"M1","Calculer le stock de sécurité et mesurer les pertes","Calcul du stock de sécurité rempli","Formation collective","CADE",6,"complementaire","modele","Calcul du stock de sécurité (modèle TAXAWU M1)"),
 L(2,["A","B","C"],{v:5},"U6","Identifier et constituer le dossier d'autorisation exigé pour l'activité (FRA, licence, agrément)","Dossier d'autorisation déposé","Formation FVE + accompagnement","ADEPME, service régional du commerce, ITA",9,"essentiel","demarche","Liste des pièces de l'autorisation (FVE unité 6)"),
 L(2,["C"],{n:4},"CI","Engager une démarche qualité ou de normalisation","Dossier de certification ouvert","Accompagnement spécialisé","ASN, ITA",9,"complementaire","relation",""),
 L(3,["A","B"],{n:2},"M1","Installer le journal de caisse avec l'entreprise et le tenir chaque soir","Journal de caisse rempli 4 semaines de suite","Formation collective + coaching","CADE",2,"essentiel","outil","Journal de caisse (modèle TAXAWU M1)"),
 L(3,["A","B"],{n:2},"CI","Séparer la caisse de l'entreprise de celle du ménage (boîte dédiée ou compte mobile money)","Caisse séparée constatée, salaire du promoteur fixé","Coaching sur site","CADE",1,"rapide","outil","Caisse dédiée à l'entreprise"),
 L(3,["A","B"],{n:3},"M1","Calculer le prix de revient des produits principaux et ajuster les prix","Fiches de prix de revient remplies","Formation collective","CADE",3,"rapide","modele","Fiche de calcul du prix de revient (modèle TAXAWU M1)"),
 L(3,["B","C"],{n:3},"U2","Mettre en place le registre des recettes et des dépenses, ou une comptabilité SYSCOHADA selon le régime","Registre conforme ou comptabilité tenue","Formation FVE","ADEPME, centre de gestion agréé",9,"essentiel","outil","Registre des recettes et des dépenses (modèle FVE unité 2)"),
 L(4,["A"],{n:2},"M4","Ouvrir un compte IMF au nom de l'entreprise et épargner chaque mois","Compte ouvert, épargne mensuelle constatée","Éducation financière + mise en relation","IMF partenaire",4,"essentiel","relation",""),
 L(4,["B"],{n:3},"M4","Remplir le compte de résultat avec les chiffres des 3 derniers mois et établir un plan de trésorerie sur 6 mois","Compte de résultat et plan de trésorerie remplis","Formation collective","CADE",6,"essentiel","modele","Compte de résultat simplifié et plan de trésorerie sur 6 mois (modèles TAXAWU M4)"),
 L(4,["B"],{n:3},"M4","Monter et déposer un dossier de crédit avec la lettre de demande","Dossier de crédit déposé","Coaching dossier + mise en relation","IMF, banque, FONGIP, DER/FJ",9,"complementaire","relation","Lettre de demande de crédit (modèle TAXAWU M4)"),
 L(4,["C"],{n:4},"M4","Présenter le plan de financement à deux banques avec demande de garantie","Accord de financement","Mise en relation financière","Banques, BNDE, FONGIP",6,"essentiel","relation","Plan de financement de l'investissement"),
 L(4,["A","B","C"],{att:"saison"},"M4","Préparer un calendrier de trésorerie qui anticipe les mois creux et les pics","Calendrier de trésorerie saisonnier rempli","Coaching sur site","CADE",4,"complementaire","modele","Calendrier de trésorerie saisonnier"),
 L(5,["A","B"],{n:2,att:"dependance"},"M5","Répartir les tâches par écrit et désigner un remplaçant","Plan de délégation rempli","Coaching sur site","CADE",4,"essentiel","modele","Plan de délégation de 5 tâches (modèle TAXAWU M5)"),
 L(5,["B","C"],{n:3},"M5","Rédiger les fiches de poste et établir des contrats écrits","Fiches de poste et contrats signés","Formation collective","CADE",6,"complementaire","modele","Fiche de poste et contrat simple (modèles TAXAWU M5)"),
 L(5,["B","C"],{v:3},"U4","Immatriculer l'entreprise et déclarer les employés à l'IPRES et à la CSS","Immatriculations obtenues","Formation FVE + clinique d'entreprise","IPRES, CSS",9,"essentiel","demarche",""),
 L(5,["B","C"],{v:4},"U5","Faire la déclaration d'établissement et tenir le registre de l'employeur","Déclaration faite, registre tenu","Formation FVE","Inspection régionale du travail",9,"complementaire","demarche","Registre de l'employeur (FVE unité 5)"),
 L(6,["A","B","C"],{v:0},"U1","Choisir la forme juridique adaptée et obtenir NINEA et RCCM (ou statuts)","NINEA et RCCM obtenus","Formation FVE + journée de formalisation groupée","ADEPME, guichet de formalisation, greffe",6,"essentiel","demarche","Comparatif des formes juridiques et liste des pièces NINEA/RCCM (TAXAWU M6, FVE unité 1)"),
 L(6,["A","B","C"],{v:2},"U3","Identifier son régime fiscal, calculer sa CGU et se mettre à jour des déclarations","Fiche de calcul de la CGU remplie, quittance","Formation FVE","Centre des services fiscaux",9,"essentiel","modele","Fiche de calcul de la CGU (TAXAWU M6, FVE unité 3)"),
 L(6,["A","B"],{frein:true},"U0","Participer à une séance de sensibilisation sur les avantages de la formalisation","Participation et engagement de démarche signé","Séance collective","CADE, ADEPME",1,"rapide","formation",""),
 L(6,["B","C"],{n:3},"M6","Faire le bilan de conformité de l'entreprise et planifier les régularisations","Bilan de conformité rempli","Formation collective","CADE",6,"complementaire","modele","Bilan de conformité (modèle TAXAWU M6)"),
 L(7,["A","B"],{n:2},"CI","Ouvrir un numéro de paiement mobile réservé à l'entreprise","Numéro dédié actif","Coaching sur site","CADE",2,"rapide","outil","Numéro Wave ou Orange Money dédié"),
 L(7,["B"],{n:3},"M3","Créer un catalogue WhatsApp Business avec photos et prix","Catalogue en ligne","Formation collective","CADE",4,"rapide","outil","Guide de création du catalogue (TAXAWU M3)"),
 L(7,["C"],{n:4},"M1","Mettre en place un tableur de suivi des ventes et du stock","Tableur utilisé chaque semaine","Coaching sur site","CADE",6,"complementaire","outil","Tableur de suivi des ventes"),
 /* Masterclass MC10 · accès aux marchés publics (ajoutées en novembre 2026) */
 L(1,["B","C"],{n:4},"M3","Constituer et tenir à jour son dossier administratif pour les marchés publics (NINEA, RCCM, quitus fiscal, attestations IPRES, CSS et Inspection du travail, non-faillite)","Toutes les pièces présentes et valides à la date de la visite","Formation collective (MC10) + coaching","CADE, ARCOP",3,"essentiel","outil","Tableau du dossier administratif avec dates d'expiration (MC10, onglet Dossier_administratif)"),
 L(1,["C"],{n:4},"M3","Se faire connaître de trois acheteurs publics proches et consulter leurs plans de passation des marchés","Trois dépôts datés de la présentation, plans de passation consultés","Formation collective (MC10) + coaching","CADE, ARCOP",2,"rapide","relation","Veille des marchés publics (MC10, onglet Veille_marches)"),
 L(1,["C"],{n:4},"M3","Déposer une première offre à un marché public, seul ou en groupement, avec prix et trésorerie calculés","Récépissé de dépôt d'une offre conforme","Coaching dossier (relecture de l'offre)","CADE, ARCOP",6,"essentiel","modele","Prix d'offre, trésorerie du marché et rétroplanning (MC10)"),
 /* Masterclass MC11 · dynamique organisationnelle et gestion participative (GIE, coopératives, associations ; ajoutées en novembre 2026) */
 Object.assign(L(5,["A","B"],{n:2,collectif:true},"M5","Tenir une assemblée générale avec PV signé et liste de présence, et relire le règlement intérieur en langue locale","PV signé et liste de présence","Formation collective (MC11) + coaching","CADE",2,"essentiel","demarche","Calendrier des réunions, modèle de PV et liste de présence (MC11, onglet Reunions_PV)"),{mc:"MC11"}),
 Object.assign(L(5,["A","B"],{n:2,collectif:true},"M5","Répartir par écrit les rôles du bureau et des commissions, et pourvoir les postes vacants","Tableau des organes et des rôles validé en AG","Formation collective (MC11) + coaching","CADE",3,"essentiel","modele","Organes et rôles, « qui décide quoi » (MC11, onglet Organes_roles)"),{mc:"MC11"}),
 Object.assign(L(5,["A","B"],{n:3,collectif:true},"M5","Présenter la caisse à chaque réunion mensuelle et instaurer la double signature des dépenses","Registre de caisse présenté trois mois de suite ; règle adoptée en AG","Coaching sur site","CADE",3,"rapide","outil","Cotisations et registre de caisse (MC11, onglet Cotisations_caisse)"),{mc:"MC11"}),
 Object.assign(L(5,["B","C"],{n:3,collectif:true},"M5","Réaliser l'autodiagnostic participatif du groupement et adopter en AG un plan d'action à 12 mois","Autodiagnostic rempli ; plan d'action voté en AG","Formation collective (MC11) + coaching","CADE",4,"essentiel","modele","Autodiagnostic et plan d'action (MC11, onglets Autodiagnostic et Plan_action)"),{mc:"MC11"}),
 Object.assign(L(5,["B","C"],{n:4,collectif:true},"M5","Mettre à jour les statuts et le règlement intérieur (adhésion, sanctions, médiation, seuils de dépense)","Statuts et règlement intérieur révisés, adoptés en AG","Coaching conseil","CADE",6,"complementaire","demarche","Modèle de statuts de SCOOPS (OHADA) et règlement intérieur du groupement"),{mc:"MC11"}),
 /* Version 1.15 : actions qui couvrent les critères de la grille 360° restés sans réponse, et masterclasses MC12 (production, qualité, normes) et MC13 (foires, B2B, export) */
 Object.assign(L(0,["A","B","C"],{n:3},"M2","Tenir un tableau de bord mensuel de 3 à 5 indicateurs (ventes, marge, trésorerie, clients) et le revoir avec le conseiller","Tableau de bord rempli trois mois de suite","Coaching sur site","CADE",3,"rapide","outil","Tableau de bord mensuel (MC4)"),{mc:"MC4"}),
 Object.assign(L(0,["A","B"],{n:3},"M2","Établir le calendrier des activités sur 12 mois, avec les périodes fortes et creuses (campagne, Tabaski, Magal, rentrée)","Calendrier annuel affiché dans l'entreprise","Coaching sur site","CADE",2,"rapide","modele","Calendrier annuel des activités (MC4)"),{mc:"MC4"}),
 Object.assign(L(1,["B","C"],{n:3},"M3","Rédiger un plan commercial simple : clients visés, offre, prix, canaux de vente et objectifs de vente par mois","Plan commercial rempli et suivi chaque mois","Formation collective (MC3) + coaching","CADE",3,"essentiel","modele","Plan commercial d'une page (MC3)"),{mc:"MC3"}),
 Object.assign(L(1,["B","C"],{n:3},"M3","Tenir un fichier clients et organiser une action de fidélisation (relance, remise, service après-vente)","Fichier clients à jour, action de fidélisation menée","Coaching sur site","CADE",3,"rapide","outil","Fichier clients et plan de fidélisation (MC3)"),{mc:"MC3"}),
 Object.assign(L(1,["A","B","C"],{n:3},"M3","Préparer la participation à une foire, un salon ou une rencontre B2B : fiche produit, prix, échantillons, cartes de visite et suivi des contacts","Participation effective et fiche de suivi des contacts remplie","Formation collective (MC13) + accompagnement","CADE, CCIAK (animation économique)",3,"essentiel","relation","Fiche produit, check-list foire et fiche de suivi des contacts (MC13)"),{mc:"MC13"}),
 Object.assign(L(1,["C"],{n:4},"M3","Évaluer son potentiel à l'export et préparer un premier contact avec un acheteur hors du Sénégal","Grille de potentiel export remplie, premier contact établi","Formation collective (MC13) + mise en relation","CADE, ASEPEX",6,"complementaire","relation","Grille de potentiel export et fiche acheteur (MC13)"),{mc:"MC13"}),
 Object.assign(L(2,["A","B","C"],{n:3},"M1","Décrire les étapes de production sur une fiche de processus et repérer les pertes de temps et de matière","Fiche de processus remplie, deux améliorations appliquées","Formation collective (MC12) + coaching","CADE",3,"essentiel","modele","Fiche de processus de production (MC12)"),{mc:"MC12"}),
 Object.assign(L(2,["B","C"],{n:3},"M1","Faire l'inventaire des équipements, estimer la capacité de production et chiffrer les besoins d'équipement","Inventaire et calcul de capacité remplis, besoins chiffrés","Coaching sur site","CADE",3,"complementaire","modele","Inventaire des équipements et calcul de capacité (MC12)"),{mc:"MC12"}),
 Object.assign(L(2,["A","B"],{n:3},"M1","Appliquer les bonnes pratiques d'hygiène et un contrôle qualité simple à chaque lot","Fiche de contrôle qualité tenue un mois","Formation collective (MC12) + coaching","CADE, service régional du commerce",3,"essentiel","outil","Règles d'hygiène et fiche de contrôle qualité (MC12)"),{mc:"MC12"}),
 Object.assign(L(3,["A","B","C"],{n:3},"M1","Classer les documents administratifs et les pièces justificatives dans un classeur par mois (factures, bons, reçus, papiers de l'entreprise)","Classeur tenu et à jour","Coaching sur site","CADE",1,"rapide","outil","Classeur des pièces justificatives (MC1)"),{mc:"MC1"}),
 Object.assign(L(3,["B","C"],{n:3},"M5","Fixer par écrit qui autorise les dépenses et à partir de quel montant, et contrôler la caisse chaque semaine","Règle écrite appliquée, contrôles hebdomadaires notés","Coaching sur site","CADE",2,"rapide","modele","Règles de décision et de contrôle (MC5)"),{mc:"MC5"}),
 Object.assign(L(5,["A","B","C"],{n:3},"M5","Tenir une réunion d'équipe mensuelle sur les objectifs, les résultats et les difficultés","Trois comptes rendus de réunion","Coaching sur site","CADE",3,"rapide","coaching","Ordre du jour type de réunion d'équipe (MC5)"),{mc:"MC5"}),
 Object.assign(L(5,["B","C"],{n:3},"M5","Identifier les besoins de formation de chaque collaborateur et établir un plan de formation simple","Plan de formation rempli","Coaching sur site","CADE",4,"complementaire","modele","Plan de formation du personnel (MC5)"),{mc:"MC5"}),
 Object.assign(L(5,["B","C"],{n:3},"M5","Mettre en place des règles de motivation (primes, reconnaissance) et un temps de dialogue pour régler les différends","Règles adoptées et communiquées à l'équipe","Coaching sur site","CADE",3,"complementaire","coaching","Règles de motivation et de dialogue (MC5)"),{mc:"MC5"}),
 Object.assign(L(7,["A","B"],{n:3},"CI","Choisir un outil de gestion simple sur smartphone ou tableur et l'utiliser chaque jour pour les ventes","Ventes du mois saisies dans l'outil","Formation collective (MC9) + coaching","CADE",3,"essentiel","outil","Outils numériques de gestion (MC9)"),{mc:"MC9"}),
 Object.assign(L(7,["A","B","C"],{n:3},"CI","Sauvegarder les documents clés en photo ou en PDF dans un dossier en ligne","Dossier en ligne organisé","Coaching sur site","CADE",1,"rapide","outil","Guide de sauvegarde numérique (MC9)"),{mc:"MC9"})
];
/* Masterclasses du parcours : titre, classeur des participants, segments (rec = recommandée, bes = selon le diagnostic) */
var MC = {
 MC1:{t:"Tenir sa caisse et connaître son vrai prix", rec:["A","B"], bes:["C"]},
 MC2:{t:"Piloter sa trésorerie et préparer son crédit", rec:["B","C"], bes:["A"]},
 MC3:{t:"Vendre plus et se faire payer", rec:["A","B"], bes:["C"]},
 MC4:{t:"Fixer son cap : objectifs et plan d'action", rec:["B","C"], bes:["A"]},
 MC5:{t:"Déléguer et organiser son équipe", rec:["B","C"], bes:["A"]},
 MC6:{t:"Se formaliser : pourquoi et comment", rec:["A"], bes:["B","C"]},
 MC7:{t:"Tenir ses comptes et payer le juste impôt", rec:["B","C"], bes:["A"]},
 MC8:{t:"Employeur en règle", rec:["C"], bes:["A","B"]},
 MC9:{t:"Le numérique au service de mon entreprise", rec:["A","B"], bes:["C"]},
 MC10:{t:"Accéder aux marchés publics", rec:["C"], bes:["B"]},
 MC11:{t:"Dynamique organisationnelle et gestion participative", rec:["A","B"], bes:["C"], collectif:true},
 MC12:{t:"Produire mieux : organisation, qualité et normes", rec:["B","C"], bes:["A"]},
 MC13:{t:"Vendre au-delà de son marché : foires, B2B et export", rec:["C"], bes:["A","B"]}
};
var MC_POURQUOI = {
 A:{MC12:"Si l'entreprise produit ou transforme : hygiène, contrôle qualité, organisation de l'atelier", MC11:"Pour les GIE, coopératives et associations : assemblée, rôles, caisse transparente", MC2:"Épargne et compte IMF ; mois creux et pics de saisonnalité", MC5:"Si l'entreprise dépend trop de son promoteur", MC8:"Si l'activité exige une autorisation (FRA, licence, agrément)"},
 B:{MC13:"Si l'entreprise est prête à exposer : foires, salons, rencontres B2B", MC11:"Pour les GIE, coopératives et associations : autodiagnostic et plan d'action voté en AG", MC6:"Si le RCCM manque ou si la forme juridique doit changer", MC8:"Si l'entreprise emploie du personnel"},
 C:{MC11:"Groupement qui prépare une extension ou un gros financement : statuts et règlement à jour", MC3:"Créances clients, référencement chez des distributeurs", MC9:"Tableur de suivi des ventes et du stock"}
};
/* v1.19 : motifs des masterclasses ajoutées « selon le diagnostic » */
Object.assign(MC_POURQUOI.A, {MC4:"Pour écrire un premier plan d'action et suivre quelques indicateurs chaque mois", MC7:"Si l'entreprise doit régulariser sa fiscalité ou faire établir ses états financiers", MC13:"Si l'entreprise prépare une première foire ou un premier salon"});
Object.assign(MC_POURQUOI.B, {MC10:"Si l'entreprise vise des marchés publics : dossier administratif à tenir à jour"});
Object.assign(MC_POURQUOI.C, {MC1:"Si le classement des pièces, la séparation des caisses ou le prix de revient restent fragiles", MC6:"Si la forme juridique doit évoluer avec la croissance"});
function mcFichier(code){ return code+"_Outils_participants.xlsx"; }
/* Masterclass qui outille une action du PDI : d'abord la dimension Numérique et les actions de marchés publics, puis le module. */
function mcOf(p){
  if(!p) return null;
  if(p.mc) return p.mc;
  if(p.dim===7) return "MC9";
  if(/march[ée]s? publics?|acheteurs? publics?|dossier administratif/i.test(p.action||"")) return "MC10";
  if(p.module==="U6" || (p.dim===2 && p.module==="CI")) return "MC12";
  var m={M1:"MC1",M2:"MC4",M3:"MC3",M4:"MC2",M5:"MC5",M6:"MC7",U0:"MC6",U1:"MC6",U2:"MC7",U3:"MC7",U4:"MC8",U5:"MC8"}[p.module];
  if(m) return m;
  if(p.module==="CI" && p.dim===3) return "MC1";
  return null;
}
var NATURES = {formation:"Formation", outil:"Outil à mettre en place", modele:"Modèle à remplir", coaching:"Coaching", relation:"Mise en relation", demarche:"Démarche administrative"};
var TYPES = {essentiel:"Essentiel", rapide:"Effet rapide", complementaire:"Complémentaire"};

/* ================= Règles ================= */
function moyenne(n){ var s=0; for(var i=0;i<8;i++) s+=n[i]; return Math.round(s/8*100)/100; }
function segment(n, projet){
  if(!n) return null; var m=moyenne(n);
  if(n[IDX_GESTION]<=1 || n[IDX_FORMAL]<=1) return "A";
  if(m<2.5) return "A";
  if(m>=3.5 && n[IDX_FORMAL]>=3 && projet) return "C";
  return "B";
}
function nf(x){ return String(x).replace(".",","); }
function segReason(n, projet){
  var m=moyenne(n);
  if(n[IDX_GESTION]<=1 || n[IDX_FORMAL]<=1) return "Segment A : les fondamentaux de gestion ou la formalisation sont notés 1 (garde-fou), quelle que soit la moyenne ("+nf(m)+").";
  if(m<2.5) return "Segment A : la moyenne ("+nf(m)+") est inférieure à 2,5.";
  if(m>=3.5 && n[IDX_FORMAL]>=3 && projet) return "Segment C : moyenne de "+nf(m)+", formalisation à "+n[IDX_FORMAL]+" et projet d'investissement chiffré.";
  if(m>=3.5) return "Segment B : la moyenne ("+nf(m)+") atteint 3,5, mais "+(n[IDX_FORMAL]<3?"la formalisation est inférieure à 3":"il n'y a pas encore de projet chiffré")+".";
  return "Segment B : la moyenne ("+nf(m)+") est comprise entre 2,5 et 3,5.";
}
/* note proposée à partir des repères cochés : 1 aucun repère de base, 2 base partielle, 3 base acquise, 4 base + consolidation, 5 tout acquis */
function propFromChecks(dim, ck){
  var D=DIMS[dim]; if(!ck) return 1;
  var all=function(l){ return D.c[l].every(function(_,i){return ck[l+i];}); }, any=function(l){ return D.c[l].some(function(_,i){return ck[l+i];}); };
  if(!all("A")) return any("A") ? 2 : 1;
  if(!all("B")) return 3;
  if(!all("C")) return 4;
  return 5;
}
function propFromVolets(v){
  var app=0, pts=0; v.forEach(function(s){ if(s==="Non applicable") return; app++; if(s==="Obtenu") pts+=1; else if(s==="En cours") pts+=0.5; });
  if(!app) return 5; return Math.max(1, Math.min(5, 1+Math.round(pts/app*4)));
}
/* Formes collectives : GIE, coopératives, associations (masterclass MC11). */
function estCollectif(forme){ return /GIE|COOP|ASSOCIATION|GROUPEMENT|UNION|FEDERATION|FÉDÉRATION/i.test(String(forme||"")); }
/* Version 1.15 : critères de la grille 360° que corrige chaque action (clé « dimension-critère »). Table appliquée à l'exécution,
   pour valoir aussi sur les bibliothèques déjà enregistrées. Une action personnalisée peut porter sa propre liste (l.crit). */
var CRITLINK = {L101:["0-0"],L102:["0-1","0-4"],L103:["0-1","4-5"],L104:["1-0","1-3"],L105:["1-0","1-4"],L106:["1-3"],L107:["1-5"],L108:["2-2","2-3"],L109:["2-3"],L110:["6-4"],L111:["2-4","6-5"],
 L112:["3-1","3-2"],L113:["4-3"],L114:["3-3","1-2"],L115:["4-0","3-1","3-2"],L116:["4-4"],L117:["4-1","4-2"],L118:["4-5"],L119:["4-5"],L120:["4-1"],L121:["5-1"],L122:["5-1"],L123:["6-3"],L124:["6-3"],
 L125:["6-0","6-1"],L126:["6-2"],L128:["6-5"],L129:["7-3"],L130:["7-2","7-3"],L131:["7-1"],L132:["1-5"],L133:["1-5"],L134:["1-5"],L135:["5-4"],L136:["5-4"],L137:["3-5"],L138:["5-4"],L139:["5-4","5-5"],
 L140:["0-3"],L141:["0-2"],L142:["1-1"],L143:["1-3"],L144:["1-5"],L145:["1-5"],L146:["2-0"],L147:["2-1","2-5"],L148:["2-4"],L149:["3-0","3-4"],L150:["3-5"],L151:["5-0"],L152:["5-2"],L153:["5-3","5-5"],L154:["7-0","7-1","7-5"],L155:["7-4"]};
function critsOf(l, x){ if(!l) return []; if(x && x.grille===3) return crits3Of(l); return l.crit || CRITLINK[l.id] || []; }
/* Note la plus basse (0 à 4) parmi les critères que l'action corrige ; null si aucun critère applicable n'est noté */
function critMin(l, x){ if(!x || (x.grille!==2 && x.grille!==3) || !x.crit) return null; var m=null;
  critsOf(l,x).forEach(function(k){ var v=x.crit[k]; if(v===undefined||v===null||v===""||v==="NA") return; if(m===null||v<m) m=Number(v); }); return m; }
/* Seuils de déclenchement par dimension pour la grille 360° (en %), alignés sur les anciens seuils 2, 3 et 4 sur 5 */
var SEUIL_PCT = {1:25, 2:50, 3:75, 4:90};
function trigOK(l, x){
  var t=l.t, ok=false;
  if(t.collectif && !estCollectif(x.forme)) return false;
  var cm=critMin(l,x); if(cm!==null && cm<=1) ok=true;
  /* Grille 360° : une action dont tous les critères liés sont notés 4 (excellent) n'est pas proposée */
  var CM=critMaxOf(x), PD=pdOf(x);
  if((x.grille===2||x.grille===3) && x.crit && critsOf(l,x).length){ var tous=true, un=false; critsOf(l,x).forEach(function(k){ var v=x.crit[k]; if(v===undefined||v===null||v===""||v==="NA") return; un=true; if(Number(v)<CM) tous=false; }); if(un && tous) return false; }
  if(PD){ if(t.n!=null && PD[l.dim]!=null && PD[l.dim]<(SEUIL_PCT[t.n]||75)) ok=true; }
  else if(t.n!=null && x.notes[l.dim] && x.notes[l.dim]<=t.n) ok=true;
  if(t.v!=null && x.volets && x.volets[t.v]!=="Obtenu" && x.volets[t.v]!=="Non applicable") ok=true;
  if(t.frein && x.freins && x.freins.some(Boolean)) ok=true;
  if(t.att && x.att && x.att[t.att]) ok=true;
  return ok;
}
function trigText(l){
  var t=l.t, p=[];
  if(t.n!=null) p.push("note « "+DIMS[l.dim].court+" » ≤ "+t.n);
  if(t.v!=null) p.push("volet FVE « "+VOLETS[t.v].nom+" » non obtenu");
  if(t.frein) p.push("frein à la formalisation exprimé");
  if(t.att) p.push("point d'attention : "+ATT[t.att].toLowerCase());
  if(!p.length) p.push("question liée notée 0 ou 1");
  return p.join(" ou ")+(t.collectif?" (GIE, coopérative ou association uniquement)":"");
}
function isBloqLib(l, x){
  if(l.dim===IDX_GESTION && l.t.n!=null && (pdOf(x)?(pdOf(x)[IDX_GESTION]!=null&&pdOf(x)[IDX_GESTION]<50):x.notes[IDX_GESTION]<=2) && l.module==="M1" && l.type==="essentiel") return true;
  if(l.t.v===0 && x.volets && x.volets[0]!=="Obtenu") return true;
  return false;
}
/* Génération du PDI : 5 actions max, critères bloquants d'abord, au moins un effet rapide, formalisation obligatoire en A et B */
function genPDI(x, seg){
  var rank={essentiel:1,rapide:2,complementaire:3};
  var cand = LIB.filter(function(l){ return l.actif && l.segs.indexOf(seg)>=0 && trigOK(l,x); });
  /* Grille 360° : un critère noté 0 ou 1 sans action prévue pour ce segment reçoit l'action liée la plus proche, même d'un autre segment */
  if((x.grille===2||x.grille===3) && x.crit){ var couverts={}; cand.forEach(function(l){ critsOf(l,x).forEach(function(k){ couverts[k]=1; }); });
    Object.keys(x.crit).forEach(function(k){ var v=x.crit[k]; if(v==="NA"||v===null||v===undefined||Number(v)>1||couverts[k]) return;
      var alt=LIB.filter(function(l){ return l.actif && critsOf(l,x).indexOf(k)>=0 && cand.indexOf(l)<0 && (!l.t.collectif || estCollectif(x.forme)); })[0];
      if(alt){ cand.push(alt); critsOf(alt,x).forEach(function(c){ couverts[c]=1; }); } }); }
  cand.sort(function(a,b){
    var ba=isBloqLib(a,x)?0:1, bb=isBloqLib(b,x)?0:1; if(ba!==bb) return ba-bb;
    var ca0=critMin(a,x), cb0=critMin(b,x); ca0=(ca0===null||ca0>1)?9:ca0; cb0=(cb0===null||cb0>1)?9:cb0; if(ca0!==cb0) return ca0-cb0;
    var fa=(seg!=="C" && a.dim===IDX_FORMAL && (a.t.v===0||a.t.v===2))?0:1, fb=(seg!=="C" && b.dim===IDX_FORMAL && (b.t.v===0||b.t.v===2))?0:1; if(fa!==fb) return fa-fb;
    var PDs=pdOf(x), na=PDs?(PDs[a.dim]==null?101:PDs[a.dim]):(x.notes[a.dim]||5), nb=PDs?(PDs[b.dim]==null?101:PDs[b.dim]):(x.notes[b.dim]||5); if(na!==nb) return na-nb;
    /* Pour un GIE, une coopérative ou une association, les actions de gouvernance collective (MC11) passent avant les actions individuelles. */
    var ca=a.t.collectif?0:1, cb=b.t.collectif?0:1; if(ca!==cb) return ca-cb;
    return rank[a.type]-rank[b.type];
  });
  var out=[], perDim={};
  cand.forEach(function(l){ var cap = l.dim===IDX_FORMAL ? 2 : 1;
    if(out.length<5 && (perDim[l.dim]||0)<cap){ out.push(l); perDim[l.dim]=(perDim[l.dim]||0)+1; } });
  if(!out.some(function(l){return enMois(l.mois,l.unite)<=3;})){
    var q = cand.filter(function(l){ return enMois(l.mois,l.unite)<=3 && out.indexOf(l)<0; })[0];
    if(q){ if(out.length>=5) out.pop(); out.push(q); }
  }
  /* Grille 360° : si aucune action n'est déclenchée, le PDI reçoit deux actions de consolidation sur les dimensions les plus faibles */
  if(!out.length && pdOf(x) && x.crit){ var CMx=critMaxOf(x);
    var ord=pdOf(x).map(function(p,i){ return {i:i,p:p==null?101:p}; }).sort(function(a,b){ return a.p-b.p; });
    ord.forEach(function(o){ if(out.length>=2) return; var l=LIB.filter(function(l){ return l.actif && l.dim===o.i && l.segs.indexOf(seg)>=0 && (!l.t.collectif||estCollectif(x.forme)) && critsOf(l,x).some(function(k){ return x.crit[k]!==undefined && x.crit[k]!==null && x.crit[k]!=="NA" && Number(x.crit[k])<CMx; }); })[0]; if(l) out.push(l); }); }
  /* Segment Croissance : parcours d'environ 6 mois, aucune action ne le dépasse */
  return out.map(function(l){ var c=l; if(seg==="C" && enMois(l.mois,l.unite)>6){ c=Object.assign({},l,{mois:6,unite:"mois"}); } var it=libToItem(c, x.diagDate||TODAY); var cm=critMin(l,x); if(cm!==null) it.critMin=cm; it.crits=critsOf(l,x).slice(); return it; });
}
function addDur(d,n,u){ var x=new Date((d||TODAY)+"T00:00:00Z"); n=Number(n)||0; if(u==="jours") x.setUTCDate(x.getUTCDate()+n); else if(u==="semaines") x.setUTCDate(x.getUTCDate()+7*n); else x.setUTCMonth(x.getUTCMonth()+n); return x.toISOString().slice(0,10); }
function enMois(n,u){ n=Number(n)||0; return u==="jours"? n/30 : u==="semaines"? n/4.3 : n; }
var UNITES=["jours","semaines","mois"];
function libToItem(l, start){ start=start||TODAY; var u=l.unite||"mois"; return {lib:l.id, dim:l.dim, module:l.module, reco:recoText(l.module), action:l.action, livrable:l.livrable, modalite:l.modalite, partenaire:l.partenaire, debut:start, duree:l.mois, unite:u, echeance:addDur(start,l.mois,u), type:l.type, nature:l.nature, outil:l.outil, mc:l.mc||null, statut:"À faire"}; }
var TRANCHES = ["Moins de 5 M FCFA","5 à 25 M FCFA","25 à 100 M FCFA","Plus de 100 M FCFA"];
function money(x){ return (x==null||x==="")?"—":Number(x).toLocaleString("fr-FR").replace(/ | /g," ")+" FCFA"; }
function benef(f){ return (f && f.caMois!=null && f.charges!=null && f.caMois!=="" && f.charges!=="") ? Number(f.caMois)-Number(f.charges) : null; }


/* Copie de la bibliothèque par défaut : sert à initialiser la base au premier lancement. */
/* Version 1.16 : actions pour les questions de la grille 3 qui n'avaient pas d'action liée (crit3 = questions corrigées) */
[ [L(5,["A","B","C"],{},"M5","Fixer des objectifs de représentation des femmes et des jeunes dans les instances et les recrutements","Objectifs adoptés et suivis","Coaching sur site","CADE",6,"complementaire","coaching",""),["O8"],"MC5"],
  [L(1,["A","B","C"],{},"M3","Prospecter deux nouveaux segments de clientèle pour qu'aucun client ne dépasse un tiers du chiffre d'affaires","Deux nouveaux clients réguliers","Coaching sur site","CADE",4,"essentiel","outil","Fichier de prospection (MC3)"),["C2"],"MC3"],
  [L(2,["A","B","C"],{},"CI","Sécuriser l'occupation du site (bail enregistré, délibération communale ou titre)","Document d'occupation obtenu","Accompagnement administratif","CADE, mairie, services des domaines",6,"complementaire","demarche",""),["P2"],null],
  [L(2,["A","B","C"],{},"M1","Organiser la gestion des déchets et fournir les équipements de protection au personnel","Gestion des déchets et protection en place","Coaching sur site","CADE, service régional de l'environnement",4,"complementaire","outil","Règles d'hygiène et de sécurité (MC12)"),["P7"],"MC12"],
  [L(2,["B","C"],{},"CI","Étudier une solution d'autonomie en eau ou en énergie (solaire, stockage) et chiffrer l'investissement","Étude et devis disponibles","Coaching conseil","CADE",6,"complementaire","relation",""),["P8"],null],
  [L(4,["A","B","C"],{},"U2","Faire établir les états financiers annuels et la DSF, puis les faire approuver et déposer","États financiers et DSF déposés","Mise en relation avec un comptable ou un centre de gestion agréé","CADE, centre de gestion agréé",6,"essentiel","demarche",""),["F2"],"MC7"],
  [L(4,["A","B"],{},"M4","Régulariser les impayés et bâtir un historique avec un petit crédit IMF remboursé sans incident","Crédit remboursé à l'échéance","Éducation financière + mise en relation","IMF partenaire",9,"complementaire","relation",""),["A2"],"MC2"],
  [L(4,["A","B","C"],{},"M4","Constituer un apport d'au moins 20 % du projet (épargne, libération du capital, mise en réserve des bénéfices)","Apport constaté sur le compte","Coaching sur site","CADE",9,"essentiel","outil","Plan d'épargne de l'apport"),["A3"],"MC2"],
  [L(4,["B","C"],{},"M4","Recenser les garanties mobilisables et préparer une demande de garantie (FONGIP ou caution solidaire)","Liste des garanties et dossier de garantie prêts","Coaching dossier + mise en relation","CADE, FONGIP, banques",4,"complementaire","relation",""),["A4"],"MC2"],
  [L(4,["A","B","C"],{},"M4","Participer à une séance d'information sur les dispositifs de financement adaptés et suivre les appels à projets","Participation et liste des dispositifs ciblés","Séance collective","CADE, DER/FJ, ADEPME, FONGIP",1,"rapide","formation",""),["A7"],"MC2"]
].forEach(function(x){ x[0].crit3=x[1]; if(x[2]) x[0].mc=x[2]; LIB.push(x[0]); });
/* v1.19 : six actions ajoutées et segments élargis, pour que chaque question de la grille à huit axes ait une action dans chaque segment.
   MAJ_LIB19 sert aussi à mettre à jour la bibliothèque déjà enregistrée : on ajoute seulement des segments, sans rien retirer ni toucher au texte. */
[
  [L(1,["B","C"],{},"M3","Analyser le marché et la concurrence (clients, prix pratiqués, points forts des concurrents) et choisir deux segments de clientèle à développer","Fiche marché et concurrence, segments retenus","Coaching sur site","CADE",3,"essentiel","modele","Fiche d'analyse du marché"),["C1","C4"],null],
  [L(1,["B","C"],{},"M3","Élaborer un plan de communication annuel avec un budget : supports, foires, réseaux sociaux, une action par trimestre","Plan de communication et budget","Coaching sur site","CADE",3,"complementaire","modele","Canevas de plan de communication"),["C6","N2"],null],
  [L(2,["B","C"],{},"CI","Formaliser les approvisionnements : accords écrits avec deux ou trois fournisseurs et calendrier d'achats selon la campagne","Accords fournisseurs et calendrier d'achats","Coaching sur site","CADE",3,"essentiel","outil","Calendrier d'approvisionnement"),["P3"],null],
  [L(2,["A"],{},"CI","Repérer les coupures d'eau et d'électricité et prévoir une solution de secours (réserve d'eau, groupe partagé, horaires adaptés)","Solution de secours en place","Coaching sur site","CADE",2,"rapide","coaching",""),["P8"],null],
  [L(4,["B","C"],{},"M4","Domicilier les recettes sur un compte bancaire ou IMF au nom de l'entreprise et suivre le relevé chaque mois","Relevés mensuels au nom de l'entreprise","Coaching + mise en relation","CADE, banques et IMF partenaires",3,"essentiel","relation",""),["A1","A2"],"MC2"],
  [L(0,["A"],{},"M2","Écrire avec le conseiller un plan d'action d'une page : trois objectifs, les activités, le responsable, la date et les principaux risques à surveiller","Plan d'action d'une page affiché","Coaching sur site","CADE",2,"essentiel","modele","Plan d'action d'une page (modèle TAXAWU M2)"),["S1","S4","O1"],null]
].forEach(function(x){ x[0].crit3=x[1]; if(x[2]) x[0].mc=x[2]; LIB.push(x[0]); });
var MAJ_LIB19 = {L103:["A"], L109:["C"], L113:["C"], L114:["C"], L116:["B"], L118:["A"], L123:["A"], L130:["C"], L141:["C"], L147:["A"], L152:["A"], L153:["A"], L154:["C"], L164:["A"]};
function majLib19(l){ var a=MAJ_LIB19[l.id]; if(!a || l.maj19) return false; a.forEach(function(sg){ if(l.segs.indexOf(sg)<0) l.segs.push(sg); }); l.segs.sort(); l.maj19=true; return true; }
LIB.forEach(majLib19);
/* v1.21 : [ancienne dimension, nouvelle dimension, masterclass gardée]. Une bibliothèque déjà enregistrée est mise à jour au chargement, si le propriétaire n'a pas changé la dimension entre-temps. */
var MAJ_LIB21 = {L110:[2,6], L113:[3,4,"MC1"], L114:[3,4], L123:[5,6], L124:[5,6], L137:[5,3]};
function majLib21(l){ var a=MAJ_LIB21[l.id]; if(!a || l.maj21) return false; if(l.dim===a[0]){ l.dim=a[1]; if(a[2] && !l.mc) l.mc=a[2]; } l.maj21=true; return true; }
LIB.forEach(majLib21);
var LIB_DEFAUT = JSON.parse(JSON.stringify(LIB));
var FILIERES = ["Transformation agroalimentaire","Agriculture et maraîchage","Élevage et aviculture","Pêche et produits halieutiques","Sel","Commerce","Services","Artisanat (couture, menuiserie, coiffure)","BTP et matériaux","Transport et logistique","Autre"];
var FORMES = ["Informelle","Entreprise individuelle","GIE","SUARL","SARL","SA","SCOOPS / Coopérative","Association"];
var DEPTS = ["Kaolack","Guinguinéo","Nioro du Rip","Hors région"];
var AGES = {"-35":"Moins de 35 ans","35-50":"35 à 50 ans","50+":"Plus de 50 ans"};
var SECTEUR_CODE = {AG:"Agriculture", IN:"Industrie", SE:"Services", CO:"Commerce"};
var TYPES_TACHE = ["Diagnostic","Visite de suivi","Préparation du PDI","Formation à animer","Mise en relation","Autre"];
/* Table communes -> départements (région de Kaolack). Sources : pages Wikipédia des départements de Kaolack, Guinguinéo et Nioro du Rip. */
var COMMUNES = {"KAOLACK":"Kaolack","KAHONE":"Kaolack","NDOFFANE":"Kaolack","GANDIAYE":"Kaolack","SIBASSOR":"Kaolack","KEUR BAKA":"Kaolack","LATMINGUE":"Kaolack","THIARE":"Kaolack",
 "KEUR SOCE":"Kaolack","NDIAFFATE":"Kaolack","NDIEDIENG":"Kaolack","NDIEBEL":"Kaolack","GUINGUINEO":"Guinguinéo","FASS":"Guinguinéo","MBOSS":"Guinguinéo","KHELCOM BIRANE":"Guinguinéo",
 "MBADAKHOUNE":"Guinguinéo","NDIAGO":"Guinguinéo","NGATHIE NAOUDE":"Guinguinéo","GAGNICK":"Guinguinéo","NGUELOU":"Guinguinéo","OUROUR":"Guinguinéo","DARA MBOSS":"Guinguinéo",
 "PANAL WOLOF":"Guinguinéo","NIORO DU RIP":"Nioro du Rip","KEUR MADIABEL":"Nioro du Rip","MEDINA SABAKH":"Nioro du Rip","KAYEMOR":"Nioro du Rip","NGAYENE":"Nioro du Rip",
 "GAINTHE KAYE":"Nioro du Rip","PAOS KOTO":"Nioro du Rip","TAIBA NIASSENE":"Nioro du Rip","DABALY":"Nioro du Rip","DAROU SALAM":"Nioro du Rip","KEUR MABA DIAKHOU":"Nioro du Rip",
 "KEUR MADONGO":"Nioro du Rip","NDRAME ESCALE":"Nioro du Rip","WACK NGOUNA":"Nioro du Rip"};
var COMMUNES_A_CONFIRMER = ["NDIEBEL","KEUR MADIABEL"];
var ACT_FILIERE = {"AGROALIMENTAIRE":0,"AGROBUSINESS":0,"BOULANGERIE":0,"GLACIER":0,"SAPONIFICATION":0,"MARAICHAGE":1,"PRODUCTION AGRICOLE":1,"AVICULTURE":2,"ELEVAGE":2,"BOUCHER":2,
 "PECHE":3,"CONDITIONNEMENT DE SEL":4,"PRODUCTION DE SEL":4,"COMMERCE":5,"VENTE DE MARCHANDISES DIVERSES":5,"IMPORT EXPORT":5,"PRESTATION DE SERVICES":6,"TECHNICIENNE DE SURFACE":6,
 "NETTOIEMENT":6,"RESTAURATION":6,"FROID - CLIMATISATION":6,"COUTURE":7,"MENUISERIE EBENISTE":7,"COIFFURE":7,"BATIMENTS ET TRAVAUX PUBLICS ( BTP)":8,"TRANSPORT":9};
function cle(s){ return String(s==null?"":s).normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/\s+/g," ").trim(); }
function deptDe(commune){ return COMMUNES[cle(commune)] || ""; }
function filiereDe(activite){ var k=cle(activite); return (k in ACT_FILIERE) ? FILIERES[ACT_FILIERE[k]] : ""; }
function formeDe(rs, org){
  var s=cle((rs||"")+" "+(org||""));
  if(/\bGIE\b/.test(s)) return "GIE";
  if(/\b(SCOOP\w*|COOP\w*|SOCIETE COOPERATIVE)\b/.test(s)) return "SCOOPS / Coopérative";
  if(/\bSUARL\b/.test(s)) return "SUARL";
  if(/\bSARL\b/.test(s)) return "SARL";
  if(/\b(ETS|ETABLISSEMENTS?|ENTREPRISE)\b/.test(s)) return "Entreprise individuelle";
  return "";
}
function telNorm(raw){
  var d=String(raw==null?"":raw).replace(/\D/g,"");
  if(d.length===9) d="221"+d;
  if(d.length===12 && d.indexOf("221")===0){ var n=d.slice(3); return "+221 "+n.slice(0,2)+" "+n.slice(2,5)+" "+n.slice(5,7)+" "+n.slice(7); }
  return String(raw==null?"":raw).trim();
}
function telCle(t){ return String(t||"").replace(/\D/g,"").slice(-9); }

/* ================= Grille de diagnostic à 360° · version 2 (v1.14) =================
   47 critères notés de 0 à 4 (ou « Non applicable »). Score d'une dimension = points / (4 × critères applicables).
   Score global = moyenne des 8 dimensions en %. Les réponses en wolof sont à valider par un relecteur. */
var GRILLE = [{"nom": "Vision stratégique et planification", "obj": "Apprécier la capacité de l'entreprise à définir ses orientations et à organiser son développement.", "cr": [{"c": "Vision et objectifs", "q": "L'entreprise dispose-t-elle d'une vision et d'objectifs clairement définis ?", "w": "Ndax sa liggéey bi am na yéene ak jubluwaay yu leer ?"}, {"c": "Planification", "q": "Existe-t-il un plan d'action ou un programme d'activités ?", "w": "Ndax am nga ab tëralinu liggéey walla ab programu jëf ?"}, {"c": "Programmation des activités", "q": "Les activités sont-elles programmées dans le temps, avec des priorités et un calendrier ?", "w": "Ndax say liggéey dañuy tëdd ci jamono, ak lu jiitu ak ab kalandiriye ?"}, {"c": "Suivi des résultats", "q": "L'entreprise suit-elle régulièrement ses résultats ?", "w": "Ndax danga topp sa njariñ (resultaa) bu yàgg-yàgg ?"}, {"c": "Anticipation", "q": "L'entreprise identifie-t-elle ses risques et ses perspectives de développement ?", "w": "Ndax xam nga li mën a yàq sa liggéey ak li mën a yokk ko ?"}]}, {"nom": "Marketing, commercialisation et accès aux marchés", "obj": "Évaluer la capacité de l'entreprise à connaître son marché, attirer des clients et développer ses ventes.", "cr": [{"c": "Connaissance du marché", "q": "L'entreprise connaît-elle ses clients, ses concurrents et les tendances du marché ?", "w": "Ndax xam nga say kiliyaan, ñiy jaay li ngay jaay, ak naka marse bi di doxe ?"}, {"c": "Stratégie commerciale", "q": "Dispose-t-elle d'une stratégie de vente et de prospection ?", "w": "Ndax am nga pexe ngir jaay ak ngir wut kiliyaan yu bees ?"}, {"c": "Politique de prix", "q": "Les prix de vente sont-ils fixés en tenant compte des coûts et des prix du marché ?", "w": "Ndax say njëg dañu leen taxawal ci li nga dépense ak ci li marse bi di jaay ?"}, {"c": "Fidélisation", "q": "Existe-t-il un dispositif de suivi et de fidélisation des clients ?", "w": "Ndax am nga pexe ngir topp say kiliyaan te téye leen ?"}, {"c": "Communication", "q": "L'entreprise utilise-t-elle des outils de communication et de promotion ?", "w": "Ndax danga jëfandikoo ay jumtukaayu xibaar ak yeeg (piblisite) ?"}, {"c": "Accès aux marchés", "q": "L'entreprise participe-t-elle à des foires, salons, rencontres B2B ou autres opportunités commerciales ?", "w": "Ndax danga bokk ci fowar, salon, ndaje jënd-jaay (B2B) walla yeneen yoon yu jaay ?"}]}, {"nom": "Production, approvisionnement et qualité", "obj": "Apprécier la capacité de l'entreprise à produire ou fournir régulièrement des biens et services de qualité.", "cr": [{"c": "Processus de production", "q": "Les étapes de production ou de prestation sont-elles organisées ?", "w": "Ndax tolluwaay yi ngay defare walla di jox sa liggéey dañu tëdd bu baax ?"}, {"c": "Équipements", "q": "Les équipements sont-ils adaptés aux besoins de l'activité ?", "w": "Ndax sa jumtukaay yi dëppoo nañu ak li liggéey bi soxla ?"}, {"c": "Approvisionnement", "q": "Les sources d'approvisionnement sont-elles fiables et maîtrisées ?", "w": "Ndax fi ngay jënde li nga soxla dafa wóor, te nga xam ko bu baax ?"}, {"c": "Gestion des stocks", "q": "Les entrées et sorties de stocks sont-elles suivies ?", "w": "Ndax danga bind li dugg ak li génn ci sa stock ?"}, {"c": "Qualité", "q": "Existe-t-il des pratiques de contrôle de la qualité ?", "w": "Ndax am nga ay pexe ngir saytu baaxaayu say marsandiis walla say liggéey ?"}, {"c": "Capacité de production", "q": "L'entreprise peut-elle répondre à une augmentation de la demande ?", "w": "Su kiliyaan yi yokkoo, ndax sa liggéey mën na leen faj ?"}]}, {"nom": "Gestion administrative et organisationnelle", "obj": "Apprécier le niveau d'organisation interne et la maîtrise des outils de gestion courante.", "cr": [{"c": "Gestion administrative", "q": "Les documents administratifs sont-ils correctement organisés et archivés ?", "w": "Ndax say kayitu liggéey dañu leen denc ci anam bu baax ?"}, {"c": "Registre des recettes", "q": "Les recettes sont-elles enregistrées régulièrement ?", "w": "Ndax danga bind bés bu nekk xaalis bu dugg ?"}, {"c": "Registre des dépenses", "q": "Les dépenses sont-elles enregistrées et justifiées ?", "w": "Ndax danga bind say dépense, te am nga kayit yu leen firndeel ?"}, {"c": "Calcul des coûts", "q": "L'entreprise calcule-t-elle le coût de revient de chacun de ses produits ou prestations ?", "w": "Ndax xam nga ñaata la lu nekk lay jar balaa ngay jaay ?"}, {"c": "Gestion documentaire", "q": "Les factures, bons de commande et pièces justificatives sont-ils conservés ?", "w": "Ndax danga denc say faktir, say bon de commande ak yeneen kayit yu firndeel ?"}, {"c": "Circuits de décision et de contrôle", "q": "Les décisions, les autorisations de dépense et les contrôles internes suivent-ils des règles connues de tous ?", "w": "Ndax dogal yi, ndigal yi ngir dépense ak saytu yi am nañu ay sàrt yu ñépp xam ?"}]}, {"nom": "Gestion financière et accès au financement", "obj": "Évaluer la maîtrise financière de l'entreprise et sa capacité à mobiliser des ressources pour son développement.", "cr": [{"c": "Comptabilité", "q": "L'entreprise dispose-t-elle d'un système de suivi comptable ?", "w": "Ndax am nga ab anam ngir topp sa kontabilite ?"}, {"c": "Trésorerie", "q": "Suit-elle régulièrement ses entrées et sorties de trésorerie ?", "w": "Ndax danga topp bu yàgg-yàgg xaalis bu dugg ak bu génn ci sa kees ?"}, {"c": "Rentabilité", "q": "Connaît-elle ses marges et sa rentabilité ?", "w": "Ndax xam nga li ngay gañe ci lu nekk ak ci sa liggéey bépp ?"}, {"c": "Séparation des finances", "q": "Les finances personnelles et professionnelles sont-elles séparées ?", "w": "Ndax xaalisu liggéey bi ak xaalisu kër gi dañoo tàqalikoo ?"}, {"c": "Relation bancaire", "q": "L'entreprise dispose-t-elle d'un compte bancaire ou d'un compte adapté à son activité ?", "w": "Ndax sa liggéey am na ab kontu bank walla ab kontu IMF ci turam ?"}, {"c": "Capacité de financement", "q": "Dispose-t-elle d'un business plan ou d'un dossier de financement exploitable ?", "w": "Ndax am nga ab business plan walla ab dosiyeu financement bu mën a jaar ?"}]}, {"nom": "Leadership, ressources humaines et gouvernance", "obj": "Apprécier les capacités de pilotage du dirigeant et le fonctionnement des équipes.", "cr": [{"c": "Leadership", "q": "Le responsable maîtrise-t-il les principales fonctions de pilotage ?", "w": "Ndax njiit li xam na naka lañuy jiite liggéey bi ?"}, {"c": "Gestion du personnel", "q": "Les rôles et responsabilités des collaborateurs sont-ils définis ?", "w": "Ndax ku nekk xam na liggéeyam ak li ñu ko sas ?"}, {"c": "Compétences", "q": "Les besoins de formation du personnel sont-ils identifiés ?", "w": "Ndax xam nga ban njàng la say liggéeykat soxla ?"}, {"c": "Motivation", "q": "Existe-t-il des pratiques de motivation et de valorisation des collaborateurs ?", "w": "Ndax am nga ay pexe ngir xiir ak sargal say liggéeykat ?"}, {"c": "Gouvernance", "q": "Pour les GIE et coopératives : les organes de gouvernance fonctionnent-ils régulièrement ?", "w": "Ci GIE ak koperatiif yi : ndax ndaje yi (AG, biro) dañuy dox bu yàgg-yàgg ?"}, {"c": "Gestion des conflits", "q": "Existe-t-il des mécanismes de dialogue et de résolution des différends ?", "w": "Ndax am na yoon ngir waxtaan ak ngir dàq xuloo yi ?"}]}, {"nom": "Formalisation juridique et conformité réglementaire", "obj": "Évaluer le niveau de formalisation et le respect des obligations administratives, fiscales et réglementaires.", "cr": [{"c": "Statut juridique", "q": "L'entreprise dispose-t-elle d'un statut juridique approprié ?", "w": "Ndax sa liggéey am na ab statut bu dëppoo ak moom ?"}, {"c": "Immatriculation", "q": "Dispose-t-elle du NINEA et/ou du RCCM selon son statut ?", "w": "Ndax am nga NINEA walla RCCM, ni sa statut laajee ?"}, {"c": "Obligations fiscales", "q": "Les obligations fiscales applicables sont-elles connues et suivies ?", "w": "Ndax xam nga galag yi nga war a fey, te ndax danga leen fey ?"}, {"c": "Obligations sociales", "q": "Les obligations envers les travailleurs sont-elles prises en compte ?", "w": "Ndax danga sàmm say warugar ci say liggéeykat (IPRES, CSS, kontra) ?"}, {"c": "Autorisations", "q": "L'entreprise dispose-t-elle des autorisations ou agréments requis pour son activité ?", "w": "Ndax am nga ndigal yi walla agreman yi sa liggéey soxla ?"}, {"c": "Normes et conformité", "q": "Respecte-t-elle les exigences réglementaires et les normes applicables à son secteur ?", "w": "Ndax danga sàmm sàrt yi ak nòrm yi jëm ci sa liggéey ?"}]}, {"nom": "Digitalisation et outils numériques", "obj": "Apprécier l'utilisation du numérique dans la gestion, la communication et le développement commercial.", "cr": [{"c": "Équipement numérique", "q": "L'entreprise dispose-t-elle d'équipements numériques adaptés ?", "w": "Ndax am nga jumtukaayu numerik yu dëppoo ak sa liggéey (portaabal, ordinatëer) ?"}, {"c": "Outils de gestion", "q": "Utilise-t-elle Excel, un logiciel ou une application de gestion ?", "w": "Ndax danga jëfandikoo Excel, ab lojisiyel walla ab aplikaasiyon ngir saytu sa liggéey ?"}, {"c": "Communication digitale", "q": "Dispose-t-elle d'une présence sur les réseaux sociaux ou d'autres canaux numériques ?", "w": "Ndax sa liggéey nekk na ci WhatsApp, Facebook walla yeneen yoonu internet ?"}, {"c": "Commercialisation digitale", "q": "Utilise-t-elle des outils numériques pour présenter ou vendre ses produits et services ?", "w": "Ndax danga jëfandikoo internet walla Wave ak Orange Money ngir wone walla jaay say marsandiis ?"}, {"c": "Archivage numérique", "q": "Les documents sont-ils sauvegardés et organisés sous format numérique ?", "w": "Ndax say kayit dañu leen denc ci portaabal walla ci ordinatëer ?"}, {"c": "Maîtrise numérique", "q": "Le responsable ou les collaborateurs maîtrisent-ils les outils utilisés ?", "w": "Ndax yaw walla say liggéeykat xam ngeen bu baax jëfandikoo jumtukaay yooyu ?"}]}];
var BAREME = [["Inexistant","Aucun dispositif ou pratique identifiable"],["Très faible","Pratiques informelles, ponctuelles et non structurées"],["Faible ou en cours","Quelques pratiques existent, mais restent insuffisantes"],["Satisfaisant","Pratiques structurées et régulièrement appliquées"],["Avancé","Système maîtrisé, formalisé et régulièrement amélioré"]];
var MATURITE = [{max:25, nom:"Très faible maturité", txt:"Entreprise nécessitant un accompagnement intensif de structuration."},
  {max:50, nom:"Maturité faible", txt:"Entreprise ayant quelques pratiques à consolider."},
  {max:75, nom:"Maturité intermédiaire", txt:"Entreprise relativement structurée, avec des besoins ciblés."},
  {max:100, nom:"Maturité avancée", txt:"Entreprise pouvant bénéficier d'un accompagnement orienté croissance."}];
var SEGDUREE = {A:"Jusqu'à 12 mois", B:"Environ 9 mois", C:"Environ 6 mois"};
var INFOS_B = [["produits","Principaux produits ou services"],["clientele","Clientèle cible"],["marches","Principaux marchés desservis"],["fournisseurs","Principaux fournisseurs"],["equipements","Moyens matériels et équipements disponibles"],["difficultes","Principales difficultés exprimées par le promoteur"],["perspectives","Perspectives de développement"]];
function critVal(crit, di, k){ var v=crit?crit[di+"-"+k]:undefined; return (v===undefined||v===null||v==="")?null:v; }
/* {pts, max, pct, faits, total} d'une dimension ; pct = null tant qu'aucun critère n'est applicable et noté */
function dimScore(crit, di){
  var n=GRILLE[di].cr.length, pts=0, app=0, faits=0;
  for(var k=0;k<n;k++){ var v=critVal(crit,di,k); if(v===null) continue; faits++; if(v==="NA") continue; app++; pts+=Number(v); }
  return {pts:pts, max:app*4, pct: app? Math.round(pts/(app*4)*1000)/10 : null, faits:faits, total:n, complet: faits===n};
}
function pctDims(crit){ return GRILLE.map(function(_,di){ return dimScore(crit,di).pct; }); }
function scoreGlobal(p){ if(!p || p.some(function(x){return x===null||x===undefined;})) return null; var s=0; p.forEach(function(x){s+=x;}); return Math.round(s/p.length*10)/10; }
function maturite(s){ if(s===null||s===undefined) return null; for(var i=0;i<MATURITE.length;i++) if(s<=MATURITE[i].max) return MATURITE[i]; return MATURITE[3]; }
/* Segment suggéré : garde-fous (gestion administrative ou formalisation sous 50 %), puis seuils de 50 et 75 % */
function segmentV2(p){ var s=scoreGlobal(p); if(s===null) return null;
  if(p[IDX_GESTION]<50 || p[IDX_FORMAL]<50) return "A"; if(s<50) return "A"; if(s<=75) return "B"; return "C"; }
function pc(x){ return (x===null||x===undefined)?"—":String(Math.round(x*10)/10).replace(".",",")+" %"; }
function segReasonV2(p){ var s=scoreGlobal(p); if(s===null) return "";
  if(p[IDX_GESTION]<50 || p[IDX_FORMAL]<50) return "Segment A : "+(p[IDX_GESTION]<50?"la gestion administrative ("+pc(p[IDX_GESTION])+")":"")+(p[IDX_GESTION]<50&&p[IDX_FORMAL]<50?" et ":"")+(p[IDX_FORMAL]<50?"la formalisation ("+pc(p[IDX_FORMAL])+")":"")+" sont sous 50 % (garde-fou), quel que soit le score global ("+pc(s)+").";
  if(s<50) return "Segment A : le score global ("+pc(s)+") est inférieur à 50 %.";
  if(s<=75) return "Segment B : le score global ("+pc(s)+") est compris entre 50 et 75 %.";
  return "Segment C : le score global ("+pc(s)+") dépasse 75 %."; }
/* Équivalent 1 à 5 d'un pourcentage : sert aux règles de la bibliothèque d'actions (PDI) écrites pour l'ancienne grille */
function noteEquiv(p){ return (p===null||p===undefined)?0:Math.max(1, Math.min(5, Math.round(1+p/25))); }
/* Score affichable d'une entreprise ou d'un diagnostic de l'historique */
function scoreOf(x){ if(!x) return null;
  if((x.grille===2||x.grille===3) && x.pct){ var s=scoreGlobal(x.pct); return {v:s, txt:pc(s), v2:true, g:x.grille}; }
  if(x.notes && x.notes.some(Boolean)){ var m=moyenne(x.notes); return {v:m, txt:nf(m)+" / 5", v2:false, g:1}; } return null; }

/* Version 1.15 : matrices « besoins prioritaires » et « passage du diagnostic au PDI » (grille 360°) */
function critLabel(k){ if(QBY3[k]) return QBY3[k].s; var a=String(k).split("-"), G=GRILLE[+a[0]]; return G && G.cr[+a[1]] ? G.cr[+a[1]].c : k; }
function actionFor(k, x, seg){
  var L=LIB.filter(function(l){ return l.actif && critsOf(l,x).indexOf(k)>=0 && (!l.t.collectif || estCollectif(x.forme)); });
  return L.filter(function(l){ return l.segs.indexOf(seg)>=0; })[0] || L[0] || null;
}
function accompOf(o){ if(!o) return "Coaching sur site"; var m=o.mc||mcOf(o); return (o.modalite||"Coaching sur site")+(m&&MC[m]?" · "+m+" "+MC[m].t:""); }
function besoinsMatrice(x, seg){
  var out=[]; if(!x || !x.crit) return out;
  if(x.grille===3){ q3List(x.forme).forEach(function(q){ var v=v3(x.crit,q.id); if(v===null||v==="NA"||Number(v)>1) return;
      var key=q.id, inPdi=(x.pdi||[]).filter(function(p){ return (p.crits||critsOf({id:p.lib},x)).indexOf(key)>=0; })[0], a=inPdi||actionFor(key,x,seg);
      out.push({dim:q.dim, axe:axeIdx3(q), k:q.id, key:key, c:q.s, v:Number(v), w:q.w, difficulte:((x.preuve||{})[key]||""), priorite:(q.w*(3-Number(v))>=6)?"Très élevée":"Élevée", action:a?a.action:q.r, accomp:a?accompOf(a):"Coaching sur site", dansPdi:!!inPdi}); });
    return out.sort(function(a,b){ return a.v-b.v || b.w-a.w || a.axe-b.axe; }); }
  if(x.grille!==2) return out;
  GRILLE.forEach(function(G,i){ G.cr.forEach(function(c,k){ var v=critVal(x.crit,i,k); if(v===null||v==="NA"||v>1) return;
    var key=i+"-"+k, inPdi=(x.pdi||[]).filter(function(p){ return (p.crits||critsOf({id:p.lib})).indexOf(key)>=0; })[0], a=inPdi||actionFor(key,x,seg);
    out.push({dim:i, k:k, key:key, c:c.c, v:v, difficulte:((x.preuve||{})[key]||""), priorite:v===0?"Très élevée":"Élevée", action:a?a.action:"À définir avec le promoteur", accomp:accompOf(a), dansPdi:!!inPdi}); }); });
  return out.sort(function(a,b){ return a.v-b.v || a.dim-b.dim; });
}
function passageMatrice(x){
  return (x.pdi||[]).map(function(p){
    var PDp=pdOf(x), cr=(p.crits||critsOf({id:p.lib},x)).filter(function(k){ if(!x.crit) return false; var v=x.crit[k]; return v!=="NA" && v!==undefined && v!==null && Number(v)<=1; });
    var prob=cr.length ? cr.map(critLabel).join(" ; ")+" (note "+cr.map(function(k){return x.crit[k];}).join(", ")+")"
      : DIMS[p.dim].nom+(PDp&&PDp[p.dim]!=null?" à "+Math.round(PDp[p.dim])+" %":"");
    var obj=cr.length ? (x.grille===3 ? "Atteindre au moins la note 2 sur "+(cr.length>1?"ces questions":"cette question") : "Atteindre au moins la note 3 sur "+(cr.length>1?"ces critères":"ce critère"))
      : "Renforcer la dimension "+DIMS[p.dim].nom.toLowerCase();
    return {probleme:prob, objectif:obj, activites:p.action, indicateur:p.livrable, echeance:p.echeance};
  });
}


/* ================= Grille de diagnostic · version 3 (v1.16) : structure Précision DIAG =================
   Huit axes depuis la v1.18 (les six de Précision DIAG, plus « Stratégie et planification » et « Numérique » de la grille 360°),
   55 questions (depuis la v1.21) notées de 0 à 3 (ou « NA »), chaque niveau décrit, chaque question pondérée de 1 à 3.
   Score d'un axe = somme (poids × note) / somme (poids × 3), hors NA, en %. Score global = moyenne des axes.
   Chaque question est aussi rattachée à une des huit dimensions d'accompagnement (DIMS) : cela alimente le PDI,
   la bibliothèque d'actions, les masterclasses et les rapports, qui gardent leurs règles. */
var AXES3 = [
  {id:"J", nom:"Juridique et gouvernance", court:"Juridique", obj:"Vérifier que l'entité existe légalement, fonctionne selon ses statuts et respecte ses obligations."},
  {id:"O", nom:"Organisation et ressources humaines", court:"Organisation", obj:"Apprécier la répartition des rôles, les compétences, le personnel et, pour les groupements, l'engagement des membres."},
  {id:"S", nom:"Stratégie et planification", court:"Stratégie", obj:"Vérifier que l'entité sait où elle va : vision et objectifs, risques et opportunités, projet de développement, plan d'action annuel et suivi des résultats."},
  {id:"C", nom:"Commercial et marché", court:"Commercial", obj:"Évaluer la connaissance du marché, la politique de prix, les circuits de vente et le suivi des clients."},
  {id:"P", nom:"Production et opérations", court:"Production", obj:"Apprécier l'outil de production, l'approvisionnement, les stocks, la qualité et les conditions d'exploitation."},
  {id:"F", nom:"Gestion financière et comptable", court:"Finances", obj:"Évaluer la tenue des comptes, la trésorerie, la connaissance des coûts et le contrôle interne."},
  {id:"A", nom:"Accès au financement et partenariats", court:"Financement", obj:"Mesurer la capacité de l'entité à mobiliser un financement et à s'appuyer sur des partenaires."},
  {id:"N", nom:"Digitalisation et outils numériques", court:"Numérique", obj:"Apprécier l'équipement, les outils numériques de gestion, la présence en ligne, la vente et le paiement numériques, la sauvegarde des documents et la maîtrise des outils."}
];
var IDX3_JUR = 0, IDX3_FIN = 5;
/* Délais du plan d'actions (repris de Précision DIAG) et ordre des priorités */
var DELAIS3 = {C:"Court terme (0–3 mois)", M:"Moyen terme (3–6 mois)", L:"Long terme (6–12 mois)"}, PRIO3 = ["Haute","Moyenne","Basse"], STATUTS3 = ["À faire","En cours","Réalisée"];
var BAREME3 = [["Absent","Aucun dispositif ni pratique"],["Embryonnaire","Pratiques informelles, ponctuelles ou incomplètes"],["Partiel","Pratiques en place mais insuffisantes ou irrégulières"],["Maîtrisé","Pratiques structurées, appliquées et vérifiables"]];
/* q : identifiant, s : libellé court, t : question (tx : variante GIE ou COOP), h : aide, lv : 4 niveaux décrits (0 à 3), w : poids,
   r : recommandation, dim : dimension d'accompagnement (index DIMS), only : formes concernées (« collectif » = GIE, coopérative, association) */
var Q3 = [
 {id:"J1", dim:6, w:3, s:"Immatriculation (RCCM, NINEA)", t:"L'entité est-elle immatriculée et identifiée (RCCM, NINEA) ?", tx:{COOP:"La coopérative est-elle immatriculée au registre des sociétés coopératives et dispose-t-elle d'un NINEA ?"}, lv:["Aucune immatriculation","Démarches entamées, documents manquants","Immatriculée, documents incomplets ou non à jour","Immatriculation et NINEA à jour, copies disponibles"], r:"Régulariser l'immatriculation (greffe ou guichet de formalisation), obtenir le NINEA et classer les copies dans un dossier administratif."},
 {id:"J2", dim:6, w:2, s:"Statuts et forme juridique", t:"Les statuts sont-ils écrits, conformes à l'Acte uniforme OHADA applicable et adaptés à l'activité ?", h:"Acte uniforme sur les sociétés commerciales et le GIE ; Acte uniforme sur les sociétés coopératives (SCOOPS, COOP-CA). Pour une entreprise individuelle : forme juridique adaptée à l'activité.", lv:["Pas de statuts ni de forme juridique choisie","Statuts types non adaptés ou introuvables","Statuts conformes mais en partie dépassés","Statuts conformes, à jour et connus des dirigeants"], r:"Mettre à jour les statuts (objet, capital, organes, dirigeants) ou choisir la forme juridique adaptée, puis les faire adopter."},
 {id:"J3", dim:5, w:3, s:"Fonctionnement des organes", t:"Les organes de décision (gérance, associés, conseil) fonctionnent-ils comme prévu ?", tx:{GIE:"L'assemblée des membres, l'administrateur et le contrôle de gestion fonctionnent-ils comme prévu ?", COOP:"L'assemblée générale, l'organe d'administration et l'organe de surveillance fonctionnent-ils ?"}, h:"« NA » pour une entreprise individuelle sans associé.", lv:["Organes inexistants ou inactifs","Réunions rares, sans procès-verbal","Réunions tenues, procès-verbaux incomplets","Réunions régulières, PV signés, comptes approuvés chaque année"], r:"Établir le calendrier des réunions statutaires (au moins une assemblée annuelle d'approbation des comptes), rédiger et archiver les procès-verbaux."},
 {id:"J4", dim:3, w:1, s:"Registres et documents", t:"Les registres et documents de l'entité (membres ou associés, délibérations, papiers administratifs) sont-ils tenus et archivés ?", lv:["Aucun registre, papiers dispersés","Registres partiels ou non à jour","Registres tenus avec quelques retards","Registres complets, à jour et archivés"], r:"Ouvrir et tenir le registre des membres ou associés et le registre des délibérations ; classer les papiers administratifs dans un classeur."},
 {id:"J5", dim:6, w:2, s:"Conformité fiscale", t:"L'entité déclare-t-elle et paie-t-elle ses impôts et taxes dans les délais ?", h:"Régime fiscal selon le chiffre d'affaires ; attestation de régularité fiscale.", lv:["Aucune déclaration","Déclarations irrégulières, arriérés","Déclarations faites avec retards ponctuels","À jour, attestation de régularité fiscale disponible"], r:"Identifier le régime fiscal applicable, régulariser les déclarations en retard au centre des services fiscaux et demander l'attestation de régularité fiscale."},
 {id:"J6", dim:6, w:2, s:"Conformité sociale", t:"Les travailleurs ont-ils des contrats écrits et sont-ils déclarés (IPRES, CSS) ?", h:"« NA » si l'entité n'emploie aucun salarié.", lv:["Personnel non déclaré, aucun contrat","Quelques contrats, pas de déclaration sociale","Déclarations partielles ou irrégulières","Tous les salariés sous contrat et déclarés, cotisations à jour"], r:"Établir des contrats écrits, déclarer les travailleurs (Inspection du travail, IPRES, CSS) et payer régulièrement les cotisations."},
 {id:"J7", dim:6, w:2, s:"Autorisations et agréments", t:"L'entité dispose-t-elle des autorisations propres à son activité ?", h:"Exemples : autorisation FRA pour les produits alimentaires, agrément sanitaire, licence de transport.", lv:["Activité exercée sans les autorisations requises","Demandes en cours","Autorisations obtenues, certaines expirées","Toutes les autorisations valides"], r:"Recenser les autorisations exigées pour l'activité, déposer les demandes manquantes et suivre les dates de renouvellement."},

 {id:"O1", ax:"S", dim:0, w:2, s:"Vision et objectifs", t:"L'entité sait-elle où elle veut être dans 3 à 5 ans, et ses objectifs sont-ils écrits et connus des membres ou associés ?", lv:["Aucune vision, survie au jour le jour","Idées orales, non partagées","Objectifs écrits mais anciens ou peu connus","Vision et objectifs chiffrés écrits, partagés et revus chaque année"], r:"Écrire avec les dirigeants la vision à 3 à 5 ans et trois à cinq objectifs chiffrés, puis les présenter aux membres ou associés."},
 {id:"O2", dim:5, w:2, s:"Organigramme et rôles", t:"Les rôles et responsabilités sont-ils définis (organigramme, fiches de poste) ?", lv:["Tout repose sur une personne","Rôles connus oralement","Organigramme existant, fiches de poste partielles","Organigramme et fiches de poste à jour, délégations claires"], r:"Formaliser un organigramme simple et des fiches de poste ; définir les délégations de signature et de décision."},
 {id:"O3", dim:5, w:3, s:"Compétences des dirigeants", t:"Les dirigeants maîtrisent-ils la gestion et la technique du métier ?", lv:["Compétences très insuffisantes","Bonne technique, faibles en gestion","Bonnes compétences, quelques lacunes","Compétences solides en gestion et en technique"], r:"Former les dirigeants à la gestion (caisse, trésorerie, marketing) et organiser un coaching de suivi."},
 {id:"O4", dim:5, w:2, s:"Personnel et motivation", t:"L'effectif est-il suffisant, qualifié, stable et motivé ?", lv:["Insuffisant ou non qualifié, forte rotation","Effectif juste, qualifications faibles","Effectif adapté, quelques postes fragiles","Effectif adapté, qualifié, stable et motivé"], r:"Évaluer les besoins par poste, recruter ou former sur les postes clés, et fidéliser par des règles de motivation claires."},
 {id:"O5", dim:5, w:1, s:"Formation", t:"Existe-t-il un plan de formation du personnel ou des membres ?", h:"Le 3FPT et l'ONFP financent ou organisent des formations.", lv:["Aucune formation","Formations occasionnelles, sans plan","Plan de formation partiel","Plan annuel mis en œuvre et évalué"], r:"Établir un plan annuel de formation et solliciter les dispositifs publics de financement de la formation (3FPT, ONFP)."},
 {id:"O6", dim:5, w:3, only:"collectif", s:"Engagement des membres", t:"Les membres participent-ils activement (cotisations, parts libérées, assiduité, utilisation des services) ?", lv:["Membres désengagés, cotisations impayées","Participation faible et irrégulière","Participation correcte, quelques retards","Membres assidus, cotisations et parts à jour"], r:"Mobiliser les membres, clarifier droits et obligations dans un règlement intérieur et suivre les cotisations dans un registre."},
 {id:"O7", dim:5, w:2, s:"Information, transparence et dialogue", t:"Les membres, associés ou employés sont-ils informés régulièrement de la gestion et des résultats, et les différends se règlent-ils par le dialogue ?", lv:["Aucune information, conflits non traités","Information orale et occasionnelle","Information une fois par an, dialogue informel","Points d'information réguliers, règles de dialogue connues et appliquées"], r:"Faire un point d'information régulier (au moins chaque trimestre) sur l'activité et les résultats, et prévoir une règle écrite de règlement des différends."},
 {id:"O8", dim:5, w:1, s:"Inclusion femmes et jeunes", t:"Les femmes et les jeunes sont-ils représentés dans les instances et les emplois ?", lv:["Aucune représentation","Présence marginale","Présence réelle, peu de responsabilités","Représentation équilibrée, y compris aux postes de décision"], r:"Fixer des objectifs de représentation des femmes et des jeunes dans les instances et les recrutements ; c'est aussi un critère de nombreux bailleurs."},

 {id:"C1", dim:1, w:2, s:"Connaissance du marché", t:"L'entité connaît-elle son marché (clients cibles, tendances, saisonnalité) ?", lv:["Aucune connaissance formalisée","Connaissance intuitive","Étude partielle ou ancienne","Étude de marché récente et utilisée"], r:"Réaliser une étude de marché simple (enquête clients, relevé des prix, estimation de la demande) et l'actualiser chaque année."},
 {id:"C2", dim:1, w:2, s:"Diversité de la clientèle", t:"La clientèle est-elle diversifiée, sans dépendance excessive à un client ?", lv:["Un seul client ou débouché","Deux ou trois clients font l'essentiel","Clientèle variée, un client dominant","Clientèle large et diversifiée"], r:"Prospecter de nouveaux segments (ménages, revendeurs, institutions, restauration) pour qu'aucun client ne dépasse un tiers du chiffre d'affaires."},
 {id:"C3", dim:1, w:3, s:"Fixation des prix", t:"Les prix sont-ils fixés à partir du coût de revient et des prix du marché ?", lv:["Prix fixés sans calcul","Prix alignés sur les concurrents, coût inconnu","Coût de revient estimé, mal actualisé","Coût de revient calculé et marges suivies"], r:"Calculer le coût de revient de chaque produit (matières, main-d'œuvre, charges) et fixer les prix avec une marge cible."},
 {id:"C4", dim:1, w:1, s:"Concurrence et positionnement", t:"L'entité connaît-elle ses concurrents et ce qui la distingue d'eux ?", lv:["Concurrence ignorée","Concurrents connus de nom","Analyse sommaire des forces et faiblesses","Positionnement clair et avantage reconnu"], r:"Dresser une fiche des principaux concurrents (prix, qualité, réseau) et formuler en une phrase l'avantage distinctif de l'entité."},
 {id:"C5", dim:1, w:2, s:"Circuits de vente et accès aux marchés", t:"Les circuits de vente sont-ils organisés et l'entité va-t-elle chercher de nouveaux marchés (foires, B2B, marchés publics) ?", lv:["Ventes occasionnelles sans circuit","Vente directe limitée","Plusieurs circuits, peu de contrats","Circuits diversifiés, contrats avec les acheteurs, foires ou B2B"], r:"Structurer les circuits de vente (points de vente, revendeurs, acheteurs institutionnels), formaliser des accords écrits et préparer une foire ou une rencontre B2B."},
 {id:"C6", dim:1, w:1, s:"Promotion et image", t:"L'entité fait-elle connaître ses produits (nom, marque, emballage, enseigne, dépliants, foires, dégustations) ?", h:"La présence en ligne et la vente par téléphone sont notées dans l'axe Numérique.", lv:["Aucune action","Bouche-à-oreille uniquement","Quelques actions ponctuelles","Plan de communication actif, supports à jour"], r:"Créer une identité visuelle simple (nom, logo, étiquette) et prévoir chaque trimestre une action de promotion (foire, dégustation, dépliant)."},
 {id:"C7", dim:3, w:2, s:"Suivi des ventes", t:"Les ventes sont-elles enregistrées et analysées (factures, cahier des ventes, créances) ?", lv:["Aucun enregistrement","Enregistrement partiel, crédits non notés","Enregistrement complet, peu analysé","Ventes suivies par produit et par client chaque mois"], r:"Tenir un cahier ou un fichier des ventes et des créances, émettre des factures et analyser chaque mois les ventes par produit et par client."},
 {id:"C8", dim:1, w:1, s:"Satisfaction et fidélisation", t:"L'entité recueille-t-elle l'avis des clients et organise-t-elle leur fidélisation ?", lv:["Jamais","Réclamations traitées au cas par cas","Avis recueillis de façon informelle","Satisfaction mesurée, actions de fidélisation suivies"], r:"Tenir un fichier clients, recueillir leurs avis et organiser une action de fidélisation (relance, remise, service après-vente)."},

 {id:"P1", dim:2, w:3, s:"Équipements", t:"Les équipements de production sont-ils en bon état et suffisants ?", lv:["Absents ou hors d'usage","Vétustes, pannes fréquentes","Corrects, capacité limitée","Adaptés, entretenus et suffisants"], r:"Faire l'inventaire des équipements, chiffrer les besoins et établir un plan d'entretien ; donner la priorité à ceux qui limitent la production."},
 {id:"P2", dim:2, w:2, s:"Site et foncier", t:"Le site d'activité est-il adapté et son occupation est-elle sécurisée ?", h:"Titre foncier, bail, délibération communale ou affectation.", lv:["Site inadapté ou occupation précaire","Site provisoire, sans document","Site convenable, document partiel","Site adapté, occupation sécurisée par un document"], r:"Sécuriser l'occupation du site (bail enregistré, délibération communale, titre) et planifier les aménagements nécessaires."},
 {id:"P3", dim:2, w:2, s:"Approvisionnement", t:"Les approvisionnements (matières, intrants, marchandises) sont-ils réguliers et maîtrisés ?", lv:["Ruptures fréquentes","Achats au jour le jour, fournisseurs peu fiables","Fournisseurs identifiés, ruptures occasionnelles","Fournisseurs fiables, accords et stock de sécurité"], r:"Identifier au moins deux fournisseurs par intrant clé, négocier des accords et constituer un stock de sécurité."},
 {id:"P4", dim:2, w:2, s:"Gestion des stocks", t:"Les stocks sont-ils suivis (fiches de stock, inventaires) ?", lv:["Aucun suivi","Suivi approximatif","Fiches de stock, inventaires irréguliers","Fiches à jour, inventaire périodique, pertes connues"], r:"Tenir des fiches de stock (entrées, sorties, solde) et faire un inventaire physique au moins chaque trimestre."},
 {id:"P5", dim:2, w:2, s:"Qualité, hygiène et normes", t:"La qualité est-elle maîtrisée (procédures, hygiène, traçabilité, normes du secteur) ?", lv:["Aucune maîtrise","Contrôles ponctuels","Procédures écrites, appliquées en partie","Procédures appliquées, traçabilité, démarche de certification"], r:"Rédiger des procédures simples d'hygiène et de contrôle qualité, assurer la traçabilité par lot et viser la norme du secteur."},
 {id:"P6", dim:2, w:2, s:"Organisation et capacité de production", t:"La production est-elle organisée et les capacités bien utilisées (et suffisantes si la demande augmente) ?", lv:["Moins de 25 % des capacités, aucune organisation","25 à 50 %, étapes peu organisées","50 à 75 %, organisation correcte","Plus de 75 %, production planifiée"], r:"Décrire les étapes de production, planifier selon les commandes et lever les goulots d'étranglement."},
 {id:"P7", dim:2, w:1, s:"Environnement et sécurité", t:"Les déchets, la sécurité des travailleurs et l'impact environnemental sont-ils gérés ?", lv:["Aucune mesure","Mesures ponctuelles","Mesures en place, non formalisées","Plan de gestion appliqué (déchets, protection, prévention)"], r:"Organiser la gestion des déchets (valorisation, compostage), fournir les équipements de protection et former le personnel à la sécurité."},
 {id:"P8", dim:2, w:1, s:"Eau, énergie et logistique", t:"L'accès à l'eau, à l'énergie et au transport est-il fiable et d'un coût maîtrisé ?", lv:["Contraintes bloquantes","Accès irrégulier, coûts élevés","Accès correct, coupures occasionnelles","Accès fiable, solutions de secours"], r:"Étudier les solutions d'autonomie (solaire, stockage d'eau, transport mutualisé) pour réduire les coûts et les interruptions."},

 {id:"F1", dim:4, w:3, s:"Tenue de la comptabilité", t:"La comptabilité est-elle tenue (registre des recettes et des dépenses, système minimal de trésorerie ou SYSCOHADA selon le régime) ?", lv:["Aucun écrit","Cahier de recettes et dépenses incomplet","Comptabilité tenue avec retards ou erreurs","Comptabilité à jour, pièces classées"], r:"Mettre en place le journal de caisse puis une comptabilité adaptée au régime (système minimal de trésorerie ou SYSCOHADA), tenue chaque mois."},
 {id:"F2", dim:4, w:3, s:"États financiers annuels", t:"Des états financiers annuels sont-ils produits, approuvés et déposés ?", h:"Bilan, compte de résultat, déclaration statistique et fiscale (DSF). « NA » pour un entreprenant non soumis.", lv:["Aucun état financier","Produits pour un besoin ponctuel","Produits chaque année, non approuvés ou non déposés","Produits, approuvés et déposés chaque année"], r:"Faire établir chaque année les états financiers et la DSF, les faire approuver et les déposer dans les délais."},
 {id:"F3", dim:4, w:3, s:"Séparation des finances", t:"Les finances de l'entité sont-elles séparées de celles du promoteur, de la famille ou des membres ?", lv:["Caisse commune avec le ménage","Séparation théorique, mélanges fréquents","Séparation respectée avec quelques écarts","Séparation stricte, caisse et compte propres à l'entité"], r:"Séparer la caisse de l'entité (boîte dédiée, compte ou numéro mobile money), fixer une rémunération au promoteur et interdire les prélèvements non notés."},
 {id:"F4", dim:4, w:3, s:"Gestion de la trésorerie", t:"La trésorerie est-elle suivie (caisse quotidienne, rapprochement bancaire, plan de trésorerie) ?", lv:["Aucun suivi","Brouillard de caisse irrégulier","Caisse et banque suivies, sans prévision","Suivi quotidien, rapprochements et plan de trésorerie"], r:"Tenir le journal de caisse chaque soir, rapprocher le relevé bancaire chaque mois et établir un plan de trésorerie qui anticipe les mois creux."},
 {id:"F5", dim:4, w:2, s:"Coûts et rentabilité", t:"La rentabilité de chaque produit ou activité est-elle connue ?", lv:["Inconnue","Estimation globale","Calcul par activité, irrégulier","Compte d'exploitation par activité suivi"], r:"Établir un compte d'exploitation par activité pour repérer ce qui gagne et ce qui perd de l'argent."},
 {id:"F6", dim:0, w:2, s:"Budget prévisionnel", t:"Un budget annuel (recettes, dépenses, investissements) est-il établi et comparé aux chiffres réels ?", lv:["Pas de budget","Budget en tête, rien d'écrit","Budget écrit, rarement comparé au réel","Budget écrit, comparé chaque mois au réel, écarts expliqués"], r:"Établir un budget annuel (recettes, dépenses, investissements) et le comparer chaque mois aux recettes et dépenses réelles."},
 {id:"F7", dim:3, w:2, s:"Contrôle interne", t:"Existe-t-il des règles de contrôle (pièces justificatives, autorisation des dépenses, double signature, contrôle de caisse) ?", lv:["Aucune règle","Règles orales","Règles écrites, appliquées en partie","Règles appliquées, contrôles réguliers"], r:"Fixer par écrit qui autorise les dépenses, exiger une pièce pour chaque dépense et faire contrôler la caisse par une autre personne que le caissier."},
 {id:"F8", ax:"N", dim:7, w:3, s:"Outils numériques de gestion", t:"L'entité utilise-t-elle un tableur, un logiciel ou une application pour sa gestion (ventes, stocks, caisse) ?", lv:["Aucun outil, tout sur papier ou de mémoire","Cahiers seulement, aucun outil numérique","Tableur ou application utilisés de temps en temps","Outil numérique utilisé chaque jour pour les ventes, la caisse ou les stocks"], r:"Choisir un outil simple (tableur ou application de gestion sur smartphone) et l'utiliser chaque jour pour les ventes et la caisse."},

 {id:"A1", dim:4, w:2, s:"Relation bancaire ou IMF", t:"L'entité a-t-elle un compte en banque ou en IMF à son nom, utilisé régulièrement ?", lv:["Aucun compte","Compte ouvert, peu utilisé","Compte utilisé pour une partie des opérations","Compte actif, recettes et dépenses domiciliées"], r:"Ouvrir un compte au nom de l'entité et y domicilier les recettes pour bâtir un historique utile à une demande de crédit."},
 {id:"A2", dim:4, w:2, s:"Historique de crédit", t:"L'entité a-t-elle un historique de crédit sain ?", lv:["Impayés en cours","Retards de remboursement passés","Aucun crédit à ce jour","Crédits remboursés sans incident"], r:"Régulariser les impayés éventuels et commencer par un petit crédit IMF remboursé sans incident pour constituer un historique."},
 {id:"A3", dim:4, w:2, s:"Fonds propres et apport", t:"L'entité dispose-t-elle de fonds propres ou d'un apport mobilisable ?", lv:["Fonds propres nuls ou négatifs","Apport inférieur à 10 % des besoins","Apport de 10 à 20 % des besoins","Apport supérieur à 20 %, fonds propres positifs"], r:"Constituer un apport (épargne, libération du capital, mise en réserve des bénéfices) d'au moins 20 % des investissements visés."},
 {id:"A4", dim:4, w:2, s:"Garanties", t:"L'entité peut-elle mobiliser des garanties (nantissement, caution, fonds de garantie) ?", lv:["Aucune garantie","Caution personnelle uniquement","Garanties partielles","Garanties suffisantes ou fonds de garantie envisageable"], r:"Recenser les garanties possibles (matériel, stocks, caution solidaire, dépôt) et étudier le recours à un fonds de garantie comme le FONGIP."},
 {id:"A5", dim:4, w:2, s:"Dossier de financement", t:"L'entité a-t-elle un dossier de financement prêt (plan d'affaires, pièces administratives) ?", lv:["Aucun document","Idée de projet sans document","Plan d'affaires sommaire, pièces incomplètes","Plan d'affaires chiffré et pièces complètes"], r:"Constituer un dossier complet : plan d'affaires chiffré, pièces administratives, états financiers, factures pro forma."},
 {id:"A6", dim:1, w:1, s:"Réseaux et partenaires", t:"L'entité est-elle membre d'organisations ou en lien avec des structures d'appui ?", h:"Faîtières, interprofessions, CCIAK, ADEPME, DER/FJ, ANPEJ, ONG, projets.", lv:["Isolée","Contacts ponctuels","Membre d'au moins une organisation","Réseau actif, partenariats en cours"], r:"Adhérer à la faîtière ou à l'interprofession de la filière et se faire connaître des structures d'appui."},
 {id:"S1", dim:0, w:3, s:"Plan d'action annuel et calendrier", t:"Existe-t-il un plan d'action écrit pour l'année, avec les activités programmées dans le temps, les responsables et les moyens ?", h:"Tenir compte des campagnes, des saisons, des commandes et des échéances fiscales et sociales.", lv:["Aucun plan, activités au jour le jour","Intentions orales, quelques échéances connues","Plan ou calendrier écrit mais partiel (sans responsables, moyens ou dates) ou peu suivi","Plan annuel écrit avec calendrier, responsables et moyens, revu chaque mois"], r:"Écrire le plan d'action de l'année (trois à cinq objectifs, les activités, le responsable, les moyens et la date de chacune), en tirer un calendrier mensuel qui tient compte des campagnes et des échéances, et le revoir en début de mois.", d:"C"},
 {id:"S3", dim:0, w:2, s:"Suivi des objectifs et tableau de bord", t:"Les résultats (ventes, production, clients) sont-ils suivis avec quelques indicateurs et comparés aux objectifs, avec des décisions à la clé ?", lv:["Aucun suivi","Suivi de mémoire, occasionnel","Indicateurs notés mais irrégulièrement comparés aux objectifs","Tableau de bord de 3 à 5 indicateurs revu chaque mois ou trimestre, décisions notées"], r:"Tenir un tableau de bord de 3 à 5 indicateurs (ventes, marge, trésorerie, clients), le comparer chaque trimestre aux objectifs et noter les décisions.", d:"M"},
 {id:"S4", dim:0, w:1, s:"Anticipation des risques et opportunités", t:"L'entité identifie-t-elle ses risques (prix, climat, concurrence, santé du promoteur) et les opportunités à saisir (nouveaux clients, programmes d'appui) ?", lv:["Aucune réflexion","Risques connus mais rien de prévu","Risques et opportunités listés","Analyse écrite (forces, faiblesses, risques, opportunités) actualisée, mesures prévues"], r:"Lister avec le promoteur les principaux risques et opportunités, et prévoir une mesure pour chacun des trois principaux risques.", d:"M"},
 {id:"S5", dim:0, w:2, s:"Projet de développement", t:"L'entité a-t-elle un projet de développement chiffré (investissement, nouveau produit, nouveau marché) ?", lv:["Aucun projet","Idée de projet, non chiffrée","Projet décrit, chiffrage partiel","Projet chiffré, financement envisagé, étapes définies"], r:"Décrire et chiffrer le projet de développement (besoins, coûts, recettes attendues, financement), base du futur dossier de financement.", d:"L"},
 {id:"N1", dim:7, w:1, s:"Équipement numérique", t:"L'entité dispose-t-elle d'équipements numériques adaptés (smartphone, ordinateur, connexion) ?", lv:["Aucun équipement","Téléphone simple uniquement","Smartphone ou ordinateur, peu utilisé pour l'activité","Équipements adaptés et connexion, utilisés pour l'activité"], r:"Réserver un smartphone (ou un ordinateur) à l'activité, avec une connexion suffisante.", d:"M"},
 {id:"N2", dim:7, w:2, s:"Présence en ligne", t:"L'entité est-elle présente en ligne (WhatsApp Business, Facebook, page ou annuaire) et cette présence est-elle entretenue ?", lv:["Aucune présence","Numéro WhatsApp personnel seulement","Compte professionnel créé, peu animé","Présence entretenue : catalogue, publications régulières, réponses rapides"], r:"Créer un compte WhatsApp Business avec catalogue et horaires, et publier au moins une fois par semaine.", d:"C"},
 {id:"N3", dim:7, w:2, s:"Vente et paiement numériques", t:"L'entité utilise-t-elle le téléphone ou Internet pour vendre et se faire payer (commandes WhatsApp, Wave, Orange Money) ?", lv:["Aucun usage","Paiement mobile accepté à l'occasion","Commandes ou paiements mobiles réguliers","Commandes et paiements numériques courants et enregistrés dans la gestion"], r:"Ouvrir un compte marchand de paiement mobile au nom de l'entité et enregistrer chaque paiement reçu dans le journal de caisse.", d:"C"},
 {id:"N4", dim:7, w:1, s:"Sauvegarde et archivage numériques", t:"Les documents importants sont-ils sauvegardés et classés sous forme numérique (photos, fichiers, sauvegarde en ligne) ?", lv:["Aucune sauvegarde","Quelques photos sur le téléphone, non classées","Documents principaux numérisés mais sans sauvegarde","Documents numérisés, classés et sauvegardés (en ligne ou sur un second support)"], r:"Photographier les pièces clés (statuts, RCCM, NINEA, factures) et les sauvegarder dans un dossier en ligne.", d:"C"},
 {id:"N5", dim:7, w:2, s:"Maîtrise des outils numériques", t:"Le responsable ou les collaborateurs maîtrisent-ils les outils numériques utilisés ?", lv:["Aucune maîtrise","Usage de base (appels, messages)","Maîtrise partielle, dépend d'une seule personne","Bonne maîtrise, plusieurs personnes capables d'utiliser les outils"], r:"Former le promoteur et une deuxième personne aux outils retenus (tableur ou application, WhatsApp Business, paiement mobile).", d:"M"},
 {id:"A7", dim:4, w:1, s:"Connaissance des dispositifs", t:"Les dirigeants connaissent-ils les dispositifs de financement et de subvention adaptés ?", lv:["Aucune connaissance","Connaissance vague","Connaissance de quelques dispositifs","Veille active, candidatures déjà déposées"], r:"Participer à une séance d'information sur les dispositifs adaptés au profil de l'entité et suivre les appels à projets."}
];
/* v1.21 : ordre logique (vision, risques, projet, plan annuel, suivi ; équipement, maîtrise, gestion, présence en ligne, vente, sauvegarde) */
(function(){ var MV=["O1","S4","S5","S1","S3","N1","N5","F8","N2","N3","N4"], by={}; Q3.forEach(function(q){ by[q.id]=q; });
  var L=Q3.filter(function(q){ return MV.indexOf(q.id)<0; }).concat(MV.map(function(id){ return by[id]; })); Q3.splice.apply(Q3, [0, Q3.length].concat(L)); })();
var QBY3 = {}; Q3.forEach(function(q){ QBY3[q.id]=q; });
/* Délai proposé dans le plan d'actions, repris de Précision DIAG */
(function(){ var D={J1:"C",J2:"M",J3:"C",J4:"C",J5:"C",J6:"M",J7:"M",O1:"M",O2:"C",O3:"L",O4:"M",O5:"L",O6:"M",O7:"C",O8:"L",C1:"M",C2:"M",C3:"C",C4:"M",C5:"M",C6:"L",C7:"C",C8:"M",
  P1:"L",P2:"M",P3:"M",P4:"C",P5:"M",P6:"M",P7:"L",P8:"L",F1:"C",F2:"M",F3:"C",F4:"C",F5:"M",F6:"M",F7:"M",F8:"M",A1:"C",A2:"M",A3:"M",A4:"M",A5:"M",A6:"L",A7:"C"};
  Q3.forEach(function(q){ if(!q.d) q.d=D[q.id]||"M"; }); })();
/* Axe d'une question : la lettre de son identifiant, sauf déplacement (O1 en Stratégie, F8 en Numérique depuis la v1.18) */
function axeOf3(q){ return q.ax || q.id.charAt(0); }
function axeIdx3(q){ var a=axeOf3(q); for(var i=0;i<AXES3.length;i++) if(AXES3[i].id===a) return i; return -1; }
/* Correspondance entre les 47 critères de la grille 360° (v1.14) et les questions de la grille 3 :
   sert à relier la bibliothèque d'actions et à reprendre les repères en wolof (sens proche, à valider). */
var MAP23 = {"0-0":["O1"],"0-1":["S1"],"0-2":["S1"],"0-3":["S3","F6"],"0-4":["S4","S5"],
 "1-0":["C1","C4"],"1-1":["C5"],"1-2":["C3"],"1-3":["C8"],"1-4":["C6","N2"],"1-5":["C5","A6"],
 "2-0":["P6"],"2-1":["P1"],"2-2":["P3"],"2-3":["P4"],"2-4":["P5"],"2-5":["P6","P1"],
 "3-0":["J4"],"3-1":["C7","F1"],"3-2":["F1","F7"],"3-3":["C3","F5"],"3-4":["J4"],"3-5":["F7"],
 "4-0":["F1"],"4-1":["F4"],"4-2":["F5"],"4-3":["F3"],"4-4":["A1"],"4-5":["A5"],
 "5-0":["O3"],"5-1":["O2"],"5-2":["O5"],"5-3":["O4"],"5-4":["J3","O6","O7"],"5-5":["O7"],
 "6-0":["J2"],"6-1":["J1"],"6-2":["J5"],"6-3":["J6"],"6-4":["J7"],"6-5":["P5","J7"],
 "7-0":["N1"],"7-1":["F8"],"7-2":["N2"],"7-3":["N3"],"7-4":["N4"],"7-5":["N5"]};
Object.keys(MAP23).forEach(function(k){ MAP23[k].forEach(function(id){ var q=QBY3[id], a=k.split("-"); if(q && !q.w2 && GRILLE[+a[0]] && GRILLE[+a[0]].cr[+a[1]]) q.w2=GRILLE[+a[0]].cr[+a[1]].w; }); });
/* v1.21 : repères en wolof propres à chaque question (plus de doublons ; à faire relire par un locuteur) */
var W2_21 = {"O1":"Ndax xam nga fan nga bëgg a yóbbu sa liggéey ci 3 ba 5 at, te bind nga say jubluwaay ?","S1":"Ndax am nga ab tëralinu liggéey ci at mi, bind ko, ak ku ci war a def lan, ak kañ ?","S3":"Ndax danga méngale li nga def ak li nga jublu woon, weer wu nekk walla ñetti weer yu nekk, te jël ay dogal ?","S4":"Ndax xam nga li mën a yàq sa liggéey (njëg, taw, concurrence, wér-gi-yaram) ak li mën a yokk ko ?","S5":"Ndax am nga ab projet bu nga bëgg a def (jumtukaay, produit bu bees, marse bu bees) te xayma nga ko ci xaalis ?","F6":"Ndax am nga ab budget ci at mi, te danga koy méngale weer wu nekk ak xaalis bi dugg ak bi génn ?","C4":"Ndax xam nga ñiy jaay li ngay jaay, ak li la wuutale ak ñoom ?","C6":"Ndax danga xamle say produit (tur, logo, emballage, panneau, foire, dégustation) ?","N2":"Ndax sa liggéey mi ngi ci internet (WhatsApp Business, Facebook) te danga koy yeesal saa su ne ?","C7":"Ndax danga bind say jaay (factures, kayitu jaay) ak ñi la ameel bor, te xool ko weer wu nekk ?","F1":"Ndax danga bind bés bu nekk xaalis bu dugg ak bu génn, te denc say kayit ?","O6":"Ci GIE ak koperatiif yi : ndax cër yi dañuy fey seen cotisation, teew ci ndaje yi te jëfandikoo liggéeyu kurél gi ?","O7":"Ndax cër yi, associés yi walla liggéeykat yi dañuy xam naka liggéey bi di doxe ak li mu jur, te bu ñu amee ay xuloo ñuy ko jéexal ci waxtaan ?","O8":"Ndax jigéen ñi ak ndaw ñi am nañu seen palaas ci liggéey bi ak ci njiitu kurél gi ?","C2":"Ndax say kiliyaan dañu bari te wuute, ba nga bañ a wéeru ci benn kiliyaan rekk ?","P2":"Ndax barab bi ngay liggéeye baax na, te am nga kayit bu wóor ci sa moom walla sa luwe ?","P7":"Ndax danga toppatoo mbalit mi ak kaaraangeg liggéeykat yi, te bañ a yàq barab bi ?","P8":"Ndax ndox mi, kuuraŋ gi ak yóbbu-indi bi dañuy dox bu baax, te seen njëg dafa nekk ci sa loxo ?","F2":"Ndax danga defar sa états financiers (bilaŋ) at mu nekk, ñu nangu ko te nga dépose ko ?","A2":"Ndax bor yi nga jëloon ci banque walla IMF, fey nga leen ci jamono te amul benn jafe-jafe ?","A3":"Ndax am nga alal bu sa liggéey moom (fonds propres) walla xaalis bu nga mën a teg ci sa projet (apport) ?","A4":"Ndax am nga lu nga mën a jox ni garantie (nantissement, caution, fonds de garantie) ?","A7":"Ndax xam nga programi financement ak subvention yi dëppoo ak sa liggéey (DER/FJ, ADEPME, FONGIP…) ?"};
Object.keys(W2_21).forEach(function(id){ if(QBY3[id]) QBY3[id].w2=W2_21[id]; });
var CRITLINK3 = {}; Object.keys(CRITLINK).forEach(function(id){ var o=[]; CRITLINK[id].forEach(function(k){ (MAP23[k]||[]).forEach(function(q){ if(o.indexOf(q)<0) o.push(q); }); }); CRITLINK3[id]=o; });
if(CRITLINK3.L102 && CRITLINK3.L102.indexOf("O1")<0) CRITLINK3.L102.unshift("O1");
if(CRITLINK3.L103 && CRITLINK3.L103.indexOf("S5")<0) CRITLINK3.L103.push("S5");
function crits3Of(l){ if(!l) return []; if(l.crit3) return l.crit3; if(CRITLINK3[l.id]) return CRITLINK3[l.id];
  var o=[]; (l.crit||[]).forEach(function(k){ (MAP23[k]||[]).forEach(function(q){ if(o.indexOf(q)<0) o.push(q); }); }); return o; }

/* Forme de l'entité pour adapter les questions : GIE, COOP (coopérative, association, union) ou PME */
function type3(forme){ var f=String(forme||""); if(/\bGIE\b|GROUPEMENT/i.test(f)) return "GIE"; if(estCollectif(f)) return "COOP"; return "PME"; }
function q3Applicable(q, forme){ return !q.only || (q.only==="collectif" && estCollectif(forme)); }
function q3Text(q, forme){ return (q.tx && q.tx[type3(forme)]) || q.t; }
function q3List(forme){ return Q3.filter(function(q){ return q3Applicable(q, forme); }); }
function axe3Qs(ai, forme){ var id=AXES3[ai].id; return q3List(forme).filter(function(q){ return axeOf3(q)===id; }); }
function v3(crit, id){ var v=crit?crit[id]:undefined; return (v===undefined||v===null||v==="")?null:v; }
/* {pts, max, pct, faits, total, complet} d'un axe : points pondérés */
function axeScore3(crit, ai, forme){
  var pts=0, max=0, faits=0, qs=axe3Qs(ai, forme);
  qs.forEach(function(q){ var v=v3(crit,q.id); if(v===null) return; faits++; if(v==="NA") return; pts+=q.w*Number(v); max+=q.w*3; });
  return {pts:pts, max:max, pct: max? Math.round(pts/max*1000)/10 : null, faits:faits, total:qs.length, complet: faits===qs.length};
}
function pctAxes3(crit, forme){ return AXES3.map(function(_,ai){ return axeScore3(crit,ai,forme).pct; }); }
/* Score par dimension d'accompagnement (8 DIMS), calculé à partir des mêmes réponses : il alimente le PDI */
function pct8From3(crit, forme){
  return DIMS.map(function(_,di){ var pts=0, max=0; q3List(forme).forEach(function(q){ if(q.dim!==di) return; var v=v3(crit,q.id); if(v===null||v==="NA") return; pts+=q.w*Number(v); max+=q.w*3; });
    return max? Math.round(pts/max*1000)/10 : null; });
}
function norm3(p){ if(!p || p.length!==6) return p; return [p[0],p[1],null,p[2],p[3],p[4],p[5],null]; }
/* Segment suggéré : garde-fous (axes juridique ou finances sous 50 %), puis seuils de 50 et 75 % */
function segmentV3(p){ var s=scoreGlobal(p); if(s===null) return null; p=norm3(p);
  if(p[IDX3_JUR]<50 || p[IDX3_FIN]<50) return "A"; if(s<50) return "A"; if(s<=75) return "B"; return "C"; }
function segReasonV3(p){ var s=scoreGlobal(p); if(s===null) return ""; p=norm3(p);
  var j=p[IDX3_JUR]<50, f=p[IDX3_FIN]<50;
  if(j||f) return "Segment A : "+(j?"l'axe juridique et gouvernance ("+pc(p[IDX3_JUR])+")":"")+(j&&f?" et ":"")+(f?"l'axe gestion financière et comptable ("+pc(p[IDX3_FIN])+")":"")+(j&&f?" sont":" est")+" sous 50 % (garde-fou), quel que soit le score global ("+pc(s)+").";
  if(s<50) return "Segment A : le score global ("+pc(s)+") est inférieur à 50 %.";
  if(s<=75) return "Segment B : le score global ("+pc(s)+") est compris entre 50 et 75 %.";
  return "Segment C : le score global ("+pc(s)+") dépasse 75 %."; }
/* Scores par dimension d'accompagnement d'une entreprise ou d'un diagnostic, quelle que soit la grille (null pour l'ancienne grille) */
function pdOf(x){ if(!x) return null; if(x.grille===3) return x.pct8||null; if(x.grille===2) return x.pct||null; return null; }
function critMaxOf(x){ return x && x.grille===3 ? 3 : 4; }
function grilleLabel(g){ return g===3 ? "Précision (0 à 3)" : g===2 ? "360° (0 à 4)" : "Ancienne (1 à 5)"; }

/* États financiers sur deux exercices et ratios (facultatif, axe Finances) */
var ETATS3 = [["ca","Chiffre d'affaires"],["charges","Charges d'exploitation totales"],["rn","Résultat net"],["dap","Dotations aux amortissements"],["cp","Capitaux propres"],["dfin","Dettes financières (emprunts)"],["tb","Total du bilan"],["stocks","Stocks"],["creances","Créances clients"],["treso","Trésorerie (caisse et banque)"],["fourn","Dettes fournisseurs"],["dct","Dettes à court terme (total)"]];
function ratios3(f, prev){
  var g=function(k){ var v=f?f[k]:null; return (v===""||v==null||isNaN(Number(v)))?null:Number(v); };
  var ca=g("ca"), rn=g("rn"), dap=g("dap"), cp=g("cp"), dfin=g("dfin"), tb=g("tb"), st=g("stocks"), cr=g("creances"), tr=g("treso"), fo=g("fourn"), dct=g("dct"), ch=g("charges");
  var caf=rn!=null ? rn+(dap||0) : null, caP=prev&&prev.ca!==""&&prev.ca!=null?Number(prev.ca):null;
  var div=function(a,b){ return (a==null||b==null||b===0)?null:a/b; }, R=[];
  var add=function(id,label,v,fmt,lvl,help){ R.push({id:id,label:label,v:v,fmt:fmt,lvl:v==null?null:lvl(v),help:help}); };
  add("croiss","Croissance du chiffre d'affaires", ca!=null&&caP?(ca-caP)/caP:null,"pct",function(v){return v>=0.05?"good":v>=0?"warn":"crit";},"Par rapport à l'exercice précédent.");
  add("marge","Marge nette",div(rn,ca),"pct",function(v){return v>=0.05?"good":v>=0?"warn":"crit";},"Résultat net / CA. Repère : 5 % ou plus.");
  add("caf","Capacité d'autofinancement",caf,"money",function(v){return v>0?"good":"crit";},"Résultat net + dotations aux amortissements.");
  add("auto","Autonomie financière",div(cp,tb),"pct",function(v){return v>=0.3?"good":v>=0.15?"warn":"crit";},"Capitaux propres / total du bilan. Repère : 30 % ou plus.");
  add("endet","Endettement",(cp!=null&&cp<=0)?(dfin>0?Infinity:null):div(dfin,cp),"x",function(v){return v<=1?"good":v<=2?"warn":"crit";},"Dettes financières / capitaux propres. Repère : 1 ou moins.");
  add("liq","Liquidité générale",div((st||0)+(cr||0)+(tr||0),dct),"x",function(v){return v>=1.2?"good":v>=1?"warn":"crit";},"(Stocks + créances + trésorerie) / dettes à court terme. Repère : 1,2 ou plus.");
  add("dcli","Délai de paiement des clients",div(cr,ca)!=null?div(cr,ca)*360:null,"days",function(v){return v<=60?"good":v<=90?"warn":"crit";},"Créances clients / CA × 360. Repère : 60 jours ou moins.");
  add("dfou","Délai de paiement des fournisseurs",div(fo,ch)!=null?div(fo,ch)*360:null,"days",function(){return "info";},"Dettes fournisseurs / charges × 360.");
  add("remb","Capacité de remboursement",(caf>0&&dfin!=null)?dfin/caf:null,"yrs",function(v){return v<=3?"good":v<=5?"warn":"crit";},"Dettes financières / CAF, en années. Repère : 3 ans ou moins.");
  add("bfr","Besoin en fonds de roulement d'exploitation",(st!=null||cr!=null||fo!=null)?(st||0)+(cr||0)-(fo||0):null,"money",function(){return "info";},"Stocks + créances clients − dettes fournisseurs.");
  return R;
}
function fmtR3(v,f){ if(v==null) return "—"; if(v===Infinity) return "n.s."; var n=function(x,d){ return Number(x).toLocaleString("fr-FR",{maximumFractionDigits:d,minimumFractionDigits:d}).replace(/ | /g," "); };
  return f==="pct"?n(v*100,1)+" %":f==="money"?money(Math.round(v)):f==="x"?n(v,2):f==="days"?n(v,0)+" j":f==="yrs"?n(v,1)+" ans":n(v,0); }

/* Préparation aux financements : prérequis indicatifs observés dans le diagnostic (pas les critères officiels, à vérifier auprès de chaque guichet) */
var GUICHETS3 = [
 {id:"imf", nom:"Institutions de microfinance (IMF, mutuelles)", desc:"Crédit de proximité, souvent accessible aux GIE et aux petites entreprises.", req:[["J1",1],["A1",1],["A2",1],["F4",1]]},
 {id:"banque", nom:"Crédit bancaire classique", desc:"Exige en général des comptes fiables, une relation bancaire et des garanties.", req:[["J1",3],["F1",2],["F2",2],["F3",2],["A1",2],["A2",2],["A4",2],["A5",2]]},
 {id:"fongip", nom:"Garantie FONGIP (via une banque ou une IMF partenaire)", desc:"Garantie partielle du crédit ; le dossier passe par l'établissement prêteur.", req:[["J1",3],["J5",2],["F1",2],["A1",2],["A5",2]]},
 {id:"der", nom:"DER/FJ – entrepreneuriat des femmes et des jeunes", desc:"Cible prioritaire : femmes et jeunes porteurs de projets.", req:[["J1",1],["O1",1],["A5",1]], cible:true},
 {id:"adepme", nom:"ADEPME – appui et mise à niveau", desc:"Accompagnement technique, diagnostic et appui à la formalisation.", req:[["J1",1],["O1",1]]},
 {id:"cps", nom:"Programmes à coûts partagés (ex. FSRP)", desc:"Subvention partielle avec apport ou crédit ; exigences environnementales et sociales.", req:[["J1",3],["A5",3],["A3",2],["A1",2],["P7",1],["O8",1]]},
 {id:"agri", nom:"Financement agricole (ex. LBA)", desc:"Activités agro-sylvo-pastorales et halieutiques.", req:[["J1",2],["A1",1],["P2",2],["A5",2]], agri:true}
];
function eligibilite3(x){
  var agri=/agri|élev|elev|avic|maraî|marai|pêche|peche|halieut|agroalim|sel/i.test(String((x.secteur||"")+" "+(x.activite||"")));
  return GUICHETS3.filter(function(g){ return !g.agri || agri; }).map(function(g){
    var miss=[]; g.req.forEach(function(r){ var v=v3(x.crit, r[0]), q=QBY3[r[0]]; if(!q || !q3Applicable(q, x.forme)) return;
      if(v===null) miss.push(q.s+" (non noté)"); else if(v!=="NA" && Number(v)<r[1]) miss.push(q.s+" : note "+v+", "+r[1]+" attendu"); });
    var n=g.req.length, ok=n-miss.length, r=ok/n;
    return {g:g, miss:miss, ok:ok, n:n, st: r===1?{k:"ok",t:"Prérequis réunis"}: r>=0.6?{k:"warn",t:"Presque prêt"}:{k:"ko",t:"Non prêt"}};
  });
}

/* ================= Plan d'actions de l'entreprise (v1.18, modèle Précision DIAG) =================
   x : {crit, forme, plan:{actions:{id:{t,prio,delai,resp,statut,inc}}, custom:[{id,t,ax,prio,delai,resp,statut,inc}]}}.
   Chaque question notée 0, 1 ou 2 propose sa recommandation ; sont retenues d'office les actions de niveau 0 ou 1 que le PDI accompagne, complétées jusqu'à 12 par celles au plus fort enjeu, et au moins une action pour chaque action du PDI. Priorité : poids × écart (6 et plus : haute, 3 et plus : moyenne). */
var PLAN3_MAX = 12;
function planActions3(x, onlyInc){
  var P=x.plan||{}, A=P.actions||{}, out=[], PD=x.pdi||[];
  var appui=function(k){ for(var i=0;i<PD.length;i++){ var c=PD[i].crits||critsOf({id:PD[i].lib},{grille:3}); if(c.indexOf(k)>=0) return i; } return -1; };
  q3List(x.forme).forEach(function(q){ var v=v3(x.crit,q.id); if(v===null||v==="NA"||Number(v)>=3) return; v=Number(v);
    var raw=q.w*(3-v), o=A[q.id]||{};
    out.push({key:q.id, q:q, v:v, auto:true, ax:axeIdx3(q), t:o.t!=null&&o.t!==""?o.t:q.r, prio:o.prio||(raw>=6?"Haute":raw>=3?"Moyenne":"Basse"), delai:o.delai||DELAIS3[q.d||"M"], resp:o.resp||"", statut:o.statut||"À faire", fait:o.fait||null, inc:o.inc!=null?!!o.inc:null, raw:raw, appui:appui(q.id)}); });
  /* Retenues d'office : les PLAN3_MAX actions de niveau 0 ou 1 au plus fort enjeu (poids × écart) ; les autres restent proposées */
  /* Rang : d'abord les questions de niveau 0 ou 1 que le PDI accompagne, puis l'enjeu (poids × écart) */
  out.filter(function(a){ return a.v<=1; }).sort(function(a,b){ return ((b.appui>=0)-(a.appui>=0)) || b.raw-a.raw || b.q.w-a.q.w; }).forEach(function(a,i){ a.rang=i; });
  var dft=out.filter(function(a){ return a.inc===null; });
  dft.forEach(function(a){ a.inc = a.rang!=null && (a.rang<PLAN3_MAX || a.appui>=0); });
  /* Chaque action du PDI a au moins une action correspondante retenue dans le plan */
  PD.forEach(function(p){ var c=p.crits||critsOf({id:p.lib},{grille:3}), L2=out.filter(function(a){ return c.indexOf(a.key)>=0; });
    if(L2.length && !L2.some(function(a){ return a.inc; })){ var b=L2.filter(function(a){ return dft.indexOf(a)>=0; }).sort(function(x,y){ return y.raw-x.raw; })[0]; if(b){ b.inc=true; if(b.appui<0) b.appui=PD.indexOf(p); } } });
  (P.custom||[]).forEach(function(c){ out.push({key:c.id, auto:false, ax:c.ax==null?0:c.ax, t:c.t||"", prio:c.prio||"Moyenne", delai:c.delai||DELAIS3.M, resp:c.resp||"", statut:c.statut||"À faire", fait:c.fait||null, inc:c.inc!=null?!!c.inc:true, raw:0, appui:-1}); });
  return out.filter(function(a){ return !onlyInc || a.inc; }).sort(function(a,b){ return PRIO3.indexOf(a.prio)-PRIO3.indexOf(b.prio) || b.raw-a.raw; });
}

/* ---------- Suivi du plan d'actions (v1.19) : date limite selon l'échéance, avancement ---------- */
function planDue3(a, base){ var m=/^Court/.test(a.delai)?3:/^Long/.test(a.delai)?12:6; return addDur(base||TODAY, m, "mois"); }
function planOfEnt(e){ return (e && e.grille===3 && e.crit) ? planActions3({crit:e.crit, forme:e.forme, plan:e.plan, pdi:e.pdi}, true) : []; }
function planStats3(e){
  var L=planOfEnt(e), r={n:L.length, fait:0, cours:0, afaire:0, retard:0, L:L};
  L.forEach(function(a){ a.due=planDue3(a, e.diagDate); if(a.statut==="Réalisée") r.fait++; else { if(a.statut==="En cours") r.cours++; else r.afaire++; if(a.due<TODAY) r.retard++; } });
  r.pct=r.n?Math.round(r.fait/r.n*100):null; return r;
}
