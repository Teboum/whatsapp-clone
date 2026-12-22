// Contacts et conversations.
import express from 'express';
import Messages from '../dbMessages.js';
import USER from '../dbUser.js';
import { isLogin } from '../jwt.js';

const router = express.Router();

// Échappe les caractères spéciaux pour utiliser une saisie dans une RegExp.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Recherche jusqu'à 5 utilisateurs dont le numéro contient la saisie
// (sauf soi-même). Le « + » ou le « 0 » initial est ignoré, pour qu'on
// trouve « +33 6… » en tapant « 06… ».
router.get('/search-friend', async (req, res) => {
  const search = String(req.query.value || '').replace(/^[+0]/, '');
  try {
    const users = await USER.find({
      phone: { $regex: escapeRegExp(search), $options: 'i' },
      _id: { $ne: req.query.userId },
    }).limit(5);

    res.json(
      users.map(({ _id, name, phone, active }) => ({ _id, name, phone, active }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Ouvre la conversation entre l'utilisateur connecté et un contact,
// en la créant si elle n'existe pas encore.
router.get('/set-chat', isLogin, async (req, res) => {
  const users = [req.query.contactId, req.user._id];
  const findChat = (filter) =>
    Messages.findOne(filter).select('-messages').populate('users', '-password');

  try {
    let chat = await findChat({ users: { $all: users } });
    if (!chat) {
      const created = await Messages.create({ users });
      chat = await findChat({ _id: created._id });
    }
    res.status(200).json(chat);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

// Liste des conversations d'un utilisateur, la plus récente en premier
// (barre de gauche).
router.get('/friend-list', isLogin, async (req, res) => {
  try {
    const chats = await Messages.find({ users: req.query._id })
      .select('-messages')
      .populate('users', '-password')
      .sort({ updatedAt: -1 });
    res.status(200).json({ chats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
