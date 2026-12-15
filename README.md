# YEON · tunnel de vente produit physique

Tunnel de vente complet pour une marque de soins coréens (exemple fictif « YEON », inspiré de l'univers K-beauty), en HTML, CSS et JavaScript sans dépendance.

## Les pages

| Page | Fichier | Rôle |
|---|---|---|
| Page de capture | `capture.html` | Diagnostic peau en phrase à compléter (3 blancs + prénom et e-mail), routine qui s'écrit en direct et code `BIENVENUE15` (-15 %) |
| Landing page | `index.html` | Présentation de la marque, de la gamme, des ingrédients et du rituel |
| Page de vente | `vente.html` | Vidéo de vente, coffret, avis, cadeaux, bloc prix + garantie, formules et bon de commande |

Parcours : publicité → `index.html` ou `capture.html` → `vente.html?code=BIENVENUE15` (le code est appliqué tout seul).

## Ouvrir en local

```powershell
python -m http.server 8123
```

Puis http://localhost:8123

## À personnaliser avant la mise en ligne

- **Vidéos** : chaque bloc `<div class="video">` est un décor prêt à recevoir ta vidéo. Remplace-le par ton iframe YouTube, Vimeo ou Wistia (commentaires `VIDÉO :` dans le HTML).
- **Avis clients et fondatrice** : prénoms, photos, textes et la persona « Ha-eun Lim » sont des exemples (commentaires `AVIS D'EXEMPLE` et `PERSONA D'EXEMPLE`). Remplace-les par de vrais avis et la vraie personne derrière la marque.
- **Carnet de peau (section résultats)** : les 4 polaroids montrent une même modèle Unsplash pour illustrer le parcours. Remplace-les par les photos d'une vraie cliente, prises avec son accord, aux mêmes étapes (J1, J7, J14, J28).
- **Allégations produit** : « Fabriqué en Corée du Sud », « Sous contrôle dermatologique », « Vegan », pourcentages d'actifs, délais de livraison : à vérifier avec ton fabricant.
- **Prix, codes promo, crème en option** : tout est réglé dans l'objet `OFFRE` en haut de `js/script.js`.
- **Envoi des prospects** : fonction `envoyerProspect()` dans `js/script.js` (systeme.io, Brevo, Mailchimp ou webhook).
- **Paiement** : le bon de commande affiche une confirmation de démonstration. Branche Stripe Checkout, PayPal ou ta plateforme à l'endroit marqué `DÉMO` dans `js/script.js`.
- **Liens légaux** : mentions légales, CGV, confidentialité dans les pieds de page.

## Photos

27 photos Unsplash (licence libre, usage commercial autorisé), optimisées en WebP : 853 Ko au total.
Pour les régénérer ou en changer : modifie la liste `PHOTOS` puis lance

```powershell
python outils/optimiser-photos.py
```

## Composants Rare UI

Quatre composants sont adaptés de [Rare UI](https://rareui.com) (Copyright (c) 2026 Swami Malode, licence MIT + Commons Clause + Attribution) et portés en JavaScript simple :

- compteur à rouleaux (prix du bloc offre, total du bon de commande) ;
- FAQ en conversation (page de vente) ;
- pastille de progression avec sommaire (page de vente, ordinateur) ;
- toasts de confirmation (code copié, code appliqué, crème ajoutée).

La licence demande un lien visible vers rareui.com : il est dans le pied de page de chaque page, ne le retire pas.
Le dépôt source cloné localement dans `vendor/rare-ui` n'est pas versionné (la licence interdit de redistribuer les composants eux-mêmes).
