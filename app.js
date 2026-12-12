/* Yokkute PME — application (écrans, droits, rapports). */
"use strict";
(function(){
var DB = window.YK_DB, CFG = window.YK_CONFIG, OWNER = String(CFG.ownerEmail).toLowerCase();
var ENT = [], ENT_ALL = [], MEMBRES = [], TACHES = [], JOURNAL = [], RESS = {};
var ME = null;               /* {email, nom, role} */
var LOADED = {};
var EDIT_VIEWS = ["diag","newent","pdi","visite","tachenew"];
var S = {view:"tableau", id:null, diag:null, f:{q:"",seg:"",feu:"",cons:""}, open:{}, bseg:"", bnat:"", addFor:null, edit:null,
         newEnt:null, editId:null, dup:null, imp:null, conf:null, newTask:null, tf:{statut:"ouvertes", qui:""},
         rap:{type:"mois", annee:Number(TODAY.slice(0,4)), idx:Number(TODAY.slice(5,7))}, stale:false, menu:false, rseg:"", busy:0};

/* ================= Outils ================= */
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
function fd(d){ if(!d) return "—"; d=String(d).slice(0,10); var m=["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."]; return Number(d.slice(8))+" "+m[Number(d.slice(5,7))-1]+" "+d.slice(0,4); }
function days(a,b){ return Math.round((Date.parse(b)-Date.parse(a))/864e5); }
function norm(s){ return cle(s).replace(/\b(ETS|ETABLISSEMENTS?|GIE|SARL|SUARL|SA|ENTREPRISE|BOUTIQUE|ATELIER)\b/g,"").replace(/[^A-Z0-9]/g,""); }
function now(){ return new Date().toISOString(); }
var tt; function toast(m){ var t=document.getElementById("toast"); t.textContent=m; t.hidden=false; clearTimeout(tt); tt=setTimeout(function(){t.hidden=true;},4200); }
window.ykToast = toast;
/* Version 1.7 : ENT = entreprises suivies ; ENT_ALL inclut celles retirées du suivi (gardées avec leur historique). */
function byId(id){ for(var i=0;i<ENT_ALL.length;i++) if(ENT_ALL[i].id===id) return ENT_ALL[i]; return null; }
function libById(id){ for(var i=0;i<LIB.length;i++) if(LIB[i].id===id) return LIB[i]; return null; }
var PROFIL_OWNER = {};
function membreNom(email){ if(!email) return "—"; if(email===OWNER) return PROFIL_OWNER.nom || "Propriétaire ("+email+")"; var m=MEMBRES.filter(function(x){return x.email===email;})[0]; return m&&m.nom ? m.nom : email; }
function membreFonction(email){ if(!email) return ""; if(email===OWNER) return PROFIL_OWNER.fonction||""; var m=MEMBRES.filter(function(x){return x.email===email;})[0]; return m&&m.fonction ? m.fonction : ""; }
function court(email){ if(!email) return "—"; if(email===ME.email) return "moi"; if(email===OWNER) return PROFIL_OWNER.nom || "Propriétaire"; var m=MEMBRES.filter(function(x){return x.email===email;})[0]; return m&&m.nom ? m.nom : email.split("@")[0]; }
window.segOf = function(e){ return e.notes ? (e.override || (e.grille===3 && e.pct ? segmentV3(e.pct) : e.grille===2 && e.pct ? segmentV2(e.pct) : segment(e.notes, e.projet))) : null; };
function lastVisit(e){ var v=e.visites||[]; return v.length ? v[v.length-1].date : null; }

/* ================= Droits ================= */
var ROLES={proprietaire:"Propriétaire", chef:"Responsable gestion portefeuille des entreprises (programme Yokkute)", conseiller:"Conseiller", accueil:"Accueil / caisse", pe:"Agent Plateforme électronique (PE)", lecteur:"Lecteur"};
function isOwner(){ return ME && ME.role==="proprietaire"; }
/* Le responsable gestion portefeuille (rôle technique « chef ») a les droits d'un conseiller, plus le pilotage : il voit et attribue toutes les tâches, réattribue les entreprises et fixe le plan annuel. */
function isCons(){ return ME && (ME.role==="conseiller" || ME.role==="chef"); }
function isChef(){ return ME && ME.role==="chef"; }
function isMgr(){ return isOwner() || isChef(); }
function cLab(c){ return c.email===ME.email ? (isOwner()?"Moi (propriétaire)":"Moi") : c.email===OWNER ? "Propriétaire" : (c.nom||c.email); }
function canCreate(){ return isOwner() || isCons(); }
function canEdit(e){ return isMgr() || (isCons() && e && e.conseiller===ME.email); }
function conseillers(){ return [{email:OWNER, nom:"Moi (propriétaire)"}].concat(MEMBRES.filter(function(m){ return m.actif && (m.role==="conseiller" || m.role==="chef"); })); }

/* ================= Persistance ================= */
function strip(o){ var c=JSON.parse(JSON.stringify(o)); delete c._id; return c; }
function saveEnt(e){ e.updatedAt=now(); e.updatedBy=ME.email; DB.save("entreprises", e.id, strip(e)); }
function journal(type, e, texte){ DB.add("journal", {date:now(), jour:TODAY, auteur:ME.email, type:type, entrepriseId:e?e.id:"", entrepriseNom:e?e.nom:"", texte:texte}); }
function draftKey(id){ return "yokkute_brouillon_"+id; }
function saveDraft(){ if(!S.diag) return; try{ localStorage.setItem(draftKey(S.diag.id), JSON.stringify(S.diag)); }catch(e){} }
function getDraft(id){ try{ return JSON.parse(localStorage.getItem(draftKey(id))||"null"); }catch(e){ return null; } }
function dropDraft(id){ try{ localStorage.removeItem(draftKey(id)); }catch(e){} }
function nouvelleEnt(x){
  return Object.assign({id:"", nom:"", org:"", prenom:"", nomP:"", prom:"", tel:"", adresse:"", commune:"", dept:"", activite:"", coach:"", dateIns:"",
    secteur:"", genre:"", age:"", handicap:"", migrant:"", forme:"", ninea:"", rccm:"", effP:null, effT:null, programme:"", vague:"", conseiller:ME.email,
    notes:null, projet:false, volets:null, freins:[0,0,0,0,0], att:{}, rep:{}, fin:null, override:null, feu:null, pdi:null, pdiValide:null, objectif:"",
    visites:[], diags:[], diagDate:null, hist:[], createdAt:now(), createdBy:ME.email}, x||{});
}

/* ================= Icônes et navigation ================= */
var IC = {
 tableau:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
 entreprises:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>',
 diag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6l1 2h3v16H5V5h3z"/><path d="M9 12l2 2 4-4"/></svg>',
 taches:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/></svg>',
 rapports:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
 biblio:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/></svg>',
 ressources:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/></svg>',
 cade:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/><path d="M16 8h4v4"/></svg>',
 equipe:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c3 0 5 2 5 5"/></svg>'
};
function navItems(){
  var n=[["tableau","Tableau de bord","Accueil"],["cade","Activités CADE","CADE"],["entreprises","Entreprises","Entreprises"]];
  if(canCreate()) n.push(["diag","Diagnostic","Diagnostic"],["taches","Tâches","Tâches"]);
  n.push(["rapports","Rapports d'activités","Rapports"],["biblio","Bibliothèque d'actions","Actions"],["ressources","Masterclasses et outils","Outils"],["equipe", isOwner()?"Équipe et partage":"Équipe et exports","Équipe"]);
  return n;
}
function mesTachesOuvertes(){ return TACHES.filter(function(t){ return t.assigneA===ME.email && t.statut!=="Fait"; }); }

/* ================= Composants ================= */
function segChip(s){ return s ? '<span class="seg '+s+'">'+s+' · '+SEGLAB[s]+'</span>' : '<span class="seg none">À diagnostiquer</span>'; }
function feuChip(f){ return '<span class="feu '+(f||"none")+'"><i></i>'+(f||"Pas encore suivi")+'</span>'; }
function stat(s){ return '<span class="status '+(s==="Fait"?"Fait":s==="En cours"?"En":"A")+'">'+s+'</span>'; }
function typeTag(t){ return '<span class="tag '+(t==="rapide"?"quick":t==="essentiel"?"ess":"")+'">'+(TYPES[t]||t)+'</span>'; }
function natTag(n){ return n ? '<span class="tag">'+NATURES[n]+'</span>' : ''; }
function modShort(code){ if(!code||code==="CI") return "Coaching"; if(code==="U0") return "FVE intro"; return code.charAt(0)==="U" ? "FVE U"+code.slice(1) : "TAXAWU "+code; }
function kpi(v,l){ return '<div class="card kpi"><span class="v num">'+v+'</span><span class="l">'+l+'</span></div>'; }
function inf(l,v){ return '<div><span>'+l+'</span>'+esc(v)+'</div>'; }
function radar(n, isPct, n2){
  var W=460,H=300,cx=230,cy=150,R=100, pts=[], pts2=[], axes="", rings="", labels="", MX=isPct?100:5, NR=isPct?4:5, has=function(v){ return isPct ? (v!==null&&v!==undefined) : !!v; };
  for(var r=1;r<=NR;r++){ var ring=[]; for(var i=0;i<8;i++){ var a=-Math.PI/2+i*Math.PI/4; ring.push((cx+R*r/NR*Math.cos(a)).toFixed(1)+","+(cy+R*r/NR*Math.sin(a)).toFixed(1)); }
    rings+='<polygon points="'+ring.join(" ")+'" fill="none" stroke="var(--line)" stroke-width="1"/>'; }
  for(var j=0;j<8;j++){ var a2=-Math.PI/2+j*Math.PI/4, x=cx+R*Math.cos(a2), y=cy+R*Math.sin(a2);
    axes+='<line x1="'+cx+'" y1="'+cy+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="var(--line)"/>';
    var lx=cx+(R+16)*Math.cos(a2), ly=cy+(R+16)*Math.sin(a2), anc=Math.abs(Math.cos(a2))<0.2?"middle":(Math.cos(a2)>0?"start":"end");
    labels+='<text x="'+lx.toFixed(1)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="'+anc+'">'+DIMS[j].court+(n&&has(n[j])?" ("+(isPct?Math.round(n[j])+" %":n[j])+")":"")+'</text>';
    if(n&&has(n[j])) pts.push((cx+R*n[j]/MX*Math.cos(a2)).toFixed(1)+","+(cy+R*n[j]/MX*Math.sin(a2)).toFixed(1));
    if(n2&&has(n2[j])) pts2.push((cx+R*n2[j]/MX*Math.cos(a2)).toFixed(1)+","+(cy+R*n2[j]/MX*Math.sin(a2)).toFixed(1)); }
  var poly2=(n2 && pts2.length===8)?'<polygon points="'+pts2.join(" ")+'" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3"/>':"";
  var poly=(n && pts.length===8)?'<polygon points="'+pts.join(" ")+'" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2"/>':"";
  return '<svg class="radar" viewBox="0 0 '+W+' '+H+'" style="width:100%;max-width:420px" role="img" aria-label="Profil de maturité sur 8 dimensions">'+rings+axes+poly2+poly+labels+'</svg>';
}

/* ================= Écrans : accès ================= */
function vLogin(){
  return '<div class="login"><div class="card"><span class="brand">'+esc(CFG.nomApplication)+'</span><p class="muted">Diagnostic et accompagnement des entreprises · '+esc(CFG.nomStructure)+'</p>'+
    '<button class="btn primary" data-act="signin" style="justify-content:center">Se connecter avec Google</button>'+
    '<p class="small muted" style="text-align:center;margin:12px 0 6px">ou, avec une autre adresse (Hotmail, Outlook, Yahoo, adresse professionnelle…)</p>'+
    '<label class="f">Adresse e-mail<input type="email" id="login_mail" autocomplete="email" inputmode="email" placeholder="prenom.nom@exemple.com"></label>'+
    '<button class="btn" data-act="sendlink" style="justify-content:center">Recevoir un lien de connexion par e-mail</button>'+
    '<p class="small muted">Utilisez l\'adresse que le propriétaire a autorisée. Le lien arrive en quelques minutes : regardez aussi dans les courriers indésirables, puis ouvrez-le sur cet appareil, dans ce navigateur. Après une première connexion avec internet, l\'application fonctionne aussi sans connexion.</p></div></div>';
}
function vRefus(m){
  return '<div class="login"><div class="card"><span class="brand">'+esc(CFG.nomApplication)+'</span>'+
    (m && m.erreur ? '<p>Impossible de vérifier vos droits pour le moment ('+esc(m.erreur)+'). Si c\'est votre première connexion, connectez-vous avec internet.</p>' :
     '<p>Le compte <b>'+esc(DB.user.email)+'</b> n\'a pas encore accès à l\'application.</p><p class="small muted">Demandez au propriétaire de vous ajouter dans « Équipe et partage » avec cette adresse, puis reconnectez-vous.</p>')+
    '<button class="btn" data-act="signout">Changer de compte</button></div></div>';
}

/* ================= Apparence · version 1.12 =================
   Thème, taille du texte et densité : gardés sur l'appareil (localStorage), appliqués avant l'affichage par index.html. */
var THEMES=[
 {id:"auto", nom:"Automatique", desc:"Saloum le jour, Nuit si l'appareil est en mode sombre", c:["#17342C","#F3F5F1","#B8741F","#FFFFFF","#0C1612"]},
 {id:"saloum", nom:"Saloum", desc:"Vert profond et or : l'identité du CADE", c:["#17342C","#F3F5F1","#B8741F","#FFFFFF"]},
 {id:"ocean", nom:"Océan Atlantique", desc:"Bleu marine et turquoise, frais et clair", c:["#14365C","#F2F6FA","#0E8F9B","#FFFFFF"]},
 {id:"sahel", nom:"Terre du Sahel", desc:"Terre cuite et ocre, chaleureux", c:["#7A3B1E","#F7F1EA","#C47F12","#FFFDF9"]},
 {id:"bissap", nom:"Bissap", desc:"Pourpre et rose, élégant", c:["#5B1A4A","#F8F2F6","#B83C70","#FFFFFF"]},
 {id:"ardoise", nom:"Ardoise", desc:"Gris ardoise et bleu vif, sobre et moderne", c:["#2B3445","#F5F6F8","#3B6FE0","#FFFFFF"]},
 {id:"nuit", nom:"Nuit", desc:"Sombre, vert et or : repose les yeux le soir", c:["#0C1612","#111A16","#E2A253","#18231E"], sombre:true},
 {id:"nuitbleue", nom:"Nuit bleue", desc:"Sombre, bleu nuit et turquoise", c:["#0A1220","#0F1724","#4FC3CF","#162133"], sombre:true}
];
function prefApp(k, def){ try{ return localStorage.getItem(k) || def; }catch(e){ return def; } }
function appliquerApparence(){
  var d=document.documentElement, t=prefApp("yk_theme","auto"); if(t==="dark") t="nuit";
  d.setAttribute("data-theme", t); d.setAttribute("data-taille", prefApp("yk_taille","normal")); d.setAttribute("data-densite", prefApp("yk_densite","aeree"));
  var m=document.querySelector('meta[name="theme-color"]'); if(m){ var th=THEMES.filter(function(x){ return x.id===t; })[0]; m.setAttribute("content", th ? th.c[0] : "#17342C"); }
}
function choisirApp(k, v){ try{ localStorage.setItem(k, v); }catch(e){} appliquerApparence(); render(); }
appliquerApparence();
function vApparence(){
  var t=prefApp("yk_theme","auto"); if(t==="dark") t="nuit";
  var ta=prefApp("yk_taille","normal"), de=prefApp("yk_densite","aeree");
  function apercu(c){ var sombre=c.length>4 || false;
    return '<div class="tp" aria-hidden="true"><div class="s" style="background:'+c[0]+'"><i></i><i></i><i></i><i></i></div>'+
      '<div class="m" style="background:'+c[1]+'"><div class="c" style="background:'+c[3]+';box-shadow:0 1px 4px rgba(0,0,0,.12)"><i style="background:'+c[2]+';width:60%"></i><i style="background:rgba(0,0,0,.12);width:85%"></i><i style="background:rgba(0,0,0,.08);width:70%"></i></div>'+
      '<span class="b" style="background:'+c[2]+'"></span></div></div>'; }
  var h='<div><p class="eyebrow">Personnaliser</p><h1>Apparence</h1></div>';
  h+='<p class="muted" style="max-width:72ch">Choisissez le thème, la taille du texte et la densité qui vous conviennent. Le choix est gardé sur cet appareil : chaque membre de l\'équipe peut avoir le sien.</p>';
  h+='<section class="card"><h2>Thème de couleurs</h2><div class="themes">'+THEMES.map(function(x){
      return '<button class="themecard" data-act="theme" data-t="'+x.id+'" aria-pressed="'+(t===x.id)+'">'+apercu(x.c)+
        '<div class="nm"><span>'+esc(x.nom)+'</span>'+(t===x.id?'<span class="ok">✓ Actif</span>':'')+'</div><span class="small muted">'+esc(x.desc)+'</span></button>'; }).join("")+'</div></section>';
  h+='<div class="grid g2"><section class="card"><h2>Taille du texte</h2><p class="small muted">Pour lire plus confortablement, surtout sur grand écran ou en réunion.</p><div class="optrow">'+
    [["normal","Normale"],["confort","Confort"],["grand","Grande"]].map(function(o){ return '<button data-act="taille" data-t="'+o[0]+'" aria-pressed="'+(ta===o[0])+'">'+o[1]+'</button>'; }).join("")+'</div></section>'+
    '<section class="card"><h2>Densité de l\'affichage</h2><p class="small muted">« Compacte » montre plus de lignes à l\'écran, utile pour les longues listes.</p><div class="optrow">'+
    [["aeree","Aérée"],["compacte","Compacte"]].map(function(o){ return '<button data-act="densite" data-t="'+o[0]+'" aria-pressed="'+(de===o[0])+'">'+o[1]+'</button>'; }).join("")+'</div></section></div>';
  h+='<section class="card"><h2>Aperçu</h2><div class="grid g3">'+kpi("1 702 400","FCFA encaissés")+kpi("709","adhérents dans la base")+kpi("12 %","de la cible")+'</div>'+
    '<div class="row"><button class="btn primary" type="button">Bouton principal</button><button class="btn" type="button">Bouton</button><span class="seg A">A · '+esc(SEGLAB.A)+'</span><span class="seg B">B · '+esc(SEGLAB.B)+'</span><span class="seg C">C · '+esc(SEGLAB.C)+'</span>'+feuChip("Vert")+feuChip("Orange")+feuChip("Rouge")+'</div>'+
    '<div class="bar"><span style="width:62%;background:var(--accent)"></span></div></section>';
  return h+'<div class="row"><button class="btn" data-act="themereset">Revenir aux réglages d\'origine</button></div>';
}

/* ================= Tableau de bord ================= */
/* Version 1.11 : parcours des masterclasses dans le portefeuille, comme les six volets FVE.
   Concernées = entreprises dont le PDI comporte une action outillée par la masterclass ; terminées = toutes ces actions faites ;
   potentiel = entreprises diagnostiquées dont le segment la recommande (MC11 : formes collectives seulement). */
/* Version 1.13 : inclusion dans le portefeuille suivi (femmes, jeunes, personnes handicapées, migrants de retour de la FMRRK) */
function vInclusionPortefeuille(L){
  var n=L.length; if(!n) return "";
  var it=[["Femmes promotrices",L.filter(function(e){ return e.genre==="F"; }).length],["Jeunes (moins de 35 ans)",L.filter(function(e){ return e.age==="-35"; }).length],
    ["Promoteurs en situation de handicap",L.filter(function(e){ return e.handicap==="Oui"; }).length],["Migrants de retour (FMRRK)",L.filter(function(e){ return e.migrant==="Oui"; }).length]];
  var nr=L.filter(function(e){ return !e.handicap || !e.migrant; }).length;
  return '<section class="card"><div class="row between"><h2>Inclusion dans le portefeuille</h2><span class="small muted">'+n+' entreprise(s) suivie(s)</span></div><div class="grid g4">'+
    it.map(function(x){ var p=Math.round(x[1]/n*100); return '<div class="card kpi"><span class="v num">'+x[1]+' <span class="small muted">· '+p+' %</span></span><span class="l">'+esc(x[0])+'</span><div class="bar"><span style="width:'+p+'%;background:var(--accent)"></span></div></div>'; }).join("")+'</div>'+
    (nr?'<p class="small muted">'+nr+' fiche(s) sans réponse sur le handicap ou le statut de migrant de retour : à compléter avec « Modifier l\x27identification » sur la fiche de l\x27entreprise, pour des chiffres fiables.</p>':'')+'</section>';
}
function vMcPortefeuille(L){
  var codes=Object.keys(MC), lignes=codes.map(function(c){ var conc=0, fin=0, pot=0;
    L.forEach(function(e){ var A=(e.pdi||[]).filter(function(p){ return mcOf(p)===c; });
      if(A.length){ conc++; if(A.every(function(p){ return p.statut==="Fait"; })) fin++; }
      if(e.notes && MC[c].rec.indexOf(segOf(e))>=0 && (!MC[c].collectif || estCollectif(e.forme))) pot++; });
    return {c:c, conc:conc, fin:fin, pot:pot}; });
  var tc=lignes.reduce(function(s,l){ return s+l.conc; },0), tf=lignes.reduce(function(s,l){ return s+l.fin; },0);
  var h='<section class="card"><div class="row between"><h2>Parcours des masterclasses · MC1 à MC13</h2><span class="small muted">'+tf+' parcours terminé(s) sur '+tc+' prévu(s) dans les PDI</span></div><div class="grid g2" style="gap:6px 24px">';
  lignes.forEach(function(l){ var r=l.conc?l.fin/l.conc:0;
    h+='<div style="display:flex;flex-direction:column;gap:4px"><div class="row between" style="flex-wrap:nowrap"><span class="small" style="min-width:0"><b>'+l.c+'</b> '+esc(MC[l.c].t)+'</span>'+
      '<b class="num small" title="Terminées / concernées par le PDI">'+l.fin+' / '+l.conc+'</b></div><div class="bar"><span style="width:'+(r*100)+'%;background:var(--good)"></span></div>'+
      '<span class="small muted">'+(l.conc?Math.round(r*100)+' % terminé · ':'Aucune action de PDI liée · ')+l.pot+' entreprise(s) diagnostiquée(s) du segment visé</span></div>'; });
  return h+'</div><p class="small muted">Concernées : entreprises dont le PDI contient une action outillée par la masterclass. Terminées : toutes ces actions sont faites. Le potentiel indique les entreprises dont le segment est visé par la masterclass (MC11 : GIE, coopératives et associations).</p></section>';
}
function vTableau(){
  var L=ENT, diag=L.filter(function(e){return e.notes;}), pdi=L.filter(function(e){return e.pdiValide;});
  var vm=0; L.forEach(function(e){ (e.visites||[]).forEach(function(v){ if(v.date.slice(0,7)===TODAY.slice(0,7)) vm++; }); });
  var seg={A:0,B:0,C:0}; diag.forEach(function(e){ seg[segOf(e)]++; });
  var feux={Vert:0,Orange:0,Rouge:0}; L.forEach(function(e){ if(e.feu) feux[e.feu]++; });
  var need={}; L.forEach(function(e){ if(!e.pdi) return; var seen={}; e.pdi.forEach(function(p){ if(p.module && p.module!=="CI" && p.statut!=="Fait" && !seen[p.module]){ seen[p.module]=1; need[p.module]=(need[p.module]||0)+1; } }); });
  var needs=Object.keys(need).sort(function(a,b){ return need[b]-need[a]; });
  var vol=VOLETS.map(function(){ return {o:0,app:0}; });
  diag.forEach(function(e){ (e.volets||[]).forEach(function(s,i){ if(s!=="Non applicable"){ vol[i].app++; if(s==="Obtenu") vol[i].o++; } }); });
  var alerts=[];
  L.forEach(function(e){
    if(!e.notes) return;
    if(e.feu==="Rouge") alerts.push([e,"Rouge","Feu rouge au dernier suivi"]);
    var lv=lastVisit(e); if(!lv || days(lv,TODAY)>45) alerts.push([e,"Orange","Aucune visite depuis "+(lv?days(lv,TODAY)+" jours":"le diagnostic")]);
    if(e.pdi){ var late=e.pdi.filter(function(p){return p.statut!=="Fait" && p.echeance<TODAY;}).length; if(late) alerts.push([e,"Orange",late+" action(s) du PDI en retard"]); } });
  var aDiag=L.length-diag.length, maxs=Math.max(1,seg.A,seg.B,seg.C), maxn=needs.length?need[needs[0]]:1;
  var mt=mesTachesOuvertes().sort(function(a,b){ return (a.echeance||"9")<(b.echeance||"9")?-1:1; });
  var h='<div class="row between"><div><p class="eyebrow">'+(isOwner()?"Mon portefeuille":"Portefeuille "+esc(CFG.nomStructure))+'</p><h1>Tableau de bord</h1></div><button class="btn primary" data-act="go" data-v="entreprises">Voir les entreprises</button></div>';
  if(!L.length && canCreate()) h+='<section class="card"><h2>Bienvenue</h2><p>Aucune entreprise pour l\'instant. Commencez par importer l\'export « Liste des adhérents » de la plateforme CCIAK, ou enregistrez une entreprise.</p><div class="row"><button class="btn primary" data-act="go" data-v="entreprises">Importer ou enregistrer des entreprises</button></div></section>';
  h+='<div class="grid g4">'+kpi(L.length,"entreprises suivies")+kpi(diag.length+" / "+L.length,"diagnostics réalisés")+kpi(pdi.length,"PDI validés")+kpi(vm,"visites ce mois-ci")+'</div>';
  if(canCreate()){
    h+='<section class="card"><div class="row between"><h2>Mes tâches en cours</h2><button class="btn ghost sm" data-act="go" data-v="taches">Toutes les tâches ›</button></div>';
    if(!mt.length) h+='<p class="empty">Aucune tâche ouverte qui vous est attribuée.</p>';
    mt.slice(0,6).forEach(function(t){ var late=t.echeance && t.echeance<TODAY; h+='<div class="alert" data-act="go" data-v="taches" role="button" tabindex="0">'+feuChip(late?"Rouge":t.statut==="En cours"?"Orange":"Vert").replace(/<\/i>[^<]*<\/span>/,"</i></span>")+'<div style="flex:1;min-width:0"><b>'+esc(t.titre)+'</b><div class="small muted">'+esc(t.type)+(t.entrepriseNom?" · "+esc(t.entrepriseNom):"")+' · échéance '+fd(t.echeance)+(late?' <b class="ko">en retard</b>':'')+'</div></div><span class="small muted">'+esc(t.statut)+'</span></div>'; });
    h+='</section>';
  }
  h+='<div class="grid g2"><section class="card"><div class="row between"><h2>Besoins de formation du portefeuille</h2><span class="small muted">actions non terminées</span></div>';
  if(!needs.length) h+='<p class="empty">Aucun besoin de formation en cours.</p>';
  needs.forEach(function(c){ h+='<div style="display:flex;flex-direction:column;gap:4px"><div class="row between" style="flex-wrap:nowrap"><span class="small" style="min-width:0">'+esc(MOD[c])+'</span><b class="num">'+need[c]+'</b></div><div class="bar"><span style="width:'+(need[c]/maxn*100)+'%;background:var(--accent)"></span></div></div>'; });
  h+='</section><section class="card"><h2>Formalisation · six volets FVE</h2>';
  VOLETS.forEach(function(V,i){ var r=vol[i].app?vol[i].o/vol[i].app:0; h+='<div style="display:flex;flex-direction:column;gap:4px"><div class="row between"><span class="small">'+V.nom+' <span class="muted">('+modShort(V.u)+')</span></span><b class="num small">'+vol[i].o+' / '+vol[i].app+'</b></div><div class="bar"><span style="width:'+(r*100)+'%;background:var(--good)"></span></div></div>'; });
  h+='</section></div>'+vInclusionPortefeuille(L)+vMcPortefeuille(L)+'<div class="grid g2"><section class="card"><h2>Segments d\'encadrement</h2>';
  ["A","B","C"].forEach(function(s){ h+='<div style="display:flex;flex-direction:column;gap:4px"><div class="row between"><span>'+segChip(s)+'</span><b class="num">'+seg[s]+'</b></div><div class="bar"><span style="width:'+(seg[s]/maxs*100)+'%;background:var(--seg'+s+')"></span></div></div>'; });
  h+='<p class="small muted">'+aDiag+' entreprise(s) encore à diagnostiquer.</p></section><section class="card"><h2>Suivi trimestriel</h2>';
  ["Vert","Orange","Rouge"].forEach(function(f){ h+='<div class="row between">'+feuChip(f)+'<b class="num">'+feux[f]+'</b></div>'; });
  h+='<p class="small muted">Vert : dans les temps · Orange : retard rattrapable · Rouge : blocage.</p></section></div>';
  h+='<section class="card"><div class="row between"><h2>À traiter en priorité</h2><span class="small muted">'+alerts.length+' point(s)</span></div>';
  if(!alerts.length) h+='<p class="empty">Rien d\'urgent pour le moment.</p>';
  alerts.slice(0,10).forEach(function(a){ h+='<div class="alert" data-act="fiche" data-id="'+esc(a[0].id)+'" role="button" tabindex="0"><span class="feu '+a[1]+'"><i></i></span><div style="flex:1;min-width:0"><b>'+esc(a[0].nom)+'</b><div class="small muted">'+a[2]+(isOwner()&&a[0].conseiller!==OWNER?" · "+esc(court(a[0].conseiller)):"")+'</div></div><span class="small muted">Ouvrir ›</span></div>'; });
  h+='</section>';
  if(MEMBRES.length){
    h+='<section class="card"><h2>Charge par conseiller</h2><div class="tablewrap"><table><thead><tr><th>Conseiller</th><th>Entreprises</th><th>Diagnostiquées</th><th>Tâches ouvertes</th><th class="hide-sm">Tâches en retard</th></tr></thead><tbody>';
    conseillers().forEach(function(c){ var l=ENT.filter(function(e){return e.conseiller===c.email;}), tk=TACHES.filter(function(t){return t.assigneA===c.email && t.statut!=="Fait";});
      h+='<tr><td><b>'+esc(cLab(c))+'</b></td><td class="num">'+l.length+'</td><td class="num">'+l.filter(function(e){return e.notes;}).length+'</td><td class="num">'+tk.length+'</td><td class="hide-sm num">'+tk.filter(function(t){return t.echeance&&t.echeance<TODAY;}).length+'</td></tr>'; });
    h+='</tbody></table></div></section>';
  }
  return h;
}

/* ================= Entreprises ================= */
function vEntreprises(){
  var retirees=ENT_ALL.filter(function(e){ return e.horsSuivi; }), cohs={}; ENT.forEach(function(e){ if(e.cohorte) cohs[e.cohorte]=1; });
  var L=(S.f.ret?retirees:ENT).filter(function(e){
    if(S.f.coh && String(e.cohorte||"")!==S.f.coh) return false;
    var q=cle(S.f.q); if(q && cle([e.nom,e.org,e.prom,e.id,e.commune,e.activite].filter(Boolean).join(" ")).indexOf(q)<0) return false;
    if(S.f.seg && S.f.seg!==(segOf(e)||"none")) return false;
    if(S.f.feu && (e.feu||"none")!==S.f.feu) return false;
    if(S.f.cons && e.conseiller!==S.f.cons) return false; return true; }).sort(function(a,b){ return a.nom<b.nom?-1:1; });
  var h='<div class="row between"><div><p class="eyebrow">'+ENT.length+' entreprise(s) suivie(s) par le programme</p><h1>'+(S.f.ret?"Entreprises retirées du suivi":"Entreprises suivies")+'</h1></div><div class="row">'+
    '<button class="btn" data-act="modele">Modèle Excel</button>'+
    (isOwner()?(ENT_ALL.some(function(x){ return x.demo; })?'<button class="btn ghost danger" data-act="demodel">Supprimer les entreprises fictives</button>':'<button class="btn ghost" data-act="demoadd" title="Trois entreprises fictives avec diagnostic, PDI et plan d\'actions, pour vérifier les écrans et les rapports. Supprimables ensuite.">Charger 3 entreprises fictives</button>'):'')+
    (isOwner()?'<label class="btn file-btn" title="Pour les seules entreprises suivies. Les adhérents s\'importent dans Activités CADE › Base des adhérents.">Importer des entreprises suivies<input type="file" id="fimport" accept=".xls,.xlsx,.csv,.htm,.html"></label>':'')+
    (canCreate()?'<button class="btn primary" data-act="newent">+ Nouvelle entreprise</button>':'')+'</div></div>';
  if(S.imp) h+=vImport();
  if(S.confirmDemo) h+='<div class="confirm"><p>Les '+ENT_ALL.filter(function(x){ return x.demo; }).length+' entreprises fictives (matricules DEMO-…) et leurs diagnostics seront supprimés de la base. Les autres entreprises ne sont pas touchées.</p><div class="row"><button class="btn danger" data-act="demodelok">Supprimer</button><button class="btn" data-act="demodelno">Annuler</button></div></div>';
  h+='<p class="small muted">Les entreprises suivies sont choisies dans la base des adhérents (Activités CADE › Base des adhérents › « Inscrire au programme »).'+(retirees.length||S.f.ret?' <a href="#" data-act="fret">'+(S.f.ret?"Revenir aux entreprises suivies":"Voir les "+retirees.length+" entreprise(s) retirée(s) du suivi")+'</a>':'')+'</p>';
  h+='<div class="card"><div class="filters" style="grid-template-columns:2fr 1fr 1fr'+(Object.keys(cohs).length?' 1fr':'')+(MEMBRES.length?' 1fr':'')+'"><label class="f s">Rechercher<input type="search" id="fq" value="'+esc(S.f.q)+'" placeholder="Nom, promoteur, matricule, commune, activité"></label>'+
    '<label class="f">Segment<select id="fseg"><option value="">Tous</option><option value="A">A · Structuration</option><option value="B">B · Consolidation</option><option value="C">C · Croissance</option><option value="none">À diagnostiquer</option></select></label>'+
    '<label class="f">Feu<select id="ffeu"><option value="">Tous</option><option>Vert</option><option>Orange</option><option>Rouge</option><option value="none">Pas encore suivi</option></select></label>'+
    (Object.keys(cohs).length?'<label class="f">Cohorte<select id="fcoh"><option value="">Toutes</option>'+Object.keys(cohs).sort().map(function(c){ return '<option'+(S.f.coh===c?" selected":"")+'>'+esc(c)+'</option>'; }).join("")+'</select></label>':'')+
    (MEMBRES.length?'<label class="f">Conseiller<select id="fcons"><option value="">Tous</option>'+conseillers().map(function(c){return '<option value="'+esc(c.email)+'">'+esc(cLab(c))+'</option>';}).join("")+'</select></label>':'')+'</div></div>';
  h+='<div class="card" style="padding:0"><div class="tablewrap"><table><thead><tr><th>Entreprise</th><th>Segment</th><th>Feu</th><th class="hide-sm">Activité</th><th class="hide-sm">Commune</th>'+(MEMBRES.length?'<th class="hide-sm">Conseiller</th>':'')+'<th class="hide-sm">Dernière visite</th></tr></thead><tbody>';
  if(!L.length) h+='<tr><td colspan="7" class="empty">'+(S.f.ret?"Aucune entreprise retirée du suivi.":ENT.length?"Aucune entreprise ne correspond à ces filtres.":"Aucune entreprise suivie pour le moment : inscrivez-en depuis la base des adhérents.")+'</td></tr>';
  L.forEach(function(e){ h+='<tr class="click" data-act="fiche" data-id="'+esc(e.id)+'" tabindex="0"><td><b>'+esc(e.nom)+'</b><div class="small muted">'+esc(e.prom)+' · '+esc(e.id)+(e.cohorte?' · cohorte '+esc(e.cohorte):'')+(e.horsSuivi?' · retirée le '+fd(e.horsSuivi.date):'')+'</div></td><td>'+segChip(segOf(e))+'</td><td>'+feuChip(e.feu)+'</td><td class="hide-sm">'+esc(e.activite||e.secteur)+'</td><td class="hide-sm">'+esc(e.commune)+'</td>'+(MEMBRES.length?'<td class="hide-sm">'+esc(court(e.conseiller))+'</td>':'')+'<td class="hide-sm">'+fd(lastVisit(e))+'</td></tr>'; });
  return h+'</tbody></table></div></div>';
}

/* ---- Import ---- */
var CHAMPS_EXPORT = [["dateIns","date d'inscription"],["prenom","prénom"],["nomP","nom"],["tel","téléphone"],["adresse","adresse"],["commune","commune"],["activite","activité"],["nom","raison sociale"],["org","organisation"],["coach","coach"]];
function preparerImport(res){
  var R={nouveaux:[], maj:[], conflits:[], inchanges:0, erreurs:res.erreurs||[], partages:[]};
  var seen={};
  res.lignes.forEach(function(x){
    if(seen[x.id]){ R.erreurs.push({ligne:"—", nom:x.nom, probleme:"matricule présent deux fois dans le fichier"}); return; } seen[x.id]=1;
    var e=byId(x.id);
    if(!e){ R.nouveaux.push(x); return; }
    var chg=[], conf=[];
    CHAMPS_EXPORT.forEach(function(c){ var k=c[0], nv=x[k]||"", ov=e[k]||"";
      if(String(nv)===String(ov) || !nv) return;
      if(!ov || (e.imp && String(e.imp[k]||"")===String(ov))) chg.push(k); else conf.push({k:k, lab:c[1], app:ov, exp:nv}); });
    var compAdd=Object.keys(x.comp||{}).filter(function(k){ return e[k]==null || e[k]===""; });
    if(chg.length || compAdd.length) R.maj.push({x:x, champs:chg, comp:compAdd});
    else if(!conf.length) R.inchanges++;
    conf.forEach(function(c){ R.conflits.push({id:x.id, nom:e.nom, k:c.k, lab:c.lab, app:c.app, exp:c.exp, choix:"app"}); });
  });
  var tels={}; ENT.concat(R.nouveaux).forEach(function(e){ var k=telCle(e.tel); if(k.length===9){ (tels[k]=tels[k]||[]).push(e.id); } });
  Object.keys(tels).forEach(function(k){ var ids=tels[k].filter(function(v,i,a){return a.indexOf(v)===i;}); if(ids.length>1) R.partages.push(ids); });
  return R;
}
function vImport(){
  var R=S.imp;
  var h='<section class="card"><div class="row between"><h2>Import · '+esc(R.fichier)+'</h2><button class="btn ghost sm" data-act="closeimp">Annuler</button></div>'+
    '<div class="grid g4">'+kpi(R.nouveaux.length,"nouvelles entreprises")+kpi(R.maj.length,"fiches à compléter ou mettre à jour")+kpi(R.inchanges,"déjà à jour")+kpi(R.conflits.length,"différences à arbitrer")+'</div>'+
    '<p class="small muted">Le matricule sert de clé : aucune fiche n\'est créée en double. Diagnostics, PDI, visites et informations complémentaires déjà saisies ne sont jamais écrasés.</p>';
  if(R.conflits.length){ h+='<h3>Différences entre l\'application et le fichier</h3>';
    R.conflits.forEach(function(c,i){ h+='<div class="rule row between"><span><b>'+esc(c.nom)+'</b> · '+c.lab+' : application « '+esc(c.app)+' », fichier « '+esc(c.exp)+' »</span><span class="choice"><label><input type="radio" name="cf'+i+'" data-conf="'+i+'" value="app"'+(c.choix==="app"?" checked":"")+'>Garder l\'application</label><label><input type="radio" name="cf'+i+'" data-conf="'+i+'" value="exp"'+(c.choix==="exp"?" checked":"")+'>Prendre le fichier</label></span></div>'; }); }
  if(R.partages.length) h+='<p class="small"><b>Téléphones partagés par plusieurs fiches :</b> '+R.partages.map(function(g){return g.join(", ");}).join(" ; ")+'. Vérifiez s\'il s\'agit du même promoteur.</p>';
  if(R.erreurs.length) h+='<p class="small"><b>Lignes à vérifier :</b> '+R.erreurs.map(function(e){ return "ligne "+e.ligne+" ("+esc(e.nom)+") : "+e.probleme; }).join(" ; ")+'.</p>';
  h+='<div class="row between"><span class="small muted">Les nouvelles entreprises vous sont attribuées ; vous pourrez les réattribuer à un conseiller.</span><button class="btn primary" data-act="doimport">Confirmer l\'import</button></div></section>';
  return h;
}
function appliquerImport(){
  var R=S.imp, n=0, m=0, c=0;
  R.nouveaux.forEach(function(x){
    var e=nouvelleEnt({id:x.id});
    CHAMPS_EXPORT.forEach(function(k){ e[k[0]]=x[k[0]]||""; }); e.prom=x.prom;
    e.dept=x.comp.dept||deptDe(x.commune); e.secteur=x.comp.secteur||filiereDe(x.activite); e.forme=x.comp.forme||formeDe(x.nom,x.org);
    Object.keys(x.comp).forEach(function(k){ if(e[k]==null || e[k]==="") e[k]=x.comp[k]; });
    e.imp={}; CHAMPS_EXPORT.forEach(function(k){ e.imp[k[0]]=x[k[0]]||""; }); e.imp.date=TODAY;
    e.hist=[{date:TODAY, auteur:ME.email, champs:["Créée par import ("+R.fichier+")"]}];
    saveEnt(e); n++; });
  R.maj.forEach(function(u){ var e=byId(u.x.id); u.champs.forEach(function(k){ e[k]=u.x[k]; }); u.comp.forEach(function(k){ e[k]=u.x.comp[k]; });
    if(u.champs.indexOf("prenom")>=0||u.champs.indexOf("nomP")>=0) e.prom=(e.prenom+" "+e.nomP).trim();
    if(!e.dept) e.dept=deptDe(e.commune);
    e.imp=e.imp||{}; CHAMPS_EXPORT.forEach(function(k){ e.imp[k[0]]=u.x[k[0]]||""; }); e.imp.date=TODAY;
    e.hist=(e.hist||[]).concat([{date:TODAY, auteur:ME.email, champs:u.champs.map(function(k){ return k; }).concat(u.comp).concat(["(import)"])}]); saveEnt(e); m++; });
  R.conflits.forEach(function(cf){ var e=byId(cf.id); e.imp=e.imp||{}; e.imp[cf.k]=cf.exp;
    if(cf.choix==="exp"){ e[cf.k]=cf.exp; if(cf.k==="prenom"||cf.k==="nomP") e.prom=(e.prenom+" "+e.nomP).trim(); e.hist=(e.hist||[]).concat([{date:TODAY, auteur:ME.email, champs:[cf.lab+" (repris du fichier)"]}]); c++; }
    saveEnt(e); });
  journal("import", null, "Import « "+R.fichier+" » : "+n+" nouvelle(s), "+m+" mise(s) à jour, "+c+" valeur(s) reprise(s) du fichier");
  S.imp=null; toast("Import terminé : "+n+" nouvelle(s) entreprise(s), "+m+" fiche(s) mise(s) à jour."); render();
}

/* ---- Formulaire entreprise ---- */
var ENT_FIELDS=[["id","Matricule CCIAK","text","Ex. : AG2026030068 (vide si inconnu)"],["dateIns","Date d'inscription","date"],["nom","Raison sociale *","text"],["org","Organisation (nom usuel ou sigle)","text"],
  ["prenom","Prénom du promoteur *","text"],["nomP","Nom du promoteur *","text"],["tel","Téléphone","text","+221 77 000 00 00"],["adresse","Adresse","text"],["commune","Commune","text"],
  ["dept","Département","sel",DEPTS],["activite","Activité (libellé CCIAK)","text"],["secteur","Filière normalisée","sel",FILIERES],
  ["genre","Genre du promoteur","sel",[["F","Femme"],["H","Homme"]]],["age","Tranche d'âge","sel",[["-35","Moins de 35 ans"],["35-50","35 à 50 ans"],["50+","Plus de 50 ans"]]],
  ["handicap","Promoteur en situation de handicap","sel",[["Oui","Oui"],["Non","Non"]]],["migrant","Migrant de retour (FMRRK)","sel",[["Oui","Oui"],["Non","Non"]]],
  ["forme","Forme juridique","sel",FORMES],["ninea","NINEA","text"],["rccm","RCCM","sel",["Oui","Non","En cours"]],["effP","Effectif permanent","number"],["effT","Effectif temporaire / apprentis","number"],
  ["programme","Programme d'origine","text"],["vague","Vague","text"]];
function vEntForm(){
  var n=S.newEnt, ed=!!S.editId;
  var h='<button class="linkbtn" data-act="'+(ed?'fiche" data-id="'+esc(S.editId):'go" data-v="entreprises')+'">‹ '+(ed?"Retour à la fiche":"Retour aux entreprises")+'</button><div><p class="eyebrow">'+(ed?"Modification":"Enregistrement direct")+'</p><h1>'+(ed?"Modifier l'identification":"Nouvelle entreprise")+'</h1></div>';
  if(S.dup){ h+='<div class="warnbox"><b>Cette entreprise existe peut-être déjà</b>';
    S.dup.forEach(function(d){ h+='<div class="row between"><span>'+esc(d.e.nom)+' · '+esc(d.e.id)+' <span class="muted small">('+d.why+')</span></span><button class="btn sm" data-act="fiche" data-id="'+esc(d.e.id)+'">Ouvrir cette fiche</button></div>'; });
    h+='<div class="row"><button class="btn" data-act="savent" data-force="1">Enregistrer quand même</button></div></div>'; }
  h+='<section class="card"><p class="small muted">Les premiers champs reprennent les colonnes de l\'export CCIAK ; les suivants sont les informations complémentaires du CADE.</p><div class="grid g3">';
  ENT_FIELDS.forEach(function(f){ var id=f[0], v=n[id]==null?"":n[id];
    if(ed && id==="id") { h+='<label class="f">'+f[1]+'<input type="text" id="ne_id" value="'+esc(v)+'" disabled></label>'; return; }
    if(f[2]==="sel") h+='<label class="f">'+f[1]+'<select id="ne_'+id+'"><option value="">Choisir…</option>'+f[3].map(function(o){ var val=Array.isArray(o)?o[0]:o, tx=Array.isArray(o)?o[1]:o; return '<option value="'+esc(val)+'"'+(String(v)===val?" selected":"")+'>'+esc(tx)+'</option>'; }).join("")+'</select></label>';
    else h+='<label class="f">'+f[1]+'<input type="'+f[2]+'" id="ne_'+id+'" value="'+esc(v)+'"'+(f[3]?' placeholder="'+f[3]+'"':'')+'></label>'; });
  h+='</div><p class="small muted">'+(ed?"Le matricule ne se modifie pas : c'est la clé qui relie la fiche aux exports CCIAK. Chaque modification est datée dans l'historique.":"L'application vérifie qu'aucune fiche n'a le même matricule, le même NINEA, le même téléphone ou un nom très proche. Sans matricule, l'entreprise reçoit un identifiant provisoire ; vous pourrez la fusionner au prochain import.")+'</p>'+
    '<div class="row between"><span></span><button class="btn primary" data-act="savent">'+(ed?"Enregistrer les modifications":"Enregistrer l'entreprise")+'</button></div></section>';
  return h;
}
function saveEntForm(force){
  var n=S.newEnt;
  ["nom","prenom","nomP"].forEach(function(k){ n[k]=String(n[k]||"").trim(); });
  if(!n.nom || !(n.prenom||n.nomP)){ toast("Renseignez au moins la raison sociale et le nom du promoteur."); return; }
  if(n.id) n.id=String(n.id).trim().toUpperCase();
  if(!force){
    var dups=[]; ENT.forEach(function(e){ if(e.id===S.editId) return; var why=null;
      if(n.id && e.id===n.id) why="même matricule";
      else if(n.ninea && e.ninea && String(n.ninea).replace(/\s/g,"")===String(e.ninea).replace(/\s/g,"")) why="même NINEA";
      else if(n.tel && telCle(n.tel).length===9 && telCle(n.tel)===telCle(e.tel)) why="même téléphone";
      else if(!S.editId){ var a1=norm(n.nom), b1=norm(e.nom); if(a1.length>3 && b1.length>3 && (a1.indexOf(b1)>=0 || b1.indexOf(a1)>=0)) why="nom très proche"; }
      if(why) dups.push({e:e,why:why}); });
    if(S.editId===null && n.id && byId(n.id)){ toast("Ce matricule existe déjà."); }
    if(dups.length){ S.dup=dups; render(); window.scrollTo(0,0); return; } }
  if(!S.editId && n.id && byId(n.id)){ toast("Ce matricule existe déjà : ouvrez la fiche existante."); return; }
  n.tel=telNorm(n.tel); n.prom=((n.prenom||"")+" "+(n.nomP||"")).trim();
  if(!n.dept && n.commune) n.dept=deptDe(n.commune);
  if(S.editId){
    var e=byId(S.editId), ch=[];
    ENT_FIELDS.concat([["prom","Promoteur"]]).forEach(function(f){ var k=f[0]; if(k==="id") return; var nv=n[k]; if(f[2]==="number") nv=(nv===""||nv==null)?null:Number(nv);
      if(String(e[k]==null?"":e[k])!==String(nv==null?"":nv)){ if(k!=="prom") ch.push(f[1].replace(" *","")); e[k]=nv; } });
    if(ch.length){ e.hist=(e.hist||[]).concat([{date:TODAY, auteur:ME.email, champs:ch}]); saveEnt(e); journal("entreprise_modifiee", e, "Identification modifiée : "+ch.join(", ")); }
    var id=e.id; S.editId=null; S.newEnt=null; S.dup=null; toast(ch.length?"Identification mise à jour.":"Aucune modification."); go("fiche", id); return;
  }
  var id2 = n.id || ("PROV-"+Date.now().toString(36).toUpperCase());
  var ne = nouvelleEnt({id:id2});
  ENT_FIELDS.forEach(function(f){ var k=f[0]; if(n[k]!=null && n[k]!=="") ne[k]= f[2]==="number"?Number(n[k]):n[k]; });
  ne.id=id2; ne.prom=n.prom; if(!ne.secteur && ne.activite) ne.secteur=filiereDe(ne.activite); if(!ne.forme) ne.forme=formeDe(ne.nom, ne.org);
  ne.hist=[{date:TODAY, auteur:ME.email, champs:["Créée dans l'application"]}];
  saveEnt(ne); journal("entreprise_creee", ne, "Entreprise enregistrée");
  ENT.push(ne); ENT_ALL.push(ne); S.newEnt=null; S.dup=null; toast("Entreprise enregistrée ("+id2+")."); go("fiche", id2);
}

/* ================= Fiche entreprise ================= */
function vFiche(){
  var e=byId(S.id); if(!e) return '<button class="linkbtn" data-act="go" data-v="entreprises">‹ Retour aux entreprises</button><p>Entreprise introuvable.</p>';
  var s=segOf(e), ce=canEdit(e);
  var h='<button class="linkbtn" data-act="go" data-v="entreprises">‹ Retour aux entreprises</button>';
  h+='<div class="row between"><div><p class="eyebrow">'+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1><div class="row" style="margin-top:6px">'+segChip(s)+feuChip(e.feu)+'</div></div><div class="row">'+
    (ce?'<button class="btn primary" data-act="newdiag" data-id="'+esc(e.id)+'">'+(getDraft(e.id)||(e.grille===3&&e.pct)?"Ouvrir le dossier de diagnostic":e.notes?"Refaire le diagnostic":"Démarrer le diagnostic")+'</button>':'')+
    (e.pdi?'<button class="btn" data-act="pdi" data-id="'+esc(e.id)+'">'+(ce?"Voir le PDI":"Consulter le PDI")+'</button>':'')+
    (e.pdi&&ce?'<button class="btn" data-act="visite" data-id="'+esc(e.id)+'">Nouvelle visite</button>':'')+
    (isMgr()&&!e.horsSuivi&&S.retrait!==e.id?'<button class="btn ghost" data-act="retirer" data-id="'+esc(e.id)+'">Retirer du suivi</button>':'')+'</div></div>';
  if(S.retrait===e.id) h+='<div class="confirm"><p>L\'entreprise quittera la liste des entreprises suivies. Sa fiche, ses diagnostics et son PDI sont conservés, et elle reste dans la base des adhérents.</p><label class="f">Motif (obligatoire)<input type="text" id="rmotif" placeholder="Ex. : fin de parcours, promoteur indisponible, changement de cohorte"></label><div class="row"><button class="btn sm ghost" data-act="retirerno">Retour</button><button class="btn sm danger" data-act="retirerok" data-id="'+esc(e.id)+'">Retirer du suivi</button></div></div>';
  if(e.horsSuivi) h+='<p class="ro-banner">Retirée du suivi le '+fd(e.horsSuivi.date)+' par '+esc(court(e.horsSuivi.par))+' · motif : '+esc(e.horsSuivi.motif||"—")+'. '+(isMgr()?'<button class="btn sm" data-act="reintegrer" data-id="'+esc(e.id)+'">Réintégrer au suivi</button>':'')+'</p>';
  if(!ce && canCreate()) h+='<p class="ro-banner">Cette entreprise est suivie par '+esc(membreNom(e.conseiller))+'. Vous pouvez la consulter ; pour la modifier, le propriétaire doit vous l\'attribuer.</p>';
  var hl=(e.hist||[]).length?e.hist[e.hist.length-1]:null;
  h+='<section class="card"><div class="row between"><h2>Identification</h2>'+(ce?'<button class="btn sm" data-act="editent" data-id="'+esc(e.id)+'">Modifier l\'identification</button>':'')+'</div><div class="info">'+
    inf("Matricule CCIAK",e.id)+inf("Date d'inscription",fd(e.dateIns))+(e.cohorte?inf("Cohorte du programme",e.cohorte+(e.suiviDepuis?" · suivie depuis le "+fd(e.suiviDepuis):"")):"")+inf("Organisation",e.org||"—")+
    inf("Promoteur",(e.prom||(e.genre||e.age?"Nom non renseigné":""))+(e.genre||e.age?" ("+[e.genre==="F"?"femme":e.genre==="H"?"homme":"",AGES[e.age]?AGES[e.age].toLowerCase():""].filter(Boolean).join(", ")+")":""))+
    ((e.handicap==="Oui"||e.migrant==="Oui")?inf("Inclusion",[e.handicap==="Oui"?"Promoteur en situation de handicap":"",e.migrant==="Oui"?"Migrant de retour (FMRRK)":""].filter(Boolean).join(" · ")):"")+
    inf("Téléphone",e.tel||"—")+inf("Adresse",e.adresse||"—")+inf("Commune · département",(e.commune||"—")+" · "+(e.dept||"—"))+inf("Activité",e.activite||"—")+inf("Filière",e.secteur||"—")+
    inf("Forme juridique",e.forme||"—")+inf("NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—"))+inf("Effectifs (permanents · temporaires)",(e.effP==null?"—":e.effP)+" · "+(e.effT==null?"—":e.effT))+
    (e.anneeCreation?inf("Année de création",e.anneeCreation):"")+((e.effF!=null||e.effH!=null)?inf("Effectif (femmes · hommes)",(e.effF==null?"—":e.effF)+" · "+(e.effH==null?"—":e.effH)):"")+(e.caAnnuel!=null?inf("Chiffre d'affaires annuel estimé",money(e.caAnnuel)):"")+'</div>';
  if(isMgr()) h+='<label class="f" style="max-width:360px">Conseiller référent<select id="reassign">'+conseillers().map(function(c){ return '<option value="'+esc(c.email)+'"'+(c.email===e.conseiller?" selected":"")+'>'+esc(cLab(c))+'</option>'; }).join("")+'</select></label>';
  else h+='<p class="small muted">Conseiller référent : '+esc(membreNom(e.conseiller))+'</p>';
  if(hl) h+='<p class="small muted">Dernière modification le '+fd(hl.date)+(hl.auteur?" par "+esc(court(hl.auteur)):"")+(hl.champs&&hl.champs.length?" : "+esc(hl.champs.join(", ")):"")+'.</p>';
  h+='</section>';
  if(e.fin && (e.fin.caMois!=null || e.fin.tranche)){ var lastCA=null; (e.visites||[]).forEach(function(v){ if(v.ca) lastCA=v; });
    h+='<section class="card"><div class="row between"><h2>Chiffres clés déclarés</h2><span class="small muted">Situation de référence · '+esc(e.fin.source||"")+'</span></div><div class="info">'+
      inf("Chiffre d'affaires mensuel",money(e.fin.caMois))+inf("Chiffre d'affaires sur 12 mois",e.fin.tranche||"—")+inf("Charges mensuelles",money(e.fin.charges))+inf("Bénéfice mensuel estimé",money(benef(e.fin)))+
      (lastCA?inf("Dernier CA mensuel relevé ("+fd(lastCA.date)+")",money(lastCA.ca)+(e.fin.caMois?" · "+(lastCA.ca>=e.fin.caMois?"+":"")+Math.round((lastCA.ca/e.fin.caMois-1)*100)+" %":"")):"")+'</div></section>'; }
  var tk=TACHES.filter(function(t){ return t.entrepriseId===e.id && t.statut!=="Fait"; });
  if(tk.length){ h+='<section class="card"><h2>Tâches en cours sur cette entreprise</h2>'; tk.forEach(function(t){ h+='<div class="row between"><span><b>'+esc(t.titre)+'</b> <span class="small muted">· '+esc(court(t.assigneA))+' · échéance '+fd(t.echeance)+'</span></span>'+stat(t.statut)+'</div>'; }); h+='</section>'; }
  if(!e.notes){ h+='<section class="card"><h2>Profil de maturité</h2><p class="empty">Pas encore de diagnostic. Il se fait sur site et fonctionne sans connexion.</p></section>'; return h+vHistDiag(e)+vDelete(e); }
  if(e.grille===3 && e.pct){ h+=profil3HTML(e)+planFicheHTML(e); }
  else if(e.grille===2 && e.pct){ var gsc=scoreGlobal(e.pct), mt=maturite(gsc);
    h+='<div class="grid g2"><section class="card"><div class="row between"><h2>Profil de maturité</h2><span class="small muted">Diagnostic du '+fd(e.diagDate)+'</span></div>'+radar(e.pct,true)+
      '<p class="small">Score global <b class="num">'+pc(gsc)+'</b>'+(mt?' · <b>'+mt.nom+'</b> : '+mt.txt:'')+' '+segReasonV2(e.pct)+(e.override?' Segment retenu par le conseiller : '+e.override+(e.overj?' ('+esc(e.overj)+')':'')+'.':'')+'</p>'+
      '<button class="btn sm ghost" data-act="printdiag" data-id="'+esc(e.id)+'">Imprimer la fiche de diagnostic</button></section>';
  } else
  h+='<div class="grid g2"><section class="card"><div class="row between"><h2>Profil de maturité</h2><span class="small muted">Diagnostic du '+fd(e.diagDate)+' · ancienne grille</span></div>'+radar(e.notes)+
    '<p class="small">Moyenne <b class="num">'+nf(moyenne(e.notes))+' / 5</b>. '+segReason(e.notes,e.projet)+(e.override?' Segment retenu par le conseiller : '+e.override+'.':'')+'</p></section>';
  h+='<section class="card"><h2>Formalisation · volets FVE</h2>';
  (e.volets||[]).forEach(function(st,i){ var c=st==="Obtenu"?"Fait":st==="En cours"?"En":"A"; h+='<div class="row between" style="flex-wrap:nowrap"><span class="small">'+VOLETS[i].nom+' <span class="muted">('+modShort(VOLETS[i].u)+')</span></span><span class="status '+c+'">'+st+'</span></div>'; });
  var fr=FREINS.filter(function(_,i){return (e.freins||[])[i];}); if(fr.length) h+='<p class="small"><b>Freins exprimés :</b> '+fr.join(" ; ")+'.</p>';
  var at=Object.keys(ATT).filter(function(k){return (e.att||{})[k];}).map(function(k){return ATT[k];}); if(at.length) h+='<p class="small"><b>Points d\'attention :</b> '+at.join(" ; ")+'.</p>';
  h+='</section></div>';
  if(e.infos && INFOS_B.some(function(x){ return e.infos[x[0]]; })) h+='<section class="card"><h2>Informations générales sur l\'activité</h2><div class="info">'+INFOS_B.filter(function(x){ return e.infos[x[0]]; }).map(function(x){ return inf(x[1], e.infos[x[0]]); }).join("")+'</div></section>';
  var rk=Object.keys(e.rep||{}).filter(function(k){ return repText(e.rep[k], qForm(Number(k.split("-")[0]),Number(k.split("-")[1]))); });
  if(rk.length){ h+='<section class="card"><h2>Réponses de l\'entretien</h2>';
    DIMS.forEach(function(D,di){ var lines=[]; D.q.forEach(function(q,k){ var tx=repText(e.rep[di+"-"+k], qForm(di,k)); if(tx) lines.push('<p class="small"><span class="muted">'+esc(q[0])+'</span><br>'+esc(tx)+'</p>'); });
      if(lines.length) h+='<div style="display:flex;flex-direction:column;gap:6px;padding:8px 0;border-bottom:1px solid var(--line)"><b>'+D.nom+'</b>'+lines.join("")+'</div>'; });
    h+='</section>'; }
  var done=(e.pdi||[]).filter(function(p){return p.statut==="Fait";}).length;
  h+='<section class="card"><div class="row between"><h2>Plan de Développement Individuel</h2><span class="small muted num">'+done+' / '+(e.pdi||[]).length+' réalisées'+(e.pdiValide?' · validé le '+fd(e.pdiValide):' · non validé')+'</span></div><div class="bar"><span style="width:'+(done/Math.max(1,(e.pdi||[]).length)*100)+'%;background:var(--good)"></span></div>';
  (e.pdi||[]).forEach(function(p){ var late=p.statut!=="Fait"&&p.echeance<TODAY; h+='<div class="row between" style="flex-wrap:nowrap;align-items:flex-start;padding:4px 0"><div style="min-width:0"><b>'+esc(p.reco)+'</b><div class="small">'+esc(p.action)+'</div>'+(p.outil?'<div class="small">Outil ou modèle : '+esc(p.outil)+'</div>':'')+mcLiens(p)+'<div class="small muted">'+DIMS[p.dim].court+' · du '+fd(p.debut)+' au '+fd(p.echeance)+' · '+esc(p.partenaire)+(late?' · <b class="ko">en retard</b>':'')+'</div></div>'+stat(p.statut)+'</div>'; });
  h+='</section>';
  var pjs=e.pieces||[];
  h+='<section class="card"><div class="row between"><h2>Pièces justificatives</h2><span class="small muted">'+pjs.length+' fichier(s)</span></div>';
  if(!pjs.length) h+='<p class="empty">Aucune pièce jointe. Elles s\'ajoutent pendant le diagnostic (par dimension), dans le PDI ou lors d\'une visite (par action).</p>';
  var cibles=[]; pjs.forEach(function(x){ if(cibles.indexOf(x.cible)<0) cibles.push(x.cible); });
  cibles.sort().forEach(function(c){ h+='<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b class="small">'+esc(cibleLabel(e,c))+'</b>'+pjs.filter(function(x){return x.cible===c;}).map(function(x){ return '<div class="pjrow"><button class="linkbtn" data-act="pdl" data-ent="'+esc(e.id)+'" data-id="'+esc(x.id)+'">'+esc(x.nom)+'</button><span class="small muted">'+pjIcone(x.nom)+' · '+taille(x.taille)+' · '+fd(x.date)+'</span></div>'; }).join("")+'</div>'; });
  h+='</section><section class="card"><div class="row between"><h2>Historique des visites</h2>'+(ce?'<button class="btn ghost" data-act="visite" data-id="'+esc(e.id)+'">+ Nouvelle visite</button>':'')+'</div><div class="timeline">';
  if(!(e.visites||[]).length) h+='<p class="empty">Aucune visite de suivi enregistrée.</p>';
  (e.visites||[]).slice().reverse().forEach(function(v){ h+='<div class="ev"><div><b>'+fd(v.date)+'</b><div>'+feuChip(v.feu)+'</div></div><div><p>'+esc(v.obs)+'</p>'+(v.ca?'<p class="small muted">CA du mois relevé : '+money(v.ca)+'</p>':'')+'<p class="small muted">'+esc(court(v.auteur))+(v.prochaine?" · prochaine visite prévue le "+fd(v.prochaine):"")+'</p></div></div>'; });
  h+='</div></section>';
  return h+vHistDiag(e)+vDelete(e);
}
function vHistDiag(e){
  if(!(e.diags||[]).length) return "";
  var h='<section class="card"><h2>Diagnostics successifs</h2><div class="tablewrap"><table><thead><tr><th>Date</th><th>Grille</th><th>Score</th><th>Segment</th><th class="hide-sm">Réalisé par</th></tr></thead><tbody>';
  e.diags.slice().reverse().forEach(function(d,i,a){ var prev=a[i+1], sc=scoreOf(d), sp=prev?scoreOf(prev):null, cmp=sc&&sp&&sc.g===sp.g, dv=cmp?Math.round((sc.v-sp.v)*100)/100:0;
    h+='<tr><td>'+fd(d.date)+'</td><td class="small">'+grilleLabel(d.grille)+'</td><td class="num">'+(sc?sc.txt:"—")+(cmp?' <span class="small '+(dv>=0?"ok":"ko")+'">('+(dv>=0?"+":"")+(sc.v2?pc(dv):nf(dv))+')</span>':'')+'</td><td>'+segChip(d.segment)+'</td><td class="hide-sm">'+esc(court(d.auteur))+'</td></tr>'; });
  h+='</tbody></table></div>';
  var ev3=evol3HTML(e); h+=ev3;
  var v2=e.diags.filter(function(d){ return d.grille===2 && d.pct; });
  if(!ev3 && v2.length>=2){ var p0=v2[0].pct, p1=v2[v2.length-1].pct, g0=scoreGlobal(p0), g1=scoreGlobal(p1), gd=Math.round((g1-g0)*10)/10;
    h+='<h3>Évolution entre le premier et le dernier diagnostic</h3><p class="small muted">Trait pointillé : diagnostic du '+fd(v2[0].date)+' · surface pleine : diagnostic du '+fd(v2[v2.length-1].date)+'.</p>'+radar(p1,true,p0)+
      '<div class="tablewrap"><table><thead><tr><th>Dimension</th><th class="num">Initial</th><th class="num">Dernier</th><th class="num">Écart</th></tr></thead><tbody>'+
      DIMS.map(function(D,i){ var dd=(p1[i]!=null&&p0[i]!=null)?Math.round((p1[i]-p0[i])*10)/10:null; return '<tr><td>'+D.nom+'</td><td class="num">'+pc(p0[i])+'</td><td class="num">'+pc(p1[i])+'</td><td class="num '+(dd===null?"":dd>=0?"ok":"ko")+'">'+(dd===null?"—":(dd>=0?"+":"")+pc(dd))+'</td></tr>'; }).join("")+
      '<tr><td><b>Score global</b></td><td class="num"><b>'+pc(g0)+'</b></td><td class="num"><b>'+pc(g1)+'</b></td><td class="num"><b>'+(gd>=0?"+":"")+pc(gd)+'</b></td></tr></tbody></table></div>';
  }
  return h+'</section>';
}
function vDelete(e){
  if(!isOwner()) return "";
  if(S.confirmDel===e.id) return '<div class="confirm"><b>Supprimer définitivement « '+esc(e.nom)+' » ?</b><p class="small">Le diagnostic, le PDI et les visites de cette entreprise seront perdus. Cette action ne peut pas être annulée.</p><div class="row"><button class="btn danger" data-act="delent" data-id="'+esc(e.id)+'">Oui, supprimer</button><button class="btn" data-act="canceldel">Annuler</button></div></div>';
  return '<div class="row"><button class="btn ghost danger sm" data-act="askdel" data-id="'+esc(e.id)+'">Supprimer cette entreprise</button></div>';
}

/* ================= Diagnostic ================= */
function vDiagPick(){
  var L=ENT.filter(function(e){ return canEdit(e); });
  var h='<div><p class="eyebrow">Diagnostic d\'entreprise</p><h1>Choisir l\'entreprise à diagnostiquer</h1></div><p class="muted">Le diagnostic se fait sur site, en une demi-journée. Il fonctionne sans connexion et se garde en brouillon sur l\'appareil jusqu\'à l\'enregistrement.</p>';
  h+='<div class="filters" style="grid-template-columns:1fr"><label class="f">Rechercher<input type="search" id="fq" value="'+esc(S.f.q)+'" placeholder="Nom, promoteur, matricule"></label></div>';
  var q=cle(S.f.q); L=L.filter(function(e){ return !q || cle(e.nom+" "+e.prom+" "+e.id).indexOf(q)>=0; }).sort(function(a,b){ return (a.notes?1:0)-(b.notes?1:0) || (a.nom<b.nom?-1:1); });
  if(!L.length) h+='<p class="empty">Aucune entreprise ne vous est attribuée pour le moment.</p>';
  h+='<div class="grid g3">';
  L.slice(0,60).forEach(function(e){ var dr=getDraft(e.id); h+='<button class="card" style="cursor:pointer;text-align:left" data-act="newdiag" data-id="'+esc(e.id)+'"><div class="row between">'+segChip(segOf(e))+'<span class="small muted">'+esc(e.id)+'</span></div><b>'+esc(e.nom)+'</b><span class="small muted">'+esc(e.prom)+' · '+esc(e.commune)+'</span><span class="small" style="color:var(--accent);font-weight:700">'+(dr?"Reprendre le brouillon ›":e.notes?"Refaire le diagnostic ›":"Démarrer ›")+'</span></button>'; });
  return h+'</div>';
}
function dProp(d,st){ return DIMS[st].volets ? propFromVolets(d.volets) : propFromChecks(st, d.checks[st]); }
function qHTML(d, st, k, q){
  var key=st+"-"+k, op=S.open[key], qf=qForm(st,k), r=d.rep[key]||{}, h='<div class="q"><p><b>'+(k+1)+'.</b> '+q[0]+'</p>';
  if(qf.type==="choix") h+='<div class="choice">'+qf.opts.map(function(o,i){ return '<label><input type="radio" name="q_'+key+'" value="'+i+'" data-q="'+key+'"'+(String(r.v)===String(i)?" checked":"")+'>'+esc(o)+'</label>'; }).join("")+'</div>';
  else if(qf.type==="multi") h+='<div class="choice">'+qf.opts.map(function(o,i){ return '<label><input type="checkbox" data-qm="'+key+'" value="'+i+'"'+((r.v||[]).indexOf(i)>=0?" checked":"")+'>'+esc(o)+'</label>'; }).join("")+'</div>';
  else if(qf.type==="info") h+='<p class="small muted">'+qf.msg+'</p>';
  if(qf.type==="texte") h+='<textarea data-qt="'+key+'" placeholder="Réponse du promoteur" aria-label="Réponse">'+esc(r.v||"")+'</textarea>';
  else if(qf.type!=="info") h+='<input type="text" data-qp="'+key+'" value="'+esc(r.p||"")+'" placeholder="Précisions (mots du promoteur)" aria-label="Précisions">';
  if(qf.lie && !DIMS[st].volets) h+='<p class="small muted">Certaines réponses cochent le repère correspondant ci-dessous ; décochez-le s\'il n\'est pas vérifié sur pièce.</p>';
  h+='<button class="linkbtn" data-act="wo" data-k="'+key+'" aria-expanded="'+(op?"true":"false")+'">'+(op?"Masquer le repère wolof":"Repère en wolof")+'</button>'+(op?'<p class="wo"><b>Wolof · à valider</b>'+q[1]+'</p>':'');
  return h+'</div>';
}
function vDiag(){
  if(S.diag && S.diag.grille===3){ S.dos=S.dos||{id:S.diag.id, tab:"ident", axe:0}; return vDossier(); }
  if(S.diag && S.diag.grille===2) return vDiag2();
  var d=S.diag, e=byId(d.id), st=d.step;
  if(!e) return '<p>Entreprise introuvable.</p>';
  var h='<div class="row between"><button class="linkbtn" data-act="fiche" data-id="'+esc(e.id)+'">‹ Quitter (brouillon conservé sur l\'appareil)</button><button class="btn ghost sm" data-act="resetdiag">Recommencer à zéro</button></div><div><p class="eyebrow">Diagnostic 360° · '+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1></div><div class="steps">';
  for(var i=0;i<9;i++){ var ok=i<8 && d.notes[i]; h+='<button data-act="step" data-s="'+i+'" class="'+(ok?"done":"")+'"'+(i===st?' aria-current="step"':'')+'><span class="n">'+(i<8?(ok?d.notes[i]:"D"+(i+1)):"✓")+'</span>'+(i<8?DIMS[i].court:"Synthèse")+'</button>'; }
  h+='</div>';
  if(st<8){
    var D=DIMS[st], prop=dProp(d,st);
    h+='<section class="card"><p class="eyebrow">Dimension '+(st+1)+' sur 8</p><h2>'+D.nom+'</h2><p class="muted">'+D.but+'</p><div class="row">'+D.mods.map(function(m){return '<span class="tag">'+esc(MOD[m])+'</span>';}).join("")+'</div></section>';
    h+='<section class="card"><h3>Questions et réponses</h3><p class="small muted">Cochez la réponse du promoteur ou écrivez-la ; notez ses mots dans les précisions.</p>';
    D.q.forEach(function(q,k){ h+=qHTML(d, st, k, q); });
    h+='</section>';
    if(D.volets){
      h+='<section class="card"><h3>Les six volets de la formalisation (module FVE)</h3><p class="small muted">Statut vérifié sur pièces. Le volet 1 est un critère bloquant ; les volets 1 et 3 sont obligatoires dans le PDI des segments A et B tant qu\'ils ne sont pas obtenus.</p>';
      VOLETS.forEach(function(V,k){ h+='<div class="volet"><div><b>'+(k+1)+'. '+V.nom+'</b> <span class="tag">'+modShort(V.u)+'</span>'+(V.bloq?'<span class="bloq">bloquant</span>':'')+'<div class="small muted">'+V.preuve+'</div></div><select data-volet="'+k+'" aria-label="Statut du volet '+(k+1)+'">'+STATUTS.map(function(s){return '<option'+(d.volets[k]===s?" selected":"")+'>'+s+'</option>';}).join("")+'</select></div>'; });
      h+='</section><section class="card"><h3>Freins exprimés par le promoteur</h3><div class="checks">';
      FREINS.forEach(function(f,k){ h+='<label for="fr'+k+'"><input type="checkbox" id="fr'+k+'" data-frein="'+k+'"'+(d.freins[k]?" checked":"")+'><span>'+f+'</span></label>'; });
      h+='</div><p class="small muted">Un frein coché ajoute au PDI la séance d\'introduction FVE avant les démarches.</p></section>';
    } else {
      h+='<section class="card"><h3>Repères observés</h3><p class="small muted">Cochez ce que vous avez vérifié sur place. Les repères A sont les fondations, B et C s\'y ajoutent.</p><div class="levels">';
      ["A","B","C"].forEach(function(l){ h+='<div class="level '+l+'"><h4>'+l+' · '+SEGLAB[l]+'</h4><div class="checks">';
        D.c[l].forEach(function(c,k){ var id="ck"+st+l+k, b=D.bloq&&D.bloq[l]&&D.bloq[l].indexOf(k)>=0; h+='<label for="'+id+'"><input type="checkbox" id="'+id+'" data-ck="'+l+k+'"'+(d.checks[st]&&d.checks[st][l+k]?" checked":"")+'><span>'+c+(b?'<span class="bloq">bloquant</span>':'')+'</span></label>'; });
        h+='</div></div>'; });
      h+='</div></section>';
    }
    if(D.fin){ var F=d.fin;
      h+='<section class="card"><h3>Chiffres clés déclarés</h3><p class="small muted">Ils servent de situation de référence pour mesurer les progrès du PDI. Si le promoteur préfère, notez seulement la tranche annuelle.</p><div class="grid g3">'+
        '<label class="f">Chiffre d\'affaires mensuel moyen (FCFA)<input type="number" min="0" step="1000" id="fin_caMois" value="'+(F.caMois==null?"":F.caMois)+'"></label>'+
        '<label class="f">Chiffre d\'affaires des 12 derniers mois<select id="fin_tranche"><option value="">Choisir une tranche…</option>'+TRANCHES.map(function(t){return '<option'+(F.tranche===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label>'+
        '<label class="f">Charges mensuelles moyennes (FCFA)<input type="number" min="0" step="1000" id="fin_charges" value="'+(F.charges==null?"":F.charges)+'"></label>'+
        '<div class="f"><span class="small muted" style="font-weight:600">Bénéfice mensuel estimé</span><b class="num" id="fin_benef" style="font-size:1.15rem">'+money(benef(F))+'</b></div>'+
        '<label class="f">Source de l\'information<select id="fin_source">'+["Déclaration orale","Cahier de caisse vérifié"].map(function(t){return '<option'+(F.source===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label></div></section>'; }
    h+='<section class="card"><h3>Pièces justificatives</h3><p class="small muted">Joignez ici les preuves vues sur place pour cette dimension (photo du cahier de caisse, RCCM, facture, catalogue…). Elles sont enregistrées tout de suite dans la fiche de l\'entreprise.</p>'+piecesHTML(e,"d"+st)+'</section>';
    h+='<section class="card"><h3>Note de la dimension</h3><div class="propose"><span>Note proposée d\'après '+(D.volets?"les volets":"les repères cochés")+' :</span><b class="num">'+prop+'</b><span class="small muted">'+D.g[prop-1]+'</span><button class="btn sm" data-act="useprop" data-n="'+prop+'">Retenir cette note</button></div>'+
      '<p class="small muted">Vous pouvez aussi noter librement en vous référant à la grille ci-dessous.</p><div class="scale" role="radiogroup" aria-label="Note de 1 à 5">';
    D.g.forEach(function(g,k){ var id="n"+st+"_"+(k+1); h+='<label for="'+id+'"><input type="radio" name="note'+st+'" id="'+id+'" value="'+(k+1)+'"'+(d.notes[st]===k+1?" checked":"")+'><b>'+(k+1)+'</b><span>'+g+'</span>'+(prop===k+1?'<span class="prop">proposée</span>':'')+'</label>'; });
    h+='</div>'+(d.notes[st] && d.notes[st]!==prop ? '<p class="small" style="color:var(--warn)">Note libre différente de la note proposée : précisez pourquoi dans les observations.</p>' : '')+
      '<label class="f">Observations<textarea id="obs" data-obs="'+st+'" placeholder="Points forts, points faibles, mots du promoteur…">'+esc(d.obs[st]||"")+'</textarea></label></section>';
    h+='<div class="row between">'+(st>0?'<button class="btn" data-act="step" data-s="'+(st-1)+'">‹ Précédent</button>':'<span></span>')+'<button class="btn primary" data-act="step" data-s="'+(st+1)+'">'+(st===7?"Voir la synthèse ›":"Dimension suivante ›")+'</button></div>';
    return h;
  }
  var miss=[]; d.notes.forEach(function(n,i){ if(!n) miss.push(DIMS[i].court); });
  h+='<section class="card"><h2>Synthèse</h2>';
  if(miss.length) return h+'<p class="rule">Il manque la note de : <b>'+miss.join(", ")+'</b>. Complétez ces dimensions pour obtenir le segment.</p>'+radar(d.notes)+'</section>';
  var bl=[], ck=d.checks[IDX_GESTION]||{}; if(!ck.A0) bl.push("Journal de caisse tenu chaque jour"); if(!ck.A1) bl.push("Caisse de l'entreprise séparée de celle du ménage"); if(d.volets[0]!=="Obtenu") bl.push("Enregistrement de l'entreprise (NINEA, RCCM)");
  var sug=segment(d.notes,d.projet);
  h+='<div class="grid g2" style="align-items:center"><div>'+radar(d.notes)+'</div><div style="display:flex;flex-direction:column;gap:12px"><p>Moyenne : <b class="num" style="font-size:1.4rem">'+nf(moyenne(d.notes))+' / 5</b></p>'+
    (bl.length?'<div class="rule"><b class="ko">Critères bloquants non remplis :</b> '+bl.join(" ; ")+'. Ils passeront en tête du PDI.</div>':'<p class="small ok">Tous les critères bloquants sont remplis.</p>')+
    '<div><p class="small muted" style="margin-bottom:6px">Projet d\'investissement chiffré (devis ou montant précis) ?</p><div class="choice"><label><input type="radio" name="projet" value="1"'+(d.projet?" checked":"")+'>Oui</label><label><input type="radio" name="projet" value="0"'+(!d.projet?" checked":"")+'>Non</label></div></div>'+
    '<p>Segment suggéré : '+segChip(sug)+'</p><p class="rule">'+segReason(d.notes,d.projet)+'</p>'+
    '<label class="f">Segment retenu par le conseiller (si différent)<select id="override"><option value="">Garder le segment suggéré</option>'+["A","B","C"].map(function(s){return '<option value="'+s+'"'+(d.override===s?" selected":"")+'>'+s+' · '+SEGLAB[s]+'</option>';}).join("")+'</select></label>'+
    (d.override && d.override!==sug ? '<label class="f">Justification du segment retenu<input type="text" id="overj" value="'+esc(d.overj||"")+'"></label>':'')+'</div></div></section>';
  h+='<section class="card"><h3>Points d\'attention propres au contexte local</h3><div class="checks">';
  Object.keys(ATT).forEach(function(k){ h+='<label for="at_'+k+'"><input type="checkbox" id="at_'+k+'" data-att="'+k+'"'+(d.att[k]?" checked":"")+'><span>'+ATT[k]+'</span></label>'; });
  h+='</div></section>';
  return h+'<div class="row between"><button class="btn" data-act="step" data-s="7">‹ Revenir aux dimensions</button><button class="btn primary" data-act="savediag">Enregistrer et générer le PDI ›</button></div>';
}
function startDiag(id){ openDossier(id); }
function saveDiag(){
  if(S.diag && S.diag.grille===3) return saveDiag3();
  if(S.diag && S.diag.grille===2) return saveDiag2();
  var d=S.diag, e=byId(d.id), sug=segment(d.notes,d.projet);
  e.notes=d.notes.slice(); e.projet=d.projet; e.fin=Object.assign({},d.fin); e.rep=JSON.parse(JSON.stringify(d.rep));
  e.volets=d.volets.slice(); e.freins=d.freins.slice(); e.att=Object.assign({},d.att);
  e.override=(d.override&&d.override!==sug)?d.override:null; e.overj=e.override?d.overj:""; e.diagDate=TODAY;
  e.obs=d.obs; e.checks=d.checks;
  e.diags=(e.diags||[]).concat([{date:TODAY, auteur:ME.email, notes:e.notes.slice(), segment:segOf(e), volets:e.volets.slice(), ca:e.fin&&e.fin.caMois!=null?e.fin.caMois:null}]);
  e.pdi=genPDI(e, segOf(e)); e.pdiValide=null; e.objectif="";
  saveEnt(e); dropDraft(d.id);
  journal("diagnostic", e, "Diagnostic 360° réalisé · moyenne "+nf(moyenne(e.notes))+" · segment "+segOf(e)+" · PDI de "+e.pdi.length+" action(s) généré");
  S.diag=null; toast("Diagnostic enregistré, PDI généré."); go("pdi", e.id);
}

/* ================= Diagnostic 360° · nouvelle grille (v1.14) =================
   Étape 0 : fiches A et B ; étapes 1 à 8 : les huit dimensions (47 critères notés de 0 à 4 ou NA) ; étape 9 : synthèse. */
function infosOK(d){ return INFOS_B.some(function(x){ return String(d.infos[x[0]]||"").trim(); }); }
function baremeHTML(){ return '<div class="tablewrap"><table><thead><tr><th>Note</th><th>Niveau de maturité</th><th>Interprétation</th></tr></thead><tbody>'+BAREME.map(function(b,i){ return '<tr><td class="num"><b>'+i+'</b></td><td>'+b[0]+'</td><td>'+b[1]+'</td></tr>'; }).join("")+'<tr><td><b>NA</b></td><td>Non applicable</td><td>Critère sans objet pour cette entreprise (par exemple la gouvernance pour une entreprise individuelle) ; il est retiré du calcul</td></tr></tbody></table></div>'; }
function voletsHTML(d){
  var h='<section class="card"><h3>Les six volets de la formalisation (module FVE)</h3><p class="small muted">Statut vérifié sur pièces. Ils complètent la notation et alimentent le PDI : les volets 1 et 3 restent obligatoires dans le PDI des segments A et B tant qu\'ils ne sont pas obtenus.</p>';
  VOLETS.forEach(function(V,k){ h+='<div class="volet"><div><b>'+(k+1)+'. '+V.nom+'</b> <span class="tag">'+modShort(V.u)+'</span>'+(V.bloq?'<span class="bloq">bloquant</span>':'')+'<div class="small muted">'+V.preuve+'</div></div><select data-volet="'+k+'" aria-label="Statut du volet '+(k+1)+'">'+STATUTS.map(function(s){return '<option'+(d.volets[k]===s?" selected":"")+'>'+s+'</option>';}).join("")+'</select></div>'; });
  h+='</section><section class="card"><h3>Freins exprimés par le promoteur</h3><div class="checks">';
  FREINS.forEach(function(f,k){ h+='<label for="fr'+k+'"><input type="checkbox" id="fr'+k+'" data-frein="'+k+'"'+(d.freins[k]?" checked":"")+'><span>'+f+'</span></label>'; });
  return h+'</div><p class="small muted">Un frein coché ajoute au PDI la séance d\'introduction FVE avant les démarches.</p></section>';
}
function finHTML(d){ var F=d.fin;
  return '<section class="card"><h3>Chiffres clés déclarés</h3><p class="small muted">Ils servent de situation de référence pour mesurer les progrès du PDI. Si le promoteur préfère, notez seulement la tranche annuelle.</p><div class="grid g3">'+
    '<label class="f">Chiffre d\'affaires mensuel moyen (FCFA)<input type="number" min="0" step="1000" id="fin_caMois" value="'+(F.caMois==null?"":F.caMois)+'"></label>'+
    '<label class="f">Chiffre d\'affaires des 12 derniers mois<select id="fin_tranche"><option value="">Choisir une tranche…</option>'+TRANCHES.map(function(t){return '<option'+(F.tranche===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label>'+
    '<label class="f">Charges mensuelles moyennes (FCFA)<input type="number" min="0" step="1000" id="fin_charges" value="'+(F.charges==null?"":F.charges)+'"></label>'+
    '<div class="f"><span class="small muted" style="font-weight:600">Bénéfice mensuel estimé</span><b class="num" id="fin_benef" style="font-size:1.15rem">'+money(benef(F))+'</b></div>'+
    '<label class="f">Source de l\'information<select id="fin_source">'+["Déclaration orale","Cahier de caisse vérifié"].map(function(t){return '<option'+(F.source===t?" selected":"")+'>'+t+'</option>';}).join("")+'</select></label></div></section>';
}
function consoTable(crit){
  var tp=0, tm=0, h='<div class="tablewrap"><table><thead><tr><th>Dimension</th><th class="num">Points obtenus</th><th class="num">Maximum applicable</th><th class="num">Score</th></tr></thead><tbody>';
  GRILLE.forEach(function(G,i){ var s=dimScore(crit,i); tp+=s.pts; tm+=s.max; h+='<tr><td>'+(i+1)+'. '+G.nom+(s.complet?'':' <span class="small muted">('+s.faits+'/'+s.total+' notés)</span>')+'</td><td class="num">'+s.pts+'</td><td class="num">'+s.max+'</td><td class="num"><b>'+pc(s.pct)+'</b></td></tr>'; });
  var g=scoreGlobal(pctDims(crit));
  return h+'<tr><td><b>Total</b></td><td class="num"><b>'+tp+'</b></td><td class="num"><b>'+tm+'</b></td><td class="num"><b>'+pc(g)+'</b></td></tr></tbody></table></div><p class="small muted">Score global = moyenne des scores des huit dimensions : chaque dimension pèse autant, quel que soit son nombre de critères.</p>';
}
function besoinsList(crit){ var L=[]; GRILLE.forEach(function(G,i){ G.cr.forEach(function(c,k){ var v=critVal(crit,i,k); if(v!==null && v!=="NA" && v<=1) L.push({dim:i, k:k, c:c.c, v:v}); }); }); return L; }
function vDiag2(){
  var d=S.diag, e=byId(d.id), st=d.step, P=pctDims(d.crit);
  if(!e) return '<p>Entreprise introuvable.</p>';
  var h='<div class="row between"><button class="linkbtn" data-act="fiche" data-id="'+esc(e.id)+'">‹ Quitter (brouillon conservé sur l\'appareil)</button><button class="btn ghost sm" data-act="resetdiag">Recommencer à zéro</button></div><div><p class="eyebrow">Diagnostic 360° · '+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1></div><div class="steps">';
  for(var i=0;i<10;i++){ var ok=false, lab, num;
    if(i===0){ ok=infosOK(d); lab="Identification"; num=ok?"✓":"A·B"; }
    else if(i<9){ var dsi=dimScore(d.crit,i-1); ok=dsi.complet; lab=DIMS[i-1].court; num=ok?(dsi.pct===null?"NA":Math.round(dsi.pct)+" %"):(dsi.faits?dsi.faits+"/"+dsi.total:"D"+i); }
    else { lab="Synthèse"; num="✓"; }
    h+='<button data-act="step" data-s="'+i+'" class="'+(ok?"done":"")+'"'+(i===st?' aria-current="step"':'')+'><span class="n">'+num+'</span>'+lab+'</button>'; }
  h+='</div>';
  var nav=function(prevLab, nextLab){ return '<div class="row between">'+(st>0?'<button class="btn" data-act="step" data-s="'+(st-1)+'">‹ '+prevLab+'</button>':'<span></span>')+(st<9?'<button class="btn primary" data-act="step" data-s="'+(st+1)+'">'+nextLab+' ›</button>':'')+'</div>'; };
  if(st===0){ var I=d.ident;
    h+='<section class="card"><p class="eyebrow">A</p><h2>Identification de l\'entreprise</h2><div class="info">'+
      inf("Nom de l'entreprise ou du GIE",e.nom)+inf("Promoteur ou responsable",e.prom||"—")+inf("Localisation · commune",e.commune||"—")+inf("Département",e.dept||"—")+inf("Secteur d'activité",e.activite||e.secteur||"—")+
      inf("Statut juridique",e.forme||"—")+inf("NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—"))+inf("Diagnostic réalisé par",membreNom(ME.email))+inf("Date du diagnostic",fd(TODAY))+'</div>'+
      '<p class="small muted">Ces informations viennent de la fiche de l\'entreprise ; corrigez-les si besoin avec « Modifier l\'identification » sur la fiche.</p><div class="grid g4">'+
      '<label class="f">Année de création<input type="number" min="1900" max="2100" data-idf="annee" value="'+esc(I.annee)+'"></label>'+
      '<label class="f">Effectif femmes<input type="number" min="0" data-idf="effF" value="'+esc(I.effF)+'"></label>'+
      '<label class="f">Effectif hommes<input type="number" min="0" data-idf="effH" value="'+esc(I.effH)+'"></label>'+
      '<label class="f">Chiffre d\'affaires annuel estimé (FCFA)<input type="number" min="0" step="10000" data-idf="caAn" value="'+esc(I.caAn)+'"></label></div></section>';
    h+='<section class="card"><p class="eyebrow">B</p><h2>Informations générales sur l\'activité</h2><div class="grid g2">'+
      INFOS_B.map(function(x){ return '<label class="f">'+x[1]+'<textarea data-inf="'+x[0]+'" rows="2">'+esc(d.infos[x[0]]||"")+'</textarea></label>'; }).join("")+'</div></section>';
    h+='<section class="card"><h3>Barème de notation</h3><p class="small muted">Chaque critère est noté de 0 à 4, autant que possible sur des éléments vérifiables : documents, registres, entretiens, observations et données de l\'entreprise.</p>'+baremeHTML()+'</section>';
    return h+nav("","Dimension 1");
  }
  if(st<9){ var di=st-1, G=GRILLE[di], D=DIMS[di];
    h+='<section class="card"><p class="eyebrow">Dimension '+st+' sur 8</p><h2>'+G.nom+'</h2><p class="muted"><b>Objectif :</b> '+G.obj+'</p><div class="row">'+D.mods.map(function(m){return '<span class="tag">'+esc(MOD[m])+'</span>';}).join("")+'</div></section>';
    h+='<section class="card"><div class="row between"><h3>Critères d\'évaluation</h3><button class="linkbtn" data-act="wo" data-k="bareme" aria-expanded="'+(S.open.bareme?"true":"false")+'">'+(S.open.bareme?"Masquer le barème":"Voir le barème")+'</button></div>'+(S.open.bareme?baremeHTML():'')+
      '<p class="small muted">Notez chaque critère de 0 à 4 à partir d\'éléments vérifiables. « NA » (non applicable) retire le critère du calcul.</p>';
    G.cr.forEach(function(c,k){ var key=di+"-"+k, v=critVal(d.crit,di,k), op=S.open["w"+key];
      h+='<div class="crit"><div class="crit-h"><b>'+(k+1)+'. '+c.c+'</b><span>'+c.q+'</span><button class="linkbtn" data-act="wo" data-k="w'+key+'" aria-expanded="'+(op?"true":"false")+'">'+(op?"Masquer le wolof":"Question en wolof")+'</button>'+(op?'<p class="wo"><b>Wolof · à valider</b>'+c.w+'</p>':'')+'</div>'+
        '<div class="crit-n" role="radiogroup" aria-label="Note : '+esc(c.c)+'">'+[0,1,2,3,4,"NA"].map(function(n){ var id="cr"+key+"_"+n; return '<label for="'+id+'" title="'+(n==="NA"?"Non applicable":BAREME[n][0])+'"><input type="radio" name="cr_'+key+'" id="'+id+'" value="'+n+'"'+(v!==null&&String(v)===String(n)?" checked":"")+'><span>'+n+'</span></label>'; }).join("")+
        (v!==null?'<span class="small muted">'+(v==="NA"?"Non applicable":BAREME[v][0])+'</span>':'')+'</div>'+
        '<input type="text" class="crit-p" data-crp="'+key+'" value="'+esc(d.preuve[key]||"")+'" placeholder="Preuve ou observation (document vu, constat sur place…)" aria-label="Preuve ou observation"></div>'; });
    var ds=dimScore(d.crit,di);
    h+='<div class="propose"><span>Total de la dimension :</span><b class="num">'+ds.pts+' / '+ds.max+'</b><span class="small muted">'+pc(ds.pct)+' · '+ds.faits+' critère(s) noté(s) sur '+ds.total+'</span></div></section>';
    if(di===IDX_FORMAL) h+=voletsHTML(d);
    if(D.fin) h+=finHTML(d);
    h+='<section class="card"><h3>Pièces justificatives</h3><p class="small muted">Joignez les preuves vues sur place pour cette dimension (photo du cahier de caisse, RCCM, facture, catalogue…). Elles sont enregistrées tout de suite dans la fiche de l\'entreprise.</p>'+piecesHTML(e,"d"+di)+'</section>';
    h+='<section class="card"><label class="f">Observations sur la dimension<textarea data-obs="'+di+'" placeholder="Points forts, points faibles, mots du promoteur…">'+esc(d.obs[di]||"")+'</textarea></label></section>';
    return h+nav(st===1?"Identification":"Dimension précédente", st===8?"Voir la synthèse":"Dimension suivante");
  }
  var miss=[]; GRILLE.forEach(function(_,i){ if(!dimScore(d.crit,i).complet) miss.push(DIMS[i].court); });
  h+='<section class="card"><h2>Synthèse et profil de maturité</h2>'+consoTable(d.crit);
  if(miss.length) return h+'<p class="rule">Il reste des critères à noter dans : <b>'+miss.join(", ")+'</b>. Complétez-les (ou marquez-les « NA ») pour obtenir le score global et le segment.</p></section>'+nav("Revenir aux dimensions","");
  var sg=scoreGlobal(P), mt=maturite(sg), sug=segmentV2(P);
  h+='<div class="grid g2" style="align-items:center"><div>'+radar(P,true)+'</div><div style="display:flex;flex-direction:column;gap:12px">'+
    '<p>Score global : <b class="num" style="font-size:1.4rem">'+pc(sg)+'</b></p><p><b>'+mt.nom+'.</b> '+mt.txt+'</p>'+
    '<p>Segment suggéré : '+segChip(sug)+' <span class="small muted">· durée indicative : '+SEGDUREE[sug].toLowerCase()+'</span></p><p class="rule">'+segReasonV2(P)+'</p>'+
    '<p class="small muted">Le score ne doit pas être le seul critère : tenez compte de l\'ancienneté, de la nature de l\'activité, du potentiel économique, des ambitions du promoteur et de ses contraintes.</p>'+
    '<label class="f">Segment retenu par le conseiller (si différent)<select id="override"><option value="">Garder le segment suggéré</option>'+["A","B","C"].map(function(s){return '<option value="'+s+'"'+(d.override===s?" selected":"")+'>'+s+' · '+SEGLAB[s]+'</option>';}).join("")+'</select></label>'+
    (d.override && d.override!==sug ? '<label class="f">Motif du segment retenu (obligatoire)<input type="text" id="overj" value="'+esc(d.overj||"")+'"></label>':'')+'</div></div></section>';
  var B=besoinsMatrice({grille:2, crit:d.crit, preuve:d.preuve, forme:e.forme}, d.override||sug);
  h+='<section class="card"><h3>Matrice des besoins prioritaires</h3><p class="small muted">Critères notés 0 ou 1, du plus faible au moins faible. L\'action corrective proposée vient de la bibliothèque ; le PDI généré retient trois à cinq priorités.</p>'+matBesoinsHTML(B)+'</section>';
  h+='<section class="card"><h3>Points d\'attention propres au contexte local</h3><div class="checks">';
  Object.keys(ATT).forEach(function(k){ h+='<label for="at_'+k+'"><input type="checkbox" id="at_'+k+'" data-att="'+k+'"'+(d.att[k]?" checked":"")+'><span>'+ATT[k]+'</span></label>'; });
  h+='</div></section>';
  return h+'<div class="row between"><button class="btn" data-act="step" data-s="8">‹ Revenir aux dimensions</button><button class="btn primary" data-act="savediag">Enregistrer et générer le PDI ›</button></div>';
}
function saveDiag2(){
  var d=S.diag, e=byId(d.id), P=pctDims(d.crit), sug=segmentV2(P);
  if(scoreGlobal(P)===null || GRILLE.some(function(_,i){ return !dimScore(d.crit,i).complet; })){ toast("Notez tous les critères (ou marquez-les « NA ») avant d'enregistrer."); return; }
  if(d.override && d.override!==sug && !String(d.overj||"").trim()){ toast("Indiquez le motif du segment retenu par le conseiller."); return; }
  var I=d.ident||{}, num=function(x){ return (x===""||x==null)?null:Number(x); };
  e.grille=2; e.crit=JSON.parse(JSON.stringify(d.crit)); e.preuve=Object.assign({},d.preuve); e.infos=Object.assign({},d.infos);
  e.anneeCreation=I.annee?String(I.annee):""; e.effF=num(I.effF); e.effH=num(I.effH); e.caAnnuel=num(I.caAn);
  e.pct=P.slice(); e.notes=P.map(noteEquiv); e.projet=!!d.projet; e.fin=Object.assign({},d.fin); e.rep={};
  e.volets=d.volets.slice(); e.freins=d.freins.slice(); e.att=Object.assign({},d.att);
  e.override=(d.override&&d.override!==sug)?d.override:null; e.overj=e.override?String(d.overj).trim():""; e.diagDate=TODAY;
  e.obs=d.obs; e.checks={};
  e.diags=(e.diags||[]).concat([{date:TODAY, auteur:ME.email, grille:2, pct:P.slice(), crit:JSON.parse(JSON.stringify(d.crit)), notes:e.notes.slice(), segment:segOf(e), volets:e.volets.slice(), ca:e.fin&&e.fin.caMois!=null?e.fin.caMois:null}]);
  e.pdi=genPDI(e, segOf(e)); e.pdiValide=null; e.objectif="";
  saveEnt(e); dropDraft(d.id);
  journal("diagnostic", e, "Diagnostic 360° réalisé · score global "+pc(scoreGlobal(P))+" · segment "+segOf(e)+" · PDI de "+e.pdi.length+" action(s) généré");
  S.diag=null; toast("Diagnostic enregistré, PDI généré."); go("pdi", e.id);
}
function matBesoinsHTML(B){
  if(!B.length) return '<p class="small ok">Aucun critère noté 0 ou 1.</p>';
  return '<div class="tablewrap"><table><thead><tr><th>Axe ou dimension</th><th>Difficulté identifiée</th><th class="num">Note</th><th>Priorité</th><th>Action corrective</th><th>Accompagnement nécessaire</th></tr></thead><tbody>'+
    B.map(function(b){ return '<tr><td>'+(b.axe!=null?AXES3[b.axe].court:DIMS[b.dim].court)+'</td><td>'+esc(b.c)+(b.difficulte?'<div class="small muted">'+esc(b.difficulte)+'</div>':'')+'</td><td class="num">'+b.v+'</td><td>'+(b.v===0?'<span class="ko">'+b.priorite+'</span>':b.priorite)+'</td><td>'+esc(b.action)+(b.dansPdi?' <span class="small ok">· dans le PDI</span>':'')+'</td><td>'+esc(b.accomp)+'</td></tr>'; }).join("")+'</tbody></table></div>';
}
function matPassageHTML(M){
  if(!M.length) return '<p class="small muted">Le PDI ne contient pas encore d\'action.</p>';
  return '<div class="tablewrap"><table><thead><tr><th>Problème identifié</th><th>Objectif</th><th>Activités</th><th>Indicateur</th><th>Échéance</th></tr></thead><tbody>'+
    M.map(function(m){ return '<tr><td>'+esc(m.probleme)+'</td><td>'+esc(m.objectif)+'</td><td>'+esc(m.activites)+'</td><td>'+esc(m.indicateur)+'</td><td>'+fd(m.echeance)+'</td></tr>'; }).join("")+'</tbody></table></div>';
}
function diagPrintHTML(e){
  if(e && e.grille===3 && e.pct) return diagPrintHTML3(e);
  if(!e || e.grille!==2 || !e.pct) return '<div class="report"><p>Fiche disponible pour les diagnostics réalisés avec la grille 360° ou la grille Précision.</p></div>';
  var sg=scoreGlobal(e.pct), mt=maturite(sg), d0=(e.diags||[]).filter(function(x){return x.grille===2;}).slice(-1)[0]||{};
  var h='<div class="report"><p class="muted">'+esc(CFG.nomStructure)+' · Programme Yokkute PME · Centre d\'Assistance au Développement des Entreprises (CADE)</p><h1>Fiche de diagnostic global de l\'entreprise</h1>'+
    '<h2>A. Identification de l\'entreprise</h2><table><tbody>'+
    [["Nom de l'entreprise ou du GIE",e.nom],["Promoteur ou responsable",e.prom],["Localisation · commune",e.commune],["Département",e.dept],["Secteur d'activité",e.activite||e.secteur],["Année de création",e.anneeCreation],["Statut juridique",e.forme],["NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—")],
     ["Effectif (femmes · hommes)",(e.effF==null?"—":e.effF)+" · "+(e.effH==null?"—":e.effH)],["Chiffre d'affaires annuel estimé",e.caAnnuel!=null?money(e.caAnnuel):"—"],["Diagnostic réalisé par",membreNom(d0.auteur||e.conseiller)],["Date du diagnostic",fd(e.diagDate)]]
    .map(function(r){ return '<tr><td><b>'+r[0]+'</b></td><td>'+esc(r[1]||"—")+'</td></tr>'; }).join("")+'</tbody></table>'+
    '<h2>B. Informations générales sur l\'activité</h2><table><tbody>'+INFOS_B.map(function(x){ return '<tr><td><b>'+x[1]+'</b></td><td>'+esc((e.infos||{})[x[0]]||"—")+'</td></tr>'; }).join("")+'</tbody></table>';
  GRILLE.forEach(function(G,i){ var s=dimScore(e.crit,i);
    h+='<h2>Dimension '+(i+1)+' · '+G.nom+'</h2><p class="small">Objectif : '+G.obj+'</p><table><thead><tr><th>Critère</th><th>Question de diagnostic</th><th>Note / 4</th><th>Preuve ou observation</th></tr></thead><tbody>'+
      G.cr.map(function(c,k){ var v=critVal(e.crit,i,k); return '<tr><td>'+c.c+'</td><td>'+c.q+'</td><td>'+(v===null?"—":v)+'</td><td>'+esc((e.preuve||{})[i+"-"+k]||"")+'</td></tr>'; }).join("")+
      '<tr><td colspan="2"><b>Total dimension '+(i+1)+'</b></td><td><b>'+s.pts+' / '+s.max+'</b></td><td><b>'+pc(s.pct)+'</b></td></tr></tbody></table>'+((e.obs||{})[i]?'<p class="small">Observations : '+esc(e.obs[i])+'</p>':''); });
  h+='<h2>Synthèse et profil de maturité</h2>'+consoTable(e.crit)+'<p><b>Score global : '+pc(sg)+'</b> · '+mt.nom+' : '+mt.txt+'</p>'+
    '<p>Segment : <b>'+segOf(e)+' · '+SEGLAB[segOf(e)]+'</b> (durée indicative : '+SEGDUREE[segOf(e)].toLowerCase()+'). '+segReasonV2(e.pct)+(e.override?' Segment retenu par le conseiller, motif : '+esc(e.overj)+'.':'')+'</p>';
  h+='<h2>Matrice des besoins prioritaires</h2>'+matBesoinsHTML(besoinsMatrice(e, segOf(e)));
  if(e.pdi && e.pdi.length) h+='<h2>Passage du diagnostic au PDI</h2>'+matPassageHTML(passageMatrice(e));
  return h+'<p class="small muted" style="margin-top:24px">Signature du conseiller : ……………………………… &nbsp;&nbsp; Signature du promoteur : ………………………………</p></div>';
}

/* ================= PDI ================= */
function adder(key, dim){
  if(S.addFor!==key) return '<button class="btn ghost sm" data-act="openadd" data-k="'+key+'">+ Ajouter une action pour cette dimension</button>';
  var opts=LIB.filter(function(l){return l.actif && l.dim===dim;});
  return '<div class="rule" style="display:flex;flex-direction:column;gap:8px"><b>Ajouter une action · '+DIMS[dim].nom+'</b>'+
    '<select id="addsel" aria-label="Action de la bibliothèque">'+opts.map(function(l){return '<option value="'+esc(l.id)+'">'+NATURES[l.nature]+' · '+modShort(l.module)+' · '+esc(l.action)+'</option>';}).join("")+'</select>'+
    '<div class="row"><button class="btn sm primary" data-act="addfrom" data-dim="'+dim+'" data-k="'+key+'">Ajouter cette action</button><button class="btn sm" data-act="addfree" data-dim="'+dim+'" data-k="'+key+'">Saisir une action libre</button><button class="btn sm ghost" data-act="closeadd">Annuler</button></div></div>';
}
function critsTag(e,p){ if((e.grille!==2 && e.grille!==3) || !e.crit) return ''; var c=(p.crits||critsOf({id:p.lib},e)); if(!c.length) return '';
  return '<span class="small muted">Critère(s) : '+c.map(function(k){ return esc(critLabel(k))+(e.crit[k]!==undefined&&e.crit[k]!==null?' ('+e.crit[k]+')':''); }).join(" ; ")+'</span>'; }
function vPDI(inD, noValid){
  var e=byId(S.id); if(!e||!e.pdi) return '<p>PDI introuvable.</p>';
  var s=segOf(e), rd=!canEdit(e), dis=rd?" disabled":"";
  var h=inD?'':'<button class="linkbtn" data-act="fiche" data-id="'+esc(e.id)+'">‹ Retour à la fiche</button>';
  h+='<div class="row between"><div>'+(inD?'<h3>Plan de Développement Individuel</h3>':'<p class="eyebrow">Plan de Développement Individuel · '+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1>')+'<div class="row" style="margin-top:6px">'+segChip(s)+'<span class="small muted">'+(e.pdiValide?"Validé le "+fd(e.pdiValide):"Brouillon généré à partir du diagnostic du "+fd(e.diagDate))+'</span></div></div>'+
    '<div class="row"><button class="btn" data-act="printpdi">Imprimer / PDF</button>'+(e.pdiValide||rd||noValid?'':'<button class="btn primary" data-act="validpdi">Valider le PDI</button>')+'</div></div>';
  h+='<section class="card"><label class="f">Objectif général à 12 mois<input type="text" id="obj" value="'+esc(e.objectif)+'" placeholder="Une phrase, dans les mots du promoteur"'+dis+'></label>'+
    '<p class="small muted">Les actions viennent de la bibliothèque : critères bloquants d\'abord, puis dimensions les plus faibles, avec au moins une action à effet rapide. Les dates et durées sont libres.</p></section>';
  e.pdi.forEach(function(p,i){
    h+='<div class="pdi-item"><div class="head"><div class="row"><span class="tag">'+DIMS[p.dim].nom+' · '+(pdOf(e)?pc(pdOf(e)[p.dim]):'note '+e.notes[p.dim])+'</span>'+critsTag(e,p)+natTag(p.nature)+typeTag(p.type)+'</div>'+(rd?'':'<button class="btn ghost danger sm" data-act="delpdi" data-i="'+i+'">Retirer</button>')+'</div>'+
      '<label class="f full">Formation recommandée<select data-p="'+i+'" data-k="module"'+dis+'>'+Object.keys(MOD).map(function(k){return '<option value="'+k+'"'+(p.module===k?" selected":"")+'>'+esc(MOD[k])+'</option>';}).join("")+'</select></label>'+
      '<div class="reco">'+esc(p.reco)+'</div>'+
      '<label class="f full">Action pratique<textarea data-p="'+i+'" data-k="action"'+dis+'>'+esc(p.action)+'</textarea></label>'+
      '<label class="f full">Outil ou modèle fourni<input type="text" data-p="'+i+'" data-k="outil" value="'+esc(p.outil||"")+'" placeholder="Ex. : journal de caisse (modèle TAXAWU M1)"'+dis+'></label>'+
      '<label class="f">Modalité<input type="text" data-p="'+i+'" data-k="modalite" value="'+esc(p.modalite)+'"'+dis+'></label>'+
      '<label class="f">Partenaire<input type="text" data-p="'+i+'" data-k="partenaire" value="'+esc(p.partenaire)+'"'+dis+'></label>'+
      '<label class="f">Début<input type="date" data-p="'+i+'" data-k="debut" value="'+p.debut+'"'+dis+'></label>'+
      '<div class="f"><span>Durée</span><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" min="1" style="width:80px" aria-label="Durée" data-p="'+i+'" data-k="duree" value="'+p.duree+'"'+dis+'><select aria-label="Unité" data-p="'+i+'" data-k="unite"'+dis+'>'+UNITES.map(function(u){return '<option'+(u===p.unite?" selected":"")+'>'+u+'</option>';}).join("")+'</select></div></div>'+
      '<label class="f">Échéance<input type="date" data-p="'+i+'" data-k="echeance" value="'+p.echeance+'"'+dis+'></label>'+
      '<label class="f">Statut<select data-p="'+i+'" data-k="statut"'+dis+'>'+["À faire","En cours","Fait"].map(function(x){return '<option'+(x===p.statut?" selected":"")+'>'+x+'</option>';}).join("")+'</select></label>'+
      '<label class="f full">Livrable vérifiable<input type="text" data-p="'+i+'" data-k="livrable" value="'+esc(p.livrable)+'"'+dis+'></label>'+
      '<div class="full">'+mcLiens(p)+piecesHTML(e, p.pid?"p:"+p.pid:"p:-", i)+'</div>'+
      (rd?'':'<div class="full">'+adder("i"+i, p.dim)+'</div>')+'</div>'; });
  if(!rd){ var present={}; e.pdi.forEach(function(p){present[p.dim]=1;});
    h+='<section class="card"><h3>Ajouter une action pour une autre dimension</h3><div style="display:flex;flex-direction:column;gap:8px">';
    DIMS.forEach(function(D,i){ if(present[i]) return; h+='<div style="border-bottom:1px solid var(--line);padding:6px 0"><b>'+D.nom+'</b> <span class="small muted">'+(pdOf(e)?pc(pdOf(e)[i]):'note '+e.notes[i])+'</span></div>'+adder("d"+i, i); });
    h+='</div></section>'; }
  if(e.grille===2||e.grille===3) h+='<section class="card"><h3>Passage du diagnostic au PDI</h3><p class="small muted">Pour chaque action : le problème repéré au diagnostic, l\'objectif visé, l\'activité, l\'indicateur de réussite et l\'échéance.</p>'+matPassageHTML(passageMatrice(e))+'</section>';
  return h+'<section class="card"><h3>Engagements et signatures</h3><p class="small">L\'entreprise suit les formations recommandées, met en place les outils prévus, reçoit la visite mensuelle et partage ses chiffres. Le CADE assure le coaching, les formations et la mise en relation, et respecte la confidentialité. Le document imprimé comporte les cases de signature du promoteur, du conseiller et du responsable gestion portefeuille des entreprises (programme Yokkute).</p></section>';
}
function pdiPrintHTML(e){
  var h='<div class="report"><p class="muted">'+esc(CFG.nomStructure)+' · '+esc(CFG.nomApplication)+'</p><h1>Plan de Développement Individuel</h1>'+
    '<p><b>'+esc(e.nom)+'</b> · matricule '+esc(e.id)+' · promoteur : '+esc(e.prom)+' · '+esc(e.commune)+'</p>'+
    '<p>Segment : '+(segOf(e)||"—")+' · '+(SEGLAB[segOf(e)]||"")+' · diagnostic du '+fd(e.diagDate)+' ('+(scoreOf(e)?(e.grille>=2?"score global ":"moyenne ")+scoreOf(e).txt:"")+') · conseiller : '+esc(membreNom(e.conseiller))+'</p>'+
    '<p><b>Objectif général à 12 mois :</b> '+esc(e.objectif||"…………………………………………")+'</p>'+
    '<table><thead><tr><th>N°</th><th>Formation recommandée et action</th><th>Outil ou modèle</th><th>Livrable</th><th>Partenaire</th><th>Début</th><th>Échéance</th></tr></thead><tbody>';
  e.pdi.forEach(function(p,i){ h+='<tr><td>'+(i+1)+'</td><td><b>'+esc(p.reco)+'</b><br>'+esc(p.action)+'</td><td>'+esc(p.outil||"")+'</td><td>'+esc(p.livrable)+'</td><td>'+esc(p.partenaire)+'</td><td>'+fd(p.debut)+'</td><td>'+fd(p.echeance)+'</td></tr>'; });
  h+='</tbody></table>'+((e.grille===2||e.grille===3)?'<h2>Passage du diagnostic au PDI</h2>'+matPassageHTML(passageMatrice(e)):'')+'<h2>Engagements réciproques</h2><p>L\'entreprise s\'engage à suivre les formations recommandées, mettre en place les outils prévus, recevoir la visite mensuelle du conseiller et partager ses chiffres d\'activité. La CCIAK s\'engage à assurer le coaching, les formations prévues et la mise en relation avec les partenaires, et à respecter la confidentialité des informations communiquées.</p>'+
    '<div class="sign"><div>Le promoteur<br>Nom, date et signature</div><div>Le conseiller référent<br>Nom, date et signature</div><div>Visa du responsable gestion portefeuille des entreprises (programme Yokkute)</div></div></div>';
  return h;
}
function printHTML(html){ var p=document.getElementById("print"); p.innerHTML=html; document.body.classList.add("printing"); setTimeout(function(){ window.print(); setTimeout(function(){ document.body.classList.remove("printing"); },500); },100); }


/* ================= Pièces justificatives et supports des masterclasses ================= */
var PJ_MAX = 5*1024*1024, PJ_ACCEPT = ".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt";
function taille(o){ return o<1024*1024 ? Math.max(1,Math.round(o/1024))+" Ko" : nf(Math.round(o/1048576*10)/10)+" Mo"; }
function pjIcone(nom){ var x=String(nom).split(".").pop().toLowerCase(); return /png|jpe?g|webp/.test(x)?"Image":x==="pdf"?"PDF":/docx?/.test(x)?"Word":/xlsx?|csv/.test(x)?"Excel":/pptx?/.test(x)?"PowerPoint":"Fichier"; }
function lireB64(blob){ return new Promise(function(ok,ko){ var r=new FileReader(); r.onload=function(){ ok(String(r.result).split(",")[1]||""); }; r.onerror=function(){ ko(r.error); }; r.readAsDataURL(blob); }); }
/* Les photos de plus de 300 Ko sont réduites (1600 px, JPEG) pour rester légères sur le réseau mobile. */
function compresser(f){
  if(!/^image\/(png|jpe?g|webp)$/.test(f.type) || f.size<300*1024) return Promise.resolve({blob:f, nom:f.name, type:f.type||"application/octet-stream"});
  return new Promise(function(ok){ var img=new Image(), u=URL.createObjectURL(f);
    img.onload=function(){ var k=Math.min(1,1600/Math.max(img.width,img.height)), c=document.createElement("canvas"); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(u);
      c.toBlob(function(b){ ok(b && b.size<f.size ? {blob:b, nom:f.name.replace(/\.\w+$/,"")+".jpg", type:"image/jpeg"} : {blob:f, nom:f.name, type:f.type}); },"image/jpeg",0.8); };
    img.onerror=function(){ URL.revokeObjectURL(u); ok({blob:f, nom:f.name, type:f.type}); };
    img.src=u; });
}
function telecharger(nom, type, b64){
  var bin=atob(b64), a=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i);
  var url=URL.createObjectURL(new Blob([a],{type:type||"application/octet-stream"})), l=document.createElement("a");
  l.href=url; l.download=nom; document.body.appendChild(l); l.click(); setTimeout(function(){ URL.revokeObjectURL(url); l.remove(); },2000);
}
function cibleLabel(e, c){
  if(c.charAt(0)==="d") return "Diagnostic · "+DIMS[Number(c.slice(1))].nom;
  if(c.charAt(0)==="a" && AXES3[Number(c.slice(1))]) return "Diagnostic · "+AXES3[Number(c.slice(1))].nom;
  var p=(e.pdi||[]).filter(function(x){ return "p:"+x.pid===c; })[0];
  return p ? "PDI · "+p.action : "PDI · action retirée";
}
/* Bloc des pièces d'une cible : "d3" (dimension 4 du diagnostic) ou "p:<id de l'action>" */
function piecesHTML(e, cible, idxPdi){
  var L=(e.pieces||[]).filter(function(x){ return x.cible===cible; }), ed=canEdit(e);
  var h='<div class="pj"><div class="row between"><b class="small">Pièces justificatives'+(L.length?' ('+L.length+')':'')+'</b>'+
    (ed?'<label class="btn sm ghost pjadd">+ Joindre un fichier<input type="file" multiple accept="'+PJ_ACCEPT+'" data-pup="'+esc(cible)+'" data-pent="'+esc(e.id)+'"'+(idxPdi!=null?' data-pidx="'+idxPdi+'"':'')+' hidden></label>':'')+'</div>';
  if(!L.length) h+='<p class="small muted">'+(ed?'Photo, PDF, Word ou Excel, 5 Mo au plus par fichier. Les photos sont allégées automatiquement.':'Aucune pièce jointe.')+'</p>';
  L.forEach(function(x){ h+='<div class="pjrow"><button class="linkbtn" data-act="pdl" data-ent="'+esc(e.id)+'" data-id="'+esc(x.id)+'">'+esc(x.nom)+'</button><span class="small muted">'+pjIcone(x.nom)+' · '+taille(x.taille)+' · '+fd(x.date)+' · '+esc(court(x.auteur))+'</span>'+
    (ed?'<button class="btn ghost danger sm" data-act="pdel" data-ent="'+esc(e.id)+'" data-id="'+esc(x.id)+'">Retirer</button>':'')+'</div>'; });
  return h+'</div>';
}
function joindre(input){
  var e=byId(input.getAttribute("data-pent")), cible=input.getAttribute("data-pup"), files=[].slice.call(input.files||[]);
  input.value=""; if(!e || !canEdit(e) || !files.length) return;
  if(input.hasAttribute("data-pidx")){ var p=e.pdi[Number(input.getAttribute("data-pidx"))]; if(!p.pid) p.pid="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,5); cible="p:"+p.pid; }
  S.busy++; toast("Préparation de "+files.length+" fichier(s)…");
  Promise.all(files.map(function(f){ return compresser(f).then(function(c){
    if(c.blob.size>PJ_MAX) throw new Error("« "+f.name+" » dépasse 5 Mo : réduisez-le ou scannez-le en qualité plus faible");
    return lireB64(c.blob).then(function(b64){ var id="pj"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      return DB.putFile("fichiers", id, b64).then(function(n){ return {id:id, nom:c.nom, type:c.type, taille:c.blob.size, n:n, cible:cible, date:TODAY, auteur:ME.email}; }); }); }); }))
  .then(function(metas){ e.pieces=(e.pieces||[]).concat(metas); saveEnt(e); journal("piece_jointe", e, metas.length+" pièce(s) jointe(s) · "+cibleLabel(e,cible)); toast(metas.length+" pièce(s) jointe(s)."+(DB.online?"":" Elles partiront au retour du réseau.")); })
  .catch(function(err){ toast("Pièce non jointe : "+(err && err.message || err)); })
  .then(function(){ S.busy--; render(); });
}
function ouvrirPiece(e, id){
  var x=(e.pieces||[]).filter(function(z){return z.id===id;})[0]; if(!x) return;
  toast("Téléchargement de « "+x.nom+" »…");
  DB.getFile("fichiers", x.id, x.n||1).then(function(b64){ telecharger(x.nom, x.type, b64); }).catch(function(err){ toast("Fichier indisponible : "+(err && err.message || err)); });
}
function retirerPiece(e, id){
  var x=(e.pieces||[]).filter(function(z){return z.id===id;})[0]; if(!x || !canEdit(e)) return;
  if(S.confirmPj!==id){ S.confirmPj=id; toast("Cliquez une seconde fois sur « Retirer » pour supprimer « "+x.nom+" »."); return; }
  S.confirmPj=null; e.pieces=e.pieces.filter(function(z){return z.id!==id;}); saveEnt(e);
  DB.delFile("fichiers", x.id, x.n||1).catch(function(err){ console.warn(err); }); journal("piece_jointe", e, "Pièce retirée : "+x.nom); toast("Pièce retirée."); render();
}
/* Lien vers les outils de la masterclass qui correspond à une action du PDI */
function mcLiens(p){
  var c=mcOf(p); if(!c || !MC[c]) return "";
  var h='<div class="mclink small"><span class="tag">'+c+'</span> '+esc(MC[c].t)+' · <a href="'+mcFichier(c)+'" download>classeur des outils (Excel)</a>';
  if(canCreate()) ["guide","diaporama"].forEach(function(k){ var r=RESS[c+"_"+k]; if(r) h+=' · <button class="linkbtn" data-act="resdl" data-id="'+esc(r._id)+'">'+(k==="guide"?"guide du formateur":"diaporama")+'</button>'; });
  return h+'</div>';
}
function loadRes(){
  if(!DB.getAll) return;
  DB.getAll("ressources").then(function(docs){ RESS={}; docs.forEach(function(d){ RESS[d._id]=d; }); LOADED.ress=true; refresh(); }).catch(function(err){ console.warn("Supports formateur :", err && err.code); });
}
var RES_KINDS = {guide:"Guide du formateur", diaporama:"Diaporama", kit:"Kit de mise en œuvre des PDI", autre:"Autre support"};
function resKind(nom){ var n=cle(nom); return /KIT/.test(n)?"kit":/GUIDE/.test(n)?"guide":/DIAPO|SLIDE|PRESENTATION|DECK/.test(n)?"diaporama":"autre"; }
/* Version 1.12.1 : un fichier dont le nom contient « Kit » est toujours le kit, même s'il cite des masterclasses (ex. Kit_PDI_MC1-MC11.pdf). */
function resCode(nom){ if(/KIT/.test(cle(nom))) return "KIT"; var m=cle(nom).match(/MC\s*0?(\d{1,2})(?!\d)/); return m && MC["MC"+Number(m[1])] ? "MC"+Number(m[1]) : null; }
function televerserRes(input){
  var files=[].slice.call(input.files||[]); input.value=""; if(!isOwner() || !files.length) return;
  var ok=[], ko=[];
  files.forEach(function(f){ var c=resCode(f.name), k=resKind(f.name); if(!c || (c!=="KIT" && k==="autre")) ko.push(f.name); else ok.push({f:f, id:(c==="KIT"?"KIT_kit":c+"_"+k), code:c, kind:c==="KIT"?"kit":k}); });
  if(ko.length) toast("Non reconnus (le nom doit contenir MC1…MC13 et « guide » ou « diaporama ») : "+ko.join(", "));
  if(!ok.length) return;
  S.busy++; render();
  Promise.all(ok.map(function(o){
    if(o.f.size>15*1024*1024) return Promise.reject(new Error("« "+o.f.name+" » dépasse 15 Mo"));
    return lireB64(o.f).then(function(b64){ var old=RESS[o.id];
      var fid=o.id+"_"+Date.now().toString(36);
      return DB.putFile("ressources_parts", fid, b64).then(function(n){
        var meta={fid:fid, code:o.code, kind:o.kind, nom:o.f.name, type:o.f.type||"application/pdf", taille:o.f.size, n:n, date:TODAY, auteur:ME.email};
        DB.save("ressources", o.id, meta); meta._id=o.id; RESS[o.id]=meta;
        if(old && old.fid) DB.delFile("ressources_parts", old.fid, old.n||1).catch(function(){});
      }); }); }))
  .then(function(){ toast(ok.length+" support(s) enregistré(s)."); })
  .catch(function(err){ toast("Téléversement interrompu : "+(err && err.message || err)); })
  .then(function(){ S.busy--; render(); });
}
function ouvrirRes(id){
  var r=RESS[id]; if(!r) return; toast("Téléchargement de « "+r.nom+" »…");
  DB.getFile("ressources_parts", r.fid, r.n||1).then(function(b64){ telecharger(r.nom, r.type, b64); }).catch(function(err){ toast("Support indisponible : "+(err && err.message || err)); });
}
function vRessources(){
  var seg=S.rseg, form=canCreate();
  var h='<div><p class="eyebrow">Parcours de masterclasses</p><h1>Masterclasses et outils</h1></div>';
  h+='<p class="muted" style="max-width:75ch">Chaque masterclass de 3 h 30 s\'accompagne d\'un classeur Excel d\'outils pour les participants, avec un cas pratique corrigé.'+(form?' Les guides du formateur et les diaporamas sont réservés aux conseillers.':'')+' Choisissez un segment pour voir les masterclasses à proposer.</p>';
  h+='<div class="row segtabs">'+[["","Toutes"],["A","A · "+SEGLAB.A],["B","B · "+SEGLAB.B],["C","C · "+SEGLAB.C]].map(function(o){ return '<button class="btn sm'+(seg===o[0]?" primary":"")+'" data-act="rseg" data-s="'+o[0]+'">'+o[1]+'</button>'; }).join("")+'</div>';
  var codes=Object.keys(MC);
  function carte(c, niveau){
    var M=MC[c], pq=seg && MC_POURQUOI[seg] && MC_POURQUOI[seg][c];
    var x='<section class="card mc"><div class="row between"><div><p class="eyebrow">'+c+(niveau?' · '+niveau:'')+'</p><h2>'+esc(M.t)+'</h2></div><div class="row">'+["A","B","C"].map(function(s){ var r=M.rec.indexOf(s)>=0, b=M.bes.indexOf(s)>=0; return r||b ? '<span class="seg '+s+'" title="'+(r?"Recommandée":"Selon le diagnostic")+'">'+s+(b?" ·":"")+'</span>' : ''; }).join("")+'</div></div>';
    if(pq) x+='<p class="small"><b>Quand la proposer :</b> '+esc(pq)+'.</p>';
    x+='<div class="row"><a class="btn sm" href="'+mcFichier(c)+'" download>Classeur des participants (Excel)</a>';
    if(form) ["guide","diaporama"].forEach(function(k){ var r=RESS[c+"_"+k]; x+= r ? '<button class="btn sm ghost" data-act="resdl" data-id="'+esc(r._id)+'">'+RES_KINDS[k]+' (PDF · '+taille(r.taille)+')</button>' : '<span class="small muted">'+RES_KINDS[k]+' : pas encore téléversé</span>'; });
    x+='</div>';
    var nb=0; ENT.forEach(function(e){ (e.pdi||[]).forEach(function(p){ if(mcOf(p)===c && p.statut!=="Fait") nb++; }); });
    if(form && nb) x+='<p class="small muted">'+nb+' action(s) de PDI en cours s\'appuient sur cette masterclass.</p>';
    return x+'</section>';
  }
  if(!seg) codes.forEach(function(c){ h+=carte(c,""); });
  else {
    var rec=codes.filter(function(c){ return MC[c].rec.indexOf(seg)>=0; }), bes=codes.filter(function(c){ return MC[c].bes.indexOf(seg)>=0; });
    h+='<h2 style="margin-top:8px">Recommandées pour le segment '+seg+' · '+SEGLAB[seg]+'</h2>'; rec.forEach(function(c){ h+=carte(c,"Recommandée"); });
    if(bes.length){ h+='<h2 style="margin-top:8px">À proposer selon le diagnostic</h2>'; bes.forEach(function(c){ h+=carte(c,"Selon le diagnostic"); }); }
  }
  if(form){ var kit=RESS.KIT_kit;
    h+='<section class="card"><h2>Kit de mise en œuvre des PDI</h2><p class="small">Fiches de présence, d\'engagement et d\'évaluation, attestation, coaching sur site, grilles de vérification des masterclasses, compte rendu.</p><div class="row">'+(kit?'<button class="btn sm" data-act="resdl" data-id="KIT_kit">Télécharger le kit (PDF · '+taille(kit.taille)+')</button>':'<span class="small muted">Pas encore téléversé</span>')+'</div></section>'; }
  if(isOwner()) h+='<section class="card"><h2>Téléverser les supports du formateur</h2><p class="small">Sélectionnez un ou plusieurs PDF. Le nom de chaque fichier doit contenir le code de la masterclass (MC1 à MC13) et le mot « Guide » ou « Diaporama », par exemple <i>MC6_Guide_formateur.pdf</i> ; le kit doit contenir « Kit ». Un nouveau fichier remplace l\'ancien. Seuls le propriétaire et les conseillers peuvent les télécharger.</p>'+
    '<label class="btn primary" style="align-self:flex-start">'+(S.busy?"Envoi en cours…":"Choisir les fichiers")+'<input type="file" multiple accept=".pdf,.pptx,.docx" data-resup="1" hidden></label>'+
    (DB.mode==="local"?'<p class="small ko">Mode local : les supports restent sur cet appareil.</p>':'')+'</section>';
  return h;
}
/* ================= Visite ================= */
function vVisite(){
  var e=byId(S.id), d=S.vis;
  var h='<button class="linkbtn" data-act="fiche" data-id="'+esc(e.id)+'">‹ Retour à la fiche</button><div><p class="eyebrow">Visite de suivi · '+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1></div>';
  h+='<section class="card"><div class="grid g3"><label class="f">Date de la visite<input type="date" id="vdate" value="'+d.date+'"></label><label class="f">Prochaine visite prévue<input type="date" id="vnext" value="'+d.next+'"></label>'+
    '<label class="f">Chiffre d\'affaires du mois écoulé (FCFA, si donné)<input type="number" min="0" step="1000" id="vca" value="'+(d.ca||"")+'"></label></div>'+
    (e.fin&&e.fin.caMois?'<p class="small muted">Référence au diagnostic : '+money(e.fin.caMois)+' par mois.</p>':'')+'</section>';
  h+='<section class="card"><h3>Avancement des actions du PDI</h3><p class="small muted">Vérifiez chaque livrable sur place avant de changer son statut.</p>';
  (e.pdi||[]).forEach(function(p,i){ h+='<div class="row between" style="flex-wrap:nowrap;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line)"><div style="min-width:0"><b>'+esc(p.action)+'</b><div class="small muted">'+(p.nature?NATURES[p.nature]+' · ':'')+modShort(p.module)+' · livrable : '+esc(p.livrable)+' · échéance '+fd(p.echeance)+(p.statut!=="Fait"&&p.echeance<TODAY?' <b class="ko">(en retard)</b>':'')+'</div>'+mcLiens(p)+piecesHTML(e, p.pid?"p:"+p.pid:"p:-", i)+'</div><select data-vs="'+i+'" style="width:auto;flex:none" aria-label="Statut">'+["À faire","En cours","Fait"].map(function(x){return '<option'+(x===d.statuts[i]?" selected":"")+'>'+x+'</option>';}).join("")+'</select></div>'; });
  h+='</section>'+visPlanHTML(e, d)+'<section class="card"><h3>Appréciation globale</h3><div class="choice">'+["Vert","Orange","Rouge"].map(function(f){return '<label><input type="radio" name="vfeu" value="'+f+'"'+(d.feu===f?" checked":"")+'>'+feuChip(f)+'</label>';}).join("")+'</div>'+
    '<p class="small muted">Vert : dans les temps · Orange : retard rattrapable · Rouge : blocage.</p><label class="f">Observations et obstacles rencontrés<textarea id="vobs" placeholder="Ce qui a avancé, ce qui bloque, ce que le promoteur demande…">'+esc(d.obs)+'</textarea></label></section>';
  return h+'<div class="row between"><span></span><button class="btn primary" data-act="savevisite">Enregistrer la visite</button></div>';
}

/* ================= Tâches ================= */
/* Version 1.3 : chaque tâche peut être rattachée à un axe de la fiche de poste, avoir une priorité et se répéter chaque semaine ou chaque mois. */
var TACHE_AXE={"Diagnostic":"A1","Visite de suivi":"A7","Préparation du PDI":"A2","Formation à animer":"A4","Mise en relation":"A6","Conseil":"A3","Opportunité à diffuser":"A5","Mise à jour de la base":"A8","Rapport":"A9","Relance de carte d'adhésion":"A1","Autre":""};
var TYPES_T = Object.keys(TACHE_AXE);
var PRIOS = ["Haute","Normale","Basse"], RECUR = {"":"Une seule fois", hebdo:"Chaque semaine", mensuel:"Chaque mois"};
function enRetard(t){ return t.statut!=="Fait" && t.statut!=="Annulée" && t.echeance && t.echeance<TODAY; }
function canDelTask(t){ return isMgr() || (t.creePar===ME.email && t.assigneA===ME.email); }
/* Diagnostics et visites sont comptés depuis leur module : leur tâche se termine sans saisie d'activité. */
function tacheAvecActivite(t){ return t.axe && t.type!=="Diagnostic" && t.type!=="Visite de suivi"; }
function suiteTache(t){
  if(!t.recurrence || t.suiteCreee) return;
  var n=strip(t); delete n.id; n.echeance=addDur(t.echeance||TODAY, 1, t.recurrence==="hebdo"?"semaines":"mois"); n.statut="À faire"; n.dateFait=null; n.commentaire=""; n.realisationId=null; n.suiteCreee=false; n.dateCreation=now();
  DB.add("taches", n); t.suiteCreee=true;
}
function terminerTache(t, realId){
  var old=t.statut; t.statut="Fait"; t.dateFait=TODAY; if(realId) t.realisationId=realId;
  suiteTache(t); DB.save("taches", t.id, strip(t));
  if(old!=="Fait") journal("tache_faite", t.entrepriseId?byId(t.entrepriseId):null, "Tâche terminée : "+t.titre);
}
function lundi(off){ var d=new Date(TODAY+"T00:00:00Z"), w=(d.getUTCDay()+6)%7; d.setUTCDate(d.getUTCDate()-w+7*(off||0)); return d.toISOString().slice(0,10); }
function prioTag(p){ return p==="Haute" ? '<span class="tag ess">Priorité haute</span>' : p==="Basse" ? '<span class="tag">Priorité basse</span>' : ''; }
function vTaches(){
  var L=TACHES.slice(), mgr=isMgr();
  if(!mgr) L=L.filter(function(t){ return t.assigneA===ME.email || t.creePar===ME.email; });
  if(S.tf.qui) L=L.filter(function(t){return t.assigneA===S.tf.qui;});
  if(S.tf.axe) L=L.filter(function(t){return (t.axe||"")===S.tf.axe;});
  var vue=S.tf.vue||"liste";
  var h='<div class="row between"><div><p class="eyebrow">'+(mgr?"Attribution et suivi":"Mes tâches")+'</p><h1>Tâches</h1></div>'+(canCreate()?'<button class="btn primary" data-act="newtask">+ Nouvelle tâche</button>':'')+'</div>';
  if(S.newTask) h+=vTaskForm();
  var axes=window.YK_CADE.AXES;
  h+='<div class="card"><div class="row segtabs"><button class="btn sm'+(vue==="liste"?" primary":" ghost")+'" data-act="tvue" data-v="liste">Liste</button><button class="btn sm'+(vue==="semaine"?" primary":" ghost")+'" data-act="tvue" data-v="semaine">Semaine</button></div>'+
    '<div class="filters" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+(vue==="liste"?'<label class="f">Afficher<select id="tfst"><option value="ouvertes"'+(S.tf.statut==="ouvertes"?" selected":"")+'>Tâches ouvertes</option><option value="retard"'+(S.tf.statut==="retard"?" selected":"")+'>En retard</option><option value="faites"'+(S.tf.statut==="faites"?" selected":"")+'>Tâches terminées</option><option value=""'+(!S.tf.statut?" selected":"")+'>Toutes</option></select></label>':'<div></div>')+
    (mgr?'<label class="f">Attribuée à<select id="tfqui"><option value="">Tout le monde</option>'+conseillers().map(function(c){return '<option value="'+esc(c.email)+'"'+(S.tf.qui===c.email?" selected":"")+'>'+esc(cLab(c))+'</option>';}).join("")+'</select></label>':'<div></div>')+
    '<label class="f">Axe<select id="tfaxe"><option value="">Tous les axes</option>'+axes.map(function(x){ return '<option value="'+x.code+'"'+(S.tf.axe===x.code?" selected":"")+'>'+x.code+' · '+esc(x.lib)+'</option>'; }).join("")+'</select></label></div></div>';
  if(vue==="semaine") return h+vSemaine(L);
  if(S.tf.statut==="ouvertes") L=L.filter(function(t){return t.statut!=="Fait";}); else if(S.tf.statut==="faites") L=L.filter(function(t){return t.statut==="Fait";}); else if(S.tf.statut==="retard") L=L.filter(enRetard);
  var PR={Haute:0,Normale:1,Basse:2};
  L.sort(function(a,b){ return (a.statut==="Fait")-(b.statut==="Fait") || (enRetard(b)-enRetard(a)) || ((PR[a.priorite]||1)-(PR[b.priorite]||1)) || ((a.echeance||"9")<(b.echeance||"9")?-1:1); });
  h+='<p class="small muted">'+L.length+' tâche(s)'+(L.filter(enRetard).length?' · <b class="ko">'+L.filter(enRetard).length+' en retard</b>':'')+'</p>';
  if(!L.length) h+='<p class="empty">Aucune tâche à afficher.</p>';
  L.forEach(function(t){ var late=enRetard(t), mine=t.assigneA===ME.email||mgr;
    h+='<div class="task'+(late?" late":"")+(t.statut==="Fait"?" done":"")+'"><div class="row between" style="align-items:flex-start"><div style="min-width:0"><b>'+(t.axe?'<span class="tag">'+esc(t.axe)+'</span> ':'')+esc(t.titre)+'</b> '+prioTag(t.priorite)+(t.recurrence?' <span class="tag">'+RECUR[t.recurrence]+'</span>':'')+
      '<div class="small muted">'+esc(t.type)+(t.typeAction?' · '+esc(t.typeAction):'')+(t.entrepriseNom?' · <a href="#" data-act="fiche" data-id="'+esc(t.entrepriseId)+'">'+esc(t.entrepriseNom)+'</a>':'')+' · attribuée à '+esc(court(t.assigneA))+' par '+esc(court(t.creePar))+' · échéance '+fd(t.echeance)+(late?' <b class="ko">en retard de '+days(t.echeance,TODAY)+' j</b>':'')+'</div>'+(t.description?'<p class="small">'+esc(t.description)+'</p>':'')+'</div>'+
      (mine?'<select data-tst="'+esc(t.id)+'" style="width:auto" aria-label="Statut">'+["À faire","En cours","Fait"].map(function(x){return '<option'+(x===t.statut?" selected":"")+'>'+x+'</option>';}).join("")+'</select>':stat(t.statut))+'</div>'+
      (mine && t.statut!=="Fait" && tacheAvecActivite(t)?'<div class="row"><button class="btn sm primary" data-act="c_fromtask" data-id="'+esc(t.id)+'">Terminer et saisir l\'activité réalisée</button></div>':'')+
      (mine?'<input type="text" data-tcom="'+esc(t.id)+'" value="'+esc(t.commentaire||"")+'" placeholder="Commentaire ou compte rendu (enregistré en quittant le champ)">':(t.commentaire?'<p class="small">'+esc(t.commentaire)+'</p>':''))+
      (t.dateFait?'<p class="small muted">Terminée le '+fd(t.dateFait)+(t.realisationId?' · activité enregistrée dans le journal':'')+'</p>':'')+
      (canDelTask(t)?'<div class="row"><button class="btn ghost danger sm" data-act="deltask" data-id="'+esc(t.id)+'">'+(S.confirmT===t.id?"Confirmer la suppression":"Supprimer la tâche")+'</button></div>':'')+'</div>'; });
  return h;
}
/* Vue « Semaine » : une ligne par membre, une colonne par jour, les tâches placées à leur échéance. */
function vSemaine(L){
  var off=S.tf.sem||0, d0=lundi(off), jours=[0,1,2,3,4,5,6].map(function(i){ return addDur(d0,i,"jours"); }), fin=jours[6];
  var J=["Lun.","Mar.","Mer.","Jeu.","Ven.","Sam.","Dim."];
  var gens=isMgr() ? conseillers().filter(function(c){ return !S.tf.qui || c.email===S.tf.qui; }) : [{email:ME.email, nom:"Moi"}];
  var avant=L.filter(function(t){ return enRetard(t) && t.echeance<d0; });
  var h='<section class="card"><div class="row between"><button class="btn sm ghost" data-act="tsem" data-v="-1">‹ Semaine précédente</button><b>Semaine du '+fd(d0)+' au '+fd(fin)+'</b><button class="btn sm ghost" data-act="tsem" data-v="1">Semaine suivante ›</button></div>'+
    (off?'<div><button class="linkbtn" data-act="tsem" data-v="0">Revenir à cette semaine</button></div>':'');
  if(avant.length && off===0) h+='<p class="small"><b class="ko">'+avant.length+' tâche(s) en retard</b> d\'avant cette semaine : affichez la vue « Liste », filtre « En retard ».</p>';
  h+='<div class="tablewrap"><table class="semaine"><thead><tr><th>Membre</th>'+jours.map(function(j,i){ return '<th'+(j===TODAY?' style="color:var(--accent)"':'')+'>'+J[i]+' '+Number(j.slice(8))+'</th>'; }).join("")+'</tr></thead><tbody>';
  gens.forEach(function(g){
    h+='<tr><td><b>'+esc(cLab(g))+'</b></td>'+jours.map(function(j){
      var T=L.filter(function(t){ return t.assigneA===g.email && t.echeance===j && t.statut!=="Annulée"; });
      return '<td style="vertical-align:top;min-width:110px">'+T.map(function(t){ var late=enRetard(t);
        return '<div class="small" style="border-left:3px solid '+(t.statut==="Fait"?"var(--good)":late?"var(--bad)":t.priorite==="Haute"?"var(--accent)":"var(--line)")+';padding:2px 0 2px 6px;margin-bottom:6px;'+(t.statut==="Fait"?"opacity:.6;text-decoration:line-through":"")+'">'+(t.axe?'<b>'+esc(t.axe)+'</b> ':'')+esc(t.titre)+'</div>'; }).join("")+'</td>'; }).join("")+'</tr>'; });
  h+='</tbody></table></div><p class="small muted">Bordure rouge : en retard · orange : priorité haute · verte : terminée.</p></section>';
  return h;
}
function vTaskForm(){
  var t=S.newTask, mgr=isMgr();
  var ents=ENT.slice().sort(function(a,b){return a.nom<b.nom?-1:1;});
  var axes=window.YK_CADE.AXES, tys=t.axe?window.YK_CADE.typesOf(t.axe):[];
  return '<section class="editor"><h3 class="full">Nouvelle tâche</h3>'+
    '<label class="f full">Titre<input type="text" id="tk_titre" value="'+esc(t.titre)+'" placeholder="Ex. : Réaliser le diagnostic 360°"></label>'+
    '<label class="f">Type<select id="tk_type">'+TYPES_T.map(function(x){return '<option'+(t.type===x?" selected":"")+'>'+x+'</option>';}).join("")+'</select></label>'+
    '<label class="f">Axe de la fiche de poste<select id="tk_axe"><option value="">Sans axe</option>'+axes.map(function(x){ return '<option value="'+x.code+'"'+(t.axe===x.code?" selected":"")+'>'+x.code+' · '+esc(x.lib)+'</option>'; }).join("")+'</select></label>'+
    (tys.length && tacheAvecActivite(t)?'<label class="f full">Type d\'action (pour la saisie de l\'activité)<select id="tk_ta">'+tys.map(function(x){ return '<option'+(t.typeAction===x.t?" selected":"")+'>'+esc(x.t)+'</option>'; }).join("")+'</select></label>':'')+
    (mgr?'<label class="f">Attribuée à<select id="tk_qui">'+conseillers().map(function(c){return '<option value="'+esc(c.email)+'"'+(t.assigneA===c.email?" selected":"")+'>'+esc(cLab(c))+'</option>';}).join("")+'</select></label>':'<p class="small muted">Tâche pour vous-même.</p>')+
    '<label class="f">Échéance<input type="date" id="tk_ech" value="'+esc(t.echeance)+'"></label>'+
    '<label class="f">Priorité<select id="tk_prio">'+PRIOS.map(function(x){ return '<option'+(t.priorite===x?" selected":"")+'>'+x+'</option>'; }).join("")+'</select></label>'+
    '<label class="f">Répétition<select id="tk_rec">'+Object.keys(RECUR).map(function(k){ return '<option value="'+k+'"'+(t.recurrence===k?" selected":"")+'>'+RECUR[k]+'</option>'; }).join("")+'</select></label>'+
    '<label class="f full">Entreprise concernée (facultatif)<select id="tk_ent"><option value="">Aucune</option>'+ents.map(function(e){return '<option value="'+esc(e.id)+'"'+(t.entrepriseId===e.id?" selected":"")+'>'+esc(e.nom)+' · '+esc(e.id)+'</option>';}).join("")+'</select></label>'+
    (mgr?'<label class="full" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="tk_attr"'+(t.attribuer?" checked":"")+'> Attribuer aussi l\'entreprise à ce conseiller (il pourra la diagnostiquer et suivre son PDI)</label>':'')+
    '<label class="f full">Consignes<textarea id="tk_desc">'+esc(t.description)+'</textarea></label>'+
    '<p class="small muted full">Une tâche répétée se recrée automatiquement à l\'échéance suivante dès qu\'elle est terminée.</p>'+
    '<div class="full row between"><button class="btn ghost" data-act="canceltask">Annuler</button><button class="btn primary" data-act="savetask">'+(mgr?"Attribuer la tâche":"Créer la tâche")+'</button></div></section>';
}

/* ================= Rapports ================= */
var MOISN=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
function periode(r){
  var y=r.annee, a, b, lab, f;
  function fin(yy,mm){ return new Date(Date.UTC(yy,mm,0)).toISOString().slice(0,10); }
  if(r.type==="mois"){ a=y+"-"+String(r.idx).padStart(2,"0")+"-01"; b=fin(y,r.idx); lab=MOISN[r.idx-1]+" "+y+" (rapport mensuel)"; f=y+"-"+String(r.idx).padStart(2,"0"); }
  else if(r.type==="trimestre"){ var m0=(r.idx-1)*3+1; a=y+"-"+String(m0).padStart(2,"0")+"-01"; b=fin(y,m0+2); lab=["1er","2e","3e","4e"][r.idx-1]+" trimestre "+y+" (rapport trimestriel)"; f=y+"-T"+r.idx; }
  else if(r.type==="semestre"){ var s0=r.idx===1?1:7; a=y+"-"+String(s0).padStart(2,"0")+"-01"; b=fin(y,s0+5); lab=(r.idx===1?"1er":"2e")+" semestre "+y+" (rapport semestriel)"; f=y+"-S"+r.idx; }
  else { a=y+"-01-01"; b=y+"-12-31"; lab="Année "+y+" (rapport annuel)"; f=String(y); }
  return {debut:a, fin:b, label:lab, fichier:f};
}
var JTYPES={recette_pe:"Recette PE", inscription_programme:"Inscription au programme", entreprise_creee:"Nouvelle entreprise", entreprise_modifiee:"Fiche modifiée", import:"Import", diagnostic:"Diagnostic", pdi_valide:"PDI validé", action_faite:"Action réalisée", visite:"Visite de suivi", tache_creee:"Tâche attribuée", tache_faite:"Tâche terminée", membre:"Équipe", attribution:"Attribution", piece_jointe:"Pièce justificative", realisation:"Activité CADE", adhesion:"Carte d'adhésion"};
function calcRapport(){
  var P=periode(S.rap), inP=function(d){ return d && String(d).slice(0,10)>=P.debut && String(d).slice(0,10)<=P.fin; };
  var R={P:P, nouv:0, diags:[], pdiVal:0, actFaites:0, actRetard:0, actEnCours:0, visites:0, feux:{Vert:0,Orange:0,Rouge:0}, caVar:[], tCrees:0, tFaites:0, tRetard:0, besoins:{}, cons:{}, seg:{A:0,B:0,C:0}, volets:VOLETS.map(function(){return {o:0,app:0};}), formalisees:0};
  function C(em){ return R.cons[em]=R.cons[em]||{d:0,v:0,a:0,t:0}; }
  ENT.forEach(function(e){
    if(inP(e.dateIns)) R.nouv++;
    (e.diags||[]).forEach(function(d){ if(inP(d.date)){ R.diags.push({e:e,d:d}); C(d.auteur).d++; } });
    if(inP(e.pdiValide)) R.pdiVal++;
    var dv=null; (e.visites||[]).forEach(function(v){ if(inP(v.date)){ R.visites++; C(v.auteur).v++; dv=v; if(v.ca && e.fin && e.fin.caMois) R.caVar.push((v.ca/e.fin.caMois-1)*100); } });
    if(dv) R.feux[dv.feu]=(R.feux[dv.feu]||0)+1;
    (e.pdi||[]).forEach(function(p){
      if(p.statut==="Fait" && inP(p.dateFait)){ R.actFaites++; C(p.faitPar||e.conseiller).a++; }
      if(p.statut!=="Fait" && p.echeance<=P.fin && p.echeance<TODAY) R.actRetard++;
      if(p.statut!=="Fait" && p.debut<=P.fin){ R.actEnCours++; if(p.module && p.module!=="CI") R.besoins[p.module]=(R.besoins[p.module]||0)+1; }
    });
    if(e.notes){ R.seg[segOf(e)]++; (e.volets||[]).forEach(function(s,i){ if(s!=="Non applicable"){ R.volets[i].app++; if(s==="Obtenu") R.volets[i].o++; } }); }
  });
  TACHES.forEach(function(t){ if(inP(t.dateCreation)) R.tCrees++; if(t.statut==="Fait" && inP(t.dateFait)){ R.tFaites++; C(t.assigneA).t++; } if(t.statut!=="Fait" && t.echeance && t.echeance<=P.fin && t.echeance<TODAY) R.tRetard++; });
  R.journal=JOURNAL.filter(function(j){ return inP(j.jour); }).sort(function(a,b){ return a.date<b.date?-1:1; }).map(function(j){ j.typeLabel=JTYPES[j.type]||j.type; return j; });
  R.entDiag={}; R.diags.forEach(function(x){ R.entDiag[x.e.id]=1; });
  var caMoy=R.caVar.length? Math.round(R.caVar.reduce(function(a,b){return a+b;},0)/R.caVar.length) : null;
  R.caMoy=caMoy;
  R.indicateurs=[["Entreprises du portefeuille",ENT.length],["Nouvelles entreprises inscrites sur la période",R.nouv],["Diagnostics 360° réalisés",R.diags.length],["Entreprises diagnostiquées (distinctes)",Object.keys(R.entDiag).length],
    ["PDI validés",R.pdiVal],["Visites de suivi réalisées",R.visites],["Actions du PDI réalisées",R.actFaites],["Actions du PDI en cours",R.actEnCours],["Actions du PDI en retard",R.actRetard],
    ["Évolution moyenne du CA mensuel relevé (%)",caMoy==null?"—":caMoy],["Tâches attribuées",R.tCrees],["Tâches terminées",R.tFaites],["Tâches en retard",R.tRetard]];
  R.besoinsL=Object.keys(R.besoins).sort(function(a,b){return R.besoins[b]-R.besoins[a];}).map(function(k){ return [MOD[k], R.besoins[k]]; });
  R.besoins=R.besoinsL;
  R.parConseiller=Object.keys(R.cons).filter(Boolean).map(function(k){ var c=R.cons[k]; return [membreNom(k), c.d, c.v, c.a, c.t]; });
  R.fichier=P.fichier;
  return R;
}
function rapportHTML(R, impression){
  var P=R.P, h='<div class="report">';
  if(impression) h+='<p class="muted">'+esc(CFG.nomStructure)+' · '+esc(CFG.nomApplication)+'</p><h1>Rapport d\'activités d\'accompagnement</h1>';
  h+='<p><b>'+esc(P.label)+'</b> · du '+fd(P.debut)+' au '+fd(P.fin)+' · établi le '+fd(TODAY)+' par '+esc(membreNom(ME.email))+'</p>';
  var fm=[];
  fm.push(R.diags.length+" diagnostic(s) 360° réalisé(s) sur "+Object.keys(R.entDiag).length+" entreprise(s)");
  fm.push(R.visites+" visite(s) de suivi");
  fm.push(R.actFaites+" action(s) du PDI réalisée(s), "+R.actRetard+" en retard");
  if(R.pdiVal) fm.push(R.pdiVal+" PDI validé(s)");
  if(R.caMoy!=null) fm.push("évolution moyenne du chiffre d'affaires mensuel relevé : "+(R.caMoy>=0?"+":"")+R.caMoy+" % par rapport au diagnostic");
  if(R.tCrees||R.tFaites) fm.push(R.tFaites+" tâche(s) terminée(s) sur "+R.tCrees+" attribuée(s)");
  h+='<h2>Faits marquants</h2><p>Sur la période, l\'accompagnement a porté sur '+fm.join(" ; ")+'.</p>';
  h+='<h2>Indicateurs de la période</h2><div class="'+(impression?"kpis":"grid g4")+'">'+R.indicateurs.slice(1,9).map(function(i){ return impression?'<div><b>'+i[1]+'</b><br>'+esc(i[0])+'</div>':kpi(i[1],i[0]); }).join("")+'</div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Indicateur</th><th class="num">Valeur</th></tr></thead><tbody>'+R.indicateurs.map(function(i){ return '<tr><td>'+esc(i[0])+'</td><td class="num">'+esc(i[1])+'</td></tr>'; }).join("")+'</tbody></table></div>';
  h+='<h2>Situation du portefeuille en fin de période</h2><div class="tablewrap"><table><thead><tr><th>Segment</th><th class="num">Entreprises</th></tr></thead><tbody>'+["A","B","C"].map(function(s){ return '<tr><td>'+s+' · '+SEGLAB[s]+'</td><td class="num">'+R.seg[s]+'</td></tr>'; }).join("")+'</tbody></table></div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Formalisation (volets FVE)</th><th class="num">Obtenu / concernées</th></tr></thead><tbody>'+VOLETS.map(function(V,i){ return '<tr><td>'+V.nom+'</td><td class="num">'+R.volets[i].o+' / '+R.volets[i].app+'</td></tr>'; }).join("")+'</tbody></table></div>';
  h+='<div class="tablewrap"><table><thead><tr><th>Appréciation à la dernière visite de la période</th><th class="num">Entreprises</th></tr></thead><tbody>'+["Vert","Orange","Rouge"].map(function(f){ return '<tr><td>'+f+'</td><td class="num">'+(R.feux[f]||0)+'</td></tr>'; }).join("")+'</tbody></table></div>';
  h+='<h2>Besoins de formation identifiés</h2>'+(R.besoins.length?'<div class="tablewrap"><table><thead><tr><th>Formation recommandée</th><th class="num">Entreprises</th></tr></thead><tbody>'+R.besoins.map(function(b){ return '<tr><td>'+esc(b[0])+'</td><td class="num">'+b[1]+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="muted">Aucun besoin en cours.</p>');
  if(R.parConseiller.length>1 || MEMBRES.length) h+='<h2>Activités par conseiller</h2><div class="tablewrap"><table><thead><tr><th>Conseiller</th><th class="num">Diagnostics</th><th class="num">Visites</th><th class="num">Actions réalisées</th><th class="num">Tâches terminées</th></tr></thead><tbody>'+R.parConseiller.map(function(r){ return '<tr><td>'+esc(r[0])+'</td><td class="num">'+r[1]+'</td><td class="num">'+r[2]+'</td><td class="num">'+r[3]+'</td><td class="num">'+r[4]+'</td></tr>'; }).join("")+'</tbody></table></div>';
  h+='<h2>Diagnostics réalisés</h2>'+(R.diags.length?'<div class="tablewrap"><table><thead><tr><th>Date</th><th>Entreprise</th><th class="num">Score</th><th>Segment</th></tr></thead><tbody>'+R.diags.map(function(x){ return '<tr><td>'+fd(x.d.date)+'</td><td>'+esc(x.e.nom)+'</td><td class="num">'+(scoreOf(x.d)?scoreOf(x.d).txt:"—")+'</td><td>'+(x.d.segment||"")+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="muted">Aucun diagnostic sur la période.</p>');
  h+='<h2>Journal des activités</h2>'+(R.journal.length?'<div class="tablewrap"><table><thead><tr><th>Date</th><th>Activité</th><th>Entreprise</th><th>Détail</th><th>Par</th></tr></thead><tbody>'+R.journal.map(function(j){ return '<tr><td>'+fd(j.jour)+'</td><td>'+esc(j.typeLabel)+'</td><td>'+esc(j.entrepriseNom||"")+'</td><td>'+esc(j.texte)+'</td><td>'+esc(court(j.auteur))+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="muted">Aucune activité enregistrée sur la période.</p>');
  return h+'</div>';
}
function vRapports(){
  var r=S.rap, ys=[]; for(var y=Number(TODAY.slice(0,4)); y>=2024; y--) ys.push(y);
  var idxOpts = r.type==="mois" ? MOISN.map(function(m,i){ return [i+1,m]; }) : r.type==="trimestre" ? [[1,"1er trimestre"],[2,"2e trimestre"],[3,"3e trimestre"],[4,"4e trimestre"]] : r.type==="semestre" ? [[1,"1er semestre"],[2,"2e semestre"]] : [];
  var h='<div class="row between"><div><p class="eyebrow">Accompagnement et suivi</p><h1>Rapports d\'activités</h1></div><div class="row"><button class="btn primary" data-act="rappdf">Télécharger en PDF</button><button class="btn" data-act="rapdoc">Télécharger en Word</button><button class="btn" data-act="rapxls">Exporter en Excel</button><button class="btn ghost" data-act="raprint">Imprimer</button></div></div>';
  h+='<div class="card"><div class="filters" style="grid-template-columns:1fr 1fr 1fr"><label class="f">Périodicité<select id="rtype">'+[["mois","Mensuel"],["trimestre","Trimestriel"],["semestre","Semestriel"],["annee","Annuel"]].map(function(o){ return '<option value="'+o[0]+'"'+(r.type===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label>'+
    (idxOpts.length?'<label class="f">Période<select id="ridx">'+idxOpts.map(function(o){ return '<option value="'+o[0]+'"'+(r.idx===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label>':'<div></div>')+
    '<label class="f">Année<select id="ran">'+ys.map(function(y){ return '<option'+(r.annee===y?" selected":"")+'>'+y+'</option>'; }).join("")+'</select></label></div></div>';
  return h+'<section class="card">'+rapportHTML(calcRapport(), false)+'</section>';
}

/* ================= Bibliothèque ================= */
function vBiblio(){
  var own=isOwner(), list=LIB.filter(function(l){ return (!S.bseg || l.segs.indexOf(S.bseg)>=0) && (!S.bnat || l.nature===S.bnat); });
  var h='<div class="row between"><div><p class="eyebrow">Référentiel '+(own?"modifiable":"en consultation")+'</p><h1>Bibliothèque d\'actions</h1></div></div>';
  h+='<p class="muted" style="max-width:75ch">L\'application puise ici pour générer chaque PDI. Chaque action est rattachée à un module TAXAWU PME ou à une unité FVE, précise sa nature et se déclenche selon la note, un volet de formalisation non obtenu, un frein ou un point d\'attention.'+(own?" Vos modifications s'appliquent aux PDI générés ensuite.":"")+'</p>';
  h+='<div class="card"><div class="filters"><label class="f">Nature d\'action<select id="bnat"><option value="">Toutes</option>'+Object.keys(NATURES).map(function(k){return '<option value="'+k+'"'+(S.bnat===k?" selected":"")+'>'+NATURES[k]+'</option>';}).join("")+'</select></label>'+
    '<label class="f">Segment<select id="bseg"><option value="">Tous</option>'+["A","B","C"].map(function(s){return '<option value="'+s+'"'+(S.bseg===s?" selected":"")+'>'+s+' · '+SEGLAB[s]+'</option>';}).join("")+'</select></label><div class="small muted" style="align-self:end">'+list.length+' action(s) · '+LIB.filter(function(l){return l.actif;}).length+' active(s)</div></div></div>';
  DIMS.forEach(function(D,di){
    var rows=list.filter(function(l){return l.dim===di;});
    h+='<section class="card"><div class="row between"><div><h2>'+D.nom+'</h2><div class="row" style="margin-top:4px">'+D.mods.map(function(m){return '<span class="tag">'+modShort(m)+'</span>';}).join("")+'</div></div>'+(own?'<button class="btn sm primary" data-act="libnew" data-dim="'+di+'">+ Ajouter une action</button>':'')+'</div>';
    if(S.edit && S.edit.dim===di) h+=libEditor();
    if(!rows.length) h+='<p class="empty">Aucune action pour ces filtres.</p>';
    rows.forEach(function(l){
      h+='<div class="lib-row'+(l.actif?"":" inactive")+'"><div class="row between" style="align-items:flex-start"><div class="row">'+natTag(l.nature)+typeTag(l.type)+l.segs.map(function(s){return '<span class="seg '+s+'">'+s+'</span>';}).join("")+(l.actif?'':'<span class="tag off">désactivée</span>')+'</div>'+
        (own?'<div class="row"><button class="btn sm" data-act="libedit" data-id="'+esc(l.id)+'">Modifier</button><button class="btn sm ghost" data-act="libdup" data-id="'+esc(l.id)+'">Dupliquer</button><button class="btn sm ghost" data-act="libtog" data-id="'+esc(l.id)+'">'+(l.actif?"Désactiver":"Activer")+'</button></div>':'')+'</div>'+
        '<b>'+esc(recoText(l.module))+'</b><span>'+esc(l.action)+'</span>'+(l.outil?'<span class="small">Outil ou modèle : '+esc(l.outil)+'</span>':'')+
        '<span class="small muted">Se déclenche si : '+trigText(l)+' · Livrable : '+esc(l.livrable)+' · '+esc(l.modalite)+' · '+esc(l.partenaire)+' · durée indicative '+l.mois+' '+(l.unite||"mois")+'</span></div>'; });
    h+='</section>'; });
  return h;
}
function libEditor(){
  var l=S.edit, t=l.t;
  var h='<div class="editor"><h3 class="full">'+(libById(l.id)?"Modifier l'action":"Nouvelle action · "+DIMS[l.dim].nom)+'</h3>';
  h+='<label class="f">Dimension<select data-le="dim">'+DIMS.map(function(D,i){return '<option value="'+i+'"'+(l.dim===i?" selected":"")+'>'+D.nom+'</option>';}).join("")+'</select></label>';
  h+='<label class="f">Nature de l\'action<select data-le="nature">'+Object.keys(NATURES).map(function(k){return '<option value="'+k+'"'+(l.nature===k?" selected":"")+'>'+NATURES[k]+'</option>';}).join("")+'</select></label>';
  h+='<label class="f">Caractère<select data-le="type">'+Object.keys(TYPES).map(function(k){return '<option value="'+k+'"'+(l.type===k?" selected":"")+'>'+TYPES[k]+'</option>';}).join("")+'</select></label>';
  h+='<label class="f full">Formation recommandée<select data-le="module">'+Object.keys(MOD).map(function(k){return '<option value="'+k+'"'+(l.module===k?" selected":"")+'>'+esc(MOD[k])+'</option>';}).join("")+'</select></label>';
  h+='<div class="f full"><span class="small muted" style="font-weight:600">Segments visés</span><div class="choice">'+["A","B","C"].map(function(s){return '<label><input type="checkbox" data-leseg="'+s+'"'+(l.segs.indexOf(s)>=0?" checked":"")+'>'+s+' · '+SEGLAB[s]+'</label>';}).join("")+'</div></div>';
  h+='<label class="f">Se déclenche si la note est ≤<select data-le="tn"><option value="">(pas de condition de note)</option>'+[1,2,3,4].map(function(n){return '<option value="'+n+'"'+(t.n===n?" selected":"")+'>'+n+'</option>';}).join("")+'</select></label>';
  h+='<label class="f">ou si ce volet FVE n\'est pas obtenu<select data-le="tv"><option value="">(aucun)</option>'+VOLETS.map(function(V,i){return '<option value="'+i+'"'+(t.v===i?" selected":"")+'>'+V.nom+'</option>';}).join("")+'</select></label>';
  h+='<label class="f">ou si ce point d\'attention est coché<select data-le="ta"><option value="">(aucun)</option>'+Object.keys(ATT).map(function(k){return '<option value="'+k+'"'+(t.att===k?" selected":"")+'>'+ATT[k]+'</option>';}).join("")+'<option value="frein"'+(t.frein?" selected":"")+'>Un frein à la formalisation exprimé</option></select></label>';
  h+='<label class="f full">Action pratique<textarea data-le="action">'+esc(l.action)+'</textarea></label>';
  h+='<label class="f full">Outil ou modèle fourni<input type="text" data-le="outil" value="'+esc(l.outil||"")+'" placeholder="Ex. : plan de trésorerie sur 6 mois (modèle TAXAWU M4)"></label>';
  h+='<label class="f">Livrable vérifiable<input type="text" data-le="livrable" value="'+esc(l.livrable)+'"></label>';
  h+='<label class="f">Modalité<input type="text" data-le="modalite" value="'+esc(l.modalite)+'"></label>';
  h+='<label class="f">Partenaire<input type="text" data-le="partenaire" value="'+esc(l.partenaire)+'"></label>';
  h+='<div class="f"><span>Durée indicative (modifiable dans chaque PDI)</span><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="number" min="1" style="width:80px" aria-label="Durée" data-le="mois" value="'+l.mois+'"><select aria-label="Unité" data-le="unite">'+UNITES.map(function(u){return '<option'+(u===(l.unite||"mois")?" selected":"")+'>'+u+'</option>';}).join("")+'</select></div></div>';
  h+='<p class="full rule"><b>Aperçu dans le PDI :</b> '+esc(recoText(l.module))+'</p>';
  return h+'<div class="full row between"><button class="btn ghost" data-act="libcancel">Annuler</button><button class="btn primary" data-act="libsave">Enregistrer l\'action</button></div></div>';
}

/* ================= Équipe et partage ================= */
function vEquipe(){
  var h='<div><p class="eyebrow">'+(isOwner()?"Droits d'accès":"Votre accès")+'</p><h1>'+(isOwner()?"Équipe et partage":"Équipe et exports")+'</h1></div>';
  h+='<section class="card"><h2>Membres</h2><p class="muted">Chaque membre se connecte avec son compte Google. Un <b>conseiller</b> peut réaliser les diagnostics, suivre les PDI et faire les visites des entreprises qui lui sont attribuées, et recevoir des tâches. Le <b>Responsable gestion portefeuille des entreprises (programme Yokkute)</b> est aussi conseiller (diagnostics, PDI, visites, tâches pour lui-même) ; en plus, il voit toute l\'équipe, attribue les tâches, réattribue les entreprises, fixe le plan annuel et corrige les saisies. Un agent d\'<b>accueil / caisse</b> enregistre les visiteurs et les ventes de cartes d\'adhésion dans « Activités CADE ». Un <b>agent Plateforme électronique (PE)</b> enregistre les recettes des prestations numériques (étiquettes, logos, factures, supports de communication…) dans l\'onglet « Recettes PE ». Un <b>lecteur</b> consulte tout sans rien modifier (hiérarchie, partenaires internes).</p>';
  h+='<div class="tablewrap"><table><thead><tr><th>Membre</th><th>Rôle</th><th class="hide-sm">Entreprises</th><th>Accès</th>'+(isOwner()?'<th></th>':'')+'</tr></thead><tbody>';
  h+='<tr><td>'+(isOwner()?'<input type="text" data-onom="1" value="'+esc(PROFIL_OWNER.nom||"")+'" placeholder="Prénom et nom" aria-label="Nom du propriétaire"><input type="text" data-ofonc="1" value="'+esc(PROFIL_OWNER.fonction||"")+'" placeholder="Fonction (signature des rapports)" aria-label="Fonction du propriétaire" style="margin-top:4px">':'<b>'+esc(PROFIL_OWNER.nom||OWNER)+'</b>'+(PROFIL_OWNER.fonction?'<div class="small">'+esc(PROFIL_OWNER.fonction)+'</div>':''))+'<div class="small muted">'+esc(OWNER)+'</div></td><td>Propriétaire</td><td class="hide-sm num">'+ENT.filter(function(e){return e.conseiller===OWNER;}).length+'</td><td><span class="ok">Actif</span></td>'+(isOwner()?'<td></td>':'')+'</tr>';
  MEMBRES.slice().sort(function(a,b){return a.email<b.email?-1:1;}).forEach(function(m){
    h+='<tr><td>'+(isOwner()?'<input type="text" data-mnom="'+esc(m.email)+'" value="'+esc(m.nom||"")+'" placeholder="Prénom et nom" aria-label="Nom du membre"><input type="text" data-mfonc="'+esc(m.email)+'" value="'+esc(m.fonction||"")+'" placeholder="Fonction (signature des rapports)" aria-label="Fonction du membre" style="margin-top:4px">':'<b>'+esc(m.nom||m.email)+'</b>'+(m.fonction?'<div class="small">'+esc(m.fonction)+'</div>':''))+'<div class="small muted">'+esc(m.email)+'</div></td><td>'+(isOwner()?'<select data-mrole="'+esc(m.email)+'" style="width:100%;max-width:240px" title="'+esc(ROLES[m.role]||m.role)+'">'+["chef","conseiller","accueil","pe","lecteur"].map(function(r){ return '<option value="'+r+'"'+(m.role===r?" selected":"")+'>'+ROLES[r]+'</option>'; }).join("")+'</select>':(ROLES[m.role]||m.role))+'</td>'+
      '<td class="hide-sm num">'+ENT.filter(function(e){return e.conseiller===m.email;}).length+'</td><td>'+(m.actif?'<span class="ok">Actif</span>':'<span class="ko">Suspendu</span>')+'</td>'+
      (isOwner()?'<td><div class="row"><button class="btn sm ghost" data-act="mtog" data-id="'+esc(m.email)+'">'+(m.actif?"Suspendre":"Réactiver")+'</button><button class="btn sm ghost danger" data-act="mdel" data-id="'+esc(m.email)+'">Retirer</button></div></td>':'')+'</tr>'; });
  h+='</tbody></table></div>';
  if(isOwner()) h+='<div class="grid g4" style="align-items:end"><label class="f">Nom<input type="text" id="m_nom" placeholder="Prénom et nom"></label><label class="f">Fonction<input type="text" id="m_fonc" placeholder="Ex. Conseiller en gestion d\'entreprise (CADE)"></label><label class="f">Adresse Gmail<input type="email" id="m_mail" placeholder="nom@gmail.com"></label><label class="f">Rôle<select id="m_role"><option value="chef">Responsable gestion portefeuille des entreprises (programme Yokkute)</option><option value="conseiller" selected>Conseiller</option><option value="accueil">Accueil / caisse</option><option value="pe">Agent Plateforme électronique (PE)</option><option value="lecteur">Lecteur</option></select></label><div><button class="btn primary" data-act="madd">Ajouter le membre</button></div><p class="small muted">Toute adresse e-mail convient (Gmail, Hotmail, Outlook, Yahoo, adresse professionnelle…). Avec un compte Google, la personne choisit « Se connecter avec Google » ; sinon, « Recevoir un lien de connexion par e-mail ».</p></div>'+
    '<p class="small muted">Retirer un membre ne supprime pas son travail : ses entreprises restent dans la base et peuvent être réattribuées.</p>';
  h+='</section>';
  h+='<section class="card"><h2>Exports</h2><div class="grid g3">'+
    '<div class="card" style="background:var(--surface-2)"><b>Export complet (Excel)</b><p class="small muted">Entreprises, diagnostics, PDI, visites, tâches, bibliothèque et équipe, une feuille par type. À faire chaque mois pour l\'archive du CADE.</p><button class="btn sm" data-act="exportall">Télécharger</button></div>'+
    '<div class="card" style="background:var(--surface-2)"><b>Modèle Excel</b><p class="small muted">Les 11 colonnes de l\'export CCIAK suivies des colonnes du CADE, pour enregistrer des entreprises en série.</p><button class="btn sm" data-act="modele">Télécharger</button></div>'+
    '<div class="card" style="background:var(--surface-2)"><b>Rapport d\'activités</b><p class="small muted">Mensuel, trimestriel, semestriel ou annuel, à télécharger en PDF, en Word ou en Excel.</p><button class="btn sm" data-act="go" data-v="rapports">Ouvrir les rapports</button></div></div></section>';
  h+='<section class="card"><h2>Mon compte</h2><p class="small">Connecté avec <b>'+esc(ME.email)+'</b> · rôle : '+String(ROLES[ME.role]||ME.role).toLowerCase()+(DB.mode==="local"?" · <b>mode local</b> (les données restent sur cet appareil ; renseignez js/config.js pour activer la base en ligne)":"")+'.</p><div class="row"><button class="btn" data-act="signout">Se déconnecter</button></div></section>';
  return h;
}

/* ================= Rendu ================= */
function render(){
  var app=document.getElementById("app"), shell=document.getElementById("shell"), out=document.getElementById("outside");
  if(DB.mode==="firebase" && !DB.user){ shell.hidden=true; out.hidden=false; out.innerHTML=vLogin(); return; }
  if(!ME){ shell.hidden=true; out.hidden=false; out.innerHTML='<div class="login"><div class="card"><p>Chargement…</p></div></div>'; return; }
  if(ME.role==="aucun"){ shell.hidden=true; out.hidden=false; out.innerHTML=vRefus(ME.m); return; }
  shell.hidden=false; out.hidden=true; out.innerHTML="";
  var v=S.view, html;
  try{
    if(v==="tableau") html=vTableau(); else if(v==="entreprises") html=vEntreprises(); else if(v==="newent") html=vEntForm(); else if(v==="fiche") html=vFiche();
    else if(v==="diag") html=S.dos?vDossier():S.diag?vDiag():vDiagPick(); else if(v==="pdi") html=vPDI(); else if(v==="visite") html=vVisite(); else if(v==="taches") html=vTaches();
    else if(v==="cade") html=window.YK_CADE.view();
    else if(v==="apparence") html=vApparence();
    else if(v==="rapports") html=vRapports(); else if(v==="biblio") html=vBiblio(); else if(v==="ressources") html=vRessources(); else html=vEquipe();
  }catch(err){ console.error(err); html='<section class="card"><h2>Erreur d\'affichage</h2><p class="small">'+esc(err.message)+'</p><button class="btn" data-act="go" data-v="tableau">Retour au tableau de bord</button></section>'; }
  if(ME.role==="lecteur") html='<p class="ro-banner">Accès en lecture seule : vous consultez le portefeuille sans pouvoir le modifier.</p>'+html;
  app.innerHTML=html;
  var top={fiche:"entreprises",pdi:"entreprises",visite:"entreprises",newent:"entreprises"}[v]||v, nb=mesTachesOuvertes().length;
  var items=navItems().map(function(n){ return '<button data-act="go" data-v="'+n[0]+'"'+(top===n[0]?' aria-current="page"':'')+'>'+IC[n[0]]+'<span>'+n[1]+'</span>'+(n[0]==="taches"&&nb?'<span class="badge">'+nb+'</span>':'')+'</button>'; }).join("");
  document.getElementById("nav").innerHTML=items;
  document.getElementById("tabbar").innerHTML=navItems().map(function(n){ return '<button data-act="go" data-v="'+n[0]+'"'+(top===n[0]?' aria-current="page"':'')+'>'+IC[n[0]]+'<span>'+n[2]+(n[0]==="taches"&&nb?" ("+nb+")":"")+'</span></button>'; }).join("");
  document.getElementById("userbox").innerHTML='<b>'+esc(ME.nom||ME.email)+'</b><span class="role">'+(ROLES[ME.role]||ME.role)+'</span>';
  if(v==="entreprises"){ var a=document.getElementById("fseg"); if(a) a.value=S.f.seg; a=document.getElementById("ffeu"); if(a) a.value=S.f.feu; a=document.getElementById("fcons"); if(a) a.value=S.f.cons; }
  status(); S.stale=false;
}
function status(){
  var sy=document.getElementById("sync"); if(!sy) return;
  var txt, off=false;
  if(DB.mode==="local"){ txt="Mode local · données sur cet appareil"; off=true; }
  else if(!DB.online){ txt="Hors ligne · enregistré sur l'appareil"; off=true; }
  else if(DB.pending){ txt="Envoi des modifications…"; off=true; }
  else txt="En ligne · synchronisé";
  sy.className="pill sync"+(off?" off":""); sy.querySelector("span").textContent=txt;
}
function go(v,id){ S.addFor=null; S.confirmDel=null; S.view=v; if(id) S.id=id; render(); window.scrollTo(0,0); }

/* ================= Données : écoute ================= */
function refresh(){ if(EDIT_VIEWS.indexOf(S.view)>=0 || (S.view==="cade" && window.YK_CADE.editing()) || (S.view==="biblio"&&S.edit) || (S.view==="taches"&&S.newTask) || (S.view==="entreprises"&&S.imp) || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))){ S.stale=true; status(); return; } render(); }
DB.listen("entreprises", function(docs){ ENT_ALL=docs.map(function(d){ d.id=d.id||d._id; return d; }); ENT=ENT_ALL.filter(function(e){ return !e.horsSuivi; }); LOADED.entreprises=true; refresh(); });
DB.listen("membres", function(docs){ docs.forEach(function(d){ d.email=String(d.email||d._id).toLowerCase(); }); PROFIL_OWNER=docs.filter(function(d){ return d.email===OWNER; })[0]||{}; MEMBRES=docs.filter(function(d){ return d.email!==OWNER; }); LOADED.membres=true; if(ME && ME.role!=="proprietaire"){ var m=MEMBRES.filter(function(x){return x.email===ME.email;})[0]; if(m){ ME.role=m.actif?m.role:"aucun"; ME.nom=m.nom||ME.nom; } } refresh(); });
DB.listen("taches", function(docs){ TACHES=docs.map(function(d){ d.id=d.id||d._id; return d; }); refresh(); });
DB.listen("journal", function(docs){ JOURNAL=docs; refresh(); });
DB.listen("bibliotheque", function(docs){
  if(!docs.length){ LIB=JSON.parse(JSON.stringify(LIB_DEFAUT)); if(isOwner() && !LOADED.seeded){ LOADED.seeded=true; LIB.forEach(function(l){ DB.save("bibliotheque", l.id, l); }); } }
  else { LIB=docs.map(function(d){ d.id=d.id||d._id; delete d._id; return d; });
    /* Actions ajoutées au référentiel après le premier lancement (ex. MC10) : elles complètent la bibliothèque enregistrée. */
    var have={}; LIB.forEach(function(l){ have[l.id]=1; });
    var manq=LIB_DEFAUT.filter(function(l){ return !have[l.id]; });
    if(manq.length){ manq.forEach(function(l){ LIB.push(JSON.parse(JSON.stringify(l))); }); if(isOwner() && !LOADED.migr){ LOADED.migr=true; manq.forEach(function(l){ DB.save("bibliotheque", l.id, l); }); } }
    var maj=LIB.filter(function(l){ var a=majLib19(l), b=majLib21(l); return a||b; }); if(maj.length && isOwner() && !LOADED.maj19){ LOADED.maj19=true; maj.forEach(function(l){ DB.save("bibliotheque", l.id, l); }); }
    LIB.sort(function(a,b){ return (a.ordre||0)-(b.ordre||0) || (Number(String(a.id).slice(1))||1e9)-(Number(String(b.id).slice(1))||1e9) || (a.id<b.id?-1:1); }); }
  refresh(); });
DB.onStatus(status);
DB.onUser(function(u, m){
  if(!u){ ME=null; render(); return; }
  var role = (m && m.role==="proprietaire") ? "proprietaire" : (m && m.actif ? m.role : "aucun");
  ME={email:u.email, nom:(m&&m.nom)||u.nom, role:role, m:m};
  if(canCreate()) loadRes();
  render();
});

/* ================= Événements ================= */
document.addEventListener("click", function(ev){
  var t=ev.target.closest("[data-act]"); if(!t) return;
  var a=t.getAttribute("data-act"); if(t.tagName==="A") ev.preventDefault();
  if(a.indexOf("c_")===0){ window.YK_CADE.click(t, a); return; }
  if(a==="theme"){ choisirApp("yk_theme", t.getAttribute("data-t")); return; }
  if(a==="taille"){ choisirApp("yk_taille", t.getAttribute("data-t")); return; }
  if(a==="densite"){ choisirApp("yk_densite", t.getAttribute("data-t")); return; }
  if(a==="themereset"){ try{ ["yk_theme","yk_taille","yk_densite"].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){} appliquerApparence(); render(); toast("Réglages d'origine rétablis."); return; }
  if(a==="sendlink"){ var lm=String((document.getElementById("login_mail")||{}).value||"").trim().toLowerCase();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lm)){ toast("Saisissez une adresse e-mail valide."); return; }
    t.disabled=true; DB.sendLink(lm).then(function(){ toast("Lien envoyé à "+lm+". Ouvrez le courrier reçu sur cet appareil pour vous connecter."); })
      .catch(function(e){ var c=e&&e.code||""; toast(c==="auth/operation-not-allowed"?"La connexion par lien e-mail n'est pas encore activée dans Firebase (voir le LISEZMOI, version 1.21).":c==="auth/invalid-email"?"Adresse e-mail invalide.":c==="auth/quota-exceeded"?"Trop de liens envoyés aujourd'hui : réessayez demain ou utilisez Google.":"Envoi impossible : "+(e&&e.message||e)); })
      .then(function(){ t.disabled=false; }); return; }
  if(a==="signin"){ DB.signIn().catch(function(e){ toast("Connexion impossible : "+(e&&e.message||e)); }); return; }
  if(a==="signout"){ DB.signOut(); return; }
  if(a==="go"){ if(t.getAttribute("data-v")==="diag"){ S.diag=null; S.dos=null; } S.edit=null; S.newTask=null; go(t.getAttribute("data-v")); }
  else if(a==="fiche"){ S.dup=null; go("fiche", t.getAttribute("data-id")); }
  else if(a==="modele"){ YKX.modeleVierge(); }
  else if(a==="pdl"){ ouvrirPiece(byId(t.getAttribute("data-ent")), t.getAttribute("data-id")); }
  else if(a==="pdel"){ retirerPiece(byId(t.getAttribute("data-ent")), t.getAttribute("data-id")); }
  else if(a==="resdl"){ ouvrirRes(t.getAttribute("data-id")); }
  else if(a==="rseg"){ S.rseg=t.getAttribute("data-s"); render(); }
  else if(a==="exportall"){ YKX.exportTout(ENT, TACHES, LIB, MEMBRES); }
  else if(a==="closeimp"){ S.imp=null; render(); }
  else if(a==="doimport"){ appliquerImport(); }
  else if(a==="newent"){ S.newEnt={}; S.editId=null; S.dup=null; go("newent"); }
  else if(a==="editent"){ var ee=byId(t.getAttribute("data-id")); S.editId=ee.id; S.newEnt={}; ENT_FIELDS.forEach(function(f){ S.newEnt[f[0]]=ee[f[0]]; }); S.dup=null; go("newent"); }
  else if(a==="savent"){ saveEntForm(!!t.getAttribute("data-force")); }
  else if(a==="askdel"){ S.confirmDel=t.getAttribute("data-id"); render(); }
  else if(a==="canceldel"){ S.confirmDel=null; render(); }
  else if(a==="fret"){ S.f.ret=!S.f.ret; render(); }
  else if(a==="retirer"){ S.retrait=t.getAttribute("data-id"); render(); }
  else if(a==="retirerno"){ S.retrait=null; render(); }
  else if(a==="retirerok"){ var re=byId(t.getAttribute("data-id")), rm=String((document.getElementById("rmotif")||{}).value||"").trim(); if(!re) return; if(!rm){ toast("Indiquez le motif."); return; }
    re.horsSuivi={date:TODAY, par:ME.email, motif:rm}; saveEnt(re); ENT=ENT.filter(function(x){ return x.id!==re.id; }); journal("entreprise_modifiee", re, "Retirée du suivi · motif : "+rm); S.retrait=null; toast("Entreprise retirée du suivi : elle reste dans la base des adhérents."); go("entreprises"); }
  else if(a==="reintegrer"){ var ri=byId(t.getAttribute("data-id")); if(!ri) return; ri.horsSuivi=null; if(!ri.cohorte) ri.cohorte=TODAY.slice(0,4); saveEnt(ri); if(ENT.indexOf(ri)<0) ENT.push(ri); journal("entreprise_modifiee", ri, "Réintégrée au suivi · cohorte "+ri.cohorte); toast("Entreprise réintégrée au suivi."); render(); }
  else if(a==="delent"){ var de=byId(t.getAttribute("data-id")); DB.del("entreprises", de.id); journal("entreprise_modifiee", de, "Entreprise supprimée"); ENT=ENT.filter(function(x){return x.id!==de.id;}); ENT_ALL=ENT_ALL.filter(function(x){return x.id!==de.id;}); toast("Entreprise supprimée."); go("entreprises"); }
  else if(a==="newdiag"){ startDiag(t.getAttribute("data-id")); }
  else if(a==="addplan"||a==="delplan"){ var ea=byId(S.dos.id), da=dosD(ea), pa=planOfD(ea,da);
    if(a==="addplan") pa.custom.push({id:"X"+Date.now().toString(36), t:"", ax:0, prio:"Moyenne", delai:DELAIS3.C, resp:"", statut:"À faire", inc:true});
    else pa.custom=pa.custom.filter(function(c){ return c.id!==t.getAttribute("data-key"); });
    if(da.saved) saveEnt(ea); else saveDraft(); render(); }
  else if(a==="demoadd"){ demoCreate(); }
  else if(a==="demodel"){ S.confirmDemo=true; render(); }
  else if(a==="demodelno"){ S.confirmDemo=false; render(); }
  else if(a==="demodelok"){ demoDelete(); }
  else if(a==="dosplan"){ openDossier(t.getAttribute("data-id"), "pdi"); }
  else if(a==="dostab"){ S.dos.tab=t.getAttribute("data-tab"); S.confirmDraft=null; render(); window.scrollTo(0,0); }
  else if(a==="dosaxe"){ S.dos.axe=Number(t.getAttribute("data-axe")); S.dos.tab="quest"; render(); var qn=document.querySelector(".dtabs"); if(qn) window.scrollTo(0, Math.max(0, qn.getBoundingClientRect().top+window.scrollY-8)); }
  else if(a==="dossuivi"||a==="doscorr"){ var es=byId(S.dos.id); if(!canEdit(es)) return; if(getDraft(es.id)){ toast("Un brouillon est déjà en cours pour cette entreprise."); return; }
    S.diag=newDraft3(es, a==="dossuivi"?"suivi":"corr"); saveDraft(); S.dos.tab=a==="dossuivi"?"quest":"ident"; S.dos.axe=0;
    toast(a==="dossuivi"?"Diagnostic de suivi ouvert : les réponses précédentes sont reprises, mettez à jour celles qui ont changé.":"Correction ouverte : modifiez, puis enregistrez depuis l'onglet Résultats."); render(); window.scrollTo(0,0); }
  else if(a==="deldraft"){ S.confirmDraft=S.dos.id; render(); }
  else if(a==="deldraftno"){ S.confirmDraft=null; render(); }
  else if(a==="deldraftok"){ var ed=byId(S.dos.id); dropDraft(ed.id); S.diag=null; S.confirmDraft=null; toast("Brouillon supprimé."); if(ed.grille===3&&ed.pct){ S.dos.tab="res"; render(); } else go("fiche", ed.id); }
  else if(a==="dossynth"){ var ey=byId(S.dos.id), dy=dosD(ey), sy=autoSynth3(ey,dy); if(dy.saved){ ey.synthese=sy; saveEnt(ey); } else { S.diag.synthese=sy; saveDraft(); } render(); }
  else if(a==="dosprint"){ var ep=byId(S.dos.id); printHTML(rapDiagHTML(ep, dosD(ep), false)); }
  else if(a==="dospdf"||a==="dosword"){ var ex=byId(S.dos.id), dx=dosD(ex), ox={title:"Rapport de diagnostic · "+ex.nom, file:dosFichier(ex,dx), org:null, pied:CFG.nomStructure+" · Diagnostic de "+ex.nom}, hx=rapDiagHTML(ex,dx,true);
    if(a==="dospdf") YKE.pdf(hx,ox); else YKE.word(hx,ox); toast(a==="dospdf"?"Rapport PDF téléchargé.":"Rapport Word téléchargé."); }
  else if(a==="dosppt"){ var ez=byId(S.dos.id); dosPPT(ez, dosD(ez)); toast("Présentation PowerPoint téléchargée."); }
  else if(a==="resetdiag"){ var rid=S.diag.id, er=byId(rid); dropDraft(rid); S.diag=canEdit(er)?newDraft3(er):null; S.dos={id:rid, tab:"ident", axe:0}; S.confirmDraft=null; go("diag"); }
  else if(a==="step"){ S.diag.step=Number(t.getAttribute("data-s")); saveDraft(); render(); window.scrollTo(0,0); }
  else if(a==="wo"){ var k=t.getAttribute("data-k"); S.open[k]=!S.open[k]; render(); }
  else if(a==="useprop"){ S.diag.notes[S.diag.step]=Number(t.getAttribute("data-n")); saveDraft(); render(); }
  else if(a==="savediag"){ saveDiag(); }
  else if(a==="pdi"){ go("pdi", t.getAttribute("data-id")); }
  else if(a==="printdiag"){ printHTML(diagPrintHTML(byId(t.getAttribute("data-id")||S.id))); }
  else if(a==="printpdi"){ printHTML(pdiPrintHTML(byId(S.id))); }
  else if(a==="delpdi"){ var e1=byId(S.id); e1.pdi.splice(Number(t.getAttribute("data-i")),1); saveEnt(e1); render(); }
  else if(a==="openadd"){ S.addFor=t.getAttribute("data-k"); render(); }
  else if(a==="closeadd"){ S.addFor=null; render(); }
  else if(a==="addfrom"||a==="addfree"){ var e3=byId(S.id), k2=t.getAttribute("data-k"), dim=Number(t.getAttribute("data-dim")), item;
    if(a==="addfrom"){ var sel=document.getElementById("addsel"); if(!sel||!sel.value){ toast("Aucune action dans la bibliothèque pour cette dimension : saisissez une action libre."); return; } item=libToItem(libById(sel.value), TODAY); }
    else item={lib:null, dim:dim, module:"CI", reco:recoText("CI"), action:"", livrable:"", modalite:"Coaching sur site", partenaire:"CADE", debut:TODAY, duree:3, unite:"mois", echeance:addDur(TODAY,3,"mois"), type:"complementaire", nature:"coaching", outil:"", statut:"À faire"};
    var pos=k2.charAt(0)==="i"?Number(k2.slice(1))+1:e3.pdi.length; e3.pdi.splice(pos,0,item); S.addFor=null; saveEnt(e3); render(); toast(a==="addfree"?"Action libre ajoutée : complétez-la.":"Action ajoutée au PDI."); }
  else if(a==="validpdi"){ var e4=byId(S.id); e4.pdiValide=TODAY; saveEnt(e4); journal("pdi_valide", e4, "PDI validé ("+e4.pdi.length+" actions)"); toast("PDI validé."); render(); }
  else if(a==="visite"){ var e5=byId(t.getAttribute("data-id")); S.vis={date:TODAY, next:addDur(TODAY,1,"mois"), feu:e5.feu||"Vert", obs:"", ca:null, statuts:(e5.pdi||[]).map(function(p){return p.statut;}), plan:planOfEnt(e5).reduce(function(o,x){ o[x.key]=x.statut; return o; },{})}; go("visite", e5.id); }
  else if(a==="savevisite"){ var e6=byId(S.id), v=S.vis, faites=0;
    e6.visites=(e6.visites||[]).concat([{date:v.date, feu:v.feu, obs:v.obs||"Visite de suivi.", ca:v.ca||null, auteur:ME.email, prochaine:v.next}]).sort(function(x,y){return x.date<y.date?-1:1;});
    e6.feu=v.feu; v.statuts.forEach(function(s,i){ var p=e6.pdi[i]; if(!p) return; if(s==="Fait" && p.statut!=="Fait"){ p.dateFait=v.date; p.faitPar=ME.email; faites++; } if(s!=="Fait"){ p.dateFait=null; } p.statut=s; });
    var pf=majPlanVisite(e6, v); saveEnt(e6); journal("visite", e6, "Visite de suivi · feu "+v.feu+(faites?" · "+faites+" action(s) réalisée(s)":"")+(pf?" · "+pf+" action(s) du plan réalisée(s)":"")+(v.ca?" · CA du mois "+money(v.ca):""));
    toast("Visite enregistrée."); go("fiche", e6.id); }
  else if(a==="newtask"){ S.newTask={titre:"", type:"Diagnostic", axe:"A1", typeAction:"", priorite:"Normale", recurrence:"", assigneA:isMgr()?OWNER:ME.email, echeance:addDur(TODAY,2,"semaines"), entrepriseId:"", description:"", attribuer:isMgr()}; render(); }
  else if(a==="tvue"){ S.tf.vue=t.getAttribute("data-v"); render(); }
  else if(a==="tsem"){ var dv=Number(t.getAttribute("data-v")); S.tf.sem=dv===0?0:(S.tf.sem||0)+dv; render(); }
  else if(a==="canceltask"){ S.newTask=null; render(); }
  else if(a==="savetask"){ var nt=S.newTask; if(!nt.titre.trim()){ toast("Donnez un titre à la tâche."); return; }
    var te=nt.entrepriseId?byId(nt.entrepriseId):null;
    if(!isMgr()) nt.assigneA=ME.email;
    var tys=nt.axe?window.YK_CADE.typesOf(nt.axe):[], ta=tacheAvecActivite(nt)?(nt.typeAction||(tys[0]&&tys[0].t)||""):"";
    var tk={titre:nt.titre.trim(), type:nt.type, axe:nt.axe||"", typeAction:ta, priorite:nt.priorite||"Normale", recurrence:nt.recurrence||"", suiteCreee:false, realisationId:null,
      assigneA:nt.assigneA, creePar:ME.email, echeance:nt.echeance, entrepriseId:te?te.id:"", entrepriseNom:te?te.nom:"", description:nt.description, statut:"À faire", dateCreation:now(), commentaire:""};
    DB.add("taches", tk);
    if(te && nt.attribuer && isMgr() && te.conseiller!==nt.assigneA){ te.conseiller=nt.assigneA; te.hist=(te.hist||[]).concat([{date:TODAY, auteur:ME.email, champs:["Attribuée à "+membreNom(nt.assigneA)]}]); saveEnt(te); journal("attribution", te, "Entreprise attribuée à "+membreNom(nt.assigneA)); }
    journal("tache_creee", te, "Tâche « "+tk.titre+" » attribuée à "+membreNom(nt.assigneA)+" (échéance "+fd(nt.echeance)+")");
    S.newTask=null; toast("Tâche attribuée."); render(); }
  else if(a==="deltask"){ var dt=t.getAttribute("data-id"); if(S.confirmT!==dt){ S.confirmT=dt; render(); return; } S.confirmT=null; DB.del("taches", dt); toast("Tâche supprimée."); }
  else if(a==="raprint"){ printHTML(rapportHTML(calcRapport(), true)); }
  else if(a==="rapxls"){ YKX.exportRapport(calcRapport()); }
  else if(a==="rappdf" || a==="rapdoc"){ var RR=calcRapport(), oo={title:"Rapport d'activités · "+RR.P.label, file:"Rapport_"+RR.fichier, org:null, pied:CFG.nomStructure+" · Rapport d'activités · "+RR.P.label};
    var hh=rapportHTML(RR, true); if(a==="rappdf") YKE.pdf(hh, oo); else YKE.word(hh, oo); toast(a==="rappdf"?"Rapport PDF téléchargé.":"Rapport Word téléchargé."); }
  else if(a==="libnew"){ var dd=Number(t.getAttribute("data-dim")||0); S.edit={id:"new", dim:dd, segs:["A","B"], t:{n:2}, module:DIMS[dd].mods[0], action:"", outil:"", livrable:"", modalite:"Formation collective", partenaire:"CADE", mois:3, unite:"mois", type:"essentiel", nature:"formation", actif:true}; render(); showEditor(); }
  else if(a==="libedit"){ S.edit=JSON.parse(JSON.stringify(libById(t.getAttribute("data-id")))); render(); showEditor(); }
  else if(a==="libdup"){ var o2=libById(t.getAttribute("data-id")), c=JSON.parse(JSON.stringify(o2)); c.id="L"+Date.now().toString(36); c.action=c.action+" (copie)"; c.ordre=(o2.ordre||0)+0.5; DB.save("bibliotheque", c.id, c); toast("Action dupliquée."); }
  else if(a==="libtog"){ var o3=libById(t.getAttribute("data-id")); o3.actif=!o3.actif; DB.save("bibliotheque", o3.id, o3); toast(o3.actif?"Action réactivée.":"Action désactivée : elle ne sera plus proposée."); }
  else if(a==="libcancel"){ S.edit=null; render(); }
  else if(a==="libsave"){ var x=S.edit;
    if(!String(x.action).trim()){ toast("Décrivez l'action pratique avant d'enregistrer."); return; }
    if(!x.segs.length){ toast("Choisissez au moins un segment."); return; }
    if(x.t.n==null && x.t.v==null && !x.t.att && !x.t.frein){ toast("Indiquez au moins une condition de déclenchement."); return; }
    x.mois=Number(x.mois)||1; if(x.id==="new"){ x.id="L"+Date.now().toString(36); x.ordre=Date.now()/1e13+100; }
    DB.save("bibliotheque", x.id, x); S.edit=null; toast("Bibliothèque mise à jour."); render(); }
  else if(a==="madd"){ var ml=String(document.getElementById("m_mail").value||"").trim().toLowerCase(), nm=String(document.getElementById("m_nom").value||"").trim(), fc=String((document.getElementById("m_fonc")||{}).value||"").trim(), rl=document.getElementById("m_role").value;
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ml)){ toast("Saisissez une adresse e-mail valide."); return; }
    if(ml===OWNER){ toast("Cette adresse est celle du propriétaire."); return; }
    DB.save("membres", ml, {email:ml, nom:nm, fonction:fc, role:rl, actif:true, ajoutePar:ME.email, date:TODAY}); journal("membre", null, "Membre ajouté : "+(nm||ml)+" ("+rl+")"); toast("Membre ajouté : il peut se connecter avec ce compte Google."); }
  else if(a==="mtog"){ var mm=MEMBRES.filter(function(x){return x.email===t.getAttribute("data-id");})[0]; mm.actif=!mm.actif; DB.save("membres", mm.email, strip(mm)); journal("membre", null, "Membre "+(mm.actif?"réactivé":"suspendu")+" : "+(mm.nom||mm.email)); }
  else if(a==="mdel"){ var md=t.getAttribute("data-id"); if(S.confirmM!==md){ S.confirmM=md; toast("Cliquez une seconde fois sur « Retirer » pour confirmer."); return; } S.confirmM=null; DB.del("membres", md); journal("membre", null, "Membre retiré : "+md); toast("Membre retiré."); }
});
function showEditor(){ var ed=document.querySelector(".editor"); if(ed) ed.scrollIntoView({block:"start"}); }
document.addEventListener("keydown", function(ev){ if((ev.key==="Enter"||ev.key===" ") && ev.target.matches("tr[data-act],div[data-act]")){ ev.preventDefault(); ev.target.click(); } });
document.addEventListener("change", function(ev){
  var t=ev.target, d=S.diag;
  if(S.view==="cade" && window.YK_CADE.change(t)) return;
  if(t.hasAttribute("data-pup")){ joindre(t); return; }
  if(t.hasAttribute("data-resup")){ televerserRes(t); return; }
  if(t.id==="fimport" && t.files && t.files[0]){ var f=t.files[0], rd=new FileReader();
    rd.onload=function(){ try{ var res=YKX.lire(new Uint8Array(rd.result)); if(res.erreur){ toast(res.erreur); return; } var R=preparerImport(res); R.fichier=f.name; S.imp=R; render(); }catch(err){ console.error(err); toast("Lecture du fichier impossible : "+err.message); } };
    rd.readAsArrayBuffer(f); t.value=""; return; }
  if(t.hasAttribute("data-conf")){ S.imp.conflits[Number(t.getAttribute("data-conf"))].choix=t.value; return; }
  if(t.hasAttribute("data-pa") && S.dos){ var tr=t.closest("tr"), k=tr.getAttribute("data-key"), f=t.getAttribute("data-pa"), ep=byId(S.dos.id), dp=dosD(ep), pp=planOfD(ep,dp);
    var val=f==="inc"?t.checked:f==="ax"?Number(t.value):t.value, o=tr.getAttribute("data-auto")==="1"?(pp.actions[k]=pp.actions[k]||{}):pp.custom.filter(function(c){ return c.id===k; })[0];
    if(o){ o[f]=val; if(f==="statut") o.fait=val==="Réalisée"?TODAY:null; if(dp.saved) saveEnt(ep); else saveDraft(); } if(f!=="t" && f!=="resp") render(); return; }
  if(d && t.hasAttribute("data-dtype")){ var T3=TYPES3[t.value]; if(T3.formes.indexOf(d.forme)<0) d.forme=T3.formes[0]; saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-dforme")){ d.forme=t.value; saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-dsign")){ d.signataire=t.value; saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-ddate")){ d.date=t.value||TODAY; saveDraft(); render(); return; }
  if(t.hasAttribute("data-dsynth")){ var es2=S.dos&&byId(S.dos.id); if(es2 && !(d && d.id===es2.id)){ es2.synthese=t.value; saveEnt(es2); toast("Synthèse enregistrée."); } return; }
  if(d && t.name && t.name.indexOf("cr_")===0){ d.crit[t.name.slice(3)]=t.value==="NA"?"NA":Number(t.value); saveDraft(); render(); return; }
  if(d && t.name && t.name.indexOf("note")===0){ d.notes[d.step]=Number(t.value); saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-ck")){ d.checks[d.step]=d.checks[d.step]||{}; d.checks[d.step][t.getAttribute("data-ck")]=t.checked; saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-q")){ var qk=t.getAttribute("data-q"), pr=qk.split("-"); d.rep[qk]=d.rep[qk]||{}; d.rep[qk].v=Number(t.value); applyLie(d,Number(pr[0]),Number(pr[1]),[Number(t.value)]); saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-qm")){ var mk=t.getAttribute("data-qm"), pm=mk.split("-"); d.rep[mk]=d.rep[mk]||{v:[]}; d.rep[mk].v=d.rep[mk].v||[]; var iv=Number(t.value);
    if(t.checked){ if(d.rep[mk].v.indexOf(iv)<0) d.rep[mk].v.push(iv); applyLie(d,Number(pm[0]),Number(pm[1]),[iv]); } else d.rep[mk].v=d.rep[mk].v.filter(function(z){return z!==iv;}); saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-volet")){ d.volets[Number(t.getAttribute("data-volet"))]=t.value; saveDraft(); render(); return; }
  if(d && t.hasAttribute("data-frein")){ d.freins[Number(t.getAttribute("data-frein"))]=t.checked?1:0; saveDraft(); return; }
  if(d && t.hasAttribute("data-att")){ d.att[t.getAttribute("data-att")]=t.checked; saveDraft(); return; }
  if(d && t.name==="projet"){ d.projet=t.value==="1"; saveDraft(); render(); return; }
  if(d && t.id==="override"){ d.override=t.value||null; saveDraft(); render(); return; }
  if(d && (t.id==="fin_tranche"||t.id==="fin_source")){ d.fin[t.id.slice(4)]=t.value; saveDraft(); return; }
  if(t.id==="fseg"){ S.f.seg=t.value; render(); return; }
  if(t.id==="ffeu"){ S.f.feu=t.value; render(); return; }
  if(t.id==="fcons"){ S.f.cons=t.value; render(); return; }
  if(t.id==="fcoh"){ S.f.coh=t.value; render(); return; }
  if(t.id==="bnat"){ S.bnat=t.value; render(); return; }
  if(t.id==="bseg"){ S.bseg=t.value; render(); return; }
  if(t.id==="tfst"){ S.tf.statut=t.value; render(); return; }
  if(t.id==="tfqui"){ S.tf.qui=t.value; render(); return; }
  if(t.id==="tfaxe"){ S.tf.axe=t.value; render(); return; }
  if(t.id==="rtype"){ S.rap.type=t.value; S.rap.idx = t.value==="mois"?Number(TODAY.slice(5,7)) : t.value==="trimestre"?Math.ceil(Number(TODAY.slice(5,7))/3) : t.value==="semestre"?(Number(TODAY.slice(5,7))<=6?1:2) : 1; render(); return; }
  if(t.id==="ridx"){ S.rap.idx=Number(t.value); render(); return; }
  if(t.id==="ran"){ S.rap.annee=Number(t.value); render(); return; }
  if(t.id==="reassign"){ var er=byId(S.id); er.conseiller=t.value; er.hist=(er.hist||[]).concat([{date:TODAY, auteur:ME.email, champs:["Attribuée à "+membreNom(t.value)]}]); saveEnt(er); journal("attribution", er, "Entreprise attribuée à "+membreNom(t.value)); toast("Entreprise attribuée à "+membreNom(t.value)+"."); return; }
  if(t.id && t.id.indexOf("ne_")===0 && t.tagName==="SELECT"){ S.newEnt[t.id.slice(3)]=t.value; return; }
  if(t.id && t.id.indexOf("tk_")===0){ var nt=S.newTask, k=t.id.slice(3); if(k==="attr") nt.attribuer=t.checked; else if(k==="type"){ nt.type=t.value; if(TACHE_AXE[t.value]!=null) nt.axe=TACHE_AXE[t.value]; nt.typeAction=""; render(); } else if(k==="axe"){ nt.axe=t.value; nt.typeAction=""; render(); } else if(k==="ta") nt.typeAction=t.value; else if(k==="prio") nt.priorite=t.value; else if(k==="rec") nt.recurrence=t.value; else if(k==="qui") nt.assigneA=t.value; else if(k==="ent"){ nt.entrepriseId=t.value; var te=byId(t.value); if(te && !nt.titre) { nt.titre=(nt.type==="Diagnostic"?"Réaliser le diagnostic 360° de ":nt.type+" · ")+te.nom; render(); } } else if(k==="ech") nt.echeance=t.value; return; }
  if(t.hasAttribute("data-tst")){ var tsk=TACHES.filter(function(x){return x.id===t.getAttribute("data-tst");})[0];
    if(t.value==="Fait"){ terminerTache(tsk); toast(tsk.recurrence?"Tâche terminée : la suivante est programmée.":"Tâche terminée."); return; }
    tsk.statut=t.value; tsk.dateFait=null; DB.save("taches", tsk.id, strip(tsk)); toast("Statut de la tâche mis à jour."); return; }
  if(t.hasAttribute("data-tcom")){ var tc=TACHES.filter(function(x){return x.id===t.getAttribute("data-tcom");})[0]; tc.commentaire=t.value; DB.save("taches", tc.id, strip(tc)); toast("Commentaire enregistré."); return; }
  if(t.hasAttribute("data-p")){ var e=byId(S.id), p=e.pdi[Number(t.getAttribute("data-p"))], k3=t.getAttribute("data-k"), old2=p.statut;
    p[k3]=k3==="duree"?(Number(t.value)||1):t.value;
    if(k3==="duree"||k3==="unite"||k3==="debut") p.echeance=addDur(p.debut,p.duree,p.unite);
    if(k3==="module") p.reco=recoText(p.module);
    if(k3==="statut"){ if(p.statut==="Fait" && old2!=="Fait"){ p.dateFait=TODAY; p.faitPar=ME.email; journal("action_faite", e, "Action réalisée : "+p.action); } if(p.statut!=="Fait") p.dateFait=null; }
    saveEnt(e); if(["statut","duree","unite","debut","echeance","module"].indexOf(k3)>=0) render(); return; }
  if(t.id==="obj"){ var eo=byId(S.id); eo.objectif=t.value; saveEnt(eo); return; }
  if(t.hasAttribute("data-vp")){ S.vis.plan[t.getAttribute("data-vp")]=t.value; return; }
  if(t.hasAttribute("data-vs")){ S.vis.statuts[Number(t.getAttribute("data-vs"))]=t.value; return; }
  if(t.name==="vfeu"){ S.vis.feu=t.value; return; }
  if(t.id==="vdate"){ S.vis.date=t.value; return; }
  if(t.id==="vnext"){ S.vis.next=t.value; return; }
  if(t.hasAttribute("data-le")){ var f2=t.getAttribute("data-le"), x=S.edit;
    if(f2==="dim"||f2==="mois") x[f2]=Number(t.value)||(f2==="dim"?0:1);
    else if(f2==="tn"){ if(t.value) x.t.n=Number(t.value); else delete x.t.n; }
    else if(f2==="tv"){ if(t.value!=="") x.t.v=Number(t.value); else delete x.t.v; }
    else if(f2==="ta"){ delete x.t.att; delete x.t.frein; if(t.value==="frein") x.t.frein=true; else if(t.value) x.t.att=t.value; }
    else if(t.tagName==="SELECT") x[f2]=t.value;
    if(f2==="module"||f2==="dim"){ render(); showEditor(); } return; }
  if(t.hasAttribute("data-leseg")){ var sg=t.getAttribute("data-leseg"); if(t.checked){ if(S.edit.segs.indexOf(sg)<0) S.edit.segs.push(sg); } else S.edit.segs=S.edit.segs.filter(function(z){return z!==sg;}); S.edit.segs.sort(); return; }
  if(t.hasAttribute("data-onom")||t.hasAttribute("data-ofonc")){ if(!isOwner()) return; var po=Object.assign({}, PROFIL_OWNER, {email:OWNER, role:"proprietaire", actif:true}); po[t.hasAttribute("data-onom")?"nom":"fonction"]=String(t.value||"").trim(); PROFIL_OWNER=po; DB.save("membres", OWNER, strip(po)); toast("Profil du propriétaire enregistré."); return; }
  if(t.hasAttribute("data-mnom")||t.hasAttribute("data-mfonc")){ if(!isOwner()) return; var mk=t.getAttribute("data-mnom")||t.getAttribute("data-mfonc"), mo=MEMBRES.filter(function(x){return x.email===mk;})[0]; if(!mo) return; mo[t.hasAttribute("data-mnom")?"nom":"fonction"]=String(t.value||"").trim(); DB.save("membres", mo.email, strip(mo)); toast("Membre mis à jour."); return; }
  if(t.hasAttribute("data-mrole")){ var mr=MEMBRES.filter(function(x){return x.email===t.getAttribute("data-mrole");})[0]; mr.role=t.value; DB.save("membres", mr.email, strip(mr)); journal("membre", null, "Rôle de "+(mr.nom||mr.email)+" : "+t.value); toast("Rôle mis à jour."); return; }
});
document.addEventListener("input", function(ev){
  var t=ev.target;
  if(S.view==="cade" && window.YK_CADE.input(t)) return;
  if(t.id==="fq"){ S.f.q=t.value; var pos=t.selectionStart; render(); var n=document.getElementById("fq"); if(n){ n.focus(); try{n.setSelectionRange(pos,pos);}catch(e){} } return; }
  if(S.diag && t.hasAttribute("data-obs")){ S.diag.obs[Number(t.getAttribute("data-obs"))]=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-crp")){ S.diag.preuve[t.getAttribute("data-crp")]=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-inf")){ S.diag.infos[t.getAttribute("data-inf")]=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-idf")){ S.diag.ident[t.getAttribute("data-idf")]=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-qt")){ var tk=t.getAttribute("data-qt"); S.diag.rep[tk]=S.diag.rep[tk]||{}; S.diag.rep[tk].v=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-qp")){ var pk=t.getAttribute("data-qp"); S.diag.rep[pk]=S.diag.rep[pk]||{}; S.diag.rep[pk].p=t.value; saveDraft(); return; }
  if(S.diag && t.id==="overj"){ S.diag.overj=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-drenc")){ S.diag.rencontres=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-dsynth")){ S.diag.synthese=t.value; saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-et")){ var ek=t.getAttribute("data-et").split("."), et=S.diag.etats||(S.diag.etats=etatsVide()), raw=String(t.value).replace(/[\s\u00a0\u202f]/g,"").replace(",",".");
    et[ek[0]][ek[1]]=(raw===""||isNaN(Number(raw)))?"":Number(raw); var rb=document.getElementById("ratios3"); if(rb) rb.innerHTML=ratiosHTML3(et); saveDraft(); return; }
  if(S.diag && t.hasAttribute("data-eta")){ (S.diag.etats||(S.diag.etats=etatsVide())).annee=t.value; saveDraft(); return; }
  if(S.diag && (t.id==="fin_caMois"||t.id==="fin_charges")){ S.diag.fin[t.id.slice(4)]=t.value===""?null:Number(t.value); var bb=document.getElementById("fin_benef"); if(bb) bb.textContent=money(benef(S.diag.fin)); saveDraft(); return; }
  if(t.id==="vobs"){ S.vis.obs=t.value; return; }
  if(t.id==="vca"){ S.vis.ca=t.value?Number(t.value):null; return; }
  if(t.id && t.id.indexOf("ne_")===0){ S.newEnt[t.id.slice(3)]=t.value; return; }
  if(t.id==="tk_titre"){ S.newTask.titre=t.value; return; }
  if(t.id==="tk_desc"){ S.newTask.description=t.value; return; }
  if(t.hasAttribute("data-le") && t.tagName!=="SELECT"){ S.edit[t.getAttribute("data-le")]=t.value; return; }
});
document.getElementById("sync").addEventListener("click", function(){ if(S.stale) render(); });
window.addEventListener("beforeprint", function(){ if(!document.body.classList.contains("printing")){ /* impression directe : rien de spécial */ } });

/* Passerelle vers le module « Activités CADE » (cade.js). */
window.YK_APP = { get ME(){ return ME; }, get ENT(){ return ENT; }, get ENT_ALL(){ return ENT_ALL; }, saveEnt:saveEnt, nouvelleEnt:nouvelleEnt, get MEMBRES(){ return MEMBRES; },
  get TACHES(){ return TACHES; }, OWNER:OWNER, CFG:CFG, membreNom:membreNom, S_view:function(){ return S.view; }, conseillers:conseillers, isMgr:isMgr, terminerTache:terminerTache, enRetard:enRetard, printHTML:printHTML,
  render:render, refresh:refresh, go:go, journal:journal, court:court, byId:byId, toast:toast };

/* ================= Diagnostic · grille 3, structure Précision DIAG (v1.16) =================
   Étape 0 : fiches A et B ; étapes suivantes : les axes (questions notées de 0 à 3 ou NA, chaque niveau décrit) ; étape 7 : synthèse. */
function bareme3HTML(){ return '<div class="tablewrap"><table><thead><tr><th>Note</th><th>Niveau</th><th>Interprétation</th></tr></thead><tbody>'+BAREME3.map(function(b,i){ return '<tr><td class="num"><b>'+i+'</b></td><td>'+b[0]+'</td><td>'+b[1]+'</td></tr>'; }).join("")+
  '<tr><td><b>NA</b></td><td>Sans objet</td><td>Question sans objet pour cette entité (par exemple les organes d\'une entreprise individuelle sans associé) ; elle est retirée du calcul</td></tr></tbody></table></div>'+
  '<p class="small muted">Chaque question décrit ses quatre niveaux : choisissez celui qui correspond le mieux à ce que vous avez vu. Les questions portent un poids de 1 à 3 selon leur importance ; le score d\'un axe tient compte de ce poids.</p>'; }
function radar3(n, n2){
  n=norm3(n); n2=norm3(n2);
  var N=AXES3.length, W=460, H=300, cx=230, cy=150, R=100, rings="", axes="", labels="", pts=[], pts2=[], has=function(v){ return v!==null && v!==undefined; };
  var P=function(j,r){ var a=-Math.PI/2+j*2*Math.PI/N; return [cx+r*Math.cos(a), cy+r*Math.sin(a), a]; };
  for(var r=1;r<=4;r++){ var ring=[]; for(var i=0;i<N;i++){ var p=P(i,R*r/4); ring.push(p[0].toFixed(1)+","+p[1].toFixed(1)); } rings+='<polygon points="'+ring.join(" ")+'" fill="none" stroke="var(--line)" stroke-width="1"/>'; }
  for(var j=0;j<N;j++){ var e=P(j,R), a=e[2], lx=cx+(R+16)*Math.cos(a), ly=cy+(R+16)*Math.sin(a), anc=Math.abs(Math.cos(a))<0.2?"middle":(Math.cos(a)>0?"start":"end");
    axes+='<line x1="'+cx+'" y1="'+cy+'" x2="'+e[0].toFixed(1)+'" y2="'+e[1].toFixed(1)+'" stroke="var(--line)"/>';
    labels+='<text x="'+lx.toFixed(1)+'" y="'+(ly+4).toFixed(1)+'" text-anchor="'+anc+'">'+AXES3[j].court+(n&&has(n[j])?" ("+Math.round(n[j])+" %)":"")+'</text>';
    if(n&&has(n[j])){ var q=P(j,R*n[j]/100); pts.push(q[0].toFixed(1)+","+q[1].toFixed(1)); }
    if(n2&&has(n2[j])){ var q2=P(j,R*n2[j]/100); pts2.push(q2[0].toFixed(1)+","+q2[1].toFixed(1)); } }
  var poly2=(n2&&pts2.length===N)?'<polygon points="'+pts2.join(" ")+'" fill="none" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="4 3"/>':"";
  var poly=(n&&pts.length===N)?'<polygon points="'+pts.join(" ")+'" fill="var(--accent)" fill-opacity="0.22" stroke="var(--accent)" stroke-width="2"/>':"";
  return '<svg class="radar" viewBox="0 0 '+W+' '+H+'" style="width:100%;max-width:420px" role="img" aria-label="Profil de maturité par axe">'+rings+axes+poly2+poly+labels+'</svg>';
}
function consoTable3(crit, forme){
  var h='<div class="tablewrap"><table><thead><tr><th>Axe</th><th class="num">Points pondérés</th><th class="num">Maximum</th><th class="num">Score</th></tr></thead><tbody>';
  AXES3.forEach(function(A,i){ var s=axeScore3(crit,i,forme); h+='<tr><td>'+(i+1)+'. '+A.nom+(s.complet?'':' <span class="small muted">('+s.faits+'/'+s.total+' notées)</span>')+'</td><td class="num">'+s.pts+'</td><td class="num">'+s.max+'</td><td class="num"><b>'+pc(s.pct)+'</b></td></tr>'; });
  return h+'<tr><td><b>Score global</b></td><td></td><td></td><td class="num"><b>'+pc(scoreGlobal(pctAxes3(crit,forme)))+'</b></td></tr></tbody></table></div><p class="small muted">Score d\'un axe = somme (poids × note) / somme (poids × 3), hors questions sans objet. Score global = moyenne des huit axes : chaque axe pèse autant.</p>';
}
function etatsVide(){ return {annee:String(Number(TODAY.slice(0,4))-1), n:{}, n1:{}}; }
function etatVal(v){ return (v===""||v==null)?"":Number(v).toLocaleString("fr-FR").replace(/ | /g," "); }
function ratiosHTML3(et){
  var y=Number(et.annee)||Number(TODAY.slice(0,4))-1, R=ratios3(et.n,et.n1), Rp=ratios3(et.n1,null), lab={good:"Bon",warn:"À surveiller",crit:"Critique"};
  if(!R.concat(Rp).some(function(r){ return r.v!=null; })) return '<p class="small muted">Les ratios s\'affichent dès que les montants utiles sont saisis.</p>';
  return '<div class="tablewrap"><table><thead><tr><th>Ratio</th><th class="num">'+(y-1)+'</th><th class="num">'+y+'</th><th>Appréciation</th><th class="hide-sm">Calcul et repère</th></tr></thead><tbody>'+
    R.map(function(r,i){ return '<tr><td><b>'+r.label+'</b></td><td class="num">'+fmtR3(Rp[i].v,r.fmt)+'</td><td class="num"><b>'+fmtR3(r.v,r.fmt)+'</b></td><td>'+(r.lvl&&lab[r.lvl]?'<span class="'+(r.lvl==="good"?"ok":r.lvl==="crit"?"ko":"")+'">'+lab[r.lvl]+'</span>':'')+'</td><td class="small muted hide-sm">'+r.help+'</td></tr>'; }).join("")+'</tbody></table></div>';
}
function etatsHTML(d){
  var et=d.etats||(d.etats=etatsVide()), y=Number(et.annee)||Number(TODAY.slice(0,4))-1;
  return '<section class="card"><h3>États financiers et ratios (facultatif)</h3><p class="small muted">À remplir si l\'entité dispose d\'états financiers ou de comptes fiables : bilan et compte de résultat des deux derniers exercices, en FCFA. Les ratios servent à la synthèse et à la fiche imprimée ; ils ne modifient pas le score.</p>'+
    '<label class="f" style="max-width:220px">Dernier exercice clos<input type="number" min="2000" max="2100" data-eta="annee" value="'+esc(et.annee)+'"></label>'+
    '<div class="tablewrap"><table><thead><tr><th>Rubrique</th><th class="num">'+(y-1)+'</th><th class="num">'+y+'</th></tr></thead><tbody>'+
    ETATS3.map(function(r){ return '<tr><td>'+r[1]+'</td><td><input type="text" inputmode="decimal" class="num" data-et="n1.'+r[0]+'" value="'+etatVal(et.n1[r[0]])+'" aria-label="'+r[1]+' '+(y-1)+'"></td><td><input type="text" inputmode="decimal" class="num" data-et="n.'+r[0]+'" value="'+etatVal(et.n[r[0]])+'" aria-label="'+r[1]+' '+y+'"></td></tr>'; }).join("")+
    '</tbody></table></div><h3 style="margin-top:12px">Ratios clés</h3><div id="ratios3">'+ratiosHTML3(et)+'</div></section>';
}
function eligHTML3(x){
  return '<p class="small muted">Lecture indicative : ces prérequis sont tirés des réponses au diagnostic. Ils ne remplacent pas les critères officiels, à vérifier auprès de chaque guichet.</p>'+
    eligibilite3(x).map(function(r){ return '<div style="border-bottom:1px solid var(--line);padding:8px 0"><div class="row between"><b>'+r.g.nom+'</b><span class="'+(r.st.k==="ok"?"ok":r.st.k==="ko"?"ko":"")+'"><b>'+r.st.t+'</b> · '+r.ok+'/'+r.n+'</span></div><p class="small muted">'+r.g.desc+'</p>'+(r.miss.length?'<p class="small">À lever : '+esc(r.miss.join(" ; "))+'</p>':'')+'</div>'; }).join("");
}
function diagPrintHTML3(e){
  var sg=scoreGlobal(e.pct), mt=maturite(sg), forme=e.forme, d0=(e.diags||[]).filter(function(x){return x.grille===3;}).slice(-1)[0]||{};
  var h='<div class="report"><p class="muted">'+esc(CFG.nomStructure)+' · Programme Yokkute PME · Centre d\'Assistance au Développement des Entreprises (CADE)</p><h1>Fiche de diagnostic de l\'entreprise</h1>'+
    '<h2>A. Identification de l\'entité</h2><table><tbody>'+
    [["Nom de l'entreprise ou du groupement",e.nom],["Promoteur ou responsable",e.prom],["Localisation · commune",e.commune],["Département",e.dept],["Secteur d'activité",e.activite||e.secteur],["Année de création",e.anneeCreation],["Statut juridique",forme],["NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—")],
     ["Effectif (femmes · hommes)",(e.effF==null?"—":e.effF)+" · "+(e.effH==null?"—":e.effH)],["Chiffre d'affaires annuel estimé",e.caAnnuel!=null?money(e.caAnnuel):"—"],["Diagnostic réalisé par",membreNom(d0.auteur||e.conseiller)],["Date du diagnostic",fd(e.diagDate)]]
    .map(function(r){ return '<tr><td><b>'+r[0]+'</b></td><td>'+esc(r[1]||"—")+'</td></tr>'; }).join("")+'</tbody></table>'+
    '<h2>B. Informations générales sur l\'activité</h2><table><tbody>'+INFOS_B.map(function(x){ return '<tr><td><b>'+x[1]+'</b></td><td>'+esc((e.infos||{})[x[0]]||"—")+'</td></tr>'; }).join("")+'</tbody></table>';
  h+='<h2>Synthèse et profil de maturité</h2>'+radar3(e.pct)+consoTable3(e.crit,forme)+'<p><b>Score global : '+pc(sg)+'</b> · '+mt.nom+' : '+mt.txt+'</p>'+
    '<p>Segment : <b>'+segOf(e)+' · '+SEGLAB[segOf(e)]+'</b> (durée indicative : '+SEGDUREE[segOf(e)].toLowerCase()+'). '+segReasonV3(e.pct)+(e.override?' Segment retenu par le conseiller, motif : '+esc(e.overj)+'.':'')+'</p>';
  AXES3.forEach(function(A,i){ var s=axeScore3(e.crit,i,forme);
    h+='<h2>Axe '+(i+1)+' · '+A.nom+' · '+pc(s.pct)+'</h2><table><thead><tr><th>Question</th><th>Note / 3</th><th>Situation observée</th><th>Preuve ou observation</th></tr></thead><tbody>'+
      axe3Qs(i,forme).map(function(q){ var v=v3(e.crit,q.id); return '<tr><td><b>'+q.id+' · '+esc(q.s)+'</b> <span class="small">(poids '+q.w+')</span></td><td>'+(v===null?"—":v)+'</td><td>'+(v===null?"Non noté":v==="NA"?"Sans objet":esc(q.lv[v]))+'</td><td>'+esc((e.preuve||{})[q.id]||"")+'</td></tr>'; }).join("")+'</tbody></table>'+((e.obs||{})[i]?'<p class="small">Observations : '+esc(e.obs[i])+'</p>':''); });
  var et=e.etats; if(et && ratios3(et.n,et.n1).concat(ratios3(et.n1,null)).some(function(r){ return r.v!=null; })) h+='<h2>Indicateurs financiers</h2>'+ratiosHTML3(et);
  h+='<h2>Matrice des besoins prioritaires</h2>'+matBesoinsHTML(besoinsMatrice(e, segOf(e)));
  h+='<h2>Préparation aux financements</h2>'+eligHTML3(e);
  if(e.pdi && e.pdi.length) h+='<h2>Passage du diagnostic au PDI</h2>'+matPassageHTML(passageMatrice(e));
  return h+'<p class="small muted" style="margin-top:24px">Signature du conseiller : ……………………………… &nbsp;&nbsp; Signature du promoteur : ………………………………</p></div>';
}
function profil3HTML(e){
  var gsc=scoreGlobal(e.pct), mt=maturite(gsc);
  return '<div class="grid g2"><section class="card"><div class="row between"><h2>Profil de maturité</h2><span class="small muted">Diagnostic du '+fd(e.diagDate)+'</span></div>'+radar3(e.pct)+
    '<p class="small">Score global <b class="num">'+pc(gsc)+'</b>'+(mt?' · <b>'+mt.nom+'</b> : '+mt.txt:'')+' '+segReasonV3(e.pct)+(e.override?' Segment retenu par le conseiller : '+e.override+(e.overj?' ('+esc(e.overj)+')':'')+'.':'')+'</p>'+
    '<div class="row"><button class="btn sm" data-act="newdiag" data-id="'+esc(e.id)+'">Ouvrir le dossier de diagnostic</button><button class="btn sm ghost" data-act="printdiag" data-id="'+esc(e.id)+'">Imprimer la fiche de diagnostic</button></div></section>';
}
function evol3HTML(e){
  var v3l=(e.diags||[]).filter(function(d){ return d.grille===3 && d.pct; }); if(v3l.length<2) return "";
  var p0=norm3(v3l[0].pct), p1=norm3(v3l[v3l.length-1].pct), g0=scoreGlobal(p0), g1=scoreGlobal(p1), gd=Math.round((g1-g0)*10)/10;
  return '<h3>Évolution entre le premier et le dernier diagnostic (grille Précision)</h3><p class="small muted">Trait pointillé : diagnostic du '+fd(v3l[0].date)+' · surface pleine : diagnostic du '+fd(v3l[v3l.length-1].date)+'.</p>'+radar3(p1,p0)+
    '<div class="tablewrap"><table><thead><tr><th>Axe</th><th class="num">Initial</th><th class="num">Dernier</th><th class="num">Écart</th></tr></thead><tbody>'+
    AXES3.map(function(A,i){ var dd=(p1[i]!=null&&p0[i]!=null)?Math.round((p1[i]-p0[i])*10)/10:null; return '<tr><td>'+A.nom+'</td><td class="num">'+pc(p0[i])+'</td><td class="num">'+pc(p1[i])+'</td><td class="num '+(dd===null?"":dd>=0?"ok":"ko")+'">'+(dd===null?"—":(dd>=0?"+":"")+pc(dd))+'</td></tr>'; }).join("")+
    '<tr><td><b>Score global</b></td><td class="num"><b>'+pc(g0)+'</b></td><td class="num"><b>'+pc(g1)+'</b></td><td class="num"><b>'+(gd>=0?"+":"")+pc(gd)+'</b></td></tr></tbody></table></div>';
}


/* ================= Dossier de diagnostic (v1.17) : même structure que Précision DIAG =================
   En-tête (score, avancement, statut) puis six onglets : Identification, Questionnaire (axes en colonne),
   Données financières, Résultats, PDI et plan d'actions, Rapport (impression, PDF, Word, PowerPoint).
   Le dossier travaille sur le brouillon (S.diag) s'il existe, sinon il affiche le dernier diagnostic enregistré, en lecture. */
var DTABS = [["ident","Identification"],["quest","Questionnaire"],["fin","Données financières"],["res","Résultats"],["pdi","PDI et plan d'actions"],["rapport","Rapport"]];
var TYPES3 = {
  PME:{label:"PME / Entreprise", desc:"Activité informelle, entreprise individuelle, SUARL, SARL, SA", formes:["Entreprise individuelle","Informelle","SUARL","SARL","SA"]},
  GIE:{label:"GIE", desc:"Groupement d'intérêt économique (OHADA)", formes:["GIE"]},
  COOP:{label:"Coopérative ou association", desc:"Société coopérative (SCOOPS, COOP-CA) ou association", formes:["SCOOPS / Coopérative","Association"]}};

function dosSaved(e){
  return {id:e.id, grille:3, saved:true, crit:e.crit||{}, preuve:e.preuve||{}, infos:e.infos||{},
    ident:{annee:e.anneeCreation||"", effF:e.effF==null?"":e.effF, effH:e.effH==null?"":e.effH, caAn:e.caAnnuel==null?"":e.caAnnuel},
    volets:e.volets||VOLETS.map(function(){ return "Non engagé"; }), freins:e.freins||[0,0,0,0,0], att:e.att||{}, obs:e.obs||{},
    override:e.override||null, overj:e.overj||"", fin:e.fin||{}, etats:e.etats||etatsVide(), forme:e.forme, date:e.diagDate,
    rencontres:e.rencontres||"", synthese:e.synthese||"", projet:!!e.projet, plan:e.plan||null};
}
function dosD(e){ return (S.diag && S.diag.id===e.id && S.diag.grille===3) ? S.diag : dosSaved(e); }
function newDraft3(e, mode){
  var d={id:e.id, grille:3, step:0, date:TODAY, forme:e.forme||"", rencontres:"", synthese:"",
    etats:JSON.parse(JSON.stringify(e.etats||etatsVide())), crit:{}, preuve:{}, infos:Object.assign({},e.infos||{}),
    ident:{annee:e.anneeCreation||"", effF:e.effF==null?"":e.effF, effH:e.effH==null?"":e.effH, caAn:e.caAnnuel==null?"":e.caAnnuel},
    notes:[0,0,0,0,0,0,0,0], checks:{}, volets:e.volets?e.volets.slice():VOLETS.map(function(){ return "Non engagé"; }),
    freins:(e.freins||[0,0,0,0,0]).slice(), att:Object.assign({},e.att||{}), obs:{}, projet:!!e.projet, override:null, overj:"",
    fin:Object.assign({source:"Déclaration orale"},e.fin||{}), rep:{}};
  if(mode==="suivi" && e.grille===3){ d.crit=JSON.parse(JSON.stringify(e.crit||{})); d.suivi=true; }
  if(mode==="corr" && e.grille===3){ var s=dosSaved(e); d.crit=JSON.parse(JSON.stringify(s.crit)); d.preuve=Object.assign({},s.preuve); d.obs=Object.assign({},s.obs);
    d.override=s.override; d.overj=s.overj; d.rencontres=s.rencontres; d.synthese=s.synthese; d.date=s.date||TODAY; d.corr=true; }
  if((mode==="suivi"||mode==="corr") && e.grille===3 && e.plan) d.plan=JSON.parse(JSON.stringify(e.plan));
  return d;
}
function openDossier(id, tab){
  var e=byId(id); if(!e){ toast("Entreprise introuvable."); return; }
  var dr=getDraft(id);
  if(dr && dr.grille!==3){ S.dos=null; S.diag=dr; S.id=id; toast("Brouillon repris là où vous l'aviez laissé. Il utilise une ancienne grille ; « Recommencer à zéro » ouvre le dossier de diagnostic Précision."); go("diag"); return; }
  S.diag=dr||null;
  if(!S.diag && !(e.grille===3 && e.pct)){ if(!canEdit(e)){ toast("Cette entreprise ne vous est pas attribuée."); return; } S.diag=newDraft3(e); }
  else if(dr) toast("Brouillon repris là où vous l'aviez laissé.");
  S.dos={id:id, tab:tab||(S.diag?"ident":"res"), axe:0}; S.confirmDraft=null; S.id=id; go("diag");
}
function glob3(P){ var v=P.filter(function(x){ return x!=null; }); if(!v.length) return null; var s=0; v.forEach(function(x){ s+=x; }); return Math.round(s/v.length*10)/10; }
function lvlK(p){ return p==null?"":p<=25?"k0":p<=50?"k1":p<=75?"k2":"k3"; }
function matPill(G){ var m=maturite(G); return m?'<span class="pill3 '+lvlK(G)+'">'+m.nom+'</span>':''; }
function forces3(d, forme){
  var L=q3List(forme).map(function(q){ return {q:q, v:v3(d.crit,q.id)}; }).filter(function(x){ return x.v!==null && x.v!=="NA"; });
  return {forces:L.filter(function(x){ return Number(x.v)===3; }).sort(function(a,b){ return b.q.w-a.q.w; }),
    faibles:L.filter(function(x){ return Number(x.v)<=1; }).sort(function(a,b){ return b.q.w*(3-b.v)-a.q.w*(3-a.v); })};
}
/* Objet « entreprise » équivalent pour les calculs (segment, besoins, PDI proposé, financements) */
function dosX(e, d){
  var forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), x={id:e.id, grille:3, crit:d.crit, preuve:d.preuve, forme:forme, secteur:e.secteur, activite:e.activite, pct:P,
    volets:d.volets, freins:d.freins, att:d.att, projet:d.projet, fin:d.fin, notes:[0,0,0,0,0,0,0,0]};
  if(d.saved){ x.pdi=e.pdi||[]; x.pct8=e.pct8; x.notes=e.notes; }
  else if(scoreGlobal(P)!==null){ x.pct8=pct8From3(d.crit,forme); x.notes=x.pct8.map(noteEquiv); }
  return x;
}
function dosSeg(e, d, P){ if(d.saved) return segOf(e); var sg=scoreGlobal(P); return sg===null?null:(d.override||segmentV3(P)); }
function dosPdi(e, d){
  if(d.saved) return e.pdi||[];
  var x=dosX(e,d), sg=dosSeg(e,d,x.pct); return (sg && x.pct8) ? genPDI(x, sg) : [];
}
function autoSynth3(e, d){
  var forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), G=glob3(P), mt=maturite(G), sg=dosSeg(e,d,P);
  if(G===null) return "Le questionnaire n'est pas encore rempli.";
  var R=AXES3.map(function(A,i){ return {n:A.nom.toLowerCase(), p:P[i]}; }).filter(function(a){ return a.p!=null; }).sort(function(a,b){ return b.p-a.p; });
  var f=function(a){ return a.n+" ("+Math.round(a.p)+"/100)"; };
  var t=(e.nom||"L'entité")+" ("+TYPES3[type3(forme)].label+(e.activite?", "+e.activite.toLowerCase():"")+(e.commune?", "+e.commune:"")+") obtient un score global de "+Math.round(G)+"/100 : "+(mt?mt.nom.toLowerCase():"")+".\n\n";
  t+="Les points les plus solides concernent "+R.slice(0,2).map(f).join(" et ")+". Les fragilités principales portent sur "+R.slice(-2).reverse().map(f).join(" et ")+".";
  var fb=forces3(d,forme).faibles.slice(0,3).map(function(x){ return x.q.s.toLowerCase(); }); if(fb.length) t+=" Les points à traiter en priorité sont : "+fb.join(", ")+".";
  if(sg) t+="\n\nL'entreprise est orientée vers le segment "+sg+" ("+SEGLAB[sg]+", durée indicative : "+SEGDUREE[sg].toLowerCase()+").";
  var pd=dosPdi(e,d); if(pd.length) t+=" Le PDI "+(d.saved?"retient ":"proposé retient ")+pd.length+" action"+(pd.length>1?"s":"")+".";
  var ok=eligibilite3(dosX(e,d)).filter(function(r){ return r.st.k==="ok"; }).map(function(r){ return r.g.nom; });
  t+=ok.length?" En l'état, les prérequis observés sont réunis pour : "+ok.join(" ; ")+".":" En l'état, aucun guichet de financement ne voit tous ses prérequis réunis : la mise en œuvre des actions prioritaires est la première étape.";
  return t;
}

/* ---------- Vue du dossier ---------- */
function vDossier(){
  var e=byId(S.dos.id); if(!e) return '<button class="linkbtn" data-act="go" data-v="diag">‹ Retour</button><p>Entreprise introuvable.</p>';
  var d=dosD(e), draft=!d.saved, ce=canEdit(e), forme=d.forme||e.forme, qs=q3List(forme);
  var done=qs.filter(function(q){ return v3(d.crit,q.id)!==null; }).length, P=pctAxes3(d.crit,forme), G=glob3(P), sg=dosSeg(e,d,P), tab=S.dos.tab;
  var statut=draft?(d.corr?"Correction en cours":d.suivi?"Diagnostic de suivi en cours":"En cours"):(e.pdiValide?"Terminé · PDI validé":"Terminé");
  var h='<button class="linkbtn" data-act="fiche" data-id="'+esc(e.id)+'">‹ Fiche de l\'entreprise</button>';
  h+='<div class="dhead"><div><p class="eyebrow">'+TYPES3[type3(forme)].label+(forme&&TYPES3[type3(forme)].label!==forme?' · '+esc(forme):'')+' · '+esc(e.id)+'</p><h1>'+esc(e.nom)+'</h1>'+
    '<div class="dmeta"><span>Diagnostic du '+fd(d.date||TODAY)+'</span><span>Avancement '+(qs.length?Math.round(done/qs.length*100):0)+' % ('+done+'/'+qs.length+')</span>'+
    '<span>Score <b>'+(G===null?"—":Math.round(G))+'</b>/100 '+matPill(G)+'</span>'+(sg?'<span>'+segChip(sg)+'</span>':'')+'</div></div>'+
    '<div class="dact"><span class="pill3 st'+(draft?' cours':'')+'">'+statut+'</span>'+
    (!draft&&ce?'<button class="btn" data-act="dossuivi" title="Nouveau passage : les réponses du diagnostic actuel sont reprises pour être mises à jour">Diagnostic de suivi</button><button class="btn" data-act="doscorr">Modifier</button>':'')+
    '<button class="btn" data-act="dostab" data-tab="rapport">Exporter</button>'+
    (draft&&ce?'<button class="btn danger" data-act="deldraft">Supprimer le brouillon</button>':'')+'</div></div>';
  if(S.confirmDraft===e.id) h+='<div class="confirm"><p>Le brouillon sera supprimé de cet appareil. '+(e.grille===3&&e.pct?'Le diagnostic enregistré du '+fd(e.diagDate)+' reste intact.':'Les réponses saisies seront perdues.')+'</p><div class="row"><button class="btn danger" data-act="deldraftok">Supprimer le brouillon</button><button class="btn ghost" data-act="deldraftno">Annuler</button></div></div>';
  h+='<nav class="dtabs" role="tablist" aria-label="Rubriques du dossier">'+DTABS.map(function(T){ return '<button role="tab" aria-selected="'+(T[0]===tab)+'" class="'+(T[0]===tab?'on':'')+'" data-act="dostab" data-tab="'+T[0]+'">'+T[1]+'</button>'; }).join("")+'</nav>';
  var ro=!draft||!ce;
  if(ro && (tab==="ident"||tab==="quest"||tab==="fin")) h+='<p class="ro-banner">'+(!ce?'Lecture seule : cette entreprise ne vous est pas attribuée.':'Diagnostic enregistré le '+fd(e.diagDate)+', affiché en lecture. Pour le mettre à jour : « Diagnostic de suivi » (nouveau passage, réponses reprises) ou « Modifier » (correction de ce diagnostic).')+'</p>';
  var body={ident:dtIdent, quest:dtQuest, fin:dtFin, res:dtRes, pdi:dtPdi, rapport:dtRapport}[tab]||dtIdent;
  return h+body(e,d,forme,ro);
}
function dnav(prev, next){ return '<div class="qnav">'+(prev?'<button class="btn" data-act="dostab" data-tab="'+prev[0]+'">← '+prev[1]+'</button>':'<span></span>')+(next?'<button class="btn primary" data-act="dostab" data-tab="'+next[0]+'">'+next[1]+' →</button>':'')+'</div>'; }
function roWrap(ro, html){ return ro?'<fieldset class="rofs" disabled>'+html+'</fieldset>':html; }

function dtIdent(e, d, forme, ro){
  var I=d.ident, ty=type3(forme), T=TYPES3[ty];
  var h='<section class="card"><h3>Type d\'entité</h3><p class="small muted">Le questionnaire s\'adapte au type : questions sur les membres et les organes pour les GIE, coopératives et associations.</p><div class="types">'+
    Object.keys(TYPES3).map(function(k){ return '<label class="typecard"><input type="radio" name="dtype" value="'+k+'" data-dtype="1"'+(k===ty?" checked":"")+'><b>'+TYPES3[k].label+'</b><span>'+TYPES3[k].desc+'</span></label>'; }).join("")+'</div>'+
    (T.formes.length>1?'<label class="f" style="max-width:320px;margin-top:10px">Forme juridique<select data-dforme="1">'+T.formes.map(function(f){ return '<option'+(f===forme?" selected":"")+'>'+f+'</option>'; }).join("")+'</select></label>':'')+
    (forme!==e.forme&&!d.saved?'<p class="small muted">La forme juridique de la fiche ('+esc(e.forme||"non renseignée")+') sera mise à jour à l\'enregistrement du diagnostic.</p>':'')+'</section>';
  h+='<section class="card"><div class="row between"><h3>Identification</h3>'+(canEdit(e)?'<button class="btn sm" data-act="editent" data-id="'+esc(e.id)+'">Modifier la fiche</button>':'')+'</div><p class="small muted">Informations reprises de la fiche de l\'entreprise, en page de garde et dans la présentation du rapport.</p><div class="info">'+
    inf("Nom de l'entreprise ou du groupement",e.nom)+inf("Matricule CCIAK",e.id)+inf("Promoteur ou responsable",e.prom||"—")+inf("Téléphone",e.tel||"—")+
    inf("Localisation · commune",(e.commune||"—")+(e.dept?" · "+e.dept:""))+inf("Secteur d'activité",(e.activite||"—")+(e.secteur?" · "+e.secteur:""))+inf("NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—"))+'</div></section>';
  h+=roWrap(ro,'<section class="card"><h3>Dirigeants et effectifs</h3><div class="grid g4">'+
    '<label class="f">Année de création<input type="number" min="1900" max="2100" data-idf="annee" value="'+esc(I.annee)+'"></label>'+
    '<label class="f">Effectif femmes<input type="number" min="0" data-idf="effF" value="'+esc(I.effF)+'"></label>'+
    '<label class="f">Effectif hommes<input type="number" min="0" data-idf="effH" value="'+esc(I.effH)+'"></label>'+
    '<label class="f">Chiffre d\'affaires annuel estimé (FCFA)<input type="number" min="0" step="10000" data-idf="caAn" value="'+esc(I.caAn)+'"></label></div></section>'+
    '<section class="card"><h3>Déroulement du diagnostic</h3><div class="grid g2">'+
    '<label class="f">Date du diagnostic<input type="date" data-ddate="1" value="'+esc(d.date||TODAY)+'"></label>'+
    (d.saved||!canEdit(e)?'<div class="f"><span>Conseiller signataire</span><b>'+esc(signLigne(dosSignataire(e,d)))+'</b></div>'
      :'<label class="f">Conseiller signataire du rapport<select data-dsign="1">'+signataires().map(function(m){ return '<option value="'+esc(m)+'"'+(m===dosSignataire(e,d)?" selected":"")+'>'+esc(signLigne(m))+'</option>'; }).join("")+'</select></label>')+
    '<label class="f full">Personnes rencontrées<textarea data-drenc="1" rows="2" placeholder="Noms et fonctions">'+esc(d.rencontres||"")+'</textarea></label></div></section>'+
    '<section class="card"><h3>Informations générales sur l\'activité</h3><div class="grid g2">'+
    INFOS_B.map(function(x){ return '<label class="f">'+x[1]+'<textarea data-inf="'+x[0]+'" rows="2">'+esc(d.infos[x[0]]||"")+'</textarea></label>'; }).join("")+'</div></section>'+voletsHTML(d));
  return h+dnav(null,["quest","Passer au questionnaire"]);
}

function q3Card(q, d, forme){
  var key=q.id, v=v3(d.crit,key), op=S.open["w"+key];
  return '<div class="q3'+(v!==null?' done':'')+'" id="q-'+key+'"><div class="q3-top"><span class="q3-id">'+key+'</span><span class="q3-t">'+esc(q3Text(q,forme))+'</span><span class="q3-w" title="Poids de la question dans le score de l\'axe : '+q.w+' sur 3">poids '+"●●●".slice(0,q.w)+"○○○".slice(0,3-q.w)+'</span></div>'+
    (q.h?'<p class="q3-h">'+esc(q.h)+'</p>':'')+
    (q.w2?'<button class="linkbtn small" data-act="wo" data-k="w'+key+'" aria-expanded="'+(op?"true":"false")+'">'+(op?"Masquer le wolof":"Question proche en wolof")+'</button>'+(op?'<p class="wo"><b>Wolof · à valider</b> '+q.w2+'</p>':''):'')+
    '<div class="lv3" role="radiogroup" aria-label="Niveau : '+esc(q.s)+'">'+[0,1,2,3].map(function(n){ var id="cr"+key+"_"+n; return '<label for="'+id+'" class="l'+n+'"><input type="radio" name="cr_'+key+'" id="'+id+'" value="'+n+'"'+(v!==null&&String(v)===String(n)?" checked":"")+'><b>Niveau '+n+'</b>'+esc(q.lv[n])+'</label>'; }).join("")+
    '<label for="cr'+key+'_NA" class="lna"><input type="radio" name="cr_'+key+'" id="cr'+key+'_NA" value="NA"'+(v==="NA"?" checked":"")+'>Sans objet</label></div>'+
    '<textarea class="q3-c" data-crp="'+key+'" rows="1" placeholder="Constats, preuves observées, commentaires…" aria-label="Constats '+key+'">'+esc(d.preuve[key]||"")+'</textarea></div>';
}
function dtQuest(e, d, forme, ro){
  var ax=Math.min(AXES3.length-1, S.dos.axe||0), A=AXES3[ax], qs=axe3Qs(ax,forme), as=axeScore3(d.crit,ax,forme);
  var h='<div class="qlayout"><nav class="axnav" aria-label="Axes du diagnostic">'+AXES3.map(function(X,i){ var s=axeScore3(d.crit,i,forme);
      return '<button data-act="dosaxe" data-axe="'+i+'" class="'+(i===ax?'on':'')+'"'+(i===ax?' aria-current="true"':'')+'><span class="axl"><b>'+X.court+'</b><small>'+s.faits+'/'+s.total+'</small></span><span class="track"><i class="'+(s.complet?lvlK(s.pct):'')+'" style="width:'+(s.total?Math.round(s.faits/s.total*100):0)+'%"></i></span></button>'; }).join("")+'</nav><div class="qmain">';
  h+='<div class="row between"><div><p class="eyebrow">Axe '+(ax+1)+' sur '+AXES3.length+'</p><h2>'+A.nom+'</h2></div><button class="linkbtn" data-act="wo" data-k="bareme" aria-expanded="'+(S.open.bareme?"true":"false")+'">'+(S.open.bareme?"Masquer le barème":"Voir le barème")+'</button></div>'+
    (S.open.bareme?bareme3HTML():'')+'<p class="small muted"><b>Objectif :</b> '+A.obj+'</p>'+
    '<p class="dnote">Pour chaque question, choisissez le niveau qui décrit le mieux la situation observée, preuves à l\'appui si possible (documents, registres, visite). « Sans objet » retire la question du calcul.</p>';
  h+=roWrap(ro, qs.map(function(q){ return q3Card(q,d,forme); }).join("")+
    '<div class="propose"><span>Score de l\'axe :</span><b class="num">'+(as.pct==null?"—":Math.round(as.pct)+"/100")+'</b><span class="small muted">'+as.pts+' / '+as.max+' points pondérés · '+as.faits+' question(s) notée(s) sur '+as.total+'</span></div>'+
    '<details class="card dmore"'+((d.obs[ax]||"")?' open':'')+'><summary><b>Observations et pièces justificatives de l\'axe</b></summary>'+
    '<label class="f">Observations sur l\'axe<textarea data-obs="'+ax+'" placeholder="Points forts, points faibles, mots du promoteur…">'+esc(d.obs[ax]||"")+'</textarea></label>'+
    '<p class="small muted">Photos ou documents vus sur place (cahier de caisse, RCCM, facture…) : ils sont enregistrés tout de suite dans la fiche de l\'entreprise.</p>'+piecesHTML(e,"a"+ax)+'</details>');
  h+='<div class="qnav">'+(ax>0?'<button class="btn" data-act="dosaxe" data-axe="'+(ax-1)+'">← '+AXES3[ax-1].court+'</button>':'<button class="btn" data-act="dostab" data-tab="ident">← Identification</button>')+
    (ax<AXES3.length-1?'<button class="btn primary" data-act="dosaxe" data-axe="'+(ax+1)+'">'+AXES3[ax+1].court+' →</button>':'<button class="btn primary" data-act="dostab" data-tab="fin">Données financières →</button>')+'</div></div></div>';
  return h;
}
function dtFin(e, d, forme, ro){
  return roWrap(ro, finHTML(d)+etatsHTML(d))+dnav(["quest","Questionnaire"],["res","Résultats"]);
}
function dtRes(e, d, forme, ro){
  var qs=q3List(forme), done=qs.filter(function(q){ return v3(d.crit,q.id)!==null; }).length, P=pctAxes3(d.crit,forme), G=glob3(P), mt=maturite(G), complet=scoreGlobal(P)!==null;
  if(!done) return '<section class="card dempty"><b>Pas encore de résultats</b><span>Répondez au questionnaire pour obtenir les scores.</span><button class="btn primary" data-act="dostab" data-tab="quest">Ouvrir le questionnaire</button></section>';
  var X=dosX(e,d), sug=complet?segmentV3(P):null, sg=dosSeg(e,d,P), st=forces3(d,forme), et=d.etats||etatsVide();
  var R=ratios3(et.n,et.n1).filter(function(r){ return r.v!=null && r.lvl && r.lvl!=="info"; });
  var h=complet?'':'<p class="dnote">Questionnaire rempli à '+Math.round(done/qs.length*100)+' % : les scores portent sur les réponses données. Le segment et le PDI demandent un questionnaire complet.</p>';
  h+='<div class="grid g2 dhero"><section class="card"><h3>Score global de maturité</h3><p class="small muted">Moyenne des huit axes, chaque question pondérée de 1 à 3.</p>'+
    '<div class="dbig"><span class="num">'+(G===null?"—":Math.round(G))+'<small>/100</small></span>'+matPill(G)+'</div>'+(mt?'<p class="small">'+mt.txt+'</p>':'')+
    '<div class="axrows">'+AXES3.map(function(A,i){ return '<div class="axrow"><span>'+A.nom+'</span><span class="num">'+(P[i]==null?"—":Math.round(P[i]))+'</span><span class="track lg"><i class="'+lvlK(P[i])+'" style="width:'+(P[i]||0)+'%"></i></span></div>'; }).join("")+'</div>'+
    '<p class="small muted">Échelle : jusqu\'à 25 très faible · 26 à 50 faible · 51 à 75 intermédiaire · plus de 75 avancée.</p></section>'+
    '<section class="card"><h3>Profil par axe</h3><p class="small muted">Plus la surface est grande, plus l\'entité est structurée.</p>'+radar3(P)+'</section></div>';
  h+='<div class="grid g2"><section class="card"><h3>Points forts</h3><p class="small muted">Questions au niveau 3, par poids décroissant.</p>'+(st.forces.length?'<ul class="dlist">'+st.forces.slice(0,8).map(function(x){ return '<li><span class="dot k3"></span><span><b>'+esc(x.q.s)+'</b> : '+esc(x.q.lv[3])+'</span></li>'; }).join("")+'</ul>':'<p class="small muted">Aucune question au niveau 3 pour l\'instant.</p>')+'</section>'+
    '<section class="card"><h3>Points faibles prioritaires</h3><p class="small muted">Questions aux niveaux 0 et 1, par importance de l\'écart.</p>'+(st.faibles.length?'<ul class="dlist">'+st.faibles.slice(0,8).map(function(x){ return '<li><span class="dot '+(Number(x.v)===0?'k0':'k1')+'"></span><span><b>'+esc(x.q.s)+'</b> : '+esc(x.q.lv[x.v])+'</span></li>'; }).join("")+'</ul>':'<p class="small muted">Aucune question aux niveaux 0 ou 1.</p>')+'</section></div>';
  if(R.length) h+='<section class="card"><h3>Indicateurs financiers</h3><p class="small muted">Issus de l\'onglet Données financières.</p><div class="tiles">'+R.map(function(r){ return '<div class="tile '+r.lvl+'"><span class="small muted">'+r.label+'</span><b class="num">'+fmtR3(r.v,r.fmt)+'</b><span class="small">'+({good:"Bon",warn:"À surveiller",crit:"Critique"}[r.lvl]||"")+'</span></div>'; }).join("")+'</div></section>';
  if(complet){
    h+='<section class="card"><h3>Segment et parcours</h3>';
    if(d.saved) h+='<p>Segment retenu : '+segChip(sg)+' <span class="small muted">· durée indicative : '+SEGDUREE[sg].toLowerCase()+'</span></p><p class="rule">'+segReasonV3(P)+(e.override?' Segment retenu par le conseiller, motif : '+esc(e.overj)+'.':'')+'</p>';
    else h+='<p>Segment suggéré : '+segChip(sug)+' <span class="small muted">· durée indicative : '+SEGDUREE[sug].toLowerCase()+'</span></p><p class="rule">'+segReasonV3(P)+'</p>'+
      '<p class="small muted">Le score ne doit pas être le seul critère : tenez compte de l\'ancienneté, de la nature de l\'activité, du potentiel économique, des ambitions du promoteur et de ses contraintes.</p>'+
      roWrap(ro,'<div class="grid g2"><label class="f">Segment retenu par le conseiller (si différent)<select id="override"><option value="">Garder le segment suggéré</option>'+["A","B","C"].map(function(s){ return '<option value="'+s+'"'+(d.override===s?" selected":"")+'>'+s+' · '+SEGLAB[s]+'</option>'; }).join("")+'</select></label>'+
      (d.override && d.override!==sug?'<label class="f">Motif du segment retenu (obligatoire)<input type="text" id="overj" value="'+esc(d.overj||"")+'"></label>':'')+'</div>');
    h+='</section>';
    h+='<section class="card"><h3>Matrice des besoins prioritaires</h3><p class="small muted">Questions notées 0 ou 1, des plus faibles et des plus lourdes aux autres, avec l\'action corrective de la bibliothèque.</p>'+matBesoinsHTML(besoinsMatrice(X, sg))+'</section>';
  }
  h+='<section class="card"><h3>Préparation aux financements</h3>'+eligHTML3(X)+'</section>';
  h+=roWrap(ro,'<section class="card"><h3>Points d\'attention propres au contexte local</h3><div class="checks">'+Object.keys(ATT).map(function(k){ return '<label for="at_'+k+'"><input type="checkbox" id="at_'+k+'" data-att="'+k+'"'+(d.att[k]?" checked":"")+'><span>'+ATT[k]+'</span></label>'; }).join("")+'</div></section>');
  if(!d.saved && canEdit(e)){
    var miss=AXES3.filter(function(A,i){ return !axeScore3(d.crit,i,forme).complet; }).map(function(A){ return A.court; });
    h+='<section class="card dsave">'+(miss.length?'<p>Pour enregistrer le diagnostic et générer le PDI, notez les questions restantes (ou marquez-les « Sans objet ») dans : <b>'+miss.join(", ")+'</b>.</p>':
      '<p>Le questionnaire est complet. '+(d.corr?'L\'enregistrement remplace le diagnostic du '+fd(e.diagDate)+(e.pdiValide?' ; le PDI déjà validé est conservé.':' et régénère le PDI.'):'L\'enregistrement fige le diagnostic, met à jour la fiche de l\'entreprise et génère le PDI.')+'</p><button class="btn primary" data-act="savediag">'+(d.corr?'Enregistrer la correction':'Enregistrer le diagnostic et générer le PDI')+'</button>')+'</section>';
  }
  return h+dnav(["fin","Données financières"],["pdi","PDI et plan d'actions"]);
}
function dtPdi(e, d, forme, ro){
  var h='';
  if(!d.saved){
    var pd=dosPdi(e,d);
    h+='<section class="card"><h3>Plan de Développement Individuel proposé (accompagnement CADE)</h3>'+(pd.length?'<p class="small muted">Aperçu : le PDI sera généré avec ces actions à l\'enregistrement du diagnostic (onglet Résultats). Il restera modifiable ensuite.</p><div class="tablewrap"><table><thead><tr><th>N°</th><th>Action</th><th>Dimension</th><th>Modalité</th><th>Durée</th></tr></thead><tbody>'+
      pd.map(function(p,i){ return '<tr><td class="num">'+(i+1)+'</td><td><b>'+esc(p.reco)+'</b><br>'+esc(p.action)+'</td><td>'+DIMS[p.dim].court+'</td><td>'+esc(p.modalite)+'</td><td>'+p.duree+' '+esc(p.unite)+'</td></tr>'; }).join("")+'</tbody></table></div>'
      :'<p class="small muted">Les actions apparaissent quand le questionnaire est complet. Le PDI est généré à l\'enregistrement du diagnostic (onglet Résultats).</p>')+'</section>';
    if(e.pdi && e.pdi.length) h+='<p class="dnote">PDI actuel de l\'entreprise (diagnostic du '+fd(e.diagDate)+')'+(d.corr&&e.pdiValide?' : validé, il sera conservé.':' : il sera remplacé à l\'enregistrement du nouveau diagnostic.')+'</p>'+vPDI(true, !d.corr);
  } else h+=(e.pdi?vPDI(true):'<section class="card dempty"><b>Pas de PDI</b></section>');
  var ce=canEdit(e);
  h=planHTML(e, d, !ce)+h;
  h+='<section class="card"><h3>Synthèse du conseiller</h3><p class="small muted">Texte repris dans le rapport. Laissé vide, le rapport utilise la synthèse automatique.</p>'+
    '<textarea data-dsynth="1" rows="8" placeholder="Rédigez votre appréciation générale…"'+(ce?'':' disabled')+'>'+esc(d.synthese||"")+'</textarea>'+
    (ce?'<div style="margin-top:8px"><button class="btn sm" data-act="dossynth">Insérer la synthèse automatique</button></div>':'')+'</section>';
  return h+dnav(["res","Résultats"],["rapport","Voir le rapport"]);
}
function dtRapport(e, d){
  return '<div class="row between noprint" style="align-items:flex-start;margin-bottom:10px"><p class="dnote" style="flex:1;margin:0">Aperçu du rapport'+(d.saved?'':' (version provisoire : le diagnostic n\'est pas encore enregistré)')+'. Format Précision DIAG : page de garde, présentation et méthode, synthèse, résultats par axe, constats détaillés, plan d\'actions et PDI, préparation aux financements.</p>'+
    '<div class="row"><button class="btn" data-act="dosprint">Imprimer</button><button class="btn" data-act="dospdf">PDF</button><button class="btn" data-act="dosword">Word</button><button class="btn primary" data-act="dosppt">PowerPoint</button></div></div>'+
    '<section class="card rprev">'+rapDiagHTML(e,d,false)+'</section>';
}

/* ---------- Rapport (aperçu, impression, PDF, Word) ---------- */
function radarPNG(P){
  var W=900, H=600, c=document.createElement("canvas"); c.width=W; c.height=H; var x=c.getContext("2d"), N=AXES3.length, cx=450, cy=300, R=200;
  x.fillStyle="#FFFFFF"; x.fillRect(0,0,W,H);
  var pt=function(j,r){ var a=-Math.PI/2+j*2*Math.PI/N; return [cx+r*Math.cos(a), cy+r*Math.sin(a), a]; };
  x.strokeStyle="#CBD5CA"; x.lineWidth=1.5;
  for(var r=1;r<=4;r++){ x.beginPath(); for(var i=0;i<=N;i++){ var p=pt(i%N,R*r/4); if(i) x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); } x.stroke(); }
  for(var j=0;j<N;j++){ var e=pt(j,R); x.beginPath(); x.moveTo(cx,cy); x.lineTo(e[0],e[1]); x.stroke(); }
  if(P.every(function(v){ return v!=null; })){ x.beginPath(); P.forEach(function(v,i){ var p=pt(i,R*v/100); if(i) x.lineTo(p[0],p[1]); else x.moveTo(p[0],p[1]); }); x.closePath();
    x.fillStyle="rgba(184,116,31,0.25)"; x.fill(); x.strokeStyle="#B8741F"; x.lineWidth=4; x.stroke(); }
  x.fillStyle="#1D2A25"; x.font="bold 24px Arial"; x.textBaseline="middle";
  for(var k=0;k<N;k++){ var q=pt(k,R+34), ca=Math.cos(q[2]); x.textAlign=Math.abs(ca)<0.2?"center":(ca>0?"left":"right");
    x.fillText(AXES3[k].court+(P[k]!=null?" ("+Math.round(P[k])+")":""), q[0], q[1]); }
  return {png:c.toDataURL("image/png"), jpg:c.toDataURL("image/jpeg",0.92)};
}
function dosFichier(e, d){ return "Diagnostic_"+String(e.nom||e.id).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^A-Za-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,40)+"_"+String(d.date||TODAY); }

/* ---------- PowerPoint ---------- */
function dosPPT(e, d){
  var forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), G=glob3(P), mt=maturite(G), sg=dosSeg(e,d,P), X=dosX(e,d), st=forces3(d,forme), pd=dosPdi(e,d);
  var et=d.etats||etatsVide(), y=Number(et.annee)||Number(TODAY.slice(0,4))-1, Rr=ratios3(et.n,et.n1), Rp=ratios3(et.n1,null);
  var auteur=dosSignataire(e,d), cut=function(s,n){ s=String(s||""); return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,"")+"…":s; };
  var niv=function(p){ var m=maturite(p); return m?m.nom.replace(/^Maturité /,"").replace(/^./,function(c){ return c.toUpperCase(); }):"—"; }, BR="17342C", AC="B8741F", INK="1D2A25", MU="5C6B65", IV="F3F5F1", pied=CFG.nomStructure+" · Programme Yokkute PME · Diagnostic de "+e.nom;
  var head=function(t, sub){ var a=[{k:"text",x:0.6,y:0.35,w:12.1,h:0.75,paras:[{t:t,sz:28,b:true,color:BR}]},{k:"rect",x:0.6,y:1.12,w:1.2,h:0.06,fill:AC}];
    if(sub) a.push({k:"text",x:0.6,y:1.25,w:12.1,h:0.45,paras:[{t:sub,sz:13,color:MU}]}); return a; };
  var S2=[];
  S2.push({bg:BR, items:[
    {k:"text",x:0.8,y:1.1,w:11.7,h:0.5,paras:[{t:"RAPPORT DE DIAGNOSTIC",sz:14,b:true,color:"E2A253"}]},
    {k:"text",x:0.8,y:1.7,w:11.7,h:1.5,paras:[{t:e.nom,sz:40,b:true,color:"FFFFFF"}]},
    {k:"text",x:0.8,y:3.2,w:11.7,h:0.9,paras:[{t:[TYPES3[type3(forme)].label+(forme&&forme!==TYPES3[type3(forme)].label?" ("+forme+")":""), e.activite, e.commune].filter(Boolean).join(" · "),sz:18,color:"E7EDE9"}]},
    {k:"text",x:0.8,y:4.2,w:11.7,h:0.7,paras:[{t:"Score global : "+(G===null?"—":Math.round(G)+"/100")+(mt?" · "+mt.nom:"")+(sg?" · Segment "+sg+" ("+SEGLAB[sg]+")":""),sz:20,b:true,color:"FFFFFF"}]},
    {k:"text",x:0.8,y:5.7,w:11.7,h:1.0,paras:[{t:"Diagnostic du "+fd(d.date||TODAY)+" · Conseiller : "+signLigne(auteur)+(d.saved?"":" · version provisoire"),sz:14,color:"E7EDE9"},{t:CFG.nomStructure+" · Centre d'Assistance au Développement des Entreprises (CADE)",sz:14,color:"E7EDE9"}]}]});
  var synth=(String(d.synthese||"").trim()||autoSynth3(e,d)).split(/\n+/).map(function(p){ return {t:cut(p,520),sz:15,color:INK,after:10}; });
  S2.push({items:head("Synthèse").concat([
    {k:"text",x:0.6,y:1.6,w:3.6,h:1.7,fill:IV,anchor:"ctr",paras:[{t:"Score global",sz:13,color:MU,al:"ctr"},{t:(G===null?"—":String(Math.round(G)))+" / 100",sz:40,b:true,color:BR,al:"ctr"}]},
    {k:"text",x:0.6,y:3.45,w:3.6,h:1.2,fill:IV,anchor:"ctr",paras:[{t:"Maturité",sz:13,color:MU,al:"ctr"},{t:mt?mt.nom:"—",sz:17,b:true,color:INK,al:"ctr"}]},
    {k:"text",x:0.6,y:4.8,w:3.6,h:1.2,fill:IV,anchor:"ctr",paras:[{t:"Segment",sz:13,color:MU,al:"ctr"},{t:sg?sg+" · "+SEGLAB[sg]:"—",sz:17,b:true,color:INK,al:"ctr"}]},
    {k:"text",x:4.6,y:1.6,w:8.1,h:5.0,paras:synth.slice(0,4)}])});
  var im=radarPNG(P);
  S2.push({items:head("Profil par axe","Score de chaque axe sur 100, questions pondérées de 1 à 3").concat([{k:"img",x:0.4,y:1.9,w:6.6,h:4.4,png:im.png},
    {k:"table",x:7.0,y:2.0,colW:[3.6,0.9,1.2],sz:12,head:["Axe","Score","Niveau"],rows:AXES3.map(function(A,i){ return [A.nom, P[i]==null?"—":String(Math.round(P[i])), niv(P[i])]; }).concat([["Score global", G===null?"—":String(Math.round(G)), niv(G)]])}])});
  var bl=function(L, i){ return L.length?L.slice(0,6).map(function(x){ return {t:x.q.s+" : "+cut(x.q.lv[i===3?3:x.v],80),sz:13,color:INK,bullet:true,after:6}; }):[{t:"—",sz:13,color:MU}]; };
  S2.push({items:head("Points forts et points faibles").concat([
    {k:"text",x:0.6,y:1.6,w:5.9,h:0.5,paras:[{t:"Points forts (niveau 3)",sz:16,b:true,color:"2D7A4C"}]},{k:"text",x:0.6,y:2.1,w:5.9,h:4.6,paras:bl(st.forces,3)},
    {k:"text",x:6.9,y:1.6,w:5.9,h:0.5,paras:[{t:"Points faibles prioritaires (niveaux 0 et 1)",sz:16,b:true,color:"B03F2C"}]},{k:"text",x:6.9,y:2.1,w:5.9,h:4.6,paras:bl(st.faibles,0)}])});
  var RF=Rr.map(function(r,i){ return (r.v==null&&Rp[i].v==null)?null:[r.label, fmtR3(Rp[i].v,r.fmt), fmtR3(r.v,r.fmt), {good:"Bon",warn:"À surveiller",crit:"Critique"}[r.lvl]||""]; }).filter(Boolean);
  if(RF.length) S2.push({items:head("Indicateurs financiers","États financiers des deux derniers exercices").concat([{k:"table",x:0.6,y:1.9,colW:[5.4,2.2,2.2,2.3],sz:12,head:["Ratio",String(y-1),String(y),"Appréciation"],rows:RF}])});
  var PLA=planActions3({crit:d.crit, forme:forme, plan:d.plan, pdi:pd}, true);
  if(PLA.length) S2.push({items:head("Plan d'actions prioritaires",PLA.length+" action(s) retenue(s) par l'entreprise"+(PLA.length>8?" · les 8 premières":"")).concat([{k:"table",x:0.6,y:1.9,colW:[0.5,6.0,1.4,1.1,1.6,1.5],sz:11,head:["N°","Action","Axe","Priorité","Échéance","Responsable"],
    rows:PLA.slice(0,8).map(function(a,i){ return [String(i+1), cut(a.t,150), AXES3[a.ax]?AXES3[a.ax].court:"", a.prio, a.delai.replace(/ \(.*\)/,""), a.resp||"—"]; })}])});
  if(pd.length) S2.push({items:head(d.saved?"Plan de Développement Individuel":"PDI proposé (à valider)",(e.objectif&&d.saved?"Objectif à 12 mois : "+cut(e.objectif,120):"Actions retenues")+(pd.length>7?" · 7 premières sur "+pd.length:"")).concat([{k:"table",x:0.6,y:1.9,colW:[0.6,5.2,3.3,1.5,1.5],sz:11,head:["N°","Action","Formation recommandée","Dimension","Échéance"],
    rows:pd.slice(0,7).map(function(p,i){ return [String(i+1), cut(p.action,150), cut((MOD[p.module]||p.modalite)+(mcOf(p)?" · "+mcOf(p):""),80), DIMS[p.dim].court, fd(p.echeance)]; })}])});
  S2.push({items:head("Préparation aux financements","Lecture indicative ; critères officiels à vérifier auprès de chaque guichet").concat([{k:"table",x:0.6,y:1.9,colW:[3.4,1.8,1.2,5.7],sz:11,head:["Guichet","Statut","Prérequis","À lever"],
    rows:eligibilite3(X).map(function(r){ return [r.g.nom, r.st.t, r.ok+"/"+r.n, cut(r.miss.join(" ; ")||"—",120)]; })}])});
  S2.forEach(function(s,i){ if(i) s.items.push({k:"text",x:0.6,y:7.0,w:10.5,h:0.35,paras:[{t:pied,sz:9,color:MU}]},{k:"text",x:11.2,y:7.0,w:1.55,h:0.35,paras:[{t:String(i+1)+" / "+S2.length,sz:9,color:MU,al:"r"}]}); });
  YKE.pptx(S2, {title:"Rapport de diagnostic · "+e.nom, file:dosFichier(e,d)+".pptx"});
}

/* ================= v1.18 : plan d'actions de l'entreprise, rapport au format Précision DIAG, entreprises fictives ================= */
function planOfD(e, d){ var p=d.saved?(e.plan=e.plan||{actions:{},custom:[]}):(d.plan=d.plan||{actions:{},custom:[]}); p.actions=p.actions||{}; p.custom=p.custom||[]; return p; }
function appuiCADE(a, pd, X){ if(!a.auto) return ""; if(a.appui!=null && a.appui>=0) return "PDI n° "+(a.appui+1); for(var i=0;i<pd.length;i++){ var c=pd[i].crits||critsOf({id:pd[i].lib},X); if(c.indexOf(a.key)>=0) return "PDI n° "+(i+1); } return ""; }
function planHTML(e, d, ro){
  var forme=d.forme||e.forme, pd=dosPdi(e,d), L=planActions3({crit:d.crit, forme:forme, plan:d.plan, pdi:pd}, false), X=dosX(e,d), dis=ro?" disabled":"";
  var opt=function(v, list){ return list.map(function(o){ return '<option'+(o===v?" selected":"")+'>'+o+'</option>'; }).join(""); };
  var h='<section class="card"><div class="row between" style="align-items:flex-start"><div><h3>Plan d\'actions prioritaires</h3><p class="small muted">Ce que l\'entreprise met en œuvre elle-même. Chaque question notée 0, 1 ou 2 propose une action ; sont retenues d\'office les actions de niveau 0 ou 1 que le PDI accompagne, complétées jusqu\'à 12 par celles au plus fort enjeu (poids × écart) ; cochez ou décochez pour ajuster. Tout est modifiable. « Appui CADE » indique l\'action du PDI qui accompagne la mise en œuvre.</p></div>'+
    (ro?'':'<button class="btn sm" data-act="addplan">+ Ajouter une action</button>')+'</div>';
  if(!L.length) return h+'<p class="small muted">Les actions apparaissent quand des questions sont notées 0, 1 ou 2.</p></section>';
  var n=L.filter(function(a){ return a.inc; }).length, hi=L.filter(function(a){ return a.inc && a.prio==="Haute"; }).length;
  h+='<p class="small"><b>'+n+'</b> action(s) retenue(s), dont <b>'+hi+'</b> de priorité haute.</p><div class="tablewrap"><table class="plan3"><thead><tr><th>Retenue</th><th>Axe</th><th style="min-width:280px">Action</th><th>Priorité</th><th>Échéance</th><th>Responsable</th><th>Statut</th><th>Appui CADE</th><th></th></tr></thead><tbody>'+
    L.map(function(a){ return '<tr data-key="'+esc(a.key)+'" data-auto="'+(a.auto?1:0)+'"'+(a.inc?'':' class="off"')+'><td><input type="checkbox" data-pa="inc"'+(a.inc?" checked":"")+dis+' aria-label="Retenir l\'action"></td>'+
      '<td>'+(a.auto?'<span class="q3-id">'+a.key+'</span><br><span class="small muted">'+(AXES3[a.ax]?AXES3[a.ax].court:"")+'</span>':'<select data-pa="ax" aria-label="Axe"'+dis+'>'+AXES3.map(function(A,i){ return '<option value="'+i+'"'+(i===a.ax?" selected":"")+'>'+A.court+'</option>'; }).join("")+'</select>')+'</td>'+
      '<td>'+(a.auto?'<div class="small muted">'+esc(a.q.s)+' · niveau '+a.v+'</div>':'')+'<textarea data-pa="t" rows="2" aria-label="Libellé de l\'action"'+dis+'>'+esc(a.t)+'</textarea></td>'+
      '<td><select data-pa="prio" aria-label="Priorité"'+dis+'>'+opt(a.prio,PRIO3)+'</select></td>'+
      '<td><select data-pa="delai" aria-label="Échéance"'+dis+'>'+opt(a.delai,Object.keys(DELAIS3).map(function(k){ return DELAIS3[k]; }))+'</select></td>'+
      '<td><input type="text" data-pa="resp" value="'+esc(a.resp)+'" placeholder="Qui ?" aria-label="Responsable"'+dis+'></td>'+
      '<td><select data-pa="statut" aria-label="Statut"'+dis+'>'+opt(a.statut,STATUTS3)+'</select></td>'+
      '<td class="small">'+appuiCADE(a,pd,X)+'</td>'+
      '<td>'+(a.auto||ro?'':'<button class="btn sm ghost danger" data-act="delplan" data-key="'+esc(a.key)+'" aria-label="Supprimer l\'action">✕</button>')+'</td></tr>'; }).join("")+'</tbody></table></div></section>';
  return h;
}

/* ---------- Rapport au format Précision DIAG : page de garde, puis une page par partie ---------- */
function rapDiagHTML(e, d, exp){
  var forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), G=glob3(P), mt=maturite(G), sg=dosSeg(e,d,P), X=dosX(e,d), st=forces3(d,forme), pd=dosPdi(e,d), I=d.ident, qs=q3List(forme), date=d.date||TODAY;
  var et=d.etats||etatsVide(), y=Number(et.annee)||Number(TODAY.slice(0,4))-1, Rr=ratios3(et.n,et.n1), Rp=ratios3(et.n1,null), hasFin=Rr.concat(Rp).some(function(r){ return r.v!=null; });
  var auteur=dosSignataire(e,d), synth=String(d.synthese||"").trim()||autoSynth3(e,d), TY=TYPES3[type3(forme)].label;
  var PL=planActions3({crit:d.crit, forme:forme, plan:d.plan, pdi:pd}, true);
  var foot='<div class="rp-foot noexport"><span>'+esc(CFG.nomStructure)+' · Diagnostic de '+esc(e.nom)+'</span><span>'+fd(date)+'</span></div>';
  var kv=function(rows){ return '<table class="kv"><tbody>'+rows.filter(function(r){ return r[1]!==""&&r[1]!=null; }).map(function(r){ return '<tr><td><b>'+r[0]+'</b></td><td>'+esc(r[1])+'</td></tr>'; }).join("")+'</tbody></table>'; };
  var h='<article class="rp">';
  h+='<section class="rp-page rp-cover"><p class="org"><b>'+esc(CFG.nomStructure)+'</b></p><p class="org-s">Programme Yokkute PME · Centre d\'Assistance au Développement des Entreprises (CADE)</p>'+
    '<div class="title"><p class="k">Rapport de diagnostic</p><h1>'+esc(e.nom)+'</h1><p>'+TY+(forme&&forme!==TY?' ('+esc(forme)+')':'')+(e.activite?' · '+esc(e.activite):'')+'</p><p>'+esc([e.commune,e.dept].filter(Boolean).join(", "))+'</p>'+
    '<p class="sc">Score global : <b>'+(G===null?"—":Math.round(G)+"/100")+'</b>'+(mt?' · '+mt.nom:'')+(sg?' · segment '+sg+' ('+SEGLAB[sg]+')':'')+'</p></div>'+
    '<div class="foot"><div><p>Diagnostic du '+fd(date)+'</p><p>Conseiller : '+esc(signLigne(auteur))+'</p></div><p>'+(d.saved?'Matricule '+esc(e.id):'Version provisoire, diagnostic non enregistré')+'</p></div></section>';
  h+='<section class="rp-page"><h2>1. Présentation de l\'entité</h2>'+kv([["Dénomination",e.nom],["Matricule CCIAK",e.id],["Type d'entité",TY],["Forme juridique",forme||""],["Activité",e.activite||""],["Filière",e.secteur||""],
    ["Localisation",[e.adresse,e.commune,e.dept].filter(Boolean).join(", ")],["Promoteur ou responsable",e.prom||""],["Téléphone",e.tel||""],["Année de création",I.annee||""],["NINEA · RCCM",(e.ninea||"—")+" · "+(e.rccm||"—")],
    ["Effectif (femmes · hommes)",(I.effF===""||I.effF==null?"—":I.effF)+" · "+(I.effH===""||I.effH==null?"—":I.effH)],["Chiffre d'affaires annuel estimé",I.caAn!==""&&I.caAn!=null?money(Number(I.caAn)):""],["Personnes rencontrées",d.rencontres||""]]);
  var IB=INFOS_B.filter(function(x){ return (d.infos||{})[x[0]]; }); if(IB.length) h+='<h3>Informations générales sur l\'activité</h3>'+kv(IB.map(function(x){ return [x[1], d.infos[x[0]]]; }));
  h+='<h3>Méthode</h3><p>Le diagnostic a été réalisé par entretien et observation sur '+AXES3.length+' axes : '+AXES3.map(function(A){ return A.nom.toLowerCase(); }).join(", ")+'. Chacune des '+qs.length+' questions applicables est notée de 0 (absent) à 3 (maîtrisé) et pondérée de 1 à 3 selon son importance. Le score de chaque axe est ramené sur 100 ; le score global est la moyenne des axes.</p>'+
    '<h2 style="margin-top:22px">2. Synthèse</h2>'+synth.split(/\n+/).map(function(p){ return '<p>'+esc(p)+'</p>'; }).join("")+foot+'</section>';
  h+='<section class="rp-page"><h2>3. Résultats par axe</h2><div class="rp-score"><div>';
  if(exp){ var im=radarPNG(P); h+='<img data-chart="1" src="'+im.png+'" data-jpg="'+im.jpg+'" alt="Profil par axe" style="width:100%">'; } else h+=radar3(P);
  h+='</div><table><thead><tr><th>Axe</th><th>Score /100</th><th>Niveau</th></tr></thead><tbody>'+AXES3.map(function(A,i){ var m=maturite(P[i]); return '<tr><td>'+A.nom+'</td><td>'+(P[i]==null?"—":Math.round(P[i]))+'</td><td>'+(m?m.nom:"—")+'</td></tr>'; }).join("")+
    '<tr><td><b>Score global</b></td><td><b>'+(G===null?"—":Math.round(G))+'</b></td><td><b>'+(mt?mt.nom:"—")+'</b></td></tr></tbody></table></div>';
  h+='<div class="rp-2"><div><h3>Points forts</h3>'+(st.forces.length?'<ul>'+st.forces.slice(0,7).map(function(x){ return '<li><b>'+esc(x.q.s)+'</b> : '+esc(x.q.lv[3])+'</li>'; }).join("")+'</ul>':'<p>—</p>')+'</div>'+
    '<div><h3>Points faibles prioritaires</h3>'+(st.faibles.length?'<ul>'+st.faibles.slice(0,7).map(function(x){ return '<li><b>'+esc(x.q.s)+'</b> : '+esc(x.q.lv[x.v])+'</li>'; }).join("")+'</ul>':'<p>—</p>')+'</div></div>';
  if(hasFin) h+='<h3>Indicateurs financiers</h3><table><thead><tr><th>Ratio</th><th>'+(y-1)+'</th><th>'+y+'</th><th>Appréciation</th></tr></thead><tbody>'+Rr.map(function(r,i){ if(r.v==null && Rp[i].v==null) return ""; return '<tr><td>'+r.label+'</td><td>'+fmtR3(Rp[i].v,r.fmt)+'</td><td>'+fmtR3(r.v,r.fmt)+'</td><td>'+({good:"Bon",warn:"À surveiller",crit:"Critique"}[r.lvl]||"")+'</td></tr>'; }).join("")+'</tbody></table>';
  h+=foot+'</section>';
  h+='<section class="rp-page"><h2>4. Constats détaillés</h2>';
  AXES3.forEach(function(A,i){ h+='<h3>'+A.nom+' · '+(P[i]==null?"—":Math.round(P[i])+"/100")+'</h3><table><thead><tr><th style="width:32%">Critère</th><th style="width:8%">Niveau</th><th>Situation observée</th><th style="width:28%">Constat</th></tr></thead><tbody>'+
    axe3Qs(i,forme).map(function(q){ var v=v3(d.crit,q.id); return '<tr><td>'+q.id+' · '+esc(q.s)+'</td><td>'+(v===null?"—":v)+'</td><td>'+(v===null?"Non noté":v==="NA"?"Sans objet":esc(q.lv[v]))+'</td><td>'+esc((d.preuve||{})[q.id]||"")+'</td></tr>'; }).join("")+'</tbody></table>'+
    ((d.obs||{})[i]?'<p class="small">Observations : '+esc(d.obs[i])+'</p>':''); });
  h+=foot+'</section>';
  h+='<section class="rp-page"><h2>5. Plan d\'actions et Plan de Développement Individuel</h2>';
  h+='<h3>Plan d\'actions prioritaires de l\'entreprise</h3>'+(PL.length?'<table><thead><tr><th>N°</th><th>Action</th><th>Axe</th><th>Priorité</th><th>Échéance</th><th>Responsable</th><th>Statut</th><th>Appui CADE</th></tr></thead><tbody>'+
    PL.map(function(a,i){ return '<tr><td>'+(i+1)+'</td><td>'+esc(a.t)+'</td><td>'+(AXES3[a.ax]?AXES3[a.ax].court:"")+'</td><td>'+a.prio+'</td><td>'+a.delai.replace(/ \(.*\)/,"")+'</td><td>'+esc(a.resp||"—")+'</td><td>'+esc(a.statut)+'</td><td>'+appuiCADE(a,pd,X)+'</td></tr>'; }).join("")+'</tbody></table>':'<p>Aucune action retenue.</p>');
  h+='<h3>'+(d.saved?'Plan de Développement Individuel (accompagnement CADE)'+(e.pdiValide?' · validé le '+fd(e.pdiValide):' · à valider'):'Plan de Développement Individuel proposé (à valider)')+'</h3>'+(d.saved&&e.objectif?'<p><b>Objectif général à 12 mois :</b> '+esc(e.objectif)+'</p>':'');
  h+=pd.length?'<table><thead><tr><th>N°</th><th>Action</th><th>Formation recommandée</th><th>Dimension</th><th>Échéance</th><th>Statut</th></tr></thead><tbody>'+pd.map(function(p,i){ return '<tr><td>'+(i+1)+'</td><td>'+esc(p.action)+'</td><td>'+esc(MOD[p.module]||p.modalite)+(mcOf(p)&&MC[mcOf(p)]?'<br><span class="small"> (Masterclass '+mcOf(p)+' : '+esc(MC[mcOf(p)].t)+')</span>':'')+'</td><td>'+DIMS[p.dim].court+'</td><td>'+fd(p.echeance)+'</td><td>'+esc(p.statut||"À faire")+'</td></tr>'; }).join("")+'</tbody></table>'
    :'<p>Le PDI sera établi à l\'enregistrement du diagnostic complet.</p>';
  h+='<h2 style="margin-top:24px">6. Préparation aux financements</h2><p class="small muted">Lecture indicative fondée sur les réponses au diagnostic ; les critères officiels sont à vérifier auprès de chaque guichet.</p>'+
    '<table><thead><tr><th>Guichet</th><th>Statut</th><th>Prérequis réunis</th><th>À lever</th></tr></thead><tbody>'+eligibilite3(X).map(function(r){ return '<tr><td>'+r.g.nom+'</td><td>'+r.st.t+'</td><td>'+r.ok+'/'+r.n+'</td><td>'+esc(r.miss.join(" ; ")||"—")+'</td></tr>'; }).join("")+'</tbody></table>';
  h+='<p style="margin-top:24px">Fait à Kaolack, le '+fd(date)+'.</p><table class="sig"><thead><tr><th>Le conseiller</th><th>Le promoteur ou responsable</th></tr></thead><tbody><tr><td><b>'+esc(membreNom(auteur))+'</b></td><td><b>'+esc(e.prom||"")+'</b></td></tr><tr><td>'+esc(membreFonction(auteur)||"Conseiller du CADE")+'</td><td>'+esc(TYPES3[type3(d.forme||e.forme)].label==="PME / Entreprise"?"Promoteur":"Responsable de l\'entité")+'</td></tr><tr><td class="sg">Signature :</td><td class="sg">Signature :</td></tr></tbody></table>'+foot+'</section></article>';
  return h;
}

/* ---------- Enregistrement d'un diagnostic (écran ou entreprises fictives) ---------- */
function commitDiag3(e, d, silent){
  Object.keys(d.crit||{}).forEach(function(k){ if(!QBY3[k]) delete d.crit[k]; });
  var forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), P8=pct8From3(d.crit,forme), sug=segmentV3(P);
  var I=d.ident||{}, num=function(x){ return (x===""||x==null)?null:Number(x); }, corr=!!d.corr && e.grille===3, date=d.date||TODAY;
  e.forme=forme; e.grille=3; e.crit=JSON.parse(JSON.stringify(d.crit)); e.preuve=Object.assign({},d.preuve); e.infos=Object.assign({},d.infos);
  e.anneeCreation=I.annee?String(I.annee):""; e.effF=num(I.effF); e.effH=num(I.effH); e.caAnnuel=num(I.caAn);
  e.pct=P.slice(); e.pct8=P8.slice(); e.notes=P8.map(noteEquiv); e.projet=!!d.projet; e.fin=Object.assign({},d.fin); e.rep={};
  e.etats=JSON.parse(JSON.stringify(d.etats||etatsVide())); e.rencontres=d.rencontres||""; e.synthese=d.synthese||"";
  e.plan=JSON.parse(JSON.stringify(d.plan||{actions:{},custom:[]}));
  e.volets=d.volets.slice(); e.freins=d.freins.slice(); e.att=Object.assign({},d.att);
  e.override=(d.override&&d.override!==sug)?d.override:null; e.overj=e.override?String(d.overj).trim():""; e.diagDate=date;
  e.obs=d.obs; e.checks={};
  var entry={date:date, auteur:ME.email, signataire:d.signataire||ME.email, grille:3, pct:P.slice(), pct8:P8.slice(), crit:JSON.parse(JSON.stringify(d.crit)), notes:e.notes.slice(), segment:segOf(e), volets:e.volets.slice(), ca:e.fin&&e.fin.caMois!=null?e.fin.caMois:null};
  if(corr && e.diags && e.diags.length){ entry.corrige=TODAY; e.diags=e.diags.slice(0,-1).concat([entry]); } else e.diags=(e.diags||[]).concat([entry]);
  var garde=corr && e.pdiValide && e.pdi && e.pdi.length;
  if(!garde){ e.pdi=genPDI(e, segOf(e)); e.pdiValide=null; e.objectif=""; }
  saveEnt(e);
  if(!silent) journal("diagnostic", e, (corr?"Diagnostic d'entreprise corrigé":"Diagnostic d'entreprise réalisé")+" · score global "+Math.round(scoreGlobal(P))+"/100 · segment "+segOf(e)+(garde?" · PDI validé conservé":" · PDI de "+e.pdi.length+" action(s) généré"));
  return {corr:corr, garde:garde};
}
function saveDiag3(){
  var d=S.diag, e=byId(d.id), forme=d.forme||e.forme, P=pctAxes3(d.crit,forme), sug=segmentV3(P);
  if(scoreGlobal(P)===null || AXES3.some(function(_,i){ return !axeScore3(d.crit,i,forme).complet; })){ toast("Notez toutes les questions (ou marquez-les « Sans objet ») avant d'enregistrer."); return; }
  if(d.override && d.override!==sug && !String(d.overj||"").trim()){ toast("Indiquez le motif du segment retenu par le conseiller."); return; }
  var r=commitDiag3(e, d); dropDraft(d.id);
  S.diag=null; S.dos={id:e.id, tab:"pdi", axe:0}; toast(r.corr?"Correction enregistrée.":"Diagnostic enregistré, PDI généré."); go("diag");
}

/* ---------- Entreprises fictives de démonstration (propriétaire) : à créer pour vérifier, puis à supprimer ---------- */
var DEMO3 = [
  {id:"DEMO-001", nom:"GIE Ñaari Loxo (fictif)", prenom:"Awa", nomP:"Ndiaye", genre:"F", age:"35-50", tel:"770000001", adresse:"Quartier Médina Baye", commune:"Kaolack", dept:"Kaolack", activite:"Transformation de céréales locales (araw, thiakry, sankal)", secteur:"Transformation agroalimentaire", forme:"GIE", rccm:"Oui", ninea:"", effP:3, effT:15,
   base:{J:1,O:1,S:0,C:1,P:1,F:0,A:1,N:1}, o:{J1:2,J2:2,J5:0,J6:"NA",O3:1,O6:2,O8:3,C3:0,C2:2,P1:1,P3:2,P5:1,F1:1,F3:0,F4:1,A1:2,A6:2,N1:2,N2:1,N3:2,S1:0,S5:1},
   ident:{annee:"2016", effF:18, effH:0, caAn:6000000}, fin:{caMois:500000, charges:380000, tranche:"", source:"Déclaration orale"},
   infos:{produits:"Araw, thiakry et sankal en sachets de 500 g et 1 kg ; couscous de mil sur commande.", clientele:"Boutiques de quartier, marché central de Kaolack, quelques commandes pour cérémonies.", fournisseurs:"Mil et maïs achetés au marché hebdomadaire et à deux producteurs de Ndoffane."},
   preuve:{J1:"Récépissé GIE vu ; NINEA en cours.", J3:"Dernière assemblée il y a plus d'un an, pas de procès-verbal.", F1:"Cahier de recettes tenu par la présidente, dépenses non notées.", F3:"La caisse du GIE et l'argent du ménage sont mélangés.", C3:"Prix alignés sur ceux du marché, coût de revient inconnu.", P5:"Local propre mais pas de date sur les sachets.", N3:"Paiements Wave reçus sur le téléphone de la présidente.", S1:"Pas de plan écrit ; projet de moulin évoqué."},
   rencontres:"Awa Ndiaye (présidente), Fatou Sarr (trésorière), deux membres", resp:{J:"Présidente",O:"Présidente",S:"Bureau du GIE",C:"Chargée des ventes",P:"Responsable production",F:"Trésorière",A:"Présidente",N:"Chargée des ventes"}},
  {id:"DEMO-002", nom:"Saloum Agro Services SARL (fictive)", prenom:"Moussa", nomP:"Diop", genre:"H", age:"35-50", tel:"770000002", adresse:"Zone industrielle, route de Fatick", commune:"Kaolack", dept:"Kaolack", activite:"Transformation d'arachide (pâte, huile artisanale, tourteau)", secteur:"Transformation agroalimentaire", forme:"SARL", rccm:"Oui", ninea:"0000000 2A2 (fictif)", effP:9, effT:6,
   base:{J:3,O:2,S:2,C:2,P:3,F:3,A:2,N:2}, o:{J3:2,J6:2,O5:1,S4:1,S5:3,C4:3,C8:1,P7:1,P8:2,F5:2,F6:2,A2:3,A4:1,N4:1,N5:3},
   ident:{annee:"2012", effF:4, effH:11, caAn:48000000}, fin:{caMois:4000000, charges:3500000, tranche:"", source:"États financiers"},
   etats:{annee:String(Number(TODAY.slice(0,4))-1), n1:{ca:41500000, charges:38800000, rn:1900000, dap:900000, cp:15200000, dfin:6000000, tb:29800000, stocks:5100000, creances:3800000, treso:1700000, fourn:2600000, dct:6100000},
     n:{ca:47800000, charges:44100000, rn:2700000, dap:1000000, cp:17900000, dfin:5000000, tb:32600000, stocks:5600000, creances:4200000, treso:2300000, fourn:2900000, dct:6400000}},
   infos:{produits:"Pâte d'arachide en pots, huile artisanale en bidons de 1 et 5 litres, tourteau pour l'élevage.", clientele:"Grossistes de Kaolack et Dakar, deux supermarchés, éleveurs pour le tourteau.", fournisseurs:"Coopératives arachidières du Saloum (contrats de campagne)."},
   preuve:{J5:"Attestation de régularité fiscale vue.", J6:"Contrats écrits pour les permanents ; saisonniers non déclarés.", P5:"Procédures d'hygiène affichées, demande de certification FRA en cours.", F2:"États financiers SYSCOHADA déposés pour les deux derniers exercices.", A4:"Pas de garantie mobilisable au-delà du matériel.", S5:"Projet de presse et d'unité de raffinage chiffré à 35 millions FCFA.", C8:"Pas de suivi de la satisfaction des clients.", N4:"Documents sur l'ordinateur du gérant, sans sauvegarde."},
   rencontres:"Moussa Diop (gérant), Aïda Fall (comptable)", resp:{J:"Gérant",O:"Gérant",S:"Gérant",C:"Responsable commercial",P:"Chef de production",F:"Comptable",A:"Gérant",N:"Comptable"}},
  {id:"DEMO-003", nom:"Coopérative maraîchère de Ndoffane (fictive)", prenom:"Ibrahima", nomP:"Sarr", genre:"H", age:"50+", tel:"770000003", adresse:"Ndoffane, périmètre maraîcher", commune:"Ndoffane", dept:"Kaolack", activite:"Maraîchage (oignon, tomate, chou) et vente groupée", secteur:"Agriculture et maraîchage", forme:"SCOOPS / Coopérative", rccm:"Oui", ninea:"", effP:2, effT:40,
   base:{J:2,O:2,S:1,C:1,P:2,F:2,A:1,N:1}, o:{J3:2,J5:1,J6:"NA",O6:2,O7:2,O5:1,S1:2,C1:2,C3:1,C5:1,P1:1,P3:1,P8:1,F1:2,F2:1,F3:2,F4:2,F5:1,A1:2,A3:1,A5:0,A6:2,N2:0,N3:1},
   ident:{annee:"2019", effF:24, effH:18, caAn:18000000}, fin:{caMois:1500000, charges:1150000, tranche:"", source:"Déclaration orale"},
   infos:{produits:"Oignon (principale culture), tomate et chou en contre-saison.", clientele:"Bana-bana venant de Kaolack et Dakar, marché de Ndoffane.", fournisseurs:"Semences et engrais achetés à Kaolack ; eau du forage communautaire."},
   preuve:{J1:"Immatriculée au registre des sociétés coopératives.", J3:"Assemblée générale annuelle tenue, procès-verbal signé.", O6:"Cotisations versées par environ deux membres sur trois.", F1:"Registre des recettes et dépenses tenu par le trésorier.", A5:"Aucun dossier de financement préparé.", P1:"Motopompe en panne une semaine sur quatre.", C3:"Prix fixés par les acheteurs à la récolte.", N2:"Aucune présence en ligne."},
   rencontres:"Ibrahima Sarr (président), Mariama Diouf (trésorière), le secrétaire général", resp:{J:"Président",O:"Conseil d'administration",S:"Conseil d'administration",C:"Commission commerciale",P:"Chef de périmètre",F:"Trésorière",A:"Président",N:"Secrétaire général"}}
];
function demoVal(base, id){ var h=0; for(var i=0;i<id.length;i++) h=(h*31+id.charCodeAt(i))%97; var dv=[0,0,-1,1,0][h%5]; return Math.max(0, Math.min(3, base+dv)); }
function demoCreate(){
  if(!isOwner()){ toast("Réservé au propriétaire de l'application."); return; }
  var n=0;
  DEMO3.forEach(function(p){ if(byId(p.id)) return;
    var e=nouvelleEnt({id:p.id}); ["nom","prenom","nomP","genre","age","tel","adresse","commune","dept","activite","secteur","forme","rccm","ninea","effP","effT"].forEach(function(k){ e[k]=p[k]; });
    e.prom=p.prenom+" "+p.nomP; e.dateIns=TODAY; e.demo=true; e.cohorte="Démonstration"; e.hist=[{date:TODAY, auteur:ME.email, champs:["Entreprise fictive de démonstration"]}];
    var d=newDraft3(e); d.ident=Object.assign({},p.ident); d.fin=Object.assign({},p.fin); d.infos=Object.assign({},p.infos); d.preuve=Object.assign({},p.preuve); d.rencontres=p.rencontres;
    if(p.etats) d.etats=JSON.parse(JSON.stringify(p.etats));
    q3List(e.forme).forEach(function(q){ var a=axeOf3(q); d.crit[q.id]=(p.o[q.id]!==undefined)?p.o[q.id]:demoVal(p.base[a], q.id); });
    d.volets=VOLETS.map(function(_,k){ return p.base.J>=3?"Obtenu":(k===0&&p.rccm==="Oui"?"Obtenu":"Non engagé"); });
    d.plan={actions:{}, custom:[]}; planActions3({crit:d.crit, forme:e.forme, plan:{}}, false).forEach(function(a){ d.plan.actions[a.key]={resp:p.resp[AXES3[a.ax].id]||""}; });
    ENT.push(e); ENT_ALL.push(e); commitDiag3(e, d, true); n++; });
  toast(n?n+" entreprise(s) fictive(s) créée(s), avec diagnostic, PDI et plan d'actions.":"Les entreprises fictives existent déjà."); render();
}
function demoDelete(){
  var L=ENT_ALL.filter(function(e){ return e.demo; });
  L.forEach(function(e){ DB.del("entreprises", e.id); dropDraft(e.id); });
  ENT=ENT.filter(function(e){ return !e.demo; }); ENT_ALL=ENT_ALL.filter(function(e){ return !e.demo; }); S.confirmDemo=false;
  toast(L.length+" entreprise(s) fictive(s) supprimée(s)."); go("entreprises");
}


/* ================= v1.19 : suivi du plan d'actions de l'entreprise ================= */
function planFicheHTML(e){
  var r=planStats3(e); if(!r.n) return "";
  var todo=r.L.filter(function(a){ return a.statut!=="Réalisée"; }).sort(function(a,b){ return a.due<b.due?-1:a.due>b.due?1:PRIO3.indexOf(a.prio)-PRIO3.indexOf(b.prio); });
  var h='<section class="card"><div class="row between"><h2>Plan d\'actions de l\'entreprise</h2><button class="btn sm" data-act="dosplan" data-id="'+esc(e.id)+'">Ouvrir le plan</button></div>'+
    '<div class="pbar" role="img" aria-label="'+r.pct+' % des actions réalisées"><i style="width:'+r.pct+'%"></i></div>'+
    '<p class="small"><b>'+r.fait+' / '+r.n+'</b> action(s) réalisée(s) · '+r.cours+' en cours · '+r.afaire+' à faire'+(r.retard?' · <b class="ko">'+r.retard+' en retard</b>':'')+'. Date limite : diagnostic du '+fd(e.diagDate)+' + 3, 6 ou 12 mois selon l\'échéance.</p>';
  if(todo.length) h+='<div class="tablewrap"><table><thead><tr><th>Action</th><th>Priorité</th><th>Date limite</th><th>Responsable</th><th>Statut</th><th>Appui CADE</th></tr></thead><tbody>'+
    todo.slice(0,6).map(function(a){ return '<tr><td>'+esc(a.t)+'</td><td>'+a.prio+'</td><td class="'+(a.due<TODAY?"ko":"")+'">'+fd(a.due)+'</td><td>'+esc(a.resp||"—")+'</td><td>'+esc(a.statut)+'</td><td>'+(a.appui>=0?"PDI n° "+(a.appui+1):"")+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    (todo.length>6?'<p class="small muted">… et '+(todo.length-6)+' autre(s) action(s), dans l\'onglet « PDI et plan d\'actions » du dossier.</p>':'');
  return h+'</section>';
}
function visPlanHTML(e, d){
  var r=planStats3(e); if(!r.n) return "";
  return '<section class="card"><h3>Avancement du plan d\'actions de l\'entreprise</h3><p class="small muted">Actions que l\'entreprise met en œuvre elle-même ('+r.fait+' / '+r.n+' réalisées au début de la visite). Constatez sur place avant de passer une action à « Réalisée ».</p>'+
    r.L.map(function(a){ var v=d.plan[a.key]||a.statut; return '<div class="row between" style="flex-wrap:nowrap;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line)"><div style="min-width:0"><b>'+esc(a.t)+'</b><div class="small muted">'+a.prio+' · date limite '+fd(a.due)+(a.statut!=="Réalisée"&&a.due<TODAY?' <b class="ko">(en retard)</b>':'')+(a.resp?' · '+esc(a.resp):'')+(a.appui>=0?' · appui CADE : PDI n° '+(a.appui+1):'')+'</div></div>'+
      '<select data-vp="'+esc(a.key)+'" aria-label="Statut de l\'action">'+STATUTS3.map(function(o){ return '<option'+(o===v?" selected":"")+'>'+o+'</option>'; }).join("")+'</select></div>'; }).join("")+'</section>';
}
function majPlanVisite(e, v){
  var n=0; if(!v.plan || !Object.keys(v.plan).length) return 0;
  e.plan=e.plan||{actions:{},custom:[]}; e.plan.actions=e.plan.actions||{}; e.plan.custom=e.plan.custom||[];
  Object.keys(v.plan).forEach(function(k){ var c=e.plan.custom.filter(function(x){ return x.id===k; })[0], o=c||(e.plan.actions[k]=e.plan.actions[k]||{}), was=o.statut||"À faire", nv=v.plan[k];
    if(nv===was) return; if(nv==="Réalisée"){ o.fait=v.date; n++; } else o.fait=null; o.statut=nv; });
  return n;
}

/* ================= v1.20 : conseiller signataire des rapports ================= */
function signLigne(email){ var f=membreFonction(email); return membreNom(email)+(f?", "+f:""); }
function signataires(){ var L=[OWNER].concat(MEMBRES.filter(function(m){ return m.actif && (m.role==="conseiller"||m.role==="chef"); }).map(function(m){ return m.email; }));
  if(ME && L.indexOf(ME.email)<0) L.push(ME.email); return L; }
function dosSignataire(e, d){ if(d.saved){ var l=(e.diags||[]).slice(-1)[0]||{}; return l.signataire||l.auteur||e.conseiller; } return d.signataire||(d.corr&&(((e.diags||[]).slice(-1)[0]||{}).signataire))||ME.email; }
if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(function(e){ console.warn(e); });
render();
})();
