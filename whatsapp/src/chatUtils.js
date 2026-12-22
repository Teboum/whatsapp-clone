// Fonctions utilitaires du chat, sans dépendance à React.

// Renvoie l'autre participant d'une conversation à deux.
export const getRemoteUser = (chat, userId) =>
  chat.users.find((u) => u._id !== userId);

// Place l'élément d'id `id` en tête de liste (sans modifier `list`).
export const moveToFront = (list, id) => {
  const item = list.find((e) => e._id === id);
  return item ? [item, ...list.filter((e) => e._id !== id)] : list;
};

// Met à jour la liste des conversations de la barre de gauche après un
// message : la conversation prend `lastMessage` et passe en tête. Si elle
// n'est pas encore dans la liste, elle y est ajoutée avec `contact` comme
// correspondant.
export const updateFriendList = (list, chatId, lastMessage, contact) => {
  if (list.some((chat) => chat._id === chatId)) {
    const updated = list.map((chat) =>
      chat._id === chatId ? { ...chat, lastMessage } : chat
    );
    return moveToFront(updated, chatId);
  }
  return [{ _id: chatId, lastMessage, users: [contact] }, ...list];
};

// Durée en secondes → « m:ss » (chrono d'enregistrement).
export const formatDuration = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
