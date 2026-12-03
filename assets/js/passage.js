/**
 * PASSAGE.JS
 * Marque « déjà passé par les pages cachées » : chaque page cachée la pose dans le navigateur du visiteur (perso,
 * Portal, sites, ASCII, musée, galerie, Rétrospective) ; ni l'accueil ni les copies d'époque de la Rétrospective ne la
 * posent. Elle reste dans le navigateur : rien ne part de la machine du visiteur. La page d'erreur (404.html) la lit,
 * sous la même clé, pour choisir son visage.
 * Script classique sans effet à l'écran, chargé en async dans le <head> : il ne retarde ni l'affichage ni les autres
 * scripts de la page.
 * Stockage refusé par le navigateur : pas de marque, sans erreur ; la page d'erreur garde alors son visage ordinaire.
 */
try {
    localStorage.setItem('perso-passage', '1');
} catch {
    // Stockage refusé : pas de marque
}
