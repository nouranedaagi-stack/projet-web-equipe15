
// FONCTIONS GENERALES

function nettoyer(texte) {
    var debut = 0;
    var fin = texte.length;

    while (debut < fin && texte.charAt(debut) === " ") {
        debut++;
    }

    while (fin > debut && texte.charAt(fin - 1) === " ") {
        fin--;
    }

    return texte.substring(debut, fin);
}

function ajouterClasse(element, classe) {
    if ((" " + element.className + " ").indexOf(" " + classe + " ") === -1) {
        element.className += " " + classe;
    }
}

function supprimerClasse(element, classe) {
    var texte = " " + element.className + " ";
    var position = texte.indexOf(" " + classe + " ");

    if (position !== -1) {
        texte = texte.substring(0, position) +
                texte.substring(position + classe.length + 2);
    }

    element.className = nettoyer(texte);
}

function basculerClasse(element, classe) {
    if ((" " + element.className + " ").indexOf(" " + classe + " ") !== -1) {
        supprimerClasse(element, classe);
    } else {
        ajouterClasse(element, classe);
    }
}

function chercherParent(element, classe) {
    while (element && (" " + element.className + " ").indexOf(" " + classe + " ") === -1) {
        element = element.parentNode;
    }
    return element;
}

function formaterNombre(nombre) {
    var resultat = Math.round(nombre * 100) / 100;
    var texte = String(resultat);

    if (texte.indexOf(".") === -1) {
        texte += ".00";
    } else if (texte.length - texte.indexOf(".") === 2) {
        texte += "0";
    }

    return texte;
}

// 1. AUTHENTIFICATION

var user = null;

if (localStorage.getItem("fb_user")) {
    user = JSON.parse(localStorage.getItem("fb_user"));
}

if (localStorage.getItem("theme") === "light") {
    ajouterClasse(document.body, "light-mode");
}

document.getElementById("btn-theme").onclick = function() {
    basculerClasse(document.body, "light-mode");

    if ((" " + document.body.className + " ").indexOf(" light-mode ") !== -1) {
        localStorage.setItem("theme", "light");
    } else {
        localStorage.setItem("theme", "dark");
    }
};

if (user) {
    ajouterClasse(document.getElementById("auth-gate"), "cache");

    document.getElementById("btn-auth").innerHTML =
        "👤 " + user.nom + " (" + (user.pts || 0) + " pts)";
}

document.getElementById("form-auth").onsubmit = function() {
    var nom = nettoyer(document.getElementById("auth-nom").value);
    var pass = document.getElementById("auth-pass").value;
    var alerg = document.getElementById("auth-alerg").value;
    var err = document.getElementById("auth-err");

    var nomValide = true;
    var i;

    if (nom.length < 3 || nom.length > 25) {
        nomValide = false;
    }

    for (i = 0; i < nom.length; i++) {
        var code = nom.charCodeAt(i);

        if (!((code >= 65 && code <= 90) ||
              (code >= 97 && code <= 122) ||
              (code >= 192 && code <= 255) ||
              code === 32 || code === 45)) {
            nomValide = false;
        }
    }

    if (!nomValide) {
        err.innerHTML = "❌ Nom invalide : lettres uniquement (3 à 25 caractères).";
        return false;
    }

    var lettre = false;
    var chiffre = false;
    var symbole = false;

    for (i = 0; i < pass.length; i++) {
        var c = pass.charAt(i);
        var n = pass.charCodeAt(i);

        if ((n >= 65 && n <= 90) || (n >= 97 && n <= 122)) {
            lettre = true;
        }

        if (n >= 48 && n <= 57) {
            chiffre = true;
        }

        if ("@$!%*#?&._-".indexOf(c) !== -1) {
            symbole = true;
        }
    }

    if (pass.length < 6 || !lettre || !chiffre || !symbole) {
        err.innerHTML = "❌ Mot de passe faible : min 6 caractères avec lettre, chiffre et symbole.";
        return false;
    }

    user = {
        nom: nom,
        alerg: alerg,
        pts: 10
    };

    localStorage.setItem("fb_user", JSON.stringify(user));

    ajouterClasse(document.getElementById("auth-gate"), "cache");

    document.getElementById("btn-auth").innerHTML =
        "👤 " + nom + " (10 pts)";

    return false;
};

document.getElementById("btn-auth").onclick = function() {
    localStorage.removeItem("fb_user");
    location.reload();
};

document.getElementById("btn-burger").onclick = function() {
    basculerClasse(document.getElementById("main-nav"), "ouvert");
};

window.onscroll = function() {
    if (window.scrollY > 180) {
        document.getElementById("btn-top").style.display = "block";
    } else {
        document.getElementById("btn-top").style.display = "none";
    }
};

// 2. RECHERCHE ET FILTRE

var catActuelle = "tous";

function filtrer(cat, btn) {

    if (cat) {
        catActuelle = cat;

        var boutons = document.querySelectorAll(".btn-filtre");

        for (var i = 0; i < boutons.length; i++) {
            supprimerClasse(boutons[i], "actif");
        }

        ajouterClasse(btn, "actif");
    }

    var q = document.getElementById("search-bar").value.toUpperCase();
    var cartes = document.querySelectorAll(".carte-split");

    for (var j = 0; j < cartes.length; j++) {
        var okCat = catActuelle === "tous" ||
                    cartes[j].getAttribute("data-cat") === catActuelle;

        var contenu = cartes[j].innerHTML.toUpperCase();

        if (okCat && contenu.indexOf(q) !== -1) {
            cartes[j].style.display = "grid";
        } else {
            cartes[j].style.display = "none";
        }
    }
}

// 3. SONDAGE

function voterSondage(btn, delta) {

    var box = chercherParent(btn, "sondage-box");
    var span = box.querySelector(".pct-val");
    var bar = box.querySelector(".sondage-fill");

    var pct = parseInt(span.innerHTML) + delta;

    if (pct > 100) {
        pct = 100;
    }

    if (pct < 5) {
        pct = 5;
    }

    span.innerHTML = pct + "%";
    bar.style.width = pct + "%";
}

// 4. PANIER

var panier = [];

if (localStorage.getItem("panier_fb")) {
    panier = JSON.parse(localStorage.getItem("panier_fb"));
}

var remise = 0;

function appliquerPromo() {

    var code = nettoyer(document.getElementById("inp-promo").value).toUpperCase();

    if (code === "BLOOM10") {
        remise = 0.10;
        alert("🎉 Code BLOOM10 appliqué (-10%) !");
    } else {
        remise = 0;
        alert("❌ Code invalide (Essayez : BLOOM10)");
    }

    majPanier();
}

function majPanier() {

    localStorage.setItem("panier_fb", JSON.stringify(panier));

    var nb = 0;
    var sousTotal = 0;
    var kcalTotal = 0;

    var liste = document.getElementById("liste-panier");

    if (liste) {
        liste.innerHTML = "";
    }

    for (var i = 0; i < panier.length; i++) {

        var p = panier[i];

        nb += p.qte;
        sousTotal += p.prix * p.qte;
        kcalTotal += p.kcal * p.qte;

        if (liste) {
            liste.innerHTML +=
                '<div class="article-panier">' +
                '<span><strong>' + p.nom + '</strong> (' + p.opt + ')<br>' +
                p.kcal + ' kcal · ' + formaterNombre(p.prix) +
                ' DT × ' + p.qte + '</span>' +
                '<div>' +
                '<button class="btn-mini" onclick="changerQte(' + i + ',-1)">-</button> ' +
                '<button class="btn-mini" onclick="changerQte(' + i + ',1)">+</button>' +
                '</div></div>';
        }
    }

    var total = sousTotal * (1 - remise);

    document.getElementById("nb-panier").innerHTML = nb;

    document.getElementById("cout-header").innerHTML =
        formaterNombre(total) + " DT";

    document.getElementById("total-panier").innerHTML =
        formaterNombre(total) + " DT";

    document.getElementById("total-kcal").innerHTML =
        kcalTotal + " kcal";

    var pourcentage = (total / 30) * 100;

    if (pourcentage > 100) {
        pourcentage = 100;
    }

    document.getElementById("barre-niveau").style.width =
        pourcentage + "%";

    if (total >= 30) {
        document.getElementById("txt-niveau").innerHTML =
            "🎉 Livraison Gratuite débloquée !";
    } else {
        document.getElementById("txt-niveau").innerHTML =
            "Plus que " + formaterNombre(30 - total) +
            " DT pour la livraison gratuite";
    }
}

function ajouterPanier(btn, nom, prixBase, kcalBase, alergProduit) {

    var select = document.getElementById("select-allergie");
    var alergChoisi = "aucune";

    if (select.value !== "aucune") {
        alergChoisi = select.value;
    } else if (user) {
        alergChoisi = user.alerg;
    }

    if (alergChoisi !== "aucune" &&
        alergProduit.indexOf(alergChoisi) !== -1) {

        alert("⛔ ALERTE ALLERGIE : Ce produit contient (" + alergChoisi + ").");
        return;
    }

    var card = chercherParent(btn, "carte-body");

    var taille = card.querySelector(".opt-taille").value;
    var sucre = card.querySelector(".opt-sucre").value;

    var bonus = 0;

    if (taille === "Grand (L)") {
        bonus = 2.0;
    }

    var prix = prixBase + bonus;
    var kcal = kcalBase;

    if (taille === "Grand (L)") {
        kcal += 60;
    }

    var opt = taille + ", " + sucre;
    var position = -1;

    for (var i = 0; i < panier.length; i++) {
        if (panier[i].nom === nom && panier[i].opt === opt) {
            position = i;
        }
    }

    if (position !== -1) {
        panier[position].qte++;
    } else {
        panier.push({
            nom: nom,
            opt: opt,
            prix: prix,
            kcal: kcal,
            qte: 1
        });
    }

    majPanier();
}

function changerQte(i, d) {

    if (i < 0 || i >= panier.length) {
        return;
    }

    panier[i].qte += d;

    if (panier[i].qte <= 0) {
        panier.splice(i, 1);
    }

    majPanier();
}

document.getElementById("btn-panier").onclick = function() {
    ajouterClasse(document.getElementById("drawer"), "ouvert");
};

document.getElementById("fermer-panier").onclick = function() {
    supprimerClasse(document.getElementById("drawer"), "ouvert");
};

document.getElementById("btn-valider").onclick = function() {

    if (panier.length === 0) {
        alert("Panier vide !");
        return;
    }

    if (!user) {
        alert("Veuillez vous connecter avant de valider la commande.");
        return;
    }

    var points = 0;

    for (var i = 0; i < panier.length; i++) {
        points += panier[i].qte * 5;
    }

    user.pts = (user.pts || 10) + points;

    localStorage.setItem("fb_user", JSON.stringify(user));

    document.getElementById("btn-auth").innerHTML =
        "👤 " + user.nom + " (" + user.pts + " pts)";

    panier = [];
    remise = 0;

    majPanier();

    alert("✅ Merci " + user.nom +
          " ! Commande validée (+" + points + " pts).");
};

majPanier();

// 5. CHATBOT

document.getElementById("btn-chat").onclick = function() {
    basculerClasse(document.getElementById("chat-box"), "ouvert");
};

document.getElementById("form-chat").onsubmit = function() {

    var inp = document.getElementById("inp-chat");
    var box = document.getElementById("chat-msgs");

    var q = nettoyer(inp.value).toUpperCase();

    if (q === "") {
        return false;
    }

    var messageUser = document.createElement("div");
    messageUser.className = "msg-u";
    messageUser.appendChild(document.createTextNode(inp.value));
    box.appendChild(messageUser);

    var r = "Utilisez le code promo BLOOM10 (-10%) dans le panier ou gagnez des points fidélité !";

    if (q.indexOf("PROMO") !== -1 || q.indexOf("CODE") !== -1) {

        r = "Tapez BLOOM10 dans le panier pour obtenir 10% de réduction immédiate !";

    } else if (q.indexOf("CALORIE") !== -1 || q.indexOf("SPORT") !== -1) {

        r = "Chaque jus affiche ses kcal et votre panier calcule votre total sportif.";
    }

    var messageBot = document.createElement("div");
    messageBot.className = "msg-b";
    messageBot.appendChild(document.createTextNode(r));
    box.appendChild(messageBot);

    box.scrollTop = box.scrollHeight;

    inp.value = "";

    return false;
};

// 6. FORMULAIRE CONTACT

var form = document.getElementById("formContact");

if (form) {

    form.onsubmit = function() {

        var nom = nettoyer(document.getElementById("nom").value);
        var email = nettoyer(document.getElementById("email").value);
        var tel = nettoyer(document.getElementById("tel").value);
        var msg = nettoyer(document.getElementById("msg").value);

        var nomValide = true;

        if (nom.length < 3) {
            nomValide = false;
        }

        for (var i = 0; i < nom.length; i++) {

            var code = nom.charCodeAt(i);

            if (!((code >= 65 && code <= 90) ||
                  (code >= 97 && code <= 122) ||
                  (code >= 192 && code <= 255) ||
                  code === 32 || code === 45)) {

                nomValide = false;
            }
        }

        var telephoneValide = tel.length === 8;

        for (var j = 0; j < tel.length; j++) {
            if (tel.charAt(j) < "0" || tel.charAt(j) > "9") {
                telephoneValide = false;
            }
        }

        if (!nomValide || email.indexOf("@") === -1 ||
            !telephoneValide || msg.length < 10) {

            alert("Vérifiez les champs (Nom sans chiffres, email valide, 8 chiffres) !");
            return false;
        }

        var tableau = document.getElementById("tableResultats");
        var tbody = tableau.querySelector("tbody");

        var ligne = document.createElement("tr");

        var valeurs = [nom, email, tel, msg];

        for (var k = 0; k < valeurs.length; k++) {
            var cellule = document.createElement("td");
            cellule.appendChild(document.createTextNode(valeurs[k]));
            ligne.appendChild(cellule);
        }

        var celluleAction = document.createElement("td");
        var boutonSupprimer = document.createElement("button");
        boutonSupprimer.className = "btn-mini";
        boutonSupprimer.type = "button";
        boutonSupprimer.appendChild(document.createTextNode("✕"));
        boutonSupprimer.onclick = function() {
            supprimerLigne(this);
        };
        celluleAction.appendChild(boutonSupprimer);
        ligne.appendChild(celluleAction);

        tbody.appendChild(ligne);

        form.reset();

        return false;
    };
}

function supprimerLigne(btn) {

    var ligne = btn.parentNode.parentNode;
    var parent = ligne.parentNode;

    parent.removeChild(ligne);
}