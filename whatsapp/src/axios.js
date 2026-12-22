import axios from 'axios';

// Client HTTP de l'application. Les URL sont relatives : même domaine en
// production, proxy vers le port 9000 en local.
const instance = axios.create();

// En cas d'erreur, on rejette avec le message renvoyé par le serveur
// ({ error: '...' }) pour pouvoir l'afficher directement.
instance.interceptors.response.use(null, (error) => {
  const serverMessage = error.response && error.response.data && error.response.data.error;
  throw new Error(serverMessage || error.message);
});

// En-tête d'authentification pour les routes protégées par un JWT.
export const authHeader = (token) => ({
  headers: { Authorization: 'Bearer ' + token },
});

export default instance;
