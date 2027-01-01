/* Yokkute PME — module « Activités CADE » (version 1.11.1 : rapport de synthèse ou complet ; v1.11 : rapport mensuel, trimestriel, semestriel et annuel avec graphiques, fenêtre « Total des recettes du CADE » ; v1.10.4 : boutons « Voir » et « Modifier » les informations d'un adhérent ; v1.10.3 : bouton « Retirer de la base » avec motif, filtres Doublons possibles et Retirés ; v1.10.2 : la base affiche l'encaissé de la caisse du CADE ; v1.10.1 : base des adhérents = liste CCIAK seule, aperçu d'import sans les montants à recevoir ; v1.10 : recettes comptées à partir du début de la gestion financière du CADE (1er mars 2026), à partir du journal des recettes ; montants « À recevoir » non comptés ; v1.9.2 : conseillers autorisés à importer le journal des recettes et la base, et à modifier le plan ; v1.9.1 : journal des recettes à une feuille par mois, réutilisable chaque année, chaque recette dans sa section ; v1.8.1 : prestations de service par type, clients hors suivi ; v1.8 : import du journal des recettes de la caisse ; v1.7.1 : adhésions gratuites des programmes partenaires ; v1.7 : base des adhérents et cohortes ; v1.6 : recettes de la Plateforme électronique (PE) ; v1.5 : exports PDF / Word / Excel, pilotage ouvert à toute l'équipe).
   Référentiel des 9 axes de la fiche de poste, plan annuel (objectifs), journal des réalisations,
   ventes de cartes d'adhésion et tableau de bord prévu / réalisé.
   Collections Firestore : realisations, adhesions, adherents et recettes_import (lots importés), recettes_pe, cade_param. */
"use strict";
(function(){
var DB = window.YK_DB;
function APP(){ return window.YK_APP; }
function ME(){ return APP().ME; }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function fd(d){ if(!d) return "—"; d=String(d).slice(0,10); var m=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."]; return Number(d.slice(8))+" "+m[Number(d.slice(5,7))-1]+" "+d.slice(0,4); }
function toast(m){ if(window.ykToast) window.ykToast(m); }
function num(v){ var n=Number(String(v==null?"":v).replace(/\s/g,"").replace(",",".")); return isFinite(n)?n:0; }
function ent(n){ return Math.round(n).toLocaleString("fr-FR").replace(/[  ]/g," "); }
function pct(a,b){ return b>0 ? Math.round(a/b*100) : null; }
var SEPT_JOURS = 7*864e5;

/* ================= Référentiel : les 9 axes de la fiche de poste ================= */
/* m : l'action peut générer une recette (montant encaissé) · p : participants · f : financement (montant demandé / obtenu) */
var AXES = [
 {code:"A1", lib:"Accueil, écoute et diagnostic des besoins", ent:"option", note:"Les diagnostics 360° sont comptés automatiquement depuis le module Diagnostic.",
  types:[{t:"Accueil d'un visiteur"},{t:"Entretien d'écoute des besoins"},{t:"Orientation vers un service ou un partenaire"}]},
 {code:"A2", lib:"Plans d'accompagnement individualisés", ent:"oui", note:"Les PDI validés sont comptés automatiquement depuis le module PDI.",
  types:[{t:"Préparation d'un PDI"},{t:"Restitution du PDI au promoteur"},{t:"Révision d'un PDI"}]},
 {code:"A3", lib:"Conseil en gestion, organisation et financement", ent:"oui",
  types:[{t:"Séance de conseil en gestion ou organisation"},{t:"Conseil en financement"},{t:"Business plan",m:1},{t:"Dossier de crédit",m:1},{t:"Agrément local",m:1},{t:"Dossier d'agrément FRA",m:1},{t:"Appui à la formalisation",m:1},{t:"Conseil approfondi (forfait)",m:1}]},
 {code:"A4", lib:"Formations ciblées", ent:"option",
  types:[{t:"Session de formation",p:1,m:1},{t:"Masterclass (MC1 à MC13)",p:1,m:1},{t:"Atelier ou sensibilisation",p:1}]},
 {code:"A5", lib:"Opportunités de financement et de partenariat", ent:"option",
  types:[{t:"Veille sur les opportunités"},{t:"Diffusion d'un appel ou d'une opportunité"},{t:"Positionnement d'entreprises sur une opportunité"}]},
 {code:"A6", lib:"Mises en relation", ent:"oui",
  types:[{t:"Transmission d'un dossier de financement",f:1},{t:"Réponse reçue de l'institution",f:1},{t:"Rencontre entreprise et partenaire technique"}]},
 {code:"A7", lib:"Suivi des parcours et évaluation", ent:"oui", note:"Les visites de suivi saisies sur la fiche entreprise sont comptées automatiquement.",
  types:[{t:"Point d'avancement du PDI"},{t:"Suivi téléphonique"},{t:"Évaluation de fin de parcours"}]},
 {code:"A8", lib:"Gestion de la base de données", ent:"non",
  types:[{t:"Import de la liste des adhérents"},{t:"Mise à jour de fiches entreprises"},{t:"Nettoyage de la base"}]},
 {code:"A9", lib:"Rapports périodiques", ent:"non",
  types:[{t:"Rédaction d'un rapport"},{t:"Transmission du rapport"}]}
];
var INSTITUTIONS = ["BIMAO","FONGIP","DER/FJ","ADEPME","IMF (Baobab, PAMECAS, CMS…)","Banque","Partenaire technique","Autre"];
var MODES = ["Espèces","Wave","Orange Money","Chèque","Virement"];

/* Indicateurs du plan annuel. src : real (journal), diag, pdi, visite (données Yokkute existantes). Cibles : valeurs d'exemple. */
var INDIC = [
 {id:"I01", axe:"A1", lib:"Entreprises accueillies et écoutées", src:"real", types:["Accueil d'un visiteur","Entretien d'écoute des besoins"], def:400},
 {id:"I02", axe:"A1", lib:"Diagnostics 360° réalisés", src:"diag", def:100},
 {id:"I03", axe:"A2", lib:"PDI validés", src:"pdi", def:80},
 {id:"I04", axe:"A3", lib:"Séances de conseil", src:"real", types:["Séance de conseil en gestion ou organisation","Conseil en financement"], def:300},
 {id:"I05", axe:"A3", lib:"Business plans et dossiers de crédit", src:"real", types:["Business plan","Dossier de crédit"], def:40},
 {id:"I06", axe:"A4", lib:"Sessions de formation et masterclasses", src:"real", tout:1, def:24},
 {id:"I07", axe:"A4", lib:"Participants formés", src:"real", tout:1, mesure:"participants", def:600},
 {id:"I08", axe:"A5", lib:"Opportunités diffusées", src:"real", types:["Diffusion d'un appel ou d'une opportunité"], def:20},
 {id:"I09", axe:"A6", lib:"Dossiers transmis aux institutions", src:"real", types:["Transmission d'un dossier de financement"], def:60},
 {id:"I10", axe:"A7", lib:"Visites et points de suivi", src:"visite", types:["Point d'avancement du PDI","Suivi téléphonique"], def:200},
 {id:"I11", axe:"A8", lib:"Mises à jour de la base", src:"real", tout:1, def:12},
 {id:"I12", axe:"A9", lib:"Rapports transmis", src:"real", types:["Transmission du rapport"], def:19}
];
/* Tarifs CCIAK des cartes d'adhésion (version 1.7) : EI et SUARL 3 000 FCFA ; GIE, coopérative, SARL et SA 10 000 FCFA. Cible indicative : 700 cartes par an. */
var CARTES_DEF = [
 {code:"EI", lib:"Entreprise individuelle / SUARL", tarif:3000, cible:600},
 {code:"GIE", lib:"GIE / Coopérative", tarif:10000, cible:90},
 {code:"SOC", lib:"SARL / SA", tarif:10000, cible:10}
];
var CARTES_ANCIENNES = "TPE:10000|PME:25000|GE:100000";
var CAT_LIB = {EI:"Entreprise individuelle / SUARL", GIE:"GIE / Coopérative", SOC:"SARL / SA"};
var PLACES_DEF = 50;
/* Version 1.7.1 : adhésions gratuites, offertes par l'enrôlement d'un programme partenaire, repérées par le coach. Modifiable dans le plan annuel. */
var GRATUITES_DEF = {programme:"Nataal Sine Saloum (NSS)", coachs:["Yatte Diagne","Sophie Diack","Mohammeth Dany Niouky Niouky"]};
/* Plateforme électronique (PE) : catalogue des prestations numériques, tarifs et cibles annuelles d'exemple (modifiables dans le plan annuel). */
/* Version 1.8 : catalogue aligné sur les prestations réelles de la PE (caisse mars–novembre 2026) ; tarifs moyens et cibles d'exemple, modifiables. */
var PE_DEF = [
 {code:"ETQ", lib:"Étiquettes et emballages", tarif:7500, cible:50},
 {code:"CVIS", lib:"Cartes de visite et flyers", tarif:15000, cible:15},
 {code:"COM", lib:"Grand format (bâches, banderoles, kakémonos, tableaux PVC)", tarif:20000, cible:15},
 {code:"PVC", lib:"Cartes PVC et impression de cartes", tarif:2000, cible:20},
 {code:"FACT", lib:"Impressions et papeterie (attestations, factures)", tarif:7500, cible:5},
 {code:"LOGO", lib:"Logo et identité visuelle", tarif:5000, cible:10},
 {code:"RS", lib:"Visuels pour les réseaux sociaux", tarif:15000, cible:10}
];
var PE_ANCIEN = "ETQ:15000|LOGO:25000|FACT:10000|COM:20000|CVIS:10000|RS:15000";
/* Correspondance entre les prestations du journal de caisse et le catalogue PE. */
function peCodeDe(lib){ var k=cle(lib);
  if(/ETIQU/.test(k)) return "ETQ"; if(/LOGO/.test(k)) return "LOGO"; if(/VISITE|FLYER|CDV/.test(k)) return "CVIS";
  if(/BACHE|BANDEROLE|KAKEMONO|TABLEAU|GRAND FORMAT|AFFICHE/.test(k)) return "COM"; if(/PVC|IMPRESSION DE CARTE|IMP CARTE/.test(k)) return "PVC";
  if(/ATTESTATION|FACTURE|PAPETERIE|DEVIS/.test(k)) return "FACT"; if(/RESEAU|VISUEL/.test(k)) return "RS"; return "AUTRE"; }
var PE_AUTRE = {code:"AUTRE", lib:"Autre prestation numérique", tarif:0, cible:0};
var PRESTA_DEF = 10100000, FINANC_DEF = 300000000;
/* v1.25 : prévision financière globale du CADE, répartie entre les trois sources de recettes (parts en %), et catalogue des prestations du CADE
   (tarif × nombre visé, comme la PE). Tarifs d'exemple, à remplacer dans le plan annuel. */
var PREV_DEF = 5000000, PARTS_DEF = {pe:50, cartes:30, presta:20};
var PRESTA_TYPES = ["Business plan","Dossier de crédit","Agrément local","Dossier d'agrément FRA","Appui à la formalisation","Conseil approfondi (forfait)","Formation payante"];
var PRESTA_CAT_DEF = [{ty:"Business plan", tarif:55000, cible:14},{ty:"Dossier de crédit", tarif:25000, cible:2},{ty:"Agrément local", tarif:5000, cible:10},
  {ty:"Dossier d'agrément FRA", tarif:25000, cible:4},{ty:"Appui à la formalisation", tarif:10000, cible:1},{ty:"Conseil approfondi (forfait)", tarif:15000, cible:1},{ty:"Formation payante", tarif:10000, cible:0}];
function ciblePresta(P){ return (P.presta||[]).reduce(function(s,c){ return s+num(c.tarif)*num(c.cible); },0); }

/* ================= Données ================= */
var REAL = [], ADH = [], ADHDOCS = [], LOTS = [], PE = [], PEDOCS = [], RIMP = [], PARAM = {}, ERR = null, PROG = [], SUIVI = {};
function refresh(){ if(APP()) APP().refresh(); }
DB.listen("realisations", function(d){ REAL=d.map(function(x){ x.id=x.id||x._id; return x; }); ERR=null; refresh(); });
DB.listen("adhesions", function(d){ ADHDOCS=d.map(function(x){ x.id=x.id||x._id; return x; }); rebuildAdh(); refresh(); });
/* Version 1.7 : les adhésions importées depuis la liste CCIAK sont rangées par lots mensuels (une douzaine de lectures au lieu d'une par adhérent). */
DB.listen("adherents", function(d){ LOTS=d.map(function(x){ x.id=x.id||x._id; return x; }); rebuildAdh(); refresh(); });
DB.listen("recettes_pe", function(d){ PEDOCS=d.map(function(x){ x.id=x.id||x._id; return x; }); rebuildPE(); refresh(); });
/* Version 1.8 : journal des recettes de la caisse (PE, prestations, renouvellements), importé par lots mensuels. */
DB.listen("recettes_import", function(d){ RIMP=d.map(function(x){ x.id=x.id||x._id; return x; }); rebuildAdh(); rebuildPE(); refresh(); });
DB.listen("cade_param", function(d){ PARAM={}; d.forEach(function(x){ PARAM[x._id]=x; }); rebuildAdh(); rebuildPE(); refresh(); });
DB.listen("programme", function(d){ PROG=d.map(function(x){ x.id=x.id||x._id; return x; }); refresh(); });
DB.listen("suivis", function(d){ SUIVI={}; d.forEach(function(x){ SUIVI[x._id]=x; }); refresh(); });
DB.listen("_error", function(col, err){ if(["realisations","adhesions","adherents","recettes_import","recettes_pe","cade_param","programme","suivis"].indexOf(col)>=0){ ERR=(err && err.code)||"erreur"; refresh(); } });

/* ---- Base des adhérents ---- */
function normForme(f){ var k=cle(f).replace(/[^A-Z ]/g," ").trim();
  if(!k) return ""; if(/COOP/.test(k)) return "Coopérative"; if(/\bGIE\b|G I E/.test(k)) return "GIE"; if(/SUARL/.test(k)) return "SUARL";
  if(/SARL/.test(k)) return "SARL"; if(k==="SA" || /SOCIETE ANONYME/.test(k)) return "SA"; if(/^EI\b|INDIVIDUEL/.test(k)) return "EI"; return String(f).trim(); }
function catDeForme(f){ f=normForme(f); return (f==="GIE"||f==="Coopérative") ? "GIE" : (f==="SARL"||f==="SA") ? "SOC" : "EI"; }
function tarifCat(annee, cat){ var c=plan(annee).cartes.filter(function(x){ return x.code===cat; })[0]; if(c) return num(c.tarif); var d=CARTES_DEF.filter(function(x){ return x.code===cat; })[0]; return d?d.tarif:0; }
function cleNom(x){ return cle(x).replace(/([A-Z])\1+/g,"$1"); }
function gratuiteDe(coach, annee){ var k=cleNom(coach); if(!k) return ""; var G=plan(Number(annee)).gratuites||{};
  return (G.coachs||[]).some(function(c){ var g=cleNom(c); return g && (g===k || k.indexOf(g)===0 || g.indexOf(k)===0); }) ? (G.programme||"Programme partenaire") : ""; }
function montantLigne(l){ var an=String(l.date).slice(0,4); return gratuiteDe(l.coach, an) ? 0 : tarifCat(Number(an), catDeForme(l.forme)); }
function journalImporte(cat){ var out=[]; RIMP.forEach(function(L){ (L.lignes||[]).forEach(function(l){ if(!cat || l.cat===cat) out.push(l); }); }); return out; }
function rebuildPE(){
  PE=PEDOCS.concat(journalImporte("PE").filter(function(l){ return l.paye!==false; }).map(function(l){ var c=peCodeDe(l.pres+" "+l.libelle), cat=plan(Number(String(l.date).slice(0,4))).pe.concat([PE_AUTRE]).filter(function(x){ return x.code===c; })[0];
    return {id:"jr_"+l.n+"_"+l.date, importe:true, date:l.date, entrepriseId:l.mat||"", entrepriseNom:l.client, forme:l.statut||"", coach:l.coach||"", telephone:"", prestation:c, prestationLib:cat?cat.lib:l.pres, quantite:num(l.quantite)||1,
      montant:num(l.montant), modePaiement:l.mode||"", recu:l.recu||"", description:l.libelle||"", statutCommande:"Livrée", livreLe:l.date, statut:"Valide", auteur:"", creeLe:"", creeMs:0}; }));
}
function prestaTypeDe(p){ var k=" "+cle(p).replace(/[^A-Z ]/g," ")+" ";
  if(/ FRA /.test(k)) return "Dossier d'agrément FRA"; if(/BUSINESS| BP /.test(k)) return "Business plan"; if(/AGREMENT|AGREEMENT/.test(k)) return "Agrément local";
  if(/CREDIT/.test(k)) return "Dossier de crédit"; if(/FORMALIS/.test(k)) return "Appui à la formalisation"; if(/CONSEIL/.test(k)) return "Conseil approfondi (forfait)"; if(/FORMATION/.test(k)) return "Formation payante";
  return String(p||"").trim() || "Autre prestation"; }
function prestaImporteesPayees(){ return prestaImportees().filter(function(l){ return l.paye!==false && encaisseDate(l.date); }); }
function prestaImportees(){ return journalImporte("Prestations"); }
/* Version 1.10.3 : « Retirer de la base » (doublon, saisie par erreur). Chaque ligne importée reçoit une clé stable
   (matricule|date#rang) ; les retraits sont gardés dans cade_param/base_retraits avec motif, auteur et date, et sont annulables. */
function retraits(){ var d=PARAM["base_retraits"]; return (d && d.items) || {}; }
/* Version 1.10.4 : « Voir » et « Modifier » les informations d'un adhérent. Les corrections sont gardées dans cade_param/base_modifs
   (par clé de ligne, avec auteur et date) et appliquées à la lecture : elles survivent à un nouvel import de la liste CCIAK. */
var BM_CHAMPS=[["nom","Adhérent (nom affiché)"],["org","Organisation / raison sociale"],["prenom","Prénom du promoteur"],["nomP","Nom du promoteur"],["tel","Téléphone"],
  ["adresse","Adresse"],["commune","Commune"],["activite","Activité"],["coach","Coach"],["forme","Forme juridique"],["mat","Matricule CCIAK"],["date","Date d'adhésion"]];
function modifs(){ var d=PARAM["base_modifs"]; return (d && d.items) || {}; }
function lignesImporteesToutes(){ var out=[], rang={}, R=retraits(), MD=modifs();
  LOTS.forEach(function(L){ (L.lignes||[]).forEach(function(l){ var c={}; for(var k in l) c[k]=l[k];
    var b=(l.mat||("NOM:"+cleNom(l.nom)))+"|"+String(l.date||"").slice(0,10); rang[b]=(rang[b]||0)+1; c._rk=b+"#"+rang[b]; c._retrait=R[c._rk]||null;
    var M=MD[c._rk]; if(M){ BM_CHAMPS.forEach(function(f){ if(M[f[0]]!==undefined) c[f[0]]=M[f[0]]; }); if(M.prenom!==undefined || M.nomP!==undefined) c.prom=[c.prenom,c.nomP].filter(Boolean).join(" "); c._modif={par:M._par, le:M._le}; }
    out.push(c); }); });
  return out; }
function lignesImportees(){ return lignesImporteesToutes().filter(function(l){ return !l._retrait; }); }
function journalDejaAdh(l, vuMat, vuNom){ var a=String(l.date).slice(0,4), k=cleNom(l.client); return !!((l.mat && vuMat[l.mat+"|"+a]) || (k && vuNom[k+"|"+a])); }
/* Recettes des cartes encaissées par le CADE : lignes Adhésion/Renouvellement du journal des recettes (payées)
   + cartes vendues dans l'application qui ne figurent pas déjà dans le journal. La liste CCIAK sert au nombre d'adhérents, pas aux recettes. */
var JREN=[];
function cartesEncaissees(){
  var J=journalImporte().filter(function(l){ return (l.cat==="Adhésion" || l.cat==="Renouvellement") && l.paye!==false && encaisseDate(l.date); });
  var vuMat={}, vuNom={}; J.forEach(function(l){ var a=String(l.date).slice(0,4); if(l.mat) vuMat[l.mat+"|"+a]=1; var k=cleNom(l.client); if(k) vuNom[k+"|"+a]=1; });
  var out=J.map(function(l){ return {date:l.date, categorie:catDeForme(l.statut), nature:l.cat==="Adhésion"?"Nouvelle adhésion":"Renouvellement", montant:num(l.montant), src:"journal", mat:l.mat||"", nom:l.client||"", forme:l.statut||"", coach:l.coach||""}; });
  ADHDOCS.forEach(function(x){ if(x.statut==="Annulée" || !num(x.montant) || !encaisseDate(x.date)) return; var a=String(x.date).slice(0,4), k=cleNom(x.entrepriseNom);
    if((x.matricule && vuMat[x.matricule+"|"+a]) || (k && vuNom[k+"|"+a])) return;
    out.push({date:x.date, categorie:x.categorie, nature:x.nature, montant:num(x.montant), src:"app", mat:x.matricule||x.entrepriseId||"", nom:x.entrepriseNom||""}); });
  return out;
}
/* Montants notés « À recevoir » dans le journal : ni comptés dans les recettes, ni perdus de vue. */
function aRecevoir(inP){ return journalImporte().filter(function(l){ return l.paye===false && inP(l.date); }); }
function rebuildAdh(){
  var deja={}; ADHDOCS.forEach(function(x){ if(x.statut!=="Annulée" && x.matricule) deja[x.matricule+"|"+String(x.date).slice(0,4)]=1; });
  var imp=lignesImportees().filter(function(l){ return l.mat && l.date && !deja[l.mat+"|"+String(l.date).slice(0,4)]; }).map(function(l){
    var cat=catDeForme(l.forme), anMat=Number(String(l.mat).slice(2,6));
    return {id:"imp_"+l.mat+"_"+String(l.date).slice(0,4), importe:true, date:l.date, entrepriseId:"", entrepriseNom:l.nom, matricule:l.mat, categorie:cat, categorieLib:CAT_LIB[cat],
      montant:montantLigne(l), gratuite:gratuiteDe(l.coach, String(l.date).slice(0,4)), nature:(anMat && anMat<Number(String(l.date).slice(0,4))) ? "Renouvellement" : "Nouvelle adhésion", echeance:addDur(l.date,12,"mois"),
      modePaiement:"", recu:"", statut:"Valide", auteur:"", telephone:l.tel||"", forme:l.forme||"", commune:l.commune||"", coach:l.coach||"", prom:l.prom||[l.prenom,l.nomP].filter(Boolean).join(" "), activite:l.activite||""}; });
  /* Renouvellements du journal de caisse absents de la liste CCIAK (une ligne déjà dans la liste n'est pas comptée deux fois). */
  /* Version 1.9 : les adhésions du journal des recettes sont aussi reprises, sauf si l'adhérent figure déjà (matricule ou nom) dans la liste CCIAK ou dans les ventes. */
  var vuMat={}, vuNom={}; imp.concat(ADHDOCS).forEach(function(x){ if(x.statut==="Annulée") return; var a=String(x.date).slice(0,4); if(x.matricule) vuMat[x.matricule+"|"+a]=1; var k=cleNom(x.entrepriseNom); if(k) vuNom[k+"|"+a]=1; });
  var ren=journalImporte().filter(function(l){ return l.cat==="Renouvellement" || l.cat==="Adhésion"; }).filter(function(l){ return l.paye!==false && !journalDejaAdh(l, vuMat, vuNom); }).map(function(l){ var cat=catDeForme(l.statut);
    return {id:"jr_"+l.n+"_"+l.date, importe:true, journal:true, date:l.date, entrepriseId:"", entrepriseNom:l.client, matricule:l.mat||"", categorie:cat, categorieLib:CAT_LIB[cat], montant:num(l.montant),
      nature:l.cat==="Adhésion"?"Nouvelle adhésion":"Renouvellement", echeance:addDur(l.date,12,"mois"), modePaiement:l.mode||"", recu:l.recu||"", statut:"Valide", auteur:"", telephone:"", forme:l.statut||"", gratuite:""}; });
  /* Version 1.10.1 : les lignes de caisse du journal ne s'ajoutent plus à la base des adhérents (elles alimentent seulement les recettes, voir cartesEncaissees). */
  /* Le nom ne sert que si la ligne du journal n'a pas de matricule (homonymes), et chaque ligne du journal ne reclasse qu'une entreprise. */
  var rjM={}, rjN={}; journalImporte("Renouvellement").forEach(function(l){ var a=String(l.date).slice(0,4), k=cleNom(l.client); if(l.mat) rjM[l.mat+"|"+a]=1; else if(k) rjN[k+"|"+a]=(rjN[k+"|"+a]||0)+1; });
  imp.forEach(function(x){ if(x.nature==="Renouvellement") return; var a=String(x.date).slice(0,4), kn=cleNom(x.entrepriseNom)+"|"+a, ok=false;
    if(x.matricule && rjM[x.matricule+"|"+a]){ ok=true; delete rjM[x.matricule+"|"+a]; } else if(cleNom(x.entrepriseNom) && rjN[kn]>0){ ok=true; rjN[kn]--; }
    if(ok){ x.nature="Renouvellement"; x.renJournal=true; } });
  ADH=ADHDOCS.concat(imp); JREN=ren;
}
/* Une ligne par adhérent et par année : liste importée + cartes vendues dans l'application. */
function baseRows(annee, retires){
  var rows=[], vu={};
  (retires ? lignesImporteesToutes().filter(function(l){ return l._retrait; }) : lignesImportees()).forEach(function(l){ if(!l.mat || !l.date) return; var a=String(l.date).slice(0,4); if(annee!=="tous" && a!==String(annee)) return;
    rows.push({rk:l._rk, retrait:l._retrait, modif:l._modif||null, adresseL:l.adresse||"", mat:l.mat, date:l.date, annee:a, nom:l.nom, org:l.org||"", prom:l.prom||"", prenom:l.prenom||"", nomP:l.nomP||"", tel:l.tel||"", adresse:l.adresse||"", commune:l.commune||"", activite:l.activite||"", coach:l.coach||"", forme:l.forme||"", montant:montantLigne(l), gratuite:gratuiteDe(l.coach, a), source:"Liste importée"}); vu[l.mat+"|"+a]=1; });
  if(retires) return rows;
  ADHDOCS.forEach(function(x){ if(x.statut==="Annulée") return; var a=String(x.date).slice(0,4); if(annee!=="tous" && a!==String(annee)) return; var k=(x.matricule||("NOM:"+cle(x.entrepriseNom)))+"|"+a;
    if(vu[k]){ rows.forEach(function(r){ if(r.mat+"|"+r.annee===k){ r.montant=num(x.montant); r.gratuite=""; r.source="Vente enregistrée"; } }); return; } vu[k]=1;
    var e=x.entrepriseId?APP().byId(x.entrepriseId):null;
    rows.push({mat:x.matricule||"", date:x.date, annee:a, nom:x.entrepriseNom, org:e?e.org:"", prom:e?e.prom:"", prenom:e?e.prenom:"", nomP:e?e.nomP:"", tel:e?e.tel:"", adresse:e?e.adresse:"", commune:e?e.commune:"", activite:e?e.activite:"", coach:e?e.coach:"", forme:e?e.forme:(x.categorieLib||""), montant:num(x.montant), source:"Vente enregistrée"}); });
  if(annee==="tous"){ var last={}; rows.forEach(function(r){ var k=r.mat||("NOM:"+cle(r.nom)); if(!last[k] || r.date>last[k].date) last[k]=r; }); rows=Object.keys(last).map(function(k){ return last[k]; }); }
  return rows;
}
function suiviDe(mat){ var e=mat?APP().byId(mat):null; if(!e) return null; return e; }
function suiviesCohorte(annee){ return APP().ENT.filter(function(e){ return String(e.cohorte||"")===String(annee); }).length; }

function refDoc(){ return PARAM.referentiel || {types:{}}; }
function axe(code){ for(var i=0;i<AXES.length;i++) if(AXES[i].code===code) return AXES[i]; return null; }
function typesOf(code){ var a=axe(code); if(!a) return []; return a.types.concat((refDoc().types||{})[code]||[]); }
function typeOf(code, t){ if(/^Masterclass \(MC1 à MC1\d\)$/.test(t||"")) t="Masterclass (MC1 à MC13)"; var L=typesOf(code); for(var i=0;i<L.length;i++) if(L[i].t===t) return L[i]; return {t:t}; }
function plan(annee){
  var p=PARAM["annee_"+annee], cib={};
  INDIC.forEach(function(i){ cib[i.id]=(p && p.cibles && p.cibles[i.id]!=null) ? Number(p.cibles[i.id]) : i.def; });
  var o={annee:annee, existe:!!p, cibles:cib, cartes:(p && p.cartes && p.cartes.map(function(c){ return c.code+":"+c.tarif; }).join("|")!==CARTES_ANCIENNES) ? p.cartes : JSON.parse(JSON.stringify(CARTES_DEF)), places:(p && p.places!=null) ? num(p.places) : PLACES_DEF, gratuites:(p && p.gratuites) || JSON.parse(JSON.stringify(GRATUITES_DEF)), pe:(p && p.pe && p.pe.map(function(c){ return c.code+":"+c.tarif; }).join("|")!==PE_ANCIEN) ? p.pe : JSON.parse(JSON.stringify(PE_DEF)),
    presta:prestaDe(p), financements:(p && p.financements!=null) ? Number(p.financements) : FINANC_DEF,
    debutFin:(p && p.debutFin) || debutFinDef(annee), majLe:p && p.majLe, majPar:p && p.majPar};
  o.prestations=ciblePresta(o);
  var tt=cibleCartes(o)+ciblePE(o)+o.prestations;
  o.prevision=(p && p.prevision!=null) ? num(p.prevision) : (p ? tt : PREV_DEF);
  o.parts=(p && p.parts) ? {pe:num(p.parts.pe), cartes:num(p.parts.cartes), presta:num(p.parts.presta)}
    : (p && tt) ? {pe:Math.round(ciblePE(o)/tt*100), cartes:Math.round(cibleCartes(o)/tt*100), presta:Math.round(o.prestations/tt*100)} : JSON.parse(JSON.stringify(PARTS_DEF));
  /* v1.26 : une fois la prévision enregistrée, l'objectif de chaque source = prévision × part ; sinon, somme du détail (tarif × nombre visé). */
  o.prevFixe=!!(p && p.prevision!=null && p.parts);
  o.objPE=o.prevFixe ? Math.round(o.prevision*num(o.parts.pe)/100) : ciblePE(o);
  o.objCartes=o.prevFixe ? Math.round(o.prevision*num(o.parts.cartes)/100) : cibleCartes(o);
  o.objPresta=o.prevFixe ? Math.round(o.prevision*num(o.parts.presta)/100) : o.prestations;
  return o;
}
/* Version 1.10 : les recettes (objectif financier) ne comptent qu'à partir du début de la gestion financière par le CADE (1er mars en 2026). */
function debutFinDef(annee){ return Number(annee)===2026 ? "2026-03-01" : annee+"-01-01"; }
function debutFin(d){ var a=Number(String(d||"").slice(0,4)); return a ? plan(a).debutFin : ""; }
function encaisseDate(d){ d=String(d||"").slice(0,10); return !!d && d>=debutFin(d); }
function cibleCartes(P){ return P.cartes.reduce(function(s,c){ return s+num(c.tarif)*num(c.cible); },0); }
function ciblePE(P){ return (P.pe||[]).reduce(function(s,c){ return s+num(c.tarif)*num(c.cible); },0); }
function valides(L){ return L.filter(function(x){ return x.statut!=="Annulée"; }); }
function somme(L){ return L.reduce(function(s,x){ return s+num(x.montant); },0); }

/* ================= Droits ================= */
function role(){ return ME() ? ME().role : ""; }
function isOwner(){ return role()==="proprietaire"; }
function isMgr(){ return role()==="proprietaire" || role()==="chef"; }
function isAccueil(){ return role()==="accueil"; }
/* Version 1.9.2 : les conseillers importent et modifient aussi le journal des recettes, la base des adhérents et le plan annuel (chaque import et chaque plan garde le nom de son auteur). */
function canImporter(){ return isConsLike(); }
function isConsLike(){ return role()==="proprietaire" || role()==="chef" || role()==="conseiller"; }
function canSaisir(){ return isConsLike() || isAccueil(); }
function isPE(){ return role()==="pe"; }
/* Recettes PE : saisies par l'agent PE, l'accueil / caisse, les conseillers, le responsable portefeuille et le propriétaire. */
function canSaisirPE(){ return canSaisir() || isPE(); }
function canEditPE(x){ return isMgr() || (canSaisirPE() && x.auteur===ME().email && recent(x)); }
/* Version 1.5 : tableaux de bord et pilotage visibles par toute l'équipe, pour un suivi participatif. */
function canVoirEquipe(){ return !!ME(); }
function recent(x){ return x.creeMs && (Date.now()-x.creeMs) < SEPT_JOURS; }
function canEditDoc(x){ return isMgr() || (canSaisir() && x.auteur===ME().email && recent(x)); }
function axesSaisissables(){ return isAccueil() ? AXES.filter(function(a){ return a.code==="A1"; }) : AXES; }

/* ================= Périodes ================= */
/* Années proposées : de 2026 (mise en service) à l'année prochaine, plus toute année où des données existent. */
function annees(){
  var y=Number(TODAY.slice(0,4)), set={}; for(var a=2026; a<=y+1; a++) set[a]=1;
  REAL.concat(ADH, PE).forEach(function(x){ var z=Number(String(x.date||"").slice(0,4)); if(z>2000) set[z]=1; });
  Object.keys(PARAM).forEach(function(k){ var m=k.match(/^annee_(\d{4})$/); if(m) set[Number(m[1])]=1; });
  return Object.keys(set).map(Number).sort();
}
function yearOpts(cur){ var L=annees(); if(L.indexOf(cur)<0){ L.push(cur); L.sort(); } return L.map(function(z){ return '<option'+(z===cur?" selected":"")+'>'+z+'</option>'; }).join(""); }
var MOISN=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
var C = {tab:"tableau", per:{type:"annee", annee:Number(TODAY.slice(0,4)), idx:Number(TODAY.slice(5,7))}, form:null, adh:null, jf:{axe:"", qui:"", q:""},
         planEdit:null, planAnnee:Number(TODAY.slice(0,4)), ntype:null, annuler:null, caisse:{date:TODAY, tous:false}};
function periode(r){
  var y=r.annee, a, b, lab, mois;
  function fin(yy,mm){ return new Date(Date.UTC(yy,mm,0)).toISOString().slice(0,10); }
  function p2(n){ return String(n).padStart(2,"0"); }
  if(r.type==="mois"){ a=y+"-"+p2(r.idx)+"-01"; b=fin(y,r.idx); lab=MOISN[r.idx-1]+" "+y; mois=1; }
  else if(r.type==="trimestre"){ var m0=(r.idx-1)*3+1; a=y+"-"+p2(m0)+"-01"; b=fin(y,m0+2); lab=["1er","2e","3e","4e"][r.idx-1]+" trimestre "+y; mois=3; }
  else if(r.type==="semestre"){ var s0=r.idx===1?1:7; a=y+"-"+p2(s0)+"-01"; b=fin(y,s0+5); lab=(r.idx===1?"1er":"2e")+" semestre "+y; mois=6; }
  else { a=y+"-01-01"; b=y+"-12-31"; lab="Année "+y; mois=12; }
  var dF=String(plan(y).debutFin||""), mF=dF.slice(0,4)===String(y) ? Number(dF.slice(5,7))||1 : 1, ms=Number(a.slice(5,7)), me=Number(b.slice(5,7));
  return {debut:a, fin:b, label:lab, part:mois/12, partR:Math.max(0, me-Math.max(ms,mF)+1)/(12-mF+1), mF:mF};
}
/* Part de la période déjà écoulée (pour la trajectoire et la projection). */
function ecoule(P){
  if(TODAY<P.debut) return 0; if(TODAY>=P.fin) return 1;
  return (Date.parse(TODAY)-Date.parse(P.debut)+864e5)/(Date.parse(P.fin)-Date.parse(P.debut)+864e5);
}

/* ================= Calculs ================= */
function calc(per){
  var P=periode(per), inP=function(d){ d=String(d||"").slice(0,10); return d && d>=P.debut && d<=P.fin; };
  var ENT=APP().ENT, R=REAL.filter(function(r){ return inP(r.date); });
  var out={P:P, ind:{}, R:R};
  INDIC.forEach(function(i){
    var v=0;
    if(i.src==="diag") ENT.forEach(function(e){ (e.diags||[]).forEach(function(d){ if(inP(d.date)) v++; }); });
    else if(i.src==="pdi") ENT.forEach(function(e){ if(inP(e.pdiValide)) v++; });
    if(i.src==="visite") ENT.forEach(function(e){ (e.visites||[]).forEach(function(x){ if(inP(x.date)) v++; }); });
    if(i.src==="real" || i.src==="visite") R.forEach(function(r){
      if(r.axe!==i.axe) return; if(!i.tout && (i.types||[]).indexOf(r.type)<0) return;
      v += i.mesure==="participants" ? num(r.participants) : 1; });
    /* Business plans repris du journal de caisse (une ligne « 15000*15 » compte 15 business plans). */
    if(i.id==="I05") prestaImportees().forEach(function(l){ var ty=prestaTypeDe(l.pres); if(inP(l.date) && (ty==="Business plan" || ty==="Dossier de crédit")) v += num(l.quantite)||1; });
    out.ind[i.id]=v;
  });
  var A=ADH.filter(function(x){ return x.statut!=="Annulée" && inP(x.date); });
  out.cartesNb=A.length; out.cartesEnc=cartesEncaissees().filter(function(x){ return inP(x.date); }); out.cartes=out.cartesEnc.reduce(function(s,x){ return s+x.montant; },0);
  out.debutFin=debutFin(P.debut); out.aRecevoir=aRecevoir(inP);
  out.cartesNouv=A.filter(function(x){ return x.nature!=="Renouvellement"; }).length;
  out.cartesGrat=A.filter(function(x){ return x.gratuite; }).length;
  var Q=valides(PE).filter(function(x){ return inP(x.date) && encaisseDate(x.date); });
  out.peNb=Q.length; out.pe=somme(Q); out.peQte=Q.reduce(function(s,x){ return s+(num(x.quantite)||1); },0);
  out.prestaJ=prestaImporteesPayees().filter(function(l){ return inP(l.date); });
  var pt={}; R.forEach(function(r){ if(num(r.montant)>0 && encaisseDate(r.date)){ var k=r.type||"Autre prestation"; var o=pt[k]||(pt[k]={type:k, n:0, mt:0}); o.n++; o.mt+=num(r.montant); } });
  out.prestaJ.forEach(function(l){ var k=prestaTypeDe(l.pres);
    var o=pt[k]||(pt[k]={type:k, n:0, mt:0}); o.n+=num(l.quantite)||1; o.mt+=num(l.montant); });
  out.prestaParType=Object.keys(pt).map(function(k){ return pt[k]; }).sort(function(a,b){ return b.mt-a.mt; });
  out.presta=R.reduce(function(s,r){ return s+(encaisseDate(r.date)?num(r.montant):0); },0)+out.prestaJ.reduce(function(s,l){ return s+num(l.montant); },0);
  out.financ=R.reduce(function(s,r){ return s+num(r.montantObtenu); },0);
  out.demande=R.reduce(function(s,r){ return s+num(r.montantDemande); },0);
  out.parAuteur={}; R.forEach(function(r){ out.parAuteur[r.auteur]=(out.parAuteur[r.auteur]||0)+1; });
  return out;
}
/* Cartes arrivant à échéance dans les 30 jours ou échues depuis moins de 60 jours, sans renouvellement enregistré. */
function aRelancer(){
  var last={};
  ADH.concat(JREN).forEach(function(x){ if(x.statut==="Annulée") return; var k=x.matricule||("NOM:"+cle(x.entrepriseNom)); if(!last[k] || (x.echeance||"")>(last[k].echeance||"")) last[k]=x; });
  var lo=addDur(TODAY,-60,"jours"), hi=addDur(TODAY,30,"jours");
  return Object.keys(last).map(function(k){ return last[k]; }).filter(function(x){ return x.echeance && x.echeance>=lo && x.echeance<=hi; })
    .sort(function(a,b){ return a.echeance<b.echeance?-1:1; });
}

/* ================= Composants ================= */
function couleur(t){ return t==null ? "var(--muted)" : t>=90 ? "var(--good)" : t>=60 ? "var(--warn)" : "var(--bad)"; }
function barre(t){ var w=Math.max(0,Math.min(100,t||0)); return '<div class="bar" style="min-width:90px"><span style="width:'+w+'%;background:'+couleur(t)+'"></span></div>'; }
function tabList(){
  var T=[];
  if(isConsLike()) T.push(["moi","Mon espace"]);
  if(isPE()) T.push(["pe","Recettes PE"],["presta","Recettes prestations CADE"]);
  if(canSaisirPE()) T.push(["caisse","Accueil / caisse"]);
  T.push(["tableau","Tableau de bord"]);
  T.push(["prog","Programmation mensuelle"]);
  if(canVoirEquipe()) T.push(["equipe","Pilotage de l'équipe"]);
  T.push(["journal","Journal des activités"],["cartes","Cartes d'adhésion"],["base","Base des adhérents"]);
  if(!isPE()) T.push(["pe","Recettes PE"],["presta","Recettes prestations CADE"]);
  T.push(["plan","Plan annuel et référentiel"]);
  return T;
}
function tabs(){
  var T=tabList();
  return '<div class="row segtabs">'+T.map(function(x){ return '<button class="btn sm'+(C.tab===x[0]?" primary":" ghost")+'" data-act="c_tab" data-v="'+x[0]+'">'+x[1]+'</button>'; }).join("")+'</div>';
}
function perSelect(){
  var p=C.per, idx="";
  if(p.type==="mois") idx=MOISN.map(function(m,i){ return '<option value="'+(i+1)+'"'+(p.idx===i+1?" selected":"")+'>'+m+'</option>'; }).join("");
  else if(p.type==="trimestre") idx=[1,2,3,4].map(function(i){ return '<option value="'+i+'"'+(p.idx===i?" selected":"")+'>T'+i+'</option>'; }).join("");
  else if(p.type==="semestre") idx=[1,2].map(function(i){ return '<option value="'+i+'"'+(p.idx===i?" selected":"")+'>S'+i+'</option>'; }).join("");
  return '<div class="card"><div class="filters" style="grid-template-columns:1fr 1fr 1fr"><label class="f">Période<select id="c_ptype">'+
    [["mois","Mois"],["trimestre","Trimestre"],["semestre","Semestre"],["annee","Année"]].map(function(x){ return '<option value="'+x[0]+'"'+(p.type===x[0]?" selected":"")+'>'+x[1]+'</option>'; }).join("")+'</select></label>'+
    (idx?'<label class="f">Lequel<select id="c_pidx">'+idx+'</select></label>':'<div></div>')+
    '<label class="f">Année<select id="c_pan">'+yearOpts(p.annee)+'</select></label></div></div>';
}
function entList(){
  return '<datalist id="c_ents">'+APP().ENT.slice().sort(function(a,b){ return a.nom<b.nom?-1:1; }).map(function(e){ return '<option value="'+esc(e.nom+" · "+e.id)+'"></option>'; }).join("")+'</datalist>';
}
function adhList(){ var vu={}, o=[];
  APP().ENT.forEach(function(e){ if(e.id && !vu[e.id]){ vu[e.id]=1; o.push(e.nom+" · "+e.id); } });
  baseRows("tous").forEach(function(r){ if(r.mat && !vu[r.mat]){ vu[r.mat]=1; o.push(r.nom+" · "+r.mat); } });
  return '<datalist id="c_adhs">'+o.sort().map(function(v){ return '<option value="'+esc(v)+'"></option>'; }).join("")+'</datalist>'; }
function baseFromText(txt){ var m=String(txt||"").match(/·\s*([^·]+)$/); if(!m) return null; var id=m[1].trim(), L=baseRows("tous"); for(var i=0;i<L.length;i++) if(L[i].mat===id) return L[i]; return null; }
function entFromText(txt){
  var s=String(txt||"").trim(), m=s.match(/·\s*([^·]+)$/), ENT=APP().ENT;
  if(m){ var id=m[1].trim(); for(var i=0;i<ENT.length;i++) if(ENT[i].id===id) return ENT[i]; }
  for(var j=0;j<ENT.length;j++) if(cle(ENT[j].nom)===cle(s) || ENT[j].id===s) return ENT[j];
  return null;
}
function rulesWarn(){
  return ERR ? '<div class="warnbox"><b>Accès refusé par la base ('+esc(ERR)+').</b><span class="small">Les règles Firestore n\'ont pas encore été mises à jour pour la version 1.2. Recopiez le fichier firestore.rules dans Firebase › Firestore Database › Règles › Publier, puis rechargez la page.</span></div>' : "";
}

/* ================= Version 1.27 : synthèse visuelle du tableau de bord (filtres croisés, graphiques cliquables) =================
   Chaque recette, adhésion et activité de la période devient une fiche portant les informations de l'adhérent (commune, secteur, forme, coach,
   programme). Un clic sur un graphique filtre tous les autres. Une recette ou une activité sans adhérent reconnu reste comptée, sous « Non rattaché ». */
var V27_ATTR=[["commune","Commune"],["secteur","Secteur"],["forme","Forme juridique"],["coach","Coach"],["prog","Programme"]];
var V27_LIB={mois:"Période", src:"Source de recettes", prog:"Programme", axe:"Axe", commune:"Commune", secteur:"Secteur", forme:"Forme juridique", coach:"Coach"};
var V27_SRC={cartes:"Cartes d'adhésion", pe:"Plateforme électronique", presta:"Prestations du CADE"};
var V27_MES=[["rec","Recettes"],["adh","Adhésions"],["act","Activités"]];
var V27_MEMO=null;
var V27_IC='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
function vF27(){ return C.vf || (C.vf={}); }
function vTitre27(s, mots){ s=String(s||"").trim().replace(/\s+/g," ").toLowerCase(); return mots ? s.replace(/(^|[\s'’\-])(\S)/g, function(_,a,b){ return a+b.toUpperCase(); }).replace(/ (Du|De|Des|La|Le) /g, function(m){ return m.toLowerCase(); }) : s.charAt(0).toUpperCase()+s.slice(1); }
function vCle27(s){ return cle(s).replace(/\s+/g," ").trim(); }
function vAttr27(o, annee){ var f=normForme(o.forme), g=o.gratuite || gratuiteDe(o.coach, annee);
  return {commune:vCle27(o.commune), secteur:vCle27(o.activite), forme:f||"EI", coach:vCle27(o.coach), prog:g?"nss":"hors", lib:{commune:vTitre27(o.commune,1), secteur:vTitre27(o.activite), forme:f||"EI", coach:vTitre27(o.coach,1)}}; }
/* Recherche de l'adhérent : par matricule, sinon par nom si ce nom ne désigne qu'un seul adhérent (homonymes écartés). */
function vIndex27(){
  var M={}, N={}, nom=function(n, x, id){ var k=cleNom(n); if(!k) return; if(!N[k]) N[k]={x:x, id:id}; else if(N[k].id!==id) N[k].x=null; };
  baseRows("tous").forEach(function(r){ var id=r.mat||("NOM:"+cleNom(r.nom)); if(r.mat) M[r.mat]=r; [r.nom, r.org, r.prom].forEach(function(n){ nom(n, r, id); }); });
  APP().ENT.forEach(function(e){ if(!e.id) return; if(!M[e.id]) M[e.id]=e; [e.nom, e.org, e.prom].forEach(function(n){ nom(n, M[e.id], e.id); }); });
  return function(mat, n){ if(mat && M[mat]) return M[mat]; var k=cleNom(n); return (k && N[k] && N[k].x) || null; };
}
/* Regroupement dans le temps : par mois, ou par semaine quand la période choisie est un seul mois. */
function vTemps27(P){
  var y=P.debut.slice(0,4), m0=Number(P.debut.slice(5,7)), m1=Number(P.fin.slice(5,7)), L=[];
  if(m0===m1){ var fin=Number(P.fin.slice(8,10)), mo=MOISN[m0-1].toLowerCase();
    [[1,7],[8,14],[15,21],[22,28],[29,fin]].forEach(function(s,i){ if(s[0]<=fin) L.push({k:"s"+(i+1), court:s[0]===s[1]?String(s[0]):s[0]+"–"+s[1], lib:s[0]===s[1]?"Le "+s[0]+" "+mo:"Du "+s[0]+" au "+s[1]+" "+mo}); });
    return {L:L, sem:true, de:function(d){ return "s"+Math.min(5, Math.floor((Number(String(d).slice(8,10))-1)/7)+1); }}; }
  for(var m=m0;m<=m1;m++) L.push({k:"m"+m, m:m, court:MOIS_COURTS[m-1], lib:MOISN[m-1]+" "+y});
  return {L:L, sem:false, de:function(d){ return "m"+Number(String(d).slice(5,7)); }};
}
function vDonnees27(K, P, Pl){
  var inP=function(d){ d=String(d||"").slice(0,10); return d && d>=P.debut && d<=P.fin; }, T=vTemps27(P), qui=vIndex27(), lib={commune:{}, secteur:{}, forme:{}, coach:{}}, an=Number(P.debut.slice(0,4));
  var fiche=function(o, a){ var z={d:String(o.d).slice(0,10), nom:o.nom||"", n:o.n==null?1:o.n, mt:num(o.mt), det:o.det||"", src:o.src||"", axe:o.axe||"", part:num(o.part), i07:!!o.i07, fin:num(o.fin), mois:T.de(o.d), rat:!!a && !a.partiel};
    V27_ATTR.forEach(function(t){ var k=t[0]; z[k]=(a && a[k]) || "?"; if(lib[k] && a && a[k] && !lib[k][a[k]]) lib[k][a[k]]=a.lib[k]; }); return z; };
  /* Client absent de la base : on garde la forme juridique et le coach notés dans le journal des recettes ; commune, secteur et programme restent inconnus. */
  var coachs={}; baseRows("tous").forEach(function(r){ if(r.coach) coachs[cleNom(r.coach)]=r.coach; });
  var attr=function(mat, nom, forme, coach){ var r=qui(mat, nom); if(r) return vAttr27(r, an); if(!forme && !coach) return null;
    var co=coachs[cleNom(coach)]||coach||"", z=vAttr27({forme:forme, coach:co}, an); z.prog=""; if(!forme) z.forme=""; z.partiel=true; return z; };
  var rec=K.cartesEnc.map(function(x){ return fiche({d:x.date, nom:x.nom, mt:x.montant, src:"cartes", det:x.nature}, attr(x.mat, x.nom, x.forme, x.coach)); });
  valides(PE).forEach(function(x){ if(inP(x.date) && encaisseDate(x.date)) rec.push(fiche({d:x.date, nom:x.entrepriseNom, mt:x.montant, src:"pe", det:x.prestationLib}, attr(x.entrepriseId, x.entrepriseNom, x.forme, x.coach))); });
  K.R.forEach(function(r){ if(num(r.montant)>0 && encaisseDate(r.date)) rec.push(fiche({d:r.date, nom:r.entrepriseNom, mt:r.montant, src:"presta", det:r.type}, attr(r.entrepriseId||r.matricule, r.entrepriseNom))); });
  K.prestaJ.forEach(function(l){ rec.push(fiche({d:l.date, nom:l.client, mt:l.montant, src:"presta", det:prestaTypeDe(l.pres)}, attr(l.mat, l.client, l.statut, l.coach))); });
  var adh=adhPeriode(P, Pl).V.map(function(x){ var direct=x.commune||x.coach||x.activite;
    var z=fiche({d:x.date, nom:x.entrepriseNom, mt:x.montant, det:x.nature==="Renouvellement"?"Renouvellement":"Nouvelle adhésion"}, direct ? vAttr27(x, an) : attr(x.matricule||x.entrepriseId, x.entrepriseNom, x.forme, x.coach));
    z.prog=x.gratuite?"nss":"hors"; return z; }); /* même règle que le reste de l'application : une adhésion du programme est une adhésion gratuite */
  var i07=INDIC.filter(function(i){ return i.id==="I07"; })[0];
  var act=K.R.map(function(r){ return fiche({d:r.date, nom:r.entrepriseNom, axe:r.axe, det:r.type, part:r.participants, i07:r.axe===i07.axe, fin:r.montantObtenu}, attr(r.entrepriseId||r.matricule, r.entrepriseNom)); });
  var ent=APP().ENT.map(function(e){ var z=fiche({d:P.debut, nom:e.nom}, vAttr27(e, an)); z.mois=""; z.vis=(e.visites||[]).filter(function(v){ return inP(v.date); }).map(function(v){ return T.de(v.date); }); return z; });
  return {T:T, rec:rec, adh:adh, act:act, ent:ent, lib:lib};
}
function vLibVal27(D, d, k){
  if(k==="?") return C.vm==="adh" ? "Non renseigné" : "Non rattaché";
  if(d==="mois"){ var t=D.T.L.filter(function(x){ return x.k===k; })[0]; return t ? t.lib : k; }
  if(d==="src") return V27_SRC[k]||k;
  if(d==="prog") return k==="nss" ? progGrat(plan(C.per.annee)).court : "Hors programme";
  if(d==="axe"){ var a=axe(k); return k+(a?" · "+a.lib:""); }
  return (D.lib[d]||{})[k] || k;
}
/* Un filtre ne s'applique qu'aux données qui portent l'information : la source aux recettes, l'axe aux activités. */
function vPasse27(x, jeu, sauf){ var F=vF27(); return Object.keys(F).every(function(d){ if(!F[d] || d===sauf) return true; if(d==="src" && jeu!=="rec") return true; if(d==="axe" && jeu!=="act") return true; if(d==="mois" && jeu==="ent") return true; return x[d]===F[d]; }); }
function vFiltre27(D, jeu, sauf){ return D[jeu].filter(function(x){ return vPasse27(x, jeu, sauf); }); }
function vCompact27(v){ return v>=1e6 ? (Math.round(v/1e4)/100).toLocaleString("fr-FR")+" M" : v>=1e4 ? Math.round(v/1e3)+" k" : ent(v); }
function vSom27(L, c){ return L.reduce(function(s,x){ return s+x[c]; },0); }
function vUnite27(v, mes){ return mes==="rec" ? ent(v)+" FCFA" : mes==="adh" ? ent(v)+" adhésion"+(v>1?"s":"") : ent(v)+" activité"+(v>1?"s":""); }
function vGroupe27(L, d, mes){ var G={}; L.forEach(function(x){ var k=x[d]; G[k]=(G[k]||0)+(mes==="rec"?x.mt:1); }); return G; }
function vBtn27(d, k, tip, sel){ return 'type="button" data-act="c_vset" data-d="'+d+'" data-k="'+esc(k)+'" aria-pressed="'+(sel?"true":"false")+'" data-tip="'+esc(tip)+'"'; }

function vTuiles27(D, K, P, Pl){
  return '<div class="vx-ks">'+vDonTuiles27(D,K,P,Pl).map(function(o){ return '<div class="vx-k"><span class="vx-kl">'+o.lib+'</span><b class="vx-kv num">'+o.val+(o.unite?' <small>'+o.unite+'</small>':'')+'</b>'+(o.t!=null?barre(o.t)+'<span class="small"><b style="color:'+couleur(o.t)+'">'+o.t+' %</b> '+o.note+'</span>':'<span class="small muted">'+o.note+'</span>')+'</div>'; }).join("")+'</div>';
}
function vDonTuiles27(D, K, P, Pl){
  var F=vF27(), act=Object.keys(F).filter(function(d){ return F[d]; }), libre=!act.length;
  var R=vFiltre27(D,"rec"), A=vFiltre27(D,"adh"), X=vFiltre27(D,"act"), E=vFiltre27(D,"ent");
  var tuile=function(lib, val, unite, t, note){ return {lib:lib, val:val, unite:unite, t:t, note:note}; };
  var partDe=function(v, tot, quoi){ return (tot>0?nf(Math.round(v/tot*1000)/10)+" % "+quoi+" ("+ent(tot)+")":"Rien sur la période"); };
  var tR=vSom27(D.rec,"mt"), vR=vSom27(R,"mt"), cR=(Pl.objCartes+Pl.objPE+Pl.objPresta)*P.partR;
  var nEnc=K.cartesEnc.length, cC=Pl.cartes.reduce(function(s,c){ return s+num(c.cible); },0)*P.partR;
  var ind=INDIC.map(function(i){ return pct(K.ind[i.id], Math.round(Pl.cibles[i.id]*P.part*10)/10); }).filter(function(t){ return t!=null; }), ok=ind.filter(function(t){ return t>=90; }).length;
  var pT=D.act.filter(function(x){ return x.i07; }), pF=vSom27(X.filter(function(x){ return x.i07; }),"part"), cP=Pl.cibles.I07*P.part;
  var fF=vSom27(X,"fin"), cF=Pl.financements*P.part, vis=E.filter(function(x){ return F.mois ? x.vis.indexOf(F.mois)>=0 : x.vis.length; }).length;
  return [
    tuile("Recettes encaissées", ent(vR), "FCFA", libre?pct(vR,cR):null, libre?(cR>0?"de la cible ("+ent(cR)+")":"Pas de cible sur la période"):partDe(vR,tR,"des recettes")),
    tuile("Adhésions", ent(A.length), "", libre?pct(nEnc,cC):null, libre?(cC>0?"des cartes payantes visées ("+nEnc+" encaissées sur "+ent(cC)+")":"Pas de cible sur la période"):partDe(A.length,D.adh.length,"des adhésions")),
    tuile("Entreprises suivies", ent(E.length), "", null, (libre?"Portefeuille à ce jour":"sur "+ent(D.ent.length)+" au portefeuille")+" · "+vis+" visitée"+(vis>1?"s":"")+" sur la période"),
    tuile("Activités saisies", ent(X.length), "", null, libre?ok+" indicateur"+(ok>1?"s":"")+" sur "+ind.length+" à 90 % de la cible ou plus":partDe(X.length,D.act.length,"des activités")),
    tuile("Participants formés", ent(pF), "", libre?pct(pF,cP):null, libre?"de la cible ("+ent(cP)+")":partDe(pF,vSom27(pT,"part"),"des participants")),
    tuile("Financements obtenus", ent(fF), "FCFA", libre?pct(fF,cF):null, libre?"de la cible ("+ent(cF)+")":partDe(fF,vSom27(D.act,"fin"),"des financements"))];
}
/* Colonnes par mois (ou par semaine) : empilées par source pour les recettes, par programme pour les adhésions. */
function vSeries27(mes){ return mes==="rec" ? [["src","cartes",1],["src","pe",2],["src","presta",3]] : mes==="adh" ? [["prog","hors",1],["prog","nss",2],["prog","?",0]] : [["","",1]]; }
function vDonCol27(D, mes, P, Pl){
  var F=vF27(), L=vFiltre27(D, mes, "mois"), S=vSeries27(mes), libre=!Object.keys(F).some(function(d){ return F[d]; }), val=function(x){ return mes==="rec"?x.mt:1; };
  var cols=D.T.L.map(function(t){ var X=L.filter(function(x){ return x.mois===t.k; }); return {t:t, tot:X.reduce(function(s,x){ return s+val(x); },0), v:S.map(function(s){ return X.filter(function(x){ return !s[0] || x[s[0]]===s[1]; }).reduce(function(a,x){ return a+val(x); },0); })}; });
  var mF=P.mF||1, cib=(mes==="rec" && libre && !D.T.sem) ? (Pl.objCartes+Pl.objPE+Pl.objPresta)/(12-mF+1) : 0;
  var mx=Math.max.apply(null, cols.map(function(c){ return c.tot; }).concat([cib,1]))*1.02;
  var i0=cols.map(function(c){ return c.t.m>=mF; }).indexOf(true);
  return {S:S, cols:cols, cib:cib, mx:mx, i0:i0};
}
function vColonnes27(D, mes, P, Pl){
  var F=vF27(), o=vDonCol27(D,mes,P,Pl), S=o.S, cols=o.cols, cib=o.cib, mx=o.mx, i0=o.i0, mF=P.mF||1;
  var h='<div class="vx-cols" style="--n:'+cols.length+'">'+(cib&&i0>=0?'<div class="vx-cib" style="bottom:calc(24px + (100% - 48px) * '+(cib/mx).toFixed(4)+');left:'+(i0/cols.length*100)+'%"></div>':'');
  cols.forEach(function(c){ var sel=F.mois===c.t.k, tip=c.t.lib+"\n"+vUnite27(c.tot,mes)+(S.length>1?c.v.map(function(v,i){ return v?"\n"+vLibVal27(D,S[i][0],S[i][1])+" : "+ent(v):""; }).join(""):"")+(cib&&c.t.m>=mF?"\nCible moyenne du mois : "+ent(cib)+" FCFA":"");
    h+='<button class="vx-col'+(F.mois&&!sel?" off":"")+'" '+vBtn27("mois",c.t.k,tip,sel)+' aria-label="'+esc(tip.replace(/\n/g,", "))+'"><span class="vx-plot"><span class="vx-ct num">'+(c.tot?vCompact27(c.tot):"")+'</span><span class="vx-pile" style="height:'+(c.tot/mx*100).toFixed(2)+'%">'+
      c.v.map(function(v,i){ return v?'<i style="flex:'+v+' 1 0;background:var(--vx'+S[i][2]+')"></i>':''; }).reverse().join("")+'</span></span><span class="vx-cl">'+esc(c.t.court)+'</span></button>'; });
  h+='</div>';
  var leg=S.length>1 ? S.filter(function(s,i){ return cols.some(function(c){ return c.v[i]; }); }).map(function(s){ return '<span><i style="background:var(--vx'+s[2]+')"></i>'+esc(vLibVal27(D,s[0],s[1]))+'</span>'; }).join("") : "";
  if(cib) leg+='<span><i class="trait"></i>Cible moyenne par mois : '+ent(cib)+' FCFA</span>';
  return h+(leg?'<div class="vx-leg small">'+leg+'</div>':'');
}
function vAnneau27(D, mes){
  var d=mes==="rec"?"src":"prog", F=vF27(), G=vGroupe27(vFiltre27(D,mes,d), d, mes), S=vSeries27(mes).filter(function(s){ return G[s[1]]; }), tot=S.reduce(function(s,x){ return s+G[x[1]]; },0);
  if(!tot) return '<p class="empty">Aucune donnée pour cette sélection.</p>';
  var R=54, C0=2*Math.PI*R, pos=0, gap=S.length>1?2.5:0, sel=F[d], vc=sel?(G[sel]||0):tot;
  var h='<div class="vx-an"><svg viewBox="0 0 140 140" aria-hidden="true">'+S.map(function(s){ var v=G[s[1]], l=v/tot*C0, a='<circle cx="70" cy="70" r="'+R+'" fill="none" stroke="var(--vx'+s[2]+')" stroke-width="18" stroke-dasharray="'+Math.max(1,l-gap).toFixed(2)+' '+C0.toFixed(2)+'" stroke-dashoffset="'+(-pos).toFixed(2)+'" transform="rotate(-90 70 70)" class="'+(sel&&sel!==s[1]?"off":"")+'" data-act="c_vset" data-d="'+d+'" data-k="'+s[1]+'" data-tip="'+esc(vLibVal27(D,d,s[1])+"\n"+vUnite27(v,mes)+" · "+nf(Math.round(v/tot*1000)/10)+" %")+'"></circle>'; pos+=l; return a; }).join("")+
    '<text x="70" y="69" text-anchor="middle" class="vx-at">'+vCompact27(vc)+'</text><text x="70" y="86" text-anchor="middle" class="vx-au">'+(mes==="rec"?"FCFA":"adhésions")+'</text></svg><div class="vx-al">'+
    S.map(function(s){ var v=G[s[1]], on=sel===s[1]; return '<button class="vx-li'+(sel&&!on?" off":"")+'" '+vBtn27(d,s[1],vLibVal27(D,d,s[1])+"\n"+vUnite27(v,mes),on)+'><i style="background:var(--vx'+s[2]+')"></i><span>'+esc(vLibVal27(D,d,s[1]))+'<br><b class="num">'+ent(v)+'</b> <span class="muted">· '+nf(Math.round(v/tot*1000)/10)+' %</span></span></button>'; }).join("")+'</div></div>';
  return h;
}
function vDonBar27(D, mes, d, max, court){
  var F=vF27(), G=vGroupe27(vFiltre27(D,mes,d), d, mes), tot=Object.keys(G).reduce(function(s,k){ return s+G[k]; },0), ks=Object.keys(G).filter(function(k){ return k!=="?" && G[k]>0; });
  if(d==="axe") ks.sort(); else ks.sort(function(a,b){ return G[b]-G[a] || (a<b?-1:1); });
  var ouvert=!court && C.vplus && C.vplus[d], vus=(ouvert||ks.length<=max+1)?ks:ks.slice(0,max); if(F[d] && F[d]!=="?" && ks.indexOf(F[d])>=0 && vus.indexOf(F[d])<0) vus=vus.concat([F[d]]);
  var reste=ks.filter(function(k){ return vus.indexOf(k)<0; }), mx=Math.max.apply(null, ks.map(function(k){ return G[k]; }).concat([1]));
  if(G["?"]) vus=vus.concat(["?"]);
  return {G:G, tot:tot, vus:vus, reste:reste, mx:mx, reduire:ouvert && ks.length>max+1};
}
function vBarres27(D, mes, d, max){
  var F=vF27(), o=vDonBar27(D,mes,d,max), G=o.G, tot=o.tot, mx=o.mx;
  if(!tot) return '<p class="empty">Aucune donnée pour cette sélection.</p>';
  return '<div class="vx-bs">'+o.vus.map(function(k){ var v=G[k], on=F[d]===k, l=vLibVal27(D,d,k);
      return '<button class="vx-b'+(F[d]&&!on?" off":"")+(k==="?"?" nr":"")+'" '+vBtn27(d,k,l+"\n"+vUnite27(v,mes)+" · "+nf(Math.round(v/tot*1000)/10)+" %",on)+'><span class="vx-bl">'+esc(l)+'</span><span class="vx-bt">'+(k==="?"?'<em>'+nf(Math.round(v/tot*1000)/10)+' % du total</em>':'<i style="width:'+Math.max(0.5,v/mx*100).toFixed(2)+'%"></i>')+'</span><b class="num">'+ent(v)+'</b></button>'; }).join("")+'</div>'+
    (o.reste.length||o.reduire?'<button class="btn sm ghost" style="align-self:flex-start" data-act="c_vmore" data-d="'+d+'">'+(o.reduire?"Réduire la liste":"Voir les "+o.reste.length+" autres")+'</button>':'');
}
function vListe27(D, mes){
  var L=vFiltre27(D,mes).sort(function(a,b){ return a.d<b.d?1:a.d>b.d?-1:0; }), h='<section class="card"><div class="row between"><h2>Détail de la sélection · '+esc(vUnite27(mes==="rec"?vSom27(L,"mt"):L.length,mes))+'</h2><div class="row"><button class="btn sm" data-act="c_vxls">Exporter en Excel</button><button class="btn sm ghost" data-act="c_vlist">Masquer le détail</button></div></div>';
  if(!L.length) return h+'<p class="empty">Aucune ligne pour cette sélection.</p></section>';
  return h+'<div class="tablewrap"><table><thead><tr><th>Date</th><th>Nom</th><th>'+(mes==="rec"?"Recette":mes==="adh"?"Nature":"Activité")+'</th><th>Commune</th><th class="hide-sm">Secteur</th><th class="hide-sm">Coach</th>'+(mes==="rec"?'<th class="num">Montant</th>':'')+'</tr></thead><tbody>'+
    L.slice(0,100).map(function(x){ var c=function(d){ return x[d]==="?"?"—":esc(vLibVal27(D,d,x[d])); }; return '<tr><td>'+fd(x.d)+'</td><td>'+esc(x.nom||"—")+'</td><td>'+(mes==="act"?'<span class="tag">'+esc(x.axe)+'</span> ':'')+esc(x.det||"")+(mes==="adh"&&x.prog==="nss"?' <span class="tag">'+esc(vLibVal27(D,"prog","nss"))+'</span>':'')+'</td><td>'+c("commune")+'</td><td class="hide-sm">'+c("secteur")+'</td><td class="hide-sm">'+c("coach")+'</td>'+(mes==="rec"?'<td class="num">'+ent(x.mt)+'</td>':'')+'</tr>'; }).join("")+
    '</tbody></table></div>'+(L.length>100?'<p class="small muted">100 lignes les plus récentes sur '+L.length+'. L\'export Excel les contient toutes.</p>':'')+'</section>';
}
function vBarre27(D){
  var F=vF27(), p=C.per, on=Object.keys(F).filter(function(d){ return F[d]; }), nA=V27_ATTR.filter(function(t){ return F[t[0]]; }).length;
  var idx=p.type==="mois"?MOISN.map(function(m,i){ return [i+1,m]; }):p.type==="trimestre"?[1,2,3,4].map(function(i){ return [i,"T"+i]; }):p.type==="semestre"?[[1,"S1"],[2,"S2"]]:null;
  var opt=function(L,cur){ return L.map(function(x){ return '<option value="'+esc(x[0])+'"'+(String(x[0])===String(cur)?" selected":"")+'>'+esc(x[1])+'</option>'; }).join(""); };
  var h='<section class="card vx-bar'+(C.vopen?" ouvert":"")+'" aria-label="Filtres du tableau de bord"><div class="vx-f"><label class="f">Période<select id="c_ptype">'+opt([["mois","Mois"],["trimestre","Trimestre"],["semestre","Semestre"],["annee","Année"]],p.type)+'</select></label>'+
    (idx?'<label class="f">Lequel<select id="c_pidx">'+opt(idx,p.idx)+'</select></label>':'')+'<label class="f">Année<select id="c_pan">'+yearOpts(p.annee)+'</select></label>'+
    V27_ATTR.map(function(t){ var d=t[0], S={}; ["rec","adh","act","ent"].forEach(function(j){ D[j].forEach(function(x){ if(x[d]!=="?") S[x[d]]=1; }); }); if(F[d]) S[F[d]]=1;
      var L=Object.keys(S).filter(function(k){ return k!=="?"; }).map(function(k){ return [k, vLibVal27(D,d,k)]; }).sort(function(a,b){ return a[1].localeCompare(b[1],"fr"); }); if(F[d]==="?") L.push(["?", vLibVal27(D,d,"?")]);
      return '<label class="f vx-opt'+(F[d]?" actif":"")+'">'+t[1]+'<select data-vsel="'+d+'">'+opt([["",d==="forme"?"Toutes":d==="commune"?"Toutes":"Tous"]].concat(L),F[d]||"")+'</select></label>'; }).join("")+'</div>'+
    '<div class="row between vx-act"><div class="vx-seg" role="group" aria-label="Afficher les graphiques en">'+V27_MES.map(function(m){ return '<button type="button" data-act="c_vm" data-k="'+m[0]+'" aria-pressed="'+(C.vm===m[0])+'">'+m[1]+'</button>'; }).join("")+'</div>'+
    '<button class="btn sm ghost vx-mob" data-act="c_vopen">'+(C.vopen?"Masquer les filtres":"Filtres"+(nA?" ("+nA+")":""))+'</button>'+
    '<div class="vx-ch">'+(on.length?on.map(function(d){ return '<button class="vx-chip" type="button" data-act="c_vset" data-d="'+d+'" data-k="'+esc(F[d])+'" aria-label="Retirer le filtre '+esc(V27_LIB[d]+" "+vLibVal27(D,d,F[d]))+'">'+esc(d==="mois"?vLibVal27(D,d,F[d]):V27_LIB[d]+" : "+vLibVal27(D,d,F[d]))+' <span aria-hidden="true">×</span></button>'; }).join("")+'<button class="btn sm ghost" data-act="c_vclr">Tout effacer</button>':'<span class="small muted">Cliquez sur un graphique pour filtrer tout l\'écran.</span>')+'</div></div></section>';
  return h;
}
function vSynthese27(K, P, Pl, garde){
  if(!C.vm) C.vm="rec";
  var F=vF27(), kp=P.debut+P.fin; if(C.vper!==kp){ delete F.mois; C.vper=kp; }
  if(C.vm!=="rec") delete F.src; if(C.vm!=="act") delete F.axe;
  var D=garde||vDonnees27(K, P, Pl), mes=C.vm, nomM=mes==="rec"?"Recettes":mes==="adh"?"Adhésions":"Activités", u=mes==="rec"?" (FCFA)":"";
  var fig=function(t, corps, k){ return '<section class="card vx-c"><div class="row between vx-h"><h3>'+t+'</h3><button class="vx-dl" type="button" data-act="c_vimg" data-k="'+k+'" aria-label="Télécharger en image : '+esc(t)+'" title="Télécharger ce graphique en image">'+V27_IC+'<span>Image</span></button></div>'+corps+'</section>'; };
  var nr=D[mes].filter(function(x){ return !x.rat; }), nrV=mes==="rec"?vSom27(nr,"mt"):nr.length;
  V27_MEMO={K:K, P:P, Pl:Pl, D:D};
  var h='<div class="vx">'+vBarre27(D)+vTuiles27(D,K,P,Pl)+'<div class="vx-g">'+
    fig(nomM+(D.T.sem?" par semaine":" par mois")+u, vColonnes27(D,mes,P,Pl), "temps")+
    (mes==="act" ? fig("Activités par axe de la fiche de poste", vBarres27(D,mes,"axe",12), "comp") : fig(mes==="rec"?"Recettes par source":"Adhésions par programme", vAnneau27(D,mes), "comp"))+'</div><div class="vx-g2">'+
    fig(nomM+" · carte des communes"+u, carteHTML28(carteListe28(D,mes), F.commune, function(k,t,s){ return vBtn27("commune",k,t,s).replace('type="button" ',''); }, function(p){ return p.l+"\n"+vUnite27(p.v,mes); }, mes==="rec", vLibVal27(D,"commune","?")), "carte")+
    '<div class="vx-col2">'+fig(nomM+" par commune"+u, vBarres27(D,mes,"commune",8), "commune")+fig(nomM+" par forme juridique"+u, vBarres27(D,mes,"forme",8), "forme")+'</div></div><div class="grid g2">'+
    fig(nomM+" par secteur d'activité"+u, vBarres27(D,mes,"secteur",8), "secteur")+fig(nomM+" par coach"+u, vBarres27(D,mes,"coach",8), "coach")+'</div>';
  if(nr.length && mes!=="adh") h+='<p class="small muted">« Non rattaché » : '+vUnite27(nrV,mes)+(mes==="rec"?" dont le client n'a pas été retrouvé dans la base des adhérents (ni par son matricule, ni par un nom unique). Ces recettes restent dans les totaux. Inscrire le matricule dans le journal des recettes les rattache.":" sans entreprise reconnue (accueil, formation collective, rapport…). Elles restent dans les totaux.")+'</p>';
  h+='<div class="row"><button class="btn sm" data-act="c_vtout">'+V27_IC+' Télécharger toute la synthèse (image)</button>'+(C.vlist?'':'<button class="btn sm ghost" data-act="c_vlist">Voir le détail de la sélection</button>')+'<span class="small muted">Pour l\'inclure dans un rapport : choisissez « Synthèse visuelle », puis PDF ou Word, ci-dessous.</span></div>';
  return h+(C.vlist?vListe27(D,mes):'')+'</div>';
}
/* Seule la synthèse est redessinée (le détail de la période, avec ses images, ne dépend pas des filtres).
   Nouvel affichage après un clic, sans perdre la position dans la page ni le bouton utilisé au clavier. */
function vRendu27(t){
  var y=window.scrollY, a=t.getAttribute("data-act"), d=t.getAttribute("data-d"), k=t.getAttribute("data-k"); vBulle27(null);
  var bloc=document.querySelector("#app .vx"); if(!bloc || !V27_MEMO){ APP().render(); } else { var m=V27_MEMO; bloc.outerHTML=vSynthese27(m.K, m.P, m.Pl, m.D); }
  window.scrollTo(0,y); if(!a) return;
  var L=document.querySelectorAll('.vx [data-act="'+a+'"]'); for(var i=0;i<L.length;i++) if(L[i].getAttribute("data-d")===d && L[i].getAttribute("data-k")===k && !L[i].classList.contains("vx-chip")){ L[i].focus({preventScroll:true}); break; }
}
function vClic27(t, a){
  var F=vF27(), d=t.getAttribute("data-d"), k=t.getAttribute("data-k");
  if(a==="c_vimg"){ var im=vImage27(k); if(im) vSauver27(im.c, vFichier27(im.titre+" "+V27_MEMO.P.label)); return true; }
  if(a==="c_vtout"){ vSauver27(vPlanche27(V27_MEMO,1.4,true).c, vFichier27("synthese "+vNomMes27()+" "+V27_MEMO.P.label)); return true; }
  if(a==="c_vxls"){ vExcel27(); return true; }
  if(a==="c_vset"){ if(F[d]===k) delete F[d]; else F[d]=k; }
  else if(a==="c_vclr") C.vf={};
  else if(a==="c_vm") C.vm=k;
  else if(a==="c_vmore"){ C.vplus=C.vplus||{}; C.vplus[d]=!C.vplus[d]; }
  else if(a==="c_vlist") C.vlist=!C.vlist;
  else if(a==="c_vopen") C.vopen=!C.vopen;
  else return false;
  vRendu27(t); return true;
}
/* Bulle au survol (souris) ou au passage du clavier. */
function vBulle27(el, x, y){
  var b=document.getElementById("vxtip"); if(!el){ if(b) b.hidden=true; return; }
  if(!b){ b=document.createElement("div"); b.id="vxtip"; b.setAttribute("aria-hidden","true"); document.body.appendChild(b); }
  var T=el.getAttribute("data-tip").split("\n"); b.textContent=""; T.forEach(function(s,i){ var l=document.createElement(i?"div":"b"); l.textContent=s; b.appendChild(l); }); b.hidden=false;
  var r=b.getBoundingClientRect(), W=document.documentElement.clientWidth; b.style.left=Math.max(6, Math.min(W-r.width-6, x+14))+"px"; b.style.top=(y-r.height-12<6 ? y+18 : y-r.height-12)+"px";
}
document.addEventListener("pointermove", function(ev){ if(ev.pointerType==="touch") return; var el=ev.target.closest && ev.target.closest(".vx [data-tip]"); vBulle27(el, ev.clientX, ev.clientY); });
document.addEventListener("focusin", function(ev){ var el=ev.target.closest && ev.target.closest(".vx [data-tip]"); if(!el || !el.matches(":focus-visible")){ vBulle27(null); return; } var r=el.getBoundingClientRect(); vBulle27(el, r.left+r.width/2, r.top); });
document.addEventListener("scroll", function(){ vBulle27(null); }, {passive:true});

/* ================= Version 1.27.1 : la synthèse visuelle en image (téléchargement et rapports) =================
   Les dessins partent des mêmes calculs que l'écran. Fond blanc et couleurs claires dans tous les thèmes, pour l'impression. */
var V27_COUL=["#8A958F","#0E8A6D","#C2761B","#4A6FC4"];
function vCoul27(t){ return t==null?GC.muted : t>=90?GC.good : t>=60?"#A8680A" : GC.bad; }
function vTxt27(x, s, X, Y, font, coul, al, max){ x.font=font+" Arial"; x.fillStyle=coul||GC.ink; x.textAlign=al||"left"; s=String(s);
  if(max && x.measureText(s).width>max){ while(s.length>1 && x.measureText(s+"…").width>max) s=s.slice(0,-1); s=s.trim()+"…"; } x.fillText(s, X, Y); return x.measureText(s).width; }
function vNomMes27(){ return C.vm==="adh"?"Adhésions":C.vm==="act"?"Activités":"Recettes"; }
function vFiltresTxt27(D){ var F=vF27(), L=Object.keys(F).filter(function(d){ return F[d]; }).map(function(d){ return d==="mois"?vLibVal27(D,d,F[d]):V27_LIB[d]+" : "+vLibVal27(D,d,F[d]); }); return L.length?"Filtres : "+L.join(" · "):""; }
/* Chaque figure : titre, hauteur, dessin(x, X, Y, largeur). */
function vFigures27(D, mes, P, Pl){
  var F=vF27(), nom=vNomMes27(), u=mes==="rec"?" (FCFA)":"", O={};
  var cd=vDonCol27(D, mes, P, Pl), ser=cd.S.map(function(s,i){ return {s:s, i:i}; }).filter(function(o){ return cd.cols.some(function(c){ return c.v[o.i]; }); });
  O.temps={titre:nom+(D.T.sem?" par semaine":" par mois")+u, h:400, dessin:function(x,X,Y,W){
    var leg=(cd.S.length>1?34:0)+(cd.cib?30:0), y0=Y+400-leg-36, ph=y0-Y-34, n=cd.cols.length, bw=W/n, gw=Math.min(62, bw*0.66);
    cd.cols.forEach(function(c,i){ var cx=X+bw*i+bw/2, y=y0; x.globalAlpha=(F.mois && F.mois!==c.t.k)?0.28:1;
      c.v.forEach(function(v,k){ if(!v) return; var h=v/cd.mx*ph; x.fillStyle=V27_COUL[cd.S[k][2]]; x.fillRect(cx-gw/2, y-h, gw, Math.max(1,h-2)); y-=h; }); x.globalAlpha=1;
      if(c.tot) vTxt27(x, vCompact27(c.tot), cx, y-16, "bold 22px", GC.ink, "center");
      vTxt27(x, c.t.court, cx, y0+22, (F.mois===c.t.k?"bold ":"")+"22px", F.mois===c.t.k?GC.ink:GC.muted, "center"); });
    x.strokeStyle=GC.line; x.lineWidth=2; x.beginPath(); x.moveTo(X,y0); x.lineTo(X+W,y0); x.stroke();
    if(cd.cib && cd.i0>=0){ var yc=y0-cd.cib/cd.mx*ph; x.strokeStyle=GC.muted; x.setLineDash([9,7]); x.beginPath(); x.moveTo(X+bw*cd.i0,yc); x.lineTo(X+W,yc); x.stroke(); x.setLineDash([]); }
    var lx=X, ly=Y+(cd.cib?356:386); if(cd.S.length>1) ser.forEach(function(o){ x.fillStyle=V27_COUL[o.s[2]]; x.fillRect(lx,ly-9,18,18); lx+=26+vTxt27(x, vLibVal27(D,o.s[0],o.s[1]), lx+26, ly, "21px", GC.muted)+26; });
    if(cd.cib){ lx=X; ly=Y+386; x.strokeStyle=GC.muted; x.setLineDash([7,5]); x.beginPath(); x.moveTo(lx,ly); x.lineTo(lx+28,ly); x.stroke(); x.setLineDash([]); vTxt27(x, "Cible moyenne par mois : "+ent(cd.cib)+" FCFA", lx+36, ly, "21px", GC.muted, "left", X+W-lx-36); } }};
  if(mes==="act") O.comp=barres("axe", "Activités par axe", 12);
  else { var d=mes==="rec"?"src":"prog", G=vGroupe27(vFiltre27(D,mes,d), d, mes), S=vSeries27(mes).filter(function(s){ return G[s[1]]; }), tot=S.reduce(function(a,s){ return a+G[s[1]]; },0);
    O.comp={titre:mes==="rec"?"Recettes par source":"Adhésions par programme", h:400, dessin:function(x,X,Y,W){
      if(!tot){ vTxt27(x,"Aucune donnée pour cette sélection.",X,Y+30,"22px",GC.muted); return; }
      var R=92, cx=X+W/2, cy=Y+118, a=-Math.PI/2, g=S.length>1?0.025:0;
      S.forEach(function(s){ var b=a+G[s[1]]/tot*2*Math.PI; x.globalAlpha=(F[d]&&F[d]!==s[1])?0.28:1; x.strokeStyle=V27_COUL[s[2]]; x.lineWidth=36; x.beginPath(); x.arc(cx,cy,R,a+g/2,Math.max(a+g/2+0.01,b-g/2)); x.stroke(); a=b; }); x.globalAlpha=1;
      vTxt27(x, vCompact27(F[d]?(G[F[d]]||0):tot), cx, cy-8, "bold 32px", GC.ink, "center"); vTxt27(x, mes==="rec"?"FCFA":"adhésions", cx, cy+22, "18px", GC.muted, "center");
      S.forEach(function(s,i){ var y=Y+264+i*50; x.fillStyle=V27_COUL[s[2]]; x.fillRect(X,y-9,18,18); var v=ent(G[s[1]])+" · "+nf(Math.round(G[s[1]]/tot*1000)/10)+" %"; x.font="bold 21px Arial"; var lv=x.measureText(v).width; vTxt27(x, v, X+W, y, "bold 21px", GC.ink, "right"); vTxt27(x, vLibVal27(D,d,s[1]), X+28, y, "21px", GC.ink, "left", W-28-lv-14); }); }}; }
  function barres(d, titre, max){ var b=vDonBar27(D, mes, d, max, true), L=b.vus.map(function(k){ return {k:k, l:vLibVal27(D,d,k), v:b.G[k]}; });
    if(b.reste.length) L.splice(L.length-(b.G["?"]?1:0), 0, {k:"+", l:"Autres ("+b.reste.length+")", v:b.reste.reduce(function(a,k){ return a+b.G[k]; },0)});
    return {titre:titre, h:Math.max(1,L.length)*38+6, dessin:function(x,X,Y,W){
      if(!b.tot){ vTxt27(x,"Aucune donnée pour cette sélection.",X,Y+20,"22px",GC.muted); return; }
      var wl=W*(d==="axe"?0.66:0.38), wv=d==="axe"?56:120, wb=W-wl-wv-14;
      L.forEach(function(o,i){ var y=Y+19+i*38, gris=o.k==="?"||o.k==="+", on=F[d]===o.k; x.globalAlpha=(F[d]&&!on)?0.35:1;
        vTxt27(x, o.l, X, y, (on?"bold ":"")+"21px", gris?GC.muted:GC.ink, "left", wl-6);
        if(gris) vTxt27(x, nf(Math.round(o.v/b.tot*1000)/10)+" % du total", X+wl, y, "18px", GC.muted); else { x.fillStyle=V27_COUL[1]; x.fillRect(X+wl, y-10, Math.max(2,o.v/b.mx*wb), 20); }
        vTxt27(x, ent(o.v), X+W, y, "bold 21px", GC.ink, "right"); x.globalAlpha=1; }); }}; }
  O.carte=carteDess28(nom+" · carte des communes"+u, carteListe28(D,mes), F.commune, mes==="rec", vLibVal27(D,"commune","?"));
  O.commune=barres("commune", nom+" par commune"+u, 8); O.secteur=barres("secteur", nom+" par secteur d'activité"+u, 8);
  O.coach=barres("coach", nom+" par coach"+u, 8); O.forme=barres("forme", nom+" par forme juridique"+u, 8);
  return O;
}
function vCadre27(x, f, X, Y, W, H){ x.strokeStyle=GC.line; x.lineWidth=2; x.strokeRect(X+1,Y+1,W-2,H-2); vTxt27(x, f.titre, X+24, Y+34, "bold 25px", GC.ink, "left", W-48); f.dessin(x, X+24, Y+62, W-48, H-78); }
function vToile27(W, H, ech){ var K=ykCanvas(Math.round(W*ech), Math.round(H*ech)); K.x.scale(ech,ech); return K; }
function vPied27(x, W, Y, P){ vTxt27(x, "Yokkute PME · CADE / CCIAK · établi le "+fd(TODAY), 30, Y, "18px", GC.muted); }
/* Une seule figure, avec la période et les filtres. */
function vImage27(k){
  var m=V27_MEMO, f=vFigures27(m.D, C.vm, m.P, m.Pl)[k]; if(!f) return null;
  var W=1000, ft=vFiltresTxt27(m.D), H=62+f.h+(ft?118:90), K=vToile27(W,H,1.8), x=K.x;
  vTxt27(x, f.titre, 30, 38, "bold 28px", GC.ink, "left", W-60); vTxt27(x, m.P.label, 30, 70, "20px", GC.muted); if(ft) vTxt27(x, ft, 30, 98, "20px", GC.ink, "left", W-60);
  f.dessin(x, 30, ft?116:90, W-60, f.h); vPied27(x, W, H-20, m.P); return {c:K.c, titre:f.titre};
}
function vTuileDess28(x, t, X, Y, w){ var cl=t.neutre?V27_COUL[1]:vCoul27(t.t); x.strokeStyle=GC.line; x.lineWidth=2; x.strokeRect(X+1,Y+1,w-2,140);
    vTxt27(x, t.lib, X+20, Y+26, "bold 21px", GC.muted); var l=vTxt27(x, t.val, X+20, Y+62, "bold 36px", GC.ink); if(t.unite) vTxt27(x, t.unite, X+28+l, Y+66, "20px", GC.muted);
    var tx=t.t!=null?t.t+" % ":"", lx=0; if(t.t!=null){ x.fillStyle="#EAEEE8"; x.fillRect(X+20,Y+88,w-40,10); x.fillStyle=cl; x.fillRect(X+20,Y+88,(w-40)*Math.max(0,Math.min(100,t.t))/100,10); lx=vTxt27(x, tx, X+20, Y+118, "bold 19px", cl); }
    var px=19; do { x.font=px+"px Arial"; } while(x.measureText(t.note).width>w-40-lx && --px>14); vTxt27(x, t.note, X+20+lx, Y+118, px+"px", GC.muted, "left", w-40-lx); }
/* La planche complète : chiffres clés et graphiques ; la carte s'ajoute en bas quand l'image est téléchargée seule. */
function vPlanche27(m, ech, tuiles, sansTitre){
  var D=m.D, P=m.P, O=vFigures27(D, C.vm, P, m.Pl), T=tuiles?vDonTuiles27(D, m.K, P, m.Pl):[], ft=vFiltresTxt27(D), W=1600, g=20, W2=(W-60-g)/2, Wa=Math.round((W-60-g)*0.64), Wb=W-60-g-Wa;
  var hT=T.length?2*142+2*g:0, h1=Math.max(O.temps.h,O.comp.h)+80, h2=Math.max(O.commune.h,O.secteur.h)+78, h3=Math.max(O.coach.h,O.forme.h)+78, dy=sansTitre?60:0, y=(ft?126:96)-dy-(sansTitre&&!ft?24:0), hm=sansTitre?0:O.carte.h+78, H=y+hT+h1+g+h2+g+h3+(hm?hm+g:0)+52, K=vToile27(W,H,ech), x=K.x;
  if(!sansTitre) vTxt27(x, "Synthèse visuelle · "+vNomMes27()+" · "+P.label, 30, 46, "bold 36px", GC.ink, "left", W-60); if(ft) vTxt27(x, ft, 30, 90-dy, "24px", GC.ink, "left", W-60);
  T.forEach(function(t,i){ var w=(W-60-2*g)/3; vTuileDess28(x,t,30+(i%3)*(w+g),y+Math.floor(i/3)*(142+g),w); });
  y+=hT; vCadre27(x,O.temps,30,y,Wa,h1); vCadre27(x,O.comp,30+Wa+g,y,Wb,h1); y+=h1+g;
  vCadre27(x,O.commune,30,y,W2,h2); vCadre27(x,O.secteur,30+W2+g,y,W2,h2); y+=h2+g; vCadre27(x,O.coach,30,y,W2,h3); vCadre27(x,O.forme,30+W2+g,y,W2,h3); y+=h3; if(hm){ y+=g; vCadre27(x,O.carte,30,y,W-60,hm); y+=hm; } vPied27(x,W,y+28,P);
  return {c:K.c, filtres:ft};
}
/* Carte des communes du rapport : deux cartes côte à côte au plus (adhésions et recettes en priorité). */
function vCarteRapport28(m, mes, out){
  var vm=C.vm, O=mes.map(function(v){ C.vm=v; var L=carteListe28(m.D,v); return carte28(L).pts.length?vFigures27(m.D,v,m.P,m.Pl).carte:null; }).filter(Boolean).slice(0,2); C.vm=vm; if(!O.length) return;
  var W=1600, w=O.length===2?(W-80)/2:1000, h=(w-48)*CAR28.H/CAR28.W+56+78, K=ykCanvas(W,Math.round(h+4)); O.forEach(function(f,i){ vCadre27(K.x, f, O.length===2?30+i*(w+20):(W-w)/2, 2, w, h); });
  out.push({titre:"Carte des communes · "+m.P.label, src:ykImg(K.c), note:vFiltresTxt27(m.D)||"Positions des communes : OpenStreetMap. Les limites administratives ne sont pas tracées."});
}
/* Planches du rapport : les trois vues sans filtre, la vue affichée avec ses filtres, ou rien. */
function vRapport27(K, P, Pl){
  var ch=C.rvis||"toutes"; if(ch==="non" || !document.createElement("canvas").getContext) return [];
  var vf=C.vf, vm=C.vm||"rec", memo=V27_MEMO, D=vDonnees27(K,P,Pl), m={K:K,P:P,Pl:Pl,D:D}, out=[];
  try{
    if(ch==="ecran"){ C.vm=vm; C.vf=JSON.parse(JSON.stringify(vf||{})); if(C.vper!==P.debut+P.fin) delete C.vf.mois; var e=vPlanche27(m,1,true,true); out.push({titre:"Synthèse visuelle · "+vNomMes27()+" · "+P.label, src:ykImg(e.c), note:e.filtres?e.filtres+". Cette page ne porte que sur cette sélection ; le reste du rapport porte sur toute la période.":""}); vCarteRapport28(m, [C.vm], out); }
    else { C.vf={}; V27_MES.forEach(function(v){ if(!D[v[0]].length) return; C.vm=v[0]; var q=vPlanche27(m,1,!out.length,true); out.push({titre:"Synthèse visuelle · "+v[1]+" · "+P.label, src:ykImg(q.c), note:v[0]==="adh"?"":D[v[0]].some(function(z){ return !z.rat; })?"« Non rattaché » : client ou entreprise non retrouvé dans la base des adhérents. Les montants restent dans les totaux.":""}); }); vCarteRapport28(m, ["adh","rec","act"], out); }
  } finally { C.vf=vf; C.vm=vm; V27_MEMO=memo; }
  return out;
}
function vFichier27(s){ return cle(s).replace(/\(.*?\)/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,""); }
function vSauver27(c, nom){ c.toBlob(function(b){ if(!b){ toast("Image impossible à créer sur cet appareil."); return; } var u=URL.createObjectURL(b), a=document.createElement("a"); a.href=u; a.download=nom+".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 5000); toast("Image téléchargée : "+nom+".png"); }, "image/png"); }
function vExcel27(){
  if(!window.XLSX){ toast("Export Excel indisponible sur cet appareil."); return; }
  var D=V27_MEMO.D, mes=C.vm, L=vFiltre27(D,mes).sort(function(a,b){ return a.d<b.d?-1:a.d>b.d?1:0; }), v=function(x,d){ return x[d]==="?"?"":vLibVal27(D,d,x[d]); };
  var H=["Date","Nom",mes==="rec"?"Recette":mes==="adh"?"Nature":"Activité"].concat(mes==="rec"?["Source"]:mes==="act"?["Axe"]:[], ["Commune","Secteur","Forme juridique","Coach","Programme"], mes==="rec"?["Montant (FCFA)"]:mes==="act"?["Participants"]:[]);
  var R=L.map(function(x){ return [fd(x.d),x.nom,x.det].concat(mes==="rec"?[v(x,"src")]:mes==="act"?[x.axe]:[], [v(x,"commune"),v(x,"secteur"),v(x,"forme"),v(x,"coach"),v(x,"prog")], mes==="rec"?[x.mt]:mes==="act"?[x.part]:[]); });
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([H].concat(R)), "Détail");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Vue",vNomMes27()],["Période",V27_MEMO.P.label],["Sélection",vFiltresTxt27(D)||"Sans filtre"],["Lignes",L.length]].concat(mes==="rec"?[["Total (FCFA)",vSom27(L,"mt")]]:[])), "Sélection");
  XLSX.writeFile(wb, "Detail_"+vFichier27(vNomMes27()+" "+V27_MEMO.P.label)+".xlsx"); toast("Détail de la sélection (Excel) téléchargé.");
}

/* ================= Version 1.28 : carte des communes =================
   Positions publiques (OpenStreetMap) des communes de la région de Kaolack et de quelques voisines, dessinées sans service extérieur : la carte marche hors connexion.
   Pour déplacer ou ajouter une commune : ["NOM EN MAJUSCULES SANS ACCENT", latitude, longitude]. */
var COM28=[["KAOLACK",14.14,-16.08],["NIORO DU RIP",13.75,-15.77],["GUINGUINEO",14.27,-15.95],["KEUR MADIABEL",13.85,-16.06],["GANDIAYE",14.244,-16.274],["NGATHIE NAOUDE",14.131,-15.881],["TAIBA NIASSENE",13.76,-15.91],["NDIAGO",14.317,-15.896],
  ["LATMINGUE",14.07,-15.93],["KEUR MABA DIAKHOU",13.651,-15.969],["DAROU SALAM",13.774,-15.743],["PAOSKOTO",13.786,-15.8],["SIBASSOR",14.185,-16.161],["MBADAKHOUNE",14.207,-16.02],["NDIAFFATE",14.08,-16.17],["NDIEDIENG",13.95,-16.153],
  ["KAHONE",14.16,-16.04],["NGAGNICK",14.342,-15.985],["GAGNICK",14.342,-15.985],["WACK NGOUNA",13.76,-16.06],["KEUR SOCE",13.988,-16.059],["POROKHANE",13.69,-15.83],["KAYEMOR",13.769,-15.586],["DARA MBOSS",14.321,-15.714],["NDRAME ESCALE",13.8,-16.17],
  ["NDOFFANE",13.92,-15.93],["KEUR BAKA",14.008,-16.131],["THIOMBY",14.222,-16.304],["DYA",14.24,-16.167],["MEDINA SABAKH",13.6,-15.58],["NGELLOU",14.375,-15.955],["NGUELOU",14.375,-15.955],["GAINTE KAYE",13.841,-15.954],["OUROUR",14.327,-16.032],
  ["FASS",14.354,-16.034],["THIARE",13.898,-15.776],["NDIEBEL",14.346,-16.157],["NGAYENE SABAKH",13.686,-15.489],["NGAYENE",13.686,-15.489],["KEUR MANDONGO",13.84,-16.103],["KEUR MADONGO",13.84,-16.103],["DABALY",13.741,-15.68],["MBOSS",14.365,-15.745]];
var CAR28={W:480, H:462, la0:13.53, la1:14.43, lo0:-16.37, lo1:-15.42};
function nomCom28(s){ return cle(s).replace(/[^A-Z]/g,""); }
var POS28=(function(){ var M={}; COM28.forEach(function(c){ M[nomCom28(c[0])]={x:(c[2]-CAR28.lo0)/(CAR28.lo1-CAR28.lo0)*CAR28.W, y:(CAR28.la1-c[1])/(CAR28.la1-CAR28.la0)*CAR28.H}; }); return M; })();
/* L : [{k, l, v}] ; « ? » = non renseigné. Rend les bulles (surface proportionnelle), les étiquettes sans chevauchement et ce qui n'est pas placé. */
function carte28(L, sel){
  var pts=[], hors=[], nr=0, vu={}; L.forEach(function(o){ if(!(o.v>0)) return; if(o.k==="?"){ nr+=o.v; return; } var p=POS28[nomCom28(o.k)]; if(!p){ hors.push(o); return; } vu[p.x+"/"+p.y]=1; pts.push({k:o.k, l:o.l, v:o.v, x:p.x, y:p.y}); });
  var mx=pts.reduce(function(m,p){ return Math.max(m,p.v); },1); pts.forEach(function(p){ p.r=Math.max(4, 34*Math.sqrt(p.v/mx)); }); pts.sort(function(a,b){ return b.v-a.v; });
  var vides=[], dv={}; Object.keys(POS28).forEach(function(k){ var p=POS28[k], c=p.x+"/"+p.y; if(!vu[c] && !dv[c]){ dv[c]=1; vides.push(p); } });
  var B=[], fs=12, choc=function(b, p){ if(b.x<2||b.y<2||b.x+b.w>CAR28.W-2||b.y+b.h>CAR28.H-24) return true; if(B.some(function(q){ return b.x<q.x+q.w+2&&q.x<b.x+b.w+2&&b.y<q.y+q.h&&q.y<b.y+b.h; })) return true;
    return pts.some(function(q){ if(q===p) return false; var dx=Math.max(b.x-q.x,0,q.x-b.x-b.w), dy=Math.max(b.y-q.y,0,q.y-b.y-b.h); return dx*dx+dy*dy<q.r*q.r; }); };
  pts.slice().sort(function(a,b){ return (b.k===sel)-(a.k===sel) || b.v-a.v; }).forEach(function(p){ var w=p.l.length*fs*0.56, h=fs*1.15, T=[["start",p.x+p.r+4,p.y-h/2],["end",p.x-p.r-4-w,p.y-h/2],["middle",p.x-w/2,p.y-p.r-h-1],["middle",p.x-w/2,p.y+p.r+1]], q=p.r*0.72+3; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function(c){ T.push([c[0]>0?"start":"end", c[0]>0?p.x+q:p.x-q-w, c[1]>0?p.y+q-3:p.y-q-h+3]); });
    for(var i=0;i<T.length;i++){ var b={x:T[i][1], y:T[i][2], w:w, h:h}; if(!choc(b,p)){ B.push(b); p.lab={a:T[i][0], x:T[i][0]==="start"?b.x:T[i][0]==="end"?b.x+w:b.x+w/2, y:b.y+h/2}; break; } } });
  return {pts:pts, hors:hors, nr:nr, vides:vides, km20:20/111.2/(CAR28.la1-CAR28.la0)*CAR28.H};
}
function carteNote28(M, rec, nr){ var f=function(v){ return ent(v)+(rec?" FCFA":""); }, T=["La surface des bulles est proportionnelle au total."]; if(M.hors.length) T.push("Hors carte : "+M.hors.map(function(o){ return o.l+" ("+f(o.v)+")"; }).join(", ")+"."); if(M.nr) T.push(nr+" : "+f(M.nr)+"."); return T.join(" "); }
/* btn(k, infobulle, choisi) : attributs du clic ; tip(o) : texte de l'infobulle. */
function carteHTML28(L, sel, btn, tip, rec, nr){
  var M=carte28(L, sel); if(!M.pts.length && !M.hors.length) return '<p class="empty">Aucune commune à placer pour cette sélection.</p>';
  return '<div class="vx-carte"><svg viewBox="0 0 '+CAR28.W+' '+CAR28.H+'" role="group" aria-label="Carte des communes">'+M.vides.map(function(p){ return '<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="2" class="vide"></circle>'; }).join("")+
    M.pts.map(function(p){ var t=tip(p); return '<circle cx="'+p.x.toFixed(1)+'" cy="'+p.y.toFixed(1)+'" r="'+p.r.toFixed(1)+'" class="bulle'+(sel&&sel!==p.k?" off":"")+'" tabindex="0" role="button" aria-label="'+esc(t.replace(/\n/g,", "))+'" '+btn(p.k,t,sel===p.k)+'></circle>'; }).join("")+
    M.pts.filter(function(p){ return p.lab; }).map(function(p){ return '<text x="'+p.lab.x.toFixed(1)+'" y="'+p.lab.y.toFixed(1)+'" text-anchor="'+p.lab.a+'" dominant-baseline="central"'+(sel===p.k?' class="choisi"':'')+'>'+esc(p.l)+'</text>'; }).join("")+
    '<path d="M8 '+(CAR28.H-8)+'h'+M.km20.toFixed(1)+'" class="ech"></path><text x="8" y="'+(CAR28.H-18)+'" class="km">20 km</text></svg></div><p class="small muted">'+esc(carteNote28(M,rec,nr))+'</p>';
}
function carteDess28(titre, L, sel, rec, nr){
  var M=carte28(L, sel), rap=CAR28.H/CAR28.W, note=carteNote28(M,rec,nr);
  return {titre:titre, h:860*rap+56, dessin:function(x,X,Y,W,Hm){ var w=Hm?Math.min(W,(Hm-52)/rap):W, k=w/CAR28.W, X0=X+(W-w)/2; if(!M.pts.length){ vTxt27(x,"Aucune commune à placer pour cette sélection.",X,Y+20,"22px",GC.muted); return; }
    x.fillStyle="#F3F5F1"; x.fillRect(X0,Y,w,w*rap); x.fillStyle="#B9C3BD"; M.vides.forEach(function(p){ x.beginPath(); x.arc(X0+p.x*k,Y+p.y*k,2*k,0,7); x.fill(); });
    M.pts.forEach(function(p){ x.globalAlpha=sel&&sel!==p.k?0.25:0.8; x.fillStyle=V27_COUL[1]; x.beginPath(); x.arc(X0+p.x*k,Y+p.y*k,p.r*k,0,7); x.fill(); x.globalAlpha=1; x.strokeStyle="#FFFFFF"; x.lineWidth=1.2*k; x.stroke(); });
    M.pts.forEach(function(p){ if(p.lab) vTxt27(x,p.l,X0+p.lab.x*k,Y+p.lab.y*k,(sel===p.k?"bold ":"")+(12*k).toFixed(1)+"px",GC.ink,p.lab.a==="middle"?"center":p.lab.a==="end"?"right":"left"); });
    var ye=Y+(CAR28.H-8)*k; x.strokeStyle=GC.muted; x.lineWidth=3; x.beginPath(); x.moveTo(X0+8*k,ye); x.lineTo(X0+(8+M.km20)*k,ye); x.stroke(); vTxt27(x,"20 km",X0+8*k,ye-9*k,(10*k).toFixed(1)+"px",GC.muted);
    var px=19; do { x.font=px+"px Arial"; } while(x.measureText(note).width>W && --px>13); vTxt27(x,note,X,Y+w*rap+28,px+"px",GC.muted,"left",W); }};
}
function carteListe28(D, mes){ var G=vGroupe27(vFiltre27(D,mes,"commune"),"commune",mes); return Object.keys(G).map(function(k){ return {k:k, l:vLibVal27(D,"commune",k), v:G[k]}; }); }

/* ================= Version 1.28 : accueil, même présentation que le tableau de bord du CADE ================= */
var ACC28=[["commune","Commune","Toutes"],["secteur","Activité","Toutes"],["forme","Forme juridique","Toutes"],["cons","Conseiller","Tous"],["seg","Segment","Tous"],["feu","Suivi","Tous"],["genre","Promoteur","Tous"]];
var ACC28_ORD={seg:["A","B","C","none"], feu:["Vert","Orange","Rouge","none"], genre:["F","H","?"]};
var ACC28_COUL={seg:{A:["--segA","#A85E1E"],B:["--segB","#2D6A8A"],C:["--segC","#2D7A4C"]}, feu:{Vert:["--good","#2D7A4C"],Orange:["--warn","#A8680A"],Rouge:["--bad","#B03F2C"]}};
var ACC28_FIG=[["seg","Segments d'encadrement"],["feu","Suivi trimestriel"],["genre","Promoteurs"],["commune","Entreprises par commune"],["secteur","Entreprises par activité"],["forme","Entreprises par forme juridique"],["cons","Entreprises par conseiller"]];
function accF28(){ return C.hf || (C.hf={}); }
function accVal28(e, d){ return (d==="commune"?vCle27(e.commune):d==="secteur"?vCle27(e.activite||e.secteur):d==="forme"?normForme(e.forme):d==="cons"?e.conseiller:d==="seg"?segOf(e)||"none":d==="feu"?e.feu||"none":e.genre) || "?"; }
function accLib28(d, k){
  if(d==="seg") return k==="none"?"À diagnostiquer":k+" · "+SEGLAB[k]; if(d==="feu") return k==="none"?"Pas encore suivi":k; if(d==="genre") return k==="F"?"Femmes":k==="H"?"Hommes":"Non renseigné";
  if(k==="?") return "Non renseigné"; if(d==="cons") return APP().membreNom(k); if(d==="forme") return k; return vTitre27(k, d==="commune"); }
function accLibE28(d, k){ var e=d==="commune"||d==="secteur"?APP().ENT.filter(function(x){ return accVal28(x,d)===k; })[0]:null; return e&&k!=="?"?vTitre27(d==="commune"?e.commune:(e.activite||e.secteur), d==="commune"):accLib28(d,k); }
function accFiltre28(L, sauf){ var F=accF28(); return L.filter(function(e){ return Object.keys(F).every(function(d){ return !F[d] || d===sauf || accVal28(e,d)===F[d]; }); }); }
function accGroupe28(d, max){
  var G={}, F=accF28(); accFiltre28(APP().ENT, d).forEach(function(e){ var k=accVal28(e,d); G[k]=(G[k]||0)+1; });
  var tot=Object.keys(G).reduce(function(s,k){ return s+G[k]; },0), ks=ACC28_ORD[d]?ACC28_ORD[d].filter(function(k){ return G[k]; }):Object.keys(G).filter(function(k){ return k!=="?"; }).sort(function(a,b){ return G[b]-G[a]||(a<b?-1:1); });
  var vus=ks.length<=max+1?ks:ks.slice(0,max), F0=F[d]; if(F0 && ks.indexOf(F0)>=0 && vus.indexOf(F0)<0) vus=vus.concat([F0]); var reste=ks.filter(function(k){ return vus.indexOf(k)<0; });
  if(!ACC28_ORD[d] && G["?"]) vus=vus.concat(["?"]);
  return {d:d, G:G, tot:tot, vus:vus, reste:reste, mx:Math.max.apply(null, Object.keys(G).map(function(k){ return G[k]; }).concat([1]))};
}
function accBtn28(d, k, tip, sel){ return 'type="button" data-act="c_acc_set" data-d="'+d+'" data-k="'+esc(k)+'" aria-pressed="'+(sel?"true":"false")+'" data-tip="'+esc(tip)+'"'; }
function accTip28(d, k, v, tot){ return accLibE28(d,k)+"\n"+ent(v)+" entreprise"+(v>1?"s":"")+" · "+nf(Math.round(v/tot*1000)/10)+" %"; }
function accBarres28(d, max){
  var o=accGroupe28(d, C.hplus&&C.hplus[d]?999:max), F=accF28(); if(!o.tot) return '<p class="empty">Aucune entreprise pour cette sélection.</p>';
  return '<div class="vx-bs">'+o.vus.map(function(k){ var v=o.G[k], on=F[d]===k, c=(ACC28_COUL[d]||{})[k], gris=k==="?"||k==="none"; return '<button class="vx-b'+(F[d]&&!on?" off":"")+(gris?" nr":"")+'" '+accBtn28(d,k,accTip28(d,k,v,o.tot),on)+'><span class="vx-bl">'+esc(accLibE28(d,k))+'</span><span class="vx-bt"><i style="width:'+Math.max(0.5,v/o.mx*100).toFixed(2)+'%'+(c?';background:var('+c[0]+')':'')+'"></i></span><b class="num">'+ent(v)+'</b></button>'; }).join("")+'</div>'+
    (o.reste.length||C.hplus&&C.hplus[d]&&o.vus.length>max+1?'<button class="btn sm ghost" style="align-self:flex-start" data-act="c_acc_more" data-d="'+d+'">'+(o.reste.length?"Voir les "+o.reste.length+" autres":"Réduire la liste")+'</button>':'');
}
function accBarDess28(d, titre){
  var o=accGroupe28(d,8), F=accF28(), L=o.vus.map(function(k){ return {k:k, l:accLibE28(d,k), v:o.G[k]}; }); if(o.reste.length) L.splice(L.length-(o.vus.indexOf("?")>=0?1:0),0,{k:"+", l:"Autres ("+o.reste.length+")", v:o.reste.reduce(function(s,k){ return s+o.G[k]; },0)});
  return {titre:titre, h:Math.max(1,L.length)*38+6, dessin:function(x,X,Y,W){ if(!o.tot){ vTxt27(x,"Aucune entreprise pour cette sélection.",X,Y+20,"22px",GC.muted); return; } var wl=W*0.42, wb=W-wl-90;
    L.forEach(function(q,i){ var y=Y+19+i*38, gris=q.k==="?"||q.k==="none"||q.k==="+", c=(ACC28_COUL[d]||{})[q.k]; x.globalAlpha=(F[d]&&F[d]!==q.k)?0.35:1; vTxt27(x,q.l,X,y,(F[d]===q.k?"bold ":"")+"21px",gris?GC.muted:GC.ink,"left",wl-8);
      if(q.k==="+") vTxt27(x,nf(Math.round(q.v/o.tot*1000)/10)+" % du total",X+wl,y,"18px",GC.muted); else { x.fillStyle=c?c[1]:V27_COUL[gris?0:1]; x.fillRect(X+wl,y-10,Math.max(2,q.v/o.mx*wb),20); } vTxt27(x,ent(q.v),X+W,y,"bold 21px",GC.ink,"right"); x.globalAlpha=1; }); }};
}
function accCarteL28(){ var o=accGroupe28("commune",999); return Object.keys(o.G).map(function(k){ return {k:k, l:accLibE28("commune",k), v:o.G[k]}; }); }
function accRetards28(e){ var lv=(e.visites||[]).slice(-1)[0], j=lv?Math.round((new Date(TODAY)-new Date(lv.date))/864e5):null; return {sans:!!e.notes && (j==null||j>45), pdi:(e.pdi||[]).some(function(p){ return p.statut!=="Fait" && p.echeance && p.echeance<TODAY; })}; }
function accTuiles28(){
  var L=accFiltre28(APP().ENT), n=L.length, tous=APP().ENT.length, di=L.filter(function(e){ return e.notes; }).length, pd=L.filter(function(e){ return e.pdiValide; }).length, f=L.filter(function(e){ return e.genre==="F"; }).length, vm=0, act=0, fait=0, ve={};
  L.forEach(function(e){ (e.visites||[]).forEach(function(v){ if(String(v.date).slice(0,7)===TODAY.slice(0,7)){ vm++; ve[e.id]=1; } }); (e.pdi||[]).forEach(function(p){ act++; if(p.statut==="Fait") fait++; }); });
  var R=L.map(accRetards28), sans=R.filter(function(r){ return r.sans; }).length, ret=R.filter(function(r){ return r.pdi; }).length, rg=L.filter(function(e){ return e.feu==="Rouge"; }).length, al=L.filter(function(e,i){ return e.notes && (e.feu==="Rouge"||R[i].sans||R[i].pdi); }).length;
  var tx=function(a,b){ return b?Math.round(a/b*100):null; }, T=function(lib,val,t,note){ return {lib:lib, val:ent(val), unite:"", t:t, note:note, neutre:true}; }, nv=Object.keys(ve).length;
  return [T("Entreprises suivies",n,null,(n<tous?"sur "+ent(tous)+" au portefeuille · ":"")+(n?f+" dirigée"+(f>1?"s":"")+" par une femme ("+tx(f,n)+" %)":"Aucune entreprise")),
    T("Entreprises diagnostiquées",di,tx(di,n),"des entreprises · "+(n-di)+" à diagnostiquer"), T("PDI validés",pd,tx(pd,di),"des entreprises diagnostiquées"),
    T("Actions de PDI faites",fait,tx(fait,act),"des actions prévues ("+ent(act)+")"), T("Visites ce mois-ci",vm,null,nv+" entreprise"+(nv>1?"s":"")+" visitée"+(nv>1?"s":"")), T("Entreprises à traiter",al,null,rg+" feu rouge · "+sans+" sans visite depuis 45 j · "+ret+" PDI en retard")];
}
function accFiltresTxt28(){ var F=accF28(), L=ACC28.filter(function(t){ return F[t[0]]; }).map(function(t){ return t[1]+" : "+accLibE28(t[0],F[t[0]]); }); return L.length?"Filtres : "+L.join(" · "):""; }
function accFigs28(){ return ACC28_FIG.filter(function(f){ return f[0]!=="cons" || APP().MEMBRES.length; }); }
function accueil28(){
  if(!APP().ENT.length) return ""; var F=accF28(), on=ACC28.filter(function(t){ return F[t[0]]; }), fig=function(t, corps, k){ return '<section class="card vx-c"><div class="row between vx-h"><h3>'+t+'</h3><button class="vx-dl" type="button" data-act="c_acc_img" data-k="'+k+'" aria-label="Télécharger en image : '+esc(t)+'">'+V27_IC+'<span>Image</span></button></div>'+corps+'</section>'; }, b=function(d){ var f=ACC28_FIG.filter(function(x){ return x[0]===d; })[0]; return fig(f[1], accBarres28(d,8), d); };
  var h='<div class="vx vx-acc"><section class="card vx-bar'+(C.hopen?" ouvert":"")+'" aria-label="Filtres du portefeuille"><div class="vx-f">'+ACC28.filter(function(t){ return t[0]!=="cons"||APP().MEMBRES.length; }).map(function(t){ var d=t[0], S={}; APP().ENT.forEach(function(e){ S[accVal28(e,d)]=1; }); var ks=ACC28_ORD[d]?ACC28_ORD[d].filter(function(k){ return S[k]; }):Object.keys(S).sort(function(a,c){ return (a==="?")-(c==="?") || accLib28(d,a).localeCompare(accLib28(d,c),"fr"); });
      return '<label class="f vx-opt'+(F[d]?" actif":"")+'">'+t[1]+'<select data-hsel="'+d+'"><option value="">'+t[2]+'</option>'+ks.map(function(k){ return '<option value="'+esc(k)+'"'+(F[d]===k?" selected":"")+'>'+esc(accLibE28(d,k))+'</option>'; }).join("")+'</select></label>'; }).join("")+'</div><div class="row between vx-act"><button class="btn sm ghost vx-mob" data-act="c_acc_open">'+(C.hopen?"Masquer les filtres":"Filtres"+(on.length?" ("+on.length+")":""))+'</button><div class="vx-ch">'+
      (on.length?on.map(function(t){ return '<button class="vx-chip" type="button" data-act="c_acc_set" data-d="'+t[0]+'" data-k="'+esc(F[t[0]])+'" aria-label="Retirer le filtre '+esc(t[1])+'">'+esc(t[1]+" : "+accLibE28(t[0],F[t[0]]))+' <span aria-hidden="true">×</span></button>'; }).join("")+'<button class="btn sm ghost" data-act="c_acc_clr">Tout effacer</button>':'<span class="small muted">Cliquez sur un graphique pour filtrer tout l\'écran.</span>')+'</div></div></section>';
  h+=tuilesHTML28(accTuiles28());
  h+='<div class="vx-g2">'+fig("Carte des entreprises suivies", carteHTML28(accCarteL28(), F.commune, function(k,t,s){ return accBtn28("commune",k,t,s).replace('type="button" ',''); }, function(p){ return p.l+"\n"+ent(p.v)+" entreprise"+(p.v>1?"s":""); }, false, "Non renseigné"), "carte")+'<div class="vx-col2">'+b("seg")+b("feu")+b("genre")+'</div></div>';
  h+='<div class="grid g2">'+b("commune")+b("secteur")+b("forme")+(APP().MEMBRES.length?b("cons"):"")+'</div><div class="row"><button class="btn sm" data-act="c_acc_tout">'+V27_IC+' Télécharger toute la synthèse (image)</button></div></div>';
  return h;
}
function tuilesHTML28(T){ return '<div class="vx-ks">'+T.map(function(o){ return '<div class="vx-k"><span class="vx-kl">'+o.lib+'</span><b class="vx-kv num">'+o.val+'</b>'+(o.t!=null?'<div class="bar"><span style="width:'+Math.min(100,o.t)+'%;background:var(--vx1)"></span></div><span class="small"><b>'+o.t+' %</b> '+o.note+'</span>':'<span class="small muted">'+o.note+'</span>')+'</div>'; }).join("")+'</div>'; }
function accFig28(k){ if(k==="carte") return carteDess28("Carte des entreprises suivies", accCarteL28(), accF28().commune, false, "Non renseigné"); var f=ACC28_FIG.filter(function(x){ return x[0]===k; })[0]; return accBarDess28(k, f[1]); }
function accImage28(k){ var f=accFig28(k), ft=accFiltresTxt28(), W=1000, H=62+f.h+(ft?118:90), K=vToile27(W,H,1.8), x=K.x; vTxt27(x,f.titre,30,38,"bold 28px",GC.ink,"left",W-60); vTxt27(x,"Portefeuille au "+fd(TODAY),30,70,"20px",GC.muted); if(ft) vTxt27(x,ft,30,98,"20px",GC.ink,"left",W-60); f.dessin(x,30,ft?116:90,W-60,f.h); vPied27(x,W,H-20); return K.c; }
function accPlanche28(){
  var ft=accFiltresTxt28(), W=1600, g=20, W2=(W-60-g)/2, T=accTuiles28(), O={}; ["carte"].concat(accFigs28().map(function(f){ return f[0]; })).forEach(function(k){ O[k]=accFig28(k); });
  var hs=[O.seg.h+78,O.feu.h+78,O.genre.h+78], hc=Math.max(700, hs[0]+hs[1]+hs[2]+2*g), h2=Math.max(O.commune.h,O.secteur.h)+78, h3=Math.max(O.forme.h,O.cons?O.cons.h:0)+78, y=ft?126:96, H=y+2*142+2*g+hc+g+h2+g+h3+52, K=vToile27(W,H,1.4), x=K.x;
  vTxt27(x,"Entreprises suivies · portefeuille au "+fd(TODAY),30,46,"bold 36px",GC.ink,"left",W-60); if(ft) vTxt27(x,ft,30,90,"24px",GC.ink,"left",W-60);
  T.forEach(function(t,i){ var w=(W-60-2*g)/3; vTuileDess28(x,t,30+(i%3)*(w+g),y+Math.floor(i/3)*(142+g),w); }); y+=2*(142+g);
  vCadre27(x,O.carte,30,y,W2,hc); var X=30+W2+g, yy=y; ["seg","feu","genre"].forEach(function(k,i){ vCadre27(x,O[k],X,yy,W2,i===2?hc-(yy-y):hs[i]); yy+=hs[i]+g; }); y+=hc+g;
  vCadre27(x,O.commune,30,y,W2,h2); vCadre27(x,O.secteur,X,y,W2,h2); y+=h2+g; vCadre27(x,O.forme,30,y,W2,h3); if(O.cons) vCadre27(x,O.cons,X,y,W2,h3); vPied27(x,W,y+h3+28); return K.c;
}
function accRendu28(t){ var y=window.scrollY, a=t.getAttribute("data-act"), d=t.getAttribute("data-d"), k=t.getAttribute("data-k"); vBulle27(null); APP().render(); window.scrollTo(0,y); if(!a) return;
  var L=document.querySelectorAll('.vx-acc [data-act="'+a+'"]'); for(var i=0;i<L.length;i++) if(L[i].getAttribute("data-d")===d && L[i].getAttribute("data-k")===k && !L[i].classList.contains("vx-chip")){ L[i].focus({preventScroll:true}); break; } }
function accClic28(t, a){
  var F=accF28(), d=t.getAttribute("data-d"), k=t.getAttribute("data-k"), j=TODAY;
  if(a==="c_acc_img"){ vSauver27(accImage28(k), vFichier27(accFig28(k).titre+" "+j)); return; } if(a==="c_acc_tout"){ vSauver27(accPlanche28(), vFichier27("synthese entreprises suivies "+j)); return; }
  if(a==="c_acc_set"){ if(F[d]===k) delete F[d]; else F[d]=k; } else if(a==="c_acc_clr") C.hf={}; else if(a==="c_acc_more"){ C.hplus=C.hplus||{}; C.hplus[d]=!C.hplus[d]; } else if(a==="c_acc_open") C.hopen=!C.hopen;
  accRendu28(t);
}
function accChange28(t){ var d=t.getAttribute("data-hsel"); if(t.value) accF28()[d]=t.value; else delete accF28()[d]; accRendu28(t); }
/* Les cercles de la carte se commandent aussi au clavier (Entrée ou Espace). */
document.addEventListener("keydown", function(ev){ if((ev.key==="Enter"||ev.key===" ") && ev.target.matches && ev.target.matches(".vx-carte circle[data-act]")){ ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent("click",{bubbles:true})); } });

/* ================= Écran : tableau de bord ================= */
function vTableau(){
  var per=C.per, K=calc(per), P=K.P, Pl=plan(per.annee), part=P.part, partR=P.partR, ec=ecoule(P), h=vSynthese27(K, P, Pl)+'<h2 style="margin-top:10px">Détail de la période</h2><p class="small muted" style="margin-top:-10px">Tous les chiffres de la période, sans les filtres de la synthèse. Le rapport reprend ce détail et, si vous le choisissez, la synthèse visuelle.</p>'+barreExport("Générer le rapport "+typeRapport(per.type)+" avec graphiques");
  if(!Pl.existe) h+='<p class="ro-banner">Les cibles affichées sont des <b>valeurs d\'exemple</b>. Le propriétaire, le responsable portefeuille ou un conseiller les remplace dans « Plan annuel et référentiel ».</p>';
  function fin(lib, real, cibleAn, sous, pp){
    var cib=cibleAn*(pp==null?partR:pp), t=pct(real,cib), proj=ec>0 && ec<1 ? real/ec : null;
    return '<div class="card"><span class="small muted">'+lib+'</span><b class="num" style="font-family:var(--f-display);font-size:1.5rem">'+ent(real)+' <span class="small muted">FCFA</span></b>'+barre(t)+
      '<span class="small"><b style="color:'+couleur(t)+'">'+(t==null?"—":t+" %")+'</b> de la cible de la période ('+ent(cib)+' FCFA)</span>'+
      (sous?'<span class="small muted">'+sous+'</span>':'')+(proj!=null?'<span class="small muted">Projection fin de période au rythme actuel : '+ent(proj)+' FCFA</span>':'')+'</div>';
  }
  /* Version 1.11 : fenêtre « Total des recettes du CADE » toujours visible en tête du tableau des activités */
  (function(){ var tot=K.cartes+K.pe+K.presta, cib=(Pl.objCartes+Pl.objPE+Pl.objPresta)*partR, t=pct(tot,cib), arec=K.aRecevoir.reduce(function(s,l){ return s+num(l.montant); },0), proj=ec>0 && ec<1 ? tot/ec : null;
    h+='<section class="card" style="border:2px solid var(--brand);background:linear-gradient(135deg,var(--surface),var(--accent-soft))"><div class="row between" style="align-items:flex-start"><div>'+
      '<p class="eyebrow" style="margin:0">Total des recettes du CADE · '+esc(P.label)+'</p>'+
      '<b class="num" style="font-family:var(--f-display);font-size:2.4rem;line-height:1.1">'+ent(tot)+' <span class="small muted">FCFA encaissés</span></b>'+
      '<div class="small">Cartes '+ent(K.cartes)+' · Plateforme électronique '+ent(K.pe)+' · Prestations '+ent(K.presta)+(arec?' · <span style="color:var(--warn)">'+ent(arec)+' à recevoir (non comptés)</span>':'')+'</div></div>'+
      '<div style="min-width:220px;text-align:right"><b class="num" style="font-size:1.8rem;color:'+couleur(t)+'">'+(t==null?"—":t+" %")+'</b><div class="small muted">de la cible de la période ('+ent(cib)+' FCFA)</div>'+(Pl.prevFixe?'<div class="small muted">Prévision '+Pl.annee+' du plan annuel : '+ent(Pl.prevision)+' FCFA</div>':'')+
      (proj!=null?'<div class="small muted">Projection fin de période : '+ent(proj)+' FCFA</div>':'')+'</div></div>'+barre(t)+'</section>'; })();
  h+='<section class="card"><div class="row between"><h2>Objectifs financiers · '+esc(P.label)+'</h2><span class="small muted">Période écoulée : '+Math.round(ec*100)+' %</span></div><div class="grid g4">'+
    fin("Recettes des cartes d'adhésion", K.cartes, Pl.objCartes, K.cartesEnc.length+" carte(s) encaissée(s) par le CADE depuis le "+fd(K.debutFin)+" · "+K.cartesNb+" adhérent(s) dans la base"+(K.cartesGrat?", dont "+progPhrase(K.cartesGrat, progGrat(Pl)):""))+
    fin("Recettes de la Plateforme électronique (PE)", K.pe, Pl.objPE, K.peNb+" recette(s) · étiquettes, logos, factures, supports…")+
    fin("Recettes des prestations du CADE", K.presta, Pl.objPresta, "Business plans et prestations encaissés"+(K.prestaJ.length?" · dont "+K.prestaJ.length+" opération(s) du journal de caisse":"")+(K.aRecevoir.length?" · "+ent(K.aRecevoir.reduce(function(s,l){ return s+num(l.montant); },0))+" FCFA à recevoir, non comptés":""))+
    fin("Financements obtenus par les entreprises", K.financ, Pl.financements, "Montant demandé : "+ent(K.demande)+" FCFA", part)+'</div>'+
    '</section>';

  h+=adhTableauHTML(adhPeriode(P, Pl), P);
  h+=vPrestaTypes(K, P);
  h+=vCreances("Sommes à recevoir à ce jour, toutes périodes (non comptées dans les recettes)");
  h+=vProgTableau(K);
  h+=vInclusionTableau(K);
  h+=recettesParMois(Number(String(P.debut).slice(0,4)), P, Pl);
  h+=vGraphiques(K, P, Pl);
  h+='<section class="card"><h2>Prévu et réalisé par axe de la fiche de poste</h2><div class="tablewrap"><table><thead><tr><th>Axe</th><th>Indicateur</th><th class="num">Réalisé</th><th class="num">Cible</th><th>Taux</th></tr></thead><tbody>';
  INDIC.forEach(function(i){ var r=K.ind[i.id], c=Math.round(Pl.cibles[i.id]*part*10)/10, t=pct(r,c);
    h+='<tr><td><span class="tag">'+i.axe+'</span></td><td>'+esc(i.lib)+(i.src!=="real"?' <span class="small muted">(auto)</span>':'')+'</td><td class="num"><b>'+ent(r)+'</b></td><td class="num">'+nf(c)+'</td><td><div class="row" style="flex-wrap:nowrap;gap:8px">'+barre(t)+'<b class="small num" style="color:'+couleur(t)+';min-width:44px">'+(t==null?"—":t+" %")+'</b></div></td></tr>'; });
  h+='</tbody></table></div><p class="small muted">Vert à partir de 90 % de la cible de la période, orange de 60 à 89 %, rouge en dessous. « (auto) » : compté depuis les diagnostics, PDI et visites déjà enregistrés dans Yokkute.</p></section>';

  var rel=aRelancer();
  h+='<div class="grid g2"><section class="card"><div class="row between"><h2>Cartes à renouveler</h2><span class="tag">'+rel.length+'</span></div>';
  if(!rel.length) h+='<p class="empty">Aucune carte n\'arrive à échéance dans les 30 prochains jours.</p>';
  rel.slice(0,8).forEach(function(x){ var late=x.echeance<TODAY; h+='<div class="alert" data-act="c_tab" data-v="cartes"><b class="'+(late?"ko":"")+'" style="min-width:92px">'+fd(x.echeance)+'</b><span>'+esc(x.entrepriseNom)+' <span class="small muted">'+esc(x.matricule||"")+' · '+esc(x.categorie||"")+'</span></span></div>'; });
  if(rel.length>8) h+='<p class="small muted">… et '+(rel.length-8)+' autre(s), voir l\'onglet « Cartes d\'adhésion ».</p>';
  h+='</section><section class="card"><h2>Activités saisies par membre</h2>';
  var au=Object.keys(K.parAuteur).sort(function(a,b){ return K.parAuteur[b]-K.parAuteur[a]; });
  if(!au.length) h+='<p class="empty">Aucune activité saisie sur la période.</p>';
  else { var mx=K.parAuteur[au[0]]; h+='<div class="tablewrap"><table><tbody>'+au.map(function(a){ return '<tr><td>'+esc(APP().court(a))+'</td><td style="width:45%"><div class="bar"><span style="width:'+Math.round(K.parAuteur[a]/mx*100)+'%;background:var(--accent)"></span></div></td><td class="num"><b>'+K.parAuteur[a]+'</b></td></tr>'; }).join("")+'</tbody></table></div>'; }
  h+='</section></div>';

  var fil=REAL.map(function(r){ return {d:r.creeLe||r.date, txt:'<span class="tag">'+r.axe+'</span> '+esc(r.type)+(r.entrepriseNom?' · '+esc(r.entrepriseNom):''), a:r.auteur, j:r.date}; })
    .concat(ADH.filter(function(x){ return !x.importe; }).map(function(x){ return {d:x.creeLe||x.date, txt:'<span class="tag">Carte</span> '+esc(x.nature||"")+' · '+esc(x.entrepriseNom)+' · '+ent(num(x.montant))+' FCFA', a:x.auteur, j:x.date}; }))
    .concat(valides(PE).filter(function(x){ return !x.importe; }).map(function(x){ return {d:x.creeLe||x.date, txt:'<span class="tag">PE</span> '+esc(x.prestationLib||"")+' · '+esc(x.entrepriseNom)+' · '+ent(num(x.montant))+' FCFA', a:x.auteur, j:x.date}; }))
    .sort(function(a,b){ return a.d<b.d?1:-1; }).slice(0,10);
  h+='<section class="card"><h2>Dernières activités de l\'équipe</h2>';
  if(!fil.length) h+='<p class="empty">Rien pour l\'instant. Les activités apparaissent ici dès leur saisie.</p>';
  else h+='<div class="timeline">'+fil.map(function(f){ return '<div class="ev"><span class="small muted">'+fd(f.j)+'</span><span>'+f.txt+' <span class="small muted">· '+esc(APP().court(f.a))+'</span></span></div>'; }).join("")+'</div>';
  return h+'</section>';
}

/* ================= Écran : journal des activités ================= */
function nouvelleReal(){ var ax=axesSaisissables()[0].code; return {date:TODAY, axe:ax, type:typesOf(ax)[0].t, entTxt:"", participants:"", femmes:"", handicap:"", migrants:"", montant:"", mode:"Espèces", recu:"", institution:INSTITUTIONS[0], montantDemande:"", montantObtenu:"", obs:""}; }
function vForm(){
  var f=C.form, a=axe(f.axe), ty=typeOf(f.axe, f.type);
  var h='<section class="editor"><h3 class="full">'+(f.id?"Modifier l'activité":"Nouvelle activité réalisée")+'</h3>'+(f.tacheTitre?'<p class="small full">Pour la tâche : <b>'+esc(f.tacheTitre)+'</b></p>':'')+
    '<label class="f">Date<input type="date" id="cf_date" value="'+esc(f.date)+'" max="'+TODAY+'"></label>'+
    '<label class="f">Axe de la fiche de poste<select id="cf_axe">'+axesSaisissables().map(function(x){ return '<option value="'+x.code+'"'+(f.axe===x.code?" selected":"")+'>'+x.code+' · '+esc(x.lib)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f full">Type d\'action<select id="cf_type">'+typesOf(f.axe).map(function(x){ return '<option'+(f.type===x.t?" selected":"")+'>'+esc(x.t)+'</option>'; }).join("")+'</select></label>';
  if(a.note) h+='<p class="small muted full">'+esc(a.note)+'</p>';
  /* Version 1.8.1 : une prestation payante (BP, agrément, FRA…) peut concerner une entreprise suivie, un adhérent de la base ou un autre client. */
  if(a.ent!=="non") h+='<label class="f full">'+(ty.m?'Client (entreprise suivie, adhérent ou autre client)':'Entreprise concernée')+(a.ent==="oui"?' (obligatoire)':' (facultatif)')+'<input type="text" id="cf_ent" list="'+(ty.m?'c_adhs':'c_ents')+'" value="'+esc(f.entTxt)+'" placeholder="'+(ty.m?'Choisissez dans la liste ou tapez le nom du client':'Tapez le nom ou le matricule, puis choisissez dans la liste')+'" autocomplete="off"></label>'+(ty.m?adhList():entList());
  if(ty.p) h+='<label class="f">Nombre de participants<input type="number" min="0" id="cf_part" value="'+esc(f.participants)+'"></label><label class="f">Dont femmes<input type="number" min="0" id="cf_fem" value="'+esc(f.femmes)+'"></label>'+
    '<label class="f">Dont personnes handicapées<input type="number" min="0" id="cf_hand" value="'+esc(f.handicap)+'"></label><label class="f">Dont migrants de retour (FMRRK)<input type="number" min="0" id="cf_migr" value="'+esc(f.migrants)+'"></label>';
  if(ty.m) h+='<label class="f">Montant encaissé (FCFA, 0 si gratuit)<input type="number" min="0" step="500" id="cf_mt" value="'+esc(f.montant)+'"></label>'+
    '<label class="f">Mode de paiement<select id="cf_mode">'+MODES.map(function(x){ return '<option'+(f.mode===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">N° de reçu<input type="text" id="cf_recu" value="'+esc(f.recu)+'"></label><div></div>';
  if(ty.f) h+='<label class="f">Institution<select id="cf_inst">'+INSTITUTIONS.map(function(x){ return '<option'+(f.institution===x?" selected":"")+'>'+esc(x)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Montant demandé (FCFA)<input type="number" min="0" step="1000" id="cf_dem" value="'+esc(f.montantDemande)+'"></label>'+
    '<label class="f">Montant obtenu (FCFA, si accordé)<input type="number" min="0" step="1000" id="cf_obt" value="'+esc(f.montantObtenu)+'"></label><div></div>';
  h+='<label class="f full">Observation ou compte rendu<textarea id="cf_obs" placeholder="Ce qui a été fait, résultat, suite à donner…">'+esc(f.obs)+'</textarea></label>'+
    '<div class="full row between"><button class="btn ghost" data-act="c_fcancel">Annuler</button><button class="btn primary" data-act="c_fsave">'+(f.taskId?"Enregistrer et terminer la tâche":"Enregistrer l\'activité")+'</button></div></section>';
  return h;
}
function saveForm(){
  var f=C.form, a=axe(f.axe), ty=typeOf(f.axe, f.type), e=null;
  if(!f.date || f.date>TODAY){ toast("Indiquez une date qui n'est pas dans le futur."); return; }
  if(a.ent!=="non" && String(f.entTxt).trim()){ e=entFromText(f.entTxt); }
  var cli=(!e && ty.m) ? (baseFromText(f.entTxt) || (String(f.entTxt||"").trim()?{mat:"", nom:String(f.entTxt).trim()}:null)) : null;
  if(a.ent==="oui" && !e && !cli){ toast(ty.m?"Indiquez le client de la prestation.":"Choisissez l'entreprise dans la liste proposée (axe "+a.code+")."); return; }
  if(ty.p && num(f.femmes)>num(f.participants)){ toast("Le nombre de femmes dépasse le nombre de participants."); return; }
  if(ty.f && num(f.montantObtenu)>0 && num(f.montantDemande)>0 && num(f.montantObtenu)>num(f.montantDemande)){ toast("Le montant obtenu dépasse le montant demandé : vérifiez."); return; }
  var old=f.id ? REAL.filter(function(r){ return r.id===f.id; })[0] : null;
  var doc={date:f.date, axe:f.axe, type:f.type, entrepriseId:e?e.id:"", entrepriseNom:e?e.nom:cli?cli.nom:(a.ent==="option"?String(f.entTxt||"").trim():""), matricule:e?e.id:(cli&&cli.mat)||"",
    participants:ty.p?num(f.participants):null, femmes:ty.p?num(f.femmes):null, handicap:ty.p?num(f.handicap):null, migrants:ty.p?num(f.migrants):null,
    montant:ty.m?num(f.montant):null, modePaiement:ty.m?f.mode:"", recu:ty.m?String(f.recu||"").trim():"",
    institution:ty.f?f.institution:"", montantDemande:ty.f?num(f.montantDemande):null, montantObtenu:ty.f?num(f.montantObtenu):null,
    obs:String(f.obs||"").trim(), auteur:old?old.auteur:ME().email, creeLe:old?old.creeLe:new Date().toISOString(), creeMs:old?old.creeMs:Date.now(), majLe:new Date().toISOString(), majPar:ME().email};
  if(old){ doc.id=old.id; DB.save("realisations", old.id, doc); toast("Activité modifiée."); }
  else { var rid=DB.add("realisations", doc); APP().journal("realisation", e, a.code+" · "+f.type+(doc.montant?" · "+money(doc.montant):""));
    var tk=f.taskId ? APP().TACHES.filter(function(x){ return x.id===f.taskId; })[0] : null;
    var pg=f.progId ? progById(f.progId) : null;
    if(pg){ pg.statut="Réalisé"; pg.realisationId=rid; pg.realiseLe=new Date().toISOString(); progSave(pg); }
    if(tk){ APP().terminerTache(tk, rid); toast("Activité enregistrée et tâche terminée"+(tk.recurrence?" (la suivante est programmée).":".")); }
    else toast(pg?"Activité enregistrée : elle passe à « Réalisé » dans la programmation.":"Activité enregistrée."); }
  var retour=f.retour; C.form=null;
  if(retour==="taches"){ APP().go("taches"); return; }
  if(retour==="prog"){ C.tab="prog"; APP().render(); return; }
  if(retour){ C.tab=retour; }
  APP().render();
}
function vJournal(){
  var h=rulesWarn();
  if(canSaisir()) h+='<div class="row between"><p class="small muted">Chaque action menée est rattachée à un axe de la fiche de poste : le tableau de bord se remplit tout seul.</p>'+(C.form?'':'<button class="btn primary" data-act="c_fnew">+ Nouvelle activité</button>')+'</div>';
  if(canImporter()) h+='<div class="row between" style="margin-top:6px"><p class="small muted">Actions menées mais pas encore saisies : remplissez le modèle Excel (une ligne par action), puis importez-le. Elles comptent dans les indicateurs de leur mois.</p><div class="row"><button class="btn sm ghost" data-act="c_amodele">Télécharger le modèle Excel</button><label class="btn sm file-btn">Importer des activités<input type="file" id="c_afile" accept=".xls,.xlsx"></label></div></div>';
  if(C.aimp) h+=vActImport();
  if(C.form) h+=vForm();
  if(canImporter()) h+=vActImports();
  var jf=C.jf, L=REAL.slice();
  if(jf.axe) L=L.filter(function(r){ return r.axe===jf.axe; });
  if(jf.qui) L=L.filter(function(r){ return r.auteur===jf.qui; });
  if(jf.q){ var q=cle(jf.q); L=L.filter(function(r){ return cle(r.type+" "+r.entrepriseNom+" "+r.obs).indexOf(q)>=0; }); }
  L.sort(function(a,b){ return a.date<b.date?1:a.date>b.date?-1:((a.creeLe||"")<(b.creeLe||"")?1:-1); });
  var auteurs={}; REAL.forEach(function(r){ auteurs[r.auteur]=1; });
  h+='<div class="card"><div class="filters"><label class="f s">Rechercher<input type="search" id="c_jq" value="'+esc(jf.q)+'" placeholder="Type, entreprise, observation…"></label>'+
    '<label class="f">Axe<select id="c_jaxe"><option value="">Tous les axes</option>'+AXES.map(function(x){ return '<option value="'+x.code+'"'+(jf.axe===x.code?" selected":"")+'>'+x.code+' · '+esc(x.lib)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Saisi par<select id="c_jqui"><option value="">Toute l\'équipe</option>'+Object.keys(auteurs).map(function(m){ return '<option value="'+esc(m)+'"'+(jf.qui===m?" selected":"")+'>'+esc(APP().court(m))+'</option>'; }).join("")+'</select></label></div>'+
    '<div class="row between"><span class="small muted">'+L.length+' activité(s)</span><button class="btn sm ghost" data-act="c_xlsj">Exporter en Excel</button></div></div>';
  if(!L.length) h+='<p class="empty">Aucune activité à afficher.</p>';
  L.slice(0,200).forEach(function(r){
    var det=[]; if(r.participants!=null) det.push(r.participants+" participant(s)"+(r.femmes?" dont "+r.femmes+" femme(s)":""));
    if(r.montant) det.push("encaissé "+money(r.montant)+(r.modePaiement?" ("+r.modePaiement+")":"")+(r.recu?" · reçu "+r.recu:""));
    if(r.institution) det.push(r.institution+(r.montantDemande?" · demandé "+money(r.montantDemande):"")+(r.montantObtenu?" · obtenu "+money(r.montantObtenu):""));
    var ed=canEditDoc(r);
    h+='<div class="task"><div class="row between" style="align-items:flex-start"><div style="min-width:0"><b><span class="tag">'+esc(r.axe)+'</span> '+esc(r.type)+'</b><div class="small muted">'+fd(r.date)+
      (r.entrepriseId?' · <a href="#" data-act="fiche" data-id="'+esc(r.entrepriseId)+'">'+esc(r.entrepriseNom)+'</a>':(r.entrepriseNom?' · '+esc(r.entrepriseNom)+' (non inscrite)':''))+' · '+(r.importe?'importé':'saisi')+' par '+esc(APP().court(r.auteur))+'</div>'+
      (det.length?'<p class="small">'+esc(det.join(" · "))+'</p>':'')+(r.obs?'<p class="small">'+esc(r.obs)+'</p>':'')+'</div>'+
      (ed?'<div class="row"><button class="btn sm ghost" data-act="c_fedit" data-id="'+esc(r.id)+'">Modifier</button><button class="btn sm ghost danger" data-act="c_fdel" data-id="'+esc(r.id)+'">'+(C.delR===r.id?"Confirmer la suppression":"Supprimer")+'</button></div>':'')+'</div></div>'; });
  if(L.length>200) h+='<p class="small muted">Seules les 200 plus récentes sont affichées : utilisez les filtres ou l\'export Excel.</p>';
  return h;
}

/* ================= Écran : cartes d'adhésion ================= */
function nouvelleAdh(){ var c=plan(Number(TODAY.slice(0,4))).cartes[0]||{code:"",tarif:0}; return {date:TODAY, entTxt:"", nom:"", matricule:"", categorie:c.code, montant:c.tarif, nature:"Nouvelle adhésion", echeance:addDur(TODAY,12,"mois"), mode:"Espèces", recu:""}; }
function natureAuto(mat){ return mat && ADH.some(function(x){ return x.matricule===mat && x.statut!=="Annulée"; }) ? "Renouvellement" : "Nouvelle adhésion"; }
function vAdhForm(){
  var f=C.adh, cartes=plan(Number(String(f.date).slice(0,4))||Number(TODAY.slice(0,4))).cartes;
  return '<section class="editor"><h3 class="full">'+(f.id?"Modifier la vente":"Vente ou renouvellement d'une carte d'adhésion")+'</h3>'+
    '<label class="f full">Adhérent ou entreprise déjà connu<input type="text" id="ca_ent" list="c_adhs" value="'+esc(f.entTxt)+'" placeholder="Nom ou matricule, puis choisissez dans la liste" autocomplete="off"></label>'+adhList()+
    '<label class="f">Ou nom de l\'entreprise (non encore inscrite)<input type="text" id="ca_nom" value="'+esc(f.nom)+'"></label>'+
    '<label class="f">Matricule CCIAK<input type="text" id="ca_mat" value="'+esc(f.matricule)+'" placeholder="Ex. CO-…"></label>'+
    '<label class="f">Catégorie de carte<select id="ca_cat">'+cartes.map(function(c){ return '<option value="'+esc(c.code)+'"'+(f.categorie===c.code?" selected":"")+'>'+esc(c.lib)+' · '+ent(num(c.tarif))+' FCFA</option>'; }).join("")+'</select></label>'+
    '<label class="f">Montant encaissé (FCFA)<input type="number" min="0" step="500" id="ca_mt" value="'+esc(f.montant)+'"></label>'+
    '<label class="f">Nature<select id="ca_nat">'+["Nouvelle adhésion","Renouvellement"].map(function(x){ return '<option'+(f.nature===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Date d\'encaissement<input type="date" id="ca_date" value="'+esc(f.date)+'" max="'+TODAY+'"></label>'+
    '<label class="f">Valable jusqu\'au<input type="date" id="ca_ech" value="'+esc(f.echeance)+'"></label>'+
    '<label class="f">Mode de paiement<select id="ca_mode">'+MODES.map(function(x){ return '<option'+(f.mode===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">N° de reçu<input type="text" id="ca_recu" value="'+esc(f.recu)+'"></label>'+
    '<div class="full row between"><button class="btn ghost" data-act="c_acancel">Annuler</button><button class="btn primary" data-act="c_asave">Enregistrer la carte</button></div></section>';
}
function saveAdh(){
  var f=C.adh, e=String(f.entTxt||"").trim() ? entFromText(f.entTxt) : null, b=(!e && String(f.entTxt||"").trim()) ? baseFromText(f.entTxt) : null;
  var nom=e?e.nom:b?b.nom:String(f.nom||"").trim(), mat=e?e.id:b?b.mat:String(f.matricule||"").trim();
  if(!nom){ toast("Choisissez l'entreprise dans la liste ou saisissez son nom."); return; }
  if(num(f.montant)<=0){ toast("Indiquez le montant encaissé."); return; }
  if(!f.date || f.date>TODAY){ toast("La date d'encaissement ne peut pas être dans le futur."); return; }
  if(!f.echeance || f.echeance<=f.date){ toast("La date de validité doit être postérieure à la date d'encaissement."); return; }
  if(String(f.recu||"").trim() && ADH.some(function(x){ return x.id!==f.id && x.recu===String(f.recu).trim() && x.statut!=="Annulée"; })){ toast("Ce numéro de reçu est déjà enregistré : vérifiez."); return; }
  var old=f.id ? ADH.filter(function(x){ return x.id===f.id; })[0] : null;
  var c=plan(Number(f.date.slice(0,4))).cartes.filter(function(x){ return x.code===f.categorie; })[0];
  var doc={date:f.date, entrepriseId:e?e.id:"", entrepriseNom:nom, matricule:mat, categorie:f.categorie, categorieLib:c?c.lib:f.categorie, montant:num(f.montant),
    nature:f.nature, echeance:f.echeance, modePaiement:f.mode, recu:String(f.recu||"").trim(), statut:old?old.statut:"Valide",
    auteur:old?old.auteur:ME().email, creeLe:old?old.creeLe:new Date().toISOString(), creeMs:old?old.creeMs:Date.now(), majLe:new Date().toISOString(), majPar:ME().email};
  if(old){ doc.id=old.id; DB.save("adhesions", old.id, doc); toast("Vente modifiée."); }
  else { DB.add("adhesions", doc); APP().journal("adhesion", e, doc.nature+" · "+doc.categorieLib+" · "+money(doc.montant)); toast("Carte enregistrée."); }
  var ret=f.retour; C.adh=null; if(ret) C.tab=ret; APP().render();
}
function vCartes(){
  var h=rulesWarn(), y=C.per.annee, Pl=plan(y);
  var A=ADH.filter(function(x){ return String(x.date).slice(0,4)===String(y); }), V=A.filter(function(x){ return x.statut!=="Annulée"; });
  var CE=cartesEncaissees().filter(function(x){ return String(x.date).slice(0,4)===String(y); }), tot=CE.reduce(function(s,x){ return s+x.montant; },0), cib=Pl.objCartes;
  if(canSaisir()) h+='<div class="row between"><p class="small muted">Chaque carte vendue ou renouvelée alimente directement l\'objectif financier « cartes d\'adhésion ».</p>'+(C.adh?'':'<button class="btn primary" data-act="c_anew">+ Vendre une carte</button>')+'</div>';
  if(C.adh) h+=vAdhForm();
  h+='<section class="card"><div class="row between"><h2>Recettes des cartes · '+y+'</h2><div class="row"><select id="c_cyear" style="width:auto">'+yearOpts(y)+'</select></div></div>'+
    '<div class="grid g3">'+
    '<div class="card kpi"><span class="v num">'+ent(tot)+'</span><span class="l">FCFA encaissés par le CADE depuis le '+fd(Pl.debutFin)+', sur '+ent(cib)+' visés ('+(pct(tot,cib)==null?"—":pct(tot,cib)+" %")+')</span>'+barre(pct(tot,cib))+'</div>'+
    '<div class="card kpi"><span class="v num">'+V.length+'</span><span class="l">adhérents dans la base '+y+' (liste CCIAK et cartes vendues dans l\'application) · '+CE.length+' carte(s) encaissée(s) à la caisse du CADE</span></div>';
  var ech=ADH.filter(function(x){ return x.statut!=="Annulée" && x.echeance && x.echeance.slice(0,4)===String(y) && x.echeance<=TODAY; }).length,
      ren=CE.filter(function(x){ return x.nature==="Renouvellement"; }).length;
  h+='<div class="card kpi"><span class="v num">'+(ech?Math.round(ren/ech*100)+" %":"—")+'</span><span class="l">taux de renouvellement (renouvellements ÷ cartes échues)</span></div></div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Catégorie</th><th class="num">Tarif</th><th class="num">Adhérents (base)</th><th class="num">Cible</th><th class="num">Encaissé (caisse CADE)</th><th>Taux</th></tr></thead><tbody>';
  Pl.cartes.forEach(function(c){ var L=V.filter(function(x){ return x.categorie===c.code; }), m=CE.filter(function(x){ return x.categorie===c.code; }).reduce(function(s,x){ return s+x.montant; },0), t=pct(L.length,num(c.cible));
    h+='<tr><td>'+esc(c.lib)+'</td><td class="num">'+ent(num(c.tarif))+'</td><td class="num"><b>'+L.length+'</b></td><td class="num">'+ent(num(c.cible))+'</td><td class="num">'+ent(m)+'</td><td>'+barre(t)+'</td></tr>'; });
  h+='</tbody></table></div></section>';

  h+=vRelances();

  var nImp=A.filter(function(x){ return x.importe; }).length; A=A.filter(function(x){ return !x.importe; });
  h+='<section class="card"><div class="row between"><h2>Ventes enregistrées en '+y+' ('+A.length+')</h2><button class="btn sm ghost" data-act="c_xlsa">Exporter en Excel</button></div>';
  if(nImp) h+='<p class="small muted">S\'y ajoutent '+nImp+' adhésion(s) importées de la liste CCIAK, comptées dans les totaux ci-dessus et détaillées dans l\'onglet <a href="#" data-act="c_tab" data-v="base">Base des adhérents</a>.</p>';
  if(!A.length) h+='<p class="empty">Aucune carte enregistrée pour cette année.</p>';
  else { h+='<div class="tablewrap"><table><thead><tr><th>Date</th><th>Entreprise</th><th class="hide-sm">Catégorie</th><th class="num">Montant</th><th class="hide-sm">Reçu</th><th class="hide-sm">Valable jusqu\'au</th><th></th></tr></thead><tbody>';
    A.sort(function(a,b){ return a.date<b.date?1:-1; }).forEach(function(x){ var an=x.statut==="Annulée";
      h+='<tr style="'+(an?"opacity:.55;text-decoration:line-through":"")+'"><td>'+fd(x.date)+'</td><td>'+esc(x.entrepriseNom)+'<div class="small muted">'+esc(x.nature)+(x.matricule?' · '+esc(x.matricule):'')+' · '+esc(APP().court(x.auteur))+(an?' · annulée : '+esc(x.motifAnnulation||""):'')+'</div></td><td class="hide-sm">'+esc(x.categorieLib||x.categorie)+'</td><td class="num">'+ent(num(x.montant))+'</td><td class="hide-sm">'+esc(x.recu||"—")+'</td><td class="hide-sm">'+fd(x.echeance)+'</td><td>'+
        (!an && canEditDoc(x)?'<button class="btn sm ghost" data-act="c_aedit" data-id="'+esc(x.id)+'">Modifier</button>':'')+(!an && isMgr()?'<button class="btn sm ghost danger" data-act="c_aannul" data-id="'+esc(x.id)+'">Annuler</button>':'')+'</td></tr>';
      if(C.annuler===x.id) h+='<tr><td colspan="7"><div class="confirm"><label class="f">Motif de l\'annulation (obligatoire)<input type="text" id="c_motif" placeholder="Ex. : erreur de saisie, doublon, remboursement"></label><div class="row"><button class="btn sm ghost" data-act="c_aannulno">Retour</button><button class="btn sm danger" data-act="c_aannulok" data-id="'+esc(x.id)+'">Confirmer l\'annulation</button></div></div></td></tr>'; });
    h+='</tbody></table></div><p class="small muted">Une recette ne se supprime pas : le propriétaire ou le responsable portefeuille l\'annule avec un motif, et la ligne reste visible pour la traçabilité.</p>'; }
  return h+'</section>';
}

/* ================= Version 1.8 : recettes propres par mois et import du journal de caisse ================= */
function vPrestaTypes(K, P){
  var Pl=plan(Number(P.debut.slice(0,4))), cat=(Pl.presta||[]).filter(function(c){ return PRESTA_TYPES.indexOf(c.ty)>=0; }), L=(K.prestaParType||[]).slice();
  cat.forEach(function(c){ if(!L.some(function(o){ return o.type===c.ty; })) L.push({type:c.ty, n:0, mt:0}); });
  if(!L.length && !isConsLike()) return "";
  var vis=function(ty){ var c=cat.filter(function(x){ return x.ty===ty; })[0]; return c ? {n:num(c.cible)*P.partR, mt:num(c.tarif)*num(c.cible)*P.partR} : null; };
  var h='<section class="card"><div class="row between"><h2>Prestations de service du CADE · '+esc(P.label)+'</h2>'+(isConsLike()?'<button class="btn sm primary" data-act="c_qpresta" data-r="tableau">+ Saisir une prestation</button>':'')+'</div>';
  if(!L.length) h+='<p class="empty">Aucune prestation encaissée sur la période. Saisissez un business plan, un agrément local ou un dossier FRA avec son montant.</p>';
  else { var tv=L.reduce(function(s2,o){ var v=vis(o.type); return s2+(v?v.mt:0); },0);
    h+='<div class="tablewrap"><table><thead><tr><th>Prestation</th><th class="num">Nombre</th><th class="num">Visé</th><th class="num">Montant encaissé (FCFA)</th><th class="num">Montant visé</th><th class="num">Taux</th></tr></thead><tbody>'+
    L.map(function(o){ var v=vis(o.type), t=v?pct(o.mt, v.mt):null; return '<tr><td>'+esc(o.type)+'</td><td class="num">'+ent(o.n)+'</td><td class="num">'+(v?nf(Math.round(v.n*10)/10):"—")+'</td><td class="num">'+ent(o.mt)+'</td><td class="num">'+(v?ent(Math.round(v.mt)):"—")+'</td><td class="num">'+(t==null?"—":t+" %")+'</td></tr>'; }).join("")+
    '<tr><td><b>Total</b></td><td class="num"><b>'+ent(L.reduce(function(s2,o){ return s2+o.n; },0))+'</b></td><td></td><td class="num"><b>'+ent(K.presta)+'</b></td><td class="num"><b>'+ent(Math.round(tv))+'</b></td><td class="num"><b>'+(pct(K.presta,tv)==null?"—":pct(K.presta,tv)+" %")+'</b></td></tr></tbody></table></div>'+
    (K.aRecevoir.length?'<p class="small" style="margin-top:8px"><b>À recevoir (non encaissé, non compté) :</b> '+K.aRecevoir.map(function(l){ return esc(l.client)+' · '+esc(l.pres||l.cat)+' · '+ent(l.montant)+' FCFA ('+fd(l.date)+')'; }).join(" ; ")+'. Passez la ligne à « Encaissé » dans le journal des recettes une fois l\'argent reçu, puis réimportez.</p>':'')+
    '<p class="small muted">Business plans, agréments (local, FRA), dossiers de crédit, formations payantes et conseil au forfait : saisies du journal des activités avec un montant, et lignes reprises du journal de caisse. Visé : catalogue du plan annuel, au prorata des mois de la période gérés par le CADE.</p>'; }
  return h+'</section>';
}
/* v1.22 : somme d'une colonne des recettes mensuelles sur les mois de la période */
function sommeRm(Dm, P, c){ var a=Number(P.debut.slice(5,7)), b=Number(P.fin.slice(5,7)); return Dm.mo.filter(function(r){ return r.m>=a && r.m<=b; }).reduce(function(s,r){ return s+r[c]; },0); }
/* v1.22 : cumul de l'année jusqu'à la fin de la période (ou jusqu'à aujourd'hui si la période n'est pas finie), comparé à la cible annuelle.
   Rien pour un rapport annuel, qui couvre déjà l'année. */
function cumulAnnuel(P, Pl){
  if(P.label.indexOf("Année")===0) return null;
  var y=Number(P.debut.slice(0,4)), jusqu=TODAY<P.fin && TODAY>=P.debut ? TODAY : P.fin, mj=Number(jusqu.slice(5,7)), Dm=recettesMoisData(y);
  var dep=String(Pl.debutFin).slice(0,4)===String(y)?Pl.debutFin:y+"-01-01"; if(jusqu<dep) return null;
  var tot=Dm.mo.filter(function(r){ return r.m<=mj; }).reduce(function(s,r){ return s+r.t; },0), cib=Pl.objCartes+Pl.objPE+Pl.objPresta, t=pct(tot,cib);
  return {tot:tot, cib:cib, t:t, jusqu:jusqu, texte:"recettes propres encaissées du "+fd(dep)+" au "+fd(jusqu)+" : "+ent(tot)+" FCFA, soit "+(t==null?"—":t+" %")+" de la cible annuelle ("+ent(cib)+" FCFA). Ce chiffre n'entre pas dans les résultats de la période."};
}
function rappelAnnuel(P, Pl){ var c=cumulAnnuel(P, Pl); return c ? '<p class="small muted" style="margin-top:8px;border-top:1px dashed var(--line);padding-top:6px"><b>Rappel, cumul de l\'année</b> : '+esc(c.texte)+'</p>' : ""; }
/* ===== v1.23 : adhésions de la période (mois, trimestre, semestre, année).
   Nouvelles adhésions : base des adhérents (liste CCIAK importée, cartes vendues dans l'application).
   v1.24 : les renouvellements, que la liste CCIAK ne contient pas, sont repris du journal des recettes (lignes « Renouvellement » encaissées) ;
   ils comptent dans les adhésions de la période sans entrer dans la base des adhérents, qui reste la liste CCIAK. ===== */
function progGrat(Pl){ var G=(Pl||{}).gratuites||{}, nom=String(G.programme||"").trim()||"programme partenaire";
  return {nom:nom, court:progCourt(nom), coachs:(G.coachs||[]).map(function(c){ return String(c).trim(); }).filter(Boolean)}; }
function progCourt(nom){ nom=String(nom||""); return (nom.match(/\(([^)]+)\)\s*$/)||[])[1] || nom; }
function progPhrase(n, g){ return n+" entreprise(s) appartenant au programme "+g.nom+" (adhésions gratuites"+(g.coachs.length?" ; coachs : "+g.coachs.join(", "):"")+")"; }
function promDe(x){ if(x.prom) return x.prom; var e=x.entrepriseId?APP().byId(x.entrepriseId):null; return e?(e.prom||[e.prenom,e.nomP].filter(Boolean).join(" ")):""; }
function adhPeriode(P, Pl){
  var inP=function(d){ d=String(d||"").slice(0,10); return d && d>=P.debut && d<=P.fin; };
  var tri=function(a,b){ return String(a.date)<String(b.date)?-1:String(a.date)>String(b.date)?1:0; };
  var L=ADH.filter(function(x){ return inP(x.date); }).sort(tri);
  var J=JREN.filter(function(x){ return inP(x.date); }), estRen=function(x){ return x.nature==="Renouvellement"; };
  var V=L.filter(function(x){ return x.statut!=="Annulée"; }).concat(J.filter(estRen)).sort(tri), An=L.filter(function(x){ return x.statut==="Annulée"; });
  var o={V:V, An:An, tot:V.length, nouv:V.filter(function(x){ return !estRen(x); }).length, ren:V.filter(estRen).length, grat:V.filter(function(x){ return !!x.gratuite; }).length,
    renJ:J.filter(estRen).length, rap:J.filter(function(x){ return !estRen(x); }), prog:progGrat(Pl)};
  var cats=Pl.cartes.map(function(c){ return c.code; }); V.forEach(function(x){ if(cats.indexOf(x.categorie)<0) cats.push(x.categorie); });
  o.cat=cats.map(function(c){ var X=V.filter(function(x){ return x.categorie===c; }), pc=Pl.cartes.filter(function(k){ return k.code===c; })[0];
    return {code:c, lib:(pc&&pc.lib)||CAT_LIB[c]||c||"Non précisée", nouv:X.filter(function(x){ return !estRen(x); }).length, ren:X.filter(estRen).length, tot:X.length, cible:pc?num(pc.cible)*P.part:0}; })
    .filter(function(c){ return c.tot || c.cible; });
  o.cible=Pl.cartes.reduce(function(a,c){ return a+num(c.cible); },0)*P.part; o.taux=pct(o.tot, o.cible);
  var m1=Number(P.debut.slice(5,7)), m2=Number(P.fin.slice(5,7)); o.mois=[];
  if(m2>m1) for(var m=m1;m<=m2;m++){ var k=P.debut.slice(0,4)+"-"+String(m).padStart(2,"0"), X=V.filter(function(x){ return String(x.date).slice(0,7)===k; });
    o.mois.push({m:m, nouv:X.filter(function(x){ return !estRen(x); }).length, ren:X.filter(estRen).length, tot:X.length}); }
  o.enc=cartesEncaissees().filter(function(x){ return inP(x.date); }).length;
  return o;
}
function adhChiffres(A){ return [["Nouvelles adhésions (liste CCIAK et ventes de l'application)", String(A.nouv)],["Renouvellements"+(A.renJ?" (dont "+A.renJ+" repris du journal des recettes)":""), String(A.ren)],["Total des adhésions de la période", String(A.tot)],
  ["Dont entreprises du programme "+A.prog.nom+" (adhésions gratuites)", String(A.grat)],
  ["Cartes visées sur la période (plan annuel)", ent(Math.round(A.cible))],["Taux de réalisation", A.taux==null?"—":A.taux+" %"],["Pour mémoire : cartes encaissées par la caisse du CADE", String(A.enc)]]
  .concat(A.rap.length?[["Contrôle : adhésions encaissées en caisse, absentes de la liste CCIAK (à rapprocher, non comptées)", String(A.rap.length)]]:[]); }
function adhCatRows(A){ return A.cat.map(function(c){ var t=pct(c.tot,c.cible); return [c.lib, String(c.nouv), String(c.ren), String(c.tot), ent(Math.round(c.cible)), t==null?"—":t+" %"]; })
  .concat(A.cat.length>1?[["Total", String(A.nouv), String(A.ren), String(A.tot), ent(Math.round(A.cible)), A.taux==null?"—":A.taux+" %"]]:[]); }
function adhMoisRows(A){ return A.mois.map(function(r){ return [MOISN[r.m-1], String(r.nouv), String(r.ren), String(r.tot)]; }); }
var ADH_COLS=["N°","Date","Raison sociale","Promoteur","Matricule","Catégorie","Nature","Gratuité","Montant"];
var CAT_COURT={EI:"EI / SUARL", GIE:"GIE / Coop.", SOC:"SARL / SA"};
function adhListeRows(L){ return L.map(function(x,i){ return [String(i+1), String(x.date||"").slice(0,10).split("-").reverse().join("/"), x.journal?"—":(x.entrepriseNom||""), x.journal?(x.entrepriseNom||""):promDe(x), x.matricule||"", CAT_COURT[x.categorie]||x.categorieLib||x.categorie||"",
  (x.nature||"")+(x.journal?" (journal)":""), x.gratuite?progCourt(x.gratuite):"", ent(num(x.montant))]; }); }
var ADH_NOTE="Nouvelles adhésions comptées dans la base des adhérents (liste CCIAK importée, cartes vendues dans l'application) ; renouvellements repris du journal des recettes (lignes « Renouvellement » encaissées), la liste CCIAK ne les contenant pas ; hors adhésions annulées. Cible : nombre de cartes du plan annuel, au prorata des mois de la période. Les cartes encaissées par la caisse du CADE (à partir du début de sa gestion financière) relèvent des recettes et peuvent différer (cartes gratuites, payées à la CCIAK, à recevoir).";
function adhRapportHTML(A, P){
  var h='<h2>Adhésions de la période</h2><p><b>'+A.tot+' adhésion(s)</b> sur la période ('+esc(P.label)+') : '+A.nouv+' nouvelle(s) adhésion(s) et '+A.ren+' renouvellement(s)'+
    (A.cible?' ; '+(A.taux==null?"—":A.taux+" %")+' des '+ent(Math.round(A.cible))+' cartes visées sur la période':'')+'.</p>'+
    (A.grat?'<p>Dont <b>'+esc(progPhrase(A.grat, A.prog))+'</b>.</p>':'');
  h+=tab(["Indicateur","Nombre"], adhChiffres(A));
  if(A.cat.length) h+='<h3>Par catégorie</h3>'+tab(["Catégorie","Nouvelles","Renouvellements","Total","Visées","Taux"], adhCatRows(A));
  if(A.mois.length) h+='<h3>Par mois</h3>'+tab(["Mois","Nouvelles","Renouvellements","Total"], adhMoisRows(A).concat([["Total", String(A.nouv), String(A.ren), String(A.tot)]]));
  return h+'<p class="small">'+esc(ADH_NOTE)+'</p>';
}
function adhTableauHTML(A, P){
  var h='<section class="card"><div class="row between"><h2>Adhésions de la période · '+esc(P.label)+'</h2>'+(A.cible?'<span class="small muted">'+(A.taux==null?"—":A.taux+" %")+' des '+ent(Math.round(A.cible))+' cartes visées</span>':'')+'</div>'+
    '<div class="grid g4">'+kpiC(A.tot,"adhésions sur la période",couleur(A.taux))+kpiC(A.nouv,"nouvelles adhésions (liste CCIAK)")+kpiC(A.ren,"renouvellements"+(A.renJ?" (journal des recettes)":""))+kpiC(A.grat,"dont programme "+A.prog.court+" (gratuites)")+'</div>';
  if(A.grat) h+='<p class="small"><b>Dont '+esc(progPhrase(A.grat, A.prog))+'.</b></p>';
  if(A.cat.length) h+='<div class="tablewrap"><table><thead><tr><th>Catégorie</th><th class="num">Nouvelles</th><th class="num">Renouvellements</th><th class="num">Total</th><th class="num">Visées</th><th>Taux</th></tr></thead><tbody>'+
    adhCatRows(A).map(function(r,i,T){ var last=(A.cat.length>1 && i===T.length-1); return '<tr>'+r.map(function(c,j){ return '<td'+(j?' class="num"':'')+'>'+(last?'<b>'+esc(c)+'</b>':esc(c))+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table></div>';
  if(A.mois.length) h+='<p class="small">Par mois : '+A.mois.map(function(r){ return MOISN[r.m-1]+' '+r.tot+(r.ren?' (dont '+r.ren+' renouv.)':''); }).join(" · ")+'</p>';
  if(A.rap.length) h+='<p class="small warnbox" style="display:block"><b>Contrôle :</b> '+A.rap.length+' adhésion(s) encaissée(s) en caisse sur la période ne figurent pas dans la liste CCIAK ('+esc(A.rap.slice(0,4).map(function(x){ return x.entrepriseNom; }).join(", "))+(A.rap.length>4?'…':'')+') : à rapprocher, non comptées dans les adhésions.</p>';
  return h+'<p class="small muted">'+A.enc+' carte(s) encaissée(s) par la caisse du CADE sur la période (voir les recettes). '+esc(ADH_NOTE.split(" ; hors")[0])+'.</p></section>';
}
function recettesMoisData(y){
  var mo=[], tot={adh:0, ren:0, pe:0, pr:0}, an=String(y), CE=cartesEncaissees();
  for(var m=1;m<=12;m++){ var k=an+"-"+String(m).padStart(2,"0"), inM=function(d){ return String(d||"").slice(0,7)===k; };
    var A=CE.filter(function(x){ return inM(x.date); });
    var r={m:m, adh:somme(A.filter(function(x){ return x.nature!=="Renouvellement"; })), ren:somme(A.filter(function(x){ return x.nature==="Renouvellement"; })),
      pe:somme(valides(PE).filter(function(x){ return inM(x.date) && encaisseDate(x.date); })),
      pr:REAL.filter(function(x){ return inM(x.date) && encaisseDate(x.date); }).reduce(function(s,x){ return s+num(x.montant); },0)+prestaImporteesPayees().filter(function(l){ return inM(l.date); }).reduce(function(s,l){ return s+num(l.montant); },0)};
    r.t=r.adh+r.ren+r.pe+r.pr; ["adh","ren","pe","pr"].forEach(function(c){ tot[c]+=r[c]; }); mo.push(r); }
  return {mo:mo, tot:tot, T:tot.adh+tot.ren+tot.pe+tot.pr};
}
function recettesParMois(y, P, Pl){
  var Dm=recettesMoisData(y), an=String(y), m1=P?Number(P.debut.slice(5,7)):1, m2=P?Number(P.fin.slice(5,7)):12;
  var mo=Dm.mo.filter(function(r){ return r.m>=m1 && r.m<=m2; }), tot={adh:0, ren:0, pe:0, pr:0};
  mo.forEach(function(r){ ["adh","ren","pe","pr"].forEach(function(c){ tot[c]+=r[c]; }); }); var T=tot.adh+tot.ren+tot.pe+tot.pr;
  var rappel=(P && Pl) ? rappelAnnuel(P, Pl) : "";
  if(!T) return rappel ? '<section class="card"><h2>Recettes propres · '+esc(P.label)+'</h2><p class="empty">Aucune recette encaissée sur la période.</p>'+rappel+'</section>' : "";
  var h='<section class="card"><div class="row between"><h2>Recettes propres par mois · '+esc(P?P.label:an)+'</h2><span class="small muted">Encaissé par le CADE à partir du '+fd(plan(y).debutFin)+' (journal des recettes et saisies de l\'application)</span></div><div class="tablewrap"><table><thead><tr><th>Mois</th><th class="num">Adhésions</th><th class="num">Renouvellements</th><th class="num">Plateforme électronique</th><th class="num">BP et prestations</th><th class="num">Total</th></tr></thead><tbody>';
  mo.forEach(function(r){ if(!r.t) return; h+='<tr><td>'+MOISN[r.m-1]+'</td><td class="num">'+ent(r.adh)+'</td><td class="num">'+ent(r.ren)+'</td><td class="num">'+ent(r.pe)+'</td><td class="num">'+ent(r.pr)+'</td><td class="num"><b>'+ent(r.t)+'</b></td></tr>'; });
  h+='<tr><td><b>'+(P&&P.label.indexOf("Année")!==0?"Total de la période":"Total")+'</b></td><td class="num"><b>'+ent(tot.adh)+'</b></td><td class="num"><b>'+ent(tot.ren)+'</b></td><td class="num"><b>'+ent(tot.pe)+'</b></td><td class="num"><b>'+ent(tot.pr)+'</b></td><td class="num"><b>'+ent(T)+'</b></td></tr>';
  h+='<tr><td class="small muted">Part</td>'+["adh","ren","pe","pr"].map(function(c){ return '<td class="num small muted">'+Math.round(tot[c]/T*100)+' %</td>'; }).join("")+'<td></td></tr></tbody></table></div>'+rappel+'</section>';
  return h;
}
function lireJournal(buf, nomFichier){
  /* Version 1.9.1 : toutes les feuilles qui ont les colonnes Catégorie et Montant sont lues (classeur à une feuille par mois, ou feuille unique). */
  var wb=XLSX.read(buf, {type:"array", cellDates:true}), feuilles=[];
  wb.SheetNames.forEach(function(n){ var r=XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, raw:true, defval:""});
    for(var i=0;i<Math.min(r.length,10);i++){ var ks=r[i].map(function(c){ return cle(c); }); if(ks.indexOf("CATEGORIE")>=0 && ks.some(function(k){ return k.indexOf("MONTANT")===0; })){ feuilles.push({n:n, rows:r, hi:i}); break; } } });
  /* Classeur mensuel : seules les feuilles Janvier…Décembre ; sinon (ancien classeur organisé) la première feuille trouvée, pour ne pas compter deux fois les feuilles de contrôle. */
  var fm=feuilles.filter(function(F){ return MOISN.some(function(m){ return cle(m)===cle(F.n); }); });
  feuilles=fm.length ? fm : feuilles.slice(0,1);
  if(!feuilles.length){ toast("Aucune feuille de recettes trouvée : utilisez le classeur « Journal des recettes » (colonnes Catégorie et Montant)."); return; }
  var L=[], ign={adh:0, aut:0}, corr=0, sansDate=0, seq=0;
  feuilles.forEach(function(F){ var rows=F.rows, hi=F.hi;
  var H=rows[hi].map(function(c){ return cle(c); }), col=function(){ for(var a=0;a<arguments.length;a++){ var k=H.indexOf(arguments[a]); if(k>=0) return k; } for(var b=0;b<arguments.length;b++){ for(var z=0;z<H.length;z++) if(H[z].indexOf(arguments[b])===0) return z; } return -1; };
  var cD=col("DATE"), cM=col("N MOIS","NO MOIS"), cC=col("CLIENT"), cS=col("STATUT JURIDIQUE"), cK=col("CATEGORIE"), cP=col("PRESTATION"), cL=col("LIBELLE D ORIGINE","LIBELLE"), cT=col("MONTANT FCFA","MONTANT"), cO=col("COACH"), cX=col("MATRICULE CCIAK RETROUVE","MATRICULE"), cQ=col("QUANTITE","QTE"), cMo=col("MODE DE PAIEMENT","MODE"), cR=col("N RECU","NO RECU","RECU"), cSt=col("STATUT DU PAIEMENT","PAIEMENT");
  rows.slice(hi+1).forEach(function(r, i){
    var k=cle(r[cK]), mt=num(r[cT]); if(!k || !mt) return;
    var cat=/^PLATEFORME|^PE$/.test(k)?"PE":/^PRESTATION|^BP|BUSINESS/.test(k)?"Prestations":/^RENOUVEL/.test(k)?"Renouvellement":/^ADHESION/.test(k)?"Adhésion":"";
    if(!cat){ ign.aut++; return; }
    var d=r[cD], ds=""; if(d instanceof Date) ds=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); else { var mm=String(d||"").match(/(\d{1,2})\D+(\d{1,2})\D+(\d{4})/); if(mm) ds=mm[3]+"-"+mm[2].padStart(2,"0")+"-"+mm[1].padStart(2,"0"); }
    var nm=cM>=0?Number(r[cM]):0; if(!ds){ if(!nm){ sansDate++; return; } ds="2026-"+String(nm).padStart(2,"0")+"-28"; corr++; }
    if(nm && Number(ds.slice(5,7))!==nm){ var jj=Math.min(Number(ds.slice(8,10)),28); ds=ds.slice(0,4)+"-"+String(nm).padStart(2,"0")+"-"+String(jj).padStart(2,"0"); corr++; }
    var lib=String(cL>=0?r[cL]:"").trim(), q=lib.match(/(\d+)\s*[*x×]\s*(\d+)\s*$/i), mat=String(cX>=0?r[cX]:"").trim();
    seq++; L.push({n:seq, feuille:F.n, date:ds, client:String(r[cC]||"").trim(), statut:String(cS>=0?r[cS]:"").trim(), cat:cat, pres:String(cP>=0?r[cP]:"").trim(), libelle:lib, montant:mt,
      quantite:(cQ>=0 && num(r[cQ])>0)?num(r[cQ]):q?Number(q[2]):1, coach:String(cO>=0?r[cO]:"").trim(), mat:/^[A-Z]{2}\d{10}$/.test(mat.toUpperCase())?mat.toUpperCase():"",
      mode:String(cMo>=0?r[cMo]:"").trim(), recu:String(cR>=0?r[cR]:"").trim(), paye:!(cSt>=0 && /RECEVOIR|NON PAYE|NON ENCAISSE|ATTENTE|CREDIT/.test(cle(r[cSt])))});
  });
  });
  if(!L.length){ toast("Aucune recette (adhésion, renouvellement, PE ou prestation) dans ce fichier."); return; }
  var mois={}, an={}; L.forEach(function(l){ var k=l.date.slice(0,7); an[l.date.slice(0,4)]=1; var m=mois[k]||(mois[k]={k:k, lab:MOISN[Number(k.slice(5,7))-1]+" "+k.slice(0,4), PE:0, Prestations:0, Renouvellement:0, "Adhésion":0, Rec:0}); if(l.paye===false) m.Rec+=l.montant; else m[l.cat]+=l.montant; });
  var vuMat={}, vuNom={}; ADHDOCS.concat(lignesImportees().map(function(x){ return {matricule:x.mat, entrepriseNom:x.nom, date:x.date}; })).forEach(function(x){ if(x.statut==="Annulée") return; var a=String(x.date).slice(0,4); if(x.matricule) vuMat[x.matricule+"|"+a]=1; var k=cleNom(x.entrepriseNom); if(k) vuNom[k+"|"+a]=1; });
  var dejaA=L.filter(function(l){ return (l.cat==="Adhésion"||l.cat==="Renouvellement") && journalDejaAdh(l, vuMat, vuNom); });
  var ans=Object.keys(an).sort();
  C.jimp={fichier:nomFichier, feuille:feuilles.length>1?feuilles.length+" feuilles : "+feuilles.map(function(F){ return F.n; }).join(", "):feuilles[0].n, lignes:L, mois:Object.keys(mois).sort().map(function(k){ return mois[k]; }), ign:ign, corr:corr, sansDate:sansDate, annees:ans,
    aRec:L.filter(function(l){ return l.paye===false; }), renDeja:dejaA.length, nouvA:L.filter(function(l){ return l.cat==="Adhésion" || l.cat==="Renouvellement"; }).length-dejaA.length,
    nouvAmt:L.filter(function(l){ return (l.cat==="Adhésion"||l.cat==="Renouvellement") && dejaA.indexOf(l)<0; }).reduce(function(s,l){ return s+l.montant; },0), remplace:journalImporte().filter(function(l){ return ans.indexOf(String(l.date).slice(0,4))>=0; }).length};
  APP().render(); window.scrollTo(0,0);
}
function vJournalImport(){
  var I=C.jimp, t=function(c){ return I.lignes.filter(function(l){ return l.cat===c; }); }, sm=function(L){ return L.reduce(function(s,l){ return s+l.montant; },0); };
  var h='<section class="editor"><h3 class="full">Aperçu de l\'import du journal des recettes · '+esc(I.fichier)+' (« '+esc(I.feuille)+' »)</h3>';
  h+='<div class="full tablewrap"><table><thead><tr><th>Mois</th><th class="num">Adhésions</th><th class="num">Renouvellements</th><th class="num">Plateforme électronique</th><th class="num">Prestations de service</th><th class="num">Total encaissé</th><th class="num">À recevoir (non compté)</th></tr></thead><tbody>'+
    I.mois.map(function(m){ return '<tr><td>'+esc(m.lab)+'</td><td class="num">'+ent(m["Adhésion"])+'</td><td class="num">'+ent(m.Renouvellement)+'</td><td class="num">'+ent(m.PE)+'</td><td class="num">'+ent(m.Prestations)+'</td><td class="num"><b>'+ent(m["Adhésion"]+m.Renouvellement+m.PE+m.Prestations)+'</b></td><td class="num">'+(m.Rec?ent(m.Rec):"—")+'</td></tr>'; }).join("")+
    (function(){ var T={a:0,r:0,p:0,s:0,x:0}; I.mois.forEach(function(m){ T.a+=m["Adhésion"]; T.r+=m.Renouvellement; T.p+=m.PE; T.s+=m.Prestations; T.x+=m.Rec; });
      return '<tr><td><b>Total</b></td><td class="num"><b>'+ent(T.a)+'</b></td><td class="num"><b>'+ent(T.r)+'</b></td><td class="num"><b>'+ent(T.p)+'</b></td><td class="num"><b>'+ent(T.s)+'</b></td><td class="num"><b>'+ent(T.a+T.r+T.p+T.s)+'</b></td><td class="num"><b>'+ent(T.x)+'</b></td></tr>'; })()+'</tbody></table></div>';
  if(I.aRec.length) h+='<p class="warnbox small" style="display:block"><b>'+I.aRec.length+' ligne(s) « À recevoir » ('+ent(I.aRec.reduce(function(s,l){ return s+l.montant; },0))+' FCFA)</b> : montrées dans la dernière colonne, <b>non comptées dans les recettes</b> tant qu\'elles ne sont pas passées à « Encaissé ».</p>';
  h+='<ul class="full small"><li>'+t("PE").length+' recette(s) de la Plateforme électronique, rangées dans le catalogue de la Plateforme électronique.</li><li>'+t("Prestations").length+' prestation(s) (business plans, agréments, FRA…), comptées dans « Prestations de service du CADE ».</li>'+
    '<li>'+(t("Adhésion").length+t("Renouvellement").length)+' adhésion(s) et renouvellement(s) → recettes des cartes (caisse du CADE) ; les renouvellements sont aussi comptés dans les adhésions de la période. La base des adhérents reste la liste CCIAK'+(I.nouvA?' ; '+I.nouvA+' ligne(s) de caisse n\'y sont pas retrouvées (repérées « À RAPPROCHER » dans le journal)':'')+'.</li>'+
    (I.corr?'<li>'+I.corr+' date(s) ramenée(s) dans le mois de la feuille d\'origine.</li>':'')+(I.sansDate?'<li class="ko">'+I.sansDate+' ligne(s) sans date ignorée(s).</li>':'')+
    (I.remplace?'<li><b>Cet import remplace</b> les '+I.remplace+' ligne(s) déjà importées pour '+I.annees.join(", ")+'.</li>':'')+'</ul>';
  h+='<div class="full row between"><button class="btn ghost" data-act="c_jimpno">Annuler</button><button class="btn primary" data-act="c_jimpok">Importer ces '+I.lignes.length+' recettes</button></div></section>';
  return h;
}
function importerJournal(){
  var I=C.jimp, lots={}, at=new Date().toISOString();
  I.lignes.forEach(function(l){ var k="lot_"+l.date.slice(0,4)+"_"+l.date.slice(5,7); (lots[k]=lots[k]||[]).push(l); });
  RIMP.forEach(function(L){ if(I.annees.indexOf(String(L.annee))>=0 && !lots[L.id] && (L.lignes||[]).length) lots[L.id]=[]; });
  Object.keys(lots).forEach(function(k){ var pr=k.split("_"); DB.save("recettes_import", k, {annee:Number(pr[1]), mois:Number(pr[2]), lignes:lots[k], fichier:I.fichier, importLe:at, importPar:ME().email}); });
  var tot=I.lignes.reduce(function(s,l){ return s+l.montant; },0);
  APP().journal("recette_pe", null, "Import du journal des recettes ("+I.fichier+") : "+I.lignes.length+" recette(s), "+money(tot));
  toast(I.lignes.length+" recette(s) importée(s)."); C.jimp=null; APP().render();
}
function vJournalBloc(){
  if(!canImporter()) return "";
  var J=journalImporte(), sm=function(c){ return J.filter(function(l){ return l.cat===c; }).reduce(function(s,l){ return s+num(l.montant); },0); };
  var h='<section class="card"><div class="row between"><h2>Journal des recettes de la caisse (import)</h2><label class="btn file-btn">Importer le journal des recettes<input type="file" id="c_jfile" accept=".xls,.xlsx"></label></div>'+
    '<p class="small muted">Remplissez le classeur « Journal des recettes » (une ligne par recette : adhésion, renouvellement, Plateforme électronique, prestation de service) puis importez-le : chaque recette va dans sa section. Le fichier couvre toute l\'année : complétez toujours le même fichier, un nouvel import de la même année remplace le précédent. <a href="Modele_Journal_des_recettes_CADE.xlsx" download>Télécharger le modèle vide</a>.</p>';
  if(C.jimp) h+=vJournalImport();
  if(J.length) h+='<p class="small">Déjà importé : '+J.length+' recette(s) · PE '+ent(sm("PE"))+' FCFA · prestations '+ent(sm("Prestations"))+' FCFA · renouvellements '+ent(sm("Renouvellement"))+' FCFA.</p>';
  return h+'</section>';
}

/* ================= Écran : base des adhérents · version 1.7 ================= */
function coachEmail(nom){ var k=cle(nom); if(!k) return ""; var m=APP().MEMBRES.filter(function(x){ return x.actif && cle(x.nom)===k; })[0]; return m?m.email:""; }
function baseFiltres(){ return C.bf || (C.bf={q:"", commune:"", forme:"", mois:"", statut:"", paie:"", ctl:""}); }
function statutBase(r){ var e=suiviDe(r.mat); if(!e) return {k:"non", lab:"Non suivie"}; if(e.horsSuivi) return {k:"retiree", lab:"Retirée du suivi"}; return {k:"suivie", lab:"Suivie"+(e.cohorte?" · cohorte "+e.cohorte:"")}; }
function baseFiltrees(){
  var y=C.baseAn||Number(TODAY.slice(0,4)), F=baseFiltres(), q=cle(F.q);
  var ctl=F.ctl||"", src=baseRows(y, ctl==="retires"), dbl={};
  if(ctl==="doublons"){ var nM={}, nN={}; src.forEach(function(r){ if(r.mat) nM[r.mat]=(nM[r.mat]||0)+1; var k=cleNom(r.nom); if(k) nN[k]=(nN[k]||0)+1; });
    src.forEach(function(r){ if((r.mat && nM[r.mat]>1) || (cleNom(r.nom) && nN[cleNom(r.nom)]>1)) dbl[r.rk||r.mat+r.nom]=1; }); }
  return src.filter(function(r){
    if(ctl==="doublons" && !dbl[r.rk||r.mat+r.nom]) return false;
    if(q && cle([r.nom,r.org,r.prom,r.mat,r.tel,r.commune,r.activite,r.coach].join(" ")).indexOf(q)<0) return false;
    if(F.commune && cle(r.commune)!==F.commune) return false;
    if(F.forme && catDeForme(r.forme)!==F.forme) return false;
    if(F.mois && Number(String(r.date).slice(5,7))!==Number(F.mois)) return false;
    if(F.statut && statutBase(r).k!==F.statut) return false;
    if(F.paie==="grat" && !r.gratuite) return false; if(F.paie==="pay" && r.gratuite) return false;
    return true; }).sort(ctl==="doublons" ? function(a,b){ var x=cleNom(a.nom), z=cleNom(b.nom); return x<z?-1:x>z?1:(a.date<b.date?-1:1); } : function(a,b){ return a.date<b.date?1:a.date>b.date?-1:(a.nom<b.nom?-1:1); });
}
function vBaseImport(){
  var I=C.bimp, h='<section class="editor"><h3 class="full">Aperçu de l\'import · '+esc(I.fichier)+'</h3>';
  h+='<p class="full">'+I.lignes.length+' adhérent(s) lus, pour un montant de <b>'+ent(I.total)+' FCFA</b>. '+(I.remplace?'<b>Cet import remplace</b> les '+I.remplace+' ligne(s) déjà importées pour '+I.annees.join(", ")+'.':'')+'</p>';
  h+='<div class="full tablewrap"><table><thead><tr><th>Mois</th><th class="num">Adhérents</th><th class="num">EI / SUARL</th><th class="num">GIE / coop.</th><th class="num">SARL / SA</th><th class="num">Montant (FCFA)</th></tr></thead><tbody>'+
    I.mois.map(function(m){ return '<tr><td>'+esc(m.lab)+'</td><td class="num">'+m.n+'</td><td class="num">'+m.EI+'</td><td class="num">'+m.GIE+'</td><td class="num">'+m.SOC+'</td><td class="num">'+ent(m.mt)+'</td></tr>'; }).join("")+'</tbody></table></div>';
  if(I.gratuites) h+='<p class="full small"><b>'+I.gratuites+' adhésion(s) gratuite(s)</b> (coachs du programme partenaire, voir le plan annuel) : comptées comme adhérents, à 0 FCFA.</p>';
  if(I.sansForme) h+='<p class="full small"><b class="ko">'+I.sansForme+' ligne(s) sans forme juridique</b> : comptées comme entreprise individuelle (3 000 FCFA). Ajoutez une colonne « Forme juridique » au fichier pour les préciser.</p>';
  if(I.erreurs.length) h+='<details class="full"><summary class="small">'+I.erreurs.length+' remarque(s) sur le fichier</summary><ul class="small">'+I.erreurs.slice(0,40).map(function(e){ return '<li>Ligne '+esc(e.ligne)+' · '+esc(e.nom||"")+' : '+esc(e.probleme)+'</li>'; }).join("")+'</ul></details>';
  h+='<div class="full row between"><button class="btn ghost" data-act="c_bimpno">Annuler</button><button class="btn primary" data-act="c_bimpok">Importer ces '+I.lignes.length+' adhérents</button></div></section>';
  return h;
}
function lireBase(buf, nomFichier){
  var res=YKX.lire(buf); if(res.erreur){ toast(res.erreur); return; }
  var erreurs=(res.erreurs||[]).slice(), vu={}, L=[];
  res.lignes.forEach(function(x){
    if(!x.dateIns){ erreurs.push({ligne:"—", nom:x.nom, probleme:"date d'inscription absente ou illisible : ligne non importée"}); return; }
    if(vu[x.id]){ erreurs.push({ligne:"—", nom:x.nom, probleme:"matricule présent deux fois : seule la première ligne est gardée"}); return; } vu[x.id]=1;
    var fo=normForme((x.comp||{}).forme||""), an=Number(x.dateIns.slice(0,4)), cat=catDeForme(fo);
    L.push({mat:x.id, date:x.dateIns, prenom:x.prenom, nomP:x.nomP, prom:x.prom, tel:x.tel, adresse:x.adresse, commune:x.commune, activite:x.activite, nom:x.nom, org:x.org, coach:x.coach, forme:fo, montant:0, _cat:cat}); var dl=L[L.length-1]; dl.montant=montantLigne(dl); dl._grat=!!gratuiteDe(dl.coach, an);
  });
  if(!L.length){ toast("Aucune ligne exploitable dans ce fichier."); return; }
  var mois={}, annees={};
  L.forEach(function(l){ var k=l.date.slice(0,7); annees[l.date.slice(0,4)]=1; var m=mois[k]||(mois[k]={k:k, lab:MOISN[Number(k.slice(5,7))-1]+" "+k.slice(0,4), n:0, EI:0, GIE:0, SOC:0, mt:0}); m.n++; m[l._cat]++; m.mt+=l.montant; });
  var ann=Object.keys(annees).sort(), remplace=lignesImportees().filter(function(l){ return ann.indexOf(String(l.date).slice(0,4))>=0; }).length;
  C.bimp={fichier:nomFichier, lignes:L, total:L.reduce(function(s,l){ return s+l.montant; },0), mois:Object.keys(mois).sort().map(function(k){ return mois[k]; }),
    sansForme:L.filter(function(l){ return !l.forme; }).length, gratuites:L.filter(function(l){ return l._grat; }).length, erreurs:erreurs, annees:ann, remplace:remplace};
  C.tab="base"; APP().render(); window.scrollTo(0,0);
}
function importerBase(){
  var I=C.bimp, lots={}, at=new Date().toISOString();
  I.lignes.forEach(function(l){ var k="lot_"+l.date.slice(0,4)+"_"+l.date.slice(5,7); var c=JSON.parse(JSON.stringify(l)); delete c._cat; delete c._grat; (lots[k]=lots[k]||[]).push(c); });
  LOTS.forEach(function(L){ if(I.annees.indexOf(String(L.annee))>=0 && !lots[L.id] && (L.lignes||[]).length) lots[L.id]=[]; });
  Object.keys(lots).forEach(function(k){ var pr=k.split("_");
    DB.save("adherents", k, {annee:Number(pr[1]), mois:Number(pr[2]), lignes:lots[k], fichier:I.fichier, importLe:at, importPar:ME().email}); });
  APP().journal("adhesion", null, "Import de la liste des adhérents ("+I.fichier+") : "+I.lignes.length+" adhérent(s), "+money(I.total));
  toast(I.lignes.length+" adhérent(s) importé(s)."); C.bimp=null; APP().render();
}
function inscrire(mats, force){
  var y=String(C.bcoh||Number(TODAY.slice(0,4))), Pl=plan(Number(y)), deja=suiviesCohorte(y), rows=baseRows("tous"), faits=0, ignores=0;
  var aFaire=mats.filter(function(m){ var e=suiviDe(m); if(e && !e.horsSuivi){ ignores++; return false; } return true; });
  if(!aFaire.length){ toast(ignores?"Ces entreprises sont déjà suivies.":"Aucune entreprise sélectionnée."); return; }
  if(!force && deja+aFaire.length>Pl.places){ C.depasse={mats:aFaire, y:y, n:deja+aFaire.length, places:Pl.places, gratuites:JSON.parse(JSON.stringify(Pl.gratuites))}; APP().render(); return; }
  aFaire.forEach(function(m){
    var r=rows.filter(function(x){ return x.mat===m; })[0]; if(!r) return; var e=suiviDe(m);
    if(e){ e.horsSuivi=null; e.cohorte=y; e.suiviDepuis=TODAY; APP().saveEnt(e); }
    else { e=APP().nouvelleEnt({id:m, nom:r.nom, org:r.org, prenom:r.prenom, nomP:r.nomP, prom:r.prom||(r.prenom+" "+r.nomP).trim(), tel:r.tel, adresse:r.adresse, commune:r.commune,
      activite:r.activite, coach:r.coach, dateIns:r.date, forme:r.forme, conseiller:coachEmail(r.coach)||APP().OWNER, cohorte:y, suiviDepuis:TODAY, source:"Base des adhérents"});
      APP().saveEnt(e); }
    APP().journal("inscription_programme", e, "Inscription au programme Yokkute · cohorte "+y); faits++; });
  C.bsel={}; C.depasse=null;
  toast(faits+" entreprise(s) inscrite(s) dans la cohorte "+y+(ignores?" ("+ignores+" déjà suivie(s))":"")+"."); APP().render();
}
function vBase(){
  var y=C.baseAn||Number(TODAY.slice(0,4)), Pl=plan(y), F=baseFiltres(), all=baseRows(y), L=baseFiltrees(), mgr=isMgr(), imp=canImporter(), sel=C.bsel||(C.bsel={});
  var tot=all.reduce(function(s,r){ return s+r.montant; },0), nGrat=all.filter(function(r){ return r.gratuite; }).length, cib=Pl.objCartes, nbCib=Pl.cartes.reduce(function(a,c){ return a+num(c.cible); },0);
  var coh=String(C.bcoh||Number(TODAY.slice(0,4))), nCoh=suiviesCohorte(coh), places=plan(Number(coh)).places;
  var h='<p class="small muted">Les entreprises adhérentes de la CCIAK, alimentées par l\'import de la <b>liste CCIAK</b>. C\'est la base de sélection des entreprises à accompagner : cochez-les (filtre « Suivi : Non suivies ») puis « Inscrire la sélection » pour les intégrer au programme Yokkute (module Entreprises, cohorte de l\'année). Le journal des recettes n\'alimente pas cette base : il sert au contrôle et au suivi des recettes du CADE.</p>';
  if(imp) h+='<div class="row between"><span class="small muted">Liste mensuelle des adhérents (export CCIAK ou classeur vérifié avec la colonne « Forme juridique »). Un nouvel import remplace celui de la même année.</span><label class="btn file-btn">Importer une liste d\'adhérents<input type="file" id="c_bfile" accept=".xls,.xlsx"></label></div>';
  if(C.bimp) h+=vBaseImport();
  h+='<section class="card"><div class="row between"><h2>Adhérents '+y+'</h2><select id="c_byear" style="width:auto">'+yearOpts(y)+'</select></div><div class="grid g3">'+
    '<div class="card kpi"><span class="v num">'+all.length+'</span><span class="l">adhérents sur '+ent(nbCib)+' cartes visées ('+(pct(all.length,nbCib)==null?"—":pct(all.length,nbCib)+" %")+')'+(nGrat?' · dont '+esc(progPhrase(nGrat, progGrat(Pl))):'')+'</span>'+barre(pct(all.length,nbCib))+'</div>'+
    (function(){ var enc=cartesEncaissees().filter(function(x){ return String(x.date).slice(0,4)===String(y); }).reduce(function(s,x){ return s+x.montant; },0);
      return '<div class="card kpi"><span class="v num">'+ent(enc)+'</span><span class="l">FCFA de cartes encaissés à la caisse du CADE depuis le '+fd(Pl.debutFin)+', sur '+ent(cib)+' visés ('+(pct(enc,cib)==null?"—":pct(enc,cib)+" %")+')'+
        '<br><span class="muted">Pour information : valeur au tarif des '+all.length+' cartes de la liste CCIAK, toutes caisses et dès janvier : '+ent(tot)+' FCFA (non comptée dans les recettes du CADE)</span></span>'+barre(pct(enc,cib))+'</div>'; })()+
    '<div class="card kpi"><span class="v num">'+nCoh+' / '+places+'</span><span class="l">entreprises suivies dans la cohorte '+esc(coh)+(nCoh>places?' · <b class="ko">places dépassées</b>':'')+'</span>'+barre(pct(nCoh,places))+'</div></div></section>';
  if(C.depasse){ var D=C.depasse; h+='<div class="confirm"><p><b>Places dépassées.</b> La cohorte '+esc(D.y)+' compterait '+D.n+' entreprises pour '+D.places+' places prévues au plan. Confirmez si les ressources du programme le permettent, ou augmentez les places dans le plan annuel.</p><div class="row"><button class="btn sm ghost" data-act="c_bdepno">Retour</button><button class="btn sm primary" data-act="c_bdepok">Inscrire quand même</button></div></div>'; }
  var communes={}; all.forEach(function(r){ if(r.commune) communes[cle(r.commune)]=r.commune; });
  var nRet=baseRows(y, true).length;
  h+='<section class="card"><div class="filters" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><label class="f s" style="grid-column:1/-1">Rechercher<input type="search" id="c_bq" value="'+esc(F.q)+'" placeholder="Nom, promoteur, matricule, téléphone, coach"></label>'+
    '<label class="f">Commune<select id="c_bcom"><option value="">Toutes</option>'+Object.keys(communes).sort().map(function(k){ return '<option value="'+esc(k)+'"'+(F.commune===k?" selected":"")+'>'+esc(communes[k])+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Forme<select id="c_bfor"><option value="">Toutes</option>'+[["EI","EI / SUARL"],["GIE","GIE / Coopérative"],["SOC","SARL / SA"]].map(function(o){ return '<option value="'+o[0]+'"'+(F.forme===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Mois<select id="c_bmois"><option value="">Tous</option>'+MOISN.map(function(m,i){ return '<option value="'+(i+1)+'"'+(Number(F.mois)===i+1?" selected":"")+'>'+m+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Paiement<select id="c_bpaie"><option value="">Toutes</option>'+[["pay","Payantes"],["grat","Programme "+progGrat(Pl).court+" (gratuites)"]].map(function(o){ return '<option value="'+o[0]+'"'+(F.paie===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Suivi<select id="c_bst"><option value="">Tous</option>'+[["suivie","Suivies"],["non","Non suivies"],["retiree","Retirées du suivi"]].map(function(o){ return '<option value="'+o[0]+'"'+(F.statut===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Contrôle<select id="c_bctl"><option value="">Base active</option>'+[["doublons","Doublons possibles"],["retires","Retirés de la base ("+nRet+")"]].map(function(o){ return '<option value="'+o[0]+'"'+(F.ctl===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label></div>';
  var nSel=Object.keys(sel).filter(function(k){ return sel[k]; }).length;
  h+='<div class="row between"><span class="small muted">'+L.length+' adhérent(s) affiché(s) · '+ent(L.reduce(function(s,r){ return s+r.montant; },0))+' FCFA</span><div class="row">'+
    (mgr?'<label class="small">Cohorte <select id="c_bcoh" style="width:auto">'+annees().concat([Number(TODAY.slice(0,4))+1]).filter(function(v,i,a){ return a.indexOf(v)===i; }).map(function(a){ return '<option'+(String(a)===coh?" selected":"")+'>'+a+'</option>'; }).join("")+'</select></label><button class="btn sm primary" data-act="c_binsel"'+(nSel?'':' disabled')+'>Inscrire la sélection ('+nSel+')</button>':'')+
    '<button class="btn sm ghost" data-act="c_bxls">Exporter en Excel</button></div></div>';
  if(!all.length) h+='<p class="empty">Aucun adhérent pour '+y+'.'+(imp?' Importez la liste des adhérents avec le bouton ci-dessus.':'')+'</p>';
  else if(!L.length) h+='<p class="empty">Aucun adhérent ne correspond à ces filtres.</p>';
  else { var N=C.bn||100;
    h+='<div class="tablewrap"><table><thead><tr>'+(mgr?'<th style="width:28px"></th>':'')+'<th>Adhérent</th><th class="hide-sm">Commune</th><th class="hide-sm">Forme</th><th>Adhésion</th><th class="num">Montant</th><th>Suivi</th></tr></thead><tbody>';
    L.slice(0,N).forEach(function(r){ var st=statutBase(r), ok=st.k!=="suivie";
      h+='<tr>'+(mgr?'<td>'+(ok && r.mat?'<input type="checkbox" data-bsel="'+esc(r.mat)+'"'+(sel[r.mat]?" checked":"")+' aria-label="Sélectionner">':'')+'</td>':'')+
        '<td><b>'+esc(r.nom)+'</b>'+(r.modif?' <span class="tag" title="Informations corrigées">corrigé</span>':'')+'<div class="small muted">'+esc([r.prom, r.mat, r.tel, r.coach?("coach : "+r.coach):""].filter(Boolean).join(" · "))+'</div>'+
          '<div class="row" style="gap:6px;margin-top:4px"><button class="btn sm ghost" data-act="c_bvoir" data-id="'+esc(bkey(r))+'">Voir les informations</button>'+
          (imp && r.rk && !r.retrait ? '<button class="btn sm ghost" data-act="c_bmod" data-id="'+esc(r.rk)+'">Modifier les informations</button>' : '')+'</div></td>'+
        '<td class="hide-sm">'+esc(r.commune||"—")+'</td><td class="hide-sm">'+esc(r.forme||"EI (par défaut)")+'</td><td>'+fd(r.date)+'</td><td class="num">'+(r.gratuite?'<span class="tag" title="Adhésion gratuite · programme '+esc(r.gratuite)+'">'+esc(progCourt(r.gratuite))+'</span>':ent(r.montant))+'</td>'+
        '<td>'+(st.k==="suivie"?'<a href="#" data-act="fiche" data-id="'+esc(r.mat)+'"><span class="tag">'+esc(st.lab)+'</span></a>':st.k==="retiree"?'<span class="small muted">'+esc(st.lab)+'</span> ':'')+
        (r.retrait ? '<span class="small ko">Retiré de la base</span>' : (mgr && ok && r.mat?'<button class="btn sm ghost" data-act="c_bins" data-id="'+esc(r.mat)+'">'+(st.k==="retiree"?"Réintégrer":"Inscrire au programme")+'</button>':(st.k==="non"?'<span class="small muted">Non suivie</span>':'')))+
        (imp && r.rk ? (r.retrait ? ' <button class="btn sm ghost" data-act="c_breint" data-id="'+esc(r.rk)+'">Réintégrer dans la base</button>' : (st.k!=="suivie" ? ' <button class="btn sm ghost danger" data-act="c_bret" data-id="'+esc(r.rk)+'">Retirer de la base</button>' : '')) : '')+'</td></tr>';
      if(C.bvoir===bkey(r)) h+='<tr><td colspan="'+(mgr?7:6)+'">'+vBaseFiche(r, st)+'</td></tr>';
      if(C.bmod && C.bmod.rk===r.rk) h+='<tr><td colspan="'+(mgr?7:6)+'">'+vBaseModif()+'</td></tr>';
      if(r.retrait) h+='<tr><td colspan="'+(mgr?7:6)+'" class="small muted">Motif : '+esc(r.retrait.motif)+' · par '+esc(r.retrait.par||"")+' le '+fd(String(r.retrait.le||"").slice(0,10))+'</td></tr>';
      if(C.bret===r.rk) h+='<tr><td colspan="'+(mgr?7:6)+'"><div class="confirm"><label class="f">Motif du retrait (obligatoire)<input type="text" id="c_bretmotif" placeholder="Ex. : doublon de la ligne du 12/06, saisie par erreur, entreprise non adhérente"></label>'+
        '<p class="small muted">La ligne sort de la base, des compteurs d\'adhérents et de la valeur des cartes. Elle reste visible dans « Contrôle → Retirés de la base » et peut être réintégrée.</p>'+
        '<div class="row"><button class="btn sm ghost" data-act="c_bretno">Retour</button><button class="btn sm primary danger" data-act="c_bretok" data-id="'+esc(r.rk)+'">Retirer de la base</button></div></div></td></tr>'; });
    h+='</tbody></table></div>';
    if(L.length>N) h+='<div class="row"><button class="btn sm ghost" data-act="c_bmore">Afficher 100 adhérents de plus ('+(L.length-N)+' restants)</button></div>';
  }
  return h+'</section>';
}
function bkey(r){ return r.rk || ("app|"+(r.mat||cleNom(r.nom))+"|"+r.date); }
function vBaseFiche(r, st){
  var li=function(l,v){ return '<div><span class="small muted">'+l+'</span><br><b>'+(v?esc(v):'—')+'</b></div>'; };
  return '<div class="card" style="margin:4px 0"><div class="row between"><h3 style="margin:0">'+esc(r.nom)+'</h3><button class="btn sm ghost" data-act="c_bvoir" data-id="'+esc(bkey(r))+'">Fermer</button></div>'+
    '<div class="grid g3" style="margin-top:8px">'+li("Matricule CCIAK", r.mat)+li("Date d'adhésion", fd(r.date))+li("Forme juridique", r.forme||"EI (par défaut)")+
    li("Organisation / raison sociale", r.org)+li("Promoteur", r.prom || [r.prenom,r.nomP].filter(Boolean).join(" "))+li("Téléphone", r.tel)+
    li("Adresse", r.adresse)+li("Commune", r.commune)+li("Activité", r.activite)+
    li("Coach", r.coach)+li("Montant de la carte", r.gratuite?"Gratuite ("+r.gratuite+")":ent(r.montant)+" FCFA")+li("Suivi Yokkute", st.lab)+'</div>'+
    '<p class="small muted" style="margin-top:8px">Source : '+esc(r.source||"")+(r.modif?' · informations corrigées par '+esc(r.modif.par||"")+' le '+fd(String(r.modif.le||"").slice(0,10)):'')+'</p></div>';
}
function vBaseModif(){
  var M=C.bmod, v=M.v, FO=["EI","SUARL","GIE","Coopérative","SARL","SA"];
  var h='<section class="editor" style="margin:4px 0"><h3 class="full">Modifier les informations de l\'adhérent</h3>';
  BM_CHAMPS.forEach(function(f){ var k=f[0];
    if(k==="forme") h+='<label class="f">'+f[1]+'<select id="cbm_forme">'+FO.concat(FO.indexOf(v.forme)<0 && v.forme ? [v.forme] : []).map(function(o){ return '<option'+(cle(o)===cle(v.forme||"EI")?" selected":"")+'>'+esc(o)+'</option>'; }).join("")+'</select></label>';
    else if(k==="date") h+='<label class="f">'+f[1]+'<input type="date" id="cbm_date" value="'+esc(String(v.date||"").slice(0,10))+'"></label>';
    else h+='<label class="f'+(k==="nom"||k==="adresse"?" full":"")+'">'+f[1]+'<input type="text" id="cbm_'+k+'" value="'+esc(v[k]||"")+'"'+(k==="mat"?' placeholder="Ex. : EI2026030052"':'')+'></label>'; });
  h+='<p class="small muted full">Le montant de la carte suit la forme juridique (3 000 ou 10 000 FCFA) et la gratuité du coach (programme partenaire). La correction est gardée même après un nouvel import de la liste.</p>';
  return h+'<div class="row full"><button class="btn sm ghost" data-act="c_bmodno">Annuler</button><button class="btn sm primary" data-act="c_bmodok">Enregistrer les modifications</button></div></section>';
}
function xlsBase(){
  exporter("Base_adherents_"+(C.baseAn||TODAY.slice(0,4))+".xlsx", baseFiltrees().map(function(r){ return {"Matricule":r.mat, "Date d'adhésion":r.date, "Adhérent":r.nom, "Organisation":r.org, "Promoteur":r.prom, "Téléphone":r.tel,
    "Commune":r.commune, "Activité":r.activite, "Coach":r.coach, "Forme juridique":r.forme||"EI (par défaut)", "Montant (FCFA)":r.montant, "Adhésion gratuite (programme)":r.gratuite||"", "Source":r.source, "Suivi":statutBase(r).lab}; }));
}

/* ================= Écran : plan annuel et référentiel ================= */
function vPlan(){
  var y=C.planAnnee, Pl=plan(y), ed=isConsLike(), E=C.planEdit && C.planEdit.annee===y ? C.planEdit : null, src=E||Pl;
  var h=rulesWarn()+'<section class="card"><div class="row between"><div><h2>Plan annuel '+y+'</h2><p class="small muted">'+(Pl.existe?"Enregistré le "+fd(Pl.majLe)+" par "+esc(APP().court(Pl.majPar)):"Pas encore enregistré : les valeurs ci-dessous sont des exemples.")+'</p></div>'+
    '<div class="row"><select id="c_plyear" style="width:auto">'+yearOpts(y)+'</select>'+
    (ed && !E?'<button class="btn primary" data-act="c_pledit">Modifier les cibles</button>':'')+'</div></div>';
  var dis=E?"":" disabled", ref=refRealise(y);
  h+=vPrevision(src, E, dis, ref);
  h+='<h3>Cibles opérationnelles par axe</h3><div class="tablewrap"><table><thead><tr><th>Axe</th><th>Indicateur</th><th class="num">Cible annuelle</th><th class="num hide-sm">Par mois</th></tr></thead><tbody>';
  INDIC.forEach(function(i){ var v=src.cibles[i.id];
    h+='<tr><td><span class="tag">'+i.axe+'</span></td><td>'+esc(i.lib)+'</td><td class="num" style="width:150px"><input type="number" min="0" data-cpi="'+i.id+'" value="'+esc(v)+'"'+dis+' style="text-align:right"></td><td class="num hide-sm">'+nf(Math.round(num(v)/12*10)/10)+'</td></tr>'; });
  h+='</tbody></table></div>';
  h+='<h3>Cartes d\'adhésion : tarifs et cibles</h3><div class="tablewrap"><table><thead><tr><th>Catégorie</th><th class="num">Tarif (FCFA)</th><th class="num">Cartes visées</th><th class="num">Montant visé</th><th class="num hide-sm">Réalisé '+ref.y+' (nombre · FCFA)</th>'+(E?'<th></th>':'')+'</tr></thead><tbody>';
  src.cartes.forEach(function(c,k){
    h+='<tr><td><input type="text" data-cpc="'+k+'" data-f="lib" value="'+esc(c.lib)+'"'+dis+'></td><td class="num" style="width:140px"><input type="number" min="0" step="500" data-cpc="'+k+'" data-f="tarif" value="'+esc(c.tarif)+'"'+dis+' style="text-align:right"></td>'+
      '<td class="num" style="width:120px"><input type="number" min="0" data-cpc="'+k+'" data-f="cible" value="'+esc(c.cible)+'"'+dis+' style="text-align:right"></td><td class="num">'+ent(num(c.tarif)*num(c.cible))+'</td>'+rCell(ref.R.cartes[c.code])+
      (E?'<td>'+(src.cartes.length>1?'<button class="btn sm ghost danger" data-act="c_pcdel" data-i="'+k+'">Retirer</button>':'')+'</td>':'')+'</tr>'; });
  h+='<tr><td colspan="2"><b>Total cartes d\'adhésion</b></td><td class="num"><b>'+ent(src.cartes.reduce(function(a,c){ return a+num(c.cible); },0))+' cartes</b></td><td class="num"><b>'+ent(cibleCartes(src))+'</b></td><td class="hide-sm"></td>'+(E?'<td><button class="btn sm ghost" data-act="c_pcadd">+ Catégorie</button></td>':'')+'</tr></tbody></table></div>';
  h+='<h3>Plateforme électronique (PE) : prestations numériques, tarifs et cibles</h3><div class="tablewrap"><table><thead><tr><th>Prestation</th><th class="num">Tarif moyen (FCFA)</th><th class="num">Commandes visées</th><th class="num">Montant visé</th><th class="num hide-sm">Réalisé '+ref.y+' (nombre · FCFA)</th>'+(E?'<th></th>':'')+'</tr></thead><tbody>';
  (src.pe||[]).forEach(function(c,k){
    h+='<tr><td><input type="text" data-cpe="'+k+'" data-f="lib" value="'+esc(c.lib)+'"'+dis+'></td><td class="num" style="width:140px"><input type="number" min="0" step="500" data-cpe="'+k+'" data-f="tarif" value="'+esc(c.tarif)+'"'+dis+' style="text-align:right"></td>'+
      '<td class="num" style="width:120px"><input type="number" min="0" data-cpe="'+k+'" data-f="cible" value="'+esc(c.cible)+'"'+dis+' style="text-align:right"></td><td class="num">'+ent(num(c.tarif)*num(c.cible))+'</td>'+rCell(ref.R.pe[c.code])+
      (E?'<td>'+(src.pe.length>1?'<button class="btn sm ghost danger" data-act="c_ppdel" data-i="'+k+'">Retirer</button>':'')+'</td>':'')+'</tr>'; });
  h+='<tr><td colspan="3"><b>Total Plateforme électronique</b></td><td class="num"><b>'+ent(ciblePE(src))+'</b></td><td class="hide-sm"></td>'+(E?'<td><button class="btn sm ghost" data-act="c_ppadd">+ Prestation</button></td>':'')+'</tr></tbody></table></div>';
  h+='<p class="small muted">Cartes visées : cartes payantes encaissées par le CADE. Les adhésions gratuites du programme partenaire s\'y ajoutent sans recette.</p>';
  h+=vPrestaCat(src, E, dis, ref);
  h+='<h3>Autres objectifs financiers</h3><div class="grid g2">'+
    '<label class="f">Début de la gestion financière par le CADE (les recettes comptent à partir de cette date)<input type="date" id="c_pdeb" value="'+esc(src.debutFin||debutFinDef(y))+'"'+dis+'></label>'+
    '<label class="f">Financements à obtenir pour les entreprises (FCFA)<input type="number" min="0" step="100000" id="c_pfin" value="'+esc(src.financements)+'"'+dis+'></label>'+
    '<label class="f">Entreprises à suivre dans le programme (places de la cohorte)<input type="number" min="0" step="1" id="c_pplaces" value="'+esc(src.places)+'"'+dis+'></label>'+
    '<label class="f">Programme partenaire dont les adhésions sont gratuites<input type="text" id="c_pgprog" value="'+esc((src.gratuites||{}).programme||"")+'"'+dis+'></label>'+
    '<label class="f">Coachs de ce programme (un par ligne, comme dans la liste CCIAK)<textarea id="c_pgcoach" rows="3"'+dis+'>'+esc(((src.gratuites||{}).coachs||[]).join("\n"))+'</textarea></label></div>'+
    '<p class="small">Recettes propres visées (cartes + PE + prestations) : <b>'+ent(cibleCartes(src)+ciblePE(src)+ciblePresta(src))+' FCFA</b> pour une prévision de <b>'+ent(num(src.prevision))+' FCFA</b>.</p>';
  if(E) h+='<div class="row between"><button class="btn ghost" data-act="c_plcancel">Annuler</button><button class="btn primary" data-act="c_plsave">Enregistrer le plan '+y+'</button></div>';
  h+='<p class="small muted">Les cibles de la période (mois, trimestre, semestre) sont calculées au prorata de la cible annuelle.</p></section>';

  h+='<section class="card"><h2>Référentiel des axes et types d\'actions</h2><p class="small muted">Chaque activité saisie choisit un axe et un type d\'action. '+(ed?"Vous pouvez ajouter des types d'actions propres au CADE.":"Seuls le propriétaire et le responsable portefeuille peuvent compléter cette liste.")+'</p>';
  var aj=(refDoc().types)||{};
  AXES.forEach(function(a){
    h+='<div class="lib-row"><div class="row between"><b><span class="tag">'+a.code+'</span> '+esc(a.lib)+'</b><span class="small muted">Entreprise : '+({oui:"obligatoire",option:"facultative",non:"sans objet"})[a.ent]+'</span></div><div class="small">'+
      typesOf(a.code).map(function(t){ var perso=(aj[a.code]||[]).some(function(z){ return z.t===t.t; });
        return '<span class="tag" style="margin:2px 4px 2px 0;display:inline-block">'+esc(t.t)+(t.m?" · recette":"")+(t.p?" · participants":"")+(t.f?" · financement":"")+(perso && ed?' <a href="#" data-act="c_tdel" data-axe="'+a.code+'" data-t="'+esc(t.t)+'" title="Retirer" style="color:var(--bad)">×</a>':'')+'</span>'; }).join("")+'</div>';
    if(ed && C.ntype && C.ntype.axe===a.code) h+='<div class="grid g4" style="align-items:end"><label class="f">Nouveau type d\'action<input type="text" id="c_nt" value="'+esc(C.ntype.t)+'"></label>'+
      '<label class="small"><input type="checkbox" id="c_ntm"'+(C.ntype.m?" checked":"")+'> Peut générer une recette</label><label class="small"><input type="checkbox" id="c_ntp"'+(C.ntype.p?" checked":"")+'> Compte des participants</label>'+
      '<div class="row"><button class="btn sm ghost" data-act="c_ntcancel">Annuler</button><button class="btn sm primary" data-act="c_ntsave">Ajouter</button></div></div>';
    else if(ed) h+='<div><button class="btn sm ghost" data-act="c_ntnew" data-axe="'+a.code+'">+ Type d\'action</button></div>';
    h+='</div>'; });
  return h+'</section>';
}
function savePlan(){
  var E=C.planEdit, bad=E.cartes.filter(function(c){ return !String(c.lib).trim() || num(c.tarif)<=0; });
  if(bad.length){ toast("Chaque catégorie de carte doit avoir un nom et un tarif."); return; }
  if(E.pe.some(function(c){ return !String(c.lib).trim() || num(c.tarif)<=0; })){ toast("Chaque prestation PE doit avoir un nom et un tarif."); return; }
  if(E.presta.some(function(c){ return !String(c.ty||"").trim() || num(c.tarif)<=0; })){ toast("Chaque prestation du CADE doit avoir un type et un tarif."); return; }
  var sp=num(E.parts.pe)+num(E.parts.cartes)+num(E.parts.presta);
  if(Math.abs(sp-100)>0.01){ toast("Les parts de la prévision font "+sp+" % : elles doivent faire 100 %."); return; }
  if(num(E.prevision)<=0){ toast("Indiquez la prévision financière du CADE."); return; }
  E.pe.forEach(function(c,i){ if(!c.code) c.code="P"+Date.now().toString(36)+i; });
  var codes={}; E.cartes.forEach(function(c,i){ if(!c.code){ c.code="C"+Date.now().toString(36)+i; } codes[c.code]=1; });
  var doc={annee:E.annee, cibles:{}, cartes:E.cartes.map(function(c){ return {code:c.code, lib:String(c.lib).trim(), tarif:num(c.tarif), cible:num(c.cible)}; }),
    pe:E.pe.map(function(c){ return {code:c.code, lib:String(c.lib).trim(), tarif:num(c.tarif), cible:num(c.cible)}; }),
    presta:E.presta.map(function(c){ return {ty:String(c.ty).trim(), tarif:num(c.tarif), cible:num(c.cible)}; }), prevision:num(E.prevision), parts:{pe:num(E.parts.pe), cartes:num(E.parts.cartes), presta:num(E.parts.presta)},
    prestations:ciblePresta(E), financements:num(E.financements), debutFin:(/^\d{4}-\d{2}-\d{2}$/.test(E.debutFin||"") && String(E.debutFin).slice(0,4)===String(E.annee)) ? E.debutFin : debutFinDef(E.annee), places:Math.max(0,Math.round(num(E.places))), gratuites:{programme:String((E.gratuites||{}).programme||"").trim(), coachs:((E.gratuites||{}).coachs||[]).map(function(c){ return String(c).trim(); }).filter(Boolean)}, majLe:TODAY, majPar:ME().email};
  INDIC.forEach(function(i){ doc.cibles[i.id]=num(E.cibles[i.id]); });
  DB.save("cade_param", "annee_"+E.annee, doc); APP().journal("realisation", null, "Plan annuel "+E.annee+" enregistré");
  C.planEdit=null; toast("Plan "+doc.annee+" enregistré."); APP().render();
}

/* ================= v1.25 : prévision financière, répartition entre sources, catalogue des prestations ================= */
var SRC25=[{k:"pe", lib:"Plateforme électronique (PE)", cib:function(P){ return ciblePE(P); }},
  {k:"cartes", lib:"Cartes d'adhésion", cib:function(P){ return cibleCartes(P); }},
  {k:"presta", lib:"Prestations de service du CADE", cib:function(P){ return ciblePresta(P); }}];
function prestaDe(p){
  if(p && p.presta && p.presta.length) return p.presta;
  if(p && p.prestations!=null) return [{ty:"Prestations du CADE (montant global)", tarif:Number(p.prestations), cible:1}];
  return JSON.parse(JSON.stringify(PRESTA_CAT_DEF));
}
/* Réalisé d'une année, par ligne de chaque source : nombre et montant encaissés. */
function realiseSources(Y){
  var R={pe:{}, cartes:{}, presta:{}, tot:{pe:0, cartes:0, presta:0}}, an=String(Y);
  var add=function(s,k,n,mt){ var o=R[s][k]||(R[s][k]={n:0, mt:0}); o.n+=n; o.mt+=mt; R.tot[s]+=mt; };
  valides(PE).forEach(function(x){ if(String(x.date).slice(0,4)===an && encaisseDate(x.date)) add("pe", x.prestation||"AUTRE", 1, num(x.montant)); });
  cartesEncaissees().forEach(function(x){ if(String(x.date).slice(0,4)===an) add("cartes", x.categorie||"", 1, num(x.montant)); });
  prestaRecettes(Y).forEach(function(x){ if(x.compte) add("presta", x.type, x.nb, x.montant); });
  return R;
}
function refRealise(y){ var R=realiseSources(y-1); if(R.tot.pe+R.tot.cartes+R.tot.presta>0) return {y:y-1, R:R}; return {y:y, R:realiseSources(y)}; }
function lignesSrc(E, s){ return s==="pe" ? E.pe : s==="cartes" ? E.cartes : E.presta; }
function cleLigne(s, c){ return s==="presta" ? c.ty : c.code; }
/* Nombre visé de chaque ligne = enveloppe de la source × part de la ligne dans les recettes de l'année de référence ÷ tarif. */
function repartir(E){
  var ref=refRealise(E.annee);
  SRC25.forEach(function(S){
    var L=lignesSrc(E, S.k), env=num(E.prevision)*num((E.parts||{})[S.k])/100, ok=L.filter(function(c){ return num(c.tarif)>0; });
    if(S.k==="presta" && L.length===1 && /montant global/.test(L[0].ty)){ L[0].tarif=Math.round(env); L[0].cible=1; return; }
    var w=L.map(function(c){ var o=ref.R[S.k][cleLigne(S.k,c)]; return num(c.tarif)>0 && o ? o.mt : 0; }), garde=L.map(function(){ return false; });
    if(w.some(function(v){ return v>0; })){
      /* Une prestation sans recette l'année de référence (nouvelle, ou pas encore vendue) garde le nombre saisi ; le reste de l'enveloppe va aux autres. */
      L.forEach(function(c,i){ if(!w[i] && num(c.tarif)>0 && num(c.cible)>0){ garde[i]=true; env-=num(c.tarif)*num(c.cible); } }); env=Math.max(0, env);
    } else {
      w=L.map(function(c){ return num(c.tarif)*num(c.cible); });
      if(!w.some(function(v){ return v>0; })) w=L.map(function(c){ return num(c.tarif)>0 ? 1 : 0; });
    }
    var sw=w.reduce(function(a,b){ return a+b; },0);
    L.forEach(function(c,i){ if(garde[i]) return; c.cible = (num(c.tarif)>0 && sw>0) ? Math.max(0, Math.round(env*w[i]/sw/num(c.tarif))) : 0; });
    env+=L.reduce(function(a,c,i){ return a+(garde[i]?num(c.tarif)*num(c.cible):0); },0);
    if(!ok.length || !sw) return;
    var big=0; w.forEach(function(v,i){ if(v>w[big]) big=i; });
    for(var it=0; it<200; it++){ var gap=env-L.reduce(function(a,c){ return a+num(c.tarif)*num(c.cible); },0), t=num(L[big].tarif);
      if(gap>=t/2) L[big].cible++; else if(gap<=-t/2 && L[big].cible>0) L[big].cible--; else break; }
  });
  E.refRep=ref.y; return ref.y;
}
function vPrevision(src, E, dis, ref){
  var prev=num(src.prevision), sp=SRC25.reduce(function(a,S){ return a+num((src.parts||{})[S.k]); },0), okP=Math.abs(sp-100)<0.01;
  var h='<h3>Prévision financière et répartition entre les sources de recettes</h3>'+
    '<div class="grid g4"><label class="f">Prévision financière du CADE (FCFA)<input type="number" min="0" step="100000" id="c_pprev" value="'+esc(src.prevision)+'"'+dis+'></label>'+
    SRC25.map(function(S){ return '<label class="f">'+esc(S.lib)+' (%)<input type="number" min="0" max="100" step="1" data-cpp="'+S.k+'" value="'+esc((src.parts||{})[S.k])+'"'+dis+'></label>'; }).join("")+'</div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Source de recettes</th><th class="num">Part</th><th class="num">Enveloppe (FCFA)</th><th class="num">Montant visé, détail ci-dessous</th><th class="num">Écart</th><th class="num hide-sm">Réalisé '+ref.y+'</th></tr></thead><tbody>'+
    SRC25.map(function(S){ var env=prev*num((src.parts||{})[S.k])/100, v=S.cib(src), ec=v-env;
      return '<tr><td>'+esc(S.lib)+'</td><td class="num">'+nf(num((src.parts||{})[S.k]))+' %</td><td class="num">'+ent(Math.round(env))+'</td><td class="num">'+ent(v)+'</td><td class="num'+(Math.abs(ec)>Math.max(env*0.02,1000)?' ko':'')+'">'+(ec>0?"+":"")+ent(Math.round(ec))+'</td><td class="num hide-sm">'+ent(ref.R.tot[S.k])+'</td></tr>'; }).join("")+
    '<tr><td><b>Total</b></td><td class="num"><b class="'+(okP?'':'ko')+'">'+nf(sp)+' %</b></td><td class="num"><b>'+ent(prev)+'</b></td><td class="num"><b>'+ent(SRC25.reduce(function(a,S){ return a+S.cib(src); },0))+'</b></td><td></td><td class="num hide-sm"><b>'+ent(ref.R.tot.pe+ref.R.tot.cartes+ref.R.tot.presta)+'</b></td></tr></tbody></table></div>';
  if(!okP) h+='<p class="small ko">Les parts font '+nf(sp)+" % : elles doivent faire 100 % pour enregistrer le plan.</p>";
  if(E) h+='<div class="row" style="gap:10px;align-items:center"><button class="btn sm primary" data-act="c_prep">Répartir les nombres visés selon les réalisations '+ref.y+'</button>'+
    '<span class="small muted">'+"Pour chaque source, l'enveloppe est partagée entre ses prestations au prorata de ce que chacune a rapporté en "+ref.y+", puis divisée par le tarif. Ce calcul est refait automatiquement quand vous changez la prévision ou une part ; les nombres restent modifiables. Une fois le plan enregistré, le tableau de bord et les rapports prennent pour objectifs la prévision × la part de chaque source."+'</span></div>';
  return h;
}
function rCell(o){ return '<td class="num hide-sm small">'+(o && o.n ? ent(o.n)+' · '+ent(o.mt) : '—')+'</td>'; }
function vPrestaCat(src, E, dis, ref){
  var L=src.presta||[];
  var h='<h3>Prestations de service du CADE : tarifs et nombres visés</h3><div class="tablewrap"><table><thead><tr><th>Prestation</th><th class="num">Tarif moyen (FCFA)</th><th class="num">Nombre visé</th><th class="num">Montant visé</th><th class="num hide-sm">Réalisé '+ref.y+' (nombre · FCFA)</th>'+(E?'<th></th>':'')+'</tr></thead><tbody>';
  L.forEach(function(c,k){ var opts=PRESTA_TYPES.indexOf(c.ty)<0 ? [c.ty].concat(PRESTA_TYPES) : PRESTA_TYPES;
    h+='<tr><td>'+(E?'<select data-cps="'+k+'" data-f="ty">'+opts.map(function(o){ return '<option'+(o===c.ty?" selected":"")+'>'+esc(o)+'</option>'; }).join("")+'</select>':esc(c.ty))+'</td>'+
      '<td class="num" style="width:140px"><input type="number" min="0" step="500" data-cps="'+k+'" data-f="tarif" value="'+esc(c.tarif)+'"'+dis+' style="text-align:right"></td>'+
      '<td class="num" style="width:120px"><input type="number" min="0" data-cps="'+k+'" data-f="cible" value="'+esc(c.cible)+'"'+dis+' style="text-align:right"></td><td class="num">'+ent(num(c.tarif)*num(c.cible))+'</td>'+rCell(ref.R.presta[c.ty])+
      (E?'<td>'+(L.length>1?'<button class="btn sm ghost danger" data-act="c_psdel" data-i="'+k+'">Retirer</button>':'')+'</td>':'')+'</tr>'; });
  h+='<tr><td colspan="3"><b>Total prestations du CADE</b></td><td class="num"><b>'+ent(ciblePresta(src))+'</b></td><td class="hide-sm"></td>'+(E?'<td><button class="btn sm ghost" data-act="c_psadd">+ Prestation</button></td>':'')+'</tr></tbody></table></div>';
  return h;
}
function planInput25(t){
  var E=C.planEdit, id=t.id||"";
  if(id==="c_pprev"){ E.prevision=t.value; return; }
  if(t.hasAttribute("data-cpp")){ E.parts=E.parts||{}; E.parts[t.getAttribute("data-cpp")]=t.value; return; }
  if(t.hasAttribute("data-cps")){ E.presta[Number(t.getAttribute("data-cps"))][t.getAttribute("data-f")]=t.value; }
}

/* ================= v1.25 : import Excel des activités (rattrapage des actions menées mais non saisies) ================= */
var ACT_COLS=["Date","Axe","Type d'action","Entreprise ou participant","Matricule CCIAK","Participants","Dont femmes","Dont personnes handicapées","Dont migrants de retour","Institution","Montant demandé (FCFA)","Montant obtenu (FCFA)","Observation"];
function indicDeType(a, t){ return INDIC.filter(function(i){ return i.axe===a && i.src!=="diag" && i.src!=="pdi" && (i.tout || (i.types||[]).indexOf(t)>=0); }); }
function modeleActivites(){
  if(!window.XLSX){ toast("Modèle indisponible sur cet appareil (bibliothèque Excel non chargée)."); return; }
  var wb=XLSX.utils.book_new();
  var mode=[["Journal des activités du CADE · modèle d'import (rattrapage des actions non saisies)"],[""],
    ["1. Une ligne par action menée, dans la feuille « Activités ». Ne changez pas les titres des colonnes."],
    ["2. Date : jj/mm/aaaa, pas dans le futur."],
    ["3. Type d'action : recopiez un type de la feuille « Types d'actions ». L'axe est facultatif : il est retrouvé à partir du type."],
    ["4. Entreprise : obligatoire pour les axes A2, A3, A6 et A7 (nom de l'entreprise ou matricule CCIAK) ; facultative ailleurs."],
    ["5. Formations, masterclasses, ateliers : nombre de participants, dont femmes, personnes handicapées, migrants de retour."],
    ["6. Mises en relation (transmission d'un dossier, réponse reçue) : institution, montant demandé, montant obtenu."],
    ["7. Les recettes (business plans, agréments, FRA…) restent dans le journal des recettes : ce modèle n'a pas de colonne « Montant encaissé »."],
    ["8. Un business plan ou un dossier de crédit déjà inscrit au journal des recettes est déjà compté dans l'indicateur I05 : ne le reprenez pas ici."],
    ["9. Diagnostics 360°, PDI validés et visites de suivi : à saisir dans la fiche de l'entreprise (comptés automatiquement)."],
    ["10. Import : Activités CADE › Journal des activités › Importer des activités. Un aperçu s'affiche avant l'enregistrement."],
    ["11. Une ligne déjà enregistrée (même date, type, entreprise, participants et observation) n'est pas reprise une deuxième fois."]];
  var wm=XLSX.utils.aoa_to_sheet(mode); wm["!cols"]=[{wch:120}]; XLSX.utils.book_append_sheet(wb, wm, "Mode d'emploi");
  var ws=XLSX.utils.aoa_to_sheet([ACT_COLS]); ws["!cols"]=ACT_COLS.map(function(c,i){ return {wch:i===2?40:(i===3||i===12)?34:i===0?12:16}; }); XLSX.utils.book_append_sheet(wb, ws, "Activités");
  var T=[["Axe","Libellé de l'axe","Type d'action","Entreprise","Colonnes à remplir","Indicateur(s) du plan annuel"]];
  AXES.forEach(function(a){ typesOf(a.code).forEach(function(t){
    T.push([a.code, a.lib, t.t, ({oui:"obligatoire",option:"facultative",non:"sans objet"})[a.ent], [t.p?"participants":"", t.f?"institution et montants":"", t.m?"recette : journal des recettes":""].filter(Boolean).join(", "),
      indicDeType(a.code, t.t).map(function(i){ return i.id+" "+i.lib; }).join(" ; ")]); }); });
  var wt=XLSX.utils.aoa_to_sheet(T); wt["!cols"]=[{wch:6},{wch:42},{wch:46},{wch:12},{wch:30},{wch:52}]; XLSX.utils.book_append_sheet(wb, wt, "Types d'actions");
  XLSX.writeFile(wb, "Modele_Journal_des_activites_CADE.xlsx"); toast("Modèle téléchargé.");
}
function p2_25(n){ return String(n).padStart(2,"0"); }
function dateCell25(v){
  if(v instanceof Date && !isNaN(v)){ var d=new Date(v.getTime()+12*3600e3); return d.getFullYear()+"-"+p2_25(d.getMonth()+1)+"-"+p2_25(d.getDate()); }
  var s=String(v==null?"":v).trim(); if(!s) return "";
  var m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return m[1]+"-"+p2_25(m[2])+"-"+p2_25(m[3]);
  m=s.match(/^(\d{1,2})\D(\d{1,2})\D(\d{2,4})$/); if(m) return (m[3].length===2?"20"+m[3]:m[3])+"-"+p2_25(m[2])+"-"+p2_25(m[1]);
  if(/^\d+(\.\d+)?$/.test(s) && Number(s)>20000 && Number(s)<80000) return new Date(Date.UTC(1899,11,30)+Math.floor(Number(s))*864e5).toISOString().slice(0,10);
  return "?";
}
function dateValide25(d){ if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; var x=new Date(d+"T00:00:00Z"); return !isNaN(x) && x.toISOString().slice(0,10)===d; }
function typeTrouve25(axeTxt, typeTxt){
  var code=(String(axeTxt||"").toUpperCase().match(/\bA\d\b/)||[])[0], kt=cle(typeTxt); if(!kt) return null;
  var ax=code ? AXES.filter(function(a){ return a.code===code; }) : AXES, hit=null;
  var tests=[function(t){ return cle(t.t)===kt; }, function(t){ return /^MASTERCLASS/.test(kt) && /^MASTERCLASS/.test(cle(t.t)); },
    function(t){ var k2=cle(t.t); return kt.length>=8 && (k2.indexOf(kt)===0 || kt.indexOf(k2)===0); }];
  for(var q=0; q<tests.length && !hit; q++) ax.forEach(function(a){ if(hit) return; typesOf(a.code).forEach(function(t){ if(!hit && tests[q](t)) hit={axe:a.code, t:t}; }); });
  return hit;
}
function cleAct25(r){ return [r.date, r.axe, r.type, cleNom(r.entrepriseNom), r.participants==null?"":num(r.participants), cle(r.obs)].join("|"); }
function lireActivites(buf, nomFichier){
  var wb=XLSX.read(buf, {type:"array", cellDates:true}), F=null;
  wb.SheetNames.forEach(function(n){ if(F) return; var r=XLSX.utils.sheet_to_json(wb.Sheets[n], {header:1, raw:true, defval:""});
    for(var i=0;i<Math.min(r.length,10);i++){ var ks=r[i].map(function(c){ return cle(c); }); if(ks.indexOf("DATE")>=0 && ks.some(function(k){ return k.indexOf("TYPE")===0; })){ F={n:n, rows:r, hi:i, ks:ks}; break; } } });
  if(!F){ toast("Aucune feuille avec les colonnes « Date » et « Type d'action ». Utilisez le modèle."); return; }
  var col=function(re){ for(var j=0;j<F.ks.length;j++) if(re.test(F.ks[j])) return j; return -1; };
  var cD=col(/^DATE/), cA=col(/^AXE/), cT=col(/^TYPE/), cE=col(/^ENTREPRISE|^PARTICIPANT$|^CLIENT/), cM=col(/^MATRICULE/), cP=col(/^PARTICIPANTS/), cF=col(/FEMME/), cH=col(/HANDICAP/), cMi=col(/MIGRANT/),
      cI=col(/^INSTITUTION/), cDe=col(/DEMANDE/), cOb=col(/OBTENU/), cO=col(/^OBSERVATION|^COMPTE RENDU/);
  var g=function(r,c){ return c>=0 ? r[c] : ""; };
  var vu={}; REAL.forEach(function(r){ vu[cleAct25(r)]=1; });
  var parNom={}; baseRows("tous").forEach(function(b){ var k=cleNom(b.nom); if(k && !parNom[k]) parNom[k]=b; }); var parMat={}; baseRows("tous").forEach(function(b){ if(b.mat) parMat[b.mat]=b; });
  var ok=[], err=[], dbl=0, w={nonInscrites:0, recettes:0, sansPart:0, bp:0};
  F.rows.slice(F.hi+1).forEach(function(r, i){
    var ligne=F.hi+2+i; if(!r.some(function(c){ return String(c).trim()!==""; })) return;
    var ds=dateCell25(g(r,cD)), tf=typeTrouve25(g(r,cA), g(r,cT));
    if(!ds){ err.push({ligne:ligne, msg:"date absente"}); return; }
    if(!dateValide25(ds)){ err.push({ligne:ligne, msg:"date illisible ("+String(g(r,cD))+")"}); return; }
    if(ds>TODAY){ err.push({ligne:ligne, msg:"date dans le futur ("+fd(ds)+")"}); return; }
    if(ds<"2020-01-01"){ err.push({ligne:ligne, msg:"date trop ancienne ("+fd(ds)+")"}); return; }
    if(!tf){ err.push({ligne:ligne, msg:"type d'action inconnu : « "+String(g(r,cT)).trim()+" »"+(String(g(r,cA)).trim()?" (axe "+String(g(r,cA)).trim()+")":"")}); return; }
    var a=axe(tf.axe), ty=tf.t, txt=String(g(r,cE)).trim(), mat=String(g(r,cM)).trim().toUpperCase(), e=null, cli=null;
    if(a.ent!=="non"){ if(mat) e=APP().byId(mat)||null; if(!e && txt) e=entFromText(txt); if(!e){ cli=(mat && parMat[mat]) || (txt && parNom[cleNom(txt)]) || null; } }
    if(a.ent==="oui" && !e && !cli && !txt){ err.push({ligne:ligne, msg:"entreprise obligatoire pour l'axe "+a.code+" ("+ty.t+")"}); return; }
    var part=ty.p ? num(g(r,cP)) : null, fem=ty.p ? num(g(r,cF)) : null;
    if(ty.p && fem>part){ err.push({ligne:ligne, msg:"plus de femmes ("+fem+") que de participants ("+part+")"}); return; }
    var inst=""; if(ty.f){ var ki=cle(g(r,cI)); inst=ki ? (INSTITUTIONS.filter(function(x){ var kx=cle(x); return kx.indexOf(ki)===0 || ki.indexOf(kx.split(" ")[0])===0; })[0] || "Autre") : ""; }
    var doc={date:ds, axe:a.code, type:ty.t, entrepriseId:e?e.id:"", entrepriseNom:a.ent==="non"?"":(e?e.nom:cli?cli.nom:txt), matricule:a.ent==="non"?"":(e?e.id:cli?cli.mat:mat),
      participants:part, femmes:fem, handicap:ty.p?num(g(r,cH)):null, migrants:ty.p?num(g(r,cMi)):null, montant:ty.m?0:null, modePaiement:"", recu:"",
      institution:inst, montantDemande:ty.f?num(g(r,cDe)):null, montantObtenu:ty.f?num(g(r,cOb)):null, obs:String(g(r,cO)).trim(), _ligne:ligne};
    var k=cleAct25(doc); if(vu[k]){ dbl++; return; } vu[k]=1; ok.push(doc);
    if(ty.p && !part) w.sansPart++;
    if(a.ent==="oui" && !e) w.nonInscrites++;
    if(ty.m) w.recettes++;
    if(ty.t==="Business plan" || ty.t==="Dossier de crédit") w.bp++;
  });
  var parAxe={}; ok.forEach(function(d){ var k=d.axe+"|"+d.type; var o=parAxe[k]||(parAxe[k]={axe:d.axe, type:d.type, n:0, part:0}); o.n++; o.part+=num(d.participants); });
  var parMois={}; ok.forEach(function(d){ var k=d.date.slice(0,7); parMois[k]=(parMois[k]||0)+1; });
  C.aimp={fichier:nomFichier, feuille:F.n, ok:ok, err:err, dbl:dbl, w:w, parAxe:Object.keys(parAxe).sort().map(function(k){ return parAxe[k]; }), parMois:Object.keys(parMois).sort().map(function(k){ return {k:k, n:parMois[k]}; })};
  APP().render(); window.scrollTo(0,0);
}
function vActImport(){
  var I=C.aimp, h='<section class="editor"><h3 class="full">Aperçu de l\'import des activités · '+esc(I.fichier)+' (« '+esc(I.feuille)+' »)</h3>';
  h+='<p class="full"><b>'+I.ok.length+' activité(s) prête(s) à enregistrer</b>'+(I.dbl?' · '+I.dbl+' déjà enregistrée(s), non reprise(s)':'')+(I.err.length?' · <span class="ko">'+I.err.length+' ligne(s) refusée(s)</span>':'')+'.</p>';
  if(I.parAxe.length) h+='<div class="full tablewrap"><table><thead><tr><th>Axe</th><th>Type d\'action</th><th class="num">Activités</th><th class="num">Participants</th><th>Compté dans</th></tr></thead><tbody>'+
    I.parAxe.map(function(o){ var ii=indicDeType(o.axe, o.type); return '<tr><td><span class="tag">'+o.axe+'</span></td><td>'+esc(o.type)+'</td><td class="num">'+o.n+'</td><td class="num">'+(o.part?ent(o.part):"—")+'</td><td class="small">'+esc(ii.length?ii.map(function(i){ return i.id+" "+i.lib; }).join(" ; "):"aucun indicateur (visible dans le journal et les rapports)")+'</td></tr>'; }).join("")+'</tbody></table></div>';
  if(I.parMois.length) h+='<p class="full small">Par mois : '+I.parMois.map(function(m){ return MOISN[Number(m.k.slice(5,7))-1]+" "+m.k.slice(0,4)+" "+m.n; }).join(" · ")+'.</p>';
  var W=[]; if(I.w.nonInscrites) W.push(I.w.nonInscrites+" activité(s) pour une entreprise qui n'est pas inscrite au programme : gardées avec le nom saisi");
  if(I.w.sansPart) W.push(I.w.sansPart+" formation(s) ou atelier(s) sans nombre de participants");
  if(I.w.recettes) W.push(I.w.recettes+" activité(s) pouvant générer une recette (formation, business plan, agrément…) enregistrée(s) sans montant : les recettes restent suivies par le journal des recettes");
  if(I.w.bp) W.push(I.w.bp+" business plan(s) ou dossier(s) de crédit : s'ils figurent déjà dans le journal des recettes, ils seront comptés deux fois dans l'indicateur I05");
  if(W.length) h+='<ul class="full small">'+W.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join("")+'</ul>';
  if(I.err.length) h+='<details class="full"'+(I.ok.length?'':' open')+'><summary class="small ko">'+I.err.length+' ligne(s) refusée(s) : corrigez le fichier puis réimportez</summary><ul class="small">'+I.err.slice(0,60).map(function(e){ return '<li>Ligne '+e.ligne+' : '+esc(e.msg)+'</li>'; }).join("")+(I.err.length>60?'<li>…</li>':'')+'</ul></details>';
  h+='<div class="full row between"><button class="btn ghost" data-act="c_aimpno">Annuler</button>'+(I.ok.length?'<button class="btn primary" data-act="c_aimpok">Enregistrer ces '+I.ok.length+' activités</button>':'')+'</div></section>';
  return h;
}
function importerActivites(){
  var I=C.aimp, at=new Date().toISOString(), ms=Date.now(), iid="act_"+ms.toString(36);
  I.ok.forEach(function(d){ var doc={}; for(var k in d) if(k!=="_ligne") doc[k]=d[k];
    doc.importe=true; doc.importId=iid; doc.fichier=I.fichier; doc.source="Import Excel (rattrapage)"; doc.auteur=ME().email; doc.creeLe=at; doc.creeMs=ms; doc.majLe=at; doc.majPar=ME().email;
    DB.add("realisations", doc); });
  APP().journal("realisation", null, "Import de "+I.ok.length+" activité(s) de rattrapage ("+I.fichier+")");
  toast(I.ok.length+" activité(s) enregistrée(s)."); C.aimp=null; APP().render();
}
function vActImports(){
  var G={}; REAL.forEach(function(r){ if(!r.importId) return; var o=G[r.importId]||(G[r.importId]={id:r.importId, fichier:r.fichier, le:r.creeLe, ms:r.creeMs, par:r.auteur, n:0}); o.n++; });
  var L=Object.keys(G).map(function(k){ return G[k]; }).sort(function(a,b){ return a.ms<b.ms?1:-1; }); if(!L.length) return "";
  return '<details class="card"><summary><b>Imports Excel d\'activités ('+L.length+')</b></summary>'+L.map(function(o){
    var peut=isMgr() || (o.par===ME().email && Date.now()-num(o.ms)<604800000);
    return '<div class="row between" style="margin-top:8px"><span class="small">'+esc(o.fichier||"Fichier")+' · '+o.n+' activité(s) · '+fd(String(o.le||"").slice(0,10))+' par '+esc(APP().court(o.par))+'</span>'+
      (peut?'<button class="btn sm ghost danger" data-act="c_aimpdel" data-id="'+esc(o.id)+'">'+(C.delImp===o.id?"Confirmer : supprimer ces "+o.n+" activités":"Supprimer cet import")+'</button>':'')+'</div>'; }).join("")+
    '<p class="small muted">'+"Supprimer un import retire toutes les activités de ce fichier (possible pendant 7 jours pour la personne qui l'a importé, sans limite pour le propriétaire et le responsable portefeuille)."+'</p></details>';
}

/* ================= Exports Excel ================= */
function exporter(nom, lignes){
  if(!window.XLSX){ toast("Export indisponible sur cet appareil."); return; }
  var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lignes), "Données"); XLSX.writeFile(wb, nom);
}
function xlsJournal(){
  exporter("Activites_CADE_"+TODAY+".xlsx", REAL.slice().sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(r){ return {"Date":r.date, "Axe":r.axe, "Axe (libellé)":(axe(r.axe)||{}).lib||"", "Type d'action":r.type,
    "Matricule":r.entrepriseId||"", "Entreprise":r.entrepriseNom||"", "Participants":r.participants, "Dont femmes":r.femmes, "Montant encaissé":r.montant, "Mode de paiement":r.modePaiement||"", "Reçu":r.recu||"",
    "Institution":r.institution||"", "Montant demandé":r.montantDemande, "Montant obtenu":r.montantObtenu, "Observation":r.obs||"", "Saisi par":r.auteur, "Saisi le":String(r.creeLe||"").slice(0,10)}; }));
}
function xlsAdh(){
  exporter("Cartes_adhesion_"+TODAY+".xlsx", ADH.slice().sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(x){ return {"Date":x.date, "Matricule":x.matricule||"", "Entreprise":x.entrepriseNom, "Catégorie":x.categorieLib||x.categorie,
    "Nature":x.nature, "Source":x.importe?"Liste CCIAK importée":"Vente enregistrée", "Montant":x.montant, "Adhésion gratuite (programme)":x.gratuite||"", "Mode de paiement":x.modePaiement||"", "Reçu":x.recu||"", "Valable jusqu'au":x.echeance, "Statut":x.statut, "Motif d'annulation":x.motifAnnulation||"", "Saisi par":x.auteur}; }));
}

function xlsPE(){
  exporter("Recettes_PE_"+TODAY+".xlsx", PE.slice().sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(x){ return {"Date":x.date, "Client":x.entrepriseNom, "Matricule":x.entrepriseId||"", "Téléphone":x.telephone||"",
    "Prestation":x.prestationLib||x.prestation, "Quantité":x.quantite, "Montant":x.montant, "Mode de paiement":x.modePaiement||"", "Reçu":x.recu||"", "Description":x.description||"", "Commande":x.statutCommande||"",
    "Livrée le":x.livreLe||"", "Statut":x.statut, "Motif d'annulation":x.motifAnnulation||"", "Saisi par":x.auteur}; }));
}

/* ================= Écran : Recettes de la Plateforme électronique (PE) · version 1.6 ================= */
function peCatalogue(annee){ return plan(annee).pe.concat([PE_AUTRE]); }
function nouvellePE(){ var c=plan(Number(TODAY.slice(0,4))).pe[0]||PE_AUTRE; return {date:TODAY, entTxt:"", nom:"", tel:"", prestation:c.code, quantite:1, montant:c.tarif, mode:"Espèces", recu:"", description:"", statutCommande:"Livrée"}; }
function vPEForm(){
  var f=C.pe, cat=peCatalogue(Number(String(f.date).slice(0,4))||Number(TODAY.slice(0,4)));
  return '<section class="editor"><h3 class="full">'+(f.id?"Modifier la recette PE":"Nouvelle recette de la Plateforme électronique")+'</h3>'+
    '<label class="f full">Client inscrit dans la base<input type="text" id="pe_ent" list="c_ents" value="'+esc(f.entTxt)+'" placeholder="Nom ou matricule, puis choisissez dans la liste (facultatif)" autocomplete="off"></label>'+entList()+
    '<label class="f">Ou nom du client (non inscrit)<input type="text" id="pe_nom" value="'+esc(f.nom)+'"></label>'+
    '<label class="f">Téléphone du client<input type="tel" id="pe_tel" value="'+esc(f.tel)+'"></label>'+
    '<label class="f">Prestation<select id="pe_pres">'+cat.map(function(c){ return '<option value="'+esc(c.code)+'"'+(f.prestation===c.code?" selected":"")+'>'+esc(c.lib)+(num(c.tarif)?' · '+ent(num(c.tarif))+' FCFA':'')+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Quantité (nombre de commandes ou de lots)<input type="number" min="1" step="1" id="pe_qte" value="'+esc(f.quantite)+'"></label>'+
    '<label class="f">Montant encaissé (FCFA)<input type="number" min="0" step="500" id="pe_mt" value="'+esc(f.montant)+'"></label>'+
    '<label class="f">Date d\'encaissement<input type="date" id="pe_date" value="'+esc(f.date)+'" max="'+TODAY+'"></label>'+
    '<label class="f">Mode de paiement<select id="pe_mode">'+MODES.map(function(x){ return '<option'+(f.mode===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">N° de reçu<input type="text" id="pe_recu" value="'+esc(f.recu)+'"></label>'+
    '<label class="f">État de la commande<select id="pe_stc">'+["Livrée","En cours"].map(function(x){ return '<option'+(f.statutCommande===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f full">Description du travail<input type="text" id="pe_desc" value="'+esc(f.description)+'" placeholder="Ex. : 500 étiquettes pour jus de bissap, format 6 × 4 cm"></label>'+
    '<div class="full row between"><button class="btn ghost" data-act="c_pecancel">Annuler</button><button class="btn primary" data-act="c_pesave">Enregistrer la recette</button></div></section>';
}
function savePE(){
  var f=C.pe, e=String(f.entTxt||"").trim() ? entFromText(f.entTxt) : null;
  var nom=e?e.nom:String(f.nom||"").trim();
  if(!nom){ toast("Choisissez le client dans la liste ou saisissez son nom."); return; }
  if(num(f.montant)<=0){ toast("Indiquez le montant encaissé."); return; }
  if(num(f.quantite)<1){ toast("La quantité doit être d'au moins 1."); return; }
  if(!f.date || f.date>TODAY){ toast("La date d'encaissement ne peut pas être dans le futur."); return; }
  if(f.prestation==="AUTRE" && !String(f.description||"").trim()){ toast("Décrivez la prestation réalisée."); return; }
  if(String(f.recu||"").trim() && PE.concat(ADH).some(function(x){ return x.id!==f.id && x.recu===String(f.recu).trim() && x.statut!=="Annulée"; })){ toast("Ce numéro de reçu est déjà enregistré : vérifiez."); return; }
  var old=f.id ? PE.filter(function(x){ return x.id===f.id; })[0] : null;
  var c=peCatalogue(Number(f.date.slice(0,4))).filter(function(x){ return x.code===f.prestation; })[0];
  var liv=f.statutCommande==="Livrée" ? ((old && old.livreLe) || TODAY) : "";
  var doc={date:f.date, entrepriseId:e?e.id:"", entrepriseNom:nom, telephone:String(f.tel||"").trim()||(e&&e.tel)||"", prestation:f.prestation, prestationLib:c?c.lib:f.prestation,
    quantite:Math.round(num(f.quantite))||1, montant:num(f.montant), modePaiement:f.mode, recu:String(f.recu||"").trim(), description:String(f.description||"").trim(),
    statutCommande:f.statutCommande, livreLe:liv, statut:old?old.statut:"Valide",
    auteur:old?old.auteur:ME().email, creeLe:old?old.creeLe:new Date().toISOString(), creeMs:old?old.creeMs:Date.now(), majLe:new Date().toISOString(), majPar:ME().email};
  if(old){ doc.id=old.id; DB.save("recettes_pe", old.id, doc); toast("Recette PE modifiée."); }
  else { DB.add("recettes_pe", doc); APP().journal("recette_pe", e, doc.prestationLib+" · "+nom+" · "+money(doc.montant)); toast("Recette PE enregistrée."); }
  var ret=f.retour; C.pe=null; if(ret) C.tab=ret; APP().render();
}
function vPE(){
  var h=rulesWarn(), y=C.per.annee, Pl=plan(y), part=1;
  var A=PE.filter(function(x){ return String(x.date).slice(0,4)===String(y); }), V=valides(A), tot=somme(V), cib=Pl.objPE;
  var dansY=function(d){ return String(d).slice(0,4)===String(y); };
  var propres=cartesEncaissees().filter(function(x){ return dansY(x.date); }).reduce(function(s,x){ return s+x.montant; },0)+tot
    +REAL.filter(function(r){ return dansY(r.date) && encaisseDate(r.date); }).reduce(function(s,r){ return s+num(r.montant); },0)
    +prestaImporteesPayees().filter(function(l){ return dansY(l.date); }).reduce(function(s,l){ return s+num(l.montant); },0);
  var cibP=Pl.objCartes+cib+Pl.objPresta;
  if(canSaisirPE()) h+='<div class="row between"><p class="small muted">Chaque prestation numérique encaissée (étiquettes, logos, factures, supports de communication…) alimente l\'objectif « Plateforme électronique » et le total des recettes propres du CADE.</p>'+(C.pe?'':'<button class="btn primary" data-act="c_penew">+ Enregistrer une recette PE</button>')+'</div>';
  if(C.pe) h+=vPEForm();
  var enc=A.filter(function(x){ return x.statut!=="Annulée" && x.statutCommande==="En cours"; });
  h+='<section class="card"><div class="row between"><h2>Recettes de la Plateforme électronique · '+y+'</h2><div class="row"><select id="c_peyear" style="width:auto">'+yearOpts(y)+'</select></div></div>'+
    '<div class="grid g3">'+
    '<div class="card kpi"><span class="v num">'+ent(tot)+'</span><span class="l">FCFA encaissés sur '+ent(cib)+' visés ('+(pct(tot,cib)==null?"—":pct(tot,cib)+" %")+')</span>'+barre(pct(tot,cib))+'</div>'+
    kpiC(V.reduce(function(s,x){ return s+(num(x.quantite)||1); },0), V.length+" recette(s) · "+enc.length+" commande(s) en cours de réalisation")+
    kpiC(propres?Math.round(tot/propres*100)+" %":"—", "part de la PE dans les recettes propres du CADE ("+ent(propres)+" FCFA sur "+ent(cibP)+" visés)")+'</div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Prestation</th><th class="num">Tarif moyen</th><th class="num">Commandes</th><th class="num">Cible</th><th class="num">Encaissé</th><th class="num hide-sm">Montant visé</th><th>Taux</th></tr></thead><tbody>';
  peCatalogue(y).forEach(function(c){ var L=V.filter(function(x){ return x.prestation===c.code; }), q=L.reduce(function(s,x){ return s+(num(x.quantite)||1); },0), m=somme(L), mv=num(c.tarif)*num(c.cible);
    if(c.code==="AUTRE" && !L.length) return;
    h+='<tr><td>'+esc(c.lib)+'</td><td class="num">'+(num(c.tarif)?ent(num(c.tarif)):"—")+'</td><td class="num"><b>'+q+'</b></td><td class="num">'+(num(c.cible)?ent(num(c.cible)):"—")+'</td><td class="num">'+ent(m)+'</td><td class="num hide-sm">'+(mv?ent(mv):"—")+'</td><td>'+(mv?barre(pct(m,mv)):'')+'</td></tr>'; });
  h+='<tr><td colspan="4"><b>Total</b></td><td class="num"><b>'+ent(tot)+'</b></td><td class="num hide-sm"><b>'+ent(cib)+'</b></td><td>'+barre(pct(tot,cib))+'</td></tr></tbody></table></div>';
  var parMois=[]; for(var m=1;m<=12;m++){ var mm=y+"-"+String(m).padStart(2,"0"); parMois.push(somme(V.filter(function(x){ return String(x.date).slice(0,7)===mm; }))); }
  var mx=Math.max.apply(null, parMois.concat([cib/12,1]));
  h+='<h3>Encaissements par mois</h3><div class="tablewrap"><table><tbody>'+parMois.map(function(v,i){ if(String(y)+"-"+String(i+1).padStart(2,"0")>TODAY.slice(0,7) && !v) return "";
    return '<tr><td style="width:110px">'+MOISN[i]+'</td><td><div class="bar"><span style="width:'+Math.round(v/mx*100)+'%;background:'+couleur(pct(v,cib/12))+'"></span></div></td><td class="num" style="width:110px"><b>'+ent(v)+'</b></td></tr>'; }).join("")+'</tbody></table></div>'+
    '<p class="small muted">Couleur de la barre : comparée à la cible mensuelle moyenne ('+ent(cib/12)+' FCFA).</p></section>';

  h+='<section class="card"><div class="row between"><h2>Commandes en cours ('+enc.length+')</h2></div>';
  if(!enc.length) h+='<p class="empty">Aucune commande en attente de livraison.</p>';
  else h+=enc.sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(x){ var j=days(x.date,TODAY);
    return '<div class="alert" style="cursor:default"><b class="'+(j>7?"ko":"")+'" style="min-width:92px">'+fd(x.date)+'</b><div style="flex:1;min-width:0"><b>'+esc(x.prestationLib)+'</b> · '+esc(x.entrepriseNom)+(x.telephone?' · '+esc(x.telephone):'')+'<div class="small muted">'+esc(x.description||"")+' · '+j+' jour(s) · '+esc(APP().court(x.auteur))+'</div></div>'+
      (canSaisirPE()?'<button class="btn sm primary" data-act="c_peliv" data-id="'+esc(x.id)+'">Marquer livrée</button>':'')+'</div>'; }).join("");
  h+='</section>';

  h+='<section class="card"><div class="row between"><h2>Recettes PE enregistrées en '+y+' ('+A.length+')</h2><button class="btn sm ghost" data-act="c_xlspe">Exporter en Excel</button></div>';
  if(!A.length) h+='<p class="empty">Aucune recette PE enregistrée pour cette année.</p>';
  else { h+='<div class="tablewrap"><table><thead><tr><th>Date</th><th>Client</th><th class="hide-sm">Prestation</th><th class="num">Qté</th><th class="num">Montant</th><th class="hide-sm">Reçu</th><th></th></tr></thead><tbody>';
    A.sort(function(a,b){ return a.date<b.date?1:-1; }).forEach(function(x){ var an=x.statut==="Annulée";
      h+='<tr style="'+(an?"opacity:.55;text-decoration:line-through":"")+'"><td>'+fd(x.date)+'</td><td>'+esc(x.entrepriseNom)+'<div class="small muted">'+esc(x.statutCommande||"")+(x.description?' · '+esc(x.description):'')+' · '+esc(APP().court(x.auteur))+(an?' · annulée : '+esc(x.motifAnnulation||""):'')+'</div></td><td class="hide-sm">'+esc(x.prestationLib||x.prestation)+'</td><td class="num">'+(num(x.quantite)||1)+'</td><td class="num">'+ent(num(x.montant))+'</td><td class="hide-sm">'+esc(x.recu||"—")+'</td><td>'+
        (!an && !x.importe && canEditPE(x)?'<button class="btn sm ghost" data-act="c_peedit" data-id="'+esc(x.id)+'">Modifier</button>':'')+(!an && !x.importe && isMgr()?'<button class="btn sm ghost danger" data-act="c_peannul" data-id="'+esc(x.id)+'">Annuler</button>':'')+'</td></tr>';
      if(C.annuler===x.id) h+='<tr><td colspan="7"><div class="confirm"><label class="f">Motif de l\'annulation (obligatoire)<input type="text" id="c_motif" placeholder="Ex. : erreur de saisie, doublon, remboursement"></label><div class="row"><button class="btn sm ghost" data-act="c_aannulno">Retour</button><button class="btn sm danger" data-act="c_peannulok" data-id="'+esc(x.id)+'">Confirmer l\'annulation</button></div></div></td></tr>'; });
    h+='</tbody></table></div><p class="small muted">Une recette ne se supprime pas : le propriétaire ou le responsable portefeuille l\'annule avec un motif. L\'auteur peut la corriger pendant 7 jours.</p>'; }
  return h+'</section>';
}

/* ================= Phase 2 : dernier contact avec une entreprise ================= */
function contacts(){
  var M={};
  function up(id, d){ d=String(d||"").slice(0,10); if(id && d && (!M[id] || d>M[id])) M[id]=d; }
  APP().ENT.forEach(function(e){ (e.visites||[]).forEach(function(v){ up(e.id, v.date); }); (e.diags||[]).forEach(function(d){ up(e.id, d.date); }); up(e.id, e.pdiValide); });
  REAL.forEach(function(r){ up(r.entrepriseId, r.date); });
  return M;
}
function etape(e){ return !e.notes ? "À diagnostiquer" : !e.pdiValide ? "PDI à valider" : "En suivi"; }
function sansContact(e, M){ var d=M[e.id]; return d ? days(d, TODAY) : null; }
function days(a,b){ return Math.round((Date.parse(b)-Date.parse(a))/864e5); }
function lundi(){ var d=new Date(TODAY+"T00:00:00Z"), w=(d.getUTCDay()+6)%7; d.setUTCDate(d.getUTCDate()-w); return d.toISOString().slice(0,10); }
function tacheLigne(t){
  var late=APP().enRetard(t), act=t.axe && t.type!=="Diagnostic" && t.type!=="Visite de suivi";
  return '<div class="alert" style="cursor:default"><b class="'+(late?"ko":"")+'" style="min-width:92px">'+fd(t.echeance)+'</b><div style="flex:1;min-width:0">'+(t.axe?'<span class="tag">'+esc(t.axe)+'</span> ':'')+esc(t.titre)+
    (t.priorite==="Haute"?' <span class="tag ess">haute</span>':'')+(t.entrepriseNom?'<div class="small muted">'+esc(t.entrepriseNom)+'</div>':'')+'</div>'+
    (act?'<button class="btn sm primary" data-act="c_fromtask" data-id="'+esc(t.id)+'">Terminer</button>':'<button class="btn sm ghost" data-act="go" data-v="taches">Ouvrir</button>')+'</div>';
}

/* ================= Écran : Mon espace (conseiller, responsable portefeuille, propriétaire) ================= */
function vMesProg(me){
  var fin7=addDur(TODAY,7,"jours"), L=PROG.filter(function(p){ return p.responsable===me && (p.statut==="Prévu" || p.statut==="Reporté") && p.date<=fin7; }).sort(function(a,b){ return a.date<b.date?-1:1; });
  if(!L.length) return "";
  return '<section class="card"><div class="row between"><h2>Mes activités programmées · 7 prochains jours</h2><button class="btn sm ghost" data-act="c_tab" data-v="prog">Programmation ›</button></div>'+L.map(function(p){ var late=p.date<TODAY;
    return '<div class="alert"><b class="'+(late?"ko":"")+'" style="min-width:92px">'+fd(p.date)+(p.heure?' '+esc(p.heure):'')+'</b><span style="flex:1">'+esc(p.titre||p.type)+' <span class="small muted">'+p.axe+' · '+esc(p.lieu||"")+(late?' · date passée, à mettre à jour':'')+'</span></span><button class="btn sm primary" data-act="c_preal" data-id="'+esc(p.id)+'">Marquer réalisé</button></div>'; }).join("")+'</section>';
}
function vMoi(){
  var me=ME().email, T=APP().TACHES.filter(function(t){ return t.assigneA===me && t.statut!=="Fait" && t.statut!=="Annulée"; });
  var fin7=addDur(TODAY,7,"jours"), retard=T.filter(function(t){ return APP().enRetard(t); }), auj=T.filter(function(t){ return t.echeance===TODAY; }),
      sem=T.filter(function(t){ return t.echeance>TODAY && t.echeance<=fin7; });
  function tri(L){ return L.sort(function(a,b){ return (a.echeance||"")<(b.echeance||"")?-1:1; }); }
  var h='<div class="row between"><p class="small muted">Votre journée : ce qui est en retard, ce qui est prévu, et vos entreprises à recontacter.</p><div class="row">'+
    '<button class="btn primary" data-act="c_qreal" data-r="moi">+ Saisir une activité</button><button class="btn" data-act="c_qcarte" data-r="moi">+ Vendre une carte</button><button class="btn" data-act="c_qpe" data-r="moi">+ Recette PE</button></div></div>';
  h+=vMesProg(me);
  h+='<div class="grid g3">'+kpiC(retard.length,"tâche(s) en retard",retard.length?"var(--bad)":null)+kpiC(auj.length,"tâche(s) pour aujourd'hui")+kpiC(sem.length,"tâche(s) dans les 7 prochains jours")+'</div>';
  h+='<section class="card"><div class="row between"><h2>Mes tâches</h2><button class="btn sm ghost" data-act="go" data-v="taches">Toutes mes tâches ›</button></div>';
  if(!T.length) h+='<p class="empty">Aucune tâche ouverte. Vous pouvez en créer une dans « Tâches ».</p>';
  if(retard.length) h+='<h3 class="ko">En retard</h3>'+tri(retard).map(tacheLigne).join("");
  if(auj.length) h+='<h3>Aujourd\'hui</h3>'+auj.map(tacheLigne).join("");
  if(sem.length) h+='<h3>Cette semaine</h3>'+tri(sem).map(tacheLigne).join("");
  var plus=T.length-retard.length-auj.length-sem.length; if(plus>0) h+='<p class="small muted">… et '+plus+' tâche(s) à plus de 7 jours.</p>';
  h+='</section>';

  var M=contacts(), E=APP().ENT.filter(function(e){ return e.conseiller===me; }).map(function(e){ return {e:e, j:sansContact(e,M)}; })
    .sort(function(a,b){ return (b.j==null?1e6:b.j)-(a.j==null?1e6:a.j); });
  var froid=E.filter(function(x){ return x.j==null || x.j>60; }).length;
  h+='<section class="card"><div class="row between"><h2>Mes entreprises ('+E.length+')</h2>'+(froid?'<span class="small ko"><b>'+froid+'</b> sans contact depuis plus de 60 jours</span>':'')+'</div>';
  if(!E.length) h+='<p class="empty">Aucune entreprise ne vous est encore attribuée.</p>';
  else { h+='<div class="tablewrap"><table><thead><tr><th>Entreprise</th><th>Étape</th><th>Dernier contact</th><th class="num">Jours</th></tr></thead><tbody>'+
    E.slice(0,15).map(function(x){ var late=x.j==null||x.j>60; return '<tr class="click" data-act="fiche" data-id="'+esc(x.e.id)+'"><td><b>'+esc(x.e.nom)+'</b> <span class="small muted">'+esc(x.e.id)+'</span></td><td>'+etape(x.e)+'</td><td>'+(M[x.e.id]?fd(M[x.e.id]):"Jamais")+'</td><td class="num '+(late?"ko":"")+'"><b>'+(x.j==null?"—":x.j)+'</b></td></tr>'; }).join("")+'</tbody></table></div>';
    if(E.length>15) h+='<p class="small muted">Les 15 entreprises sans contact depuis le plus longtemps sont affichées.</p>'; }
  h+='</section>';

  var y=TODAY.slice(0,7), R=REAL.filter(function(r){ return r.auteur===me && String(r.date).slice(0,7)===y; }), parAxe={};
  R.forEach(function(r){ parAxe[r.axe]=(parAxe[r.axe]||0)+1; });
  var enc=R.reduce(function(s2,r){ return s2+num(r.montant); },0)+somme(valides(ADH.concat(PE)).filter(function(x){ return x.auteur===me && String(x.date).slice(0,7)===y; }));
  var tot=REAL.filter(function(r){ return String(r.date).slice(0,7)===y; }).length;
  h+='<section class="card"><h2>Mes résultats · '+MOISN[Number(y.slice(5))-1]+' '+y.slice(0,4)+'</h2><p class="small">'+R.length+' activité(s) saisie(s)'+(tot?' ('+Math.round(R.length/tot*100)+' % de l\'équipe)':'')+' · <b>'+ent(enc)+' FCFA</b> encaissés (prestations, cartes et PE).</p>';
  if(R.length) h+='<div class="row">'+AXES.filter(function(a){ return parAxe[a.code]; }).map(function(a){ return '<span class="tag" title="'+esc(a.lib)+'">'+a.code+' · '+parAxe[a.code]+'</span>'; }).join("")+'</div>';
  return h+'</section>';
}
function kpiC(v,l,col){ return '<div class="card kpi"><span class="v num"'+(col?' style="color:'+col+'"':'')+'>'+v+'</span><span class="l">'+l+'</span></div>'; }

/* ================= Écran : Pilotage de l'équipe (responsable portefeuille, propriétaire, lecteur) ================= */
function vEquipe(){
  var K=calc(C.per), P=K.P, inP=function(d){ d=String(d||"").slice(0,10); return d && d>=P.debut && d<=P.fin; }, T=APP().TACHES, M=contacts(), E=APP().ENT;
  var h=perSelect()+barreExport("Télécharger le rapport de la période");
  var gens=APP().conseillers().concat(APP().MEMBRES.filter(function(m){ return m.actif && (m.role==="accueil" || m.role==="pe"); }));
  h+='<section class="card"><h2>Charge et résultats de l\'équipe · '+esc(P.label)+'</h2><div class="tablewrap"><table><thead><tr><th>Membre</th><th class="num">Tâches ouvertes</th><th class="num">En retard</th><th class="num">Terminées</th><th class="num">Activités saisies</th><th class="num hide-sm">Encaissé (FCFA)</th><th class="num hide-sm">Entreprises</th><th class="num hide-sm">Sans contact &gt; 60 j</th></tr></thead><tbody>';
  gens.forEach(function(g){ var em=g.email, to=T.filter(function(t){ return t.assigneA===em && t.statut!=="Fait" && t.statut!=="Annulée"; }), lr=to.filter(APP().enRetard).length,
      tf=T.filter(function(t){ return t.assigneA===em && t.statut==="Fait" && inP(t.dateFait); }).length, ra=K.R.filter(function(r){ return r.auteur===em; }),
      enc=ra.reduce(function(s2,r){ return s2+num(r.montant); },0)+somme(valides(ADH.concat(PE)).filter(function(x){ return x.auteur===em && inP(x.date); })),
      es=E.filter(function(e){ return e.conseiller===em; }), froid=es.filter(function(e){ var j=sansContact(e,M); return e.pdiValide && (j==null || j>60); }).length;
    h+='<tr><td><b>'+esc(APP().court(em))+'</b><div class="small muted">'+esc(g.role==="accueil"?"Accueil / caisse":g.role==="pe"?"Agent Plateforme électronique":g.role==="chef"?"Responsable portefeuille":em===APP().OWNER?"Propriétaire":"Conseiller")+'</div></td><td class="num">'+to.length+'</td><td class="num '+(lr?"ko":"")+'"><b>'+lr+'</b></td><td class="num">'+tf+'</td><td class="num"><b>'+ra.length+'</b></td><td class="num hide-sm">'+ent(enc)+'</td><td class="num hide-sm">'+es.length+'</td><td class="num hide-sm '+(froid?"ko":"")+'">'+froid+'</td></tr>'; });
  h+='</tbody></table></div><p class="small muted">« Sans contact » : entreprises en suivi (PDI validé) sans visite, diagnostic ni activité enregistrés depuis plus de 60 jours.</p></section>';

  var late=T.filter(APP().enRetard).sort(function(a,b){ return a.echeance<b.echeance?-1:1; });
  var froids=E.filter(function(e){ var j=sansContact(e,M); return e.pdiValide && (j==null || j>60); }).sort(function(a,b){ return (M[a.id]||"")<(M[b.id]||"")?-1:1; });
  var rel=aRelancer(), y=Number(TODAY.slice(0,4));
  h+='<section class="card"><h2>Alertes</h2>';
  var al=[];
  var crL=creances().filter(function(c){ return c.retard>0; }); if(crL.length) al.push('<div class="alert" data-act="c_tab" data-v="caisse"><span class="feu Rouge"><i></i></span><div style="flex:1"><b>'+crL.length+' somme(s) à recevoir en retard</b><div class="small muted">'+ent(crL.reduce(function(s2,c){ return s2+num(c.l.montant); },0))+' FCFA · '+esc(crL.map(function(c){ return c.l.client; }).slice(0,3).join(", "))+'</div></div><span class="small muted">Ouvrir ›</span></div>');
  var pnr=PROG.filter(function(p){ return (p.statut==="Prévu") && p.date<TODAY; }); if(pnr.length) al.push('<div class="alert" data-act="c_tab" data-v="prog"><span class="feu Orange"><i></i></span><div style="flex:1"><b>'+pnr.length+' activité(s) programmée(s) à date passée, non mises à jour</b><div class="small muted">Marquer réalisé, reporter ou annuler.</div></div><span class="small muted">Ouvrir ›</span></div>');
  if(!plan(y).existe) al.push('<div class="alert" data-act="c_tab" data-v="plan"><span class="feu Orange"><i></i></span><div style="flex:1"><b>Le plan '+y+' n\'est pas enregistré</b><div class="small muted">Les cibles affichées sont des exemples.</div></div><span class="small muted">Ouvrir ›</span></div>');
  if(!plan(y+1).existe && TODAY.slice(5)>="10-01") al.push('<div class="alert" data-act="c_tab" data-v="plan"><span class="feu Orange"><i></i></span><div style="flex:1"><b>Préparer le plan '+(y+1)+'</b><div class="small muted">À enregistrer avant le 1er janvier.</div></div><span class="small muted">Ouvrir ›</span></div>');
  var peEnc=valides(PE).filter(function(x){ return x.statutCommande==="En cours" && days(x.date,TODAY)>7; });
  if(peEnc.length) al.push('<div class="alert" data-act="c_tab" data-v="pe"><span class="feu Orange"><i></i></span><div style="flex:1"><b>'+peEnc.length+' commande(s) PE en cours depuis plus de 7 jours</b><div class="small muted">Payées mais pas encore livrées au client.</div></div><span class="small muted">Ouvrir ›</span></div>');
  if(rel.length) al.push('<div class="alert" data-act="c_tab" data-v="cartes"><span class="feu Orange"><i></i></span><div style="flex:1"><b>'+rel.length+' carte(s) d\'adhésion à relancer</b><div class="small muted">Échues récemment ou à échéance dans les 30 jours.</div></div><span class="small muted">Ouvrir ›</span></div>');
  late.slice(0,8).forEach(function(t){ al.push('<div class="alert" data-act="go" data-v="taches"><span class="feu Rouge"><i></i></span><div style="flex:1;min-width:0"><b>'+esc(t.titre)+'</b><div class="small muted">'+esc(APP().court(t.assigneA))+' · échéance '+fd(t.echeance)+' · '+days(t.echeance,TODAY)+' j de retard</div></div><span class="small muted">Tâches ›</span></div>'); });
  froids.slice(0,8).forEach(function(e){ al.push('<div class="alert" data-act="fiche" data-id="'+esc(e.id)+'"><span class="feu Rouge"><i></i></span><div style="flex:1;min-width:0"><b>'+esc(e.nom)+'</b><div class="small muted">'+esc(APP().court(e.conseiller))+' · dernier contact '+(M[e.id]?fd(M[e.id]):"jamais")+'</div></div><span class="small muted">Fiche ›</span></div>'); });
  if(!al.length) h+='<p class="empty">Aucune alerte : l\'équipe est à jour.</p>'; else h+=al.join("");
  if(late.length>8) h+='<p class="small muted">… et '+(late.length-8)+' autre(s) tâche(s) en retard.</p>';
  if(froids.length>8) h+='<p class="small muted">… et '+(froids.length-8)+' autre(s) entreprise(s) sans contact.</p>';
  return h+'</section>';
}

/* ================= Écran : Accueil / caisse ================= */
function vCaisse(){
  var c=C.caisse, me=ME().email, voirTous=c.tous && (isMgr() || role()==="lecteur");
  var R=REAL.filter(function(r){ return r.date===c.date && num(r.montant)>0 && (voirTous || r.auteur===me); }).map(function(r){ return {h:r.creeLe, nat:r.type, ent:r.entrepriseNom, mode:r.modePaiement, recu:r.recu, mt:num(r.montant), a:r.auteur}; });
  var A=ADH.filter(function(x){ return !x.importe && x.date===c.date && x.statut!=="Annulée" && (voirTous || x.auteur===me); }).map(function(x){ return {h:x.creeLe, nat:"Carte · "+(x.nature||""), ent:x.entrepriseNom, mode:x.modePaiement, recu:x.recu, mt:num(x.montant), a:x.auteur}; });
  var Q=valides(PE).filter(function(x){ return !x.importe && x.date===c.date && (voirTous || x.auteur===me); }).map(function(x){ return {h:x.creeLe, nat:"PE · "+(x.prestationLib||""), ent:x.entrepriseNom, mode:x.modePaiement, recu:x.recu, mt:num(x.montant), a:x.auteur}; });
  var L=R.concat(A, Q).sort(function(a,b){ return (a.h||"")<(b.h||"")?-1:1; }), tot=L.reduce(function(s2,x){ return s2+x.mt; },0), parMode={};
  L.forEach(function(x){ var m=x.mode||"Non précisé"; parMode[m]=(parMode[m]||0)+x.mt; });
  var vis=REAL.filter(function(r){ return r.date===c.date && r.axe==="A1" && (voirTous || r.auteur===me); }).length;
  var bq=[];
  if(canSaisir()) bq.push('<button class="btn primary" style="padding:18px" data-act="c_qvisit">+ Enregistrer un visiteur</button>','<button class="btn primary" style="padding:18px" data-act="c_qcarte" data-r="caisse">+ Vendre ou renouveler une carte</button>');
  bq.push('<button class="btn primary" style="padding:18px" data-act="c_qpe" data-r="caisse">+ Recette Plateforme électronique (PE)</button>');
  if(isConsLike()) bq.push('<button class="btn primary" style="padding:18px" data-act="c_qpresta" data-r="caisse">+ Prestation CADE (BP, agrément, FRA)</button>');
  var h='<div class="grid g'+bq.length+'">'+bq.join("")+'</div>';
  h+=vJournalBloc();
  h+='<section class="card"><div class="row between"><h2>Arrêté de caisse</h2><div class="row"><input type="date" id="c_cdate" value="'+esc(c.date)+'" max="'+TODAY+'" style="width:auto">'+
    ((isMgr()||role()==="lecteur")?'<select id="c_ctous" style="width:auto"><option value="1"'+(c.tous?" selected":"")+'>Toute l\'équipe</option><option value="0"'+(!c.tous?" selected":"")+'>Mes encaissements</option></select>':'')+
    '<button class="btn sm ghost" data-act="c_cprint">Imprimer</button><button class="btn sm" data-act="c_cpdf">PDF</button><button class="btn sm" data-act="c_cdoc">Word</button></div></div>';
  h+='<div class="grid g3">'+kpiC(ent(tot),"FCFA encaissés le "+fd(c.date))+kpiC(L.length,"encaissement(s)")+kpiC(vis,"visiteur(s) et entretien(s) à l'accueil")+'</div>';
  if(Object.keys(parMode).length) h+='<div class="row">'+Object.keys(parMode).map(function(m){ return '<span class="tag">'+esc(m)+' : '+ent(parMode[m])+' FCFA</span>'; }).join("")+'</div>';
  if(!L.length) h+='<p class="empty">Aucun encaissement ce jour-là.</p>';
  else h+='<div class="tablewrap"><table><thead><tr><th>Heure</th><th>Nature</th><th>Entreprise</th><th class="hide-sm">Mode</th><th class="hide-sm">Reçu</th><th class="num">Montant</th>'+(voirTous?'<th class="hide-sm">Par</th>':'')+'</tr></thead><tbody>'+
    L.map(function(x){ return '<tr><td>'+esc(heure(x.h))+'</td><td>'+esc(x.nat)+'</td><td>'+esc(x.ent||"—")+'</td><td class="hide-sm">'+esc(x.mode||"—")+'</td><td class="hide-sm">'+esc(x.recu||"—")+'</td><td class="num"><b>'+ent(x.mt)+'</b></td>'+(voirTous?'<td class="hide-sm">'+esc(APP().court(x.a))+'</td>':'')+'</tr>'; }).join("")+
    '<tr><td colspan="5"><b>Total</b></td><td class="num"><b>'+ent(tot)+'</b></td>'+(voirTous?'<td class="hide-sm"></td>':'')+'</tr></tbody></table></div>';
  h+='</section>';
  C._caisse={L:L, tot:tot, parMode:parMode, vis:vis, tous:voirTous};
  if(canRelancer()) h+=vCreances();
  return h;
}
function heure(iso){ if(!iso) return "—"; var d=new Date(iso); return isNaN(d) ? "—" : String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
function caissePrint(){
  var k=C._caisse; if(!k) return;
  var h='<div class="report"><p class="muted">CADE / CCIAK · Yokkute PME</p><h1>Arrêté de caisse du '+fd(C.caisse.date)+'</h1><p>'+(k.tous?"Toute l'équipe":"Encaissements de "+esc(APP().court(ME().email)))+' · édité le '+fd(TODAY)+'</p>'+
    '<table><thead><tr><th>Heure</th><th>Nature</th><th>Entreprise</th><th>Mode</th><th>Reçu</th><th>Montant (FCFA)</th><th>Par</th></tr></thead><tbody>'+
    k.L.map(function(x){ return '<tr><td>'+esc(heure(x.h))+'</td><td>'+esc(x.nat)+'</td><td>'+esc(x.ent||"")+'</td><td>'+esc(x.mode||"")+'</td><td>'+esc(x.recu||"")+'</td><td style="text-align:right">'+ent(x.mt)+'</td><td>'+esc(APP().court(x.a))+'</td></tr>'; }).join("")+
    '<tr><td colspan="5"><b>Total</b></td><td style="text-align:right"><b>'+ent(k.tot)+'</b></td><td></td></tr></tbody></table>'+
    '<h2>Par mode de paiement</h2><table><tbody>'+Object.keys(k.parMode).map(function(m){ return '<tr><td>'+esc(m)+'</td><td style="text-align:right">'+ent(k.parMode[m])+'</td></tr>'; }).join("")+'</tbody></table>'+
    '<div class="sign"><div>Établi par</div><div>Vérifié par</div><div>Visa du responsable gestion portefeuille des entreprises (programme Yokkute)</div></div></div>';
  APP().printHTML(h);
}

/* ================= Graphiques · version 1.11 =================
   Dessinés sur un canvas puis convertis en image PNG : affichés dans l'application et repris dans les rapports PDF et Word. */
var GC={brand:"#17342C", accent:"#B8741F", good:"#2D7A4C", bleu:"#4F7FA3", gris:"#9AA8A2", ink:"#18241F", muted:"#56655F", line:"#D6DDD5", bad:"#B03F2C"};
function fmtCourt(v){ v=Number(v)||0; var a=Math.abs(v); if(a>=1e6) return (Math.round(v/1e5)/10).toString().replace(".",",")+" M"; if(a>=1e3) return Math.round(v/1e3)+" k"; return String(Math.round(v)); }
function niceMax(v){ if(!(v>0)) return 1; var e=Math.pow(10, Math.floor(Math.log(v)/Math.LN10)), f=v/e; return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; }
/* Version 1.12 : les graphiques reprennent les couleurs du thème choisi (fond toujours blanc pour l'impression) */
function couleursTheme(){ try{ var cs=getComputedStyle(document.documentElement), g=function(v,d){ var x=String(cs.getPropertyValue(v)||"").trim(); return /^#[0-9a-f]{6}$/i.test(x)?x:d; };
  var sombre=/nuit|dark/.test(document.documentElement.getAttribute("data-theme")||"") || (document.documentElement.getAttribute("data-theme")==="auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  GC.brand=sombre?"#17342C":g("--brand","#17342C"); GC.accent=sombre?"#B8741F":g("--accent","#B8741F"); GC.bleu=sombre?"#4F7FA3":g("--segB","#4F7FA3"); GC.good=sombre?"#2D7A4C":g("--good","#2D7A4C");
  if(GC.bleu.toLowerCase()===GC.accent.toLowerCase()) GC.bleu="#7A8CA3"; }catch(e){} }
function ykImg(c){ return {png:c.toDataURL("image/png"), jpg:c.toDataURL("image/jpeg", 0.9)}; }
var MOIS_COURTS=["Janv.","Févr.","Mars","Avr.","Mai","Juin","Juil.","Août","Sept.","Oct.","Nov.","Déc."];
function ykCanvas(w,h){ var c=document.createElement("canvas"); c.width=w; c.height=h; var x=c.getContext("2d"); x.fillStyle="#FFFFFF"; x.fillRect(0,0,w,h); x.textBaseline="middle"; return {c:c, x:x}; }
function ykLegende(x, items, X, Y){ x.font="24px Arial"; items.forEach(function(it){ x.fillStyle=it.color; if(it.ligne){ x.fillRect(X,Y-3,28,6); } else x.fillRect(X,Y-10,20,20); x.fillStyle=GC.ink; x.textAlign="left"; x.fillText(it.name, X+(it.ligne?36:28), Y); X+=x.measureText(it.name).width+(it.ligne?66:58); }); }
/* Barres verticales (empilées ou groupées) + courbes éventuelles sur le même axe */
function grBarres(o){
  var W=1000, H=o.h||520, K=ykCanvas(W,H), x=K.x, L=o.labels, n=L.length, padL=110, padR=30, padT=o.titre?90:60, padB=70;
  var tops=L.map(function(_,i){ var s=0, m=0; o.series.forEach(function(S){ var v=Number(S.values[i])||0; s+=v; m=Math.max(m,v); }); return o.empile?s:m; });
  (o.courbes||[]).forEach(function(S){ S.values.forEach(function(v){ tops.push(Number(v)||0); }); });
  var max=niceMax(Math.max.apply(null, tops.concat([1]))), ph=H-padT-padB, pw=W-padL-padR, y0=padT+ph;
  if(o.titre){ x.fillStyle=GC.ink; x.font="bold 28px Arial"; x.textAlign="left"; x.fillText(o.titre, 24, 34); }
  ykLegende(x, o.series.map(function(S){ return {name:S.name, color:S.color}; }).concat((o.courbes||[]).map(function(S){ return {name:S.name, color:S.color, ligne:true}; })), padL, padT-32);
  x.font="22px Arial"; for(var g=0; g<=4; g++){ var yy=y0-ph*g/4; x.strokeStyle=GC.line; x.lineWidth=1; x.beginPath(); x.moveTo(padL,yy); x.lineTo(W-padR,yy); x.stroke(); x.fillStyle=GC.muted; x.textAlign="right"; x.fillText(fmtCourt(max*g/4), padL-12, yy); }
  var bw=pw/n, ns=o.series.length, gw=bw*0.7;
  L.forEach(function(lab,i){ var cx=padL+bw*i+bw/2, acc=0;
    o.series.forEach(function(S,k){ var v=Number(S.values[i])||0; if(!v) return; var hh=v/max*ph; x.fillStyle=S.color;
      if(o.empile){ x.fillRect(cx-gw/2, y0-acc-hh, gw, hh); acc+=hh; } else { var w1=gw/ns; x.fillRect(cx-gw/2+w1*k, y0-hh, w1-2, hh); } });
    if(o.empile && o.totaux){ var t=0; o.series.forEach(function(S){ t+=Number(S.values[i])||0; }); if(t){ x.fillStyle=GC.ink; x.font="bold 21px Arial"; x.textAlign="center"; x.fillText(fmtCourt(t), cx, y0-acc-14); } }
    x.fillStyle=GC.muted; x.font="22px Arial"; x.textAlign="center"; x.fillText(lab, cx, y0+30); });
  (o.courbes||[]).forEach(function(S){ x.strokeStyle=S.color; x.lineWidth=S.pointille?3:4; if(x.setLineDash) x.setLineDash(S.pointille?[12,8]:[]); x.beginPath(); var st=false;
    S.values.forEach(function(v,i){ if(v==null) return; var cx=padL+bw*i+bw/2, yy=y0-(Number(v)||0)/max*ph; if(!st){ x.moveTo(cx,yy); st=true; } else x.lineTo(cx,yy); }); x.stroke(); if(x.setLineDash) x.setLineDash([]);
    S.values.forEach(function(v,i){ if(v==null || S.pointille) return; var cx=padL+bw*i+bw/2, yy=y0-(Number(v)||0)/max*ph; x.fillStyle=S.color; x.beginPath(); x.arc(cx,yy,6,0,Math.PI*2); x.fill(); });
    if(S.etiquetteFin){ for(var j=S.values.length-1;j>=0;j--){ if(S.values[j]!=null){ var cx2=padL+bw*j+bw/2, y2=y0-(Number(S.values[j])||0)/max*ph; x.fillStyle=S.color; x.font="bold 24px Arial"; x.textAlign="right"; x.fillText(fmtCourt(S.values[j]), cx2-10, y2-20); break; } } } });
  return ykImg(K.c);
}
/* Barres horizontales de taux de réalisation (%), repère à 100 % */
function grTaux(o){
  var lignes=o.lignes, W=1000, rh=44, padT=o.titre?80:30, H=padT+lignes.length*rh+50, K=ykCanvas(W,H), x=K.x, padL=400, padR=80, pw=W-padL-padR;
  var max=Math.max(100, Math.min(200, Math.max.apply(null, lignes.map(function(l){ return l.t||0; }).concat([100]))));
  if(o.titre){ x.fillStyle=GC.ink; x.font="bold 28px Arial"; x.textAlign="left"; x.fillText(o.titre, 24, 34); }
  lignes.forEach(function(l,i){ var y=padT+i*rh+rh/2, t=l.t;
    x.fillStyle=GC.ink; x.font="23px Arial"; x.textAlign="right"; var lab=l.lib.length>30?l.lib.slice(0,29)+"…":l.lib; x.fillText(lab, padL-14, y);
    x.fillStyle="#EEF1EC"; x.fillRect(padL, y-13, pw, 26);
    if(t!=null){ x.fillStyle=t>=100?GC.good:t>=50?GC.accent:GC.bad; x.fillRect(padL, y-13, pw*Math.min(t,max)/max, 26);
      x.fillStyle=GC.ink; x.font="bold 22px Arial"; x.textAlign="left"; x.fillText(t+" %", padL+pw*Math.min(t,max)/max+8, y); }
    else { x.fillStyle=GC.muted; x.font="20px Arial"; x.textAlign="left"; x.fillText("sans cible", padL+8, y); } });
  var x100=padL+pw*100/max; x.strokeStyle=GC.brand; x.lineWidth=2; if(x.setLineDash) x.setLineDash([8,6]); x.beginPath(); x.moveTo(x100, padT-8); x.lineTo(x100, padT+lignes.length*rh+4); x.stroke(); if(x.setLineDash) x.setLineDash([]);
  x.fillStyle=GC.brand; x.font="20px Arial"; x.textAlign="center"; x.fillText("cible 100 %", x100, padT+lignes.length*rh+24);
  return ykImg(K.c);
}
function typeRapport(t){ return {mois:"mensuel", trimestre:"trimestriel", semestre:"semestriel", annee:"annuel"}[t]||""; }
/* Les quatre graphiques de la période : recettes par mois, courbe cumulée, objectifs, activités par axe, indicateurs */
function graphiquesCade(K, P, Pl){
  if(!document.createElement("canvas").getContext) return [];
  couleursTheme();
  var y=Number(String(P.debut).slice(0,4)), Dm=recettesMoisData(y), m1=P.mF||1, m0=Number(String(P.debut).slice(5,7)), m2=Number(String(P.fin).slice(5,7));
  var mois=[]; for(var m=Math.max(m0,m1); m<=m2; m++) mois.push(m); if(!mois.length) mois=[m2];
  var out=[], lab=mois.map(function(m){ return MOIS_COURTS[m-1]; }), get=function(c){ return mois.map(function(m){ return Dm.mo[m-1][c]; }); };
  out.push({titre:"Recettes encaissées par mois (FCFA)", src:grBarres({labels:lab, empile:true, totaux:true, series:[
    {name:"Cartes d'adhésion", color:GC.brand, values:mois.map(function(m){ return Dm.mo[m-1].adh+Dm.mo[m-1].ren; })},
    {name:"Plateforme électronique", color:GC.accent, values:get("pe")}, {name:"Prestations", color:GC.bleu, values:get("pr")}]}),
    note:"Encaissé à la caisse du CADE à partir du "+fd(plan(y).debutFin)+"."});
  var cibAn=Pl.objCartes+Pl.objPE+Pl.objPresta, cum=0, cumC=[], cumR=[];
  mois.forEach(function(m){ cum+=Dm.mo[m-1].t; cumR.push(cum); cumC.push(cibAn*Math.max(0, m-Math.max(m0,m1)+1)/(12-m1+1)); });
  out.push({titre:"Courbe cumulée des recettes et de la cible · "+P.label+" (FCFA)", src:grBarres({labels:lab, series:[], courbes:[
    {name:"Recettes cumulées", color:GC.good, values:cumR, etiquetteFin:true}, {name:"Cible cumulée", color:GC.accent, values:cumC, pointille:true}]}),
    note:"Cumul depuis le début de la période. Cible de la période : "+ent(cibAn*P.partR)+" FCFA, part de la cible annuelle ("+ent(cibAn)+" FCFA"+(Pl.existe?"":", valeur d'exemple")+") répartie sur les mois gérés par le CADE (à partir de "+MOISN[m1-1].toLowerCase()+")."});
  var part=P.part, partR=P.partR, tx=function(r,c){ return pct(r,c); };
  out.push({titre:"Objectifs financiers · taux de réalisation", src:grTaux({lignes:[
    {lib:"Cartes d'adhésion", t:tx(K.cartes, Pl.objCartes*partR)}, {lib:"Plateforme électronique", t:tx(K.pe, Pl.objPE*partR)},
    {lib:"Prestations du CADE", t:tx(K.presta, Pl.objPresta*partR)}, {lib:"Total des recettes du CADE", t:tx(K.cartes+K.pe+K.presta, cibAn*partR)},
    {lib:"Financements obtenus", t:tx(K.financ, Pl.financements*part)}]}), note:"Cibles de la période : recettes au prorata des mois gérés par le CADE, financements au prorata des mois de l'année."});
  var axN=AXES.map(function(a){ return K.R.filter(function(r){ return r.axe===a.code; }).length; });
  if(axN.some(function(v){ return v>0; })) out.push({titre:"Activités réalisées par axe de la fiche de poste", src:grBarres({labels:AXES.map(function(a){ return a.code; }), totaux:true, empile:true,
    series:[{name:"Activités enregistrées", color:GC.brand, values:axN}]}), note:AXES.map(function(a){ return a.code+" : "+a.lib; }).join(" · ")});
  out.push({titre:"Indicateurs de la fiche de poste · taux de réalisation", src:grTaux({lignes:INDIC.map(function(i){ var c=Math.round(Pl.cibles[i.id]*part*10)/10; return {lib:i.id+" "+i.lib, t:c?pct(K.ind[i.id],c):null}; })})});
  return out;
}
function vGraphiques(K, P, Pl){
  var G=graphiquesCade(K, P, Pl); if(!G.length) return "";
  return '<section class="card"><div class="row between"><h2>Graphiques · '+esc(P.label)+'</h2><span class="small muted">Repris dans le rapport '+typeRapport(C.per.type)+' (PDF et Word)</span></div><div class="grid g2">'+
    G.map(function(g){ return '<figure style="margin:0"><img src="'+g.src.png+'" alt="'+esc(g.titre)+'" style="width:100%;height:auto;border:1px solid var(--line);border-radius:8px;background:#fff"><figcaption class="small muted">'+esc(g.titre)+(g.note?' · '+esc(g.note):'')+'</figcaption></figure>'; }).join("")+'</div></section>';
}

/* ================= Rapport CADE (PDF, Word, Excel) · version 1.5 ================= */
function rmode(){ return C.rmode || (C.per && C.per.type==="annee" ? "synthese" : "complet"); }
function barreExport(lib){
  /* Version 1.11.1 : choix du contenu — synthèse (chiffres clés, graphiques, indicateurs, équipe) ou complet (avec les listes détaillées en annexe) */
  var mo=rmode();
  return '<div class="row noexport" style="justify-content:flex-end"><span class="small muted">'+esc(lib)+'</span>'+
    '<label class="small">Contenu <select id="c_rmode" style="width:auto"><option value="synthese"'+(mo==="synthese"?" selected":"")+'>Synthèse (sans les listes détaillées)</option><option value="complet"'+(mo==="complet"?" selected":"")+'>Complet (avec annexes)</option></select></label><label class="small">Synthèse visuelle <select id="c_rvis" style="width:auto">'+[["toutes","Inclure (toute la période)"],["ecran","Inclure la vue affichée, avec ses filtres"],["non","Ne pas inclure"]].map(function(o){ return '<option value="'+o[0]+'"'+((C.rvis||"toutes")===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label><label class="small"><input type="checkbox" id="c_rgarde"'+(C.sansGarde?"":" checked")+'> Page de garde</label><button class="btn sm primary" data-act="c_rpdf">PDF</button><button class="btn sm" data-act="c_rdoc">Word</button><button class="btn sm" data-act="c_rxls">Excel</button></div>';
}
function donneesCade(){
  var per=C.per, K=calc(per), P=K.P, Pl=plan(per.annee), part=P.part, partR=P.partR, T=APP().TACHES, M=contacts(), E=APP().ENT;
  var inP=function(d){ d=String(d||"").slice(0,10); return d && d>=P.debut && d<=P.fin; };
  var fin=[["Recettes des cartes d'adhésion", K.cartes, Pl.objCartes*partR],["Recettes de la Plateforme électronique (PE)", K.pe, Pl.objPE*partR],["Recettes des prestations du CADE", K.presta, Pl.objPresta*partR],
    ["Total des recettes propres", K.cartes+K.pe+K.presta, (Pl.objCartes+Pl.objPE+Pl.objPresta)*partR],["Financements obtenus par les entreprises", K.financ, Pl.financements*part]]
    .map(function(x){ var t=pct(x[1],x[2]); return [x[0], ent(x[1]), ent(x[2]), t==null?"—":t+" %"]; });
  var ind=INDIC.map(function(i){ var r=K.ind[i.id], c=Math.round(Pl.cibles[i.id]*part*10)/10, t=pct(r,c); return [i.axe, i.lib+(i.src!=="real"?" (auto)":""), ent(r), nf(c), t==null?"—":t+" %"]; });
  var gens=APP().conseillers().concat(APP().MEMBRES.filter(function(m){ return m.actif && (m.role==="accueil" || m.role==="pe"); }));
  var eq=gens.map(function(g){ var em=g.email, to=T.filter(function(t){ return t.assigneA===em && t.statut!=="Fait" && t.statut!=="Annulée"; });
    var ra=K.R.filter(function(r){ return r.auteur===em; }), enc=ra.reduce(function(s2,r){ return s2+num(r.montant); },0)+somme(valides(ADH.concat(PE)).filter(function(x){ return x.auteur===em && inP(x.date); }));
    var es=E.filter(function(e){ return e.conseiller===em; }), froid=es.filter(function(e){ var j=sansContact(e,M); return e.pdiValide && (j==null || j>60); }).length;
    return [APP().membreNom(em), String(to.length), String(to.filter(APP().enRetard).length), String(T.filter(function(t){ return t.assigneA===em && t.statut==="Fait" && inP(t.dateFait); }).length), String(ra.length), ent(enc), String(es.length), String(froid)]; });
  var parAxe=AXES.map(function(a){ var L=K.R.filter(function(r){ return r.axe===a.code; }); return [a.code, a.lib, String(L.length), ent(L.reduce(function(s2,r){ return s2+num(r.montant); },0))]; });
  var jr=K.R.slice().sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(r){ return [fd(r.date), r.axe, r.type, r.entrepriseNom||"", r.participants!=null?String(r.participants):"", r.montant?ent(r.montant):"", APP().membreNom(r.auteur)]; });
  var ca=ADH.filter(function(x){ return inP(x.date); }).sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(x){ return [fd(x.date), x.entrepriseNom, x.categorieLib||x.categorie, x.nature, ent(num(x.montant)), x.statut]; });
  var rel=aRelancer().map(function(x){ return [fd(x.echeance), x.entrepriseNom, x.matricule||"", x.categorieLib||x.categorie]; });
  var VP=valides(PE).filter(function(x){ return inP(x.date); });
  var peP=Pl.pe.concat([PE_AUTRE]).map(function(c){ var L=VP.filter(function(x){ return x.prestation===c.code; }), m=somme(L), mv=num(c.tarif)*num(c.cible)*partR, t=pct(m,mv);
    return (c.code==="AUTRE" && !L.length) ? null : [c.lib, String(L.reduce(function(s,x){ return s+(num(x.quantite)||1); },0)), ent(m), mv?ent(mv):"—", t==null?"—":t+" %"]; }).filter(Boolean);
  var pe=PE.filter(function(x){ return inP(x.date); }).sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(x){ return [fd(x.date), x.entrepriseNom, x.prestationLib||x.prestation, String(num(x.quantite)||1), ent(num(x.montant)), x.statutCommande||"", x.statut]; });
  var Dm=recettesMoisData(Number(String(P.debut).slice(0,4))), rm=Dm.mo.filter(function(r){ var k=String(P.debut).slice(0,4)+"-"+String(r.m).padStart(2,"0"); return r.t && k>=String(P.debut).slice(0,7) && k<=String(P.fin).slice(0,7); })
    .map(function(r){ return [MOISN[r.m-1], ent(r.adh), ent(r.ren), ent(r.pe), ent(r.pr), ent(r.t)]; });
  if(rm.length>1) rm.push(["Total de la période", ent(sommeRm(Dm,P,"adh")), ent(sommeRm(Dm,P,"ren")), ent(sommeRm(Dm,P,"pe")), ent(sommeRm(Dm,P,"pr")), ent(sommeRm(Dm,P,"t"))]);
  var ytd=cumulAnnuel(P, Pl);
  var arec=K.aRecevoir.map(function(l){ return [fd(l.date), l.client||"", l.pres||l.cat||"", ent(num(l.montant))]; });
  var prog=progParAxe(inPer(P)).map(function(x){ return [x.a.code+" · "+x.a.lib, String(x.c.total), String(x.c.real), String(x.c.rep), String(x.c.ann), x.c.taux==null?"—":x.c.taux+" %"]; });
  var pc=progCompte(progPeriode(inPer(P))), inc=inclusionReal(K.R);
  return {P:P, Pl:Pl, K:K, fin:fin, ind:ind, eq:eq, parAxe:parAxe, jr:jr, ca:ca, rel:rel, peP:peP, pe:pe, rm:rm, ytd:ytd, adh:adhPeriode(P, Pl), arec:arec, G:graphiquesCade(K, P, Pl), V:vRapport27(K, P, Pl), prog:prog, pc:pc, inc:inc};
}
function tab(head, rows){ return '<table><thead><tr>'+head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")+'</tr></thead><tbody>'+(rows.length?rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+esc(c)+'</td>'; }).join("")+'</tr>'; }).join(""):'<tr><td colspan="'+head.length+'">Aucune donnée sur la période.</td></tr>')+'</tbody></table>'; }
function rapportCadeHTML(D){
  var P=D.P, K=D.K;
  var h='<h1>Rapport '+typeRapport(C.per.type)+' d\'activités du CADE'+(rmode()==="synthese"?' (synthèse)':'')+' · '+esc(P.label)+'</h1><p>Du '+fd(P.debut)+' au '+fd(P.fin)+' · établi le '+fd(TODAY)+' par '+esc(APP().membreNom(ME().email))+'.</p>';
  h+='<p>Sur la période, l\'équipe a enregistré '+K.R.length+' activité(s) ; la caisse du CADE a encaissé '+K.cartesEnc.length+' carte(s) d\'adhésion ('+K.cartesNb+' adhérent(s) dans la base) et la Plateforme électronique '+K.peNb+' recette(s) ; les recettes propres (cartes, PE et prestations) atteignent '+ent(K.cartes+K.pe+K.presta)+' FCFA et les financements obtenus par les entreprises '+ent(K.financ)+' FCFA.</p>';
  if(!D.Pl.existe) h+='<p class="small">Les cibles sont des valeurs d\'exemple : le plan annuel '+C.per.annee+' n\'est pas encore enregistré.</p>';
  var totR=K.cartes+K.pe+K.presta;
  h+='<h2>Total des recettes du CADE</h2><p>Recettes encaissées par le CADE sur la période : '+ent(totR)+' FCFA (cartes d\'adhésion '+ent(K.cartes)+', Plateforme électronique '+ent(K.pe)+', prestations '+ent(K.presta)+').'+
    (D.arec.length?' Montants à recevoir, non comptés : '+ent(K.aRecevoir.reduce(function(s,l){ return s+num(l.montant); },0))+' FCFA.':'')+'</p>';
  if(D.ytd) h+='<p class="small"><b>Rappel, cumul de l\'année :</b> '+esc(D.ytd.texte)+'</p>';
  h+=adhRapportHTML(D.adh, P);
  h+='<h2>Objectifs financiers</h2>'+tab(["Objectif","Réalisé (FCFA)","Cible de la période (FCFA)","Taux"], D.fin);
  if(D.rm.length) h+='<h2>Recettes encaissées par mois</h2>'+tab(["Mois","Adhésions","Renouvellements","Plateforme électronique","Prestations","Total (FCFA)"], D.rm);
  if(D.arec.length) h+='<h2>Montants à recevoir (non comptés dans les recettes)</h2>'+tab(["Date","Client","Prestation","Montant (FCFA)"], D.arec);
  if(D.prog.length) h+='<h2>Exécution de la programmation</h2><p>'+D.pc.total+' activité(s) programmée(s), dont '+D.pc.real+' réalisée(s) : taux d\'exécution de '+(D.pc.taux==null?"—":D.pc.taux+" %")+' (hors activités annulées).</p>'+tab(["Axe","Programmées","Réalisées","Reportées","Annulées","Taux"], D.prog);
  if(D.inc.act) h+='<h2>Participants des formations et sessions</h2>'+tab(["Sessions","Participants","Femmes","Personnes handicapées","Migrants de retour (FMRRK)"], [[String(D.inc.act), String(D.inc.p), String(D.inc.f), String(D.inc.h), String(D.inc.m)]]);
  D.V.forEach(function(g){ h+='<h2>'+esc(g.titre)+'</h2><img data-chart="1" src="'+g.src.png+'" data-jpg="'+g.src.jpg+'">'+(g.note?'<p class="small">'+esc(g.note)+'</p>':''); });
  if(D.G.length){ h+='<h2>Graphiques</h2>'; D.G.forEach(function(g){ h+='<h3>'+esc(g.titre)+'</h3><img data-chart="1" src="'+g.src.png+'" data-jpg="'+g.src.jpg+'">'+(g.note?'<p class="small">'+esc(g.note)+'</p>':''); }); }
  h+='<h2>Prévu et réalisé par axe de la fiche de poste</h2>'+tab(["Axe","Indicateur","Réalisé","Cible","Taux"], D.ind);
  h+='<p class="small">« (auto) » : compté depuis les diagnostics, PDI et visites enregistrés dans Yokkute.</p>';
  h+='<h2>Activités et recettes par axe</h2>'+tab(["Axe","Libellé","Activités","Encaissé (FCFA)"], D.parAxe);
  h+='<h2>Charge et résultats de l\'équipe</h2>'+tab(["Membre","Tâches ouvertes","En retard","Terminées","Activités saisies","Encaissé (FCFA)","Entreprises","Sans contact > 60 j"], D.eq);
  var syn=(rmode()==="synthese");
  if(syn){ h+='<h2>Plateforme électronique (PE) : résultats par prestation</h2>'+tab(["Prestation","Commandes","Encaissé (FCFA)","Cible de la période (FCFA)","Taux"], D.peP);
    h+='<p class="small">Rapport de synthèse : les listes détaillées (liste des adhésions, cartes à relancer, recettes PE, journal des activités) figurent dans le rapport complet (choisir « Contenu : Complet »).</p>'; return h; }
  h+='<h2>Annexe · Liste des adhésions de la période ('+D.adh.tot+')</h2><p>'+D.adh.tot+' adhésion(s) : '+D.adh.nouv+' nouvelle(s), '+D.adh.ren+' renouvellement(s)'+(D.adh.grat?', dont '+esc(progPhrase(D.adh.grat, D.adh.prog)):'')+'.</p>'+
    tab(ADH_COLS, adhListeRows(D.adh.V));
  if(D.adh.An.length) h+='<h3>Adhésions annulées sur la période ('+D.adh.An.length+', non comptées)</h3>'+tab(ADH_COLS, adhListeRows(D.adh.An));
  h+='<h2>Cartes à relancer</h2>'+tab(["Échéance","Entreprise","Matricule","Catégorie"], D.rel);
  h+='<h2>Plateforme électronique (PE) : résultats par prestation</h2>'+tab(["Prestation","Commandes","Encaissé (FCFA)","Cible de la période (FCFA)","Taux"], D.peP);
  h+='<h2>Recettes PE de la période</h2>'+tab(["Date","Client","Prestation","Qté","Montant (FCFA)","Commande","Statut"], D.pe);
  h+='<h2>Journal des activités de la période</h2>'+tab(["Date","Axe","Type d\'action","Entreprise","Participants","Encaissé","Saisi par"], D.jr);
  return h;
}
function exportCade(kind){
  var syn=(rmode()==="synthese"), D=donneesCade(), o={title:"Rapport "+typeRapport(C.per.type)+" d'activités du CADE"+(syn?" (synthèse)":"")+" · "+D.P.label, file:"Rapport_"+typeRapport(C.per.type)+(syn?"_synthese":"")+"_CADE_"+D.P.debut.slice(0,7), org:APP().CFG.nomStructure+" · "+APP().CFG.nomApplication, pied:APP().CFG.nomStructure+" · Activités CADE · "+D.P.label};
  if(!C.sansGarde) o.garde={k:"Rapport "+typeRapport(C.per.type), titre:"Activités du CADE", lignes:[syn?"Synthèse":"Rapport complet, avec annexes","Du "+fd(D.P.debut)+" au "+fd(D.P.fin),D.P.label], pied:["Établi par : "+APP().signLigne(ME().email),"Date : "+fd(TODAY)]};
  if(kind==="xls"){
    if(!window.XLSX){ toast("Export Excel indisponible sur cet appareil."); return; }
    var wb=XLSX.utils.book_new();
    function f(nom, head, rows){ XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head].concat(rows)), nom); }
    if(o.garde) f("Page de garde", [window.YKE.ORG], [["Centre d'Assistance et de Développement des Entreprises (CADE)"],[],[o.garde.k+" · "+o.garde.titre]].concat(o.garde.lignes.slice().reverse().map(function(l){ return [l]; }),[[]],o.garde.pied.map(function(l){ return [l]; })));
    f("Objectifs", ["Objectif","Réalisé (FCFA)","Cible période (FCFA)","Taux"], D.fin);
    f("Recettes par mois", ["Mois","Adhésions","Renouvellements","Plateforme électronique","Prestations","Total (FCFA)"], D.rm.concat(D.ytd?[[],["Rappel, cumul de l'année", D.ytd.texte]]:[]));
    if(D.prog.length) f("Programmation", ["Axe","Programmées","Réalisées","Reportées","Annulées","Taux"], D.prog);
    if(D.inc.act) f("Inclusion", ["Sessions","Participants","Femmes","Personnes handicapées","Migrants de retour"], [[D.inc.act, D.inc.p, D.inc.f, D.inc.h, D.inc.m]]);
    if(D.arec.length) f("A recevoir", ["Date","Client","Prestation","Montant (FCFA)"], D.arec);
    f("Par indicateur", ["Axe","Indicateur","Réalisé","Cible","Taux"], D.ind);
    f("Par axe", ["Axe","Libellé","Activités","Encaissé (FCFA)"], D.parAxe);
    f("Equipe", ["Membre","Tâches ouvertes","En retard","Terminées","Activités saisies","Encaissé (FCFA)","Entreprises","Sans contact > 60 j"], D.eq);
    f("PE par prestation", ["Prestation","Commandes","Encaissé (FCFA)","Cible période (FCFA)","Taux"], D.peP);
    f("Adhesions", ["Adhésions · "+D.P.label, "Nombre"], adhChiffres(D.adh).concat([[],["Catégorie","Nouvelles","Renouvellements","Total","Visées","Taux"]], adhCatRows(D.adh), D.adh.mois.length?[[],["Mois","Nouvelles","Renouvellements","Total"]].concat(adhMoisRows(D.adh)):[]));
    if(!syn){ f("Liste adhesions", ADH_COLS, adhListeRows(D.adh.V).concat(D.adh.An.length?[[],["Annulées (non comptées)"]].concat(adhListeRows(D.adh.An)):[]));
      f("A relancer", ["Échéance","Entreprise","Matricule","Catégorie"], D.rel);
      f("Recettes PE", ["Date","Client","Prestation","Qté","Montant (FCFA)","Commande","Statut"], D.pe);
      f("Journal", ["Date","Axe","Type d'action","Entreprise","Participants","Encaissé","Saisi par"], D.jr); }
    XLSX.writeFile(wb, o.file+".xlsx"); toast("Rapport Excel téléchargé."); return;
  }
  var html=rapportCadeHTML(D);
  if(kind==="pdf") window.YKE.pdf(html, o); else window.YKE.word(html, o);
  toast(kind==="pdf"?"Rapport PDF téléchargé.":"Rapport Word téléchargé.");
}
function caisseExport(kind){
  var k=C._caisse; if(!k) return;
  var h='<h1>Arrêté de caisse du '+fd(C.caisse.date)+'</h1><p>'+(k.tous?"Toute l'équipe":"Encaissements de "+esc(APP().membreNom(ME().email)))+' · édité le '+fd(TODAY)+'</p>'+
    tab(["Heure","Nature","Entreprise","Mode","Reçu","Montant (FCFA)","Par"], k.L.map(function(x){ return [heure(x.h), x.nat, x.ent||"", x.mode||"", x.recu||"", ent(x.mt), APP().membreNom(x.a)]; }).concat([["","Total","","","",ent(k.tot),""]]))+
    '<h2>Par mode de paiement</h2>'+tab(["Mode","Montant (FCFA)"], Object.keys(k.parMode).map(function(m){ return [m, ent(k.parMode[m])]; }))+
    '<p>Établi par : ............................ · Vérifié par : ............................ · Visa du responsable : ............................</p>';
  var o={title:"Arrêté de caisse du "+fd(C.caisse.date), file:"Arrete_caisse_"+C.caisse.date, org:APP().CFG.nomStructure+" · "+APP().CFG.nomApplication, pied:APP().CFG.nomStructure+" · Arrêté de caisse"};
  if(kind==="pdf") window.YKE.pdf(h, o); else window.YKE.word(h, o);
}

function inPer(P){ return function(d){ d=String(d||"").slice(0,10); return !!d && d>=P.debut && d<=P.fin; }; }
/* ================= Recettes prestations CADE · version 1.13.1 =================
   Onglet à côté de « Recettes PE » : business plans, agréments locaux et dossiers d'agrément FRA (et autres prestations payantes),
   qu'ils viennent du journal des recettes importé ou d'une saisie dans l'application. Trois boutons ouvrent la saisie pré-remplie. */
var PRS_OPT=[{ty:"Business plan", lib:"Business plan (BP)", court:"BP", desc:"Plans d'affaires et dossiers de financement rédigés pour les promoteurs."},
  {ty:"Agrément local", lib:"Agrément local", court:"Agrément local", desc:"Dossiers d'agrément auprès des services techniques locaux."},
  {ty:"Dossier d'agrément FRA", lib:"Dossier d'agrément FRA", court:"FRA", desc:"Autorisations FRA (fabrication et vente de produits alimentaires)."}];
function prestaRecettes(y){
  var dansY=function(d){ return String(d||"").slice(0,4)===String(y); }, L=[];
  REAL.forEach(function(r){ if(num(r.montant)>0 && r.statut!=="Annulée" && dansY(r.date)) L.push({date:r.date, client:r.entrepriseNom||"", type:r.type||"Autre prestation", nb:1, montant:num(r.montant), paye:true, src:"Saisie dans l'application", par:r.auteur||"", obs:r.obs||""}); });
  prestaImportees().forEach(function(l){ if(dansY(l.date)) L.push({date:l.date, client:l.client||"", type:prestaTypeDe(l.pres), nb:num(l.quantite)||1, montant:num(l.montant), paye:l.paye!==false, src:"Journal des recettes", par:"", obs:l.libelle||""}); });
  L.forEach(function(x){ x.compte=x.paye && encaisseDate(x.date); x.groupe=PRS_OPT.some(function(o){ return o.ty===x.type; })?x.type:"Autres prestations"; });
  return L.sort(function(a,b){ return a.date<b.date?1:-1; });
}
function vPrestaRecettes(){
  var y=C.per.annee, Pl=plan(y), L=prestaRecettes(y), F=C.prsF||"", ed=isConsLike();
  var enc=function(A){ return A.filter(function(x){ return x.compte; }).reduce(function(s,x){ return s+x.montant; },0); };
  var arec=L.filter(function(x){ return !x.paye; }), tot=enc(L), cib=Pl.objPresta;
  var h='<section class="card"><div class="row between"><h2>Recettes des prestations du CADE · '+y+'</h2><select id="c_prsyear" style="width:auto">'+yearOpts(y)+'</select></div>'+
    '<p class="small muted">Prestations payantes réalisées par le CADE : business plans, agréments locaux et dossiers FRA. Elles alimentent l\'objectif « Prestations du CADE » et le total des recettes. Les montants « À recevoir » ne comptent qu\'une fois encaissés.</p>'+
    '<div class="grid g3">'+PRS_OPT.map(function(o){ var A=L.filter(function(x){ return x.groupe===o.ty; }), m=enc(A), ar=A.filter(function(x){ return !x.paye; }).reduce(function(s,x){ return s+x.montant; },0);
      return '<div class="card" style="gap:6px;border-top:4px solid var(--accent)"><b style="font-size:1.05rem">'+esc(o.lib)+'</b><span class="small muted">'+esc(o.desc)+'</span>'+
        '<div><b class="num" style="font-size:1.6rem">'+ent(m)+'</b> <span class="small muted">FCFA encaissés</span></div><span class="small">'+A.reduce(function(s,x){ return s+x.nb; },0)+' dossier(s)'+(ar?' · <span style="color:var(--warn)">'+ent(ar)+' à recevoir</span>':'')+'</span>'+
        (ed?'<button class="btn primary" data-act="c_qpresta2" data-ty="'+esc(o.ty)+'">+ Enregistrer '+(o.court==="BP"?"un BP":o.court==="FRA"?"un dossier FRA":"un agrément local")+'</button>':'')+'</div>'; }).join("")+'</div>'+
    '<div class="grid g3" style="margin-top:10px">'+
      '<div class="card kpi"><span class="v num">'+ent(tot)+'</span><span class="l">FCFA encaissés sur '+ent(cib)+' visés ('+(pct(tot,cib)==null?"—":pct(tot,cib)+" %")+')</span>'+barre(pct(tot,cib))+'</div>'+
      kpiC(L.reduce(function(s,x){ return s+x.nb; },0), "dossier(s) de prestation enregistré(s) en "+y)+kpiC(ent(arec.reduce(function(s,x){ return s+x.montant; },0)), "FCFA à recevoir ("+arec.length+" dossier(s), non comptés)")+'</div></section>';
  var V=L.filter(function(x){ return !F || x.groupe===F; });
  h+='<section class="card"><div class="row between"><h2>Détail des prestations</h2><div class="row"><label class="small">Afficher <select id="c_prsf" style="width:auto"><option value="">Toutes</option>'+
    PRS_OPT.map(function(o){ return '<option value="'+esc(o.ty)+'"'+(F===o.ty?" selected":"")+'>'+esc(o.lib)+'</option>'; }).join("")+'<option value="Autres prestations"'+(F==="Autres prestations"?" selected":"")+'>Autres prestations</option></select></label>'+
    '<button class="btn sm ghost" data-act="c_prsxls">Excel</button></div></div>';
  if(!V.length) return h+'<p class="empty">Aucune prestation enregistrée'+(F?' dans ce filtre':'')+' pour '+y+'.</p></section>';
  h+='<div class="tablewrap"><table><thead><tr><th>Date</th><th>Client</th><th>Prestation</th><th class="num">Montant</th><th>Paiement</th><th class="hide-sm">Source</th></tr></thead><tbody>'+
    V.map(function(x){ return '<tr><td>'+fd(x.date)+'</td><td><b>'+esc(x.client||"—")+'</b>'+(x.obs?'<div class="small muted">'+esc(x.obs)+'</div>':'')+'</td><td>'+esc(x.type)+(x.nb>1?' <span class="small muted">× '+x.nb+'</span>':'')+'</td><td class="num"><b>'+ent(x.montant)+'</b></td>'+
      '<td>'+(x.paye?(x.compte?'<span class="ok">Encaissé</span>':'<span class="small muted">Encaissé avant le '+fd(debutFin(x.date))+' (hors recettes CADE)</span>'):'<span style="color:var(--warn)">À recevoir</span>')+'</td>'+
      '<td class="hide-sm small muted">'+esc(x.src)+(x.par?' · '+esc(APP().membreNom(x.par)):'')+'</td></tr>'; }).join("")+
    '<tr><td colspan="3"><b>Total affiché</b></td><td class="num"><b>'+ent(V.reduce(function(s,x){ return s+x.montant; },0))+'</b></td><td colspan="2" class="small muted">dont encaissé : '+ent(enc(V))+' FCFA</td></tr></tbody></table></div>';
  return h+'<p class="small muted">Pour une prestation notée dans le journal des recettes, la correction se fait dans le journal Excel puis par un nouvel import ; une prestation saisie ici se corrige dans le journal des activités.</p></section>';
}
function prestaExport(){
  if(!window.XLSX){ toast("Export Excel indisponible sur cet appareil."); return; }
  var y=C.per.annee, L=prestaRecettes(y), wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Date","Client","Prestation","Nombre","Montant (FCFA)","Paiement","Compté dans les recettes","Source","Détail"]].concat(L.map(function(x){ return [fd(x.date), x.client, x.type, x.nb, x.montant, x.paye?"Encaissé":"À recevoir", x.compte?"Oui":"Non", x.src, x.obs]; }))), "Prestations "+y);
  XLSX.writeFile(wb, "Recettes_prestations_CADE_"+y+".xlsx"); toast("Recettes des prestations (Excel) téléchargées.");
}

/* ================= Programmation mensuelle (plan d'action) et calendrier des sessions · version 1.13 =================
   Collection « programme » : une activité prévue = date, heure, axe, type, intitulé, lieu, responsable, masterclass éventuelle,
   participants prévus, statut (Prévu, Réalisé, Reporté, Annulé), inscrits (sessions) avec présence et indicateurs d'inclusion.
   « Marquer réalisé » ouvre le formulaire d'activité pré-rempli ; à l'enregistrement, l'activité prévue passe à « Réalisé ». */
var PSTAT=["Prévu","Réalisé","Reporté","Annulé"], PSTAT_COUL={"Prévu":"var(--accent)","Réalisé":"var(--good)","Reporté":"var(--segB)","Annulé":"var(--muted)"};
function moisCourant(){ return C.progMois || TODAY.slice(0,7); }
function moisLib(m){ return MOISN[Number(m.slice(5,7))-1]+" "+m.slice(0,4); }
function moisDecal(m, d){ var y=Number(m.slice(0,4)), mo=Number(m.slice(5,7))-1+d; y+=Math.floor(mo/12); mo=((mo%12)+12)%12; return y+"-"+String(mo+1).padStart(2,"0"); }
function progDe(m){ return PROG.filter(function(p){ return String(p.date||"").slice(0,7)===m; }).sort(function(a,b){ return (a.date+(a.heure||""))<(b.date+(b.heure||""))?-1:1; }); }
function progPeriode(inP){ return PROG.filter(function(p){ return inP(p.date); }); }
function estSession(p){ var t=typeOf(p.axe, p.type); return !!(t && t.p); }
function canProg(){ return isConsLike(); }
function responsables(){ var L=[{email:APP().OWNER, nom:"Propriétaire"}]; (APP().MEMBRES||[]).forEach(function(m){ if(m.actif!==false && m.email!==APP().OWNER && m.role!=="lecteur") L.push({email:m.email, nom:m.nom||m.email}); }); return L; }
function nouvelleProg(){ var m=moisCourant(), d=(TODAY.slice(0,7)===m)?TODAY:m+"-01", ax=axesSaisissables()[0].code;
  return {date:d, heure:"09:00", axe:ax, type:typesOf(ax)[0].t, titre:"", lieu:"CCIAK, Kaolack", responsable:ME().email, mc:"", prevus:"", statut:"Prévu", note:""}; }
/* Taux d'exécution à date : activités réalisées / activités dont la date est passée (ou déjà réalisées), hors annulées. Les activités à venir n'abaissent pas le taux. */
function progCompte(L){ var c={total:L.length, prevu:0, real:0, rep:0, ann:0, avenir:0, echues:0};
  L.forEach(function(p){ if(p.statut==="Réalisé") c.real++; else if(p.statut==="Reporté") c.rep++; else if(p.statut==="Annulé") c.ann++; else c.prevu++;
    if(p.statut!=="Annulé" && p.statut!=="Réalisé" && p.date>TODAY) c.avenir++; });
  c.base=c.total-c.ann-c.avenir; c.taux=c.base>0?Math.round(c.real/c.base*100):null; return c; }
function inclusionInscrits(I){ var c={n:I.length, pres:0, f:0, h:0, m:0}; I.forEach(function(i){ if(i.present){ c.pres++; if(i.femme) c.f++; if(i.handicap) c.h++; if(i.migrant) c.m++; } }); return c; }

function vProg(){
  var m=moisCourant(), L=progDe(m), K=progCompte(L), ed=canProg();
  var h='<section class="card"><div class="row between"><div class="row"><button class="btn sm ghost" data-act="c_pmois" data-d="-1">‹</button><h2 style="margin:0;min-width:170px;text-align:center">'+esc(moisLib(m))+'</h2><button class="btn sm ghost" data-act="c_pmois" data-d="1">›</button>'+
    (m!==TODAY.slice(0,7)?'<button class="btn sm ghost" data-act="c_pmois" data-d="0">Mois en cours</button>':'')+'</div>'+
    '<div class="row">'+(ed?'<button class="btn sm primary" data-act="c_pnew">+ Programmer une activité</button><button class="btn sm ghost" data-act="c_preprise" title="Copie dans ce mois les activités du mois précédent restées « Prévu » ou « Reporté »">Reprendre le non-réalisé de '+esc(moisLib(moisDecal(m,-1)).toLowerCase())+'</button>':'')+
    '<span class="small muted">Plan du mois</span><button class="btn sm" data-act="c_pexp" data-k="pdf">PDF</button><button class="btn sm ghost" data-act="c_pexp" data-k="doc">Word</button><button class="btn sm ghost" data-act="c_pexp" data-k="xls">Excel</button></div></div>';
  h+='<div class="grid g4" style="margin-top:10px">'+kpiC(K.total,"activité(s) programmée(s)")+kpiC(K.real,"réalisée(s)")+kpiC(K.avenir+" · "+K.rep+" · "+K.ann,"à venir · reportée(s) · annulée(s)")+
    '<div class="card kpi"><span class="v num" style="color:'+couleur(K.taux)+'">'+(K.taux==null?"—":K.taux+" %")+'</span><span class="l">taux d\'exécution à date (activités échues, hors annulées)</span>'+barre(K.taux)+'</div></div></section>';
  if(C.progForm) h+=vProgForm();
  h+=vCalendrier(m, L);
  /* liste par axe */
  h+='<section class="card"><h2>Activités du mois par axe</h2>';
  if(!L.length) h+='<p class="empty">Aucune activité programmée pour '+esc(moisLib(m).toLowerCase())+'.'+(ed?' Cliquez sur « + Programmer une activité ».':'')+'</p>';
  AXES.forEach(function(a){ var LA=L.filter(function(p){ return p.axe===a.code; }); if(!LA.length) return;
    h+='<h3 style="margin:10px 0 4px">'+a.code+' · '+esc(a.lib)+' <span class="small muted">('+LA.length+')</span></h3><div class="tablewrap"><table><thead><tr><th>Date</th><th>Activité</th><th class="hide-sm">Lieu</th><th class="hide-sm">Responsable</th><th>Statut</th><th></th></tr></thead><tbody>';
    LA.forEach(function(p){ h+=ligneProg(p, ed); if(C.progOuvert===p.id) h+='<tr><td colspan="6">'+vSession(p, ed)+'</td></tr>'; });
    h+='</tbody></table></div>'; });
  return h+'</section>';
}
function ligneProg(p, ed){
  var ses=estSession(p), I=p.inscrits||[], c=inclusionInscrits(I), late=p.statut==="Prévu" && p.date<TODAY;
  return '<tr><td><b class="'+(late?"ko":"")+'">'+fd(p.date)+'</b><div class="small muted">'+esc(p.heure||"")+'</div></td>'+
    '<td><b>'+esc(p.titre||p.type)+'</b><div class="small muted">'+esc(p.type)+(p.mc?' · '+esc(p.mc):'')+(ses?' · '+I.length+' inscrit(s)'+(c.pres?', '+c.pres+' présent(s)':'')+(p.prevus?' / '+p.prevus+' prévus':''):'')+(p.reporteDe?' · reporté du '+fd(p.reporteDe):'')+'</div></td>'+
    '<td class="hide-sm">'+esc(p.lieu||"")+'</td><td class="hide-sm small">'+esc(APP().membreNom(p.responsable))+'</td>'+
    '<td><span class="tag" style="background:transparent;border:1px solid '+PSTAT_COUL[p.statut]+';color:'+PSTAT_COUL[p.statut]+'">'+esc(p.statut)+'</span>'+(late?'<div class="small ko">date passée</div>':'')+'</td>'+
    '<td><div class="row" style="gap:4px;justify-content:flex-end">'+
      (ses?'<button class="btn sm ghost" data-act="c_pvoir" data-id="'+esc(p.id)+'">'+(C.progOuvert===p.id?"Fermer":"Inscriptions et présences")+'</button>':'')+
      (ed && p.statut!=="Réalisé"?'<button class="btn sm primary" data-act="c_preal" data-id="'+esc(p.id)+'">Marquer réalisé</button>':'')+
      (ed && p.statut!=="Réalisé"?'<button class="btn sm ghost" data-act="c_pedit" data-id="'+esc(p.id)+'">Modifier</button><button class="btn sm ghost" data-act="c_preport" data-id="'+esc(p.id)+'">Reporter</button>':'')+
      (ed && p.statut==="Prévu"?'<button class="btn sm ghost danger" data-act="c_pstat" data-st="Annulé" data-id="'+esc(p.id)+'">Annuler</button>':'')+
      (ed && p.statut==="Annulé"?'<button class="btn sm ghost" data-act="c_pstat" data-st="Prévu" data-id="'+esc(p.id)+'">Rétablir</button>':'')+
      (p.statut==="Réalisé" && p.realisationId?'<span class="small ok">✓ au journal des activités</span>':'')+'</div></td></tr>';
}
function vCalendrier(m, L){
  var y=Number(m.slice(0,4)), mo=Number(m.slice(5,7)), first=new Date(y, mo-1, 1), dim=new Date(y, mo, 0).getDate(), off=(first.getDay()+6)%7;
  var J=["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"], h='<section class="card"><h2>Calendrier</h2><div class="cal">'+J.map(function(j){ return '<div class="calh">'+j+'</div>'; }).join("");
  for(var i=0;i<off;i++) h+='<div class="calc vide"></div>';
  for(var d=1; d<=dim; d++){ var ds=m+"-"+String(d).padStart(2,"0"), P=L.filter(function(p){ return p.date===ds; });
    h+='<div class="calc'+(ds===TODAY?' auj':'')+'"><span class="caln">'+d+'</span>'+P.slice(0,3).map(function(p){ return '<button class="calchip" style="border-left-color:'+PSTAT_COUL[p.statut]+(p.statut==="Annulé"?';text-decoration:line-through;opacity:.6':'')+'" data-act="'+(estSession(p)?"c_pvoir":(canProg()&&p.statut!=="Réalisé"?"c_pedit":"c_pvoir"))+'" data-id="'+esc(p.id)+'" title="'+esc((p.heure?p.heure+" · ":"")+(p.titre||p.type)+" · "+p.statut)+'">'+esc((p.heure?p.heure+" ":"")+(p.titre||p.type))+'</button>'; }).join("")+
      (P.length>3?'<span class="small muted">+'+(P.length-3)+' autre(s)</span>':'')+'</div>'; }
  return h+'</div><p class="small muted" style="margin-top:6px"><span style="color:var(--accent)">■</span> Prévu · <span style="color:var(--good)">■</span> Réalisé · <span style="color:var(--segB)">■</span> Reporté · <span style="color:var(--muted)">■</span> Annulé</p></section>';
}
function vProgForm(){
  var f=C.progForm, ty=typeOf(f.axe, f.type);
  var h='<section class="editor"><h3 class="full">'+(f.id?(f.reportDe?"Reporter l'activité":"Modifier l'activité programmée"):"Programmer une activité")+'</h3>'+
    (f.reportDe?'<p class="small full">Date initiale : <b>'+fd(f.reportDe)+'</b>. Choisissez la nouvelle date.</p>':'')+
    '<label class="f">Date<input type="date" id="cp_date" value="'+esc(f.date)+'"></label><label class="f">Heure<input type="time" id="cp_heure" value="'+esc(f.heure||"")+'"></label>'+
    '<label class="f">Axe de la fiche de poste<select id="cp_axe">'+axesSaisissables().map(function(x){ return '<option value="'+x.code+'"'+(f.axe===x.code?" selected":"")+'>'+x.code+' · '+esc(x.lib)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Type d\'action<select id="cp_type">'+typesOf(f.axe).map(function(x){ return '<option'+(f.type===x.t?" selected":"")+'>'+esc(x.t)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f full">Intitulé<input type="text" id="cp_titre" value="'+esc(f.titre)+'" placeholder="Ex. : MC1 · Tenir sa caisse — cohorte de Kahone"></label>'+
    '<label class="f">Lieu<input type="text" id="cp_lieu" value="'+esc(f.lieu)+'"></label>'+
    '<label class="f">Responsable<select id="cp_resp">'+responsables().map(function(r){ return '<option value="'+esc(r.email)+'"'+(f.responsable===r.email?" selected":"")+'>'+esc(r.nom)+'</option>'; }).join("")+'</select></label>';
  if(ty && ty.p) h+='<label class="f">Masterclass liée<select id="cp_mc"><option value="">—</option>'+Object.keys(MC).map(function(c){ return '<option value="'+c+'"'+(f.mc===c?" selected":"")+'>'+c+' · '+esc(MC[c].t)+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Participants prévus<input type="number" min="0" id="cp_prevus" value="'+esc(f.prevus)+'"></label>';
  h+='<label class="f full">Note<input type="text" id="cp_note" value="'+esc(f.note)+'" placeholder="Partenaire, matériel, budget…"></label>';
  return h+'<div class="row full"><button class="btn sm ghost" data-act="c_pcancel">Annuler</button><button class="btn sm primary" data-act="c_psave">'+(f.reportDe?"Reporter à cette date":"Enregistrer")+'</button></div></section>';
}
function vSession(p, ed){
  var I=p.inscrits||[], c=inclusionInscrits(I);
  var h='<div class="card" style="margin:4px 0"><div class="row between"><h3 style="margin:0">'+esc(p.titre||p.type)+' · '+fd(p.date)+'</h3><span class="small muted">'+I.length+' inscrit(s) · '+c.pres+' présent(s) · dont '+c.f+' femme(s), '+c.h+' personne(s) handicapée(s), '+c.m+' migrant(s) de retour</span></div>';
  if(ed && p.statut!=="Annulé") h+='<div class="row" style="margin:8px 0"><input type="text" id="c_pins" list="c_adhs" placeholder="Entreprise suivie, adhérent ou nom du participant" style="flex:1;min-width:220px" autocomplete="off">'+adhList()+'<button class="btn sm primary" data-act="c_pinsadd" data-id="'+esc(p.id)+'">Inscrire</button></div>';
  if(!I.length) h+='<p class="empty">Aucun inscrit pour l\'instant.</p>';
  else h+='<div class="tablewrap"><table><thead><tr><th>Participant</th><th class="hide-sm">Téléphone</th><th>Présent</th><th>Femme</th><th>Handicap</th><th>Migrant de retour</th><th></th></tr></thead><tbody>'+I.map(function(i,k){
      var cb=function(f,lab){ return '<td><input type="checkbox" aria-label="'+lab+'" data-pcb="'+f+'" data-id="'+esc(p.id)+'" data-k="'+k+'"'+(i[f]?" checked":"")+(ed?"":" disabled")+'></td>'; };
      return '<tr><td><b>'+esc(i.nom)+'</b><div class="small muted">'+esc(i.mat||"")+(i.entrepriseId?" · entreprise suivie":"")+'</div></td><td class="hide-sm">'+esc(i.tel||"")+'</td>'+cb("present","Présent")+cb("femme","Femme")+cb("handicap","Personne handicapée")+cb("migrant","Migrant de retour")+
        '<td>'+(ed?'<button class="btn sm ghost" data-act="c_pinsdel" data-id="'+esc(p.id)+'" data-k="'+k+'" title="Retirer l\'inscription">×</button>':'')+'</td></tr>'; }).join("")+'</tbody></table></div>';
  return h+'<div class="row" style="margin-top:8px"><button class="btn sm ghost" data-act="c_ppres" data-id="'+esc(p.id)+'">Fiche de présence (PDF)</button><span class="small muted">À imprimer et faire signer le jour de la session (fiche 1 du kit de mise en œuvre des PDI).</span></div></div>';
}
function progSave(p){ p.majLe=new Date().toISOString(); p.majPar=ME().email; var d=JSON.parse(JSON.stringify(p)); delete d._id; if(p.id) DB.save("programme", p.id, d); else return DB.add("programme", d); return p.id; }
function progById(id){ return PROG.filter(function(p){ return p.id===id; })[0]; }
function progExport(kind){
  var m=moisCourant(), L=progDe(m), K=progCompte(L), titre="Programmation mensuelle des activités du CADE · "+moisLib(m), file="Programmation_CADE_"+m;
  var rows=L.map(function(p){ var c=inclusionInscrits(p.inscrits||[]); return [fd(p.date)+(p.heure?" "+p.heure:""), p.axe, p.titre||p.type, p.type+(p.mc?" ("+p.mc+")":""), p.lieu||"", APP().membreNom(p.responsable), p.prevus||"", estSession(p)?String((p.inscrits||[]).length)+" / "+c.pres:"", p.statut]; });
  var head=["Date","Axe","Activité","Type","Lieu","Responsable","Prévus","Inscrits / présents","Statut"];
  if(kind==="xls"){ if(!window.XLSX){ toast("Export Excel indisponible sur cet appareil."); return; } var wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head].concat(rows)), "Programmation"); XLSX.writeFile(wb, file+".xlsx"); toast("Plan du mois (Excel) téléchargé."); return; }
  var html='<h1>'+esc(titre)+'</h1><p>'+K.total+' activité(s) programmée(s) : '+K.real+' réalisée(s), '+K.prevu+' prévue(s), '+K.rep+' reportée(s), '+K.ann+' annulée(s). Taux d\'exécution : '+(K.taux==null?"—":K.taux+" %")+'.</p>';
  AXES.forEach(function(a){ var R=rows.filter(function(r){ return r[1]===a.code; }); if(R.length) html+='<h2>'+a.code+' · '+esc(a.lib)+'</h2>'+tab(["Date","Activité","Type","Lieu","Responsable","Prévus","Inscrits / présents","Statut"], R.map(function(r){ return [r[0],r[2],r[3],r[4],r[5],r[6],r[7],r[8]]; })); });
  var o={title:titre, file:file, org:APP().CFG.nomStructure+" · "+APP().CFG.nom};
  if(kind==="pdf") window.YKE.pdf(html, o); else window.YKE.word(html, o); toast("Plan du mois téléchargé.");
}
function fichePresence(p){
  var I=p.inscrits||[], rows=I.map(function(i,k){ return [String(k+1), i.nom, i.mat||"", i.tel||"", "", ""]; });
  for(var k=I.length; k<Math.max(20, I.length+5); k++) rows.push([String(k+1),"","","","",""]);
  var html='<h1>Fiche de présence</h1><p><b>'+esc(p.titre||p.type)+'</b>'+(p.mc?' ('+esc(p.mc)+' · '+esc(MC[p.mc]?MC[p.mc].t:"")+')':'')+'</p><p>Date : '+fd(p.date)+(p.heure?' · '+esc(p.heure):'')+' · Lieu : '+esc(p.lieu||"")+' · Responsable : '+esc(APP().membreNom(p.responsable))+'</p>'+
    tab(["N°","Nom et prénom / entreprise","Matricule CCIAK","Téléphone","F / H","Signature"], rows)+'<p>Nombre de présents : ……… dont femmes : ……… personnes handicapées : ……… migrants de retour : ………</p><p>Signature du formateur : ………………………</p>';
  window.YKE.pdf(html, {title:"Fiche de présence · "+(p.titre||p.type), file:"Presence_"+p.date+"_"+String(p.titre||p.type).replace(/[^A-Za-z0-9]+/g,"_").slice(0,40), org:APP().CFG.nomStructure+" · "+APP().CFG.nom});
  toast("Fiche de présence téléchargée.");
}
/* Bloc « Exécution de la programmation » pour le tableau de bord et les rapports */
function progParAxe(inP){ var L=progPeriode(inP); return AXES.map(function(a){ var c=progCompte(L.filter(function(p){ return p.axe===a.code; })); return {a:a, c:c}; }).filter(function(x){ return x.c.total; }); }
function vProgTableau(K){
  var L=progPeriode(inPer(K.P)), c=progCompte(L);
  if(!c.total) return '<section class="card"><div class="row between"><h2>Exécution de la programmation</h2><button class="btn sm ghost" data-act="c_tab" data-v="prog">Ouvrir la programmation ›</button></div><p class="empty">Aucune activité programmée sur la période. La programmation mensuelle permet de suivre le taux d\'exécution du plan d\'action.</p></section>';
  var h='<section class="card"><div class="row between"><h2>Exécution de la programmation · '+esc(K.P.label)+'</h2><button class="btn sm ghost" data-act="c_tab" data-v="prog">Ouvrir la programmation ›</button></div>'+
    '<p class="small">'+c.total+' activité(s) programmée(s) : <b>'+c.real+' réalisée(s)</b>, '+c.prevu+' prévue(s), '+c.rep+' reportée(s), '+c.ann+' annulée(s). Taux d\'exécution à date : <b style="color:'+couleur(c.taux)+'">'+(c.taux==null?"—":c.taux+" %")+'</b>'+(c.avenir?' ('+c.avenir+' activité(s) encore à venir, non comptée(s))':'')+'.</p>'+barre(c.taux)+
    '<div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>Axe</th><th class="num">Programmées</th><th class="num">Réalisées</th><th class="num">Reportées</th><th class="num">Annulées</th><th class="num">Taux</th></tr></thead><tbody>'+
    progParAxe(inPer(K.P)).map(function(x){ return '<tr><td>'+x.a.code+' · '+esc(x.a.lib)+'</td><td class="num">'+x.c.total+'</td><td class="num">'+x.c.real+'</td><td class="num">'+x.c.rep+'</td><td class="num">'+x.c.ann+'</td><td class="num" style="color:'+couleur(x.c.taux)+'">'+(x.c.taux==null?"—":x.c.taux+" %")+'</td></tr>'; }).join("")+'</tbody></table></div></section>';
  return h;
}
/* Participants des formations et sessions (inclusion) sur la période, depuis le journal des activités */
function inclusionReal(R){ var c={act:0, p:0, f:0, h:0, m:0}; R.forEach(function(r){ if(r.participants==null) return; c.act++; c.p+=num(r.participants); c.f+=num(r.femmes); c.h+=num(r.handicap); c.m+=num(r.migrants); }); return c; }
function vInclusionTableau(K){
  var c=inclusionReal(K.R); if(!c.act) return "";
  var pc=function(v){ return c.p?Math.round(v/c.p*100)+" %":"—"; };
  return '<section class="card"><h2>Participants des formations et sessions · '+esc(K.P.label)+'</h2><div class="grid g4">'+kpiC(c.p, c.act+" session(s) · participants")+kpiC(c.f+" · "+pc(c.f),"femmes")+kpiC(c.h+" · "+pc(c.h),"personnes handicapées")+kpiC(c.m+" · "+pc(c.m),"migrants de retour (FMRRK)")+'</div></section>';
}

/* ================= Relances de renouvellement et sommes à recevoir · version 1.13 =================
   Collection « suivis » : une relance de carte (rel_…) ou le suivi d'une somme à recevoir (cr_…), avec auteur et date.
   Les messages WhatsApp et SMS sont pré-rédigés ; l'envoi se fait depuis le téléphone ou WhatsApp Web de l'agent. */
function cleId(s){ return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9]+/g,"_").slice(0,120); }
function telWa(t){ var d=String(t||"").replace(/\D/g,""); if(d.indexOf("00")===0) d=d.slice(2); if(d.length===9 && /^[37]/.test(d)) d="221"+d; return /^221[37]\d{8}$/.test(d) ? d : ""; }
function telDe(nom, mat, entId, tel){
  if(tel) return tel; var e=entId?APP().byId(entId):null; if(e && e.tel) return e.tel;
  var k=cleNom(nom), L=lignesImportees();
  for(var i=0;i<L.length;i++){ if(L[i].tel && ((mat && L[i].mat===mat) || (k && cleNom(L[i].nom)===k))) return L[i].tel; }
  var E=(APP().ENT_ALL||[]).filter(function(x){ return (mat && x.id===mat) || (k && cleNom(x.nom)===k); })[0]; return (E && E.tel) || "";
}
function relKey(x){ return "rel_"+cleId((x.matricule||cleNom(x.entrepriseNom))+"_"+x.echeance); }
function msgRenouv(x){ var an=String(x.echeance).slice(0,4), t=tarifCat(Number(an)||Number(TODAY.slice(0,4)), x.categorie)||(x.categorie==="EI"?3000:10000);
  return "Bonjour "+String(x.entrepriseNom||"").trim()+", votre carte d'adhérent de la Chambre de Commerce d'Industrie et d'Agriculture de Kaolack "+(x.echeance<TODAY?"est arrivée":"arrive")+" à échéance le "+fd(x.echeance)+
    ". Le CADE vous invite à la renouveler ("+ent(t)+" FCFA) pour continuer à bénéficier de l'accompagnement et des services de la CCIAK. Merci et à bientôt. — CADE / CCIAK"; }
function lienWa(tel, msg){ var n=telWa(tel); return n ? "https://wa.me/"+n+"?text="+encodeURIComponent(msg) : ""; }
function lienSms(tel, msg){ var n=telWa(tel); return n ? "sms:+"+n+"?body="+encodeURIComponent(msg) : ""; }
function canRelancer(){ return isConsLike() || isAccueil(); }
function noterSuivi(id, base, entree){ var d=JSON.parse(JSON.stringify(SUIVI[id]||base)); delete d._id; d.historique=(d.historique||[]).concat([entree]); d.majLe=entree.le; d.majPar=entree.par; DB.save("suivis", id, d); }

function vRelances(){
  var rel=aRelancer(), F=C.relF||"", ed=canRelancer();
  var rows=rel.map(function(x){ var k=relKey(x), s=SUIVI[k], dern=s&&s.historique&&s.historique.length?s.historique[s.historique.length-1]:null, tel=telDe(x.entrepriseNom, x.matricule, x.entrepriseId, x.telephone); return {x:x, k:k, s:s, dern:dern, tel:tel}; })
    .filter(function(r){ return !F || (F==="non" ? !r.dern : !!r.dern); });
  var nbR=rel.filter(function(x){ var s=SUIVI[relKey(x)]; return s && s.historique && s.historique.length; }).length;
  var h='<section class="card"><div class="row between"><h2>À relancer ('+rel.length+')</h2><label class="small">Afficher <select id="c_relf" style="width:auto"><option value="">Toutes</option><option value="non"'+(F==="non"?" selected":"")+'>Pas encore relancées</option><option value="oui"'+(F==="oui"?" selected":"")+'>Déjà relancées ('+nbR+')</option></select></label></div>'+
    '<p class="small muted">Cartes échues depuis moins de 60 jours ou arrivant à échéance dans les 30 jours, sans renouvellement enregistré. Le message est pré-rédigé : WhatsApp s\'ouvre avec le texte, il reste à l\'envoyer. La relance est alors notée avec votre nom et la date.</p>';
  if(!rows.length) return h+'<p class="empty">'+(rel.length?"Aucune carte dans ce filtre.":"Aucune relance à faire.")+'</p></section>';
  h+='<div class="tablewrap"><table><thead><tr><th>Échéance</th><th>Entreprise</th><th class="hide-sm">Téléphone</th><th>Dernière relance</th><th></th></tr></thead><tbody>';
  rows.forEach(function(r){ var x=r.x, ok=!!telWa(r.tel);
    h+='<tr><td class="'+(x.echeance<TODAY?"ko":"")+'"><b>'+fd(x.echeance)+'</b></td><td>'+esc(x.entrepriseNom)+' <span class="small muted">'+esc(x.matricule||"")+' · '+esc(x.categorieLib||x.categorie||"")+'</span></td>'+
      '<td class="hide-sm">'+esc(r.tel||"—")+'</td><td class="small">'+(r.dern?'<span class="ok">✓</span> '+fd(String(r.dern.le).slice(0,10))+' · '+esc(r.dern.canal)+'<div class="muted">'+esc(APP().membreNom(r.dern.par))+(r.s.historique.length>1?' · '+r.s.historique.length+' relances':'')+'</div>':'<span class="muted">Jamais</span>')+'</td>'+
      '<td><div class="row" style="gap:4px;justify-content:flex-end">'+(ed?(ok?'<button class="btn sm primary" data-act="c_rwa" data-id="'+esc(r.k)+'" data-i="'+rel.indexOf(x)+'">WhatsApp</button><button class="btn sm ghost" data-act="c_rsms" data-id="'+esc(r.k)+'" data-i="'+rel.indexOf(x)+'">SMS</button>':'<span class="small muted">Numéro à compléter</span>')+
      '<button class="btn sm ghost" data-act="c_rtel" data-id="'+esc(r.k)+'" data-i="'+rel.indexOf(x)+'" title="Noter un appel ou une visite">Appel / visite</button>':'')+'</div></td></tr>'; });
  return h+'</tbody></table></div><p class="small muted">Le renouvellement lui-même s\'enregistre comme d\'habitude (vente de carte ou journal des recettes) : la carte sort alors de cette liste.</p></section>';
}
/* Sommes à recevoir : lignes « À recevoir » du journal des recettes, avec échéance (30 jours par défaut), retard et relances */
function creances(){
  return journalImporte().filter(function(l){ return l.paye===false; }).map(function(l){ var k="cr_"+cleId(l.date+"_"+l.client+"_"+l.montant), s=SUIVI[k];
    var ech=(s && s.echeance) || addDur(l.date, 30, "jours"); return {k:k, l:l, s:s, ech:ech, retard:ech<TODAY ? Math.round((new Date(TODAY)-new Date(ech))/864e5) : 0}; })
    .sort(function(a,b){ return a.ech<b.ech?-1:1; });
}
function vCreances(titre){
  var L=creances(); if(!L.length) return "";
  var ed=canRelancer(), tot=L.reduce(function(s,c){ return s+num(c.l.montant); },0), late=L.filter(function(c){ return c.retard>0; });
  var h='<section class="card"'+(late.length?' style="border-color:var(--warn)"':'')+'><div class="row between"><h2>'+(titre||"Sommes à recevoir")+'</h2><span class="tag">'+ent(tot)+' FCFA'+(late.length?' · '+late.length+' en retard':'')+'</span></div>'+
    '<p class="small muted">Prestations faites mais pas encore payées, notées « À recevoir » dans le journal des recettes : elles ne comptent pas dans les recettes. Fixez l\'échéance convenue et notez chaque relance. Le jour du paiement, passez la ligne à « Encaissé » dans le journal et réimportez-le.</p>'+
    '<div class="tablewrap"><table><thead><tr><th>Date</th><th>Client · prestation</th><th class="num">Montant</th><th>Échéance</th><th>Relances</th><th></th></tr></thead><tbody>';
  L.forEach(function(c){ var H=(c.s&&c.s.historique)||[], d=H[H.length-1];
    h+='<tr><td>'+fd(c.l.date)+'</td><td><b>'+esc(c.l.client)+'</b><div class="small muted">'+esc(c.l.pres||c.l.cat)+'</div></td><td class="num"><b>'+ent(c.l.montant)+'</b></td>'+
      '<td>'+(ed?'<input type="date" id="c_crech_'+c.k+'" value="'+esc(c.ech)+'" style="width:auto">':fd(c.ech))+(c.retard?'<div class="small ko">'+c.retard+' jour(s) de retard</div>':'')+'</td>'+
      '<td class="small">'+(d?H.length+' · dernière le '+fd(String(d.le).slice(0,10))+'<div class="muted">'+esc(d.note||"")+'</div>':'<span class="muted">Aucune</span>')+'</td>'+
      '<td>'+(ed?(C.crNote===c.k?'<div class="row" style="gap:4px"><input type="text" id="c_crnote" placeholder="Ex. : appel au partenaire, promesse au 15/12" style="min-width:200px"><button class="btn sm primary" data-act="c_crok" data-id="'+esc(c.k)+'">Noter</button><button class="btn sm ghost" data-act="c_crno">×</button></div>':'<button class="btn sm ghost" data-act="c_crrel" data-id="'+esc(c.k)+'">Noter une relance</button>'):'')+'</td></tr>'; });
  return h+'</tbody></table></div></section>';
}

/* ================= Point d'entrée ================= */
function view(){
  if(!C.tab0){ C.tab0=true; C.tab=isAccueil()?"caisse":isPE()?"pe":(role()==="conseiller"?"moi":"tableau"); C.caisse.tous=isMgr() || role()==="lecteur"; }
  if(!tabList().some(function(x){ return x[0]===C.tab; })) C.tab="tableau";
  var h='<div><p class="eyebrow">Fiche de poste du CADE · planification et suivi</p><h1>Activités CADE</h1></div>'+tabs();
  if(C.tab==="moi") return h+rulesWarn()+vMoi();
  if(C.tab==="caisse") return h+rulesWarn()+vCaisse();
  if(C.tab==="equipe") return h+rulesWarn()+vEquipe();
  if(C.tab==="journal") return h+vJournal();
  if(C.tab==="cartes") return h+vCartes();
  if(C.tab==="base") return h+rulesWarn()+vBase();
  if(C.tab==="pe") return h+vPE();
  if(C.tab==="presta") return h+rulesWarn()+vPrestaRecettes();
  if(C.tab==="plan") return h+vPlan();
  if(C.tab==="prog") return h+rulesWarn()+vProg();
  return h+rulesWarn()+vTableau();
}
function editing(){ return !!(C.form || C.adh || C.pe || C.planEdit || C.ntype || C.annuler || C.bimp || C.jimp || C.progForm || C.crNote); }

function click(t, a){
  var id=t.getAttribute("data-id");
  if(a.indexOf("c_acc_")===0){ accClic28(t, a); return; }
  if(a.indexOf("c_v")===0 && vClic27(t, a)) return;
  if(a==="c_tab"){ C.tab=t.getAttribute("data-v"); C.form=null; C.adh=null; C.pe=null; C.planEdit=null; C.ntype=null; C.annuler=null; APP().render(); window.scrollTo(0,0); return; }
  if(a==="c_fnew"){ C.form=nouvelleReal(); APP().render(); return; }
  if(a==="c_qreal"){ C.form=nouvelleReal(); C.form.retour=t.getAttribute("data-r"); C.tab="journal"; APP().go("cade"); return; }
  if(a==="c_qpresta2"){ var ty2=t.getAttribute("data-ty"); C.form=nouvelleReal(); C.form.axe="A3"; C.form.type=ty2; C.form.retour="presta"; C.tab="journal"; APP().render(); window.scrollTo(0,0); return; }
  if(a==="c_prsxls"){ prestaExport(); return; }
  if(a==="c_qpresta"){ C.form=nouvelleReal(); C.form.axe="A3"; C.form.type="Business plan"; C.form.retour=t.getAttribute("data-r")||"caisse"; C.tab="journal"; APP().go("cade"); return; }
  if(a==="c_qvisit"){ C.form=nouvelleReal(); C.form.axe="A1"; C.form.type="Accueil d'un visiteur"; C.form.retour="caisse"; C.tab="journal"; APP().go("cade"); return; }
  if(a==="c_qcarte"){ C.adh=nouvelleAdh(); C.adh.retour=t.getAttribute("data-r"); C.tab="cartes"; APP().go("cade"); return; }
  if(a==="c_bimpno"){ C.bimp=null; APP().render(); return; }
  if(a==="c_jimpno"){ C.jimp=null; APP().render(); return; }
  if(a==="c_jimpok"){ importerJournal(); return; }
  if(a==="c_bimpok"){ importerBase(); return; }
  if(a==="c_bins"){ inscrire([id]); return; }
  if(a==="c_binsel"){ inscrire(Object.keys(C.bsel||{}).filter(function(k){ return C.bsel[k]; })); return; }
  if(a==="c_bdepok"){ var dp=C.depasse; C.depasse=null; if(dp){ C.bcoh=dp.y; inscrire(dp.mats, true); } return; }
  if(a==="c_bdepno"){ C.depasse=null; APP().render(); return; }
  if(a==="c_bmore"){ C.bn=(C.bn||100)+100; APP().render(); return; }
  if(a==="c_bxls"){ xlsBase(); return; }
  if(a==="c_qpe"){ C.pe=nouvellePE(); C.pe.retour=t.getAttribute("data-r"); C.tab="pe"; APP().go("cade"); return; }
  if(a==="c_penew"){ C.pe=nouvellePE(); APP().render(); return; }
  if(a==="c_pecancel"){ var rp=C.pe && C.pe.retour; C.pe=null; if(rp) C.tab=rp; APP().render(); return; }
  if(a==="c_pesave"){ savePE(); return; }
  if(a==="c_xlspe"){ xlsPE(); return; }
  if(a==="c_peedit"){ var px=PE.filter(function(z){ return z.id===id; })[0]; if(!px) return;
    C.pe={id:px.id, date:px.date, entTxt:px.entrepriseId?(px.entrepriseNom+" · "+px.entrepriseId):"", nom:px.entrepriseId?"":px.entrepriseNom, tel:px.telephone||"", prestation:px.prestation, quantite:px.quantite||1, montant:px.montant,
      mode:px.modePaiement||"Espèces", recu:px.recu||"", description:px.description||"", statutCommande:px.statutCommande||"Livrée"};
    APP().render(); window.scrollTo(0,0); return; }
  if(a==="c_peliv"){ var pl=PE.filter(function(z){ return z.id===id; })[0]; if(!pl) return;
    var dl=JSON.parse(JSON.stringify(pl)); delete dl._id; dl.statutCommande="Livrée"; dl.livreLe=TODAY; dl.majLe=new Date().toISOString(); dl.majPar=ME().email; DB.save("recettes_pe", pl.id, dl);
    APP().journal("recette_pe", null, "Commande PE livrée · "+pl.prestationLib+" · "+pl.entrepriseNom); toast("Commande marquée comme livrée."); return; }
  if(a==="c_peannul"){ C.annuler=id; APP().render(); return; }
  if(a==="c_peannulok"){ var mp=String((document.getElementById("c_motif")||{}).value||"").trim(); if(!mp){ toast("Indiquez le motif de l'annulation."); return; }
    var py=PE.filter(function(z){ return z.id===id; })[0]; if(!py) return; var dp=JSON.parse(JSON.stringify(py)); delete dp._id;
    dp.statut="Annulée"; dp.motifAnnulation=mp; dp.annuleLe=TODAY; dp.annulePar=ME().email; dp.majLe=new Date().toISOString(); dp.majPar=ME().email; DB.save("recettes_pe", py.id, dp);
    APP().journal("recette_pe", null, "Recette PE annulée · "+py.entrepriseNom+" · "+money(py.montant)+" · motif : "+mp); C.annuler=null; toast("Recette PE annulée."); APP().render(); return; }
  if(a==="c_ppadd"){ C.planEdit.pe.push({code:"", lib:"", tarif:0, cible:0}); APP().render(); return; }
  if(a==="c_ppdel"){ C.planEdit.pe.splice(Number(t.getAttribute("data-i")),1); APP().render(); return; }
  if(a==="c_cprint"){ caissePrint(); return; }
  if(a==="c_cpdf"){ caisseExport("pdf"); return; }
  if(a==="c_cdoc"){ caisseExport("doc"); return; }
  if(a==="c_rpdf"){ exportCade("pdf"); return; }
  if(a==="c_rdoc"){ exportCade("doc"); return; }
  if(a==="c_rxls"){ exportCade("xls"); return; }
  if(a==="c_fromtask"){ var tk=APP().TACHES.filter(function(x){ return x.id===id; })[0]; if(!tk) return;
    var f=nouvelleReal(); if(tk.axe && axe(tk.axe) && (!isAccueil() || tk.axe==="A1")){ f.axe=tk.axe; f.type=tk.typeAction && typesOf(tk.axe).some(function(z){ return z.t===tk.typeAction; }) ? tk.typeAction : typesOf(tk.axe)[0].t; }
    if(tk.entrepriseId){ var e=APP().byId(tk.entrepriseId); if(e) f.entTxt=e.nom+" · "+e.id; }
    f.obs=tk.commentaire||""; f.taskId=tk.id; f.tacheTitre=tk.titre; f.retour=APP().S_view()==="taches"?"taches":C.tab; C.form=f; C.tab="journal"; APP().go("cade"); return; }
  if(a==="c_fcancel"){ var rt=C.form && C.form.retour; C.form=null; if(rt==="taches"){ APP().go("taches"); return; } if(rt) C.tab=rt; APP().render(); return; }
  if(a==="c_fsave"){ saveForm(); return; }
  if(a==="c_fedit"){ var r=REAL.filter(function(x){ return x.id===id; })[0]; if(!r) return;
    C.form={id:r.id, date:r.date, axe:r.axe, type:r.type, entTxt:r.entrepriseId?(r.entrepriseNom+" · "+r.entrepriseId):(r.entrepriseNom||""), participants:r.participants==null?"":r.participants, femmes:r.femmes==null?"":r.femmes,
      montant:r.montant==null?"":r.montant, mode:r.modePaiement||"Espèces", recu:r.recu||"", institution:r.institution||INSTITUTIONS[0], montantDemande:r.montantDemande==null?"":r.montantDemande, montantObtenu:r.montantObtenu==null?"":r.montantObtenu, obs:r.obs||""};
    APP().render(); var ed=document.querySelector(".editor"); if(ed) ed.scrollIntoView({block:"start"}); return; }
  if(a==="c_fdel"){ if(C.delR!==id){ C.delR=id; APP().render(); return; } C.delR=null; DB.del("realisations", id); toast("Activité supprimée."); return; }
  if(a==="c_xlsj"){ xlsJournal(); return; }
  if(a==="c_xlsa"){ xlsAdh(); return; }
  if(a==="c_anew"){ C.adh=nouvelleAdh(); APP().render(); return; }
  if(a==="c_acancel"){ var ra=C.adh && C.adh.retour; C.adh=null; if(ra) C.tab=ra; APP().render(); return; }
  if(a==="c_asave"){ saveAdh(); return; }
  if(a==="c_aedit"){ var x=ADH.filter(function(z){ return z.id===id; })[0]; if(!x) return;
    C.adh={id:x.id, date:x.date, entTxt:x.entrepriseId?(x.entrepriseNom+" · "+x.entrepriseId):"", nom:x.entrepriseId?"":x.entrepriseNom, matricule:x.entrepriseId?"":x.matricule, categorie:x.categorie, montant:x.montant, nature:x.nature, echeance:x.echeance, mode:x.modePaiement||"Espèces", recu:x.recu||""};
    APP().render(); window.scrollTo(0,0); return; }
  /* --- Programmation mensuelle --- */
  if(a==="c_pmois"){ var dd=Number(t.getAttribute("data-d")); C.progMois=dd?moisDecal(moisCourant(), dd):TODAY.slice(0,7); C.progOuvert=null; APP().render(); return; }
  if(a==="c_pnew"){ C.progForm=nouvelleProg(); APP().render(); return; }
  if(a==="c_pedit" || a==="c_preport"){ var pe0=progById(id); if(!pe0) return; if(a==="c_pedit" && (estSession(pe0) && !canProg())) return;
    if(!canProg() || pe0.statut==="Réalisé"){ C.progOuvert=(C.progOuvert===id)?null:id; APP().render(); return; }
    C.progForm=JSON.parse(JSON.stringify(pe0)); delete C.progForm._id; if(a==="c_preport") C.progForm.reportDe=pe0.date; APP().render(); window.scrollTo(0,0); return; }
  if(a==="c_pcancel"){ C.progForm=null; APP().render(); return; }
  if(a==="c_psave"){ var pf=C.progForm; if(!pf) return; if(!/^\d{4}-\d{2}-\d{2}$/.test(pf.date||"")){ toast("Indiquez la date."); return; }
    if(pf.reportDe){ if(pf.date===pf.reportDe){ toast("Choisissez une nouvelle date."); return; } pf.reporteDe=pf.reportDe; pf.nbReports=(pf.nbReports||0)+1; pf.statut="Prévu"; delete pf.reportDe; }
    if(!pf.id){ pf.creePar=ME().email; pf.creeLe=new Date().toISOString(); pf.inscrits=[]; }
    pf.prevus=pf.prevus===""?"":num(pf.prevus); var nid=progSave(pf); APP().journal("programme", null, (pf.id?"Activité programmée modifiée : ":"Activité programmée : ")+(pf.titre||pf.type)+" · "+fd(pf.date));
    C.progMois=pf.date.slice(0,7); C.progForm=null; toast(pf.reporteDe && pf.nbReports?"Activité reportée au "+fd(pf.date)+".":"Activité programmée enregistrée."); APP().render(); return; }
  if(a==="c_pstat"){ var ps=progById(id); if(!ps) return; ps.statut=t.getAttribute("data-st"); progSave(ps); toast("Statut : "+ps.statut+"."); return; }
  if(a==="c_pvoir"){ C.progOuvert=(C.progOuvert===id)?null:id; var pv=progById(id); if(pv) C.progMois=pv.date.slice(0,7); if(C.tab!=="prog"){ C.tab="prog"; } APP().render(); return; }
  if(a==="c_preal"){ var pr=progById(id); if(!pr) return; var Ii=(pr.inscrits||[]), ci=inclusionInscrits(Ii), fr=nouvelleReal();
    fr.date=pr.date>TODAY?TODAY:pr.date; if(axesSaisissables().some(function(x){ return x.code===pr.axe; })){ fr.axe=pr.axe; fr.type=typesOf(pr.axe).some(function(x){ return x.t===pr.type; })?pr.type:typesOf(pr.axe)[0].t; }
    if(ci.pres){ fr.participants=ci.pres; fr.femmes=ci.f; fr.handicap=ci.h; fr.migrants=ci.m; } else if(Ii.length===1) fr.entTxt=Ii[0].nom;
    fr.obs=(pr.titre||"")+(pr.lieu?" · "+pr.lieu:"")+(pr.mc?" · "+pr.mc:""); fr.progId=pr.id; fr.retour="prog"; C.form=fr; C.tab="journal"; APP().render(); window.scrollTo(0,0); return; }
  if(a==="c_pinsadd"){ var pi=progById(id), inp=document.getElementById("c_pins"), txt=String(inp&&inp.value||"").trim(); if(!pi || !txt) return;
    var e1=entFromText(txt), b1=e1?null:baseFromText(txt), ins=e1?{nom:e1.nom, mat:e1.id, tel:e1.tel||"", entrepriseId:e1.id, femme:e1.genre==="F", handicap:e1.handicap==="Oui", migrant:e1.migrant==="Oui"}
      : b1?{nom:b1.nom, mat:b1.mat||"", tel:telDe(b1.nom, b1.mat, "", ""), femme:false, handicap:false, migrant:false} : {nom:txt, mat:"", tel:"", femme:false, handicap:false, migrant:false};
    pi.inscrits=(pi.inscrits||[]); if(pi.inscrits.some(function(x){ return (ins.mat && x.mat===ins.mat) || cleNom(x.nom)===cleNom(ins.nom); })){ toast("Déjà inscrit."); return; }
    ins.present=false; pi.inscrits.push(ins); progSave(pi); toast("Inscrit : "+ins.nom+"."); C.progOuvert=pi.id; return; }
  if(a==="c_pinsdel"){ var pd=progById(id); if(!pd) return; pd.inscrits.splice(Number(t.getAttribute("data-k")),1); progSave(pd); return; }
  if(a==="c_ppres"){ var pp=progById(id); if(pp) fichePresence(pp); return; }
  if(a==="c_pexp"){ progExport(t.getAttribute("data-k")); return; }
  if(a==="c_preprise"){ var mc0=moisCourant(), prev=progDe(moisDecal(mc0,-1)).filter(function(p){ return p.statut==="Prévu" || p.statut==="Reporté"; });
    if(!prev.length){ toast("Rien à reprendre du mois précédent."); return; }
    var dim=new Date(Number(mc0.slice(0,4)), Number(mc0.slice(5,7)), 0).getDate();
    prev.forEach(function(p){ var q=JSON.parse(JSON.stringify(p)); delete q._id; delete q.id; q.reporteDe=p.date; q.date=mc0+"-"+String(Math.min(Number(p.date.slice(8,10)), dim)).padStart(2,"0"); q.statut="Prévu"; q.creePar=ME().email; q.creeLe=new Date().toISOString(); q.inscrits=(p.inscrits||[]).map(function(i){ i.present=false; return i; });
      progSave(q); p.statut="Reporté"; progSave(p); });
    toast(prev.length+" activité(s) reprise(s) dans "+moisLib(mc0).toLowerCase()+"."); return; }
  /* --- Relances et sommes à recevoir --- */
  if(a==="c_rwa" || a==="c_rsms" || a==="c_rtel"){ var rx=aRelancer()[Number(t.getAttribute("data-i"))]; if(!rx || relKey(rx)!==id){ toast("Liste mise à jour, réessayez."); APP().render(); return; }
    var tl=telDe(rx.entrepriseNom, rx.matricule, rx.entrepriseId, rx.telephone), msg=msgRenouv(rx), canal=a==="c_rwa"?"WhatsApp":a==="c_rsms"?"SMS":"Appel / visite";
    if(a==="c_rwa"){ var u=lienWa(tl,msg); if(u) window.open(u, "_blank"); } else if(a==="c_rsms"){ var u2=lienSms(tl,msg); if(u2) location.href=u2; }
    noterSuivi(id, {type:"relance", entrepriseNom:rx.entrepriseNom, matricule:rx.matricule||"", echeance:rx.echeance}, {le:new Date().toISOString(), par:ME().email, canal:canal});
    APP().journal("relance", null, "Relance de renouvellement ("+canal+") : "+rx.entrepriseNom); toast("Relance notée ("+canal+")."); return; }
  if(a==="c_crrel"){ C.crNote=id; APP().render(); setTimeout(function(){ var n=document.getElementById("c_crnote"); if(n) n.focus(); },50); return; }
  if(a==="c_crno"){ C.crNote=null; APP().render(); return; }
  if(a==="c_crok"){ var cr=creances().filter(function(c){ return c.k===id; })[0], nt=String((document.getElementById("c_crnote")||{}).value||"").trim(); if(!cr) return; if(!nt){ toast("Notez ce qui a été fait (appel, courrier, promesse…)."); return; }
    noterSuivi(id, {type:"creance", client:cr.l.client, montant:num(cr.l.montant), date:cr.l.date, echeance:cr.ech}, {le:new Date().toISOString(), par:ME().email, note:nt});
    APP().journal("relance", null, "Relance d'une somme à recevoir : "+cr.l.client+" · "+ent(cr.l.montant)+" FCFA"); C.crNote=null; toast("Relance notée."); return; }
  if(a==="c_bvoir"){ C.bvoir=(C.bvoir===id)?null:id; APP().render(); return; }
  if(a==="c_bmod"){ var lm=lignesImporteesToutes().filter(function(l){ return l._rk===id; })[0]; if(!lm){ toast("Adhérent introuvable."); return; }
    var vv={}; BM_CHAMPS.forEach(function(f){ vv[f[0]]=lm[f[0]]||""; }); C.bmod={rk:id, v:vv, orig:JSON.parse(JSON.stringify(vv))}; C.bvoir=null; APP().render(); return; }
  if(a==="c_bmodno"){ C.bmod=null; APP().render(); return; }
  if(a==="c_bmodok"){ var B=C.bmod; if(!B) return; var v=B.v;
    if(!String(v.nom||"").trim()){ toast("Le nom de l'adhérent est obligatoire."); return; }
    if(v.mat && !/^[A-Z]{2}\d{10}$/.test(String(v.mat).trim().toUpperCase())){ toast("Matricule CCIAK invalide (2 lettres + 10 chiffres, ex. EI2026030052)."); return; }
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v.date||""))){ toast("Indiquez la date d'adhésion."); return; }
    var Mall=JSON.parse(JSON.stringify(modifs())), base=Mall[B.rk]||{}, ch=[];
    BM_CHAMPS.forEach(function(f){ var k=f[0], nv=String(v[k]||"").trim(); if(k==="mat") nv=nv.toUpperCase(); if(nv!==String(B.orig[k]||"").trim()){ base[k]=nv; ch.push(f[1]); } });
    if(!ch.length){ toast("Aucune modification."); C.bmod=null; APP().render(); return; }
    base._par=ME().email; base._le=new Date().toISOString(); Mall[B.rk]=base;
    DB.save("cade_param", "base_modifs", {items:Mall, majLe:base._le, majPar:ME().email});
    APP().journal("adhesion", null, "Informations de l'adhérent corrigées : "+String(v.nom).trim()+" ("+ch.join(", ")+")");
    C.bmod=null; toast("Informations de l'adhérent enregistrées."); APP().render(); return; }
  if(a==="c_bret"){ C.bret=id; APP().render(); setTimeout(function(){ var m=document.getElementById("c_bretmotif"); if(m) m.focus(); },50); return; }
  if(a==="c_bretno"){ C.bret=null; APP().render(); return; }
  if(a==="c_bretok"){ var mo=String((document.getElementById("c_bretmotif")||{}).value||"").trim(); if(!mo){ toast("Indiquez le motif du retrait."); return; }
    var Rt=JSON.parse(JSON.stringify(retraits())), ln=lignesImporteesToutes().filter(function(l){ return l._rk===id; })[0]||{};
    Rt[id]={motif:mo, par:ME().email, le:new Date().toISOString(), nom:ln.nom||"", mat:ln.mat||"", date:ln.date||""};
    DB.save("cade_param", "base_retraits", {items:Rt, majLe:new Date().toISOString(), majPar:ME().email});
    APP().journal("adhesion", null, "Adhérent retiré de la base : "+(ln.nom||id)+(ln.mat?" ("+ln.mat+")":"")+" · motif : "+mo);
    C.bret=null; toast("Adhérent retiré de la base."); APP().render(); return; }
  if(a==="c_breint"){ var Rr=JSON.parse(JSON.stringify(retraits())), lr=Rr[id]||{}; delete Rr[id];
    DB.save("cade_param", "base_retraits", {items:Rr, majLe:new Date().toISOString(), majPar:ME().email});
    APP().journal("adhesion", null, "Adhérent réintégré dans la base : "+(lr.nom||id)); toast("Adhérent réintégré dans la base."); APP().render(); return; }
  if(a==="c_aannul"){ C.annuler=id; APP().render(); return; }
  if(a==="c_aannulno"){ C.annuler=null; APP().render(); return; }
  if(a==="c_aannulok"){ var mo=String((document.getElementById("c_motif")||{}).value||"").trim(); if(!mo){ toast("Indiquez le motif de l'annulation."); return; }
    var y=ADH.filter(function(z){ return z.id===id; })[0]; if(!y) return; var d=JSON.parse(JSON.stringify(y)); delete d._id;
    d.statut="Annulée"; d.motifAnnulation=mo; d.annuleLe=TODAY; d.annulePar=ME().email; DB.save("adhesions", y.id, d);
    APP().journal("adhesion", null, "Carte annulée · "+y.entrepriseNom+" · "+money(y.montant)+" · motif : "+mo); C.annuler=null; toast("Vente annulée."); APP().render(); return; }
  if(a==="c_pledit"){ var Pl=plan(C.planAnnee); C.planEdit={annee:C.planAnnee, cibles:JSON.parse(JSON.stringify(Pl.cibles)), cartes:JSON.parse(JSON.stringify(Pl.cartes)), pe:JSON.parse(JSON.stringify(Pl.pe)), presta:JSON.parse(JSON.stringify(Pl.presta)), prevision:Pl.prevision, parts:JSON.parse(JSON.stringify(Pl.parts)), prestations:Pl.prestations, financements:Pl.financements, places:Pl.places, gratuites:JSON.parse(JSON.stringify(Pl.gratuites))}; APP().render(); return; }
  if(a==="c_plcancel"){ C.planEdit=null; APP().render(); return; }
  if(a==="c_plsave"){ savePlan(); return; }
  if(a==="c_prep"){ var ry=repartir(C.planEdit); toast("Nombres visés répartis selon les réalisations "+ry+" : vérifiez, puis enregistrez le plan."); APP().render(); return; }
  if(a==="c_psadd"){ C.planEdit.presta.push({ty:PRESTA_TYPES[0], tarif:0, cible:0}); APP().render(); return; }
  if(a==="c_psdel"){ C.planEdit.presta.splice(Number(t.getAttribute("data-i")),1); APP().render(); return; }
  if(a==="c_aimpno"){ C.aimp=null; APP().render(); return; }
  if(a==="c_aimpok"){ importerActivites(); return; }
  if(a==="c_amodele"){ modeleActivites(); return; }
  if(a==="c_aimpdel"){ if(C.delImp!==id){ C.delImp=id; APP().render(); return; } C.delImp=null; var nd=0; REAL.forEach(function(r){ if(r.importId===id){ DB.del("realisations", r.id); nd++; } }); toast(nd+" activité(s) supprimée(s)."); return; }
  if(a==="c_pcadd"){ C.planEdit.cartes.push({code:"", lib:"", tarif:0, cible:0}); APP().render(); return; }
  if(a==="c_pcdel"){ C.planEdit.cartes.splice(Number(t.getAttribute("data-i")),1); APP().render(); return; }
  if(a==="c_ntnew"){ C.ntype={axe:t.getAttribute("data-axe"), t:"", m:false, p:false}; APP().render(); return; }
  if(a==="c_ntcancel"){ C.ntype=null; APP().render(); return; }
  if(a==="c_ntsave"){ var nt=C.ntype, lib=String(nt.t||"").trim(); if(!lib){ toast("Donnez un nom au type d'action."); return; }
    if(typesOf(nt.axe).some(function(z){ return cle(z.t)===cle(lib); })){ toast("Ce type d'action existe déjà pour cet axe."); return; }
    var rd=JSON.parse(JSON.stringify(refDoc())); delete rd._id; rd.types=rd.types||{}; rd.types[nt.axe]=(rd.types[nt.axe]||[]).concat([{t:lib, m:nt.m?1:0, p:nt.p?1:0}]);
    DB.save("cade_param", "referentiel", rd); C.ntype=null; toast("Type d'action ajouté à l'axe "+nt.axe+"."); APP().render(); return; }
  if(a==="c_tdel"){ var ax=t.getAttribute("data-axe"), tt=t.getAttribute("data-t"), rd2=JSON.parse(JSON.stringify(refDoc())); delete rd2._id;
    rd2.types=rd2.types||{}; rd2.types[ax]=(rd2.types[ax]||[]).filter(function(z){ return z.t!==tt; }); DB.save("cade_param", "referentiel", rd2); toast("Type d'action retiré (les activités déjà saisies sont conservées)."); return; }
}
function setVal(id, v){ var n=document.getElementById(id); if(n) n.value=v; }
/* Retourne true si l'événement a été traité par le module. */
function change(t){
  var id=t.id||"";
  if(t.hasAttribute && t.hasAttribute("data-vsel")){ var vd=t.getAttribute("data-vsel"); if(t.value) vF27()[vd]=t.value; else delete vF27()[vd]; vRendu27(t); return true; }
  if(t.hasAttribute && t.hasAttribute("data-pcb")){ var pc=progById(t.getAttribute("data-id")); if(!pc || !canProg()) return true; var ii=pc.inscrits[Number(t.getAttribute("data-k"))]; if(ii){ ii[t.getAttribute("data-pcb")]=t.checked; progSave(pc); } return true; }
  if(C.progForm && id==="cp_axe"){ C.progForm.axe=t.value; C.progForm.type=typesOf(t.value)[0].t; APP().render(); return true; }
  if(C.progForm && id==="cp_type"){ C.progForm.type=t.value; APP().render(); return true; }
  if(C.progForm && /^cp_/.test(id)){ var mp={cp_date:"date", cp_heure:"heure", cp_titre:"titre", cp_lieu:"lieu", cp_resp:"responsable", cp_mc:"mc", cp_prevus:"prevus", cp_note:"note"}; if(mp[id]){ C.progForm[mp[id]]=t.value; return true; } }
  if(id==="c_relf"){ C.relF=t.value; APP().render(); return true; }
  if(id.indexOf("c_crech_")===0){ var kk=id.slice(8), cc=creances().filter(function(c){ return c.k===kk; })[0]; if(!cc || !/^\d{4}-\d{2}-\d{2}$/.test(t.value)) return true;
    var dd2=JSON.parse(JSON.stringify(SUIVI[kk]||{type:"creance", client:cc.l.client, montant:num(cc.l.montant), date:cc.l.date})); delete dd2._id; dd2.echeance=t.value; dd2.majLe=new Date().toISOString(); dd2.majPar=ME().email; DB.save("suivis", kk, dd2); toast("Échéance enregistrée."); return true; }
  if(C.bmod && id.indexOf("cbm_")===0){ C.bmod.v[id.slice(4)]=t.value; return true; }
  if(id==="c_ptype"){ C.per.type=t.value; C.per.idx=t.value==="mois"?Number(TODAY.slice(5,7)):t.value==="trimestre"?Math.ceil(Number(TODAY.slice(5,7))/3):t.value==="semestre"?(Number(TODAY.slice(5,7))<=6?1:2):1; APP().render(); return true; }
  if(id==="c_pidx"){ C.per.idx=Number(t.value); APP().render(); return true; }
  if(id==="c_jfile" && t.files && t.files[0]){ var jf=t.files[0], jr=new FileReader(); jr.onload=function(){ try{ lireJournal(new Uint8Array(jr.result), jf.name); }catch(err){ console.error(err); toast("Lecture du fichier impossible : "+err.message); } }; jr.readAsArrayBuffer(jf); t.value=""; return true; }
  if(id==="c_bfile" && t.files && t.files[0]){ var bf=t.files[0], rd=new FileReader(); rd.onload=function(){ try{ lireBase(new Uint8Array(rd.result), bf.name); }catch(err){ console.error(err); toast("Lecture du fichier impossible : "+err.message); } }; rd.readAsArrayBuffer(bf); t.value=""; return true; }
  if(id==="c_byear"){ C.baseAn=Number(t.value); C.bsel={}; C.bn=100; APP().render(); return true; }
  if(id==="c_rgarde"){ C.sansGarde=!t.checked; return true; }
  if(id==="c_rvis"){ C.rvis=t.value; return true; }
  if(id==="c_rmode"){ C.rmode=t.value; APP().render(); return true; }
  if(id==="c_bcoh"){ C.bcoh=t.value; APP().render(); return true; }
  if(t.hasAttribute("data-bsel")){ C.bsel=C.bsel||{}; C.bsel[t.getAttribute("data-bsel")]=t.checked; APP().render(); return true; }
  var bfm={c_bcom:"commune", c_bfor:"forme", c_bmois:"mois", c_bst:"statut", c_bpaie:"paie", c_bctl:"ctl"}; if(bfm[id]){ baseFiltres()[bfm[id]]=t.value; C.bn=100; APP().render(); return true; }
  if(id==="c_prsf"){ C.prsF=t.value; APP().render(); return true; }
  if(id==="c_pan"||id==="c_cyear"||id==="c_peyear"||id==="c_prsyear"){ C.per.annee=Number(t.value); APP().render(); return true; }
  if(id==="c_plyear"){ C.planAnnee=Number(t.value); C.planEdit=null; APP().render(); return true; }
  if(id==="c_jaxe"){ C.jf.axe=t.value; APP().render(); return true; }
  if(id==="c_cdate"){ if(t.value) C.caisse.date=t.value; APP().render(); return true; }
  if(id==="c_ctous"){ C.caisse.tous=t.value==="1"; APP().render(); return true; }
  if(id==="c_jqui"){ C.jf.qui=t.value; APP().render(); return true; }
  var f=C.form;
  if(f && id==="cf_axe"){ f.axe=t.value; f.type=typesOf(f.axe)[0].t; APP().render(); return true; }
  if(f && id==="cf_type"){ f.type=t.value; APP().render(); return true; }
  if(f && id==="cf_mode"){ f.mode=t.value; return true; }
  if(f && id==="cf_inst"){ f.institution=t.value; return true; }
  if(f && id==="cf_date"){ f.date=t.value; return true; }
  var g=C.adh;
  if(g && id==="ca_cat"){ g.categorie=t.value; var c=plan(Number(String(g.date).slice(0,4))).cartes.filter(function(x){ return x.code===t.value; })[0]; if(c) g.montant=c.tarif; APP().render(); return true; }
  /* Champs texte : pas de nouveau rendu (un clic sur « Enregistrer » juste après la saisie serait perdu) ; on met à jour les champs liés directement. */
  if(g && id==="ca_ent"){ g.entTxt=t.value; var e=entFromText(t.value), b=e?null:baseFromText(t.value), mt=e?e.id:b?b.mat:"";
    if(mt){ g.nature=natureAuto(mt); setVal("ca_nat", g.nature); var fo=e?e.forme:b.forme; if(fo){ var cg=catDeForme(fo), cc=plan(Number(String(g.date).slice(0,4))).cartes.filter(function(x){ return x.code===cg; })[0]; if(cc){ g.categorie=cc.code; g.montant=cc.tarif; APP().render(); } } } return true; }
  if(g && id==="ca_mat"){ g.matricule=t.value; g.nature=natureAuto(String(t.value).trim()); setVal("ca_nat", g.nature); return true; }
  if(g && id==="ca_date"){ g.date=t.value; if(t.value){ g.echeance=addDur(t.value,12,"mois"); setVal("ca_ech", g.echeance); } return true; }
  if(g && id==="ca_nat"){ g.nature=t.value; return true; }
  if(g && id==="ca_ech"){ g.echeance=t.value; return true; }
  if(g && id==="ca_mode"){ g.mode=t.value; return true; }
  var q=C.pe;
  if(q && id==="pe_pres"){ q.prestation=t.value; var cp=peCatalogue(Number(String(q.date).slice(0,4))).filter(function(x){ return x.code===t.value; })[0]; if(cp && num(cp.tarif)) q.montant=num(cp.tarif)*(num(q.quantite)||1); APP().render(); return true; }
  if(q && id==="pe_qte"){ q.quantite=t.value; var cq=peCatalogue(Number(String(q.date).slice(0,4))).filter(function(x){ return x.code===q.prestation; })[0]; if(cq && num(cq.tarif) && !q.mtManuel){ q.montant=num(cq.tarif)*(num(t.value)||1); setVal("pe_mt", q.montant); } return true; }
  if(q && id==="pe_date"){ q.date=t.value; return true; }
  if(q && id==="pe_mode"){ q.mode=t.value; return true; }
  if(q && id==="pe_stc"){ q.statutCommande=t.value; return true; }
  if(q && id==="pe_ent"){ q.entTxt=t.value; var pe2=entFromText(t.value); if(pe2 && pe2.tel && !q.tel){ q.tel=pe2.tel; setVal("pe_tel", q.tel); } return true; }
  if(C.ntype && id==="c_ntm"){ C.ntype.m=t.checked; return true; }
  if(C.ntype && id==="c_ntp"){ C.ntype.p=t.checked; return true; }
  if(C.planEdit && (id==="c_pprev" || t.hasAttribute("data-cpp") || t.hasAttribute("data-cps"))){ planInput25(t);
    if(id==="c_pprev" || t.hasAttribute("data-cpp")){ var Ep=C.planEdit, spp=num((Ep.parts||{}).pe)+num((Ep.parts||{}).cartes)+num((Ep.parts||{}).presta);
      if(Math.abs(spp-100)<0.01 && num(Ep.prevision)>0){ repartir(Ep); toast("Nombres visés recalculés pour la nouvelle prévision : enregistrez le plan pour que le tableau de bord en tienne compte."); } }
    APP().render(); return true; }
  if(id==="c_afile" && t.files && t.files[0]){ var af=t.files[0], ar=new FileReader(); ar.onload=function(){ try{ lireActivites(new Uint8Array(ar.result), af.name); }catch(err){ console.error(err); toast("Lecture du fichier impossible : "+err.message); } }; ar.readAsArrayBuffer(af); t.value=""; return true; }
  if(C.planEdit && (t.hasAttribute("data-cpi") || t.hasAttribute("data-cpc") || t.hasAttribute("data-cpe") || id==="c_ppres" || id==="c_pdeb" || id==="c_pfin" || id==="c_pplaces" || id==="c_pgprog" || id==="c_pgcoach")){ input(t); return true; }
  return false;
}
function input(t){
  var id=t.id||"", f=C.form, g=C.adh, E=C.planEdit;
  if(C.progForm && /^cp_(titre|lieu|note|prevus|heure|date)$/.test(id)){ C.progForm[{cp_titre:"titre",cp_lieu:"lieu",cp_note:"note",cp_prevus:"prevus",cp_heure:"heure",cp_date:"date"}[id]]=t.value; return true; }
  if(C.bmod && id.indexOf("cbm_")===0){ C.bmod.v[id.slice(4)]=t.value; return true; }
  if(id==="c_bq"){ baseFiltres().q=t.value; C.bn=100; var bp=t.selectionStart; APP().render(); var bn=document.getElementById("c_bq"); if(bn){ bn.focus(); try{ bn.setSelectionRange(bp,bp); }catch(e){} } return true; }
  if(id==="c_jq"){ C.jf.q=t.value; var pos=t.selectionStart; APP().render(); var n=document.getElementById("c_jq"); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(e){} } return true; }
  if(f){ var mf={cf_ent:"entTxt", cf_part:"participants", cf_fem:"femmes", cf_hand:"handicap", cf_migr:"migrants", cf_mt:"montant", cf_recu:"recu", cf_dem:"montantDemande", cf_obt:"montantObtenu", cf_obs:"obs"}; if(mf[id]){ f[mf[id]]=t.value; return true; } }
  if(g){ var mg={ca_ent:"entTxt", ca_nom:"nom", ca_mat:"matricule", ca_mt:"montant", ca_recu:"recu"}; if(mg[id]){ g[mg[id]]=t.value; return true; } }
  if(C.pe){ var mq={pe_ent:"entTxt", pe_nom:"nom", pe_tel:"tel", pe_qte:"quantite", pe_mt:"montant", pe_recu:"recu", pe_desc:"description"}; if(mq[id]){ C.pe[mq[id]]=t.value; if(id==="pe_mt") C.pe.mtManuel=true; return true; } }
  if(C.ntype && id==="c_nt"){ C.ntype.t=t.value; return true; }
  if(E){
    if(t.hasAttribute("data-cpi")){ E.cibles[t.getAttribute("data-cpi")]=t.value; return true; }
    if(t.hasAttribute("data-cpe")){ E.pe[Number(t.getAttribute("data-cpe"))][t.getAttribute("data-f")]=t.value; return true; }
    if(t.hasAttribute("data-cpc")){ E.cartes[Number(t.getAttribute("data-cpc"))][t.getAttribute("data-f")]=t.value; return true; }
    if(id==="c_ppres"){ E.prestations=t.value; return true; }
    if(id==="c_pprev" || t.hasAttribute("data-cpp") || t.hasAttribute("data-cps")){ planInput25(t); return true; }
    if(id==="c_pdeb"){ E.debutFin=t.value; return true; }
    if(id==="c_pfin"){ E.financements=t.value; return true; }
    if(id==="c_pplaces"){ E.places=t.value; return true; }
    if(id==="c_pgprog"){ E.gratuites=E.gratuites||{}; E.gratuites.programme=t.value; return true; }
    if(id==="c_pgcoach"){ E.gratuites=E.gratuites||{}; E.gratuites.coachs=String(t.value).split(/\n/); return true; }
  }
  return false;
}

window.YK_CADE = {accueil:accueil28, accFiltre:accFiltre28, accChange:accChange28, accActif:function(){ return !!accFiltresTxt28(); }, view:view, click:click, change:change, input:input, editing:editing, AXES:AXES, typesOf:typesOf};
})();
