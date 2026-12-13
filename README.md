# Anime-Sama Ambilight

Une extension Chrome Manifest V3 qui remplace le fond de la page Anime-Sama et du lecteur en mode cinéma par une version floutée et assombrie des images du lecteur Vidmoly.

Elle retire aussi automatiquement les conteneurs publicitaires `#bannRight`, `#bannLeft` et `#blocBottom` de la page Anime-Sama.
Quand l’effet est actif, elle désactive les calques de fond fixes du site. En mode cinéma, le pseudo-fond de `body` reprend l’image ambilight sur tout l’écran derrière le lecteur, à la place de l’ombre noire.
Un bouton **Ambilight** est ajouté à côté de **Cinéma** : il active l’effet, conserve la taille actuelle du lecteur et le centre dans l’écran, puis masque le reste du site pour ne laisser que le lecteur et le fond. Le bouton reste accessible pour quitter ce mode.

## Installation dans Chrome

1. Téléchargez ou clonez ce dépôt.
2. Ouvrez `chrome://extensions`.
3. Activez le **Mode développeur**.
4. Cliquez sur **Charger l’extension non empaquetée** et sélectionnez le dossier du projet.
5. Autorisez l’accès de l’extension aux domaines Anime-Sama et Vidmoly dans Chrome, puis rechargez la page de l’épisode.
6. Cliquez sur l’icône de l’extension puis sur **Activer**. Cliquez de nouveau sur l’icône puis sur **Arrêter** pour restaurer le fond d’origine.

Le lecteur Vidmoly est dans une iframe séparée. L’extension lit les images de sa vidéo avec un canvas, puis les transmet localement au fond Anime-Sama. Les images ne sont jamais envoyées à un serveur ; le rendu se met à jour au rythme de la vidéo.

Si le popup signale une erreur de lecture des images, vérifiez que l’accès aux sites Vidmoly est autorisé et rechargez l’épisode. Si Vidmoly bloque l’accès aux pixels de la vidéo (CORS), le navigateur ne permet pas à l’extension de produire l’ambilight pour cette source.
