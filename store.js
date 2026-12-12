/* Yokkute PME — couche de données.
   Mode Firebase : Firestore avec cache hors ligne (les écritures sont gardées sur l'appareil et envoyées au retour du réseau).
   Mode local : localStorage, utilisé tant que la configuration Firebase n'est pas renseignée. */
"use strict";
(function(){
  var CFG = window.YK_CONFIG, COLS = ["entreprises","bibliotheque","membres","taches","journal","realisations","adhesions","adherents","recettes_import","recettes_pe","cade_param","programme","suivis"];
  var DB = { mode:"local", user:null, pending:false, online:navigator.onLine };
  var CHUNK = 700000;
  var listeners = {}, userCbs = [], statusCbs = [];
  /* Version 1.5 : on garde le dernier état connu, pour le rejouer à un écran qui s'abonne après coup (chargement lent d'un gros fichier). */
  var lastUser = null, lastDocs = {};
  function emitUser(u, m){ lastUser=[u, m]; userCbs.forEach(function(f){ f(u, m); }); }
  function emitDocs(col, docs){ lastDocs[col]=docs; (listeners[col]||[]).forEach(function(f){ f(docs); }); }
  function emitStatus(){ statusCbs.forEach(function(f){ try{ f(DB); }catch(e){ console.error(e); } }); }
  window.addEventListener("online", function(){ DB.online=true; emitStatus(); });
  window.addEventListener("offline", function(){ DB.online=false; emitStatus(); });
  function clean(o){ return JSON.parse(JSON.stringify(o, function(k,v){ return v===undefined ? null : v; })); }
  var configured = CFG && CFG.firebase && CFG.firebase.apiKey && CFG.firebase.apiKey!=="A_REMPLACER" && window.firebase;

  if(configured){
    DB.mode = "firebase";
    firebase.initializeApp(CFG.firebase);
    var fs = firebase.firestore();
    fs.enablePersistence({synchronizeTabs:true}).catch(function(e){ console.warn("Cache hors ligne indisponible :", e && e.code); });
    var auth = firebase.auth();
    auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function(){});
    var unsub = [];
    var pendingByCol = {};
    auth.onAuthStateChanged(function(u){
      unsub.forEach(function(f){ f(); }); unsub=[];
      DB.user = u ? {email:(u.email||"").toLowerCase(), nom:u.displayName||u.email, photo:u.photoURL||""} : null;
      if(!u){ emitUser(null, null); return; }
      if(DB.user.email===String(CFG.ownerEmail).toLowerCase()){ emitUser(DB.user, {role:"proprietaire", actif:true}); attach(); return; }
      fs.collection("membres").doc(DB.user.email).get().then(function(d){
        var m = d.exists ? d.data() : null;
        emitUser(DB.user, m);
        if(m && m.actif) attach();
      }).catch(function(e){ console.warn(e); emitUser(DB.user, {erreur:e && e.code}); });
    });
    function attach(){
      COLS.forEach(function(col){
        var q = fs.collection(col);
        unsub.push(q.onSnapshot({includeMetadataChanges:true}, function(snap){
          pendingByCol[col] = snap.metadata.hasPendingWrites;
          DB.pending = Object.keys(pendingByCol).some(function(k){ return pendingByCol[k]; });
          emitStatus();
          var docs = snap.docs.map(function(d){ var x=d.data(); x._id=d.id; return x; });
          emitDocs(col, docs);
        }, function(err){
          console.error(col, err);
          (listeners["_error"]||[]).forEach(function(f){ f(col, err); });
        }));
      });
    }
    auth.getRedirectResult().catch(function(e){ console.warn(e); });
    DB.signIn = function(){
      var p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"});
      var standalone = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
      if(standalone) return auth.signInWithRedirect(p);
      return auth.signInWithPopup(p).catch(function(e){
        if(e && (e.code==="auth/popup-blocked" || e.code==="auth/operation-not-supported-in-this-environment")) return auth.signInWithRedirect(p);
        throw e;
      });
    };
    DB.signOut = function(){ return auth.signOut(); };
    /* v1.21 : connexion par lien envoyé par e-mail, pour toute adresse (Hotmail, Outlook, Yahoo, domaine professionnel…).
       Le lien prouve que la personne reçoit bien les courriers de cette adresse : l'adresse est donc vérifiée, comme avec Google. */
    var LINK_KEY = "yk_lien_mail";
    DB.sendLink = function(mail){
      var s = {url: location.origin + location.pathname, handleCodeInApp: true};
      return auth.sendSignInLinkToEmail(mail, s).then(function(){ try{ localStorage.setItem(LINK_KEY, mail); }catch(e){} });
    };
    if(auth.isSignInWithEmailLink(location.href)){
      var linkMail = null; try{ linkMail = localStorage.getItem(LINK_KEY); }catch(e){}
      if(!linkMail) linkMail = window.prompt("Pour terminer la connexion, saisissez l'adresse e-mail à laquelle vous avez reçu le lien :") || "";
      auth.signInWithEmailLink(String(linkMail).trim().toLowerCase(), location.href)
        .then(function(){ try{ localStorage.removeItem(LINK_KEY); }catch(e){} })
        .catch(function(e){ console.warn(e); setTimeout(function(){ toastGlobal("Lien de connexion invalide, expiré ou déjà utilisé ("+(e && e.code || e)+"). Demandez un nouveau lien."); }, 1500); })
        .then(function(){ try{ history.replaceState(null, "", location.pathname); }catch(e){} });
    }
    DB.save = function(col, id, data){ return fs.collection(col).doc(String(id)).set(clean(data)); };
    DB.add = function(col, data){ var ref = fs.collection(col).doc(); data.id = ref.id; ref.set(clean(data)); return ref.id; };
    DB.del = function(col, id){ return fs.collection(col).doc(String(id)).delete(); };
    /* Fichiers découpés en morceaux de 700 000 caractères (base64), un document par morceau.
       Les écritures sont mises en file d'attente sur l'appareil : elles partent dès que le réseau revient. */
    DB.putFile = function(col, id, b64){
      var n = Math.max(1, Math.ceil(b64.length/CHUNK));
      for(var i=0;i<n;i++){ fs.collection(col).doc(id+"_"+i).set({id:id, i:i, n:n, data:b64.slice(i*CHUNK,(i+1)*CHUNK)}).catch(function(e){ console.error("Envoi du fichier", e); toastGlobal("Envoi d'une pièce jointe refusé : "+(e && e.code || e)); }); }
      return Promise.resolve(n);
    };
    DB.getFile = function(col, id, n){
      var ps=[]; for(var i=0;i<n;i++) ps.push(fs.collection(col).doc(id+"_"+i).get());
      return Promise.all(ps).then(function(ds){ return ds.map(function(d){ if(!d.exists) throw new Error("morceau manquant (fichier encore en cours d'envoi ?)"); return d.data().data; }).join(""); });
    };
    DB.delFile = function(col, id, n){ var ps=[]; for(var i=0;i<n;i++) ps.push(fs.collection(col).doc(id+"_"+i).delete()); return Promise.all(ps); };
    DB.getAll = function(col){ return fs.collection(col).get().then(function(snap){ return snap.docs.map(function(d){ var x=d.data(); x._id=d.id; return x; }); }); };
  } else {
    /* ---------- mode local ---------- */
    var KEY = "yokkute_local_";
    function read(col){ try{ return JSON.parse(localStorage.getItem(KEY+col)||"{}"); }catch(e){ return {}; } }
    function write(col, obj){ try{ localStorage.setItem(KEY+col, JSON.stringify(obj)); }catch(e){ console.warn("Stockage local plein ou indisponible", e); } }
    function fire(col){ var o=read(col); var docs=Object.keys(o).map(function(k){ var x=o[k]; x._id=k; return x; }); emitDocs(col, docs); }
    var asParam = (location.search.match(/[?&]as=([^&]+)/)||[])[1];
    DB.user = {email: decodeURIComponent(asParam || CFG.ownerEmail).toLowerCase(), nom: "Mode local", photo:""};
    setTimeout(function(){
      var mem = read("membres")[DB.user.email];
      var m = DB.user.email===String(CFG.ownerEmail).toLowerCase() ? {role:"proprietaire", actif:true} : (mem||null);
      emitUser(DB.user, m); COLS.forEach(fire); emitStatus(); }, 0);
    window.addEventListener("storage", function(ev){ if(ev.key && ev.key.indexOf(KEY)===0) fire(ev.key.slice(KEY.length)); });
    DB.signIn = function(){ return Promise.resolve(); };
    DB.signOut = function(){ toastGlobal("En mode local, il n'y a pas de compte à déconnecter."); return Promise.resolve(); };
    DB.sendLink = function(){ toastGlobal("En mode local, la connexion par lien e-mail n'est pas utilisée."); return Promise.resolve(); };
    DB.save = function(col, id, data){ var o=read(col); o[String(id)]=clean(data); write(col,o); setTimeout(function(){ fire(col); },0); return Promise.resolve(); };
    DB.add = function(col, data){ var id = col.slice(0,2)+Date.now().toString(36)+Math.random().toString(36).slice(2,6); data.id=id; DB.save(col,id,data); return id; };
    DB.del = function(col, id){ var o=read(col); delete o[String(id)]; write(col,o); setTimeout(function(){ fire(col); },0); return Promise.resolve(); };
    /* Mode local : les fichiers vont dans le stockage du navigateur, limité à quelques Mo. */
    DB.putFile = function(col, id, b64){ try{ localStorage.setItem(KEY+"f_"+col+"_"+id, b64); return Promise.resolve(1); }catch(e){ return Promise.reject(new Error("stockage de l'appareil plein (mode local)")); } };
    DB.getFile = function(col, id){ var v=localStorage.getItem(KEY+"f_"+col+"_"+id); return v==null ? Promise.reject(new Error("fichier introuvable sur cet appareil")) : Promise.resolve(v); };
    DB.delFile = function(col, id){ localStorage.removeItem(KEY+"f_"+col+"_"+id); return Promise.resolve(); };
    DB.getAll = function(col){ var o=read(col); return Promise.resolve(Object.keys(o).map(function(k){ var x=o[k]; x._id=k; return x; })); };
  }
  function toastGlobal(m){ if(window.ykToast) window.ykToast(m); }
  DB.listen = function(col, f){ (listeners[col]=listeners[col]||[]).push(f); if(lastDocs[col]) setTimeout(function(){ f(lastDocs[col]); }, 0); };
  DB.onUser = function(f){ userCbs.push(f); if(lastUser){ var a=lastUser; setTimeout(function(){ f(a[0], a[1]); }, 0); } };
  DB.onStatus = function(f){ statusCbs.push(f); };
  window.YK_DB = DB;
})();
