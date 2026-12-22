// Connexion en deux étapes : numéro de téléphone, puis code à 6 chiffres.
//
// Le format du nom et du numéro est vérifié côté client (Login.js).
import express from 'express';
import USER from '../dbUser.js';
import { getTokenLogin, getTokenRegistration, isCode } from '../jwt.js';
// Twilio (envoi du code par SMS) : désactivé, voir POST /login ci-dessous.
// import twilio from 'twilio';

const router = express.Router();

// Étape 1 : génère le code et le renvoie dans un jeton temporaire.
router.post('/login', async (req, res) => {
  const user = req.body;
  const code = Math.floor(100000 + Math.random() * 900000);

  // ----- Envoi du code par SMS avec Twilio -----
  // Désactivé dans la version en ligne : Twilio est payant et ce projet sert
  // à l'apprentissage. En démo, le code est renvoyé au client et affiché.
  //
  // Pour l'activer :
  //   1. décommenter l'import de twilio en haut du fichier et ce bloc ;
  //   2. définir TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN et TWILIO_PHONE_NUMBER
  //      (le numéro Twilio qui envoie le SMS) dans les variables d'environnement ;
  //   3. ne plus renvoyer `code` dans la réponse ci-dessous.
  //
  // const twilioClient = twilio(
  //   process.env.TWILIO_ACCOUNT_SID,
  //   process.env.TWILIO_AUTH_TOKEN
  // );
  // try {
  //   await twilioClient.messages.create({
  //     from: process.env.TWILIO_PHONE_NUMBER,
  //     to: user.phone,
  //     body: `WhatsClone - votre code de connexion : ${code}`,
  //   });
  // } catch (err) {
  //   console.log(err);
  //   return res.status(500).json({ error: "L'envoi du SMS a échoué" });
  // }

  user.code = code;
  res.status(200).json({ code, token: getTokenRegistration(user) });
});

// Étape 2 : vérifie le code, crée ou met à jour l'utilisateur, puis renvoie
// le jeton de connexion.
router.post('/login-code', isCode, async (req, res) => {
  if (Number(req.body.code) !== req.user.code) {
    return res.status(403).json({ error: 'Code Incorrect' });
  }

  const profile = { ...req.user };
  delete profile.code;
  // 'picture' est la valeur par défaut du modèle : pas de photo choisie.
  if (profile.picture === 'picture') delete profile.picture;
  profile.active = true;

  try {
    const doc = await USER.findOneAndUpdate(
      { phone: profile.phone },
      { $set: profile },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    const user = doc.toObject();
    delete user.__v;
    res.status(200).json({ user, token: getTokenLogin(user) });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
