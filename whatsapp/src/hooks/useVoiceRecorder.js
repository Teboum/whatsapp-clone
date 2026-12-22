import { useEffect, useRef, useState } from 'react';
import { useReactMediaRecorder } from 'react-media-recorder';

// Enregistrement d'un message vocal : démarrer, arrêter, réécouter, annuler.
//
// `getFileName` donne le nom du fichier audio à envoyer ; il est appelé quand
// l'enregistrement est terminé.
export default function useVoiceRecorder(getFileName) {
  const { status, startRecording, stopRecording, mediaBlobUrl, clearBlobUrl } =
    useReactMediaRecorder({ audio: true });

  const isRecording = status === 'recording';
  // Fichier prêt à être envoyé, une fois l'enregistrement arrêté.
  const [voiceFile, setVoiceFile] = useState(null);
  // Chrono affiché pendant l'enregistrement, en secondes.
  const [seconds, setSeconds] = useState(0);
  // Passe à true quand on annule pendant l'enregistrement : l'audio produit à
  // l'arrêt sera alors ignoré.
  const discardNext = useRef(false);
  // Toujours la dernière version de getFileName (elle dépend de la
  // conversation ouverte).
  const getFileNameRef = useRef(getFileName);
  getFileNameRef.current = getFileName;

  // Chrono : repart de 0 à chaque enregistrement.
  useEffect(() => {
    if (!isRecording) return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  // À l'arrêt, la librairie fournit une URL vers l'audio : on la transforme
  // en fichier à envoyer, sauf si l'enregistrement a été annulé.
  useEffect(() => {
    if (!mediaBlobUrl) return;
    if (discardNext.current) {
      discardNext.current = false;
      clearBlobUrl();
      return;
    }
    fetch(mediaBlobUrl)
      .then((res) => res.blob())
      .then((blob) =>
        setVoiceFile(
          new File([blob], getFileNameRef.current(), { type: 'audio/wav' })
        )
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaBlobUrl]);

  // Annule l'enregistrement en cours, ou jette celui en attente d'envoi.
  const cancel = () => {
    if (isRecording) {
      discardNext.current = true;
      stopRecording();
    } else {
      clearBlobUrl();
    }
    setVoiceFile(null);
  };

  // Après l'envoi : on repart d'un état vide.
  const reset = () => {
    setVoiceFile(null);
    clearBlobUrl();
  };

  return {
    isRecording,
    micDenied: status === 'permission_denied',
    seconds,
    voiceFile,
    previewUrl: mediaBlobUrl,
    start: startRecording,
    stop: stopRecording,
    cancel,
    reset,
  };
}
