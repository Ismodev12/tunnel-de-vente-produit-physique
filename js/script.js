/* YEON · scripts du tunnel (capture, accueil, vente) */
(function () {
  "use strict";

  document.documentElement.classList.add("js");
  var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  function prix(n) { return euro.format(n).replace(",00", ""); }

  /* ---------- Réglages de l'offre (modifie ici) ---------- */
  var OFFRE = {
    codes: { BIENVENUE15: 0.15 },          // code promo : pourcentage de remise
    bump: { nom: "Crème Nuage Céramides 50 ml", prix: 15 },
    formules: {
      "1": { nom: "1 Rituel Peau Calme", detail: "3 soins · 1 mois", prix: 49, valeur: 75 },
      "2": { nom: "2 Rituels Peau Calme", detail: "6 soins · 2 mois", prix: 89, valeur: 150 },
      "3": { nom: "3 Rituels Peau Calme", detail: "9 soins · 3 mois", prix: 119, valeur: 225 }
    }
  };

  /* Envoi d'un prospect : branche ici systeme.io, Brevo, Mailchimp ou ton webhook. */
  function envoyerProspect(donnees) {
    try { localStorage.setItem("yeon-prospect", JSON.stringify(donnees)); } catch (e) { /* stockage indisponible */ }
    // Exemple : fetch("https://ton-webhook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(donnees) });
  }

  /* ---------- En-tête : filet au défilement ---------- */
  var entete = document.querySelector(".entete");
  if (entete) {
    var surDefile = function () { entete.classList.toggle("defile", window.scrollY > 8); };
    window.addEventListener("scroll", surDefile, { passive: true });
    surDefile();
  }

  /* ---------- Année du pied de page ---------- */
  document.querySelectorAll("[data-annee]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Apparition au défilement ---------- */
  var aApparaitre = document.querySelectorAll("[data-apparition]");
  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    aApparaitre.forEach(function (el) { obs.observe(el); });
  } else {
    aApparaitre.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Cadres vidéo ----------
     Chaque .video est un décor prêt à recevoir ta vraie vidéo.
     Pour la brancher : remplace tout le bloc <div class="video">...</div>
     par ton iframe YouTube / Vimeo / Wistia en gardant la classe "video" sur un parent. */
  document.querySelectorAll(".video").forEach(function (v) {
    var bouton = v.querySelector(".video__lecture");
    var piste = v.querySelector(".video__piste i");
    var temps = v.querySelector(".video__temps");
    var duree = (v.getAttribute("data-duree") || "2:00").split(":");
    var total = parseInt(duree[0], 10) * 60 + parseInt(duree[1], 10);
    var ecoule = 0;
    var minuteur = null;
    if (!bouton) return;

    function afficher() {
      if (piste) piste.style.width = (ecoule / total) * 100 + "%";
      if (temps) temps.textContent = Math.floor(ecoule / 60) + ":" + String(ecoule % 60).padStart(2, "0");
    }
    bouton.addEventListener("click", function () {
      var enLecture = v.classList.toggle("lecture");
      bouton.setAttribute("aria-label", enLecture ? "Mettre la vidéo en pause" : "Lire la vidéo");
      if (enLecture) {
        minuteur = setInterval(function () {
          ecoule = ecoule >= total ? 0 : ecoule + 1;
          afficher();
        }, 1000);
      } else {
        clearInterval(minuteur);
      }
    });
  });

  /* =====================================================================
     Composants adaptés de Rare UI · https://rareui.com
     Copyright (c) 2026 Swami Malode · MIT + Commons Clause + Attribution
     (compteur à rouleaux, toasts, FAQ en conversation, pastille de progression)
     ===================================================================== */

  /* Compteur à rouleaux : chaque chiffre est une roue 0 à 9 qui tourne jusqu'à sa valeur. */
  function compteur(el, texte) {
    texte = String(texte);
    var forme = texte.replace(/\d/g, "0");
    if (!el._piles || el.getAttribute("data-forme") !== forme) {
      el.textContent = "";
      el._piles = [];
      var visuel = document.createElement("span");
      visuel.setAttribute("aria-hidden", "true");
      visuel.style.display = "inline-flex";
      for (var i = 0; i < texte.length; i++) {
        var c = texte.charAt(i);
        if (c >= "0" && c <= "9") {
          var roue = document.createElement("span");
          roue.className = "roue";
          var taille = document.createElement("span");
          taille.className = "roue__taille";
          taille.textContent = "0";
          var pile = document.createElement("span");
          pile.className = "roue__pile";
          for (var f = 0; f <= 10; f++) {
            var face = document.createElement("span");
            face.textContent = f % 10;
            pile.appendChild(face);
          }
          roue.appendChild(taille);
          roue.appendChild(pile);
          visuel.appendChild(roue);
          el._piles.push(pile);
        } else {
          var signe = document.createElement("span");
          signe.className = "compteur__signe";
          signe.textContent = c === " " ? "\u00a0" : c;
          visuel.appendChild(signe);
        }
      }
      var lu = document.createElement("span");
      lu.className = "cache-visuel";
      el.appendChild(visuel);
      el.appendChild(lu);
      el.setAttribute("data-forme", forme);
      void el.offsetWidth; // les roues partent de 0 avant de tourner
    }
    var chiffres = texte.replace(/\D/g, "");
    el._piles.forEach(function (pile, k) {
      pile.style.transform = "translateY(" + (-(Number(chiffres.charAt(k)) * 100) / 11) + "%)";
    });
    var lecteur = el.querySelector(".cache-visuel");
    if (lecteur) lecteur.textContent = texte;
  }

  /* Toasts : petite confirmation qui monte en bas de l'écran puis s'efface. */
  var zoneToasts = null;
  function toast(titre, texte) {
    if (!zoneToasts) {
      zoneToasts = document.createElement("div");
      zoneToasts.className = "toasts";
      zoneToasts.setAttribute("role", "status");
      zoneToasts.setAttribute("aria-live", "polite");
      document.body.appendChild(zoneToasts);
    }
    var t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = '<span class="toast__icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></span><div class="toast__texte"><strong></strong><span class="toast__desc"></span></div>';
    t.querySelector("strong").textContent = titre;
    t.querySelector(".toast__desc").textContent = texte || "";
    zoneToasts.appendChild(t);
    while (zoneToasts.children.length > 3) zoneToasts.removeChild(zoneToasts.firstChild);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add("entree"); }); });
    setTimeout(function () {
      t.classList.add("sortie");
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }, 3400);
  }

  /* FAQ en conversation : une question ouverte à la fois, réponse en bulle. */
  document.querySelectorAll("[data-chat]").forEach(function (chat) {
    var questions = Array.prototype.slice.call(chat.querySelectorAll(".chat__q"));
    function reponse(q) { return document.getElementById(q.getAttribute("aria-controls")); }
    questions.forEach(function (q) {
      q.addEventListener("click", function () {
        var etaitOuverte = q.getAttribute("aria-expanded") === "true";
        questions.forEach(function (autre) {
          autre.setAttribute("aria-expanded", "false");
          reponse(autre).classList.remove("ouvert");
        });
        if (!etaitOuverte) {
          q.setAttribute("aria-expanded", "true");
          reponse(q).classList.add("ouvert");
        }
      });
    });
    chat.addEventListener("keydown", function (e) {
      var i = questions.indexOf(document.activeElement);
      if (i < 0) return;
      var cible = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: questions.length - 1 }[e.key];
      if (cible === undefined) return;
      e.preventDefault();
      questions[(cible + questions.length) % questions.length].focus();
    });
  });

  /* Pastille de progression : anneau de lecture + section en cours, ouvre un sommaire. */
  var progression = document.querySelector("[data-progression]");
  if (progression) {
    var pastille = progression.querySelector(".progression__pastille");
    var anneau = progression.querySelector(".avance");
    var label = progression.querySelector(".progression__label");
    var liens = Array.prototype.slice.call(progression.querySelectorAll(".progression__liste a"));
    var cibles = liens.map(function (a) { return document.querySelector(a.getAttribute("href")); });
    var actif = -1;
    var attente = false;

    function ouvrir(oui) {
      progression.classList.toggle("ouverte", oui);
      pastille.setAttribute("aria-expanded", oui ? "true" : "false");
    }
    function majProgression() {
      attente = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      anneau.style.strokeDashoffset = String(100 - p * 100);
      var n = 0;
      cibles.forEach(function (c, k) { if (c && c.getBoundingClientRect().top <= 160) n = k; });
      if (n !== actif) {
        actif = n;
        liens.forEach(function (a, k) { a.classList.toggle("actif", k === n); });
        label.classList.add("change");
        setTimeout(function () { label.textContent = liens[n].textContent; label.classList.remove("change"); }, reduit ? 0 : 180);
      }
      var heros = document.querySelector(".vsl");
      var offre = document.querySelector("#offre");
      var apresHeros = heros && heros.getBoundingClientRect().bottom < 0;
      var r = offre && offre.getBoundingClientRect();
      var surOffre = r && r.top < innerHeight * 0.8 && r.bottom > 0;
      progression.classList.toggle("visible", apresHeros && !surOffre);
      if (!apresHeros || surOffre) ouvrir(false);
    }
    window.addEventListener("scroll", function () {
      if (!attente) { attente = true; requestAnimationFrame(majProgression); }
    }, { passive: true });
    window.addEventListener("resize", majProgression);
    pastille.addEventListener("click", function () { ouvrir(!progression.classList.contains("ouverte")); });
    liens.forEach(function (a) { a.addEventListener("click", function () { ouvrir(false); }); });
    document.addEventListener("click", function (e) { if (!progression.contains(e.target)) ouvrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") ouvrir(false); });
    majProgression();
  }

  /* Prix du bloc offre : les roues tournent quand le bloc arrive à l'écran. */
  document.querySelectorAll("[data-compteur-depart]").forEach(function (el) {
    var final = el.textContent.trim();
    compteur(el, el.getAttribute("data-compteur-depart"));
    if (!("IntersectionObserver" in window)) { compteur(el, final); return; }
    var o = new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { setTimeout(function () { compteur(el, final); }, 250); o.disconnect(); }
    }, { threshold: 0.5 });
    o.observe(el);
  });

  /* ---------- Page de vente : bandes photo des bénéfices ----------
     Une bande ouverte à la fois : au clic, au clavier, ou au survol sur ordinateur. */
  (function bandes() {
    const racine = document.querySelector("[data-bandes]");
    if (!racine) return;
    const items = Array.from(racine.querySelectorAll(".bande"));
    const survol = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 901px)");
    let minuteur;

    function ouvrir(bande) {
      items.forEach((b) => {
        const on = b === bande;
        b.classList.toggle("ouverte", on);
        b.querySelector(".bande__declencheur").setAttribute("aria-expanded", String(on));
        b.querySelector(".bande__contenu").inert = !on;
      });
    }

    items.forEach((b) => {
      b.querySelector(".bande__declencheur").addEventListener("click", () => ouvrir(b));
      b.addEventListener("mouseenter", () => {
        if (!survol.matches) return;
        clearTimeout(minuteur);
        minuteur = setTimeout(() => ouvrir(b), 110);
      });
      b.addEventListener("mouseleave", () => clearTimeout(minuteur));
    });
    ouvrir(items.find((b) => b.classList.contains("ouverte")) || items[0]);
  })();

  /* ---------- Page de vente : le carnet de peau qu'on feuillette ----------
     Chaque double page est un onglet. Sur grand écran, la page tourne en 3D :
     une feuille clonée pivote autour de la reliure pendant que le contenu change dessous. */
  (function carnet() {
    const racine = document.querySelector("[data-carnet]");
    if (!racine) return;
    racine.classList.add("js-carnet");
    const livre = racine.querySelector(".carnet__livre");
    const onglets = Array.from(racine.querySelectorAll('[role="tab"]'));
    const doubles = Array.from(racine.querySelectorAll(".carnet__double"));
    const suiv = racine.querySelector(".carnet__coin--suiv");
    const prec = racine.querySelector(".carnet__coin--prec");
    const large = window.matchMedia("(min-width: 861px)");
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
    let actuel = 0;
    let occupe = false;

    const moitie = (d, cote) => d.querySelector(cote === "g" ? ".carnet__page--g" : ".carnet__page--d");

    function etat(i) {
      doubles.forEach((d, k) => {
        const on = k === i;
        d.classList.toggle("actif", on);
        d.classList.remove("sortant");
        d.inert = !on;
        d.setAttribute("aria-hidden", String(!on));
        d.querySelectorAll(".carnet__page").forEach((p) => (p.style.visibility = ""));
      });
      onglets.forEach((o, k) => {
        o.setAttribute("aria-selected", String(k === i));
        o.tabIndex = k === i ? 0 : -1;
      });
      prec.classList.toggle("masque", i === 0);
      suiv.classList.toggle("masque", i === doubles.length - 1);
      actuel = i;
    }

    function face(page, dos) {
      const f = document.createElement("div");
      f.className = "carnet__face" + (dos ? " carnet__face--dos" : "");
      const copie = page.cloneNode(true);
      copie.style.visibility = "visible";
      f.appendChild(copie);
      return f;
    }

    function aller(i) {
      if (occupe || i === actuel || i < 0 || i >= doubles.length) return;
      const ancien = doubles[actuel];
      const nouveau = doubles[i];
      const avant = i > actuel;

      if (!large.matches || reduit.matches || !livre.animate) {
        etat(i);
        nouveau.style.setProperty("--sens", avant ? "28px" : "-28px");
        nouveau.classList.remove("entree");
        void nouveau.offsetWidth;
        nouveau.classList.add("entree");
        return;
      }

      occupe = true;
      // côté qui tourne : la page de droite en avançant, celle de gauche en reculant
      const tourne = avant ? "d" : "g";
      const dessous = avant ? "g" : "d";
      const feuille = document.createElement("div");
      feuille.className = "carnet__feuille " + (avant ? "carnet__feuille--avant" : "carnet__feuille--arriere");
      feuille.setAttribute("aria-hidden", "true");
      feuille.appendChild(face(moitie(ancien, tourne), false));
      feuille.appendChild(face(moitie(nouveau, dessous), true));
      livre.appendChild(feuille);

      etat(i);
      ancien.classList.add("sortant");
      ancien.inert = true;
      moitie(nouveau, dessous).style.visibility = "hidden";
      moitie(ancien, tourne).style.visibility = "hidden";

      const angle = avant ? -180 : 180;
      const anim = feuille.animate(
        [{ transform: "rotateY(0deg)" }, { transform: "rotateY(" + angle / 2 + "deg)", offset: 0.5 }, { transform: "rotateY(" + angle + "deg)" }],
        { duration: 950, easing: "cubic-bezier(.645,.045,.355,1)" }
      );
      feuille.querySelectorAll(".carnet__face").forEach((f) =>
        f.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 950, pseudoElement: "::after" })
      );
      anim.onfinish = () => {
        feuille.remove();
        etat(i);
        occupe = false;
      };
    }

    onglets.forEach((o, k) => o.addEventListener("click", () => aller(k)));
    suiv.addEventListener("click", () => aller(actuel + 1));
    prec.addEventListener("click", () => aller(actuel - 1));

    racine.querySelector('[role="tablist"]').addEventListener("keydown", (e) => {
      const cible = { ArrowRight: actuel + 1, ArrowDown: actuel + 1, ArrowLeft: actuel - 1, ArrowUp: actuel - 1, Home: 0, End: doubles.length - 1 }[e.key];
      if (cible === undefined) return;
      e.preventDefault();
      const i = Math.max(0, Math.min(doubles.length - 1, cible));
      aller(i);
      onglets[i].focus();
    });

    // balayage au doigt
    let x0 = null, y0 = 0;
    livre.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") { x0 = e.clientX; y0 = e.clientY; } });
    livre.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) aller(actuel + (dx < 0 ? 1 : -1));
    });

    etat(0);
  })();

  /* ---------- Page de capture : diagnostic en phrase à compléter ----------
     Trois blancs à remplir avec des mots, puis prénom et e-mail glissés dans la phrase. */
  var quiz = document.querySelector("[data-quiz]");
  if (quiz) {
    var form = quiz.querySelector("form");
    var trous = Array.prototype.slice.call(quiz.querySelectorAll("button.trou"));
    var groupes = Array.prototype.slice.call(quiz.querySelectorAll(".reponses__groupe"));
    var fin = quiz.querySelector("[data-fin]");
    var envoi = quiz.querySelector("[data-envoi]");
    var champs = Array.prototype.slice.call(quiz.querySelectorAll(".trou--champ"));
    var lignes = document.querySelectorAll("[data-esquisse-ligne]");

    var ROUTINES = {
      seche: "Essence Centella en deux couches, matin et soir, pour remettre de l'eau dans la peau.",
      grasse: "Huile démaquillante Lotus le soir : l'huile dissout le sébum sans décaper.",
      mixte: "Sérum Riz & Niacinamide sur la zone T, essence sur tout le visage.",
      sensible: "Rituel en 3 gestes, sans gommage pendant 28 jours, et rien de parfumé."
    };
    var SOUCIS = {
      rougeurs: "Pour les rougeurs : tapote l'essence avec les mains, ne frotte jamais au coton.",
      imperfections: "Pour les imperfections : 3 gouttes de sérum le soir, et on ne touche plus aux boutons.",
      eclat: "Pour l'éclat : le sérum Riz & Niacinamide le matin, sous ta protection solaire.",
      deshydratation: "Pour les tiraillements : remplace ton nettoyant moussant par l'huile Lotus."
    };

    function choisi(i) { return groupes[i].querySelector("input:checked"); }

    function activer(i) {
      trous.forEach(function (t, k) { t.classList.toggle("actif", k === i); });
      groupes.forEach(function (g, k) { g.classList.toggle("actif", k === i); });
      form.classList.toggle("complet", i === -1);
    }

    function ecrire(el, texte) {
      var span = el.querySelector("span");
      span.textContent = texte;
      el.classList.remove("ecrit");
      void el.offsetWidth;
      el.classList.add("ecrit");
    }

    function ajusterChamp(c) {
      var n = Math.max(c.value.length, c.placeholder.length) + 1;
      c.style.width = Math.min(n, 30) + "ch";
    }

    trous.forEach(function (t, i) { t.addEventListener("click", function () { activer(i); }); });

    groupes.forEach(function (g, i) {
      g.querySelectorAll("input").forEach(function (r) {
        r.addEventListener("change", function () {
          ecrire(trous[i], r.getAttribute("data-texte"));
          trous[i].classList.add("rempli");
          if (lignes[i]) ecrire(lignes[i], r.getAttribute("data-esquisse"));
          var suivant = groupes.findIndex(function (_, k) { return !choisi(k); });
          setTimeout(function () {
            if (suivant === -1) {
              activer(-1);
              fin.classList.add("visible");
              envoi.classList.add("visible");
              if (!champs[0].value) champs[0].focus({ preventScroll: true });
            } else {
              activer(suivant);
            }
          }, reduit ? 0 : 380);
        });
      });
    });

    champs.forEach(function (c) {
      ajusterChamp(c);
      c.addEventListener("input", function () { ajusterChamp(c); c.classList.remove("erreur"); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var manque = groupes.findIndex(function (_, k) { return !choisi(k); });
      if (manque !== -1) {
        activer(manque);
        trous[manque].classList.remove("secoue");
        void trous[manque].offsetWidth;
        trous[manque].classList.add("secoue");
        return;
      }
      var valide = true;
      champs.forEach(function (c) {
        var bon = c.checkValidity() && c.value.trim() !== "";
        c.classList.toggle("erreur", !bon);
        if (!bon && valide) { c.focus(); valide = false; }
      });
      if (!valide) return;

      var f = new FormData(form);
      var donnees = {
        prenom: (f.get("prenom") || "").toString().trim(),
        email: (f.get("email") || "").toString().trim(),
        peau: f.get("peau"),
        souci: f.get("souci"),
        routine: f.get("routine"),
        date: new Date().toISOString()
      };
      envoyerProspect(donnees);

      var succes = quiz.querySelector("[data-succes]");
      succes.querySelector("[data-prenom]").textContent = donnees.prenom || "toi";
      var liste = succes.querySelector("[data-routine]");
      liste.innerHTML = "";
      [ROUTINES[donnees.peau], SOUCIS[donnees.souci]].forEach(function (t) {
        if (!t) return;
        var li = document.createElement("li");
        li.textContent = t;
        liste.appendChild(li);
      });
      form.classList.add("envoye");
      succes.classList.add("active");
    });

    var copier = document.querySelector("[data-copier]");
    if (copier) {
      copier.addEventListener("click", function () {
        var code = copier.getAttribute("data-copier");
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
        toast("Code copié", "Colle-le au moment de commander");
        copier.textContent = "Copié";
        setTimeout(function () { copier.textContent = "Copier"; }, 1800);
      });
    }
  }

  /* ---------- Page de vente : formules, bump, code promo, total ---------- */
  var commande = document.querySelector("[data-commande]");
  if (commande) {
    var coche = document.querySelector("input[name=formule]:checked");
    var etat = { formule: coche ? coche.value : "1", bump: false, remise: 0, code: "" };
    var el = {
      nom: document.querySelector("[data-recap-nom]"),
      detail: document.querySelector("[data-recap-detail]"),
      sousTotal: document.querySelector("[data-recap-soustotal]"),
      ligneBump: document.querySelector("[data-recap-ligne-bump]"),
      ligneRemise: document.querySelector("[data-recap-ligne-remise]"),
      remise: document.querySelector("[data-recap-remise]"),
      total: document.querySelector("[data-recap-total]"),
      boutons: document.querySelectorAll("[data-bouton-total]"),
      codeInput: document.querySelector("[data-code-input]"),
      codeMsg: document.querySelector("[data-code-msg]")
    };

    function calculer() {
      var f = OFFRE.formules[etat.formule];
      var sousTotal = f.prix + (etat.bump ? OFFRE.bump.prix : 0);
      var remise = Math.round(sousTotal * etat.remise * 100) / 100;
      var total = sousTotal - remise;
      el.nom.textContent = f.nom;
      el.detail.textContent = f.detail + " · valeur " + prix(f.valeur);
      el.sousTotal.textContent = prix(f.prix);
      el.ligneBump.hidden = !etat.bump;
      el.ligneRemise.hidden = !etat.remise;
      el.remise.textContent = "-" + prix(remise);
      compteur(el.total, prix(total));
      el.boutons.forEach(function (b) { b.textContent = prix(total); });
    }

    document.querySelectorAll("input[name=formule]").forEach(function (r) {
      r.addEventListener("change", function () { etat.formule = r.value; calculer(); });
    });
    // Les boutons "Choisir" des formules plus haut sélectionnent la bonne formule
    document.querySelectorAll("[data-choisir]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = document.querySelector('input[name=formule][value="' + b.getAttribute("data-choisir") + '"]');
        if (r) { r.checked = true; etat.formule = r.value; calculer(); }
      });
    });
    var bump = document.querySelector("[data-bump]");
    if (bump) bump.addEventListener("change", function () {
      etat.bump = bump.checked;
      calculer();
      if (bump.checked) toast("Crème Nuage ajoutée", "15 € au lieu de 26 €, rien que pour cette commande");
    });

    function appliquerCode(brut, silencieux) {
      var code = (brut || "").trim().toUpperCase();
      if (!code) return;
      if (OFFRE.codes[code]) {
        etat.remise = OFFRE.codes[code];
        etat.code = code;
        el.codeInput.value = code;
        el.codeMsg.className = "code-promo__msg";
        el.codeMsg.textContent = "Code " + code + " appliqué : -" + Math.round(etat.remise * 100) + " %";
        toast("Code " + code + " appliqué", "-" + Math.round(etat.remise * 100) + " % sur toute ta commande");
      } else if (!silencieux) {
        el.codeMsg.className = "code-promo__msg ko";
        el.codeMsg.textContent = "Ce code n'existe pas ou a expiré.";
      }
      calculer();
    }
    document.querySelector("[data-code-appliquer]").addEventListener("click", function () { appliquerCode(el.codeInput.value); });
    el.codeInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); appliquerCode(el.codeInput.value); } });

    // Code transmis par la page de capture (vente.html?code=BIENVENUE15)
    var codeUrl = new URLSearchParams(location.search).get("code");
    appliquerCode(codeUrl, true);

    commande.addEventListener("submit", function (e) {
      e.preventDefault();
      var premierInvalide = null;
      commande.querySelectorAll("input[required], select[required]").forEach(function (c) {
        var bon = c.checkValidity() && c.value.trim() !== "";
        c.classList.toggle("erreur", !bon);
        if (!bon && !premierInvalide) premierInvalide = c;
      });
      if (premierInvalide) { premierInvalide.focus(); return; }

      /* DÉMO : ici, redirige vers ton paiement (Stripe Checkout, PayPal, Shopify, systeme.io).
         Les données de la commande sont dans etat + FormData(commande). */
      var prenom = commande.querySelector("[name=prenom]").value.trim();
      document.querySelector("[data-conf-prenom]").textContent = prenom;
      document.querySelector("[data-conf-total]").textContent = el.total.textContent;
      document.querySelector("[data-zone-commande]").hidden = true;
      var conf = document.querySelector("[data-confirmation]");
      conf.classList.add("active");
      conf.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" });
    });

    calculer();

    /* Barre d'achat mobile : visible après le héros, masquée sur l'offre */
    var barre = document.querySelector(".barre-achat");
    var heros = document.querySelector(".vsl");
    var offre = document.querySelector("#offre");
    if (barre && heros && offre && "IntersectionObserver" in window) {
      var vuHeros = true, vuOffre = false;
      var maj = function () { barre.classList.toggle("visible", !vuHeros && !vuOffre); };
      new IntersectionObserver(function (e) { vuHeros = e[0].isIntersecting; maj(); }).observe(heros);
      new IntersectionObserver(function (e) { vuOffre = e[0].isIntersecting; maj(); }, { rootMargin: "0px 0px -20% 0px" }).observe(offre);
    }
  }
})();
