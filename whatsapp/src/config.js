// Adresse du serveur Socket.IO.
// En production, le frontend est servi par le backend : on se connecte au même
// domaine que la page (ex. https://whatsclone.onrender.com).
// En local (npm start), le frontend (port 3000) et le backend (port 9000) sont
// séparés. Les appels HTTP passent par le proxy de package.json.
export const SOCKET_URL =
  process.env.NODE_ENV === 'production'
    ? window.location.origin
    : 'http://localhost:9000';
