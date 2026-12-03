/**
 * COIN-OUBLIE.JS
 * Le coin oublié : l'autre visage de la page d'erreur (404.html), pour qui est déjà passé par les pages cachées sur cet
 * appareil (marque de passage.js). 404.html n'écrit ce script que pour lui, dans son <head> ; les autres visiteurs ne
 * le téléchargent pas et gardent la surface.
 * - Ses fichiers (police PxPlus, polices.css, coin-oublie.css, mouvement.js) sont écrits à sa suite dans le <head> :
 *   la page ne s'affiche qu'une fois là, sans passer par la surface.
 * - Feuille du coin absente, ou construction impossible : la surface reste, jamais une page vide.
 * - Au milieu, le message et le lien de Youen, là dès l'arrivée ; autour, des câbles poussent comme des racines
 *   pendant sept secondes environ, puis s'arrêtent : des coins, de longues racines qui se ramifient vers le milieu et
 *   d'autres qui rampent le long des murs ; le long des murs, une croûte de racines courtes. Animations éteintes
 *   (mouvement.js : choix des pages perso, sinon réglage de l'appareil) : elles sont là d'un coup, immobiles ; éteintes
 *   en pleine pousse, elles s'arrêtent où elles en sont, et repartent de là si on les rallume.
 * - Elles remplissent la fenêtre, quelle que soit sa taille (refaites d'un coup quand elle change), et se détournent
 *   du message et du lien sans jamais passer dessous ; décor, cachées aux lecteurs d'écran.
 * - Chaque adresse introuvable a ses racines : le tirage part de l'adresse, la même adresse redonne les mêmes.
 * Dessin choisi par Youen le 3 décembre 2026 (« D2 » : les racines, un cran plus fourni).
 */
(() => {
    // Textes de Youen (coffre des textes, « Coin oublié (visage caché) »)
    const MESSAGE = '404 · Vide.';
    const LIEN = '‹ revenir sur tes pas';
    const TITRE = 'Youen | 404 · Vide.';
    // Sans page précédente sur le site, le lien mène à l'index des pages cachées
    const REPLI = '/perso.html';

    const FEUILLE = '/assets/css/coin-oublie.css';
    if (document.readyState !== 'loading') return; // écrit ailleurs que dans le <head> : la surface reste
    document.write(
        '<link rel="preload" href="/assets/fonts/PxPlus_IBM_VGA8.woff2" as="font" type="font/woff2" crossorigin>' +
        '<link rel="stylesheet" href="/assets/css/polices.css">' +
        `<link rel="stylesheet" href="${FEUILLE}">` +
        '<script src="/assets/js/mouvement.js"><\/script>'
    );

    // Onglet des pages cachées, posé tout de suite (le titre et l'icône se montrent avant la page) : titre, icônes,
    // couleur de la barre du navigateur ; la surface reprend les siens si le coin ne se construit pas
    const couleur = document.querySelector('meta[name="theme-color"]');
    const surface = {
        titre: document.title,
        icones: [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')],
        couleur: couleur?.content
    };
    const icones = [
        ['icon', '32x32', 'favicon-perso-32x32.png'],
        ['icon', '96x96', 'favicon-perso-96x96.png'],
        ['apple-touch-icon', '180x180', 'apple-touch-icon-perso.png']
    ].map(([rel, cote, fichier]) => {
        const icone = document.createElement('link');
        icone.rel = rel;
        if (rel === 'icon') icone.type = 'image/png';
        icone.sizes = cote;
        icone.href = `/assets/icons/${fichier}`;
        return icone;
    });
    function onglet(coin) {
        document.title = coin ? TITRE : surface.titre;
        for (const icone of coin ? surface.icones : icones) icone.remove();
        document.head.append(...(coin ? icones : surface.icones));
        couleur?.setAttribute('content', coin ? '#120900' : surface.couleur);
    }
    onglet(true);

    const LIGNE = 16; // hauteur d'une case de la grille, en px (coin-oublie.css, --coin-ligne)
    const DUREE = 7; // la pousse, en secondes
    const reduit = () => window.Mouvement?.reduit ?? matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Les signes « · » et « ‹ » se voient sans se lire : un lecteur d'écran dit « 404 Vide. », « revenir sur tes pas »
    const SIGNES = /([·‹] ?)/;
    function ecrire(element, texte) {
        for (const morceau of texte.split(SIGNES)) {
            if (!morceau) continue;
            if (SIGNES.test(morceau)) {
                const signe = document.createElement('span');
                signe.setAttribute('aria-hidden', 'true');
                signe.textContent = morceau;
                element.append(signe);
            } else {
                element.append(morceau);
            }
        }
    }

    // Page précédente si elle était sur le site, sinon le repli
    function retour() {
        try {
            const precedente = new URL(document.referrer);
            if (precedente.origin === location.origin && precedente.href !== location.href) return precedente.href;
        } catch {
            // Aucune page précédente (adresse tapée, favori)
        }
        return REPLI;
    }

    // Tirage pseudo-aléatoire à graine : FNV-1a pour la graine, mulberry32 pour la suite
    function tirage(texte) {
        let s = 2166136261;
        for (const c of texte) s = Math.imul(s ^ c.codePointAt(0), 16777619) >>> 0;
        return () => {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), s | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    let calque = null; // les racines
    let centre = null; // le message et le lien
    let taille = ''; // fenêtre des racines dessinées

    // La pousse en cours : les blocs qui se remplissent, le temps écoulé (en s ; il s'arrête quand les animations sont
    // éteintes), le temps écoulé à la dernière mise à jour montrée, la fin, l'heure de l'image précédente, l'image
    // demandée au navigateur
    const pousse = { blocs: [], ecoule: 0, montre: 0, fin: 0, precedent: null, image: 0 };
    const PAS = 0.05; // une mise à jour toutes les 50 ms : la pointe d'une racine avance d'un caractère environ

    // ===== La grille de la fenêtre, centrée (les deux bords coupent autant), et la zone libre du milieu =====
    function grille() {
        const W = document.documentElement.clientWidth;
        const H = document.documentElement.clientHeight;
        // Largeur d'un caractère, lue sur la police affichée (8 px avec PxPlus)
        const sonde = document.createElement('pre');
        sonde.className = 'coin__cable';
        sonde.textContent = '─'.repeat(100);
        calque.append(sonde);
        const cw = sonde.getBoundingClientRect().width / 100;
        sonde.remove();
        const C = Math.ceil(W / cw);
        const R = Math.ceil(H / LIGNE);
        const ox = (W - C * cw) / 2;
        const oy = (H - R * LIGNE) / 2;
        // Zone gardée libre : le message et le lien, plus deux caractères et une ligne de marge
        const boites = [...centre.children].map(e => e.getBoundingClientRect());
        const libre = {
            gauche: Math.min(...boites.map(b => b.left)) - 2 * cw,
            droite: Math.max(...boites.map(b => b.right)) + 2 * cw,
            haut: Math.min(...boites.map(b => b.top)) - LIGNE,
            bas: Math.max(...boites.map(b => b.bottom)) + LIGNE
        };
        const dansLibre = (x, y, marge = 0) =>
            x > libre.gauche - marge && x < libre.droite + marge && y > libre.haut - marge && y < libre.bas + marge;
        const caseLibre = (c, r) => {
            const x0 = ox + c * cw;
            const y0 = oy + r * LIGNE;
            return x0 < libre.droite && x0 + cw > libre.gauche && y0 < libre.bas && y0 + LIGNE > libre.haut;
        };
        return { W, H, cw, C, R, ox, oy, libre, dansLibre, caseLibre };
    }

    // Hauteur du trait dans la case de PxPlus (8 × 16), mesurée : ¯ à 1 px du haut, ─ à 7 px, _ à 13 px
    const NIVEAUX = [[1.5, '¯'], [7.5, '─'], [13.5, '_']];

    // ===== Une toile : des cases (colonne, rangée) et leur caractère ; posée en un bloc <pre> =====
    class Toile {
        constructor(g) {
            this.g = g;
            this.cases = new Map(); // case → [colonne, rangée, caractère, instant]
            // Chaque caractère posé, dans l'ordre du dessin : [instant, ordre, colonne, rangée, caractère]
            this.evenements = [];
        }

        // Une case, sauf hors de la fenêtre ou dans la zone libre ; t : l'instant où elle apparaît pendant la pousse ;
        // garder : ne remplace pas une case déjà prise
        poser(c, r, ch, t, garder = false) {
            const { C, R, caseLibre } = this.g;
            if (c < 0 || r < 0 || c >= C || r >= R || caseLibre(c, r)) return;
            const cle = `${c},${r}`;
            if (garder && this.cases.has(cle)) return;
            this.cases.set(cle, [c, r, ch, t]);
            this.evenements.push([t, this.evenements.length, c, r, ch]);
        }

        // Un trait qui suit des points (en px) : un caractère par case, choisi selon la pente et la hauteur du trait ;
        // temps(i) : l'instant où la pointe passe au point i
        tracer(points, temps) {
            const { cw, ox, oy } = this.g;
            const choisis = new Map();
            let mode = '';
            let segment = 0;
            for (let i = 0; i < points.length; i++) {
                const [x, y] = points[i];
                const [xa, ya] = points[Math.max(0, i - 1)];
                const [xb, yb] = points[Math.min(points.length - 1, i + 1)];
                const dx = xb - xa;
                const dy = yb - ya;
                if (!dx && !dy) continue;
                const c = Math.floor((x - ox) / cw);
                const r = Math.floor((y - oy) / LIGNE);
                // Couché : une case par colonne ; debout : une case par rangée
                const couche = Math.abs(dx / cw) >= Math.abs(dy / LIGNE);
                const nouveau = couche ? 'c' : 'r';
                if (nouveau !== mode) {
                    mode = nouveau;
                    segment++;
                }
                const cle = `${segment}:${couche ? c : r}`;
                const ecart = couche ? Math.abs(x - (ox + (c + 0.5) * cw)) : Math.abs(y - (oy + (r + 0.5) * LIGNE));
                const avant = choisis.get(cle);
                if (!avant || ecart < avant.ecart) choisis.set(cle, { i, y, dx, dy, c, r, ecart });
            }
            for (const { i, y, dx, dy, c, r } of choisis.values()) {
                const angle = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
                if (angle < 52) {
                    // Couché : le trait le plus proche parmi les trois hauteurs de PxPlus, dans cette rangée ou la
                    // voisine
                    let meilleur = null;
                    for (let k = r - 1; k <= r + 1; k++) {
                        for (const [decalage, ch] of NIVEAUX) {
                            const ecart = Math.abs(y - (oy + k * LIGNE + decalage));
                            if (!meilleur || ecart < meilleur.ecart) meilleur = { k, ch, ecart };
                        }
                    }
                    this.poser(c, meilleur.k, meilleur.ch, temps(i));
                } else if (angle < 76) {
                    this.poser(c, r, dx * dy > 0 ? '\\' : '/', temps(i));
                } else {
                    this.poser(c, r, '│', temps(i));
                }
            }
        }

        get vide() {
            return this.cases.size === 0;
        }

        // Le bloc : lignes de caractères, position en px dans la fenêtre, première case, taille en cases
        bloc() {
            const cases = [...this.cases.values()];
            const c0 = Math.min(...cases.map(k => k[0]));
            const c1 = Math.max(...cases.map(k => k[0]));
            const r0 = Math.min(...cases.map(k => k[1]));
            const r1 = Math.max(...cases.map(k => k[1]));
            const lignes = Array.from({ length: r1 - r0 + 1 }, () => Array(c1 - c0 + 1).fill(' '));
            for (const [c, r, ch] of cases) lignes[r - r0][c - c0] = ch;
            return {
                texte: ecrireLignes(lignes),
                x: this.g.ox + c0 * this.g.cw,
                y: this.g.oy + r0 * LIGNE,
                c0, r0,
                colonnes: c1 - c0 + 1,
                rangees: r1 - r0 + 1
            };
        }
    }

    const ecrireLignes = lignes => lignes.map(l => l.join('').trimEnd()).join('\n');

    // Pose une toile dans le calque : entière, ou vide si elle doit pousser (ses caractères viendront à leur instant)
    function afficher(toile, teinte, anime) {
        const b = toile.bloc();
        const pre = document.createElement('pre');
        pre.className = `coin__cable coin__cable--${teinte}`;
        pre.style.left = `${b.x}px`;
        pre.style.top = `${b.y}px`;
        calque.append(pre);
        if (!anime) {
            pre.textContent = b.texte;
            return;
        }
        const evenements = toile.evenements.sort((e, f) => e[0] - f[0] || e[1] - f[1]);
        pousse.blocs.push({
            pre, b, evenements,
            suivant: 0, // premier événement pas encore montré
            lignes: Array.from({ length: b.rangees }, () => Array(b.colonnes).fill(' ')),
            ordres: new Int32Array(b.rangees * b.colonnes).fill(-1) // ordre du caractère montré sur chaque case
        });
        pousse.fin = Math.max(pousse.fin, evenements[evenements.length - 1][0]);
    }

    // Montre tout ce qui a poussé jusqu'à l'instant t ; sur une case, le caractère posé le plus tard dans l'ordre du
    // dessin l'emporte, pour finir exactement sur le dessin entier
    function montrer(t) {
        for (const bloc of pousse.blocs) {
            const { evenements, lignes, ordres, b } = bloc;
            let change = false;
            while (bloc.suivant < evenements.length && evenements[bloc.suivant][0] <= t) {
                const [, ordre, c, r, ch] = evenements[bloc.suivant++];
                const k = (r - b.r0) * b.colonnes + (c - b.c0);
                if (ordre < ordres[k]) continue;
                ordres[k] = ordre;
                lignes[r - b.r0][c - b.c0] = ch;
                change = true;
            }
            if (change) bloc.pre.textContent = ecrireLignes(lignes);
        }
    }

    // Une image sur deux ou trois, au rythme de PAS ; le temps écoulé ne compte pas les absences (onglet caché)
    function avancer(maintenant) {
        pousse.image = 0;
        if (pousse.precedent !== null) pousse.ecoule += Math.min(maintenant - pousse.precedent, 100) / 1000;
        pousse.precedent = maintenant;
        if (pousse.ecoule >= pousse.montre + PAS || pousse.ecoule >= pousse.fin) {
            pousse.montre = pousse.ecoule;
            montrer(pousse.ecoule);
        }
        if (pousse.ecoule < pousse.fin) pousse.image = requestAnimationFrame(avancer);
    }

    function lancer() {
        if (pousse.image || pousse.ecoule >= pousse.fin) return;
        pousse.precedent = null;
        pousse.image = requestAnimationFrame(avancer);
    }

    function arreter() {
        cancelAnimationFrame(pousse.image);
        pousse.image = 0;
    }

    // ===== Les racines =====
    // hasard : le dessin, rythme : la pousse (deux tirages à part : changer la pousse ne change pas le dessin)
    function racines(g, hasard, rythme, anime) {
        const { W, H, cw, libre, dansLibre } = g;
        const entre = (a, b) => a + (b - a) * hasard();
        const echelle = Math.min(W, H) / 900;
        const cx = (libre.gauche + libre.droite) / 2;
        const cy = (libre.haut + libre.bas) / 2;

        // Les foyers : les quatre coins, puis une croûte le long des murs, un foyer tous les 380 px environ, un peu
        // décalé, dont les racines courtes entrent droit dans la pièce (normale : leur direction)
        const foyers = [
            { x: 0, y: H, debut: entre(0.3, 1) }, { x: W, y: H, debut: entre(0.1, 0.6) },
            { x: 0, y: 0, debut: entre(0.1, 0.6) }, { x: W, y: 0, debut: entre(0.3, 1) }
        ];
        for (const [long, point] of [
            [W, t => ({ x: t, y: 0, normale: Math.PI / 2 })], [W, t => ({ x: t, y: H, normale: -Math.PI / 2 })],
            [H, t => ({ x: 0, y: t, normale: 0 })], [H, t => ({ x: W, y: t, normale: Math.PI })]
        ]) {
            const n = Math.max(1, Math.round(long / 380) - 1);
            for (let i = 1; i <= n; i++) {
                foyers.push({ ...point(long * (i + entre(-0.3, 0.3)) / (n + 1)), debut: entre(0.8, 3) });
            }
        }

        // La pousse : les coins s'éveillent l'un après l'autre, dans un ordre tiré au sort, et chaque foyer a son
        // allure (en px par seconde : une part de la diagonale de la fenêtre, pour le même rythme sur tout écran)
        const tours = [0, 0.35, 0.8, 1.3];
        for (let i = tours.length - 1; i > 0; i--) {
            const j = Math.floor(rythme() * (i + 1));
            [tours[i], tours[j]] = [tours[j], tours[i]];
        }
        const diagonale = Math.hypot(W, H);

        // Les instants ci-dessous comptent en secondes depuis le départ du foyer
        for (const [k, foyer] of foyers.entries()) {
            const toile = new Toile(g);
            const coin = foyer.normale === undefined;
            const vers = coin ? Math.atan2(cy - foyer.y, cx - foyer.x) : foyer.normale;
            // Un coin part à son tour (à quelques dixièmes de seconde près) ; la croûte, plus tard
            const depart = coin ? 0.3 * foyer.debut + tours[k] : foyer.debut;
            const allure = diagonale * (0.75 + 0.6 * rythme());

            // L'amas : une poussière qui s'épaissit vers le foyer, d'où partent les racines ; sur la croûte, étirée le
            // long du mur ; elle se dépose grain par grain, plutôt près du foyer d'abord, tout au long de la pousse
            const rayon = (coin ? entre(40, 70) * 1.15 : entre(22, 38)) * Math.max(0.6, echelle);
            const etirement = coin ? [1.6, 1] : foyer.y === 0 || foyer.y === H ? [3, 0.8] : [1.4, 1.8];
            for (let y = foyer.y - rayon * etirement[1]; y <= foyer.y + rayon * etirement[1]; y += LIGNE) {
                for (let x = foyer.x - rayon * etirement[0]; x <= foyer.x + rayon * etirement[0]; x += cw) {
                    const d = Math.hypot((x - foyer.x) / etirement[0], (y - foyer.y) / etirement[1]) / rayon;
                    if (d > 1 - 0.35 * hasard() || hasard() < 0.25 + 0.45 * d) continue;
                    toile.poser(Math.floor((x - g.ox) / cw), Math.floor((y - g.oy) / LIGNE), d < 0.35 ? '▒' : '░',
                        0.4 * d + 1.8 * rythme());
                }
            }

            // Les racines : des coins, longues, vers le milieu ; de la croûte, courtes, droit devant elles (seule la
            // première est épaisse). Chacune part à son heure et pousse à sa vitesse (en px par seconde) ; la première
            // d'un coin part aussitôt, plus vite que les autres
            const pousses = [];
            const nRacines = Math.round(coin ? entre(4, 6) + 1 : entre(3, 5));
            const portee = diagonale * (coin ? entre(0.32, 0.46) : entre(0.07, 0.15));
            for (let i = 0; i < nRacines; i++) {
                const ecartement = coin ? 0.75 : 0.9;
                const premiere = coin && i === 0;
                pousses.push({
                    x: foyer.x, y: foyer.y, cap: vers + (hasard() - 0.5) * 2 * ecartement,
                    reste: portee * entre(0.6, 1), epais: coin || i === 0, profondeur: 0, bruit: 0.28,
                    depart: premiere ? 0.05 * rythme() : 0.1 + 0.2 * i + 0.5 * rythme(),
                    vitesse: allure * (coin ? (0.12 + 0.14 * rythme()) * (premiere ? 1.5 : 1) : 0.03 + 0.03 * rythme())
                });
            }
            // Des coins, une racine qui rampe le long de chacun des deux murs, peu sinueuse
            if (coin) {
                const versX = foyer.x === 0 ? 0 : Math.PI;
                const versY = foyer.y === 0 ? Math.PI / 2 : -Math.PI / 2;
                for (const [cap, long, travers] of [[versX, W, 'y'], [versY, H, 'x']]) {
                    const recul = entre(0.5, 2) * (travers === 'y' ? LIGNE : cw * 2);
                    const x = travers === 'x' ? Math.abs(foyer.x - recul) : foyer.x;
                    const y = travers === 'y' ? Math.abs(foyer.y - recul) : foyer.y;
                    pousses.push({
                        x, y, cap, reste: long * entre(0.3, 0.55), epais: true, profondeur: 2, bruit: 0.1,
                        depart: 0.2 + 1.2 * rythme(), vitesse: allure * (0.08 + 0.08 * rythme())
                    });
                }
            }
            while (pousses.length) {
                const p = pousses.pop();
                const visee = p.cap;
                const points = [[p.x, p.y]];
                let { x, y, cap, reste } = p;
                const longueur = reste;
                while (reste > 0) {
                    cap += (hasard() - 0.5) * p.bruit + 0.05 * (visee - cap);
                    let nx = x + Math.cos(cap) * 5;
                    let ny = y + Math.sin(cap) * 5;
                    // Devant le message : la racine se détourne, ou s'arrête
                    let detours = 0;
                    while (dansLibre(nx + Math.cos(cap) * 18, ny + Math.sin(cap) * 18, 10) && detours < 4) {
                        const sens = Math.sign((x - cx) * Math.sin(cap) - (y - cy) * Math.cos(cap)) || 1;
                        cap += sens * 0.55;
                        nx = x + Math.cos(cap) * 5;
                        ny = y + Math.sin(cap) * 5;
                        detours++;
                    }
                    if (detours === 4 || nx < -2 * cw || ny < -LIGNE || nx > W + 2 * cw || ny > H + LIGNE) break;
                    x = nx;
                    y = ny;
                    reste -= 5;
                    points.push([x, y]);
                    // Une ramification de temps en temps, plus courte que ce qui reste à la racine ; elle partira
                    // quand la pointe de sa mère passera ici
                    if (p.profondeur < 3 && hasard() < (0.03 + 0.01 * p.profondeur) * 1.25) {
                        pousses.push({
                            x, y, cap: cap + (hasard() < 0.5 ? -1 : 1) * entre(0.4, 1), reste: reste * entre(0.35, 0.7),
                            epais: false, profondeur: p.profondeur + 1, bruit: 0.28, mere: p, depuis: points.length - 1
                        });
                    }
                }
                if (points.length < 2) continue;
                if (p.mere) {
                    p.depart = p.mere.temps(p.depuis) + 0.05 + 0.35 * rythme();
                    p.vitesse = p.mere.vitesse * (0.55 + 0.35 * rythme());
                }
                // La pointe ralentit en s'éloignant de sa base
                const duree = (points.length - 1) * 5 / p.vitesse;
                p.temps = i => p.depart + duree * (i / (points.length - 1)) ** 1.25;
                toile.tracer(points, p.temps);
                // Le début des racines épaisses, doublé (║ et ═) un peu après le passage de la pointe : la racine
                // s'épaissit
                if (p.epais) {
                    const double = new Toile(g);
                    double.tracer(points.slice(0, Math.max(2, Math.round(points.length * 0.45))), p.temps);
                    const retard = 0.4 + 0.6 * rythme();
                    for (const [c, r, ch, t] of double.cases.values()) {
                        toile.poser(c, r, ch === '│' ? '║' : ch === '─' ? '═' : ch, t + retard);
                    }
                }
                // Au bout, un poil : la racine s'effiloche
                if (longueur > 30) {
                    const [ex, ey] = points[points.length - 1];
                    const c = Math.floor((ex + Math.cos(cap) * cw - g.ox) / cw);
                    const r = Math.floor((ey + Math.sin(cap) * LIGNE - g.oy) / LIGNE);
                    toile.poser(c, r, Math.sin(cap) > 0.3 ? ',' : Math.sin(cap) < -0.3 ? '`' : '·',
                        p.temps(points.length - 1) + 0.15, true);
                }
            }

            if (toile.vide) continue;
            // Le foyer pousse 4,4 à 6 secondes au plus après son départ (7 secondes au plus depuis l'ouverture) : s'il
            // lui en faut davantage, toute sa pousse accélère d'autant
            const fin = Math.min(DUREE, depart + entre(4.4, 6));
            const teinte = coin ? 'moyen' : ['clair', 'moyen', 'sombre'][Math.floor(hasard() * 3)];
            const dernier = toile.evenements.reduce((m, e) => Math.max(m, e[0]), 0);
            const acceleration = Math.min(1, (fin - depart) / dernier);
            for (const e of toile.evenements) e[0] = depart + e[0] * acceleration;
            afficher(toile, teinte, anime);
        }
    }

    function dessiner(anime) {
        arreter();
        Object.assign(pousse, { blocs: [], ecoule: 0, montre: 0, fin: 0, precedent: null });
        calque.replaceChildren();
        const g = grille();
        taille = `${g.W}×${g.H}`;
        racines(g, tirage(location.pathname), tirage(`pousse ${location.pathname}`), anime);
        if (anime) lancer();
    }

    // Animations éteintes en pleine pousse : les racines s'arrêtent sur place ; rallumées, elles repartent de là
    document.addEventListener('mouvementchange', () => {
        if (reduit()) arreter();
        else lancer();
    });

    function construire() {
        if (getComputedStyle(document.documentElement).getPropertyValue('--coin-oublie').trim() !== '1') {
            onglet(false);
            return;
        }
        const feuille = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname === FEUILLE);
        const coin = document.createElement('main');
        try {
            coin.className = 'coin coin--attente';
            calque = document.createElement('div');
            calque.className = 'coin__cables';
            calque.setAttribute('aria-hidden', 'true');
            centre = document.createElement('div');
            centre.className = 'coin__centre';
            const message = document.createElement('h1');
            message.className = 'coin__message';
            ecrire(message, MESSAGE);
            const lien = document.createElement('a');
            lien.className = 'coin__retour';
            lien.href = retour();
            ecrire(lien, LIEN);
            centre.append(message, lien);
            coin.append(calque, centre);
            document.querySelector('.surface').replaceWith(coin);
        } catch (erreur) {
            // Construction impossible : la surface revient
            if (feuille) feuille.disabled = true;
            onglet(false);
            throw erreur;
        }

        // La police arrivée (ou 3 s passées, comme font-display: block), le coin se montre, les racines avec lui
        const police = document.fonts.load(`16px ${getComputedStyle(document.body).fontFamily}`);
        const patience = new Promise(fin => setTimeout(fin, 3000));
        Promise.race([police, patience]).catch(() => { }).finally(() => {
            coin.classList.remove('coin--attente');
            dessiner(!reduit());
            let delai = 0;
            addEventListener('resize', () => {
                clearTimeout(delai);
                delai = setTimeout(() => {
                    const W = document.documentElement.clientWidth;
                    const H = document.documentElement.clientHeight;
                    if (`${W}×${H}` !== taille) dessiner(false);
                }, 150);
            });
        });
    }

    document.addEventListener('DOMContentLoaded', construire);
})();
