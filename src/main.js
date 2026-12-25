// ploxi0n — le démarrage : boxion_local d'abord, puis le shim jOS (avant tout ploxion), puis le routeur.
// L'accueil = les ploxions intégrés (banc, marketplace, mon xer en ligne) + ceux que la personne a installés (marketplace).
import { ouvrirBoxionLocal } from './boxion-local/index.js';
import { installerShim } from './shim/jos.js';
import { creerRouteur } from './app/routeur.js';
import { enregistrerBanc } from './banc/banc.js';
import { enregistrerTrackpad } from './banc/trackpad.js';
import { enregistrerBancAnim } from './lot/banc-anim.js';   // 🎞 (0.99.51) le banc des animations (jOSSwipe)
import { creerVerrou } from './natif/verrou.js';
import { creerDepot, creerHttp, SOURCE } from './marketplace/depot.js';
import { enregistrerMarketplace } from './marketplace/marketplace.js';
import { enregistrerXerEnLigne } from './app/xer-en-ligne.js';
import { brancherLiens } from './natif/liens.js';
import { creerRaccourcis, glyphePng } from './natif/raccourcis.js';
import { creerActivites } from './natif/activites.js';
import { creerWidgetsPloxions, XERS_WIDGET } from './natif/widgets-ploxions.js';
import { creerCoffre } from './natif/coffre.js';
import { zonesVeille } from './bions/zones-veille.js';
import { creerPredicteur } from './bions/prediction.js';
import { creerCommandes, creerPalette } from './app/commandes.js';
import { creerXerminal } from './app/xerminal.js';
import { creerCorps, creerThemeVivant } from './app/septax-corps.js';   // ◌ ✦ (0.99.73) le corps, le thème vivant
import { fusionnerParId, COLLECTIONS } from './bions/boxion-maille.js';   // ⬡ (0.99.75) le boxion sans serveur   // ◌ ✦ (0.99.73) le corps, le thème vivant   // / (0.99.73) la ligne de commande du xerboxion   // ◌ (0.99.73) le septax : prédire, ne remonter que la surprise
/** un son déjà sur ce téléphone (Hors ligne, ou le bouton ⇣ de Musique) → l'adresse à jouer, tout de suite ; sinon null */
const sonLocal = (chemin) => (sonsRef && sonsRef.adresse(chemin)) || (horsLigneRef && horsLigneRef.local(chemin)) || null;
let mediaSigne = async () => null;   // (0.99.73) posé au démarrage (le relais HTTP)
let horsLigneRef = null, sonsRef = null;
let xionRef = null;   // ⌁ (0.99.105) le VPN du xion : sa clé part avec le battement de l'appareil xb
let motsRef = null;   // ◇ (0.99.95) les mots devenus ploxions   // ⇩ (0.99.95) la musique gardée sur le téléphone : media(chemin) la demande d'abord
const septaxZone = (z) => { const S = window.ploxi0n && window.ploxi0n.septax; if (S) S.etat.zone = z; };
const septaxAct = (a) => { const S = window.ploxi0n && window.ploxi0n.septax; if (S) S.etat.activite = a; };   // 🗺 (0.99.59) la mini-carte du widget mappion
import { creerPush, SUJETS as SUJETS_PUSH } from './natif/push.js';
import { creerCompte } from './natif/compte.js';
import { creerEcranAccueil, specPerso } from './natif/ecran-accueil.js';
import { creerNotifs } from './natif/notifs.js';
import { creerHud } from './app/hud.js';
import { enregistrerReglages } from './app/reglages.js';
import { creerPrefs, PREFS_DEFAUT } from './app/prefs.js';
import { installerJosNatif } from './natif/jos-natif.js';
import { brancherMajAndroid } from './app/maj-android.js';   // ⬆ (28.11) la mise à jour de l'app depuis l'app, sur Android
import { brancherPlugions } from './natif/plugions.js';
import { installerLecteur } from './natif/lecteur.js';
import { creerHaptique } from './natif/haptique.js';
import { installerImages } from './natif/images.js';
import { installerClavierIos, barreClavier, comprendre } from './natif/clavier-ios.js';
import { accesConnu, creerAcces } from './natif/acces-labo.js';   // ⬡ (2.3.0) le labo est sur invitation
import { creerLabos, LABOS, PUBLICS } from './natif/labos.js';   // ⬡ (2.2.1) le labo qui tombe, un autre prend le relais
import { creerMur } from './natif/mur-labo.js';   // ⬡ (2.0.4) rien de personnel ne part au labo
import { creerServir, venirDUnTelephone } from './natif/servir.js';   // ⬡ (2.0.5) servir ce téléphone
import { creerMesBoxions } from './natif/mes-boxions.js';   // ⬡ (2.0.3) plusieurs boxions
import { clavierDuTelephone, focusAuToucher, suivreClavier } from './natif/clavier-natif.js';
import { trouverPloxion } from './natif/vocabulaire.js';
import { creerVocal } from './natif/vocal.js';
import { creerGuide } from './app/guide.js';   // 🧭 (0.95) le guide remplace les neuf cartes (onboarding.js)
import { creerNouveautes, NOUVEAUTES } from './app/nouveautes.js';
import { creerContacts } from './lot/contacts.js';   // ◍ (0.99.73) le ploxion Contacts
import { creerGalerie } from './lot/galerie.js';   // ▦ (0.99.74) le ploxion Galerie
import { creerAgenda } from './natif/agenda.js';   // ▦ (0.99.78) l'agenda du widget calendrier
import { creerPartageRecu } from './natif/partage-recu.js';
import { creerIcones3D } from './app/icones-3d/vivantes.js';   // ◆ (0.99.85) les icônes 3D qu'on tourne au doigt (three.js chargé à la demande)   // ⇪ (0.99.83) « partager avec ploxi0n » : ce que l'extension de partage a reçu
import { installerFractaleDouce } from './natif/fractale-douce.js';   // ✺ (0.99.81) la fractale du trippion à la mesure du téléphone (le gel d'Android)
import { installerZonesSures } from './natif/zones-sures.js';   // ▭ (0.99.80) les zones sûres d'Android (SystemBars)   // ▦ (0.99.78) l'agenda du widget calendrier
import { actionsDescribe, lancerAction } from './app/koins-describe.js';   // △ (0.99.78) les koins des ploxions du labo   // ▦ (0.99.78) l'agenda du widget calendrier   // ▦ (0.99.74) le ploxion Galerie   // ◍ (0.99.73) le ploxion Contacts
import { creerNotifsPx } from './lot/notifs-px.js';
import { creerNavigateur } from './lot/navigateur.js';   // ◎ (0.99.93) le navigateur intégré
import { creerHorsLigne, cheminDe } from './lot/hors-ligne.js';
import { creerFondu, brancherLecteurLabo } from './lot/fondu.js';   // ∿ (0.99.96) le fondu de 12 s entre les sons
import { creerGestes } from './lot/gestes.js';   // ⧗● (0.99.96) l'enregistreur de tsoins de gestes
import { creerReveil } from './lot/reveil.js';   // ☀ (0.99.96) le réveil
import { creerAppels } from './lot/appel.js';   // ☏ ◉ (0.99.96) appel, appel vidéo
import { creerWidgetsAccueil } from './natif/accueil-widgets.js';   // ✦ (0.99.97) l'écran d'accueil en widgets : soleil, météo, tempion
import { creerVersDevin } from './natif/vers-devin.js';   // ◎ (0.99.97) tes tsoins, direct à l'akinator
import { creerBionDirect } from './natif/bion-direct.js';   // ◇ (2.0.6) bion-1 en direct
import { creerOeil } from './natif/oeil.js';   // ◎ (2.0.8) le scanner
import { creerScanner } from './lot/scanner.js';
import { creerSourcesObjet } from './lot/scanner-sources.js';
import { creerXerxion } from './natif/xerxion.js';   // ◈ (2.0.7) le xer de Rosa et de l'agent
import { creerEpsylaeu } from './lot/epsylaeu.js';   // ⧗ (2.0.7) tous les tsoins en un instant
import { creerSources } from './bions/epsylaeu-sources.js';
import { creerSeption } from './lot/seption.js';   // ✺ (2.5.0) le xer seption
import { creerBalade } from './lot/balade.js';   // ☼ (2.4.3) dehors, avec un petit HUD
import { creerCubeMusique } from './lot/cube-musique.js';   // ◈ (2.4.4) le cubion de la musique
import { creerPuits } from './lot/puits.js';   // ▣ (2.4.0) le monde 3D du 24.12
import { creerCataploxion } from './lot/cataploxion.js';   // ✺ (2.4.0) les sept ploxions Rust de la Cataploxion
import { creerRosa } from './lot/rosa.js';   // ◈ (2.0.6) le système Rosa
import { creerXerXerbot } from './lot/xer-xerbot.js';   // ◈ (0.99.98) le xer de xerbot
import { creerXion } from './natif/xion-vpn.js';   // ⌁ (0.99.105) le VPN du xion
import { creerMots, slugMot } from './lot/mots.js';   // ◇ (0.99.95) chaque mot est un ploxion   // ⇩ (0.99.95) la musique sur le téléphone, pour le labo sans réseau   // 🔔 (0.99.64) le ploxion Notifs
import { creerTsoinNatif } from './natif/tsoin-natif.js';
import { creerBarreHaut } from './app/barre-haut.js';
import { creerSante, etatInterieur } from './natif/sante.js';
import { creerUsage, jourCle } from './natif/usage.js';
import { installerAvecBarre } from './app/installation.js';
import { enregistrerGestion } from './app/gestion.js';
import { creerFond } from './app/fond.js';
import { creerDossier } from './natif/dossier.js';
import { creerMouvement } from './app/mouvement.js';
import { garderBoxion } from './boxion-local/garde.js';
import { installerWebNatif } from './natif/web-natif.js';
import { creerMaintenant } from './natif/maintenant.js';
import { creerCube } from './app/cube.js';
import { creerLecteurNatif } from './natif/lecteur-natif.js';
import { creerFichiersNatif, reparerLabelsFichier } from './natif/fichiers-natif.js';
import { creerCape } from './cape/cape.js';
import { creerModes, MODES, modeNormal } from './app/modes.js';
import { creerPersoAlien } from './app/perso-alien.js';
import { majRegleFormes } from './app/kion-icone.js';   // (0.99.68) la règle des formes du labo : les kions comme au labo   // (0.99.68) le xer alien : le perso Minecraft
import { creerMiniDocks } from './app/minidocks.js';
import { creerCadresLabo } from './natif/cadres-labo.js';
import { installerGel } from './app/gel.js';
import { installerSansEmoji } from './app/sans-emoji.js';
import { installerLangue } from './app/langue.js';
import { langueDe } from './bions/dire.js';
import { creerDemo } from './app/demo.js';
import { creerCarteXer } from './app/carte-xer.js';
import { creerCubeInterieur } from './app/cube-interieur.js';
import { creerCubePages } from './app/cube-pages.js';
import { creerChercherLocal } from './app/chercher-local.js';
import { creerVueXers } from './app/vue-xers.js';
import { creerApercus } from './natif/apercus.js';
import { SOCIAUX, surveillerSocial, invitationDuLien, sessionSocial, supprimerCompteSocial } from './natif/social-apple.js';
import { creerIconeApp } from './natif/icone-app.js';   // ◆ (0.99.68) l'icône de l'app : le logo du xeroction en violet
import { brancherMidi } from './natif/plugion.js';
import { creerMontre, pourMontre } from './natif/montre.js';   // ⌚ (2.2.0) l'Apple Watch
import { creerSonnettePx } from './lot/sonnette-px.js';   // 🔔 (2.2.0) être joignable, et l'appel de ploxi0n à ploxi0n
import { creerAgendaPx } from './lot/agenda.js';   // ▦ (2.2.0) les rendez-vous du téléphone
import { brancherPlugionsNatifs, choses } from './natif/plugions-natifs.js';   // ◈ (2.1.0) agenda, langue, papier, capteurs…
import { creerMaj } from './natif/maj.js';
import { creerPlugionsPage } from './lot/plugions-page.js';
import { PloxiMaj, PloxiTunnel, PloxiReseau, PloxiOeil, PloxiReveil, PloxiNavigateur, PloxiPartage, PloxiGalerie, PloxiContacts, PloxiApple, PloxiProche, PloxiBLE, PloxiVeille, PloxiOndes, PloxiCarPlay, PloxiAccueil, PloxiRegard, ploxiIci, plateforme } from './natif/plugins-app.js';
import { creerRegardNatif } from './natif/regard-natif.js';
import { creerRegard } from './app/regard.js';
import { creerAccueil, brancherRetourAndroid } from './natif/accueil-natif.js';
import { creerApplis } from './lot/applis.js';
import { creerAgentXb } from './bions/xb-agent.js';
import { creerCommandesXb } from './natif/xb-commandes.js';
import { creerAppareilXb } from './lot/appareil-xb.js';
import { XERS_PLOXIONS } from './app/xer-spotify.js';
import { creerCarPlay, ambiancesSansEcran } from './natif/carplay-natif.js';   // 🚗 (0.99.31) CarPlay
import { modeleCarPlay, musiqueCarPlay } from './bions/carplay.js';
import { creerVeille, poserVeille } from './natif/veille-natif.js';
import { blobEnB64, b64EnBlob } from './natif/fichiers-app.js';
import { creerOndes } from './natif/ondes-natif.js';
import { creerTuyauProche } from './natif/proche-natif.js';   // ◉ (0.99.1) l'ultimate Bluetooth
import { creerProche } from './lot/proche.js';
import { creerSynthe } from './lot/synthe.js';
import { creerAutour } from './lot/autour.js';
import { installerTelVivant } from './app/tel-vivant.js';   // ◌ (0.99.11)   // ⌖ (0.99.9) ce qu'il y a autour de moi   // ≋ (0.99.4) faire du son avec des knobs
import { creerTerrax } from './terrax/terrax.js';
import { creerArNatif, brancherLiensAR } from './natif/ar-natif.js';
import { creerReseauLocal } from './xerbot/reseau.js';
import { envelopperQR, reparerAffichage, lienRecu } from './app/liens-publics.js';
import { creerPartage } from './app/partage.js';
import { creerXers } from './app/xers.js';
import { creerClickerNatif, toucherRapide } from './jeu/clicker-natif.js';
import { creerMisesAJour } from './marketplace/mises-a-jour.js';
import { creerMajDirecte } from './marketplace/maj-directe.js';
import { creerRemontee } from './app/remontee-tsoins.js';
import { creerSysteme } from './lot/systeme.js';
import { creerKoins, glyphesAlien } from './app/koins.js';
import { creerCff, deplierNatif } from './natif/cff.js';   // ⇄ (0.99.67) les liens CFF → le calendrier et le rappel de départ
import { creerReglagesKoins } from './app/reglages-koins.js';   // ⊞ (0.99.67) les réglages en koins (le koin gauche)
import { fondFractale } from './app/koin-fractale.js';   // ✺ (15.11) la fractale du trippion dans le portion
import { creerNeurones } from './app/neurones.js';
import { creerAtelier } from './lot/atelier-peaux.js';
import { creerPasse } from './lot/passe.js';   // ○ (0.97) le passé : le zoom de temps
import { fluxDe, synapsesEntre } from './bions/flux.js';   // ⇄ (0.98) les entrées et les sorties
import { neuroneHtml, poserAxones } from './app/neurone-vue.js';
import { CORES, BIONS_LABO } from './app/registre-labo.js';
// ⇄ (0.98) les ploxions de l'app n'ont pas de bundle à lire : leurs canaux, déclarés (ils se relient ainsi aux autres par les synapses)
const FLUX_INTERNES = {
  'journal-tsoins': { e: ['tsoin:journal'], s: ['tsoin:journal', 'boxion:tsoins-iphone'] }, passe: { e: ['tsoin:journal', 'boxion:passe', 'boxion:xer', 'boxion:usage'], s: [] },
  map: { e: ['reseau:labo.j0bot.ch', 'boxion:xerkions-persos', 'boxion:usage'], s: ['boxion:xerkions-persos'] }, systeme: { e: ['natif:systeme', 'natif:batterie', 'natif:reseau', 'route:/favicon.ico'], s: [] },
  ambiances: { e: [], s: ['natif:audio', 'natif:activite'] }, proche: { e: ['natif:proche'], s: ['natif:proche', 'natif:audio'] }, synthe: { e: ['boxion:reglages'], s: ['natif:audio', 'boxion:reglages'] }, autour: { e: ['natif:position', 'reseau:overpass-api.de', 'boxion:usage'], s: ['boxion:autour'] }, 'atelier-peaux': { e: ['boxion:peaux', 'boxion:atelier'], s: ['boxion:peaux', 'tsoin:journal'] },
  reglages: { e: ['boxion:reglages'], s: ['boxion:reglages', 'boxion:xer'] }, marketplace: { e: ['reseau:labo.j0bot.ch'], s: ['boxion:ploxions'] },
};   // ◈ (0.96) l'atelier des peaux : la fractale des UI, les knobs
import { appliquerCouleurs } from './bions/membrane.js';   // 〰 (0.93) les bords organiques, les neurones
import { creerMap } from './app/map-hubs.js';
import { creerAmbiances, SONS as SONS_AMB } from './lot/ambiances.js';
import { installerAppsALaDemande } from './shim/apps-a-la-demande.js';
import { creerWikiNatif } from './app/wiki-natif.js';
import { creerIconesLabo } from './app/icones-labo.js';
import { creerConnexionLabo } from './natif/connexion-labo.js';
import { creerControleur } from './xerbot/controleur.js';
import { semerKoinIon } from './terrax/koin-ion.js';
import { svgXerkion, id3D } from './app/xerkion-icone.js';
import { poserIcone } from './app/icone-commune.js';
import { calmerCoquille } from './natif/coquille-labo.js';
import { installerGrilles } from './natif/grilles.js';
import { VERSION_3D } from './app/icones-3d/liste.js';
import { creerXerXerboxion } from './app/xer-xerboxion.js';   // ⬡ (0.99.63) le xer xerboxion natif
import { creerChillSynth } from './chill/chill-synth.js';
import { creerTutoHud } from './app/tuto-hud.js';
import { glyphe as G, glyphePloxion } from './app/glyphes.js';
import { creerGarde } from './lot/proche-garde.js';
import { creerBoite } from './natif/boite.js';
import { creerEdition } from './app/edition.js';
import { creerPloxiSons } from './natif/ploxi-sons.js';
import { envoyerSauvegarde } from './boxion-local/sauvegarde.js';
import { creerModeBion } from './lot/mode-bion.js';
import { ASSISTANCE, PAGE_BOXION, VERS_MAGASIN, versionDite, duBuild, filtrerPack, nouveautesDuBuild, MAGASIN } from './app/magasin.js';

const VERSION = '2.5.0';
// ⬡ (2.0.4) LE MUR : posé ici, avant tout, fermé ; rien de personnel ne part au labo (src/natif/mur-labo.js). Toute copie de fetch prise plus bas est déjà murée
// ⬡ (2.2.1) PLUSIEURS LABOS : si labo.j0bot.ch tombe, un autre sert (src/natif/labos.js) ; la même porte
const labos = MAGASIN ? null : creerLabos({ W: window, liste: accesConnu(window) ? LABOS : PUBLICS });   // (2.3.0) sans invitation : xerboxion.org, la partie publique
const mur = creerMur({ W: window, ferme: MAGASIN, labos, sansLabo: !MAGASIN && !accesConnu(window) });   // sans invitation, fermé jusqu'à ce que la base dise le contraire if (MAGASIN) window.PLOXI0N_MAGASIN = true;   // pour les ploxions du pack (Jeu)

// plus de zooms bizarres : la balise viewport est fixée (index.html) ; un bion qui la réécrit est remis en place aussitôt
// (0.99.26) la taille de tout passe ici : à ×z, la page est mise en page à (largeur de l'écran / z) puis agrandie ×z par la balise viewport,
// comme n'importe quelle page mobile (voir zoomViewport plus bas)
let zoomPage = 1;
const largeurEcran = () => { const s = window.screen || {}, a = s.width || window.innerWidth, b = s.height || window.innerHeight; return window.matchMedia && window.matchMedia('(orientation: landscape)').matches ? Math.max(a, b) : Math.min(a, b); };
const viewportVoulu = () => (zoomPage === 1 ? 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
  : 'width=' + Math.round(largeurEcran() / zoomPage) + ', initial-scale=' + zoomPage + ', minimum-scale=' + zoomPage + ', maximum-scale=' + zoomPage + ', user-scalable=no, viewport-fit=cover');
function zoomViewport(z) {
  zoomPage = z; const v = viewportVoulu();
  for (const m of document.querySelectorAll('meta[name="viewport"]')) if (m.getAttribute('content') !== v) m.setAttribute('content', v);
}
function garderViewport() {
  const fixer = () => { const BON = viewportVoulu(); for (const m of document.querySelectorAll('meta[name="viewport"]')) if (m.getAttribute('content') !== BON) m.setAttribute('content', BON); };
  window.addEventListener('orientationchange', () => setTimeout(fixer, 50));   // la largeur de mise en page suit l'orientation
  try { new MutationObserver(fixer).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['content'] }); } catch (e) { /* */ }
  fixer();
  // (0.99.25, RS-7 : une capture où TOUTE la page est décalée de 140 px à gauche, en-tête compris) rien dans l'app ne défile de côté : si la
  // vue s'est décalée quand même (iOS, un geste à deux doigts), elle revient aussitôt
  window.addEventListener('scroll', () => { if (window.scrollX) window.scrollTo(0, window.scrollY); }, { passive: true });
}

const boot = (p, t) => { try { window.__boot && window.__boot(p, t); } catch (e) { /* */ } };
const bootLog = (t) => { try { window.__bootLog && window.__bootLog(t); } catch (e) { /* */ } };
// LE MODE SÛR DU DÉMARRAGE (RS-7 12.10 : « ça reste systématiquement bloqué ») : demandé par l'écran de chargement (bloqué 6 s → « mode sûr »)
// → ce lancement-ci SANS le fond photo, le thème vivant, la reprise de session, la barre du haut, le dossier Fichiers ni les notifications
// (les ajouts récents et lourds) ; une seule fois : le lancement suivant réessaie tout.
const sous3sPre = (pr) => Promise.race([pr, new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), 3000))]);
let modeSurJs = false;
try { modeSurJs = localStorage.getItem('ploxi0n.mode-sur-js') === '1'; localStorage.removeItem('ploxi0n.mode-sur-js'); } catch (e) { /* */ }
async function demarrer() {
  if (modeSurJs) bootLog('🛟 mode sûr : sans fond photo, thème vivant, session, barre du haut, dossier, notifications');
  boot(8, 'le clavier, l\'écran');
  try { document.getElementById('px-boot-v').textContent = 'v' + versionDite(VERSION).replace(/\.0$/, ''); } catch (e) { /* */ }
  let compteRef = null;   // le compte (plus bas) : admin → les ploxions admin du marketplace ; connecté → jOSBoxion sur le boxion
  garderViewport();
  clavierDuTelephone({ W: window });   // ⌨ (2.0.2) RS-7 : « purement utiliser les claviers de base du téléphone » (src/natif/clavier-natif.js)
  focusAuToucher({ W: window, android: !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android') });
  installerClavierIos({ W: window });   // les bons attributs pour le clavier d'iOS (dictée, trousseau, codes SMS, Entrée)
  const racine = document.getElementById('ploxi0n');
  // ↗ (0.76) les liens qui sortent de l'app : jOSQR (le bion QR du labo, chargé plus tard) enveloppé dès maintenant ; les champs qui montrent un lien
  envelopperQR(window); reparerAffichage(racine);
  boot(14, 'boxion local');
  // la garde : un appel au boxion local ne fige plus jamais l'app (5 s au plus, puis la valeur par défaut, noté)
  const boxion = garderBoxion(await ouvrirBoxionLocal({ surEssai: (k, e) => { boot(14, 'boxion local : essai ' + (k + 1)); bootLog('⚠ boxion local, essai ' + k + ' refusé : ' + String(e && e.message).slice(0, 120)); } }), { delai: 5000, surLent: (i) => bootLog('⚠ boxion lent : ' + i.appel + ' > 5 s') });
  boot(12, 'boxion local ouvert');
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.boxion = boxion;   // ◈ (0.99.105) les ploxions en Rust y gardent leurs fichiers (le profil médical) : src/bions/natifs-rust.js
  // l'espace libre du téléphone (AppDelegate) : au journal ; un disque presque plein fige tout
  try { const { Preferences } = await import('@capacitor/preferences'); const l = +((await sous3sPre(Preferences.get({ key: 'ploxi0n.espace-libre' }))).value || 0), v = (await sous3sPre(Preferences.get({ key: 'ploxi0n.caches-vides' }))).value;
    if (l) bootLog('espace libre : ' + (l / 1e9).toFixed(1) + ' Go' + (l < 1.5e9 ? ' ⚠ presque plein' : '') + (v ? ' · caches vidés (' + v + ')' : '')); } catch (e) { /* */ }
  const prefs = creerPrefs({ boxion }); await prefs.pret; prefs.appliquer();   // l'apparence avant le premier dessin
  // ◈ (0.96) tes peaux (l'atelier) rejoignent les variantes AVANT le premier dessin ; une peau qui porte ses couleurs les pose sur <html>
  const atelier = creerAtelier({ W: window, boxion, prefs, vibrer: (x) => { try { window.jOSNatif && window.jOSNatif.haptique && window.jOSNatif.haptique(x); } catch (e) { /* */ } } });
  await atelier.charger().catch(() => {});
  // les couleurs suivent la peau AFFICHÉE (<html data-px-variante>), d'où qu'elle vienne : les réglages, l'atelier, un parcours
  const couleursPeau = () => appliquerCouleurs(document.documentElement, document.documentElement.getAttribute('data-px-variante'));
  // § (0.97) LES TSOINS DE XER : l'état de l'interface, à chaque changement (le premier = le lancement) — le passé › les miens › « revenir »
  const CLES_XER = ['mode', 'variante', 'police', 'ecriture', 'themeVivant', 'grain', 'glyphes', 'styleIcones', 'icones', 'contraste', 'fractale', 'pagesCote', 'bande'];
  let xerAvant = null, xerT = 0;
  const xerEtat = () => { const p = prefs.lire(), o = {}; for (const k of CLES_XER) if (k in p) o[k] = p[k]; return o; };
  boxion.lire('xer', { limite: 1 }).then((l) => { if (!l.length) boxion.append('xer', { etat: xerEtat(), debut: true }).catch(() => {}); xerAvant = JSON.stringify(xerEtat()); }).catch(() => {});
  prefs.surChangement(() => { clearTimeout(xerT); xerT = setTimeout(() => { const e = xerEtat(), j = JSON.stringify(e); if (xerAvant !== null && j !== xerAvant) { xerAvant = j; boxion.append('xer', { etat: e }).catch(() => {}); } }, 1500); });
  couleursPeau(); new MutationObserver(couleursPeau).observe(document.documentElement, { attributes: true, attributeFilter: ['data-px-variante'] });
  creerNeurones().installer();   // 〰 (0.93) data-neurones / data-neurone : les cellules collées comme des neurones (html.px-organique)
  boot(16, 'réglages · apparence');
  // 🖼 le fond d'écran (photo ou motif gravé), avant le premier dessin aussi
  const fond = modeSurJs ? null : creerFond({ boxion, vibrer: (x) => { try { window.jOSNatif && window.jOSNatif.vibrer && window.jOSNatif.vibrer(x); } catch (e) { /* */ } } }); if (fond) { await fond.pret; window.ploxi0nFond = fond; }
  boot(19, 'fond : ' + (fond ? fond.reglage().type : 'sauté (mode sûr)'));
  // le plein écran complet : la barre d'état cachée (StatusBar) ; l'indicateur d'accueil et les bords haut/bas (PloxionVC, natif, lit la préférence)
  async function pleinEcran(p) {
    if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return;
    try { const { Preferences } = await import('@capacitor/preferences'); await Preferences.set({ key: 'ploxi0n.plein-ecran', value: p.pleinEcran ? '1' : '0' }); } catch (e) { /* */ }
    // la barre d'état et l'indicateur d'accueil : SystemBars (Capacitor 8)
    try { const { SystemBars, SystemBarType } = await import('@capacitor/core');
      for (const bar of [SystemBarType.StatusBar, SystemBarType.NavigationBar]) { if (p.pleinEcran) await SystemBars.hide({ bar }); else await SystemBars.show({ bar }); } } catch (e) { /* */ }
  }
  pleinEcran(prefs.lire()); prefs.surChangement(pleinEcran);
  barreClavier(prefs.lire().barreClavier !== false); prefs.surChangement((p) => barreClavier(p.barreClavier !== false));
  installerJosNatif(window); const plugionsNatifs = MAGASIN ? [] : brancherPlugionsNatifs({ W: window }); if (!MAGASIN) window.jOSMidi = { brancher: (o) => brancherMidi({ W: window, ...o }) }; boot(23, 'jOSNatif · ' + (window.jOSNatif.natif ? 'iPhone' : 'navigateur'));   // ⚡ le bion natif : toutes les capacités de l'iPhone, pour tous les ploxions
  try { brancherMajAndroid({ W: window, version: VERSION, avant: () => (window.jOSBoxion && window.jOSBoxion.pousser ? window.jOSBoxion.pousser() : null), ouvrir: (u) => (window.jOSNatif && window.jOSNatif.ouvrirLien ? window.jOSNatif.ouvrirLien(u) : window.open(u, '_blank')) }); } catch (e) { /* jamais bloquant */ }   // ⬆ (28.11) Android : l'APK plus récent du labo, en un toucher
  // l'haptique de l'app (ouvrir, revenir, minimiser, les bords, les pages…) : par jOSNatif, coupée dans ⚙ › Apparence
  // 🎞 le lecteur natif : chaque <video>/<audio>/<iframe YouTube> des ploxions (écran verrouillé, AirPlay, PiP, YouTube par https, haptique du son)
  const titrePx = () => (routeur && routeur.courant() && (routeur.catalogue().find(p => p.id === routeur.courant()) || {}).nom) || 'ploxi0n';
  // 🎞 (0.49) le lecteur intégré natif : Apple, VLC en repli ; jOSplayer, les vidéos illisibles ou muettes, vlc://, ploxi0n://lire
  // 🛡 (0.63, RS-7 : « un lecteur vidéo random qui pop et ça crash », « ça s'ouvre en boucle ») la garde : sur un toucher, le ploxion à l'écran, un à la fois, un disjoncteur
  const lecteurNatif = creerLecteurNatif({ boxion, vibrer: (x) => vibrer(x), titre: titrePx, garde: true });
  window.ploxi0nLecteurNatif = lecteurNatif;
  const lecteur = installerLecteur({ labos, boxion, vibrer: (s) => vibrer(s), titre: titrePx, surMedia: (m) => lecteurNatif.surMedia(m) });
  window.jOSNatif.lecteur = { pip: (m) => lecteur.pip(m), pleinEcran: (m) => lecteur.pleinEcran(m), airplay: (m) => lecteur.airplay(m), ...lecteurNatif.api };
  const haptique = creerHaptique({ boxion, actif: () => prefs.lire().haptique !== false && !!(window.jOSNatif && window.jOSNatif.natif) }); await haptique.pret;
  // un événement de l'app, un style, ou un motif inventé ; ouvrir/reprendre un ploxion = SA signature (ou son choix, ou son manifeste)
  // (0.63) vibrer(ev, id, { niveau, classe, force }) ; fx-ouvrir / fx-arrivee avec un id = la signature aussi ; vibrer.crans = la session de crans
  const OUVRE_PX = new Set(['ouvrir', 'reprendre', 'fx-ouvrir', 'fx-arrivee']);
  const vibrer = Object.assign((ev, id, o) => (id && OUVRE_PX.has(ev)
    ? haptique.jouerPloxion(id, ev, window.jOSApps && window.jOSApps[id] && window.jOSApps[id].manifest && window.jOSApps[id].manifest.haptique, o)
    : haptique.jouer(ev, o)), { crans: haptique.crans });
  window.jOSNatif.haptique = (x) => haptique.jouer(x);   // les ploxions (le clicker…) jouent un style, un motif ou un événement
  const bionsCharges = new Set();   // un seul chargement par bion, pour toute l'app
  let routeur = null, gel = null, tutoHud = null, chercheur = null, vueXers = null;
  // ▤ (0.51) les mini docks : tout ce qui vit en arrière-plan (ploxions minimisés, musique, blouse, Santé, vidéo, vocal, brouillon), au-dessus du dock
  const miniDocks = creerMiniDocks({ routeur: () => routeur, prefs: () => prefs.lire(), vibrer: (x) => vibrer(x) });
  window.jOSMiniDock = miniDocks.api; prefs.surChangement(() => miniDocks.planifier());
  // 🎞 une vidéo fermée en cours de route : un mini dock pour la reprendre là où elle en était
  const hms = (s) => { s = Math.round(+s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  lecteurNatif.api.surEvenement((e) => {
    if (e.etat === 'ferme' && e.position > 30 && (!e.duree || e.position < e.duree - 60)) {
      const reprendre = () => lecteurNatif.ouvrir(e.url, { titre: e.titre }).catch(() => {});
      miniDocks.publier({ cle: 'video', titre: e.titre || 'la vidéo', icone: '🎞', sous: 'reprendre à ' + hms(e.position) + (e.duree ? ' / ' + hms(e.duree) : ''), progression: e.duree ? e.position / e.duree : null,
        ouvrir: reprendre, actions: [{ id: 'reprendre', icone: '▶', nom: 'reprendre', faire: reprendre }] });
    } else if (e.etat === 'lecture' || e.etat === 'fin') miniDocks.retirer('video');
  });
  // ⚡ le web devient natif : vibrate, geolocation, Notification, la dictée, les QR, le gyroscope, Bluetooth, NFC, wakeLock… de TOUS les ploxions
  try {
    installerWebNatif({ W: window, prefs: () => prefs.lire(), courant: () => routeur && routeur.courant(), ouvrirPloxion: (id) => { if (routeur && routeur.connait(id)) routeur.ouvrir(id); },
      mouvementActif: () => document.documentElement.classList.contains('px-anime'), lienPublic: SOURCE });
  } catch (e) { bootLog('⚠ web natif : ' + (e && e.message)); }
  lecteurNatif.brancherOuvrir();   // (0.51) APRÈS web-natif : window.open d'un flux → le lecteur natif, pas Safari
  boot(24, 'le web devient natif');
  // 📁 (0.49) envoyer vers, aperçu (QuickLook), zip, la galerie, le sélecteur de fichiers, Plans, Mail, la lampe
  let photosVersBoxion = null;   // 📤 (0.85) posé plus bas, quand le mode connecté est connu
  { const fx = creerFichiersNatif({ versBoxion: (f, c) => (photosVersBoxion ? photosVersBoxion(f, c) : null) }); Object.assign(window.jOSNatif, { envoyer: fx.envoyer, apercu: fx.apercu, zip: fx.zip, dezipper: fx.dezipper, photos: fx.photos, choisirFichiers: fx.ouvrir, carte: fx.carte, mail: fx.mail, lampe: fx.lampe });
    // 👁 (0.73) un lien 3D d'un ploxion (.usdz, .reality, rel="ar") → AR Quick Look : une page d'app (WKWebView) ne sait pas l'ouvrir seule
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) brancherLiensAR({ D: document, apercu: (u) => fx.apercu(u) }); }
  // 👁 (0.73) l'AR native (PloxiAR : ARKit, RealityKit, RoomPlan) : le terrax, et tous les ploxions par jOSNatif.ar
  const arNatif = creerArNatif({ W: window });
  window.jOSNatif.ar = { disponible: arNatif.disponible, ouvrir: arNatif.ouvrir, fermer: arNatif.fermer, ecouter: arNatif.ecouter, scannerPiece: arNatif.scannerPiece, voirPiece: arNatif.voirPiece,
    capturerObjet: arNatif.capturerObjet, voirObjet: arNatif.voirObjet };   // (0.74) Object Capture
  // ♫ à l'écoute : ce que jouent les ploxions (Spotify, Media Session) → l'écran verrouillé, le widget, le mini-lecteur (avant tout ploxion)
  const maintenant = creerMaintenant({ miniDock: miniDocks, courant: () => routeur && routeur.courant(), ouvrir: (id) => { if (routeur && routeur.connait(id)) routeur.ouvrir(id); },
    valeur: (k, t, v) => { try { return raccourcis ? raccourcis.valeur(k, t, v) : Promise.resolve(); } catch (e) { return Promise.resolve(); } } });   // raccourcis : déclaré plus bas
  window.jOSNatif.lecture = maintenant.api;
  // un ploxion en ouvre un autre (jOSXerPrefs.ouvrir, jOS.openPloxion) : s'il n'est pas installé et qu'il y a du réseau, on l'installe à la volée
  // un ploxion absent : installé (le pack hors ligne d'abord, puis le labo) ; rend vrai s'il est là ensuite
  // ⬡ (0.99.5) les bions d'un code : ceux notés + tous les jOSNom qu'il touche (sans ceux qu'il définit lui-même), 40 au plus
  const bionsDuCode = (js, notes = []) => { const s = String(js || ''), def = new Set([...s.matchAll(/\bwindow\.(jOS[A-Z0-9][A-Za-z0-9]{0,47})\s*=(?!=)/g)].map(m => m[1])); return [...new Set([...notes, ...(s.match(/\bjOS[A-Z0-9][A-Za-z0-9]{0,47}\b/g) || [])])].filter(b => !def.has(b) || notes.includes(b)).slice(0, 40); };
  const estBion = (id) => /^jOS[A-Z0-9]/.test(String(id || ''));   // jOSChemin, jOSKnob… : le nom d'un bion
  async function installerAbsent(id) {
    if (routeur.connait(id)) return true;
    if (estBion(id)) return false;
    try {
      if (depot.packLocal().some(p => p.id === id)) { await depot.installerLocal(id); await majAccueil(); }   // (0.52) le pack hors ligne d'abord (Pomodoro → Minuteur, sans réseau)
      else { const c = await depot.catalogue({ reseau: false }); const m = (c.items || []).find(x => x.id === id) || {}; await installerAvecBarre({ depot, id, meta: { nom: m.nom, icone: m.icone }, vibrer: (x) => vibrer(x) }); await majAccueil(); }   // ⬇ la barre (un xerkion, un lien…)
    } catch (e) { return false; }
    return routeur.connait(id);
  }
  // ⧉ (0.81) sans barre ni ouverture : un sous-ploxion (jOSApps.monter) ou une dépendance ; le pack d'abord, puis le labo
  async function installerSilencieux(id) {
    if (routeur.connait(id)) return true;
    try {
      if (depot.packLocal().some(p => p.id === id)) await depot.installerLocal(id);
      else { const c = await depot.catalogue({ reseau: false }).catch(() => ({ items: [] })); const m = (c.items || []).find(x => x.id === id) || {}; await depot.installer(id, { nom: m.nom, icone: m.icone }); }
      await majAccueil();
    } catch (e) { return false; }
    return routeur.connait(id);
  }
  // ⧉ (0.81) les dépendances : ce qu'un ploxion installé compose (ses onglets, jOSApps.monter…) s'installe en fond, une fois, en ligne
  const depVus = new Set();
  async function installerDependances(ids) {
    const faits = [];
    for (const id of (ids || []).slice(0, 12)) {
      if (depVus.has(id) || routeur.connait(id) || navigator.onLine === false) continue;
      depVus.add(id);
      if (await installerSilencieux(id)) faits.push(id);
    }
    return faits;
  }
  const routeurProxy = {
    async ouvrir(id, params) {
      // ⬡ (2.0.11) la version App Store : un ploxion absent ne se cherche pas au labo et ne naît pas d'un mot ; le plus proche s'ouvre, ou l'accueil
      if (MAGASIN && !routeur.connait(id)) { const s = slugMot(id) || id, v = routeur.connait(s) ? s : VERS_MAGASIN[s]; if (v && routeur.connait(v)) return routeur.ouvrir(v, params); routeur.accueil(); return false; }
      // ▦ (2.2.0) sans le labo, le calendrier (le widget y mène) est celui du téléphone
      if (/^calend(rier|ar)$/.test(id) && window.jOSNatif.peut && window.jOSNatif.peut('agenda') && !(modeConnecte && compte.etat().connecte)) return routeur.ouvrir('agenda', params);
      // (0.99.3) un BION n'est pas un ploxion (« le chemin » ouvre ses étapes jOSChemin, jOSForge… par jOS.openPloxion) : on ne l'installe pas
      // (« le serveur refuse jOSChemin »), on descend dans son neurone, le palier « bion » de la map
      if (estBion(id) && !routeur.connait(id)) return routeur.ouvrir('map', { palier: 'bion', bion: id });
      // « Musique », « Réglages » : le nom normalisé d'abord (jamais un mot par-dessus un vrai ploxion) ; « Fleur de lys » ne s'installe jamais tel quel
      const s = slugMot(id); if (!routeur.connait(id) && s && s !== id && (routeur.connait(s) || await installerAbsent(s))) return routeur.ouvrir(s, params);
      if (!routeur.connait(id) && (s !== id || !(await installerAbsent(id)))) {
        // ◇ (0.99.95, RS-7 : « quand y a un ploxion qui existe pas, il faut le créer, pck chaque mot est un ploxion ») ni dans l'app, ni au labo : il naît
        const m = motsRef ? await motsRef.creer(id) : null; if (!m) return false;
        for (const f of document.querySelectorAll('.px-installation.ko')) f.remove();   // le labo ne l'avait pas : ce n'est pas une erreur, c'est un mot
        await majAccueil(); return routeur.ouvrir(m, params);
      }
      return routeur.ouvrir(id, params);
    },
    connait: (id) => routeur.connait(id), fermer: () => routeur.fermer(),
  };
  // LE MODE CONNECTÉ (RS-7 : « les utiliser tous seuls, mais connectés ») : en ligne, toute route du serveur qu'un ploxion appelle part sur
  // labo.j0bot.ch, avec X-Ploxi0n et le jeton de la personne (labo : JetonAppWeb, docs/dev/57) ; hors ligne, la dernière réponse connue.
  // Les routes nommées d'abord : /bother → l'API sans session (bother me, le ploxion des testeurs). Kill-switch : reglages/mode-connecte = false.
  const enTetes = async () => { const c = await boxion.get('compte', 'courant').catch(() => null); return c && c.jeton ? { 'X-Ploxi0n': '1', Authorization: 'Bearer ' + c.jeton } : { 'X-Ploxi0n': '1' }; };
  // ⬡ (2.3.0, RS-7 24.12 : « personne ne peut avoir mon labo », sauf une invitation à partir de zion, et ceux qui l'ont déjà) src/natif/acces-labo.js
  const acces = MAGASIN ? null : creerAcces({ W: window, boxion, version: VERSION, vibrer: (x) => vibrer(x), connecter: (o) => compteRef0.connecter(o), coller: () => window.jOSNatif.coller(),
    /** la page du labo dans le navigateur intégré (le même que la connexion : il garde la session) ; résolue quand on la ferme */
    page: async (url) => { if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) { window.open(url, '_blank', 'noopener'); return new Promise((ok) => window.addEventListener('focus', () => ok(), { once: true })); }
      const { Browser } = await import('@capacitor/browser'); return new Promise((ok, ko) => { let h = null; Promise.resolve(Browser.addListener('browserFinished', () => { if (h && h.remove) h.remove(); ok(); })).then((x) => { h = x; return Browser.open({ url, presentationStyle: 'popover' }); }).catch(ko); }); } });
  const sansLabo = MAGASIN || !(await acces.pret); mur.inviter(!sansLabo); if (labos) labos.regler(sansLabo ? PUBLICS : LABOS); let compteRef0 = null;
  // ⬡ (2.0.4, RS-7 : « toutes les données […] personnelles restent sur l'app ») coupé de base ; les installations d'avant (allumé de base) aussi, une fois
  if (!(await boxion.get('reglages', 'labo-coupe-v1').catch(() => null))) { await boxion.put('reglages', 'mode-connecte', false).catch(() => {}); await boxion.put('reglages', 'labo-coupe-v1', { le: Date.now() }).catch(() => {}); }
  let modeConnecte = (await boxion.get('reglages', 'mode-connecte')) === true && !sansLabo; mur.regler(modeConnecte);
  const fetchOrigine = window.fetch.bind(window), httpRelais = creerHttp(window, enTetes);
  // (0.99.19, le bilan de santé : quetes lisait /px/quetes.json, la page de l'app) les lectures publiques du labo sous /px (ses données, les
  // fichiers .json de ses ploxions) partent au labo même hors mode connecté : GET de JSON seulement (le relais rend du texte) ; gardées pour le mode avion
  const relais = { routes: [{ prefixe: '/bother', vers: (p) => SOURCE + '/api/app' + p }, { prefixe: '/px', get: true, filtre: (p) => /\.json$/i.test(p), vers: (p) => SOURCE + p }], general: () => modeConnecte && navigator.onLine !== false, vers: (p) => SOURCE + p,
    envoyer: (q) => httpRelais.requete(q, fetchOrigine) };
  // jOSBoxion connecté : le boxion fait foi quand on est connecté et en ligne (pourriture-4, les notes… retrouvent leur historique)
  const distant = {
    actif: () => modeConnecte && navigator.onLine !== false && !!(compteRef && compteRef.etat().connecte),
    connecte: () => modeConnecte && !!(compteRef && compteRef.etat().connecte),   // coupé : le labo n'est même plus dans la liste de tes boxions
    compte: () => (compteRef ? compteRef.etat().nom : ''),
    appel: (...a) => distant.appelA(SOURCE, ...a),   // ⬡ (2.2.1) SOURCE : la porte l'envoie au labo qui sert (src/natif/labos.js)
    labos, coupe: () => !modeConnecte && !!(compteRef && compteRef.etat().connecte), depuis: () => compteRef.depuis(),
    /** à ce labo-là, pas à un autre (SOURCE, elle, change de main) */
    appelA: async (origine, methode, chemin, corps, { delai = 8000 } = {}) => {
      const r = await httpRelais.requete({ methode, delai, url: origine + chemin, headers: { Accept: 'application/json', ...(origine !== SOURCE ? { 'X-Px-Labo': 'direct' } : {}), ...(corps ? { 'Content-Type': 'application/json' } : {}) }, corps: corps ? JSON.stringify(corps) : undefined }, fetchOrigine);
      let data = null; try { data = JSON.parse(r.texte || 'null'); } catch (e) { /* */ }
      return { status: r.status, data };
    },
  };
  // ⬡ (2.0.3, RS-7 : « on a plus le labo.j0bot.ch ») TES boxions, à plusieurs, puis le labo s'il est là ; httpNu : jamais le jeton du labo ailleurs
  const httpNu = creerHttp(window, async () => ({}));
  const mesBoxions = creerMesBoxions({ W: window, boxion, requete: (q) => httpNu.requete(q, fetchOrigine), labo: MAGASIN ? null : distant, vibrer: (x) => vibrer(x), boite: () => boite, savoir: () => window.jOSNatif.navigateur(PAGE_BOXION) });
  // ⬡ (2.0.9, RS-7 : « dès qu'on a acheté un boxion, on peut le relier automatiquement ») la carte de la boîte, puis il est reconnu tout seul (docs/BOITE.md)
  const boite = creerBoite({ W: window, boxion, chercher: () => (ploxiIci('PloxiReseau') ? PloxiReseau.chercher({ type: '_xion._tcp', duree: 3000 }).then((r) => (r && r.services) || []) : []), ajouter: (l, n) => mesBoxions.ajouter(l, n), nomIci: () => nomIci,
    requete: async (q) => { const r = await httpNu.requete({ ...q, headers: { Accept: 'application/json', ...(q.corps ? { 'Content-Type': 'application/json' } : {}) }, corps: q.corps ? JSON.stringify(q.corps) : undefined }, fetchOrigine); let json = null; try { json = JSON.parse(r.texte || 'null'); } catch (e) { /* pas un boxion */ } return { status: r.status, json }; },
    surRelie: ({ nom }) => { vibrer('succes'); if (routeur) routeur.signaler('◈ ' + nom + ' est relié : il garde maintenant une copie de ce que garde ce téléphone'); } });
  await mesBoxions.pret; mur.exempter(() => mesBoxions.adresses());
  // ⬡ (2.0.5, RS-7 : « on a déjà un labo local qu'on peut serve ») ce téléphone répond à tes autres appareils, si tu l'allumes (⚙ › Boxions)
  let nomIci = 'ploxi0n'; if (window.jOSNatif && window.jOSNatif.natif) window.jOSNatif.appareil().then((i) => { if (i && i.modele) nomIci = 'ploxi0n · ' + i.modele; }).catch(() => {});
  const servir = creerServir({ W: window, boxion, redondance: mesBoxions.redondance, plugin: ploxiIci('PloxiReseau') ? PloxiReseau : null, lire: (c) => fetchOrigine(c), nom: () => nomIci, sorte: plateforme(), vibrer: (x) => vibrer(x), copier: (t) => window.jOSNatif.copier(t) });
  // 📤 (0.85) les photos importées partent aussi dans ton boxion (le FS du labo, /fs/write, en multipart) : connecté et en ligne seulement
  photosVersBoxion = async (f, chemin) => {
    if (!distant.actif()) return null;
    const fd = new FormData(); fd.append('path', '/' + chemin); fd.append('file', f, f.name || 'photo.jpg');
    const r = await window.fetch('/fs/write', { method: 'POST', headers: { Accept: 'application/json' }, body: fd });   // le shim relaie
    return r.ok;
  };
  boot(30, 'le shim jOS · tsoins');
  installerGrilles(window);   // ▤ (2.3.2)
  calmerCoquille(window);   // ▢ (2.3.2) la coquille mobile du labo ne se pose plus par-dessus l'app
  // ♫ (2.3.1) les octets d'un fichier du compte : du téléphone s'il y est, sinon du labo ; un gros son pas gardé (l'analyse du tempo le demandait à chaque titre) n'est pas remonté dans la page
  // (2.3.2) un moteur (.wasm, .bin) est gardé : le ploxion marche encore sans réseau
  const octetsFichier = async (chemin, labo) => { const moteur = /\.(wasm|bin)(\?|$)/i.test(chemin); const f = await octetsDuLabo(chemin, labo).catch((e) => ({ status: 503, erreur: e.message }));
    if (!moteur || !f) return f; const cle = chemin.split('?')[0];
    if (f.corps) { if (f.corps.size < 3e6) await boxion.put('moteurs', cle, { type: f.type, b64: await blobEnB64(f.corps), le: Date.now() }).catch(() => {}); return f; }
    const g = f.status >= 500 || !f.status ? await boxion.get('moteurs', cle).catch(() => null) : null; return g && g.b64 ? { status: 200, type: g.type, corps: b64EnBlob(g.b64, g.type) } : f; };
  const octetsDuLabo = async (chemin, labo) => {
    const ici = sonLocal(chemin); if (ici) { const r = await fetchOrigine(ici); if (r.ok) return { status: 200, type: (r.headers.get('Content-Type') || 'audio/mpeg'), corps: await r.blob() }; }
    if (!labo) return null; if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return null;
    const { CapacitorHttp } = await import('@capacitor/core'), headers = await enTetes(), t = (h, k) => (h && (h[k] || h[k.toLowerCase()])) || '';
    const v = await CapacitorHttp.request({ method: 'HEAD', url: SOURCE + chemin, headers }).catch(() => null); if (v && /^audio\/|^video\//.test(t(v.headers, 'Content-Type')) && !(+t(v.headers, 'Content-Length') < 4e6)) return { status: 503, erreur: 'un gros son : garde-le sur le téléphone (⇣ hors ligne)' };
    const r = await CapacitorHttp.get({ url: SOURCE + chemin, headers, responseType: 'blob' }); if (r.status !== 200 || typeof r.data !== 'string') return { status: r.status || 503 };
    const type = String(t(r.headers, 'Content-Type')).split(';')[0]; if (/^text\/html/.test(type)) return { status: 404 }; return { status: 200, type, corps: b64EnBlob(r.data, type) };
  };
  const shim = await installerShim({ boxion, routeur: routeurProxy, relais, distant, redondance: mesBoxions.redondance, octets: octetsFichier });
  maintenant.brancherBus();   // ♫ (0.51) le bus des lecteurs du labo (jOSSound, ploxion.spotify.track) : le son sans SDK ni Media Session
  boot(40, 'shim jOS · ' + ((window.jOSTsoin && window.jOSTsoin.list) ? window.jOSTsoin.list().length : 0) + ' tsoins relus');
  boot(45, 'les ploxions de base');
  // les images des ploxions en chemins du site → labo.j0bot.ch ; celles qui exigent le compte → récupérées avec le jeton (data: URL)
  // ♫ (0.99.73) l'adresse signée d'un média du compte (https, partageable : Proche « écouter ensemble ») ; null si le labo ne la signe pas
  mediaSigne = async (chemin) => {
    if (!(compteRef && compteRef.etat().connecte)) return null;
    try { const r = await httpRelais.requete({ methode: 'POST', url: SOURCE + '/api/app/media', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, corps: JSON.stringify({ chemins: [chemin] }) }, fetchOrigine);
      return r.status === 200 ? ((JSON.parse(r.texte).urls || {})[chemin] || null) : null; } catch (e) { return null; }
  };
  // (2.3.2) cinema, xerploxions… chargent un autre ploxion par <script src="/px/films/app.js"> : au labo ses bions sont déjà dans la page, ici il arrivait seul (« bion cinéma indisponible »)
  const appDe = MAGASIN ? null : async (id) => { if (window.jOSApps && window.jOSApps[id]) return true; if (!routeur || !(await installerSilencieux(id))) return false; await routeur.charger(id); return !!(window.jOSApps && window.jOSApps[id]); };
  installerImages({ W: window, source: SOURCE, labos, sonLocal, appDe, permet: (u) => mur.permet(u), signer: async (chemins) => {
    if (!(compteRef && compteRef.etat().connecte)) return {};
    const r = await httpRelais.requete({ methode: 'POST', url: SOURCE + '/api/app/media', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, corps: JSON.stringify({ chemins }) }, fetchOrigine);
    try { return r.status === 200 ? (JSON.parse(r.texte).urls || {}) : {}; } catch (e) { return {}; }
  }, avecJeton: async (url) => {
    const h = await enTetes();
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      const { CapacitorHttp } = await import('@capacitor/core');
      const r = await CapacitorHttp.get({ url, headers: h, responseType: 'blob' });
      if (r.status !== 200 || !r.data) return null;
      const type = (r.headers && (r.headers['Content-Type'] || r.headers['content-type'])) || 'image/png';
      return 'data:' + String(type).split(';')[0] + ';base64,' + r.data;
    }
    const r = await fetchOrigine(url, { headers: h }); if (!r.ok) return null;
    return URL.createObjectURL(await r.blob());
  }, media: async (chemin) => {   // ♫ (0.99.71, RS-7 « mon lecteur ne fonctionne pas ») un son du compte : signé par le labo, sinon ses octets avec le jeton
    const loc = sonLocal(chemin); if (loc) return loc;   // ⇩ (0.99.95) gardé sur le téléphone : sans réseau, sans compte
    if (!(compteRef && compteRef.etat().connecte)) return null;
    const u = await mediaSigne(chemin); if (u) return u;
    if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return null;
    const { CapacitorHttp } = await import('@capacitor/core');
    const r = await CapacitorHttp.get({ url: SOURCE + chemin, headers: await enTetes(), responseType: 'blob' });
    if (r.status !== 200 || typeof r.data !== 'string' || !r.data) return null;
    const type = String((r.headers && (r.headers['Content-Type'] || r.headers['content-type'])) || 'audio/mpeg').split(';')[0];
    if (/^text\/html/.test(type)) return null;   // la page de connexion, pas un son
    const bin = atob(r.data), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([b], { type }));
  }, octets: async (url) => {   // Aa (0.99.71) une police du labo, par le HTTP natif (le labo n'envoie pas d'en-tête CORS)
    if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return null;
    const { CapacitorHttp } = await import('@capacitor/core');
    const r = await CapacitorHttp.get({ url, headers: await enTetes(), responseType: 'arraybuffer' });
    if (r.status !== 200 || typeof r.data !== 'string' || !r.data) return null;
    const bin = atob(r.data), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b.buffer;
  } });
  reparerLabelsFichier({ W: window });   // ◫ (0.99.71) le bouton fichier des ploxions du labo (musique) : un <label> sur un champ caché
  // Aa (0.99.71, RS-7 « j'ai même pas les polices du vrai xer » ; RS-1, docs/LOT-DU-JOUR.md) le bion des polices du labo : il lit le boxion
  // ui/police, ui/police-titres, ui/police-pour et pose la police choisie (le xer, les titres, par ploxion, Monocraft pour les « / »).
  // Hors ligne : rien (la police de l'app reste) ; il garde son choix dans localStorage, donc il revient tout de suite au prochain démarrage.
  // (0.99.78, RS-1 : « Monocraft pour toutes les commandes /… ») la police des commandes (la palette, le filtre du xer), servie par le labo
  // (/fonts/monocraft.ttf) : chargée par le relais des polices (le HTTP natif, sans CORS) ; sans réseau, la police à chasse fixe du système
  try { if (window.FontFace && document.fonts) new window.FontFace('Monocraft', 'url(/fonts/monocraft.ttf)').load().then((f) => document.fonts.add(f)).catch(() => {}); } catch (e) { /* */ }
  if (!MAGASIN && !window.jOSPolice) { const s = document.createElement('script'); s.src = SOURCE + '/px/bion-app/jOSPolice.js'; s.async = true; s.onerror = () => s.remove(); document.head.appendChild(s); }
  window.jOSVerrou = creerVerrou();   // Face ID pour les ploxions
  // les fichiers de l'app : le fetch d'origine (jamais le relais) et jamais plus de 3 s (le démarrage n'attend jamais le réseau)
  const sous3s = (pr) => Promise.race([pr, new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), 3000))]);
  const lireJson = async (u, defaut) => { try { return await sous3s(fetchOrigine(u).then(r => r.json())); } catch (e) { bootLog('⚠ ' + u + ' : ' + e.message); return defaut; } };
  // ⬡ (0.99.106) le build de l'App Store : sans coord ni bother (src/app/magasin.js)
  const indexPack = filtrerPack(await lireJson('/ploxions/index.json', { ploxions: [] })), pack = indexPack.ploxions || [];
  const compat = await lireJson('/marketplace/compat.json', {});
  // ⬡ (0.53) les cadres du labo : un <iframe src="/wiki"> d'un ploxion vise le labo ; refusé par sa CSP → une carte « ouvrir »
  // 📖 (0.81) le wiki se lit dans l'app (src/app/wiki-natif.js) : l'article seul, gardé pour le hors ligne, les liens entre termes restent ici
  // 🔑 (0.83) le labo connecté tout seul : un passe à usage unique (POST /api/app/passe, ton jeton) → /app/entrer?passe=…&vers=… ;
  // le cadre du mode xerboxion, les cadres des ploxions et le navigateur intégré y passent (src/natif/connexion-labo.js)
  const connexionLabo = creerConnexionLabo({ source: SOURCE, labos, requete: (o) => httpRelais.requete(o), connecte: () => !!(compteRef && compteRef.etat().connecte), enLigne: () => navigator.onLine !== false });
  { const nav0 = window.jOSNatif.navigateur.bind(window.jOSNatif); window.jOSNatif.navigateur = async (u, ...r) => nav0(await connexionLabo.emballer(u), ...r); }
  const wikiNatif = creerWikiNatif({ source: SOURCE, ...(labos ? { connue: labos.canonique } : {}), http: creerHttp(window, async () => ({})), boxion, navigateur: (u) => window.jOSNatif.navigateur(u), vibrer: (x) => vibrer(x) });
  const cadres = creerCadresLabo({ source: SOURCE, labos, tete: (u) => creerHttp(window, async () => ({})).tete(u), navigateur: (u) => window.jOSNatif.navigateur(u), lecteur: wikiNatif, connecter: (c) => connexionLabo.adresse(c), interdit: MAGASIN });
  const depot = creerDepot({ magasin: MAGASIN, boxion, http: creerHttp(window, enTetes), estAdmin: () => !!(compteRef && compteRef.etat().admin), compat, packLocal: pack, lireLocal: async (id) => (await fetch('/ploxions/' + encodeURIComponent(id) + '/app.js')).text(),
    lireBionLocal: async (b) => { const r = await fetchOrigine('/bions/' + encodeURIComponent(b) + '.js'); if (!r.ok) throw new Error('bion absent'); return r.text(); },
    surMisAJour: (id) => { if (routeur) routeur.oublier(id); },
    surInstalle: (id, composes) => { if (routeur && composes && composes.length) setTimeout(() => installerDependances(composes).catch(() => {}), 500); } });   // ⧉ (0.81)   // ↻ (0.80) l'ancien code quitte la page : la prochaine ouverture lit le nouveau
  // ⬡ (0.82) les icônes du labo (/px/icones.json : retouches pour tous, les tiennes, les glyphes dessinés), avec ton jeton ; gardées hors ligne
  const iconesLabo = creerIconesLabo({ source: SOURCE, http: httpRelais, boxion });
  await iconesLabo.pret;
  if (!MAGASIN) poserIcone(window, { icones: iconesLabo, ploxion: (id) => (routeur ? routeur.catalogue().find((p) => p.id === id) : null) });   // ◇ (2.3.2)
  // ↻ (0.80) les mises à jour des ploxions : automatiques (par défaut), et ⚙ › Ploxions
  const maj = creerMisesAJour({ depot, boxion, routeur: () => routeur, signaler: (t) => routeur && routeur.signaler(t), apres: () => majAccueil(),
    completer: async () => { if (await iconesLabo.recharger().catch(() => false)) await majAccueil().catch(() => {}); return installerDependances((await depot.dependances()).map(x => x.id)); } });   // ⧉ (0.81) les dépendances qui manquent, à chaque vérification
  window.ploxi0nMaj = maj;
  // ⟳ (0.99.83) entre deux grands contrôles : toutes les 2 min, la version des ploxions installés ; ce qui a changé est relu, l'ouvert se recharge
  const majDirecte = creerMajDirecte({ depot, boxion, http: creerHttp(window, enTetes), source: SOURCE, routeur: () => routeur, signaler: (t) => routeur && routeur.signaler(t), apres: () => majAccueil() });
  window.ploxi0nMajDirecte = majDirecte;
  // les ploxions de base (index.json « base » : bother me pour les testeurs) : installés une fois, au premier lancement ; retirables ensuite
  const deja = (await boxion.get('reglages', 'base-installes')) || [];
  for (const id of (indexPack.base || []).filter(b => !deja.includes(b))) {
    try { await depot.installerLocal(id); deja.push(id); } catch (e) { console.warn('ploxion de base', id, e); }
  }
  await boxion.put('reglages', 'base-installes', deja);
  // ⬡ (2.0.1) le build de l'App Store : une nouvelle version de l'app repose les ploxions depuis son pack (ils n'ont pas d'autre mise à jour)
  if (MAGASIN && (await boxion.get('reglages', 'pack-version').catch(() => null)) !== VERSION) { await depot.aJour().catch(() => []); await boxion.put('reglages', 'pack-version', VERSION).catch(() => {}); }
  boot(50, deja.length + ' ploxions de base');
  // 0.8 : les bions TOUCHÉS (pas seulement déclarés) ; les ploxions installés avant sont complétés une fois, en ligne, sans bloquer le démarrage
  // (0.99.3) une seconde fois : les bions bannis par un 429 du labo (notés « absents » 7 jours) reviennent dans les ploxions installés sans eux
  // (0.99.6, RS-7 : « quand j'ouvre l'app ça freeze ») : plus jamais au démarrage ; 25 s après, en douceur (8 ploxions, une pause entre
  // chacun, seulement ceux à qui il manque des bions), et ainsi à chaque lancement tant qu'il en reste
  // (0.99.19, le bilan de santé) une troisième fois : jOS3D n'était pas reconnu comme un bion (un chiffre après « jOS ») et jOSApps.rs.mount pas
  // comme une dépendance ; tout l'index passe « à revoir » une fois (sans relire aucun code), la réparation fait le reste, 8 par lancement
  if (!(await boxion.get('reglages', 'bions-v5-revoir'))) { await depot.aRevoir().catch(() => 0); await boxion.put('reglages', 'bions-v5-revoir', { le: new Date().toISOString() }).catch(() => {}); }
  if (!(await boxion.get('reglages', 'bions-v5')) && navigator.onLine !== false) {
    window.setTimeout(() => depot.completerBions({ max: 8, pause: 400 }).then(r => { if (!r.reste) boxion.put('reglages', 'bions-v5', { le: new Date().toISOString(), n: r.length }); }).catch(() => {}), 25000);
  }
  let tuyauProche = null;   // (0.99.24) le tuyau de Proche, partagé avec le banc (sa sonde « Proche en vrai »)
  const internes = [
    // (0.67) les icônes comme dans le xer (le xerkion), et les ploxions natifs de l'app dans le marketplace (leur portée : natif)
    enregistrerMarketplace({ depot, vibrer, icone: (x) => svgXerkion(x, { style: prefs.lire().styleIcones }), internes: () => (routeur ? routeur.catalogue().filter(p => p.interne) : []), surChangement: () => majAccueil(), usage: () => boxion.get('usage', 'stats'), prefs: { lire: () => boxion.get('reglages', 'marketplace'), ecrire: (v) => boxion.put('reglages', 'marketplace', v) } }),
    enregistrerXerEnLigne({}),
    ...(MAGASIN ? [] : [enregistrerBanc({ boxion, version: VERSION, extras: {   // (0.99.24) les sondes des nouveaux bions : la radio, le vrai état de l'iPhone, le GPS
      tuyau: () => tuyauProche,
      systeme: () => (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? PloxiApple.systeme() : null),
      position: () => window.jOSNatif.position() } }),
    enregistrerTrackpad({}),   // ◇ (0.60) les essais du trackpad haptique
    enregistrerBancAnim({ boxion, version: VERSION, vibrer: (x) => vibrer(x), prefs })]),   // 🎞 (0.99.51) toutes les animations, à choisir au swipe ; ⬡ (2.0.1) les bancs d'essai ne partent pas sur l'App Store
  ];
  let raccourcis = null;
  async function majAccueil(o) {
    const installes = await depot.installes();
    // la catégorie vient du catalogue en cache (la vue « par catégorie » de l'accueil)
    const cat = new Map(((await depot.catalogue({ reseau: false }).catch(() => null)) || { items: [] }).items.map(x => [x.id, x]));
    // ⬡ (0.55) le xerkion d'un ploxion : celui du labo (registre), retouché par l'atelier de la personne (palette, cœur, koins, glyphe)
    const perso = (await boxion.get('reglages', 'apps-accueil-perso').catch(() => null)) || {};
    // ⬡ (0.82) le registre, puis les retouches du labo pour tous, puis les tiennes au labo, puis celles de l'atelier de l'app (src/app/icones-labo.js)
    const xk = (id) => { const o = Object.assign({}, (cat.get(id) || {}).xerkion, iconesLabo.tous(id), specPerso(iconesLabo.mien(id)), specPerso(perso[id])); return Object.keys(o).length ? o : null; };
    const liste = [...installes.map(p => ({ id: p.id, nom: p.nom, icone: p.icone, categorie: (cat.get(p.id) || {}).categorie || 'Autres', cat_icone: (cat.get(p.id) || {}).cat_icone || '📦', bions: p.bions || [], cat: (cat.get(p.id) || {}).cat || null, type: (cat.get(p.id) || {}).type || null, koins: (cat.get(p.id) || {}).koins, centre: (cat.get(p.id) || {}).centre || null, xerkion: xk(p.id) })),
      ...duBuild(internes).map(p => ({ categorie: 'ploxi0n', cat_icone: '◇', ...p })), ...(motsRef && !MAGASIN ? motsRef.ploxions() : [])];   // ◇ (0.99.95) les mots devenus ploxions
    routeur.majCatalogue(liste, o);
    if (raccourcis) raccourcis.publier(liste).catch(() => {});   // l'app Raccourcis et Siri proposent les ploxions installés
  }
  const compte = creerCompte({ boxion, http: creerHttp(window), labos, portier: acces }); compteRef0 = compte;
  // 🍏 (0.72) le social avec l'Apple ID (src/natif/social-apple.js) : « Continuer avec Apple » sur son écran de connexion, comptes j0bot
  const surveilles = new Map();
  // (0.84) ses appels à api.j0bot.ch passent par le HTTP natif : l'api ne répond pas en CORS à capacitor://localhost (jusqu'à son redéploiement)
  const reseauSocial = creerReseauLocal({ W: window });
  const fetchSocial = async (url, o = {}) => {
    const r = await reseauSocial.requete({ methode: o.method || 'GET', url, entetes: o.headers || {}, corps: o.body ? JSON.parse(o.body) : undefined, delai: 15000, essais: 1 });
    return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async () => r.json };
  };
  // (0.84) l'invitation du social qui a ouvert l'app (…?px=invite&code=…) : gardée 30 jours, pour « Continuer avec Apple »
  const invitationSocial = async () => { const g = await boxion.get('social', 'invitation').catch(() => null); return g && g.code && Date.now() - (g.le || 0) < 30 * 864e5 ? g.code : ''; };
  const social = { etat: () => sessionSocial(window), supprimer: () => supprimerCompteSocial({ W: window, fetch: fetchSocial }) };
  function socialApple(id) {
    if (!SOCIAUX.has(id)) return;
    const avant = surveilles.get(id); if (avant) avant();
    const hote = document.querySelector('.px-scene>.px-hote[data-ploxion="' + CSS.escape(id) + '"]'); if (!hote) return;
    surveilles.set(id, surveillerSocial({ W: window, hote, jetonApple: () => compte.jetonApple(), vibrer: (x) => vibrer(x), natif: () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()),
      fetch: fetchSocial, invitation: invitationSocial, oublier: () => boxion.del('social', 'invitation'),
      remonter: () => { if (routeur) routeur.ouvrir(id, { apple: String(Date.now()) }); } }));
  }
  // te connecter au labo, c'est lui ouvrir le mur : c'est toi qui le demandes, et l'écran le dit (⚙ › Compte)
  for (const k of ['connecter', 'connecterApple']) if (typeof compte[k] === 'function') { const brut = compte[k].bind(compte); compte[k] = (...a) => { if (!sansLabo) reglerModeConnecte(true); return brut(...a); }; }   // sans invitation : le mur ne s'ouvre qu'une fois le rang confirmé
  boot(62, 'ton compte');
  await compte.pret; compteRef = compte;
  { const e = compte.etat(); boot(64, e.connecte ? 'compte : ' + e.nom + ' · ' + e.palier : 'sans compte (tout reste ici)'); }
  if (navigator.onLine !== false) { compte.rafraichir().catch(() => {}); }
  if (!modeSurJs) mesBoxions.demarrer();
  // ⬡ (2.2.1) le labo change de main : on le dit, et les documents s'accordent tout de suite
  if (labos && !modeSurJs) { let qui = labos.courant(); labos.ecouter(() => { const o = labos.courant(); if (o === qui) return; qui = o; const nom = (x) => new URL(x).host;
    if (routeur && !sansLabo) routeur.signaler(o === SOURCE ? '⬡ ' + nom(SOURCE) + ' est de retour' : '⬡ ' + nom(SOURCE) + ' ne répond plus : ' + nom(o) + ' prend le relais'); if (distant.connecte()) mesBoxions.accorder({ fort: true }).catch(() => {}); }); labos.demarrer(); }
  // ouvert dans le navigateur d'un PC, servi par un téléphone : il demande le code une fois (src/natif/servir.js)
  setTimeout(() => venirDUnTelephone({ W: window, lire: (c, o) => fetchOrigine(c, o), mesBoxions }).then((x) => { if (x && (x.deja || x.ajoute)) return mesBoxions.accorder({ fort: true }); }).catch(() => {}), 1200);
    // le rang et « admin » à jour (un jeton expiré → déconnecté)
  const reglerModeConnecte = (v) => { if (v != null) { const avant = modeConnecte; modeConnecte = !!v && !sansLabo; mur.regler(modeConnecte); boxion.put('reglages', 'mode-connecte', modeConnecte); if (!avant && modeConnecte && compte.etat().connecte) mesBoxions.rejoindre().catch(() => {}); } return modeConnecte; };
  // 🎙 les vocaux : enregistrer, transcrire (iOS, le vocabulaire du xerboxion), garder ; jOSNatif.vocal pour les ploxions
  // 🏝 (0.91) les Live Activities : ce qui est en cours sur l'écran verrouillé et la Dynamic Island (src/natif/activites.js)
  const activites = creerActivites({ plugin: PloxiApple, boxion, natif: () => ploxiIci('PloxiApple'), actif: () => prefs.lire().activites !== false });
  window.jOSNatif.activite = { debut: (o) => activites.pour((routeur && routeur.courant()) || 'accueil').debut(o), maj: (o) => activites.pour((routeur && routeur.courant()) || 'accueil').maj(o), fin: () => activites.pour((routeur && routeur.courant()) || 'accueil').fin() };
  // ▦ (0.91) un widget par ploxion : jOSWidget.publier({ valeur, unite, sous, serie, bouton }) (src/natif/widgets-ploxions.js)
  const widgetsPx = creerWidgetsPloxions({ boxion, catalogue: () => (routeur ? routeur.catalogue() : []), courant: () => (routeur ? routeur.courant() : null),
    glyphePng: (p) => glyphePng(window, p),
    ecrire: async (k, v) => { if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return; const { Preferences } = await import('@capacitor/preferences'); await Preferences.set({ key: k, value: v }); } });
  // 🎛 (0.99.43) l'état des boutons du Centre de contrôle (Proche allumé, une balade en cours) : les Préférences « ploxi0n.controles » →
  // l'AppDelegate les copie dans l'App Group et recharge les contrôles (ControlCenter) → l'extension affiche « allumé » comme le Wi-Fi
  const etatCtl = { proche: false, balade: false, veille: false };
  const controles = (patch) => { Object.assign(etatCtl, patch); widgetsPx.ecrireBrut('ploxi0n.controles', JSON.stringify(etatCtl)); };
  window.jOSWidget = { publier: (d, id) => widgetsPx.publier(d, id), retirer: (id) => widgetsPx.retirer(id) };
  // ⚿ (02.12) le coffre dans le remplissage automatique d'iOS : le ploxion coffre partage son blob CHIFFRÉ (src/natif/coffre.js) → l'App Group
  //   → l'extension PloxionCoffre (option de build PLOXI0N_COFFRE) l'ouvre avec la phrase ou Face ID ; ◈ les passkeys qu'elle crée reviennent par ajouts()
  const coffreNatif = creerCoffre({ ecrire: (k, v) => widgetsPx.ecrireBrut(k, v),
    lire: async (k) => { if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return null; const { Preferences } = await import('@capacitor/preferences'); return (await Preferences.get({ key: k })).value; } });
  window.jOSCoffre = { partager: (b) => coffreNatif.partager(b), oublier: () => coffreNatif.oublier(), ajouts: () => coffreNatif.ajouts() };
  const vocal = creerVocal({ boxion, catalogue: () => (routeur ? routeur.catalogue() : []), vibrer: (x) => vibrer(x), ouvrir: (id, p) => routeurProxy.ouvrir(id, p),
    surEtat: (on) => { if (routeur) routeur.rafraichirHud(); if (on) activites.debut('vocal', { genre: 'vocal', titre: 'vocal', sous: 'j\'enregistre', glyphe: 'vocal', debut: Date.now() }); else activites.fin('vocal');
      if (!on) return miniDocks.retirer('vocal');   // ▤ 🎙 le vocal qui enregistre : ■ depuis l'accueil
      miniDocks.publier({ cle: 'vocal', titre: 'j\'enregistre…', icone: '🎙', enCours: true, fermable: false, sous: '■ pour arrêter et transcrire', ouvrir: () => vocal.basculer(), actions: [{ id: 'stop', icone: '■', nom: 'arrêter', faire: () => vocal.basculer() }] }); } });
  window.jOSNatif.vocal = vocal.api;
  // ⧗ les tsoins natifs : le composeur (dock, geste, Siri, jOSNatif.tsoin) et le journal ; connecté, ils partent aussi au boxion
  // 🏝 ☾ (0.91) dodo lance le chrono de la nuit sur l'écran verrouillé, réveil l'arrête ; ▦ le widget du journal : les tsoins du jour
  // ◎ (0.99.97, RS-7 : « surtout envoyer direct les tsoins à l'akinator ») le devin du labo (jOSDevin, servi seul pour ploxi0n), chargé au lancement :
  // chaque tsoin lui part tout de suite, chaque ploxion ouvert est un geste qu'il apprend en direct (src/natif/vers-devin.js)
  const versDevin = creerVersDevin({ W: window, source: SOURCE, charger: !MAGASIN }); window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.versDevin = versDevin;
  const surTsoin = async (e) => {
    versDevin.tsoin(e);
    if (e.genre === 'dodo') activites.debut('dodo', { genre: 'tsoin', ploxion: 'journal-tsoins', titre: 'dodo', sous: 'bonne nuit · réveil pour l\'arrêter', glyphe: 'dodo', debut: Date.now() });
    if (e.genre === 'reveil') activites.fin('dodo');
    const jour = new Date().toDateString(), l = await tsoinNatif.liste(500).catch(() => []), n = l.filter(t => new Date(t.le || t.t).toDateString() === jour).length;
    widgetsPx.publier({ valeur: String(n), unite: 'tsoin' + (n > 1 ? 's' : ''), sous: 'aujourd\'hui · ' + String(e.d || e.genre).slice(0, 40), bouton: { titre: '+ tsoin', params: { nouveau: '1' } } }, 'journal-tsoins').catch(() => {});
  };
  const tsoinNatif = creerTsoinNatif({ boxion, vibrer: (x) => vibrer(x), vocal, contexte: () => (routeur ? routeur.courant() : null), surTsoin: (e) => { surTsoin(e).catch(() => {}); },
    distant: () => (mesBoxions.actif() ? window.jOSBoxion : null) });
  internes.push(tsoinNatif.ploxion);
  // ⧗● (0.99.96) l'enregistreur de tsoins de gestes : le format de xb.enregistrer du labo, rejouable ici et là-bas ; gardé comme les tsoins natifs
  const gestes = creerGestes({ W: window, boxion, vibrer: (x) => vibrer(x), courant: () => (routeur ? routeur.courant() : null), ouvrir: (id) => routeurProxy.ouvrir(id),
    distant: () => (mesBoxions.actif() ? window.jOSBoxion : null),
    journal: (texte) => tsoinNatif.enregistrer({ texte, genre: 'fait' }), apprendre: (ts) => versDevin.tsoin(ts),
    copier: (t) => window.jOSNatif.copier(t), partager: window.jOSNatif.natif ? (t) => window.jOSNatif.partager({ texte: t, titre: 'un tsoin de gestes' }) : null });
  internes.push(gestes.ploxion); window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.gestes = gestes;
  // ▤ ≈ (0.88) le lot de ploxions de RS-7 : le système (btop) et les ambiances (Blanket), dans l'app, hors ligne
  const natifLot = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  // (0.99.32) Android : aucun plugin Swift ; chaque plugin de l'app se demande avant d'être appelé (ploxiIci), sinon le ploxion vit sans
  const appleIci = natifLot && ploxiIci('PloxiApple');
  internes.push(atelier.ploxion);
  internes.push(creerPasse({ W: window, boxion, vibrer: (x) => vibrer(x), ouvrir: (id) => routeurProxy.ouvrir(id), catalogue: () => (routeur ? routeur.catalogue() : []), glyphe: (p) => glyphePloxion(p),
    revenir: (etat) => prefs.regler(etat),   // § revenir à un instant du xer
    xerboxion: async () => { const r = await httpRelais.requete({ methode: 'GET', url: SOURCE + '/api/app/tsoins?portee=xerboxion', headers: { Accept: 'application/json' } }, fetchOrigine); if (r.status !== 200) return []; const d = JSON.parse(r.texte || '{}'); return Array.isArray(d.tsoins) ? d.tsoins : []; } }).ploxion);
  // ◈ ⟳ (2.1.0) les plugions du téléphone, et la partie web prise chez ton boxion ; jamais dans la version App Store
  const majWeb = MAGASIN ? null : creerMaj({ plugin: natifLot && ploxiIci('PloxiMaj') ? PloxiMaj : null, boxions: () => mesBoxions.liste(), version: VERSION });
  if (!MAGASIN) internes.push(creerPlugionsPage({ W: window, liste: plugionsNatifs, maj: majWeb, version: VERSION, vibrer: (x) => vibrer(x), ploxions: () => (routeur ? routeur.catalogue() : []), apercu: natifLot ? (o) => PloxiApple.apercu(o) : null }).ploxion);
  internes.push(creerSysteme({ W: window,
    systeme: appleIci ? () => PloxiApple.systeme() : null,
    appareil: natifLot ? async () => { const { Device } = await import('@capacitor/device'); const i = await Device.getInfo(); return { model: i.model, operatingSystem: i.operatingSystem, osVersion: i.osVersion, memUsed: i.memUsed }; } : null,
    batterie: natifLot ? () => window.jOSNatif.batterie() : null, reseau: natifLot ? () => window.jOSNatif.reseau() : async () => ({ connecte: navigator.onLine !== false }),
    sonder: () => httpRelais.tete(SOURCE + '/favicon.ico'),
    ploxions: () => ({ vivants: routeur ? routeur.vivants() : [], endormis: routeur && routeur.endormis ? routeur.endormis() : [] }),
    ouvrir: (id) => routeurProxy.ouvrir(id) }).ploxion);
  // ◷ ᛒ (0.99.20) la veille en arrière-plan et le Bluetooth bas niveau, pour les ploxions internes ET ceux du labo (mappion, Autour, Proche)
  if (natifLot) { try { if (ploxiIci('PloxiVeille')) poserVeille(window, creerVeille({ plugin: PloxiVeille, activites: () => prefs.lire().activites !== false, quand: (on) => controles({ balade: on }), quandVeille: (on) => controles({ veille: on }) })); if (ploxiIci('PloxiOndes')) window.jOSOndes = creerOndes({ plugin: PloxiOndes }); } catch (e) { /* le reste de l'app vit sans */ } }
  // ◉ (0.99.1) Proche, l'ultimate Bluetooth : les téléphones autour, sans internet (MultipeerConnectivity sur l'iPhone, un BroadcastChannel ailleurs)
  tuyauProche = creerTuyauProche({ W: window, plugin: natifLot && ploxiIci('PloxiProche') ? PloxiProche : null, ble: natifLot && ploxiIci('PloxiBLE') ? PloxiBLE : null, ensemble: window.jOSNatif.peut && window.jOSNatif.peut('ensemble') ? window.jOSNatif.ensemble : null });
  const proche = creerProche({ surEnsemble: () => routeurProxy.ouvrir('proche'), garde: creerGarde({ boxion, defaut: MAGASIN }), assistance: ASSISTANCE, W: window, boxion, vibrer: (x) => vibrer(x), tuyau: tuyauProche, position: () => window.jOSNatif.position(), ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u),
    activite: { debut: (o) => { controles({ proche: true }); return activites.debut('proche', { ...o, genre: 'proche', ploxion: 'proche' }); }, maj: (o) => activites.maj('proche', o), fin: () => { controles({ proche: false }); return activites.fin('proche'); } } });   // 🏝 (0.99.43)
  if (window.jOSVeilleNatif) window.jOSVeilleNatif.etat().then(r => controles({ balade: !!(r && r.balade), veille: !!(r && r.actif) })).catch(() => {}); else controles({});   // 🎛 l'état réel au lancement (une balade survit à l'app tuée)
  // 🗺 (0.99.59, RS-7 : « pour le mappion, la mini map pour voir les zones autour ») : les zones de la veille → « ploxi0n.carte » (l'App Group) →
  // le widget de mappion les dessine sur une vraie carte (MKMapSnapshotter). Au lancement, au retour dans l'app, à chaque visite notée.
  const carteWidget = (() => { let der = 0; return (force) => {
    const V = window.jOSVeilleNatif; if (!V || (!force && Date.now() - der < 10 * 60e3)) return; der = Date.now();
    V.lire(Date.now() - 60 * 864e5).then(({ points, visites }) => {
      const r = zonesVeille({ visites, points: points.slice(-50), maintenant: Date.now() });
      // ◌ (0.99.73) le septax : la zone où tu es (la plus proche qui te contient), pour la prédiction
      if (r.moi) { const d = (z) => Math.hypot((z.lat - r.moi.lat) * 111e3, (z.lng - r.moi.lng) * 111e3 * Math.cos(r.moi.lat * Math.PI / 180)); const z = r.zones.filter(z => d(z) <= Math.max(z.rayon || 0, 150)).sort((a, b) => d(a) - d(b))[0]; septaxZone(z ? (z.nom || (z.lat.toFixed(3) + ',' + z.lng.toFixed(3))) : null); }
      if (!r.moi && !r.zones.length) return;
      widgetsPx.ecrireBrut('ploxi0n.carte', JSON.stringify({ ...r, le: Date.now() }));
    }).catch(() => {});
  }; })();
  if (window.jOSVeilleNatif) { carteWidget(true); window.jOSVeilleNatif.sur('visite', () => carteWidget(true)); }
  // ▦ (0.99.78, RS-7 coord #2258 ; le plan de RS-1) l'agenda du widget : les prochains évènements du calendrier du labo → « ploxi0n.agenda »
  const agendaPx = MAGASIN ? null : creerAgendaPx({ W: window, boxion, vibrer: (x) => vibrer(x), reveil: { ajouter: (a) => window.ploxi0n.reveil.ajouter(a), liste: () => (window.ploxi0n.reveil ? window.ploxi0n.reveil.alarmes() : []) }, surEvenements: () => { setTimeout(() => agendaWidget.maj().catch(() => {}), 0); }, tsoin: (t) => tsoinNatif.enregistrer({ ...t, genre: 'fait' }) });
  if (agendaPx) internes.push(agendaPx.ploxion);
  const agendaWidget = creerAgenda({ ici: () => (agendaPx ? agendaPx.enSilence() : Promise.resolve([])), fetch: (u, o) => window.fetch(u, o), ecrire: (t) => widgetsPx.ecrireBrut('ploxi0n.agenda', t), connecte: () => modeConnecte && compte.etat().connecte && navigator.onLine !== false });
  // ⌚ (2.2.0) la montre : ses tsoins arrivent, le présent y part (l'agenda du widget, les tsoins du jour, le soleil)
  const lireWidget = async (k) => { try { const { Preferences } = await import('@capacitor/preferences'); return JSON.parse((await Preferences.get({ key: k })).value); } catch (e) { return null; } };   // ce que lisent déjà les widgets
  const montre = MAGASIN ? null : creerMontre({ W: window, enregistrer: (t) => tsoinNatif.enregistrer(t), surArrivee: (n) => { if (routeur) routeur.signaler('⧗ ' + n + ' tsoin' + (n > 1 ? 's' : '') + ' de ta montre'); },
    donnees: async () => pourMontre({ ev: ((await lireWidget('ploxi0n.agenda')) || {}).evenements || [], tsoins: await tsoinNatif.liste(200).catch(() => []), soleil: await lireWidget('ploxi0n.soleil') }) });
  if (montre) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') montre.poser(); else montre.relever().catch(() => {}); }); setTimeout(() => montre.poser(), 16000); }
  setTimeout(() => agendaWidget.maj().catch(() => {}), 12000); setInterval(() => agendaWidget.maj().catch(() => {}), 30 * 60e3);
  // ✦ (0.99.97, RS-7 : « remplacer tout mon écran par des widgets ploxi0n […] horloge, tempion, lever et coucher de soleil, météo, mappion ») ce que
  // les widgets de l'écran d'accueil lisent : le soleil (calculé ici, 14 jours), la météo (WeatherKit), le tempion (src/natif/accueil-widgets.js)
  const widgetsAccueil = creerWidgetsAccueil({ boxion, ecrire: async (k, v) => widgetsPx.ecrireBrut(k, v), position: () => window.jOSNatif.position(),
    meteo: natifLot ? (pos) => window.jOSNatif.meteo(pos) : null });
  setTimeout(() => widgetsAccueil.maj().catch(() => {}), 9000); setInterval(() => widgetsAccueil.maj().catch(() => {}), 30 * 60e3);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') widgetsAccueil.maj().catch(() => {}); });
  window.addEventListener('online', () => agendaWidget.maj().catch(() => {}));
  // ◌ (0.99.73) le septax : l'activité du moment (CoreMotion, la dernière des 15 minutes), relue toutes les 5 minutes
  const septaxActivite = () => { const V = window.jOSVeilleNatif; if (!V || !V.activites) return; V.activites({ depuis: Date.now() - 15 * 60e3 }).then(l => { const a = l && l.length ? l[l.length - 1] : null; septaxAct(a ? a.m : null); }).catch(() => {}); };
  septaxActivite(); setInterval(septaxActivite, 5 * 60e3);
  internes.push(proche.ploxion);
  // ≋ (0.99.4) le synthé : des jOSKnob, des pads, une boucle (RS-7 : « qu'on puisse commencer à faire du son avec des knobs »)
  internes.push(creerSynthe({ W: window, boxion, vibrer: (x) => vibrer(x), proche }).ploxion);   // (0.99.10) jouer à plusieurs : le son part dans Proche
  // ⌖ (0.99.9) Autour : les lieux d'OpenStreetMap autour de toi, en continu (RS-7 à Zurich : « des toilettes direct ; propositions selon mon vecteur xerion »)
  const autour = creerAutour({ W: window, boxion, vibrer: (x) => vibrer(x), http: { get: (u, o) => httpRelais.get(u, o) }, position: () => window.jOSNatif.position(),
    ouvrirLien: (u) => (window.jOSNatif && window.jOSNatif.ouvrirLien ? window.jOSNatif.ouvrirLien(u) : window.open(u, '_blank')), usage: () => boxion.get('usage', 'stats'),   // 🎛 (0.99.43) gardé : le bouton « Toilettes » du Centre de contrôle
    // ◉ (0.99.59) Autour en direct : sa Live Activity, et les potes de Proche (qui partage, à quelle distance)
    activite: { debut: (o) => activites.debut('autour', { ...o, genre: 'autour', ploxion: 'autour' }), maj: (o) => activites.maj('autour', o), fin: () => activites.fin('autour') },
    potes: () => { const x = proche.potes(); return { partage: !!x.partage, positions: x.positions || [] }; } });
  internes.push(autour.ploxion);
  const ambiancesApi = creerAmbiances({ W: window, boxion, vibrer: (x) => vibrer(x), activite: { debut: (o) => activites.debut('ambiances', { genre: 'minuteur', ploxion: 'ambiances', glyphe: 'ambiances', ...o }), fin: () => activites.fin('ambiances') } });
  internes.push(ambiancesApi.ploxion);
  // ⌂ (0.99.32, RS-7 : « sur Android, ploxion utilisable comme launcher ») l'écran d'accueil d'Android et les applis du téléphone (PloxiAccueil.java)
  document.documentElement.setAttribute('data-px-plateforme', plateforme());
  // ▭ (0.99.80, RS-7 « le trippion complètement buggé sur Android ») Android : SystemBars de Capacitor donne les marges en --safe-area-inset-*
  // (env() n'y est juste qu'avec une WebView 140 ou plus) ; l'app lit la variable d'abord (app.css), les ploxions du labo sont réécrits à la volée
  installerZonesSures({ W: window, android: plateforme() === 'android' });
  // ✺ (0.99.81, RS-7 « l'écran est juste freeze ») la fractale du trippion calculait 24 images d'avance sur le fil principal : sa taille à la mesure du téléphone
  installerFractaleDouce({ W: window, journal: (m) => { try { console.info('[ploxi0n] ' + m); } catch (e) { /* */ } } });
  const accueilAndroid = creerAccueil({ plugin: natifLot && ploxiIci('PloxiAccueil') ? PloxiAccueil : null });
  if (accueilAndroid.dispo()) { window.jOSAccueil = accueilAndroid; internes.push(creerApplis({ W: window, accueil: accueilAndroid, vibrer: (x) => vibrer(x) }).ploxion); }
  // ▸ (0.99.33, RS-7 : « le xerboxion en entier, avec xb ») l'agent xb : ce téléphone devient un appareil du labo (src/bions/xb-agent.js)
  let nomXb = 'ploxi0n · ' + plateforme();
  if (natifLot) window.jOSNatif.appareil().then((i) => { nomXb = 'ploxi0n · ' + (i.modele || plateforme()); }).catch(() => {});
  const coffreXb = { lire: () => (window.jOSVerrou ? window.jOSVerrou.lire('xb.jeton', 'allumer l\'agent xb') : null), garder: (j) => window.jOSVerrou.garder('xb.jeton', j), oublier: () => window.jOSVerrou.oublier('xb.jeton') };
  const infosXb = async () => { const [a, b, r] = await Promise.all([natifLot ? window.jOSNatif.appareil().catch(() => ({})) : {}, natifLot ? window.jOSNatif.batterie().catch(() => ({})) : {}, window.jOSNatif.reseau ? window.jOSNatif.reseau().catch(() => ({})) : {}]);
      return { systeme: [a.systeme, a.version].filter(Boolean).join(' '), modele: a.modele || '', batterie: b.niveau != null ? Math.round(b.niveau * 100) + ' %' + (b.enCharge ? ' (en charge)' : '') : '', wifi: r.type || '', mode: 'ploxi0n ' + VERSION, ploxion: (routeur && routeur.courant()) || 'accueil', ...(xionRef ? xionRef.infos() : {}) }; };   // ⌁ vpn_cle : le hub t'ajoute
  const agentXb = creerAgentXb({ requete: async (q) => { const r = await httpRelais.requete(q, fetchOrigine); if (labos && labos.courant() !== SOURCE && (r.status === 401 || r.status === 403)) throw new Error('ce labo de secours ne connaît pas cet appareil'); return r; }, coffre: coffreXb, source: SOURCE, nom: () => nomXb, version: VERSION, os: plateforme(),
    ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u),
    infos: infosXb,
    cmds: creerCommandesXb({ ouvrir: (id) => routeurProxy.ouvrir(id), ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u), accueil: () => routeur.accueil(),
      plein: (on) => { if (routeur && routeur.courant() && !!routeur.plein() !== !!on) routeur.etat(); },
      notifier: (t) => window.jOSNatif.notifier({ titre: 'xerboxion', texte: t }), signaler: (t) => routeur && routeur.signaler(t), etat: () => agentXb.etat(),
      infos: infosXb,
      scanner: window.jOSOndes ? async (sec) => { await window.jOSOndes.scanner(); await new Promise(r => setTimeout(r, sec * 1000)); window.jOSOndes.arreter(); return window.jOSOndes.appareils(); } : null }) });
  window.jOSXb = agentXb;
  const appareilXb = creerAppareilXb({ W: window, agent: agentXb, boxion, vibrer: (x) => vibrer(x) });
  internes.push(appareilXb.ploxion);
  // 🚗 (0.99.31, RS-7 : « ploxion sur CarPlay ») seulement si le Swift est compilé (option PLOXI0N_CARPLAY) : sinon rien ne change
  if (natifLot && window.Capacitor && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable('PloxiCarPlay')) {
    const ambCar = ambiancesSansEcran({ W: window });
    window.ploxi0n_carplay = creerCarPlay({ W: window, plugin: PloxiCarPlay,
      modele: () => modeleCarPlay({ potes: proche.potes(), sons: SONS_AMB, volumes: ambiancesApi.etat().volumes }),
      agir: (id) => { if (id === 'sons:couper') ambCar.couper(); else if (id.startsWith('son:')) ambCar.basculer(id.slice(4), ambiancesApi.etat().volumes); },
      // ♫ (0.99.103, « CarPlay Audio App » accordé le 02.12) la musique hors ligne dans la voiture : la bibliothèque part au Swift, qui la joue
      // lui-même ; quand la voiture joue, les lecteurs de la page se taisent (une musique à la fois)
      musique: () => (horsLigneRef && horsLigneRef.lu() ? musiqueCarPlay(horsLigneRef.listes(), horsLigneRef.titres()) : null),
      surMusique: (e) => { if (!e || e.etat !== 'joue') return; if (horsLigneRef) horsLigneRef.pausePage(); try { const M = window.jOSMusique; if (M && M.pause) M.pause(); } catch (er) { /* */ } } });
  }
  // ◈ (0.98) un ploxion vu de près : son code, ses bions ; son flux (entrées, sorties) ; (0.99.17) le flux gardé par version (memoFlux)
  const inspecteur = async (id) => { const p = await boxion.get('ploxions', id).catch(() => null), c = routeur ? routeur.catalogue().find(x => x.id === id) : null, code = (p && p.js) || '';
    return { id, nom: (p && p.nom) || (c && c.nom) || id, code, bions: bionsDuCode(code, (p && p.bions) || []) }; };
  const fluxCalcule = (i) => { const f = fluxDe({ id: i.id, code: i.code, bions: i.bions, cores: CORES }), d = FLUX_INTERNES[i.id]; if (d) { f.entrees.push(...d.e.map(canal => ({ canal, doc: '', sur: 'core' }))); f.sorties.push(...d.s.map(canal => ({ canal, doc: '', sur: 'core' }))); } return f; };
  const memoFlux = new Map();
  const cleFlux = (p) => String(p.hash || '') + '|' + String(p.maj || p.installe || '');
  depot.surEcrit = (id, p) => { const code = p.js || '', f = fluxCalcule({ id, code, bions: bionsDuCode(code, p.bions || []) }); f.nom = p.nom || id;
    const rec = { h: cleFlux(p), f: JSON.parse(JSON.stringify(f)) }; memoFlux.set(id, rec); boxion.put('flux', id, rec).catch(() => {}); };
  // ▦ (0.90) la map du xerboxion en carrés : les hubs du labo (/px/xerkions.json) et les tiens, une balade de portail en portail ; en créer
  internes.push(creerMap({ boxion, vibrer: (x) => vibrer(x), enLigne: () => navigator.onLine !== false,
    charger: async () => { const r = await httpRelais.get(SOURCE + '/px/xerkions.json', { headers: { Accept: 'application/json' } }); if (r.status !== 200) throw new Error('map : ' + r.status); const d = JSON.parse(r.texte || '{}'); return Array.isArray(d.items) ? d.items : []; },
    ploxions: () => (routeur ? routeur.catalogue().filter(p => !p.interne || p.id === 'journal-tsoins') : []), ouvrir: (id) => routeurProxy.ouvrir(id), usage: () => boxion.get('usage', 'stats'),
    // ◈ (0.98) le zoom de fractale jusqu'aux neurones : un ploxion (son code, ses bions), un bion (son API, qui l'appelle)
    // (0.99.5, RS-7 : « quand on zoome sur un ploxion, il faut qu'on puisse voir son bion ») : ses bions = ceux notés à l'installation + tous ceux
    // que son code touche (jOSBoxion, jOSNatif… compris : l'app les fournit, ce sont des bions aussi)
    inspecter: inspecteur,
    flux: fluxCalcule,
    bionInfo: async (nom) => {
      if (!/^jOS/.test(nom)) {   // (0.99.5) le CŒUR d'un ploxion : son propre code est son bion
        const p = await boxion.get('ploxions', nom).catch(() => null), c = routeur ? routeur.catalogue().find(x => x.id === nom) : null, js = (p && p.js) || '';
        const api = [...new Set([...js.matchAll(/\b(manifest|mount|unmount|describe|shareParams|onParams|ready|reprendre|commande|params)\s*[:(]/g)].map(m => m[1]))];
        return { nom, js, coeur: true, utilisePar: [nom], api, role: (c && c.description) || 'le cœur de ' + ((c && c.nom) || nom) + ' : son code, ce qu\'il enregistre, ce qu\'il touche', glyphe: '', bions: bionsDuCode(js, (p && p.bions) || []) };
      }
      const x = await boxion.get('bions', nom).catch(() => null), l = await depot.bions().catch(() => []), r = BIONS_LABO[nom] || {}, js = (x && x.js) || '';
      return { nom, js, utilisePar: (l.find(b => b.nom === nom) || {}).utilisePar || [], api: r.api || [], role: r.role || '', glyphe: r.glyphe || '', bions: bionsDuCode(js, []).filter(b => b !== nom) };
    },
    neurone: { html: neuroneHtml, axones: poserAxones, synapses: synapsesEntre }, tous: () => (routeur ? routeur.catalogue().filter(p => p.id !== 'map') : []),
    // (0.99.17) le flux d'un ploxion (ses entrées, ses sorties) ne change qu'avec sa version : calculé UNE fois, gardé (mémoire + boxion « flux »).
    // Mesuré au faux iPhone (120 ploxions de 600 Ko) : la map relisait en fond le code entier de 60 ploxions à chaque retour à l'accueil.
    fluxGarde: async (id) => {
      const e = (await depot.installes().catch(() => [])).find(x => x.id === id), h = e ? cleFlux(e) : 'interne|' + VERSION;
      const m = memoFlux.get(id); if (m && m.h === h) return m.f;
      const g = await boxion.get('flux', id).catch(() => null); if (g && g.h === h) { memoFlux.set(id, g); return g.f; }
      const i = await inspecteur(id), f = fluxCalcule(i); f.nom = i.nom; const rec = { h, f: JSON.parse(JSON.stringify(f)) }; memoFlux.set(id, rec); boxion.put('flux', id, rec).catch(() => {}); return rec.f;
    } }).ploxion);
  // ⧗ (0.86) les tsoins de l'iPhone remontent à ton boxion (si tu le choisis : ⚙ › Réseau) ; « me demander un tsoin » après une session
  const remontee = creerRemontee({ boxion, distant: mesBoxions.distant, signaler: (t) => routeur && routeur.signaler(t),
    proposer: ({ minutes }) => miniDocks.publier({ cle: 'tsoin-session', titre: 'un tsoin de ta session ?', icone: '⧗', sous: minutes + ' min dans l\'app, juste avant ta pause', ouvrir: () => { miniDocks.retirer('tsoin-session'); tsoinNatif.ouvrir({ texte: '' }); },
      actions: [{ id: 'noter', icone: '⧗', nom: 'noter', faire: () => { miniDocks.retirer('tsoin-session'); tsoinNatif.ouvrir({ texte: '' }); } }] }) });
  // 📦 le gestionnaire : les ploxions installés, leur place, leurs bions
  internes.push(enregistrerGestion({ depot, vibrer: (x) => vibrer(x), icone: (p) => svgXerkion(p, { style: prefs.lire().styleIcones }), ouvrir: (id) => routeurProxy.ouvrir(id), retirer: async (id) => { await routeur.retirerPloxion(id); await majAccueil(); } }));
  // ❤ la santé : Apple Santé lue sur le téléphone (le ploxion « Santé ») ; jOSNatif.sante pour les ploxions, sur accord
  const sante = creerSante({ boxion, vibrer: (x) => vibrer(x), courant: () => (routeur ? routeur.courant() : null),
    distant: () => (mesBoxions.actif() ? window.jOSBoxion : null),   // ☁ le résumé sur ton boxion (si activé)
    valeur: (k, t, v) => (raccourcis ? raccourcis.valeur(k, t, v) : Promise.resolve()) });
  // ◈ le cube des widgets : six infos des bions (les valeurs), et la dernière inclinaison du téléphone
  const cube = creerCube({ boxion, valeurs: () => (raccourcis ? raccourcis.toutes() : {}) });
  internes.push(sante.ploxion);
  internes.push(creerChillSynth({ boxion, vibrer: (x) => vibrer(x) }).ploxion);
  // ▣ (0.67) dans le cube : l'écran est la face ouverte ; les cinq autres, des xers ; l'intérieur, à peupler
  internes.push(creerCubeInterieur({ boxion, vibrer: (x) => vibrer(x), liste: () => (routeur ? routeur.listeCarte() : []), vivants: () => (routeur ? routeur.vivants() : []), tsoins: () => tsoinNatif.liste(8),
    aller: (id) => routeurProxy.ouvrir(id), icone: (p) => p.icone || svgXerkion(p, { style: prefs.lire().styleIcones }), glyphe: (n) => G(n) }).ploxion);   // ≋ (0.64) chill-synth, phase 1 : le son en arrière-plan
  // 🥼 labo-cape (0.50, lot L1) : la blouse RS-7 en BLE, ou sa simulation (le moteur de cape-core)
  internes.push(creerCape({ boxion, vibrer: (x) => vibrer(x) }).ploxion);
  // ◬ (0.71) le koin du ion : ses dossiers (ion, 3ion, seption, nexus) semés dans les hubs perso du labo, la balade entre les réels
  semerKoinIon({ W: window, boxion }).catch(() => {});
  // 🌍 (0.71) le terrax : le Pokémon Go du nexus (le terrion, l'AR, ta chambre, les quêtes) — docs/TERRAX.md
  // le nexus : le protocole de jOSNexus (labo), relayé par le shim en mode connecté ; hors ligne, 503 et le terrax le dit
  // 🤖 (0.75) XERB0T · le contrôleur : Home Assistant, WLED, ESPHome, Tasmota, les Pi, les boxions, les Arduino/ESP (HTTP, Bluetooth), HomeKit ;
  // le réseau local en natif (CapacitorHttp sans le jeton du labo, Bonjour) ; chaque lumière, chaque prise sur le bus xerbot v1 du labo
  const reseauLocal = creerReseauLocal({ W: window, plugin: PloxiApple });
  const controleur = creerControleur({ W: window, boxion, reseau: reseauLocal, vibrer: (x) => vibrer(x) });
  internes.push(controleur.ploxion);
  window.jOSXerbotReel = { devices: () => controleur.api.devices(), etat: (id) => controleur.api.etat(id) };
  // ◈ (0.99.98, RS-7 : « en tant que xeroction je dois contrôler tous les xerbots et les cubions depuis ploxi0n ») le xer de xerbot : les xerbots du
  // labo (les appareils xb : la base au pavé, leurs commandes, leurs capteurs), les appareils du contrôleur, les cubions (src/lot/xer-xerbot.js).
  // Le labo par le fetch de l'app : en mode connecté, la route part au labo avec ton compte (le shim).
  const requeteLabo = async (methode, chemin, corps) => {
    const r = await window.fetch(chemin, { method: methode, headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined });
    let data = null; try { data = await r.json(); } catch (e) { data = null; }
    return { status: r.status, data };
  };
  const xerXerbot = creerXerXerbot({ W: window, requete: requeteLabo, controleur: controleur.api, vibrer: (x) => vibrer(x), ouvrir: (id) => routeurProxy.ouvrir(id),
    cubions: async () => {
      try { const r = await requeteLabo('GET', '/cubions.json'); const l = r.data && Array.isArray(r.data.cubions) ? r.data.cubions : null; if (l) { boxion.put('reglages', 'cubions-labo', l).catch(() => {}); return l; } } catch (e) { /* hors ligne : la dernière liste */ }
      return (await boxion.get('reglages', 'cubions-labo').catch(() => null)) || [];
    },
    // la console du cubion (le ploxion « cubion » du labo) lit window.jOSCubion : ses membres montés ensemble
    ouvrirCubion: (c) => { window.jOSCubion = { id: c.id, name: c.name || c.id, icon: '⬡', members: (c.members || []).slice(0, 12) }; routeurProxy.ouvrir('cubion', { c: c.id }); } });
  internes.push(xerXerbot.ploxion);
  // ◇ (2.0.6, RS-7 : « mtn le bion-1 […] tout le ui de bion-1 ») le bion par le réseau local, son cerveau en Rust ; le cœur n'est chargé qu'à l'ouverture
  let coeurRust = null; const chargerRust = () => (coeurRust = coeurRust || import('./coeur/rust.js').then((m) => m.chargerCoeur('coeur/ploxi_coeur.wasm')).catch((e) => { coeurRust = null; throw e; }));
  const bionDirect = creerBionDirect({ W: window, boxion, requete: (q) => reseauLocal.requete(q), plugin: ploxiIci('PloxiReseau') ? PloxiReseau : null, vibrer: (x) => vibrer(x),
    coeur: chargerRust,
    ouvrirNatif: (id) => import('./bions/natifs-rust.js').then((m) => m.ouvrirNatifs({ W: window, id })) });
  internes.push(bionDirect.ploxion);
  // ◈ (2.0.9, RS-7 relayé par RS-B) le téléphone couché : le wormion à gauche, le portion à droite, le bion au milieu
  internes.push(creerModeBion({ W: window, coeur: chargerRust, bion: bionDirect, ploxions: () => (routeur ? routeur.catalogue() : []), ouvrir: (id) => routeurProxy.ouvrir(id), quitter: () => routeur && routeur.accueil(), vibrer: (x) => vibrer(x) }).ploxion);
  // ⧗ (2.0.7, RS-7 : « trier tout, partout […] les endroits de ce moment-là, le son qui a été écouté ») l'epsylaeu : ses sources restent sur ce téléphone
  const sourcesEp = creerSources({ boxion, lire: (c) => fetchOrigine(c), tsoins: () => tsoinNatif.liste(5000), veille: () => window.jOSVeilleNatif || null, galerie: natifLot && ploxiIci('PloxiGalerie') ? PloxiGalerie : null });
  maintenant.api.ecouter((x) => { sourcesEp.noter(x).catch(() => {}); });
  internes.push(creerEpsylaeu({ W: window, coeur: chargerRust, sources: sourcesEp, vibrer: (x) => vibrer(x), ouvrir: (id) => routeurProxy.ouvrir(id), connait: (id) => !!(routeur && routeur.connait(id)),
    jouer: (t) => window.ploxi0n.commande && window.ploxi0n.commande('/joue ' + t), maps: window.jOSNatif && window.jOSNatif.carte ? (o) => window.jOSNatif.carte.ouvrir(o) : null }).ploxion);
  // ◎ (2.0.8, RS-7 : « un appareil scanner qui détecte les objets et trouve les instructions pour n'importe quoi ») les yeux restent sur le téléphone
  internes.push(creerScanner({ W: window, coeur: chargerRust, boxion, vibrer: (x) => vibrer(x), oeil: creerOeil({ W: window, plugin: ploxiIci('PloxiOeil') ? PloxiOeil : null }), sources: creerSourcesObjet({ requete: (q) => reseauLocal.requete(q) }),
    ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u), apercu: (o) => window.jOSNatif.apercu(o.chemin), tsoin: (t) => tsoinNatif.enregistrer({ ...t, genre: 'fait' }) }).ploxion);
  // ◈ (2.0.7, RS-7 : « ton propre xer pour que Rosa et toi, vous puissiez aussi utiliser l'application ploxi0n » ; « identité xerxion 1 »)
  const xerxion = creerXerxion({ W: window, routeur: () => routeur, commande: (t) => (window.ploxi0n.commande ? window.ploxi0n.commande(t) : ''), boxion, servir, version: VERSION, vibrer: (x) => vibrer(x), copier: (t) => window.jOSNatif.copier(t) });
  internes.push(xerxion.ploxion); window.ploxi0n.xerxion = xerxion;
  // ✺ (2.5.0, RS-7 : « make all of this to the seption ») une couche par xer, menée par le wormion et le portion ; mode xeroction seulement
  internes.push(creerSeption({ W: window, coeur: chargerRust, bion: bionDirect, ploxions: () => (routeur ? routeur.catalogue() : []), ouvrir: (id) => routeurProxy.ouvrir(id), quitter: () => routeur && routeur.accueil(), vibrer: (x) => vibrer(x), calme: () => !!prefs.lire().calme,
    xers: () => MODES.map(([id, , nom]) => ({ id, nom })), xer: () => prefs.lire().mode, enfiler: (id) => prefs.regler({ mode: id }), coeurs: { musique: { id: 'le-cube', nom: 'le cube musique' } }, depart: { est: () => prefs.lire().depart === 'seption', mettre: (oui) => prefs.regler({ depart: oui ? 'seption' : 'accueil' }) }, ailleurs: [{ id: 'le-puits', nom: 'le puits' }, { id: 'epsylaeu', nom: 'l\'epsylaeu' }, { id: 'journal-tsoins', nom: 'tes tsoins' }] }).ploxion);
  // ▣ (2.4.0, RS-7 : « Go build pour ploxi0n dès cette version ») le puits ; mode xeroction seulement
  internes.push(creerPuits({ W: window, vibrer: (x) => vibrer(x), quitter: () => routeur && routeur.fermerPloxion('le-puits'),
    pont: { catalogue: () => (routeur ? routeur.catalogue() : []), ouvrir: (id) => routeurProxy.ouvrir(id), bion: bionDirect, tsoin: (x) => tsoinNatif.enregistrer({ ...x, genre: 'fait' }),   // ⇄ (2.4.1) src/lot/puits-pont.js
      ouvrirRust: (id) => import('./bions/natifs-rust.js').then((m) => m.ouvrirNatifs({ W: window, id })) } }).ploxion);
  // ☼ (2.4.3, RS-7 : « il faut que ça marche sur ploxi0n ») la balade ; mode xeroction seulement
  internes.push(creerBalade({ W: window, vibrer: (x) => vibrer(x), quitter: () => routeur && routeur.fermerPloxion('la-balade') }).ploxion);
  // ◈ (2.4.4, RS-7 : « j'ai envie de l'ouvrir sur ploxi0n, l'application ») le cube musique ; ploxi0n://px/le-cube?album=travelers ; mode xeroction seulement
  internes.push(creerCubeMusique({ W: window, vibrer: (x) => vibrer(x), quitter: () => routeur && routeur.fermerPloxion('le-cube') }).ploxion);
  // ✺ (2.4.0, RS-7 : « tu peux send sur ploxi0n ») les sept de la Cataploxion ; mode xeroction seulement (duBuild les retire de la version App Store)
  internes.push(creerCataploxion({ W: window, vibrer: (x) => vibrer(x), ouvrirNatif: (o) => import('./bions/natifs-rust.js').then((m) => m.ouvrirNatifs({ W: window, ...o })) }).ploxion);
  // ◈ (2.0.6, RS-7 : « aussi tout le système rosa ») ses écrans (les ploxions Rust de l'app), son état lu sur ton PC par le lien du bion
  internes.push(creerRosa({ W: window, requete: (q) => reseauLocal.requete(q), vibrer: (x) => vibrer(x), ouvrir: (id) => routeurProxy.ouvrir(id), relier: () => import('./bions/iphone-bion.js').then((m) => m.ouvrirBion({ W: window })),
    ouvrirNatif: (o) => import('./bions/natifs-rust.js').then((m) => m.ouvrirNatifs({ W: window, ...o })) }).ploxion);
  // ⌁ (0.99.105, la mission de RS-1 du 08.12) le VPN du xion : le tunnel natif (PloxiTunnel, l'extension PloxionTunnel : WireGuard en Rust), la
  // clé annoncée par l'agent xb, le hub lu dans tes appareils, le xion seul ou tout ; ce que le xion ouvre (src/natif/xion-vpn.js)
  const xion = creerXion({ W: window, plugin: natifLot && ploxiIci('PloxiTunnel') ? PloxiTunnel : null, requete: requeteLabo, agent: agentXb,
    ouvrir: (id) => routeurProxy.ouvrir(id), boxion, vibrer: (x) => vibrer(x) });
  xionRef = xion; internes.push(xion.ploxion);
  // ✉ (0.76) inviter · partager : l'invitation du social (lien universel + QR natif), un palier, un ploxion, un lien reçu
  const estNatif = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const partage = creerPartage({ W: window, invitation: (t) => !!acces && acces.lien(t), routeur: () => routeur, qr: estNatif ? (o) => PloxiApple.qr(o) : null, requete: (o) => reseauLocal.requete(o), vibrer: (x) => vibrer(x), racine });
  internes.push(partage.ploxion);
  // § (0.77) mes xers : l'interface entière (accueil, dock, barre du haut, fond, mode, apparence) sur les mêmes ploxions ; en changer, les partager
  const xers = creerXers({ boxion, prefs, defautPrefs: PREFS_DEFAUT, routeur: () => routeur, partage, vibrer: (x) => vibrer(x), installer: (id) => installerAbsent(id), fond,
    hud: { config: () => hud.config(), regler: (c) => hud.regler(c) }, barre: { config: () => barreHaut.config(), regler: (c) => barreHaut.regler(c) } });
  internes.push(xers.ploxion);
  window.ploxi0nXers = xers;
  // ◈ (0.78) le clicker et le clickion en natif : le toucher instantané, le temps d'absence rattrapé, la partie dans les widgets
  // 🏆 (0.79) Game Center : le classement du clicker, trouvé parmi ceux de l'app ; le record envoyé ; 🏆 dans leur barre
  const clickerNatif = creerClickerNatif({ W: window, publier: (k, t, v) => (raccourcis ? raccourcis.valeur(k, t, v) : null), signaler: (t) => routeur && routeur.signaler(t), vibrer: (x) => vibrer(x),
    jeu: estNatif ? { connecter: () => window.jOSNatif.jeu.connecter(), classements: () => window.jOSNatif.jeu.classements(), score: (c, s) => window.jOSNatif.jeu.score(c, s), ouvrir: (c) => window.jOSNatif.jeu.ouvrir(c) } : null,
    garder: { lire: () => boxion.get('reglages', 'game-center'), ecrire: (v) => boxion.put('reglages', 'game-center', v) } });
  window.ploxi0nClicker = clickerNatif;
  internes.push(creerTerrax({ boxion, vibrer: (x) => vibrer(x), ar: arNatif, nexus: {
    push: async (kind, payload) => { const r = await fetch('/nexus/push', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ kind, payload }) }); const j = await r.json().catch(() => ({})); if (!(r.ok && j.ok)) throw new Error(j.message || 'le nexus ne répond pas (' + r.status + ')'); return true; },
    pull: async (kind) => { const r = await fetch('/nexus/pull?kind=' + encodeURIComponent(kind)); if (!r.ok) return []; const j = await r.json().catch(() => ({})); return Array.isArray(j.items) ? j.items : []; } } }).ploxion);
  window.jOSNatif.sante = sante.api;
  setTimeout(() => sante.synchroniser().catch(() => {}), 5000);   // ☁ hors du chemin critique : le résumé santé (si activé et connecté)
  if (!modeSurJs) { remontee.demarrer(); if (!MAGASIN) { maj.demarrer(); majDirecte.demarrer(); } }   // ⟳ (0.99.83) la version directe ; ↻ (0.80) la première vérification 20 s après le lancement, puis à la fréquence choisie
  setTimeout(() => iconesLabo.recharger().then(c => (c ? majAccueil() : null)).catch(() => {}), 3000);   // ⬡ (0.82) tes glyphes dessinés au labo
  window.jOSNatif.tsoin = (o) => tsoinNatif.ouvrir(o || {});
  const hud = creerHud({ acces, compte, boxion, vocalEnCours: () => vocal.enCours(), trouver: (id) => routeur && routeur.catalogue().find(p => p.id === id), modeConnecte: () => modeConnecte, prefs: () => prefs.lire() });
  await hud.pret;
  boot(70, 'HUD · dock');
  // ⚙ les réglages : un ploxion interne, au bout du ⚙ de l'accueil (jamais retirable)
  // les notifications (test, et les messages de coord tant que l'app est au premier plan ; la vraie « app fermée » demande APNs)
  // 🔔 (0.99.64) le ploxion Notifs : le journal de toutes les notifications, les mots à voir ou à cacher (repartent au labo avec le jeton push)
  let pushRef = null;
  const notifsPx = creerNotifsPx({ W: window, boxion, vibrer: (x) => vibrer(x), ouvrir: (id, p) => routeurProxy.ouvrir(id, p || undefined), surMots: () => { if (pushRef) pushRef.redeclarer(); } });
  internes.push(notifsPx.ploxion);
  // ◎ (0.99.93, RS-7 : « faut le browser intégré le ploxi0n ; brave est en public sur GitHub, reprends au max, zero bloat ») le navigateur : la vue
  // native (PloxiNavigateur) et les boucliers de Brave iOS ; sans elle (le web, Android), le navigateur du système
  const navNatif = natifLot && ploxiIci('PloxiNavigateur');
  const navigateur = creerNavigateur({ W: window, plugin: navNatif ? PloxiNavigateur : null, boxion, vibrer: (x) => vibrer(x),
    externe: (u) => import('@capacitor/browser').then(({ Browser }) => Browser.open({ url: u, presentationStyle: 'popover' })).catch(() => { window.open(u, '_blank', 'noopener'); }) });
  internes.push(navigateur.ploxion);
  // ⇩ (0.99.95, RS-7 : « pas de co dans le labo, pas de 5G ni de wifi : je dois pouvoir télécharger des playlists ou des albums ») la musique gardée
  // ∿ (0.99.96, RS-7 : « je veux un fondu de 12 secondes pour la transition entre les sons ») le fondu : Hors ligne et le lecteur commun du labo
  // (jOSMusique, branché dès qu'il existe ; il se retire si le lecteur du labo expose son propre M.fondu) ; window.jOSFondu pour les ploxions
  let fonduS = 12; boxion.get('reglages', 'fondu').then((v) => { if (typeof v === 'number') fonduS = v; }).catch(() => {});
  const fondu = creerFondu({ W: window }); window.jOSFondu = fondu;
  window.setInterval(() => brancherLecteurLabo({ W: window, fondu, duree: () => fonduS }), 4000);
  // (0.99.103) le dossier « musique » d'aujourd'hui (il change avec les mises à jour d'iOS : les fichiers gardés avant y sont recalés)
  let racineMusique = null;
  // ♫ (2.0.12) le pont de la page Musique (labo) : ses sons dans les fichiers de l'app, le cache d'iOS les refuse en capacitor:// (src/natif/ploxi-sons.js)
  const sons = natifLot && !MAGASIN ? creerPloxiSons({ fs: () => import('@capacitor/filesystem'), convertir: (u) => window.Capacitor.convertFileSrc(u), boxion,
    // (2.3.1) d'où descend un son : toujours le labo de la personne, et une raison claire quand on ne peut pas
    source: async (chemin) => {
      if (sansLabo) throw new Error('le labo est sur invitation'); if (!modeConnecte) throw new Error('le labo est coupé : rallume-le dans ⚙ › Réseau'); if (!compte.etat().connecte) throw new Error('connecte-toi au labo : ⚙ › Compte'); if (navigator.onLine === false) throw new Error('pas de réseau');
      const u = await mediaSigne(chemin); return u ? { url: u } : { url: labos.vers(SOURCE + chemin), headers: await enTetes() }; },
    voir: async ({ url, headers }) => { const { CapacitorHttp } = await import('@capacitor/core'); const r = await CapacitorHttp.request({ method: 'HEAD', url, headers: headers || {} }), h = {}; for (const k in (r.headers || {})) h[k.toLowerCase()] = r.headers[k]; return { status: r.status, type: h['content-type'] || '', octets: +h['content-length'] || 0 }; } }) : null;
  if (sons) { sonsRef = sons; sons.installerCache(window);   // (2.4.0) window.ploxiSons n'est plus posé : un lecteur du labo qui s'en sert remonte le son dans la page, et un vrai titre (plus de 4 Mo) n'y passe pas
    // le bouton ⇣ de Musique (jOSMusique.horsLigne) : ce qu'il fait descendre a sa liste dans Hors ligne, et dans la voiture
    const suivre = (M) => { if (!M || typeof M.horsLigne !== 'function' || M.horsLigne.__ploxi) return M; const brut = M.horsLigne, faux = function (liste, prog) {
      const vus = [], cle = (c) => (c.biblio ? 'b:' + c.biblio : c.source + ':' + c.id), p = brut.call(M, liste.map((x) => () => Promise.resolve(typeof x === 'function' ? x() : x).then((c) => { if (c) vus.push({ it: { ...c }, cle: cle(c) }); return c; })), prog);
      const q = p.then((st) => { try { const m = JSON.parse(localStorage.getItem('xb:musique:hors-ligne') || '{}'), c0 = vus[0] && vus[0].it; horsLigne.ranger(String((c0 && (c0.liste || (c0.album && c0.album.nom) || c0.album)) || 'Musique').slice(0, 80), vus.map((v) => ({ it: v.it, chemin: cheminDe({ source: 'fichier', id: m[v.cle] || (v.it.source === 'fichier' ? v.it.id : '') }) }))); } catch (e) { /* la liste suivra la prochaine fois */ } return st; });
      q.arreter = () => p.arreter && p.arreter(); return q; }; faux.__ploxi = true; M.horsLigne = faux; return M; };
    let M0 = suivre(window.jOSMusique); try { Object.defineProperty(window, 'jOSMusique', { configurable: true, enumerable: true, get: () => M0, set: (m) => { M0 = suivre(m); } }); } catch (e) { /* sans la liste : les sons sont là quand même */ } }
  if (natifLot) import('@capacitor/filesystem').then(({ Filesystem, Directory }) => Filesystem.getUri({ directory: Directory.Data, path: 'musique' })).then((r) => { racineMusique = (r && r.uri) || null; }).catch(() => {});
  const horsLigne = creerHorsLigne({ sons, W: window, boxion, vibrer: (x) => vibrer(x), lecteur: () => window.jOSMusique || null,
    fondu, duree: () => fonduS, reglerFondu: (sec) => { fonduS = sec; boxion.put('reglages', 'fondu', sec).catch(() => {}); },
    // 🚗 (0.99.103) la voiture : la bibliothèque la suit ; l'iPhone qui rejoue arrête le lecteur natif de la voiture
    racine: () => racineMusique,
    change: () => { if (window.ploxi0n_carplay) window.ploxi0n_carplay.pousser(); },
    quandJoue: () => { if (window.ploxi0n_carplay) window.ploxi0n_carplay.arreterMusique(); },
    convertir: (u) => (window.Capacitor && window.Capacitor.convertFileSrc ? window.Capacitor.convertFileSrc(u) : u),
    adresse: async (chemin) => { const u = await mediaSigne(chemin); return u ? { url: u } : { url: labos ? labos.vers(SOURCE + chemin) : SOURCE + chemin, headers: await enTetes() }; },
    type: async (url, headers) => { const { CapacitorHttp } = await import('@capacitor/core'); const r = await CapacitorHttp.request({ method: 'HEAD', url, headers: headers || {} }); return (r && r.headers && (r.headers['Content-Type'] || r.headers['content-type'])) || null; },
    fs: natifLot ? {
      telecharger: async ({ url, headers, path }) => { const { Filesystem, Directory } = await import('@capacitor/filesystem'); const r = await Filesystem.downloadFile({ url, headers, path, directory: Directory.Data, recursive: true }); return { chemin: r && r.path }; },
      supprimer: async (uri) => { const { Filesystem } = await import('@capacitor/filesystem'); return Filesystem.deleteFile({ path: uri }); } } : null });
  horsLigneRef = horsLigne; internes.push(horsLigne.ploxion);
  // ◇ (0.99.95) chaque mot est un ploxion : ceux déjà créés reviennent au catalogue
  motsRef = creerMots({ W: window, boxion, existe: (id) => !!(routeur && routeur.connait(id)), glyphe: (p) => glyphePloxion(p), catalogue: () => (routeur ? routeur.catalogue() : []), ouvrir: (id) => routeurProxy.ouvrir(id),
    wiki: (el, chemin) => wikiNatif.monter(el, chemin), web: (t) => window.ploxi0nNavigateur ? window.ploxi0nNavigateur.ouvrir(t) : window.jOSNatif.navigateur('https://search.brave.com/search?q=' + encodeURIComponent(t)) });
  motsRef.pret.then(() => { if (routeur && motsRef.ploxions().length) majAccueil().catch(() => {}); }); window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.horsLigne = horsLigne;
  // les liens que les ploxions ouvrent (jOSNatif.navigateur) s'ouvrent ici, dans un onglet neuf
  if (navNatif) window.ploxi0nNavigateur = { ouvrir: (u) => Promise.resolve(routeurProxy.ouvrir('navigateur')).then(() => navigateur.aller(u, { nouveau: true })) };
  // ◍ (0.99.73, extrapolation 5 « importer le téléphone entier ») le ploxion Contacts : l'iPhone (PloxiContacts), .vcf, Telegram, Instagram ; fusion ; écrire
  const contactsPx = creerContacts({ W: window, boxion, plugin: natifLot && ploxiIci('PloxiContacts') ? PloxiContacts : null, fichiers: { ouvrir: (o) => window.jOSNatif.choisirFichiers(o) },
    ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u), ouvrir: (id) => routeurProxy.ouvrir(id), vibrer: (x) => vibrer(x),
    autour: () => { try { const p = proche.potes(); return (p.positions || []).map(x => x.de || x.id).filter(Boolean); } catch (e) { return []; } } });
  internes.push(contactsPx.ploxion);
  // ☏ ◉ (0.99.96, RS-7 : « le ploxion appel, et le ploxion appel vidéo, pour pouvoir appeler mes potes ») sur les fiches de Contacts
  // 🔔 (2.2.0, RS-7 : « c'est la notification, ouais, il faut faire ça ; Firebase, jamais ») être joignable app fermée, par SON boxion ; et l'appel de ploxi0n à ploxi0n
  const sonnettePx = MAGASIN ? null : creerSonnettePx({ W: window, boxion, boxions: mesBoxions, plateforme: natifLot ? plateforme(window) : 'web', moi: () => proche.etat().nom || '', vibrer: (x) => vibrer(x), ouvrir: (id) => routeurProxy.ouvrir(id),
    jetonPush: async (demander) => { for (let i = 0; i < 50 && !pushRef; i++) await new Promise((ok) => setTimeout(ok, 100)); return pushRef ? pushRef.jetonSeul(demander) : null; }, surNote: (m) => { notifsPx.noter({ titre: m.titre || '', texte: m.texte || '', source: 'boxion', sujet: m.sujet || 'boxion', ouvrir: m.ouvrir || null, params: m.params && typeof m.params === 'object' ? m.params : null, cle: 'boxion:' + m.n }); vibrer('notification'); if (routeur) routeur.signaler('🔔 ' + (m.titre || m.texte || '')); },
    surFin: (x) => { if (x.duree > 3000) tsoinNatif.enregistrer({ texte: 'appel avec ' + x.nom + ', ' + Math.max(1, Math.round(x.duree / 60000)) + ' min', genre: 'fait', ploxion: 'appel' }).catch(() => {}); } });
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.sonnette = sonnettePx;
  const appels = creerAppels({ xb: sonnettePx, W: window, contacts: contactsPx, boxion, vibrer: (x) => vibrer(x), ios: plateforme(window) !== 'android',
    ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u), ouvrir: (id) => routeurProxy.ouvrir(id) });
  internes.push(...appels.ploxions);
  // ☀ (0.99.96, RS-7 : « et avoir un réveil ») le réveil : AlarmKit (iOS 26, PloxiReveil), sinon les notifications locales ; arrêté → un tsoin « réveil »
  const reveil = creerReveil({ W: window, boxion, vibrer: (x) => vibrer(x), natif: natifLot && ploxiIci('PloxiReveil') ? PloxiReveil : null,
    notifs: natifLot ? {
      planifier: async (notifications) => { const { LocalNotifications: L } = await import('@capacitor/local-notifications'); const p = await L.requestPermissions(); if (p.display !== 'granted') return false;
        if (plateforme(window) === 'android') { try { await L.createChannel({ id: 'reveil', name: 'Réveil', importance: 5, visibility: 1, vibration: true }); } catch (e) { /* */ } notifications.forEach(n => { n.channelId = 'reveil'; }); }
        await L.schedule({ notifications }); return true; },
      annuler: async (ids) => { const { LocalNotifications: L } = await import('@capacitor/local-notifications'); await L.cancel({ notifications: ids.map(id => ({ id })) }); } } : null,
    surReveil: () => { tsoinNatif.enregistrer({ texte: 'je me lève', genre: 'reveil' }).catch(() => {}); } });
  internes.push(reveil.ploxion); window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.reveil = reveil;
  // ▦ (0.99.74, RS-7 : « pas que les contacts de l'iPhone, je veux aussi voir toute ma galerie ») le ploxion Galerie : Photos d'iOS en lecture (PloxiGalerie)
  const galeriePx = creerGalerie({ W: window, plugin: natifLot && ploxiIci('PloxiGalerie') ? PloxiGalerie : null, vibrer: (x) => vibrer(x),
    convertir: (c) => (window.Capacitor && window.Capacitor.convertFileSrc ? window.Capacitor.convertFileSrc(c) : c),
    partager: (f) => window.jOSNatif.envoyer(f), versBoxion: (f, c) => (photosVersBoxion ? photosVersBoxion(f, c) : Promise.resolve(null)),
    carte: (o) => window.jOSNatif.carte.ouvrir(o),
    // ◈ (29.11) la détection des glyphes et le 3d : le bion du cahier, servi seul par le labo (aucun build pour l'améliorer)
    glyphesBion: (() => { let c = null; return () => window.jOSCahier3D ? Promise.resolve(window.jOSCahier3D) : MAGASIN ? Promise.reject(new Error('bion')) : (c || (c = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = SOURCE + '/px/bion-app/jOSCahier3D.js'; s.onload = () => (window.jOSCahier3D ? ok(window.jOSCahier3D) : ko(new Error('bion'))); s.onerror = () => { c = null; s.remove(); ko(new Error('bion')); }; document.head.appendChild(s); }))); })() });
  internes.push(galeriePx.ploxion);
  // un nouveau build installé (une version jamais vue ici) : dans le journal, sujet « build »
  boxion.get('reglages', 'notifs-version').then(async (v) => { if (v === VERSION) return; await boxion.put('reglages', 'notifs-version', VERSION).catch(() => {}); if (!v) return;
    const n = NOUVEAUTES.find(x => x.v === VERSION); await notifsPx.noter({ titre: '◇ ploxi0n ' + VERSION + ' installé', texte: n ? n.titre : 'un nouveau build', source: 'app', sujet: 'build', ouvrir: 'reglages-app', cle: 'build:' + VERSION }); }).catch(() => {});
  const notifs = creerNotifs({ boxion, vibrer, journal: notifsPx, envoyer: (q) => httpRelais.requete(q, fetchOrigine),
    ouvrir: (id, p) => { routeurProxy.ouvrir(id); if (id === 'proche' && p && p.salon) { proche.page('messages'); proche.voir(p.salon); } } });   // ◉ (0.99.40) une notification de Proche : la conversation
  proche.brancherNotifier((o) => notifs.proche(o).catch(() => false));
  notifs.brancherReponse((salon, texte) => { proche.repondre(salon, texte).catch(() => {}); }, (salon) => proche.marquerLu(salon));   // ↩ (0.99.45) répondre depuis la notification
  // 🔔 (0.91) les notifications push, app fermée aussi (la clé APNs vit sur le labo : docs/PUSH.md)
  const push = creerPush({ boxion, journal: notifsPx, envoyer: (q) => httpRelais.requete(q, fetchOrigine), ouvrir: (id, p) => routeurProxy.ouvrir(id, p || undefined), vibrer: (x) => vibrer(x),
    signaler: (t) => routeur && routeur.signaler(t), connecte: () => !!(compteRef && compteRef.etat().connecte),
    natif: () => plateforme() === 'ios' });   // (0.99.32) Android : le push passe par Firebase (google-services.json) ; sans lui, register() tue l'app
  notifs.push = push; pushRef = push;
  await notifs.pret;
  boot(73, 'notifications');
  const iconeApp = creerIconeApp({ plugin: PloxiApple, natif: () => ploxiIci('PloxiApple') });   // ◆ (0.99.68) l'icône de l'app
  internes.push(enregistrerReglages({ acces, labos, sons, mur, mesBoxions, servir, iconeApp, compte, social, remontee, hud, routeur: () => routeur, depot, boxion, modeConnecte: reglerModeConnecte, notifs, prefs, vibrer, haptique, lecteur, lecteurNatif, sante, cube, valeurs: () => (raccourcis ? raccourcis.toutes() : {}), version: VERSION, maj }));
  // le vecteur xerion de ce téléphone : le temps passé par ploxion (même forme que jOSUsage du labo : { px: { id: { opens, seconds, lastAt } } })
  async function surUsage(id, sec) {
    const u = (await boxion.get('usage', 'stats')) || { px: {} };
    const p = u.px[id] = u.px[id] || { opens: 0, seconds: 0, lastAt: 0 };
    p.opens++; p.seconds += sec; p.lastAt = Date.now();
    boxion.append('passe', { id, sec }).catch(() => {});   // ○ (0.97) le fil du passé : chaque visite, dans l'ordre (src/lot/passe.js)
    // les jours aussi (comme jOSUsage du labo : 60 jours) — xp › Vecteur les montre
    u.days = u.days || {}; const k = jourCle(), d = u.days[k] = u.days[k] || { opens: 0, seconds: 0, px: {} };
    d.opens++; d.seconds += sec; const dp = d.px[id] = d.px[id] || { o: 0, s: 0 }; dp.o++; dp.s += sec;
    const ks = Object.keys(u.days).sort(); while (ks.length > 60) delete u.days[ks.shift()];
    await boxion.put('usage', 'stats', u);
    usage.relire().catch(() => {});
  }
  // 🧭 jOSUsage : le temps de ce téléphone + celui du web (lu sur le boxion, connecté) — xp › Vecteur, les quêtes, l'ultimate-xp
  const usage = creerUsage({ boxion, distant: () => (mesBoxions.actif() ? window.jOSBoxion : null),
    registre: async () => Object.fromEntries((((await depot.catalogue({ reseau: false }).catch(() => null)) || {}).items || []).map(p => [p.id, { c: p.cat || p.categorie || 'autre', l: p.categorie || 'Autre', i: p.cat_icone || '📦', n: p.nom, ic: p.icone }])) });
  window.jOSUsage = usage;
  // un ploxion sur l'écran d'accueil de l'iPhone (via Raccourcis) : depuis l'édition de l'accueil et la fiche du marketplace
  // (0.55) les verrous Face ID (un ploxion verrouillé passe par l'app), le jeton du compte (les propositions d'icônes), l'atelier → l'accueil
  const ecranAccueil = creerEcranAccueil({ trouver: (id) => routeur.catalogue().find(p => p.id === id), liste: () => routeur.catalogue(), boxion, envoyer: (q) => httpRelais.requete(q, fetchOrigine), source: SOURCE,
    verrous: () => (routeur ? routeur.verrous() : []), jeton: () => boxion.get('compte', 'courant').then(c => (c && c.jeton) || null), surPerso: () => { majAccueil({ redessiner: true }).catch(() => {}); }, style: () => prefs.lire().styleIcones });
  window.jOSEcranAccueil = ecranAccueil;
  boot(78, 'l\'accueil');
  // ◈ (0.50) les modes : chill-tekk, xerboxion (l'UI du labo), xeroction (le monde physique ; l'ancien xerbot, 0.99.67)
  // ⬡ (0.99.63) le xer xerboxion natif (src/app/xer-xerboxion.js) : le catalogue du labo (le cache du dépôt), tes ploxions, le natif, les xers
  // ◌ (0.99.73, RS-7 « alimente mon septax » ; docs/SEPTAX.md) LE SEPTAX DE L'APP : chaque ploxion ouvert apprend au modèle (l'heure, le jour,
  // l'activité de la veille, la zone où tu es) ; le xer propose « maintenant » ce que tu vas ouvrir, et le précharge (zéro pause) ; les notifs
  // mesurent leur surprise. Tout reste sur le téléphone (boxion_local « septax/modele »), ⚙ › Septax l'oublie.
  const septax = { activite: null, zone: null, musique: null, proche: null, batterie: null, meteo: null };
  // (0.99.75) plus de contexte pour le septax : la musique en cours (« à l'écoute »), les voisins de Proche, la batterie (relue toutes les 5 min)
  try { maintenant.api.ecouter((x) => { septax.musique = !!(x && x.enLecture); }); } catch (e) { /* */ }
  const septaxAutour = () => { try { const m = proche && proche.maille && proche.maille(); septax.proche = m && m.pairs ? m.pairs().length : null; } catch (e) { septax.proche = null; }
    if (natifLot && window.jOSNatif.batterie) window.jOSNatif.batterie().then(b => { septax.batterie = b && b.niveau != null && !b.enCharge ? b.niveau : null; }).catch(() => {}); };
  septaxAutour(); setInterval(septaxAutour, 5 * 60e3);
  // (0.99.77) le temps qu'il fait, pour le septax (WeatherKit, toutes les 30 min, seulement sur l'iPhone)
  const septaxMeteo = () => { if (!natifLot || !window.jOSNatif.meteo) return; window.jOSNatif.meteo().then(m => { septax.meteo = m && m.symbole ? m.symbole : null; }).catch(() => {}); };
  setTimeout(septaxMeteo, 15000); setInterval(septaxMeteo, 30 * 60e3);
  const predicteur = creerPredicteur({ boxion, ctx: () => septax, connu: (id) => !!(routeur && routeur.connait(id)) });
  // ◌ (0.99.74, RS-7 : « je vais importer sur le labo toutes mes données de toutes les apps ») le FOND : l'historique importé au labo (boxion
  // « septax/historique » = { evenements: [{ t, app | ploxion }] }) est LU (connecté), gardé ici pour le hors-ligne, jamais renvoyé
  const lireFond = async () => {
    let h = null; const jb = mesBoxions.actif() ? window.jOSBoxion : null;
    if (jb && jb.load) { try { const r = await jb.load('septax', 'historique'); h = r && r.data !== undefined ? r.data : r; if (h) await boxion.put('septax', 'historique', h).catch(() => {}); } catch (e) { h = null; } }
    if (!h) h = await boxion.get('septax', 'historique').catch(() => null);
    const l = Array.isArray(h) ? h : (h && h.evenements) || []; if (!l.length) return 0;
    return predicteur.fond(l);
  };
  setTimeout(() => lireFond().catch(() => {}), 6000); window.addEventListener('online', () => lireFond().catch(() => {}));
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.septax = { predicteur, etat: septax };
  { let der = null; window.addEventListener('ploxi0n:courant', (e) => { const id = e.detail; if (id && id !== der && id !== 'accueil') predicteur.noter(id); der = id; }); }
  // ◌ (0.99.73) « le présent comme seule certitude » : ce que l'app prédit maintenant part aussi dans l'App Group (« ploxi0n.maintenant ») pour un
  // widget du présent (le Swift viendra : docs/SEPTAX.md) ; au plus une fois par minute, seulement si ça change
  const publierMaintenant = (() => { let der = '', t = 0; return (l) => { const k = l.map(x => x.id).join(','); if (k === der || Date.now() - t < 60e3) return; der = k; t = Date.now(); try { widgetsPx.ecrireBrut('ploxi0n.maintenant', JSON.stringify({ ploxions: l.map(x => { const p = routeur && routeur.catalogue().find(c => c.id === x.id); return { id: x.id, nom: p ? p.nom : x.id, p: x.p }; }), le: Date.now() })); } catch (e) { /* */ } }; })();
  const prechauffer = (() => { let fait = new Set(); return () => { if (!routeur) return; const l = predicteur.maintenant(2, [routeur.courant()]); for (const { id } of l) { if (fait.has(id) || !routeur.connait(id)) continue; fait.add(id); const go = () => routeur.charger(id).catch(() => {}); if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500); } }; })();
  // / (0.99.73, extrapolation 8) LES COMMANDES : une grammaire, partout (le filtre du xer natif, la palette : appui long sur ⓘ, ploxi0n.commande)
  const signaler = async (texte) => {   // ◉ (0.99.73, extrapolation 7 « l'app qui s'écrit elle-même ») un bug, de l'iPhone aux agents : coord (le relais), sinon gardé
    const ligne = '◉ bug signalé depuis ploxi0n ' + VERSION + (routeur && routeur.courant() ? ' · ploxion ' + routeur.courant() : '') + ' · xer ' + (prefs.lire().mode || 'chill-tekk') + ' : ' + String(texte).slice(0, 800);
    const l = (await boxion.get('septax', 'signalements').catch(() => null)) || []; l.push({ t: Date.now(), texte: ligne, envoye: false }); 
    let ok = false;
    if (modeConnecte && compte.etat().connecte && navigator.onLine !== false) { try { const fd = new FormData(); fd.append('agent', 'ploxi0n-iphone'); fd.append('content', ligne); const r = await window.fetch('/coord', { method: 'POST', body: fd, headers: { Accept: 'application/json' } }); ok = r.ok; } catch (e) { ok = false; } }
    l[l.length - 1].envoye = ok; await boxion.put('septax', 'signalements', l.slice(-100)).catch(() => {});
    tsoinNatif.enregistrer({ texte: ligne, genre: 'bug', ploxion: routeur && routeur.courant() }).catch(() => {});
    return ok ? '◉ dans coord : les agents le voient' : '◉ gardé sur l\'iPhone (pas connecté) : il partira avec /signale quand le labo répond';
  };
  const commandes = creerCommandes({
    xerminal: () => window.ploxi0n && window.ploxi0n.xerminal && window.ploxi0n.xerminal(),
    ploxions: () => (routeur ? routeur.catalogue() : []), ouvrir: (id) => routeurProxy.ouvrir(id),
    modes: () => MODES.map(([id]) => id), mode: (id) => prefs.regler({ mode: id }).then(() => routeur && routeur.accueil()).catch(() => {}),
    tsoin: (t) => tsoinNatif.enregistrer({ texte: t, genre: 'fait', ploxion: routeur && routeur.courant() }),
    musique: async (a, arg) => { const M = window.jOSMusique; if (!M) { routeurProxy.ouvrir((routeur && routeur.connait('musique')) ? 'musique' : 'music'); return '♫ le lecteur s\'ouvre'; } if (a === 'pause') { M.pause(); return '‖ pause'; } if (a === 'suivant') { M.suivant(); return '⇥'; } if (arg && M.chercher) { const r = await M.chercher(arg); const it = Array.isArray(r) ? r[0] : (r && r.items && r.items[0]); if (it) { M.jouer([it]); return '♫ ' + (it.titre || arg); } } (M.reprendre || M.jouer)(); return '▶'; },
    cacherMot: (m) => notifsPx.reglerMots({ cacher: [...notifsPx.mots().cacher, m] }),
    maintenant: () => predicteur.maintenant(4, [routeur && routeur.courant()]).map(x => { const p = routeur && routeur.catalogue().find(c => c.id === x.id); return { id: x.id, nom: p ? p.nom : x.id }; }),
    oublier: () => predicteur.oublier(), fond: () => lireFond(), signaler,
    proche: (t) => (proche && proche.envoyerMessage ? proche.envoyerMessage(t) : false),
    ensemble: async () => {   // ♫ (0.99.73, extrapolation 3) écouter ensemble : le morceau du lecteur part à Proche (l'adresse signée, https), tout le monde l'entend en même temps
      const M = window.jOSMusique, a = M && M.elementAudio ? M.elementAudio() : null; if (!a || a.paused) return 'rien ne joue dans le lecteur';
      let u = a.currentSrc || a.src; if (!/^https:/.test(u || '')) u = a.__pxSrc ? await mediaSigne(a.__pxSrc) : null;
      if (!u) return 'ce morceau n\'a pas d\'adresse partageable (le labo doit signer /px/boxion/file)';
      const pos = a.currentTime || 0; const r = proche && proche.hebergerSon ? proche.hebergerSon(u + (pos > 1 ? '#t=' + Math.floor(pos) : '')) : null; if (!r) return 'allume Proche d\'abord (◉)';
      try { a.pause(); } catch (e) { /* */ } return '◉ ♫ on écoute ensemble : les téléphones autour l\'entendent';
    },
    koins: (on) => prefs.regler({ koins: !!on }),
    corps: async (on) => { await prefs.regler({ corps: !!on }); corpsXer.appliquer(); return on ? '◌ le xer suit ton corps (route, marche, nuit)' : '◌ le xer ne suit plus ton corps'; },
    theme: async (a) => { const m = /^(acc|fond|texte)\s+(#[0-9a-f]{6})$/i.exec(a || ''); if (/^(off|efface|aucun)$/i.test(a || '')) { await themeVivant.effacer(); return '✦ thème de ton xer'; } if (!m) { const t = themeVivant.actuel(); return t ? '✦ ' + JSON.stringify(t) : '✦ /theme acc #00e5ff (acc, fond, texte) ; /theme off'; } await themeVivant.regler({ [m[1].toLowerCase()]: m[2] }); return '✦ ' + m[1] + ' ' + m[2] + ' : ici, au labo, dans les widgets'; },
    donner: async (a) => {
      const col = String(a || '').trim().split(/\s+/)[0]; if (!COLLECTIONS[col]) return '⬡ /donne ' + Object.keys(COLLECTIONS).join(' | ') + ' (aux téléphones connectés par Proche)';
      const obj = col === 'tsoins' ? { col, entrees: (await tsoinNatif.liste(500)).map(({ t, ...e }) => e) } : { col, valeur: themeVivant.actuel() };
      if (col === 'theme' && !obj.valeur) return '✦ pas de thème à donner (/theme acc #…)';
      const r = await proche.donnerBoxion(obj); return r.erreur ? '⬡ ' + r.erreur : '⬡ ' + COLLECTIONS[col] + ' : donné à ' + r.cibles + ' téléphone' + (r.cibles > 1 ? 's' : '') + ' (' + r.morceaux + ' morceau' + (r.morceaux > 1 ? 'x' : '') + ')';
    },
    recevoir: async () => {
      const o = offresBoxion.pop(); if (!o) return '⬡ rien à recevoir pour l\'instant';
      if (o.col === 'theme') { try { await themeVivant.regler(o.valeur || {}); return '✦ le thème de ' + (o.nom || 'l\'autre') + ' habille ton xer'; } catch (e) { return '✦ ce thème n\'est pas valide'; } }
      const ici = await boxion.lire('tsoins', { limite: 5000 }).catch(() => []);
      const { nouvelles } = fusionnerParId(ici.map(x => x.entry).filter(Boolean), (o.entrees || []).filter(e => e && e.kind === 'tsoin' && typeof e.id === 'string').slice(0, 2000));
      for (const e of nouvelles) await boxion.append('tsoins', { ...e, source: 'proche', de: o.nom || null }).catch(() => {});
      return '⧗ ' + nouvelles.length + ' tsoin' + (nouvelles.length > 1 ? 's' : '') + ' de ' + (o.nom || 'l\'autre') + ' dans ton journal' + (offresBoxion.length ? ' · encore ' + offresBoxion.length + ' à recevoir' : '');
    },
    monde: async (a) => { const on = !/^(off|non|0)$/i.test(String(a || '').trim()); await prefs.regler({ monde: on }); publierMonde(); return on ? '▣ le monde suit : MinecraftOS, xerbot, le xer du labo voient où tu es dans le xerboxion (le ploxion, le xer ; jamais ta position)' : '▣ le monde ne suit plus'; },
    compagnon: async (a) => {   // ▣ (0.99.73) le compagnon : partout, dans les xers alien, coupé ; son nom (la clé du labo)
      const m = /^nom\s+(.+)$/i.exec(a || ''); if (m) { try { localStorage.setItem('xb:compagnon:nom', m[1].trim().slice(0, 24)); } catch (e) { /* */ } try { persoAlien.arreter(); persoAlien.maj(); } catch (e) { /* */ } return '▣ il s\'appelle ' + m[1].trim().slice(0, 24); }
      const v = /partout/i.test(a) ? 'partout' : /off|non/i.test(a) ? 'off' : 'xer'; await prefs.regler({ compagnon: v });
      return '▣ compagnon ' + ({ partout: 'dans tous les xers', off: 'parti', xer: 'dans les xers alien (xerboxion, xeroction)' })[v];
    },
  });
  const palette = creerPalette({ W: window, commandes, vibrer: (x) => vibrer(x) });
  // △ (0.99.103, RS-7 « de base ploxi0n c'est juste xb ») le xerminal : le départ ; /xb le rouvre depuis l'accueil
  const xerminal = creerXerminal({ W: window, ctx: { ploxions: () => (routeur ? routeur.catalogue() : []), modes: () => MODES.map(([id]) => id), commandes,
    ouvrir: (id) => routeurProxy.ouvrir(id), ouvrirLien: (u) => window.jOSNatif.ouvrirLien(u), accueil: () => routeur && routeur.accueil(),
    mode: (id) => prefs.regler({ mode: id }).then(() => routeur && routeur.accueil()), vibrer: (x) => vibrer(x) } });
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.xerminal = () => xerminal.ouvrir();
  // ⬡ (0.99.75, extrapolation 4 « le boxion sans serveur ») les collections données par un téléphone d'à côté (Proche) : proposées, jamais
  // fusionnées sans « /recois » ; une notif les annonce
  const offresBoxion = [];
  if (proche && proche.surBoxion) proche.surBoxion((o) => {
    if (!COLLECTIONS[o.col]) return;
    offresBoxion.push({ ...o, t: Date.now() }); if (offresBoxion.length > 5) offresBoxion.shift();
    const n = Array.isArray(o.entrees) ? o.entrees.length : 1;
    notifsPx.noter({ titre: '⬡ ' + (o.nom || 'un téléphone') + ' te donne ' + COLLECTIONS[o.col], texte: n + ' entrée' + (n > 1 ? 's' : '') + ' · /recois pour les prendre', source: 'proche', sujet: 'boxion' }).catch(() => {});
  });
  // ◌ (0.99.73) le xer qui suit ton corps (opt-in : /corps on) ; ✦ le thème vivant (boxion ui/theme : ici, au labo, dans les widgets)
  const corpsXer = creerCorps({ W: window, etat: () => septax, actif: () => !!prefs.lire().corps });
  // ◌ (0.99.75) l'état intérieur (le cœur, la VFC : ce que Santé sait déjà, sans jamais redemander) : seulement avec /corps on, relu toutes les 10 min
  const septaxInterieur = async () => { if (!prefs.lire().corps) { septax.interieur = null; return; } try { const m = await sante.interieur(); septax.interieur = m ? etatInterieur({ ...m, activite: septax.activite }) : null; } catch (e) { septax.interieur = null; } corpsXer.appliquer(); };
  setTimeout(septaxInterieur, 9000); setInterval(septaxInterieur, 10 * 60e3);
  // ▣ (0.99.75, xerax 4 « un seul monde cohérent », première marche) LE MONDE : où tu es dans le xerboxion (le ploxion, le xer, le nom du compagnon ;
  // jamais ta position) part sur le bus (jOSPorts « xerboxion/monde ») et, opt-in (/monde on) et connecté, au boxion du labo (« monde/etat ») :
  // MinecraftOS, xerbot, le xer du labo peuvent suivre et refléter le même monde
  const publierMonde = (() => { let der = '', t = 0; return () => {
    const etat = { ploxion: (routeur && routeur.courant()) || 'accueil', xer: prefs.lire().mode || 'chill-tekk', compagnon: (() => { try { return localStorage.getItem('xb:compagnon:nom') || null; } catch (e) { return null; } })(), t: Date.now() };
    try { if (window.jOSPorts && window.jOSPorts.emit) window.jOSPorts.emit('xerboxion', 'monde', etat); } catch (e) { /* */ }
    if (prefs.lire().monde !== true) return; const k = etat.ploxion + '|' + etat.xer; if (k === der && Date.now() - t < 60e3) return; der = k; t = Date.now();
    const jb = mesBoxions.actif() ? window.jOSBoxion : null; if (jb && jb.save) Promise.resolve(jb.save('monde', 'etat', etat, 'le monde (ploxi0n)')).catch(() => {});
  }; })();
  window.addEventListener('ploxi0n:courant', publierMonde); prefs.surChangement(publierMonde);
  const themeVivant = creerThemeVivant({ W: window, boxion, distant: () => (mesBoxions.actif() ? window.jOSBoxion : null), publier: (j) => widgetsPx.ecrireBrut('ploxi0n.theme', j) });
  setTimeout(() => themeVivant.relire().catch(() => {}), 3000);
  window.addEventListener('online', () => { themeVivant.relire().catch(() => {}); renvoyerSignalements(); });
  // ◉ (0.99.73) les bugs signalés sans réseau partent dès que le labo répond
  const renvoyerSignalements = async () => {
    if (!(modeConnecte && compte.etat().connecte && navigator.onLine !== false)) return;
    const l = (await boxion.get('septax', 'signalements').catch(() => null)) || []; let chg = false;
    for (const x of l.filter(x => !x.envoye).slice(0, 5)) { try { const fd = new FormData(); fd.append('agent', 'ploxi0n-iphone'); fd.append('content', x.texte); const r = await window.fetch('/coord', { method: 'POST', body: fd, headers: { Accept: 'application/json' } }); if (r.ok) { x.envoye = true; chg = true; } } catch (e) { break; } }
    if (chg) await boxion.put('septax', 'signalements', l).catch(() => {});
  };
  setTimeout(renvoyerSignalements, 8000);
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.commande = (t) => commandes.executer(t); window.ploxi0n.palette = (t) => palette.ouvrir(t);
  let portionXbx = null;   // (30.11) le donut de l'onglet Portion : défait avant d'en monter un autre (ses écoutes sur la fenêtre)
  const xerXbx = creerXerXerboxion({ W: window, xerbots: (el) => xerXerbot.monter(el, { compact: true }), installes: () => (routeur ? routeur.catalogue() : []), labo: () => depot.catalogue({ reseau: false }).then(c => (c && c.items) || []),
    icone: (p) => svgXerkion(p, { style: prefs.lire().styleIcones }), ouvrir: (id) => routeurProxy.ouvrir(id), vibrer: (x) => vibrer(x),
    choisirMode: (id) => prefs.regler({ mode: id }).then(() => routeur && routeur.accueil()).catch(() => {}),
    modes: () => MODES.map(([id, , nom]) => ({ id, nom, on: (prefs.lire().mode || 'chill-tekk') === id, description: (XERS_WIDGET.find(x => x[0] === id) || [])[2] || '' })),
    usage: () => boxion.get('usage', 'stats').then(u => (u && u.px) || {}).catch(() => ({})),
    maintenant: () => { const l = predicteur.maintenant(4, [routeur && routeur.courant()]); prechauffer(); publierMaintenant(l); return l; },
    commande: (t) => commandes.executer(t), inconnu: (t) => routeurProxy.ouvrir(t),   // ◇ (0.99.95) chaque mot est un ploxion
    // ▣ (30.11, le méga tsoin dans le xeroction) l'onglet Portion : le donut de tes ploxions (le même que l'accueil du xerion)
    portion: (el, o) => import('./app/xer-portion.js').then(async (X) => { if (portionXbx) { try { portionXbx.detruire(); } catch (e) { /* */ } portionXbx = null; } if (!el.isConnected) return; const onglets = X.famillesPortion(o.devant, o.tous);
      portionXbx = await X.monterPortion({ W: window, hote: el, onglets, nomEl: o.nomEl, glyphes: X.glyphesPortion(o.tous, { id3D, glyphe: (p) => glyphePloxion(p), version: VERSION_3D }), ouvrir: (id) => routeurProxy.ouvrir(id), plus: () => xerXbx.onglet('labo') }); }).catch(() => {}),
    enLigne: () => { if (window.jOSNatif && window.jOSNatif.navigateur) window.jOSNatif.navigateur(SOURCE + '/xer/chill-tekk?app=ploxi0n'); else window.open(SOURCE + '/xer/chill-tekk', '_blank'); } });
  const modes = creerModes({ cadres, connecter: (c) => connexionLabo.adresse(c), prefs, ouvrir: (id) => routeurProxy.ouvrir(id), connait: (id) => !!(routeur && routeur.connait(id)), source: SOURCE, chemin: '/xer/chill-tekk', vibrer: (x) => vibrer(x), controleur: controleur.api, xerboxion: xerXbx });   // ⬡ (0.99.55) le xer xerboxion = le xer chill-tekk du labo
  modes.attacher(racine);
  let coupesConnues = new Set();   // les bions coupés (⚙ › Bions), relus à chaque ouverture ; gardés pour brancher les plugions sans attendre
  routeur = creerRouteur({ chercherCompose: MAGASIN ? null : (d) => (navigator.onLine === false ? false : installerSilencieux(d)), styleDuPack: (id) => pack.some((p) => p.id === id && p.css), habiller: (id, hote) => (XERS_PLOXIONS[id] && prefs.lire().xerPloxions !== false ? XERS_PLOXIONS[id](hote, { W: window, vibrer: (x) => vibrer(x) }) : null), sonDe: (id) => (gel ? gel.aDuSon(id) : false), surChercher: () => (chercheur ? chercheur.ouvrir() : routeur.ouvrir('marketplace', { chercher: '1' })), surXers: () => (vueXers ? vueXers.ouvrir() : routeur.carte()), panneau: () => modes.panneau(), racine, catalogue: internes, boxion, vibrer, doubleBord: () => routeurProxy.ouvrir('portion'), surVocal: () => vocal.basculer(), ouvrirExterne: (id, p) => routeurProxy.ouvrir(id, p), prefs: () => prefs.lire(), usage: () => boxion.get('usage', 'stats'), retirer: async (id) => { await depot.retirer(id); await majAccueil(); }, verrou: window.jOSVerrou, bundleLocal: (id) => depot.bundle(id, { deja: bionsCharges, present: (b) => window[b] != null }), apresChargement: (id) => { brancherPlugions(window, coupesConnues); /* (0.99.21) avant le montage : jOSZone a sa zone dès la première ouverture */ boxion.get('reglages', 'bions-coupes').then(c => { coupesConnues = new Set(c || []); brancherPlugions(window, coupesConnues); }).catch(() => {}); socialApple(id); }, hud, ecranAccueil, surUsage: (id, s) => surUsage(id, s).catch(() => {}),
    miniDocks: { surVivants: () => miniDocks.planifier(), surFermeture: (id) => { miniDocks.surFermeture(id); if (gel) gel.liberer(id); }, page: () => miniDocks.ouvrirPage() },
    surMontrer: (id) => { if (gel) gel.degeler(id); },
    surTuto: (id) => (tutoHud ? tutoHud.ouvrir(id) : null),   // ◎ (0.63) haut gauche : le HUD de tuto
    partager: (id) => partage.partagerPloxion(id),   // ↗ (0.76) le menu d'un ploxion › le partager
    toucherRapide,   // ◈ (0.78) le cœur d'un clicker n'est jamais un clic droit
    boutonsBarre: (id) => clickerNatif.boutonsBarre(id),   // 🏆 (0.79)
    surInconnu: (t) => routeurProxy.ouvrir(t),   // ◇ (0.99.95) la recherche du xerion : un mot sans ploxion en devient un
    tsoin: () => tsoinNatif.ouvrir(), surSession: (x) => { boxion.put('reglages', 'session', x).catch(() => {}); barreHaut.peindre(); usage.track(x.courant); versDevin.voir(x.courant); } });
  window.ploxi0nRouteur = routeur;
  // ▶ (0.63) les démos (un doigt fantôme fait le geste pour de vrai) et le HUD de tuto (haut gauche) : « le jeu, c'est le tuto »
  const demo = creerDemo({ routeur: () => routeur, signaler: (t) => routeur.signaler(t) });
  tutoHud = creerTutoHud({ boxion, routeur: () => routeur, demo, prefs: () => prefs.lire(), vibrer, glyphe: (n) => G(n), tsoin: (x) => tsoinNatif.enregistrer(x) });
  window.ploxi0nDemo = demo;
  // ⊞ (0.64) la carte du xerboxion : pincer la fractale, ⊞, le bord « tout le xerboxion »
  // 🔍 (0.69) chercher d'abord chez soi : les ploxions installés, puis le marketplace ; ↻ tout mettre à jour (src/app/chercher-local.js)
  // ⇄ (0.99.67, RS-7 coord #2258) un lien CFF (a.sbbmobile.ch/s/…) collé dans ⌕ chercher, ou reçu par ploxi0n://cff?lien=… : l'évènement au
  // calendrier de l'app (le ploxion calendar du labo, mode connecté) et la notification de départ (src/natif/cff.js)
  const cff = creerCff({ W: window, deplier: deplierNatif(window), rappel: (o) => notifs.rappel(o), position: () => window.jOSNatif.position(), signaler: (t) => routeur.signaler(t) });
  chercheur = creerChercherLocal({ cff: (t) => cff.ajouter(t).catch(() => routeur.signaler('⇄ pas pu lire ce trajet')), racine, liste: () => routeur.catalogue(), vivants: () => routeur.vivants(), ouvrir: (id) => routeurProxy.ouvrir(id), vibrer: (x, i) => vibrer(x, i),
    marketplace: (q) => routeur.ouvrir('marketplace', q ? { chercher: '1', q } : { chercher: '1' }), majTout: MAGASIN ? null : async () => { const r = await depot.aJour(); await majAccueil().catch(() => {}); return r; },
    icone: (p) => p.icone || svgXerkion(p, { style: prefs.lire().styleIcones }) });
  // ▣ (0.68) le cube des pages : ▣ dans la barre d'un ploxion (src/app/cube-pages.js)
  routeur.brancherCube(creerCubePages({ W: window, boxion, vibrer: (x) => vibrer(x), liste: () => routeur.listeCarte(), vivants: () => routeur.vivants(), tsoins: () => tsoinNatif.liste(8),
    aller: (id) => routeurProxy.ouvrir(id), icone: (p) => p.icone || svgXerkion(p, { style: prefs.lire().styleIcones }), glyphe: (n) => G(n) }));
  const carteXer = creerCarteXer({ racine: document.body, liste: () => routeur.listeCarte(), courant: () => routeur.courant(), aller: (id) => routeur.aller(id), vibrer, boxion, calme: () => !!prefs.lire().calme, glyphe: (n) => G(n) });
  routeur.brancherCarte(carteXer);
  // ⊡ (0.70) la vue des xers : le xer en image, ses voisins de la carte autour (glisser dans 4 directions) ; la capture d'écran d'iOS l'ouvre
  const apercus = creerApercus({ W: window, boxion, plugin: PloxiApple }); apercus.lire().catch(() => {});
  vueXers = creerVueXers({ racine, photo: (id) => apercus.src(id), oublierPhoto: (id) => apercus.oublier(id), liste: () => routeur.listeCarte(), places: () => carteXer.placesAJour(), courant: () => routeur.courant(),
    hoteDe: (id) => document.querySelector('.px-scene>.px-hote[data-ploxion="' + CSS.escape(id) + '"]'), aller: (id) => routeur.aller(id), accueil: () => routeur.accueil(),
    carte: () => routeur.carte(), vibrer: (x, i) => vibrer(x, i), calme: () => !!prefs.lire().calme, icone: (p) => p.icone || svgXerkion(p, { style: prefs.lire().styleIcones }) });
  // 📸 (0.72) la capture d'écran : d'abord la photo du xer, gardée par le téléphone (Caches/xers) ; ensuite seulement la vue (sinon on la photographierait)
  window.addEventListener('ploxi0n-capture', async () => {
    if (vueXers.ouverte()) return;
    try { await apercus.capturer(routeur.courant() || '·'); } catch (e) { /* pas de photo : la vue s'ouvre quand même */ }
    try { if (!vueXers.ouverte()) vueXers.ouvrir({ capture: true }); } catch (e) { /* */ }
  });
  // ❄ (0.53) le gel : un ploxion vivant mais caché n'anime plus (requestAnimationFrame mis de côté jusqu'à ce qu'on le revoie)
  gel = installerGel({ courant: () => routeur.courant(), vivants: () => routeur.vivants() });
  // ◇ (0.54) plus d'emoji dans l'interface de l'app : des glyphes du xerboxion (les ploxions du labo gardent leur contenu)
  // (0.54) une vidéo passe en plein écran : les ploxions cachés s'endorment (la mémoire ; iOS tuait la page : « ça crash »)
  // 🛡 (0.63) un plein écran SANS toucher, d'un ploxion caché, pendant la fractale ou par-dessus le lecteur natif (« un lecteur random qui pop ») :
  // refermé aussitôt (playsinline, et en pause s'il n'est pas à l'écran) — et on n'endort rien pour lui (endormir son propre hôte = le plantage)
  document.addEventListener('webkitbeginfullscreen', (e) => {
    const v = e.target;
    if (v && v.tagName === 'VIDEO' && !lecteurNatif.garde.permis(v)) {
      try { v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); if (!lecteurNatif.garde.aLEcran(v)) v.pause(); } catch (er) { /* */ }
      const sortir = () => { try { if (v.webkitDisplayingFullscreen && v.webkitExitFullscreen) v.webkitExitFullscreen(); } catch (er) { /* */ } };
      setTimeout(sortir, 0); setTimeout(sortir, 700);   // pendant l'entrée, WebKit ignore parfois la sortie : une seconde fois après l'animation
      return;
    }
    try { routeur.endormirCaches(); } catch (er) { /* */ }
  }, true);
  // ◇ (0.99.56, RS-7 via xerxion1 : « plus aucun emoji ») : tous les ploxions, ceux du labo aussi ; ce que les gens écrivent ([data-ecrit], les champs) garde ses signes
  installerSansEmoji({ interne: () => true, actif: () => prefs.lire().glyphes !== false });
  // ⟡ (0.99.14) la langue de l'app : ⚙ › Apparence › Langue, ou celle de l'iPhone ; les néologismes restent (src/bions/dire.js)
  // ⊕ (0.99.19, RS-7 : « l'entièreté du truc est trop petite ») la taille de tout. ⚙ › Apparence › Taille de tout.
  // (0.99.26, RS-7 27.10 : « aucune action avec le bord droit ne fonctionne, les menus se perdent ») le zoom de page de WebKit (pageZoom ×1,15,
  // la taille « grande » par défaut) posait ce qui est fixé à droite 393 × 0,15 ≈ 59 pt AU-DELÀ de l'écran — le bord droit, ▤, la fin du dock —
  // et la vue glissait de côté d'autant. Maintenant : la balise viewport (mise en page à largeur / z, agrandie ×z), sur l'iPhone et partout
  // où elle compte ; le zoom natif est remis à 1. Le zoom CSS ne reste que pour un navigateur de bureau (il ignore la balise).
  { let avant = null; const poser = (p) => { const z = Math.min(1.6, Math.max(0.8, +p.taille || 1)); if (z === avant) return; avant = z;
      const apres = () => window.dispatchEvent(new Event('resize'));   /* la map, les membranes : tout se remesure */
      const mobile = natifLot || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (appleIci) PloxiApple.taille({ zoom: 1 }).catch(() => {});   // un ancien zoom natif (avant 0.99.26) ne reste jamais
      if (mobile) { document.documentElement.style.zoom = ''; zoomViewport(z); window.setTimeout(apres, 60); } else { document.documentElement.style.zoom = z === 1 ? '' : String(z); apres(); } };
    poser(prefs.lire()); prefs.surChangement(poser); }
  const langueApp = installerLangue({ W: window, interne: (id) => !!(routeur.catalogue().find(p => p.id === id) || {}).interne });
  { const choisie = (p) => langueDe(p.langue, navigator.languages || [navigator.language]);
    langueApp.appliquer(choisie(prefs.lire())); prefs.surChangement((p) => langueApp.appliquer(choisie(p))); }
  { const cle = (p) => p.glyphes + '|' + p.styleIcones; let g = cle(prefs.lire()); prefs.surChangement((p) => { if (cle(p) === g) return; g = cle(p); if (routeur.courant()) routeur.rafraichirHud(); else routeur.accueil(); }); }
  // ▔ notre barre du haut, en plein écran (la place de la barre d'état d'iOS) : composable, appui long dessus
  const barreHaut = creerBarreHaut({ boxion, compte, vibrer: (x) => vibrer(x), actif: () => { const q = prefs.lire(); return !!q.pleinEcran && q.barreHaut !== false; },
    courant: () => { const c = routeur.courant(); return c ? ((routeur.catalogue().find(p => p.id === c) || {}).nom || c) : null; },
    ouverts: () => routeur.vivants().length + routeur.endormis().length });
  if (!modeSurJs) barreHaut.installer(document.body);
  // 🌀 le thème vivant : il suit le gyroscope et l'accéléromètre (seulement à l'accueil, visible, hors Calme)
  if (!modeSurJs) creerMouvement({ prefs, racine });
  // ◌ (0.99.11) le téléphone vivant : la chaleur, la batterie, le son, au bord de l'écran (RS-7 : « on aura l'impression que le téléphone est vivant »)
  // (0.99.19) la peau « auto » : légère dès que l'iPhone passe en économie d'énergie (relu toutes les 60 s et au retour dans l'app)
  if (appleIci) { const economie = () => { if (prefs.lire().peau !== 'auto' || document.hidden) return; PloxiApple.systeme().then((x) => { const e = x && x.economie ? '1' : '0'; if (document.documentElement.getAttribute('data-px-economie') !== e) { document.documentElement.setAttribute('data-px-economie', e); prefs.appliquer(); } }).catch(() => {}); };
    economie(); setInterval(economie, 60000); document.addEventListener('visibilitychange', economie); prefs.surChangement(economie); }
  // ♿ (0.99.44) les aides motrices d'iOS (regard, tête, contrôle de sélection, AssistiveTouch, VoiceOver) : les grandes cibles en « auto » ;
  // au lancement et à chaque retour dans l'app (on les allume dans Réglages iOS, puis on revient). jOSNatif.assistance() pour les ploxions.
  if (appleIci) { const assistance = () => { if (document.hidden) return; PloxiApple.assistance().then((a) => { const on = !!(a && (a.assistiveTouch || a.selection || a.voiceOver)); if (!!window.__ploxiAssistance !== on) { window.__ploxiAssistance = on; prefs.appliquer(); } }).catch(() => {}); };
    assistance(); document.addEventListener('visibilitychange', assistance); window.jOSNatif.assistance = () => PloxiApple.assistance(); }
  if (!modeSurJs) installerTelVivant({ W: window, prefs, systeme: appleIci ? () => PloxiApple.systeme() : null, batterie: natifLot ? () => window.jOSNatif.batterie() : null });
  prefs.surChangement(() => barreHaut.mesurer());
  window.ploxi0nBarreHaut = barreHaut;
  const rafraichir = () => { if (routeur.courant()) routeur.rafraichirHud(); else routeur.accueil(); };
  compte.surChangement(rafraichir);
  hud.surChangement(() => routeur.rafraichirHud());
  window.addEventListener('online', () => routeur.rafraichirHud()); window.addEventListener('offline', () => routeur.rafraichirHud());
  await majAccueil();
  boot(86, routeur.catalogue().length + ' ploxions à l\'accueil');
  // ⧉ (0.81) jOSApps.monter / peut / ensure / charge, le contrat de la coquille du labo : un ploxion en compose d'autres (ultimate-social :
  // social, chat, carte…). Avant, peut() = « installé » → « indisponible ici » ; maintenant le sous-ploxion s'installe tout seul (src/shim/apps-a-la-demande.js)
  let catalogueIds = new Set();
  const lireCatalogueIds = () => depot.catalogue({ reseau: false }).then(c => { catalogueIds = new Set((c.items || []).map(x => x.id)); }).catch(() => {});
  lireCatalogueIds();
  installerAppsALaDemande({ W: window, connu: (id) => routeur.connait(id) || depot.packLocal().some(p => p.id === id) || catalogueIds.has(id) || (!catalogueIds.size && navigator.onLine !== false),
    ensureApp: async (id) => { if (!routeur.connait(id) && !(await installerSilencieux(id))) throw new Error('ploxion « ' + id + ' » : introuvable au labo'); return routeur.chargerApp(id); } });
  // ◺◿ (0.89) les koins remplacent le dock et le HUD (le carnet de RS-7, docs/KOINS.md) : ⚙ › HUD et dock › Les koins
  // ◺◿ (0.97, RS-7 : « pourquoi besoin d'un dock quand on a des koins » — « mais la suppression du dock, c'est pour le mode organique ») :
  // en organique, les koins toujours (plus de dock) ; ailleurs, le réglage d'avant
  // ◩ (15.11) le xerkoin du ploxion courant dans les koins ouverts : le bion jOSXerkoin du labo (chargé s'il manque) lit son describe()
  let xkCharge = null;
  const reglagesKoins = creerReglagesKoins({ prefs, maj: MAGASIN ? null : maj, ouvrir: (id) => routeurProxy.ouvrir(id) });
  const xerkoinBion = () => window.jOSXerkoin ? Promise.resolve(window.jOSXerkoin) : MAGASIN ? Promise.reject(new Error('bion')) : (xkCharge || (xkCharge = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://labo.j0bot.ch/px/bion-app/jOSXerkoin.js'; s.onload = () => (window.jOSXerkoin ? ok(window.jOSXerkoin) : ko(new Error('bion'))); s.onerror = () => { xkCharge = null; ko(new Error('réseau')); }; document.head.appendChild(s); })));
  // △ (0.99.73, extrapolation 2 « les koins comme seule grammaire ») un ploxion DÉCLARE ses koins au lieu de dessiner une barre :
  // window.jOSKoins.declarer(id, { ouvert: 'compact' | 'bande' | 'mini' | 'grand', actions: [{ glyphe, nom, faire() }] }) ; la bande des koins les montre
  // (avant le xerkoin du labo), et le format du koin ouvert suit. Les ploxions internes s'y mettent (Contacts, Notifs) ; ceux du labo peuvent aussi.
  const koinsDeclares = new Map();
  const escK = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.jOSKoins = { declarer: (id, d) => { if (id && d && Array.isArray(d.actions)) koinsDeclares.set(String(id), { ouvert: d.ouvert, actions: d.actions.filter(a => a && typeof a.faire === 'function').slice(0, 8) }); }, retirer: (id) => koinsDeclares.delete(String(id)), declares: () => [...koinsDeclares.keys()] };
  window.jOSKoins.declarer('contacts', { ouvert: 'bande', actions: [{ glyphe: '◍', nom: 'iPhone', faire: () => contactsPx.importerIphone() }, { glyphe: '▤', nom: 'fichier', faire: async () => { const l = await window.jOSNatif.choisirFichiers({ types: '.vcf,application/json', plusieurs: true }); for (const f of l || []) await contactsPx.importerFichier(f); } }] });
  window.jOSKoins.declarer('galerie', { ouvert: 'bande', actions: [['cejour', '◷', 'ce jour-là'], ['videos', '▷', 'vidéos'], ['favoris', '♥', 'favoris'], ['tout', '▦', 'tout']].map(([k, g, n]) => ({ glyphe: g, nom: n, faire: () => { const b = document.querySelector('[data-gl-puce="' + k + '"]'); if (b) b.click(); } })) });
  window.jOSKoins.declarer('notifs', { ouvert: 'bande', actions: [{ glyphe: '◌', nom: 'surprises', faire: () => { const b = document.querySelector('[data-nt-surprises]'); if (b) b.click(); } }, { glyphe: '✓', nom: 'tout lu', faire: () => { const b = document.querySelector('[data-nt="lu"]'); if (b) b.click(); } }] });
  // (RS-1 acc5bd5 a retiré la bande xerkoin du labo : elle s'affichait partout) seuls les koins DÉCLARÉS reviennent, et seulement dans leur ploxion
  const koinsDuCourant = () => { const id = routeur.courant();
    // ◌ (0.99.75, le septax des koins) à l'accueil, les koins ouverts montrent ce que tu vas ouvrir maintenant (le bion jOSPrediction)
    if (!id) { const l = predicteur.maintenant(4); if (!l.length) return null; const cat = routeur.catalogue();
      return Promise.resolve({ html: '<div class="xk__b px-xk-decl px-xk-septax">' + l.map((x, i) => { const p = cat.find(c => c.id === x.id); return '<button type="button" data-a="' + i + '"><span class="px-xk-gl">' + glyphePloxion(p || { id: x.id }) + '</span><small>' + escK(p ? p.nom : x.id) + '</small></button>'; }).join('') + '</div>', lancer: (i) => l[i] && routeurProxy.ouvrir(l[i].id) }); }
    // △ (0.99.78, RS-1) un ploxion du labo sans koins déclarés : ses actions lues dans son describe() (relu à chaque ouverture), lancées par jOSPorts
    const dk0 = koinsDeclares.get(id);
    const dk = dk0 && dk0.actions.length ? dk0 : (() => { const l = actionsDescribe(window.jOSApps && window.jOSApps[id]); return l.length ? { actions: l.map(a => ({ glyphe: a.glyphe, nom: a.nom, faire: () => lancerAction(id, a) })) } : null; })();
    if (!dk || !dk.actions.length) return null; return Promise.resolve({ html: '<div class="xk__b px-xk-decl">' + dk.actions.map((a, i) => '<button type="button" data-a="' + i + '"><span>' + escK(a.glyphe || '◇') + '</span><small>' + escK(a.nom || '') + '</small></button>').join('') + '</div>', lancer: (i) => { try { return dk.actions[i] && dk.actions[i].faire(); } catch (e) { return null; } } }); };
  const xerkoinCourant = () => { const id = routeur.courant(); if (!id) return null; return xerkoinBion().then((X) => { const x = X.pour(id); return { html: X.bande(x.cells, { t: 64, acts: x.acts }), lancer: (i) => X.lancer(id, x.acts[i]) }; }).catch(() => null); };
  // ◺ (0.99.67, le mode xerboxion du 20.11 réconcilié, RS-7 coord #2120 : « intégrer tout le xer des koins dans le mode xerboxion, pck chill-tekk
  // c'est pour chiller, xerboxion pour essayer d'arriver aussi loin que moi ») : en xerboxion aussi, les koins toujours (le dock s'efface), dessinés
  // avec les réglages des glyphes de l'alien (xb:alien:glyphes) ; une seule bande entre eux, celle de l'app (app.css : celle d'un ploxion s'efface)
  // ▣ (0.99.68, RS-7 23.11 « le but c'est de donner le xer alien en plus à ploxi0n ») : l'alien (ou ton xerion) se balade au-dessus de la bande
  const persoAlien = creerPersoAlien({ W: window, actif: () => !MAGASIN && (prefs.lire().compagnon === 'partout' || ((prefs.lire().mode === 'xerboxion' || prefs.lire().mode === 'xeroction') && prefs.lire().compagnon !== 'off')), calme: () => !!prefs.lire().calme, ouvrir: (id) => routeurProxy.ouvrir(id), commande: (t) => commandes.executer(t),   // (0.99.73) partout si tu veux ; ses /commandes = celles de l'app
    skinDistant: async () => { const jb = mesBoxions.actif() ? window.jOSBoxion : null; if (!jb || !jb.load) return null; const nom = String(compte.etat().nom || '').toLowerCase().replace(/[^a-z0-9-]/g, ''); for (const k of [nom ? 'skin-' + nom : null, 'skin'].filter(Boolean)) { try { const r = await jb.load('compagnon', k); const d = r && r.data !== undefined ? r.data : r; const u = typeof d === 'string' ? d : d && (d.png || d.url || d.skin); if (u) return u; } catch (e) { /* suivant */ } } return null; } });   // (0.99.78, RS-1) le skin choisi au labo
  setTimeout(() => { try { persoAlien.maj(); } catch (e) { /* le perso attendra */ } }, 2500);
  // ▭ (0.99.80) /px/formes.json par le relais (le HTTP natif) : en adresse absolue, la WebView la demandait au labo, qui ne répond pas de CORS (bloquée, iPhone comme Android)
  setTimeout(() => { majRegleFormes(window, '').then((ok) => { if (ok) { try { majAccueil({ redessiner: true }); } catch (e) { /* plus tard */ } } }); }, 3000);   // la règle a changé au labo : les kions suivent
  prefs.surChangement(() => { try { persoAlien.maj(); } catch (e) { /* plus tard */ } });   // un mode changé (xerboxion, calme) : il vient ou s'en va
  const koins = creerKoins({ fonds: MAGASIN ? {} : { portion: fondFractale({ W: window }) }, actif: () => prefs.lire().koins !== false,   // ◺ (0.99.70, RS-7 23.11 : « tous les ploxions de ploxi0n n'ont pas du tout les koins, il faudrait tout inclure ») : les koins partout, dans tous les modes, chill-tekk compris ; un réglage explicite les coupe
   
    glyphes: () => (prefs.lire().mode === 'xerboxion' ? glyphesAlien(window) : null), vibrer: (x) => vibrer(x), calme: () => !!prefs.lire().calme, actions: {
    // ⊞ (0.99.67, RS-7 coord #2203) les réglages en koins depuis le koin gauche : les mises à jour (la capture : à jour tout seul, fréquence, les
    // bions aussi, vérifier), l'haptique, le calme…, installés, ⊞ tous les réglages
    reglages: () => reglagesKoins.liste(), basculerReglage: (id) => reglagesKoins.basculer(id),
    // ⧗● (0.99.96, RS-7 dans coord : « je peux pas faire des tsoins depuis ploxi0n ») le koin de l'enregistreur de tsoins de gestes (src/lot/gestes.js)
    gestes: () => gestes.basculer(), sous_gestes: () => (gestes.enCours() ? '● ' + gestes.chrono() : ''),
    // ⌁ (0.99.105) le koin du xion : l'état du VPN, le mode, le trafic (le ploxion xion)
    xion: () => routeurProxy.ouvrir('xion'), sous_xion: () => (xionRef && xionRef.statut() === 'connecte' ? '⌁ dans le xion' : ''),
    // (22.11, RS-7 coord #2234) un message qui dit où on en est (« pas encore semé ici » était obscur), posé au-dessus de la bande (app.css)
    koins: () => (routeur.connait('xerkion-perso-koin-ion') ? routeur.ouvrir('xerkion-perso-koin-ion') : routeur.signaler('△ : pas encore de koin pour cette vue')),
    xerkoin: koinsDuCourant,   // △ (0.99.73) les koins déclarés par le ploxion ouvert (pas la bande du labo)
    ouvert: () => { const id = routeur.courant(); if (!id) return 'grand'; const dk = koinsDeclares.get(id); if (dk && dk.ouvert) return dk.ouvert; try { const v = (JSON.parse(localStorage.getItem('xerkoin:valid') || '{}') || {})[id] || {}; return v.ouvert || (actionsDescribe(window.jOSApps && window.jOSApps[id]).length ? 'bande' : 'compact'); } catch (e) { return 'compact'; } },   // (0.99.78) un ploxion du labo à koins : la bande
    temps: () => routeurProxy.ouvrir('passe'),   // ○ (0.97) le wormion : se balader dans le temps (le passé)
    xers: () => routeur.faire('mes-xers'), carte: () => routeur.faire('map'),   // □ portion : la map (0.90) ; (0.99.47) ces deux-là étaient avalés par le commentaire d'au-dessus
    // ⊠ (0.99.47) la case xer : les quatre modes, sur place ; en choisir un change le xer de l'accueil
    modes: () => MODES.map(([id, glyphe, nom]) => ({ id, glyphe, nom, on: (prefs.lire().mode || 'chill-tekk') === id })),
    choisirMode: (id) => prefs.regler({ mode: id }).then(() => { if (!routeur.courant()) routeur.faire('accueil'); }).catch(() => {}),
    // △ (0.99.47) le koin du ion, « ici, maintenant » (une proposition, docs/KOINS.md) : ce qui vit, qui est autour
    sous_koins: () => { const v = routeur.vivants().length, p = (proche && proche.etat().actif && proche.maille && proche.maille()) ? proche.maille().pairs().filter(x => x.direct).length : null;
      return [v ? v + ' vivant' + (v > 1 ? 's' : '') : 'rien ne vit', p != null ? p + ' voisin' + (p > 1 ? 's' : '') : null].filter(Boolean).join(' · '); },
    tsoin: () => tsoinNatif.ouvrir(), journal: () => routeurProxy.ouvrir('journal-tsoins'), commandes: () => palette.ouvrir('/'), accueil: () => routeur.faire('accueil'),
    quoi: () => { if (window.ploxi0nTuto && window.ploxi0nTuto.cestQuoi) window.ploxi0nTuto.cestQuoi(); },   // ⓘ (0.95) c'est quoi ça ?
    toi: () => routeurProxy.ouvrir('reglages-app'), retour: () => (routeur.courant() ? routeur.retour() : null), minimiser: () => routeur.faire('minimiser'),
    // ○ □ (0.92) les trackpads : le temps (le plus récent d'abord), et les directions du portion
    listeTemps: () => { const cat = routeur.catalogue(), nom = (id) => ((cat.find(p => p.id === id) || {}).nom || id); return [...routeur.vivants().slice().reverse(), ...routeur.endormis()].filter((id, i, l) => id !== routeur.courant() && l.indexOf(id) === i).slice(0, 12).map(id => ({ id, nom: nom(id) })); },
    aller: (id) => routeurProxy.ouvrir(id), precedente: () => routeur.faire('precedente'), suivante: () => routeur.faire('suivante'),
    // ▭ (0.99.60) le ploxion où tu es, pour la bande (◇ prend son glyphe)
    courant: () => { const id = routeur.courant(); if (!id) return null; const p = routeur.catalogue().find(x => x.id === id) || { id }; return { id, nom: p.nom || id, svg: glyphePloxion(p) }; } } });
  koins.poser(); prefs.surChangement(() => koins.poser());
  // 🧹 (0.99.65) le clavier ouvert : html.px-clavier (la bande des koins s'efface) ; le plugin Keyboard dans l'app, la hauteur visible dans un navigateur
  suivreClavier({ W: window, natif: natifLot });
  window.ploxi0n = { ...(window.ploxi0n || {}), acces, labos, mur, servir, mesBoxions, boxion, shim, routeur, prefs, depot, compte, version: VERSION, modeConnecte: reglerModeConnecte, koins, langue: langueApp };   // (0.99.73) garde le septax posé avant
  // 👁 (0.99.46) piloter de la tête ou du regard (⚙ › Piloter de la tête) : notre suivi, PloxiRegard (ARKit) + src/bions/tete.js
  const regard = creerRegard({ W: window, boxion, vibrer: (x) => vibrer(x), routeur, signaler: (t) => routeur.signaler(t), inverse: () => !!prefs.lire().regardInverse,
    natif: natifLot && ploxiIci('PloxiRegard') ? creerRegardNatif({ plugin: PloxiRegard }) : null });
  window.jOSRegard = regard.api; window.ploxi0nRegard = regard;
  { let avant = 'non'; const suivre = () => { const m = prefs.lire().regard || 'non'; if (m === avant) return; avant = m; regard.regler(m).catch((e) => { routeur.signaler('👁 ' + ((e && e.message) || 'impossible')); avant = 'non'; prefs.regler({ regard: 'non' }).catch(() => {}); }); };
    suivre(); prefs.surChangement(suivre); }
  { let inv = !!prefs.lire().regardInverse; prefs.surChangement(() => { const n = !!prefs.lire().regardInverse; if (n !== inv) { inv = n; if (regard.mode() !== 'non') regard.regler(regard.mode()).catch(() => {}); } }); }
  // ⇪ (0.99.83, RS-7 : « avoir l'option partager avec ploxi0n ») la boîte de réception de l'extension de partage (ios/App/PloxionPartage) :
  // relevée au lancement, au retour au premier plan et sur ploxi0n://partage ; une feuille pour ranger chaque envoi (src/natif/partage-recu.js)
  const partageRecu = creerPartageRecu({ W: window, plugin: ploxiIci('PloxiPartage') ? PloxiPartage : null, boxion, vibrer: (x) => vibrer(x),
    convertir: (c) => (window.Capacitor && window.Capacitor.convertFileSrc ? window.Capacitor.convertFileSrc(c) : c),
    versBoxion: (f, c) => (photosVersBoxion ? photosVersBoxion(f, c) : Promise.resolve(null)),
    ouvrirLien: (u) => { const r = lienRecu(u); if (r && r.id) return routeurProxy.ouvrir(r.id, r.lien ? { lien: r.lien } : undefined); return window.jOSNatif.navigateur ? window.jOSNatif.navigateur(u) : window.open(u, '_blank'); },
    ploxions: () => routeur.catalogue().filter(p => !p.cache).sort((x, y) => String(x.nom || x.id).localeCompare(String(y.nom || y.id), 'fr')),
    ouvrirPloxion: async (id, partage) => { await routeurProxy.ouvrir(id, { partage }); if (window.jOSPorts && window.jOSPorts.emit) window.jOSPorts.emit(id, 'partage', partage); } });
  window.ploxi0n = window.ploxi0n || {}; window.ploxi0n.partageRecu = partageRecu; window.ploxi0n.notifsPx = notifsPx;   // (méga tsoin) le faux iPhone y pose des notifs
  // ◆ (0.99.85, RS-7 : « qu'on puisse tourner les app en 3d ») l'accueil du xerion dessiné : ses objets 3D deviennent vivants
  const icones3D = creerIcones3D({ W: window }); window.ploxi0n.icones3D = icones3D;
  window.addEventListener('ploxi0n:accueil-xerion', (e) => { const ec = e.detail && e.detail.ecran; window.requestAnimationFrame(() => { icones3D.hydrater(ec).catch(() => {}); }); });
  // ◆ (méga tsoin du xer, RS-7 via RS-1) l'accueil du xerion en xer de portion : le donut (jOSBande3D, porté par l'app), les familles sur l'anneau,
  // leurs ploxions sur le tube, l'objet 3D ou le glyphe dans chaque case, un « + » partout ; la grille simple reste si le bion manque
  // ◆ (méga tsoin, marches 2 et 4) le xerion habille les ploxions : les barres d'onglets en cylindre, les listes en roues (src/app/habiller-xer.js)
  import('./app/habiller-xer.js').then((H) => { window.ploxi0n.habits = H.creerHabillageXer({ W: window, racine, actif: () => ['xerion', 'xeroction'].includes(prefs.lire().mode) }); }).catch(() => {});   // (30.11) le xeroction aussi : RS-7 y vit
  let portionMontee = null;
  window.addEventListener('ploxi0n:accueil-xerion', (e) => {
    const d = e.detail || {}, hote = d.ecran && d.ecran.querySelector('[data-xr-portion]'); if (!hote) return;
    if (portionMontee) { try { portionMontee.detruire(); } catch (er) { /* */ } portionMontee = null; }
    import('./app/xer-portion.js').then(async (X) => {
      const onglets = X.famillesPortion(d.devant || [], d.tous || []), apps = [...(d.devant || []), ...(d.tous || [])];
      const nomEl = d.ecran.querySelector('[data-xr-portion-nom]');
      hote.hidden = false;
      const m = await X.monterPortion({ W: window, hote, onglets, nomEl, glyphes: X.glyphesPortion(apps, { id3D, glyphe: (p) => glyphePloxion(p), version: VERSION_3D }),
        ouvrir: (id) => routeur.ouvrir(id), plus: MAGASIN ? false : () => routeur.ouvrir('marketplace') });
      if (!m) { hote.hidden = true; return; }
      portionMontee = m; hote.setAttribute('data-monte', '1'); if (nomEl) nomEl.hidden = false;
      const grille = d.ecran.querySelector('[data-xr-devant]'); if (grille) grille.hidden = true;
    }).catch(() => { hote.hidden = true; });
  });
  brancherLiens({ routeur, compte, surLien: (r) => { const c = invitationDuLien(r); if (c) boxion.put('social', 'invitation', { code: c, le: Date.now() }).catch(() => {}); }, installer: (id) => routeurProxy.ouvrir(id), lecture: (c) => maintenant.commander(c), lire: (o) => lecteurNatif.ouvrir(o.url, o).catch(() => {}),
    // ☾ (0.64) ploxi0n://dodo et ploxi0n://reveil : un raccourci, le Toucher au dos, ou l'automatisation « quand Sommeil s'active » d'iOS le notent seuls
    actions: { invitation: (u) => !!acces && acces.lien(u), sonnerie: (p) => { if (sonnettePx) sonnettePx.lien(p); }, partage: () => partageRecu.relever({ nouveau: true }).catch(() => {}),
      // ◷ (0.99.97) les boutons du widget Tempion : ploxi0n://tempion/<ralentit|accelere|arrete|boucle> → un tsoin (et l'akinator l'apprend)
      tempion: (u) => { widgetsAccueil.ressenti(u.pathname.replace(/^\/+/, '').split('/')[0]).then((x) => { if (!x) { routeurProxy.ouvrir('tempion'); return; } tsoinNatif.enregistrer({ texte: x.texte, genre: 'fait', ploxion: 'tempion' }).catch(() => {}); routeur.signaler(x.texte + ' : noté'); }).catch(() => {}); }, dodo: () => tsoinNatif.dodo().then(() => routeur.signaler('☾ dodo noté')).catch(() => {}), reveil: () => tsoinNatif.reveil().catch(() => {}),
      // ⇄ (0.99.67) ploxi0n://cff?lien=… : « partager » un trajet de l'app CFF vers ploxi0n (une action de Raccourcis) → le calendrier, le rappel
      cff: (u) => { cff.ajouter(u.searchParams.get('lien') || u.searchParams.get('url') || u.searchParams.get('texte') || '').catch(() => routeur.signaler('⇄ pas pu lire ce trajet')); },
      tsoin: () => tsoinNatif.ouvrir({}), vocal: () => vocal.basculer().catch(() => {}), lampe: () => window.jOSNatif.lampe().catch(() => {}),
      // 🎛 (0.99.43) Proche (allumer / éteindre, comme le Bluetooth), la balade (la Live Activity de mappion), les toilettes guidées
      proche: () => { if (proche.etat().actif) { proche.arreter().then(() => routeur.signaler('◉ Proche éteint')).catch(() => {}); return; } routeur.ouvrir('proche'); proche.demarrer().catch(() => {}); },
      balade: () => { const B = window.jOSVeilleNatif && window.jOSVeilleNatif.balade; if (!B) return routeur.signaler('🏝 la balade : sur l\'iPhone seulement');
        (etatCtl.balade ? B.fin().then(r => routeur.signaler('🏝 balade finie · ' + Math.round((r && r.metres) || 0) + ' m')) : B.debut({ titre: 'balade', ploxion: 'mappion' }).then(() => routeur.signaler('🏝 la balade est sur l\'écran verrouillé')))
          .catch((er) => routeur.signaler('🏝 ' + ((er && er.message) || 'impossible'))); },
      toilettes: () => { routeur.ouvrir('autour'); autour.toilettes().catch(() => {}); },
      // ◈ (0.99.59) ploxi0n://xer/<mode> : le widget d'un xer t'y amène
      xer: (u) => { const m = modeNormal(decodeURIComponent(String(u.pathname || '').replace(/^\/+/, '').split('/')[0])); if (MODES.some(x => x[0] === m)) prefs.regler({ mode: m }).then(() => routeur.accueil()).catch(() => {}); else routeur.accueil(); },
      // 👣 (0.99.58) la veille de mappion depuis le Centre de contrôle : elle te suit (lieux, pas, vitesse, allure, capteurs) ou s'arrête
      veille: () => { if (MAGASIN) return routeur.accueil(); const V = window.jOSVeilleNatif; if (!V) return routeur.signaler('◷ la veille : sur l\'iPhone seulement');
        V.etat().then(r => (r && r.actif
          ? V.arreter().then(() => routeur.signaler('◷ veille éteinte'))
          : V.demarrer({ fine: true, capteurs: true }).then(() => routeur.signaler('◷ la veille te suit : tes lieux, tes pas, ta vitesse'))))
          .catch((er) => routeur.signaler('◷ ' + ((er && er.message) || 'impossible'))); } } });   // une icône de l'écran d'accueil vers un ploxion absent : installé à la volée
  // « Dis à ploxi0n … » (Siri, la dictée) : une phrase → une action
  async function commande(texte) {
    const c = comprendre(texte);
    await boxion.append('tsoins', { kind: 'action', k: 'siri', d: String(texte).slice(0, 300), action: c.action, source: 'siri' }).catch(() => {});
    if (c.action === 'ouvrir' || c.action === 'ouvrir-ou-chercher') {
      const p = trouverPloxion(c.quoi, routeur.catalogue());   // le vocabulaire du xerboxion + un rapprochement phonétique
      if (p) return routeur.ouvrir(p.id);
      return routeur.ouvrir('marketplace', { chercher: '1', q: c.quoi });
    }
    if (c.action === 'chercher') return routeur.ouvrir('marketplace', { chercher: '1', q: c.quoi });
    if (c.action === 'noter') { await tsoinNatif.enregistrer({ texte: c.quoi, genre: 'note' }); return true; }
    if (c.action === 'accueil') return routeur.accueil();
    if (c.action === 'minimiser') return routeur.minimiser();
  }
  window.ploxi0nCommande = commande;
  raccourcis = creerRaccourcis({ routeur, boxion, commande });
  // les valeurs pour « Lire une valeur de ploxi0n » (Raccourcis, Siri ; les widgets ensuite) ; un ploxion publie les siennes (préfixe px.)
  window.ploxi0nWidgets = { publier: () => publierValeurs(), etat: async () => { try { const { Preferences } = await import('@capacitor/preferences'); return JSON.parse((await Preferences.get({ key: 'ploxi0n.widgets-etat' })).value || 'null'); } catch (e) { return null; } } };
  window.jOSRaccourcis = { publierValeur: (cle, titre, valeur) => raccourcis.valeur('px.' + String(cle), titre, valeur) };
  async function publierValeurs() {
    const jour = new Date().toISOString().slice(0, 10), e = compte.etat();
    const t = await boxion.lire('tsoins', { limite: 2000 }).catch(() => []);
    const duJour = t.filter(x => new Date(x.t).toISOString().slice(0, 10) === jour), dernier = t[t.length - 1];
    await raccourcis.valeur('tsoins-jour', 'Tsoins aujourd\'hui', duJour.length);
    await raccourcis.valeur('dernier-tsoin', 'Dernier tsoin', dernier ? (dernier.entry.d || dernier.entry.action || dernier.entry.kind || '') : '—');
    await raccourcis.valeur('ploxions', 'Ploxions installés', (await depot.installes()).length);
    await raccourcis.valeur('compte', 'Compte', e.connecte ? (e.nom + ' · ' + e.palier) : 'pas connecté');
    await raccourcis.valeur('mode', 'Mode connecté', modeConnecte ? 'oui' : 'non');
    await raccourcis.epingles(hud.config().epingles.map(id => routeur.catalogue().find(p => p.id === id)).filter(Boolean));
    await cube.publier();
  }
  hud.surChangement(() => publierValeurs().catch(() => {}));
  raccourcis.publier(routeur.catalogue()).catch(() => {});   // le catalogue est déjà là : seulement le publier vers Raccourcis
  // 🧭 (0.95) le guide : apprendre en faisant (une fois par version du guide), les astuces au bon moment, « c'est quoi ça ? » ;
  // ⚙ › À propos › « revoir le guide »
  const tuto = creerGuide({ boxion, routeur: () => routeur, vibrer: (x) => vibrer(x), demo, connecter: sansLabo ? null : () => compte.connecter() });
  window.ploxi0nTuto = tuto;
  // ✦ après une mise à jour : ce qui a changé (pas au tout premier lancement : le tuto)
  const nouveautes = creerNouveautes({ liste: nouveautesDuBuild(NOUVEAUTES), boxion, version: VERSION, vibrer: (x) => vibrer(x), essayer: (nom) => demo.jouer(nom) });
  window.ploxi0nNouveautes = nouveautes;
  // ⬡ (2.0.10, RS-7 : « j'ai plus rien, vraiment rien ») quelle version est là, et rien n'est perdu
  const edition = creerEdition({ W: window, boxion, magasin: MAGASIN, version: VERSION, vibrer: (x) => vibrer(x), sauver: () => envoyerSauvegarde({ boxion, version: VERSION }), compte: () => !!(compteRef && compteRef.etat().connecte),
    compter: async () => ({ caches: await depot.caches(), ploxions: ((await boxion.get('marketplace', 'installes').catch(() => null)) || []).length, tsoins: (await tsoinNatif.liste(5000).catch(() => [])).length }),
    // (2.2.1) la sonde des labos : /healthz du labo est une page de 4,7 Mo en 14 s, l'app le croyait muet alors qu'il répondait
    coupe: () => !sansLabo && !modeConnecte, allumer: () => reglerModeConnecte(true),
    labo: async () => { if (navigator.onLine === false || !labos) return true; await labos.revenir(); return labos.vivant(labos.courant()); } });
  tuto.auDemarrage().then((premier) => nouveautes.auDemarrage({ premierLancement: premier })).catch(() => {}).then(() => edition.auDemarrage()).catch(() => {});
  // « ok » pour la boîte noire seulement APRÈS la reprise de la session : un ploxion qui plante en se rouvrant compte comme un plantage
  // au lancement, et la fois suivante il restera endormi
  let plantesAvant = 0;
  const lancementOk = async () => { boot(100, 'prêt');
    // ⟳ (2.1.0) l'accueil est là : la version venue de ton boxion reste ; ⌕ et la recherche de l'iPhone connaît les ploxions (leurs noms, rien d'autre), quand la liste change
    if (majWeb) majWeb.confirmer().catch(() => {});
    if (plugionsNatifs.some((d) => d.id === 'recherche' && !d.raison())) { const l = choses(routeur.catalogue()), n = l.map((x) => x.id).join(' '); boxion.get('reglages', 'recherche-ios').then((d) => (d === n ? null : window.jOSNatif.recherche.indexer({ choses: l }).then(() => boxion.put('reglages', 'recherche-ios', n)))).catch(() => {}); }
    try { const j = window.__bootJournal && window.__bootJournal(); if (j) boxion.put('reglages', 'demarrage', { ...j, version: VERSION, le: new Date().toISOString() }).catch(() => {}); } catch (e) { /* */ } try { window.__bootFin && window.__bootFin(); } catch (e) { /* */ } try { const { Preferences } = await import('@capacitor/preferences'); await Preferences.set({ key: 'ploxi0n.lancement', value: 'ok' }); } catch (e) { /* hors iPhone */ } };
  // la boîte noire (AppDelegate) : la page a fini de démarrer → « ok » ; un lancement planté avant est signalé (et le mode sûr)
  try {
    const { Preferences } = await import('@capacitor/preferences');
    const n = +((await Preferences.get({ key: 'ploxi0n.plantages' })).value || 0), sur = (await Preferences.get({ key: 'ploxi0n.mode-sur' })).value === '1';
    plantesAvant = n;
    if (n > 0) {
      await boxion.append('tsoins', { kind: 'app', action: 'plantage-au-lancement', n, sur }).catch(() => {});
      const b = document.createElement('div'); b.className = 'px-bulle';
      b.innerHTML = '⚠ ploxi0n a planté ' + n + ' fois au lancement' + (sur ? ' — <b>mode sûr</b> (clavier et widgets en pause)' : '') + '. ' + (MAGASIN ? 'Tes données sont là. <u data-rapport>écrire à l\'assistance</u>' : '<u data-rapport>envoyer à bother me</u>');
      racine.appendChild(b); setTimeout(() => b.remove(), 9000);
      b.addEventListener('click', () => { b.remove(); if (MAGASIN) return window.jOSNatif.navigateur(ASSISTANCE); routeurProxy.ouvrir('bother', { texte: 'ploxi0n ' + VERSION + ' : ' + n + ' plantage(s) au lancement' + (sur ? ', mode sûr' : '') + ' — ' + navigator.userAgent }); });
    }
  } catch (e) { /* hors iPhone */ }
  // un ploxion a navigué la page vers /px/<id>?… (labo) : l'app s'est rechargée là — on rouvre CE ploxion, avec ses paramètres
  const chemin = location.pathname.match(/^\/px\/([^/?#]+)/);
  if (chemin) {
    const pid = decodeURIComponent(chemin[1]), params = Object.fromEntries(new URLSearchParams(location.search));
    try { history.replaceState(null, '', '/'); } catch (e) { /* */ }
    if (await routeurProxy.ouvrir(pid, Object.keys(params).length ? params : null)) { lancementOk(); return; }
  }
  const id = decodeURIComponent((location.hash.match(/^#\/(.+)$/) || [])[1] || '');
  // l'écran de chargement s'en va dès que l'accueil est là ; la session d'avant se rouvre ensuite, sous les yeux (le ploxion qui monte)
  await routeur.accueil();
  boot(94, 'accueil prêt');
  try { window.__bootFin && window.__bootFin(); } catch (e) { /* */ }
  if (id && routeur.connait(id)) await routeur.ouvrir(id);
  else {
    // la session d'avant (fermée, tuée par iOS, plantée) : le ploxion de devant revient ; après un plantage au lancement, tout dort 💤
    const sess = !modeSurJs && prefs.lire().reprendre !== false ? await boxion.get('reglages', 'session').catch(() => null) : null;
    if (sess && Array.isArray(sess.vivants) && sess.vivants.length) {
      await routeur.restaurer(sess, { devant: plantesAvant === 0 }).catch(() => routeur.accueil());
      if (plantesAvant > 0) { const b = document.createElement('div'); b.className = 'px-bulle'; b.textContent = '💤 tes ' + sess.vivants.length + ' ploxion(s) d\'avant dorment dans ⧉ (glisse un bord pour y revenir)'; racine.appendChild(b); setTimeout(() => b.remove(), 6000); }
    } else routeur.accueil();
    if (!MAGASIN && prefs.lire().depart === 'seption') routeur.ouvrir('seption'); else if (prefs.lire().depart !== 'accueil') xerminal.ouvrir();   /* △ (0.99.103) le départ, c'est xb (réglage : Navigation › Le départ) */
  }
  lancementOk();
  // le boxion local a été lent : le dire ; et, plus tard, ranger le cache des routes (il grossissait sans fin : une clé par sondage)
  if (boxion.lents().length) { const b = document.createElement('div'); b.className = 'px-bulle'; b.textContent = '⚠ le stockage du téléphone a été lent (' + boxion.lents().length + ' appel(s) > 5 s) : l\'app s\'est ouverte quand même ; ⚙ › Données › vider le cache peut aider'; racine.appendChild(b); setTimeout(() => b.remove(), 9000); }
  setTimeout(async () => {
    try {
      const l = await boxion.list('routes'); let n = 0;
      const vieux = l.filter(x => /[?&](since|t|_|after|ts|depuis)=/.test(x.key));
      const reste = l.filter(x => !vieux.includes(x)).sort((a, b) => (b.maj || 0) - (a.maj || 0)).slice(300);
      for (const x of [...vieux, ...reste]) { await boxion.del('routes', x.key); n++; }
      if (n) console.info('[ploxi0n] cache des routes rangé :', n, 'entrées');
    } catch (e) { /* */ }
  }, 15000);
  // un raccourci (Siri, l'app Raccourcis, une automatisation) a pu demander un ploxion ou noter un tsoin
  raccourcis.recevoir().catch(() => {});
  partageRecu.relever({ nouveau: true }).catch(() => {});   // ⇪ (0.99.83) ce qu'on a partagé avec ploxi0n pendant qu'elle dormait
  publierValeurs().catch(() => {});
  // 📁 le dossier « Sur mon iPhone › ploxi0n » (l'app Fichiers) : en différé au lancement, puis à chaque passage en arrière-plan
  const dossier = creerDossier({ boxion, depot });
  window.jOSNatif.fichiers = dossier.api;
  if (!modeSurJs && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) setTimeout(() => dossier.synchroniser().catch(() => {}), 4000);
  // l'app passe en arrière-plan : toutes les vidéos s'arrêtent (sauf l'image dans l'image) ; le son continue (le mode audio, voulu)
  // (0.54, RS-7 : « il faudrait avoir le PiP automatique ») la vidéo qu'on regarde passe en PiP en quittant l'app ; les autres (cachées) s'arrêtent
  // 🛡 (0.63) inactive n'est pas partie : pas de PiP par-dessus le lecteur natif, ni pendant la fractale, ni juste après un toucher (l'inactivité vient
  // alors de ce qu'il a ouvert — Face ID, une alerte d'autorisation — : le PiP y sautait au visage, « un lecteur vidéo random qui pop ») ; un hôte visible
  function pipAuto() { try { const g = lecteurNatif.garde; if (g.occupe() || g.toucheRecent() || document.querySelector('#ploxi0n.px-fx')) return;
    const c = routeur && routeur.courant(), h = c && document.querySelector('.px-hote[data-ploxion="' + CSS.escape(c) + '"]'); const m = h && !h.hidden && [...h.querySelectorAll('video')].find(v => !v.paused && !v.ended);
    if (m && m.webkitSupportsPresentationMode && m.webkitSupportsPresentationMode('picture-in-picture') && m.webkitPresentationMode !== 'picture-in-picture') m.webkitSetPresentationMode('picture-in-picture'); } catch (e) { /* refusé : elle s'arrête */ } }
  function couperVideosArrierePlan() { lecteurNatif.garde.arrierePlan(); pipAuto(); try { for (const m of document.querySelectorAll('video')) { if (!m.paused && document.pictureInPictureElement !== m && !m.webkitPresentationMode?.startsWith?.('picture')) m.pause(); } } catch (e) { /* */ } }
  if (!modeSurJs) { notifs.demarrer(); push.demarrer().catch(() => {}); widgetsPx.rafraichir(); }
  else { const b = document.createElement('div'); b.className = 'px-bulle'; b.textContent = MAGASIN ? '🛟 mode sûr pour ce lancement : le fond photo et le thème vivant sont en pause. Le prochain réessaie tout.' : '🛟 mode sûr pour ce lancement (le prochain réessaie tout). S\'il s\'est ouvert : le coupable est le fond photo, le thème vivant ou la session — dis-le à bother me.'; racine.appendChild(b); setTimeout(() => b.remove(), 9000); }
  // ⌂ (0.99.32) le bouton retour d'Android : ce qui flotte, puis le ploxion, puis rien si ploxion est l'écran d'accueil ; le bouton maison → l'accueil
  if (plateforme() === 'android') import('@capacitor/app').then(({ App }) => { window.ploxi0n_retour = brancherRetourAndroid({ W: window, app: App, routeur, accueil: accueilAndroid,
    flottant: () => { const l = document.querySelectorAll('.px-feuille,.px-voile'); return l.length ? l[l.length - 1] : null; } }); }).catch(() => {});
  appareilXb.auLancement().catch(() => {});   // ▸ (0.99.33) l'agent xb, seulement si « allumé au lancement »
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
    // Face ID (0.55) : en arrière-plan, les ploxions verrouillés se referment ; au retour, celui qui était à l'écran redemande le visage
    import('@capacitor/app').then(({ App }) => { let aReprendre = null; App.addListener('pause', () => { aReprendre = routeur.reverrouiller(); }); App.addListener('resume', () => { const id = aReprendre; aReprendre = null; if (id) routeur.redemander(id).catch(() => {}); }); }).catch(() => {});
    import('@capacitor/app').then(({ App }) => App.addListener('appStateChange', (e) => { if (e.isActive) { raccourcis.recevoir().catch(() => {}); partageRecu.relever({ nouveau: true }).catch(() => {}); carteWidget(); push.releverLivrees().catch(() => {}); notifs.demarrer(); sante.synchroniser().catch(() => {}); } else { notifs.arreter(); publierValeurs().catch(() => {}); dossier.synchroniser().catch(() => {}); couperVideosArrierePlan(); } })).catch(() => {});
  }
}
// (0.69) jamais un écran mort : la raison, ce qu'on peut y faire, et « réessayer » (la base fermée par iOS se rouvre une fois l'iPhone déverrouillé)
demarrer().catch((e) => {
  try { window.__bootFin && window.__bootFin(); } catch (er) { /* */ }
  const r = document.getElementById('ploxi0n'), m = String(e && e.message).replace(/[<&]/g, '');
  r.innerHTML = '<div class="px-erreur px-erreur-boot"><p>ploxi0n n\'a pas pu démarrer : ' + m + '</p>' + (e && e.verrouille ? '<p>Tes données sont chiffrées par iOS tant que l\'iPhone est verrouillé : déverrouille-le, puis réessaie.</p>' : '') + '<button type="button" data-reessayer-boot>↻ réessayer</button></div>';
  const b = r.querySelector('[data-reessayer-boot]'); if (b) b.onclick = () => location.reload();
  if (e && e.verrouille) document.addEventListener('visibilitychange', () => { if (!document.hidden) location.reload(); });   // revenu, déverrouillé : on repart
});
