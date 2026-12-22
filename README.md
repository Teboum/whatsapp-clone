# WhatsClone

> **Projet personnel réalisé dans un but d'apprentissage**, inspiré de WhatsApp.
> Ce projet n'est **pas affilié** à WhatsApp ni à Meta, et n'est pas destiné à un usage commercial.

Application de messagerie en temps réel, réalisée pour apprendre et présentée dans mon portfolio.

## Fonctionnalités

- Connexion par numéro de téléphone avec vérification par code SMS
- Messages en temps réel (Socket.IO)
- Messages vocaux : enregistrement, réécoute et envoi
- Notifications des nouveaux messages
- Indicateur « In Room » quand le correspondant est dans la conversation

## Technologies

- **Frontend** : React, Material UI, Socket.IO Client
- **Backend** : Node.js, Express, Socket.IO, Mongoose
- **Base de données** : MongoDB
- **SMS** : Twilio
- **Hébergement** : Render

## Structure

```
whatsBack/                 Backend (Node.js / Express)
  server.js                Point d'entrée : configuration, routes, Socket.IO
  routes/auth.js           Connexion par code (POST /login, /login-code)
  routes/chats.js          Contacts et conversations
  routes/messages.js       Messages texte et vocaux
  socket.js                Temps réel (messages, indicateur « In Room »)
  jwt.js                   Jetons JWT et middlewares d'authentification
  dbMessages.js, dbUser.js Modèles MongoDB

whatsapp/src/              Frontend (React)
  Login.js                 Page de connexion
  Sidebar.js               Recherche et liste des conversations
  Chat.js                  Conversation ouverte (Socket.IO, envoi)
  ChatHeader.js            En-tête : correspondant, notifications
  ChatFooter.js            Saisie et enregistrement vocal
  hooks/useVoiceRecorder.js Enregistrement d'un message vocal
  context/CharProvider.jsx État partagé de l'application
```

## Lancer le projet en local

Prérequis : Node.js 16 et une base MongoDB (par exemple MongoDB Atlas).

```bash
# Variables d'environnement : copier le modèle puis remplir les valeurs
cp .env.example .env

# Backend (port 9000), à la racine
npm install
npm start

# Frontend (port 3000), dans un autre terminal
cd whatsapp
npm install
npm start
```

Puis ouvrir http://localhost:3000.

## Production

Le backend sert aussi le build React (`whatsapp/build`) quand `NODE_ENV=production`.
Après une modification du frontend :

```bash
cd whatsapp
npm run build
```
