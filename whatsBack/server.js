// Point d'entrée du backend WhatsClone : API Express + Socket.IO.
//
//   routes/auth.js      connexion par code (POST /login, POST /login-code)
//   routes/chats.js     contacts et conversations (/search-friend, /set-chat, /friend-list)
//   routes/messages.js  messages texte et vocaux (/messages/sync, /messages/new, /getAudio)
//   socket.js           temps réel (messages, indicateur « In Room »)

// Charge le fichier .env avant tout le reste (en production, Render fournit
// directement les variables d'environnement).
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { createServer } from 'http';

import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chats.js';
import messageRoutes from './routes/messages.js';
import { setupSocket } from './socket.js';

// ----- Configuration -----

// Secrets lus depuis l'environnement : fichier .env en local (non commité),
// variables d'environnement de Render en production. Voir .env.example.
const REQUIRED_ENV = ['MONGODB_URI', 'JWT_SECRET_CODE', 'JWT_SECRET_LOGIN'];
const missingEnv = REQUIRED_ENV.filter((name) => !process.env[name]);
if (missingEnv.length) {
  console.error(
    `Variables d'environnement manquantes : ${missingEnv.join(', ')}. ` +
      'Copie .env.example en .env et remplis les valeurs.'
  );
  process.exit(1);
}

const PORT = process.env.PORT || 9000;
// Le serveur est lancé depuis la racine du projet (npm start).
const ROOT_DIR = path.resolve();

// ----- Base de données -----

mongoose.connect(process.env.MONGODB_URI, {
  useCreateIndex: true,
  useNewUrlParser: true,
  useUnifiedTopology: true,
  useFindAndModify: false,
});

// ----- API -----

const app = express();
app.use(express.json());
app.use(cors());

app.use(authRoutes);
app.use(chatRoutes);
app.use(messageRoutes);

// En production, le même serveur sert aussi le frontend React compilé
// (whatsapp/build) : toute URL inconnue renvoie l'application.
if (process.env.NODE_ENV === 'production') {
  const buildDir = path.join(ROOT_DIR, 'whatsapp', 'build');
  app.use(express.static(buildDir));
  app.get('*', (req, res) => res.sendFile(path.join(buildDir, 'index.html')));
}

// ----- Démarrage -----

const httpServer = createServer(app);
setupSocket(httpServer);
httpServer.listen(PORT, () => console.log(`Listening on port: ${PORT}`));
