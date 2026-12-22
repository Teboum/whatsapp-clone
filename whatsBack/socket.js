// Temps réel avec Socket.IO.
//
// Chaque utilisateur rejoint une room qui porte son id : pour envoyer quelque
// chose à quelqu'un, on émet simplement dans la room de son id. Le serveur ne
// stocke rien ici, il relaie (les messages sont enregistrés par l'API).
import { Server } from 'socket.io';

export function setupSocket(httpServer) {
  const io = new Server(httpServer, {
    pingTimeout: 600000,
    // En local, le frontend tourne sur un autre port (3000). En production,
    // il est servi par ce serveur : même origine, le CORS ne s'applique pas.
    cors: { origin: 'http://localhost:3000' },
  });

  io.on('connection', (socket) => {
    // Le client envoie son id juste après la connexion.
    socket.on('setup', (userId) => {
      socket.join(userId);
    });

    // Un message vient d'être enregistré : on le transmet au destinataire.
    socket.on('newMessage', (newMessage) => {
      socket.in(newMessage.remoteId).emit('message received', newMessage);
    });

    // Indicateur « In Room » : prévient le correspondant quand on ouvre ou
    // quitte la conversation.
    socket.on('inRoom', ({ id, remoteId }) => {
      socket.in(remoteId).emit('inRoom', id);
    });
    socket.on('outRoom', ({ id, remoteId }) => {
      socket.in(remoteId).emit('leave', id);
    });

    // À la déconnexion, socket.io retire automatiquement le socket de ses rooms.
  });

  return io;
}
