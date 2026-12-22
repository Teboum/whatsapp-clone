export const VOCAL_LABEL = 'Message vocal';

// Texte court d'un message pour la barre de gauche et les notifications :
// un vocal affiche "Message vocal" au lieu du nom de son fichier audio.
export const messagePreview = (message, vocal) => {
  // 'Vocal Message' : libellé enregistré en base par les anciennes versions.
  if (vocal || message === 'Vocal Message') return VOCAL_LABEL;
  return message;
};
