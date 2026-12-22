import mongoose from 'mongoose';

// Une conversation entre deux utilisateurs, avec tous ses messages.
// (Le modèle s'appelle « message » pour garder la collection existante.)
const messageSchema = new mongoose.Schema(
  {
    // Texte du message, ou nom du fichier audio pour un vocal.
    message: String,
    // Id de l'utilisateur qui a envoyé le message.
    sender: String,
    vocal: Boolean,
  },
  // createdAt sert à afficher la date sous chaque message.
  { timestamps: true }
);

const conversationSchema = mongoose.Schema(
  {
    messages: { type: [messageSchema], default: [] },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    // Aperçu affiché dans la barre de gauche (« Message vocal » pour un vocal).
    lastMessage: { type: String, default: '' },
  },
  // updatedAt sert à trier les conversations, la plus récente en premier.
  { timestamps: true }
);

export default mongoose.model('message', conversationSchema);
