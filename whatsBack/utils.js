import jwt from "jsonwebtoken";

// Clés lues à l'appel : ce module est importé avant que server.js ait chargé
// le fichier .env (les imports ES sont exécutés en premier).
const secretCode = () => process.env.JWT_SECRET_CODE;
const secretLogin = () => process.env.JWT_SECRET_LOGIN;

export const getTokenRegistration = (user) =>
  jwt.sign({ code: user }, secretCode(), { expiresIn: "48h" });
export const getTokenLogin = (user) =>
  jwt.sign(user, secretLogin(), { expiresIn: "48h" });
export function isCode(req, res, next) {
  const token = req.headers.authorization;
  if (token) {
    const onlyToken = token.slice(7, token.length);
    jwt.verify(onlyToken, secretCode(), (err, decode) => {
      if (err) {
        return res.status(401).json({ error: "invalid Token" });
      }
      req.user = decode.code;
      return next();
    });
  } else return res.status(401).json({ error: "Token is not supplied" });
}

export function isLogin(req, res, next) {
  const token = req.headers.authorization;
  if (token) {
    const onlyToken = token.slice(7, token.length);
    jwt.verify(onlyToken, secretLogin(), (err, decode) => {
      if (err) {
        return res.status(401).json({ error: "invalid Token" });
      }

      req.user = decode;
      return next();
    });
  } else return res.status(401).json({ error: "Token is not supplied" });
}
