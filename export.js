/* Yokkute PME — exports PDF, Word et PowerPoint des rapports (versions 1.5 et 1.17).
   PDF : jsPDF + jsPDF-AutoTable (licence MIT, fichiers jspdf.umd.min.js et jspdf.plugin.autotable.min.js).
   Word : fichier .docx construit ici même (format Office Open XML), sans bibliothèque externe, utilisable hors connexion. */
"use strict";
var YKE = (function(){
  var VERT=[23,52,44], IVOIRE=[243,245,241];

  /* ---------- Texte ---------- */
  function clean(s){ return String(s==null?"":s).replace(/[   ]/g," ").replace(/\s+/g," ").trim(); }
  /* Les polices standard du PDF ne couvrent que le latin de base : on remplace les rares signes qui manquent. */
  function pdfTxt(s){
    return clean(s).replace(/[‘’ʼ]/g,"'").replace(/[“”]/g,'"').replace(/[–—−]/g,"-")
      .replace(/…/g,"...").replace(/œ/g,"oe").replace(/Œ/g,"OE").replace(/≥/g,">=").replace(/≤/g,"<=")
      .replace(/[›→]/g,">").replace(/[‹←]/g,"<").replace(/€/g,"EUR").replace(/•/g,"-")
      .replace(/[^\u0000-ÿ]/g,"");
  }
  function xml(s){ return clean(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  /* ---------- HTML du rapport → blocs (titres, paragraphes, listes, tableaux) ---------- */
  function blocks(html){
    var d=document.createElement("div"); d.innerHTML=html; var out=[], pages=0;
    (function walk(n){
      [].forEach.call(n.children, function(c){
        var t=c.tagName, cl=c.classList;
        if(cl.contains("rp-cover")){ pages++; var tx=function(q){ var z=c.querySelector(q); return z?clean(z.textContent):""; };
          out.push({t:"cover", org:tx(".org"), orgs:tx(".org-s"), k:tx(".k"), title:tx("h1"), lines:[].map.call(c.querySelectorAll(".title p:not(.k)"), function(p){ return clean(p.textContent); }).filter(Boolean),
            foot:[].map.call(c.querySelectorAll(".foot p"), function(p){ return clean(p.innerText||p.textContent); }).filter(Boolean)}); return; }
        if(cl.contains("rp-page")){ if(pages++) out.push({t:"pb"}); walk(c); return; }
        if(cl.contains("kpis") || cl.contains("noexport") || cl.contains("kpi") || cl.contains("bar") || t==="BUTTON" || t==="SELECT" || t==="SCRIPT") return;
        if(/^H[1-4]$/.test(t)){ var hx=clean(c.textContent); if(hx) out.push({t:"h"+Math.min(3,Number(t.charAt(1))), x:hx}); return; }
        if(t==="IMG" && c.getAttribute("data-chart") && /^data:image\/png;base64,/.test(c.getAttribute("src")||"")){ out.push({t:"img", src:c.getAttribute("src"), jpg:c.getAttribute("data-jpg")||""}); return; }
        if(t==="P"){ var x=clean(c.textContent); if(x) out.push({t:(cl.contains("muted")||cl.contains("small"))?"note":"p", x:x}); return; }
        if(t==="LI"){ var lx=clean(c.textContent); if(lx) out.push({t:"li", x:lx}); return; }
        if(t==="TABLE"){
          var rows=[].map.call(c.querySelectorAll("tr"), function(tr){ return [].map.call(tr.children, function(td){ return clean(td.textContent); }); }).filter(function(r){ return r.length; });
          if(!rows.length) return;
          var first=c.querySelector("tr"), hasHead=!!(c.querySelector("thead") || (first && first.querySelector("th")));
          out.push({t:"table", head:hasHead?rows[0]:null, body:hasHead?rows.slice(1):rows}); return;
        }
        walk(c);
      });
    })(d);
    return out;
  }
  function numCols(b){
    var n=(b.head||b.body[0]||[]).length, res=[];
    for(var j=0;j<n;j++){ var ok=b.body.length>0; b.body.forEach(function(r){ var v=r[j]; if(v!==undefined && v!=="" && !/^[-+]?[\d\s.,]+\s?(%|FCFA)?$|^—$|^-$|^\d+\s?\/\s?\d+$/.test(v)) ok=false; }); res.push(ok); }
    return res;
  }

  /* ---------- PDF ---------- */
  function pdf(B, o){
    if(!window.jspdf || !window.jspdf.jsPDF){ if(window.ykToast) window.ykToast("Export PDF indisponible : rechargez la page (Ctrl + F5)."); return; }
    var doc=new window.jspdf.jsPDF({unit:"mm", format:"a4"}), M=16, W=210-2*M, y=16;
    if(typeof doc.autoTable!=="function"){ if(window.ykToast) window.ykToast("Export PDF incomplet : rechargez la page (Ctrl + F5)."); return; }
    function need(h){ if(y+h>279){ doc.addPage(); y=18; } }
    function txt(s, size, style, color, gapAfter, indent){
      doc.setFont("helvetica", style); doc.setFontSize(size); doc.setTextColor(color[0],color[1],color[2]);
      var L=doc.splitTextToSize(pdfTxt(s), W-(indent||0)), lh=size*0.42;
      L.forEach(function(line){ need(lh); doc.text(line, M+(indent||0), y+lh*0.8); y+=lh; });
      y+=gapAfter;
    }
    if(o.org) txt(o.org, 8.5, "normal", [92,107,101], 2);
    function hImg(b){ if(!b || b.t!=="img") return 0; var ip=doc.getImageProperties ? doc.getImageProperties(b.jpg||b.src) : {width:1000, height:520}; return W*ip.height/ip.width+3; }
    var cov=B[0] && B[0].t==="cover";
    B.forEach(function(b, bi){
      if(b.t==="cover"){ doc.setFillColor(VERT[0],VERT[1],VERT[2]); doc.rect(0,0,210,297,"F"); doc.setFillColor(184,116,31); doc.rect(M,118,30,1.6,"F");
        var ct=function(s2, sz, st, col, yy){ doc.setFont("helvetica", st); doc.setFontSize(sz); doc.setTextColor(col[0],col[1],col[2]); var L=doc.splitTextToSize(pdfTxt(s2), W); doc.text(L, M, yy); return yy+L.length*sz*0.45; };
        ct(b.org, 14, "bold", [255,255,255], 26); ct(b.orgs, 9.5, "normal", [214,224,219], 33);
        var yy=ct(b.k.toUpperCase(), 11, "bold", [226,162,83], 112); yy=ct(b.title, 28, "bold", [255,255,255], 132); yy+=4;
        b.lines.forEach(function(l2, li){ yy=ct(l2, li===b.lines.length-1?13:12, li===b.lines.length-1?"bold":"normal", [231,237,233], yy+2); });
        doc.setDrawColor(120,150,140); doc.line(M,262,210-M,262); ct(b.foot.join("   ·   ").replace(/\n/g," · "), 9.5, "normal", [231,237,233], 270);
        doc.addPage(); y=16; return; }
      if(b.t==="pb"){ if(y>20){ doc.addPage(); y=16; } return; }
      if(/^h[123]$/.test(b.t)){ var nx=hImg(B[bi+1]) || (B[bi+1] && /^h[123]$/.test(B[bi+1].t) ? hImg(B[bi+2])+10 : 0); if(nx) need(12+nx); }
      if(b.t==="h1"){ need(16); txt(b.x, 17, "bold", VERT, 3); }
      else if(b.t==="h2"){ y+=3; need(14); txt(b.x, 13, "bold", VERT, 2); }
      else if(b.t==="h3"){ y+=1; need(10); txt(b.x, 11, "bold", VERT, 1.5); }
      else if(b.t==="p"){ txt(b.x, 10, "normal", [29,42,37], 2); }
      else if(b.t==="note"){ txt(b.x, 9, "italic", [92,107,101], 2); }
      else if(b.t==="li"){ txt("- "+b.x, 10, "normal", [29,42,37], 1, 3); }
      else if(b.t==="img"){ var ih=hImg(b)-3; need(ih+3); if(b.jpg) doc.addImage(b.jpg, "JPEG", M, y, W, ih); else doc.addImage(b.src, "PNG", M, y, W, ih, undefined, "FAST"); y+=ih+3; }
      else if(b.t==="table"){
        var nc=numCols(b), cs={}; nc.forEach(function(v,j){ if(v) cs[j]={halign:"right"}; });
        var large=((b.head||b.body[0]||[]).length>=8);
        if(large){ var mx=[]; (b.head?[b.head]:[]).concat(b.body).forEach(function(r){ r.forEach(function(c,j){ mx[j]=Math.max(mx[j]||0, String(c==null?"":c).length); }); });
          mx.forEach(function(L,j){ if(L<=13){ cs[j]=cs[j]||{}; cs[j].cellWidth="wrap"; } }); }
        need(14);
        doc.autoTable({startY:y, head:b.head?[b.head.map(pdfTxt)]:undefined, body:b.body.map(function(r){ return r.map(pdfTxt); }),
          margin:{left:M, right:M, top:18, bottom:18}, theme:"grid",
          styles:{font:"helvetica", fontSize:large?7.5:8.5, cellPadding:1.6, textColor:[29,42,37], lineColor:[203,213,202], lineWidth:0.2, overflow:"linebreak"},
          headStyles:{fillColor:VERT, textColor:[255,255,255], fontStyle:"bold"}, alternateRowStyles:{fillColor:IVOIRE}, columnStyles:cs});
        y=doc.lastAutoTable.finalY+5;
      }
    });
    var n=doc.getNumberOfPages();
    for(var i=cov?2:1;i<=n;i++){ doc.setPage(i); doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(92,107,101);
      doc.text(pdfTxt(o.pied||o.title||""), M, 290); doc.text("Page "+i+" / "+n, 210-M, 290, {align:"right"}); }
    doc.save(o.file);
  }

  /* ---------- Word (.docx) ---------- */
  var CRC=(function(){ var t=[]; for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
  function crc32(u){ var c=0xFFFFFFFF; for(var i=0;i<u.length;i++) c=CRC[(c^u[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
  function zip(files){
    var enc=new TextEncoder(), parts=[], central=[], off=0;
    function u16(v){ return [v&255,(v>>8)&255]; } function u32(v){ return [v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255]; }
    files.forEach(function(f){
      var name=enc.encode(f.name), data=f.bin || enc.encode(f.data), crc=crc32(data);
      var head=[].concat(u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0));
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([].concat(u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0x21),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(off))), name);
      off+=head.length+name.length+data.length;
    });
    var csize=central.reduce(function(s,a){ return s+a.length; },0);
    var end=new Uint8Array([].concat(u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(csize),u32(off),u16(0)));
    return new Blob(parts.concat(central,[end]), {type:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});
  }
  var NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  function run(s, rpr){ return '<w:r>'+(rpr?'<w:rPr>'+rpr+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xml(s)+'</w:t></w:r>'; }
  function para(s, style, rpr, jc){ return '<w:p><w:pPr>'+(style?'<w:pStyle w:val="'+style+'"/>':'')+(jc?'<w:jc w:val="'+jc+'"/>':'')+'</w:pPr>'+run(s, rpr)+'</w:p>'; }
  function table(b){
    var rows=(b.head?[b.head]:[]).concat(b.body), n=rows.reduce(function(m,r){ return Math.max(m,r.length); },0)||1, nc=numCols(b);
    /* Largeur des colonnes proportionnelle au texte le plus long (bornée), sur 9 638 twips utiles. */
    var lg=[]; for(var j=0;j<n;j++){ var m=4; rows.forEach(function(r){ m=Math.max(m, Math.min(60, String(r[j]==null?"":r[j]).length)); }); lg.push(m); }
    var tot=lg.reduce(function(s,v){ return s+v; },0), W=lg.map(function(v){ return Math.max(700, Math.floor(9638*v/tot)); });
    var over=W.reduce(function(s,v){ return s+v; },0)-9638; if(over>0){ var big=W.indexOf(Math.max.apply(null,W)); W[big]-=over; }
    var x='<w:tbl><w:tblPr><w:tblStyle w:val="TableauYK"/><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>';
    for(var j2=0;j2<n;j2++) x+='<w:gridCol w:w="'+W[j2]+'"/>';
    x+='</w:tblGrid>';
    rows.forEach(function(r, i){
      var h=b.head && i===0;
      x+='<w:tr>'+(h?'<w:trPr><w:tblHeader/></w:trPr>':'');
      for(var j=0;j<n;j++){ var v=r[j]==null?"":r[j];
        x+='<w:tc><w:tcPr><w:tcW w:w="'+W[j]+'" w:type="dxa"/>'+(h?'<w:shd w:val="clear" w:color="auto" w:fill="17342C"/>':(i%2===0?'<w:shd w:val="clear" w:color="auto" w:fill="F3F5F1"/>':''))+'</w:tcPr>'+
          '<w:p><w:pPr><w:spacing w:before="40" w:after="40"/>'+(nc[j]&&!h?'<w:jc w:val="right"/>':'')+'</w:pPr>'+run(v, h?'<w:b/><w:color w:val="FFFFFF"/>':'')+'</w:p></w:tc>'; }
      x+='</w:tr>';
    });
    return x+'</w:tbl>'+para("", null);
  }
  function docx(B, o){
    var body=(o.org?para(o.org,"Petit"):''), imgs=[];
    B.forEach(function(b){
      if(b.t==="img"){ var bin=atob(b.src.split(",")[1]), u=new Uint8Array(bin.length); for(var q=0;q<bin.length;q++) u[q]=bin.charCodeAt(q);
        var wpx=(u[16]<<24|u[17]<<16|u[18]<<8|u[19])>>>0, hpx=(u[20]<<24|u[21]<<16|u[22]<<8|u[23])>>>0, cx=6120000, cy=Math.round(cx*hpx/(wpx||1)), k=imgs.length+1; imgs.push(u);
        body+='<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+k+'" name="Graphique '+k+'"/>'+
          '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
          '<pic:nvPicPr><pic:cNvPr id="'+k+'" name="graphique'+k+'.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg'+k+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
          '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>';
        return; }
      if(b.t==="h1") body+=para(b.x,"Titre");
      else if(b.t==="h2") body+=para(b.x,"Titre1");
      else if(b.t==="h3") body+=para(b.x,"Titre2");
      else if(b.t==="p") body+=para(b.x,null);
      else if(b.t==="note") body+=para(b.x,"Petit");
      else if(b.t==="li") body+=para("• "+b.x,"Liste");
      else if(b.t==="table") body+=table(b);
      else if(b.t==="pb") body+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      else if(b.t==="cover"){ body+=para(b.org,null,'<w:b/><w:sz w:val="28"/><w:color w:val="17342C"/>')+para(b.orgs,"Petit")+'<w:p><w:pPr><w:spacing w:before="3200"/></w:pPr></w:p>'+
        para(b.k.toUpperCase(),null,'<w:b/><w:sz w:val="24"/><w:color w:val="B8741F"/>')+para(b.title,null,'<w:b/><w:sz w:val="56"/><w:color w:val="17342C"/>')+
        b.lines.map(function(l2){ return para(l2,null,'<w:sz w:val="26"/>'); }).join("")+'<w:p><w:pPr><w:spacing w:before="2400"/></w:pPr></w:p>'+b.foot.map(function(l2){ return para(l2,"Petit"); }).join("")+'<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; }
    });
    var doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document '+NS+'><w:body>'+body+
      '<w:sectPr><w:footerReference w:type="default" r:id="rIdPied"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles '+NS+'>'+
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="1D2A25"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'+
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'+
      '<w:style w:type="paragraph" w:styleId="Titre"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="120" w:after="200"/></w:pPr><w:rPr><w:b/><w:color w:val="17342C"/><w:sz w:val="36"/></w:rPr></w:style>'+
      '<w:style w:type="paragraph" w:styleId="Titre1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="17342C"/><w:sz w:val="28"/></w:rPr></w:style>'+
      '<w:style w:type="paragraph" w:styleId="Titre2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="17342C"/><w:sz w:val="24"/></w:rPr></w:style>'+
      '<w:style w:type="paragraph" w:styleId="Petit"><w:name w:val="Petit"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:color w:val="5C6B65"/><w:sz w:val="18"/></w:rPr></w:style>'+
      '<w:style w:type="paragraph" w:styleId="Liste"><w:name w:val="Liste"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360"/><w:spacing w:after="60"/></w:pPr></w:style>'+
      '<w:style w:type="table" w:styleId="TableauYK"><w:name w:val="Tableau Yokkute"/><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="CBD5CA"/><w:left w:val="single" w:sz="4" w:color="CBD5CA"/><w:bottom w:val="single" w:sz="4" w:color="CBD5CA"/><w:right w:val="single" w:sz="4" w:color="CBD5CA"/><w:insideH w:val="single" w:sz="4" w:color="CBD5CA"/><w:insideV w:val="single" w:sz="4" w:color="CBD5CA"/></w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:rPr><w:sz w:val="18"/></w:rPr></w:style>'+
      '</w:styles>';
    var pied='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr '+NS+'><w:p><w:pPr><w:pStyle w:val="Petit"/><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs></w:pPr>'+run(o.pied||o.title||"")+'<w:r><w:tab/></w:r>'+run("Page ")+
      '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>';
    var files=[
      {name:"[Content_Types].xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'},
      {name:"_rels/.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'},
      {name:"docProps/core.xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+xml(o.title||"")+'</dc:title><dc:creator>Yokkute PME</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().slice(0,19)+'Z</dcterms:created></cp:coreProperties>'},
      {name:"word/_rels/document.xml.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdPied" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>'},
      {name:"word/document.xml", data:doc}, {name:"word/styles.xml", data:styles}, {name:"word/footer1.xml", data:pied}
    ];
    if(imgs.length){ files.forEach(function(f){ if(f.name==="word/_rels/document.xml.rels") f.data=f.data.replace("</Relationships>", imgs.map(function(_,i){ return '<Relationship Id="rIdImg'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/graphique'+(i+1)+'.png"/>'; }).join("")+"</Relationships>"); });
      imgs.forEach(function(u,i){ files.push({name:"word/media/graphique"+(i+1)+".png", bin:u}); }); }
    telecharger(zip(files), o.file);
  }
  function telecharger(blob, nom){
    var a=document.createElement("a"), u=URL.createObjectURL(blob); a.href=u; a.download=nom; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); }, 2000);
  }


  /* ---------- PowerPoint (.pptx, version 1.17) : construit ici même, format 16:9, sans bibliothèque externe ---------- */
  var EMU=914400, PNS='xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
  var XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  function em(v){ return Math.round(v*EMU); }
  function xfrm(o){ return '<a:xfrm><a:off x="'+em(o.x)+'" y="'+em(o.y)+'"/><a:ext cx="'+em(o.w)+'" cy="'+em(o.h)+'"/></a:xfrm>'; }
  function fill(c){ return c?'<a:solidFill><a:srgbClr val="'+c+'"/></a:solidFill>':'<a:noFill/>'; }
  function rpr(p){ return '<a:rPr lang="fr-FR" sz="'+Math.round((p.sz||14)*100)+'"'+(p.b?' b="1"':'')+' dirty="0">'+fill(p.color||"1D2A25")+'<a:latin typeface="Calibri"/><a:cs typeface="Calibri"/></a:rPr>'; }
  function apara(p){
    var al={l:"l",ctr:"ctr",r:"r"}[p.al||"l"], sp=p.after?'<a:spcAft><a:spcPts val="'+Math.round(p.after*100)+'"/></a:spcAft>':'';
    var ppr=p.bullet?'<a:pPr marL="285750" indent="-285750" algn="'+al+'">'+sp+'<a:buFont typeface="Arial"/><a:buChar char="&#8226;"/></a:pPr>':'<a:pPr algn="'+al+'">'+sp+'<a:buNone/></a:pPr>';
    var t=clean(p.t); return '<a:p>'+ppr+(t?'<a:r>'+rpr(p)+'<a:t>'+xml(t)+'</a:t></a:r>':'')+'<a:endParaRPr lang="fr-FR" sz="'+Math.round((p.sz||14)*100)+'" dirty="0"/></a:p>';
  }
  function shape(o, id){
    if(o.k==="rect") return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="Forme '+id+'"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(o)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+fill(o.fill)+'<a:ln><a:noFill/></a:ln></p:spPr></p:sp>';
    if(o.k==="text") return '<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="Texte '+id+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr>'+xfrm(o)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'+fill(o.fill)+'</p:spPr>'+
      '<p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="'+(o.anchor||"t")+'"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+o.paras.map(apara).join("")+'</p:txBody></p:sp>';
    if(o.k==="img") return '<p:pic><p:nvPicPr><p:cNvPr id="'+id+'" name="Image '+id+'"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="'+o.rid+'"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr>'+xfrm(o)+'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
    if(o.k==="table"){
      var W=o.colW.reduce(function(s,v){ return s+v; },0), rows=[o.head].concat(o.rows), rh=(o.sz||12)/72*2.1, ln=function(t){ return '<a:'+t+' w="6350"><a:solidFill><a:srgbClr val="CBD5CA"/></a:solidFill></a:'+t+'>'; };
      var x='<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="'+id+'" name="Tableau '+id+'"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>'+
        '<p:xfrm><a:off x="'+em(o.x)+'" y="'+em(o.y)+'"/><a:ext cx="'+em(W)+'" cy="'+em(rh*rows.length)+'"/></p:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1" bandRow="1"/><a:tblGrid>'+
        o.colW.map(function(w){ return '<a:gridCol w="'+em(w)+'"/>'; }).join("")+'</a:tblGrid>';
      rows.forEach(function(r, i){ var hd=i===0;
        x+='<a:tr h="'+em(rh)+'">'+o.colW.map(function(_, j){ var p={t:r[j]==null?"":String(r[j]), sz:o.sz||12, b:hd, color:hd?"FFFFFF":"1D2A25"};
          return '<a:tc><a:txBody><a:bodyPr/><a:lstStyle/>'+apara(p)+'</a:txBody><a:tcPr marL="68580" marR="68580" marT="34290" marB="34290" anchor="ctr">'+ln("lnL")+ln("lnR")+ln("lnT")+ln("lnB")+fill(hd?"17342C":(i%2?"FFFFFF":"F3F5F1"))+'</a:tcPr></a:tc>'; }).join("")+'</a:tr>'; });
      return x+'</a:tbl></a:graphicData></a:graphic></p:graphicFrame>';
    }
    return "";
  }
  function b64(src){ var bin=atob(String(src).split(",")[1]), u=new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u; }
  function pptx(slides, o){
    var files=[], media=[], grp='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
    slides.forEach(function(s, si){
      var rels='<Relationship Id="rId1" Type="'+REL+'slideLayout" Target="../slideLayouts/slideLayout1.xml"/>', id=2, body="";
      s.items.forEach(function(it){ if(it.k==="img"){ var n=media.length+1; media.push(b64(it.png)); it.rid="rIdImg"+n; rels+='<Relationship Id="'+it.rid+'" Type="'+REL+'image" Target="../media/image'+n+'.png"/>'; } body+=shape(it, id++); });
      files.push({name:"ppt/slides/slide"+(si+1)+".xml", data:XH+'<p:sld '+PNS+'><p:cSld>'+(s.bg?'<p:bg><p:bgPr>'+fill(s.bg)+'<a:effectLst/></p:bgPr></p:bg>':'')+'<p:spTree>'+grp+body+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>'});
      files.push({name:"ppt/slides/_rels/slide"+(si+1)+".xml.rels", data:XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels+'</Relationships>'});
    });
    media.forEach(function(u, i){ files.push({name:"ppt/media/image"+(i+1)+".png", bin:u}); });
    var ct='<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>'+
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>'+
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>'+
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>'+
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>'+
      '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>'+
      '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>'+
      '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>'+
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'+
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'+
      slides.map(function(_, i){ return '<Override PartName="/ppt/slides/slide'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'; }).join("");
    var sch=function(n,c){ return '<a:'+n+'><a:srgbClr val="'+c+'"/></a:'+n+'>'; }, ph='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
    var theme=XH+'<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Yokkute"><a:themeElements><a:clrScheme name="Yokkute">'+
      sch("dk1","1D2A25")+sch("lt1","FFFFFF")+sch("dk2","17342C")+sch("lt2","F3F5F1")+sch("accent1","B8741F")+sch("accent2","2D7A4C")+sch("accent3","2D6A8A")+sch("accent4","A8680A")+sch("accent5","B03F2C")+sch("accent6","5C6B65")+sch("hlink","2D6A8A")+sch("folHlink","5C6B65")+
      '</a:clrScheme><a:fontScheme name="Yokkute"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>'+
      '<a:fmtScheme name="Yokkute"><a:fillStyleLst>'+ph+ph+ph+'</a:fillStyleLst><a:lnStyleLst>'+[1,2,3].map(function(){ return '<a:ln w="6350">'+ph+'</a:ln>'; }).join("")+'</a:lnStyleLst>'+
      '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst>'+ph+ph+ph+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
    var tx=function(n){ return '<p:'+n+'><a:lvl1pPr><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:'+n+'>'; };
    files.push(
      {name:"[Content_Types].xml", data:XH+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+ct+'</Types>'},
      {name:"_rels/.rels", data:XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+REL+'officeDocument" Target="ppt/presentation.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="'+REL+'extended-properties" Target="docProps/app.xml"/></Relationships>'},
      {name:"docProps/core.xml", data:XH+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+xml(o.title||"")+'</dc:title><dc:creator>Yokkute PME</dc:creator></cp:coreProperties>'},
      {name:"docProps/app.xml", data:XH+'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Yokkute PME</Application><Slides>'+slides.length+'</Slides></Properties>'},
      {name:"ppt/presentation.xml", data:XH+'<p:presentation '+PNS+' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+slides.map(function(_, i){ return '<p:sldId id="'+(256+i)+'" r:id="rIdS'+(i+1)+'"/>'; }).join("")+
        '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'},
      {name:"ppt/_rels/presentation.xml.rels", data:XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+REL+'slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="'+REL+'theme" Target="theme/theme1.xml"/>'+
        '<Relationship Id="rId3" Type="'+REL+'presProps" Target="presProps.xml"/><Relationship Id="rId4" Type="'+REL+'viewProps" Target="viewProps.xml"/><Relationship Id="rId5" Type="'+REL+'tableStyles" Target="tableStyles.xml"/>'+
        slides.map(function(_, i){ return '<Relationship Id="rIdS'+(i+1)+'" Type="'+REL+'slide" Target="slides/slide'+(i+1)+'.xml"/>'; }).join("")+'</Relationships>'},
      {name:"ppt/presProps.xml", data:XH+'<p:presentationPr '+PNS+'/>'},
      {name:"ppt/viewProps.xml", data:XH+'<p:viewPr '+PNS+'><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>'},
      {name:"ppt/tableStyles.xml", data:XH+'<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>'},
      {name:"ppt/theme/theme1.xml", data:theme},
      {name:"ppt/slideMasters/slideMaster1.xml", data:XH+'<p:sldMaster '+PNS+'><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>'+grp+'</p:spTree></p:cSld>'+
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'+
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles>'+tx("titleStyle")+tx("bodyStyle")+tx("otherStyle")+'</p:txStyles></p:sldMaster>'},
      {name:"ppt/slideMasters/_rels/slideMaster1.xml.rels", data:XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+REL+'slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="'+REL+'theme" Target="../theme/theme1.xml"/></Relationships>'},
      {name:"ppt/slideLayouts/slideLayout1.xml", data:XH+'<p:sldLayout '+PNS+' type="blank" preserve="1"><p:cSld name="Vide"><p:spTree>'+grp+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>'},
      {name:"ppt/slideLayouts/_rels/slideLayout1.xml.rels", data:XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+REL+'slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>'}
    );
    files.sort(function(a,b){ return a.name==="[Content_Types].xml"?-1:b.name==="[Content_Types].xml"?1:0; });
    var blob=zip(files); telecharger(new Blob([blob], {type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"}), o.file);
    return files;
  }

  /* API : html = rapport en HTML ; o = {title, file (sans extension), org, pied} */
  return {
    blocks:blocks,
    pdf:function(html, o){ pdf(blocks(html), {title:o.title, org:o.org, pied:o.pied, file:o.file+".pdf"}); },
    pptx:pptx,
    word:function(html, o){ docx(blocks(html), {title:o.title, org:o.org, pied:o.pied, file:o.file+".docx"}); }
  };
})();
