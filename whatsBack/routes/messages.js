// Messages d'une conversation : texte et vocaux.
import express from 'express';
import multer from 'multer';
import path from 'path';
import Messages from '../dbMessages.js';

const router = express.Router();

// Les fichiers audio des messages vocaux sont stockés dans vocals/, à la
// racine du projet. Sur l'offre gratuite de Render, ce disque est effacé à
// chaque déploiement.
const VOCALS_DIR = path.resolve('vocals');

// Enregistre le vocal reçu sous le nom choisi par le client + « .wav ».
const uploadVocal = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, VOCALS_DIR),
    filename: (req, file, cb) => cb(null, file.originalname + '.wav'),
  }),
}).single('message');

// Tous les messages d'une conversation.
router.get('/messages/sync', async (req, res) => {
  try {
    const chat = await Messages.findById(req.query.chatId).select('messages');
    res.status(200).send(chat ? chat.messages : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ajoute un message à une conversation. Le champ « message » contient soit
// le texte, soit le fichier audio d'un vocal.
router.post('/messages/new', uploadVocal, async (req, res) => {
  const vocal = Boolean(req.file);
  // Pour un vocal, on enregistre le nom du fichier audio.
  const message = vocal ? req.file.filename : req.body.message;
  const { sender } = req.body;

  try {
    await Messages.updateOne(
      { _id: req.body._id },
      {
        $push: { messages: { message, sender, vocal } },
        lastMessage: vocal ? 'Message vocal' : message,
      }
    );
    res.status(201).send({ message, sender, vocal });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Lit le fichier audio d'un vocal.
router.get('/getAudio', (req, res) => {
  // basename : n'accepte qu'un nom de fichier, pour ne jamais lire en
  // dehors du dossier vocals/ (ex. « ../.env »).
  const fileName = path.basename(String(req.query._id || ''));
  res.sendFile(
    path.join(VOCALS_DIR, fileName),
    { headers: { 'Content-Type': 'audio/wav' } },
    (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'file not found' });
      }
    }
  );
});

export default router;
