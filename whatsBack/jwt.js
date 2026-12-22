// Jetons JWT et middlewares d'authentification.
//
// Deux sortes de jetons, signés avec deux clés différentes :
//   - jeton « code » : remis par POST /login, il contient le profil saisi et
//     le code à 6 chiffres, le temps de vérifier ce code (POST /login-code) ;
//   - jeton « login » : remis une fois le code vérifié, il identifie
//     l'utilisateur connecté pour les routes protégées.
//
// Rappel : le contenu d'un JWT est lisible par tous (il est signé, pas chiffré).
import jwt from 'jsonwebtoken';

const EXPIRES_IN = '48h';

// Clés lues à l'appel : ce module peut être importé avant le chargement du
// fichier .env.
const secretCode = () => process.env.JWT_SECRET_CODE;
const secretLogin = () => process.env.JWT_SECRET_LOGIN;

export const getTokenRegistration = (user) =>
  jwt.sign({ code: user }, secretCode(), { expiresIn: EXPIRES_IN });

export const getTokenLogin = (user) =>
  jwt.sign(user, secretLogin(), { expiresIn: EXPIRES_IN });

// Crée un middleware qui vérifie le jeton de l'en-tête
// « Authorization: Bearer <jeton> » et place son contenu dans req.user.
const requireToken = (getSecret, getUser) => (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ error: 'Token is not supplied' });
  }
  const token = header.slice('Bearer '.length);
  jwt.verify(token, getSecret(), (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'invalid Token' });
    }
    req.user = getUser(decoded);
    return next();
  });
};

// Étape de vérification du code : req.user = profil saisi + code attendu.
export const isCode = requireToken(secretCode, (decoded) => decoded.code);

// Routes réservées aux utilisateurs connectés : req.user = l'utilisateur.
export const isLogin = requireToken(secretLogin, (decoded) => decoded);
