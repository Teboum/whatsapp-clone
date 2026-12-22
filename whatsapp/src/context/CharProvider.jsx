import React, { createContext, useContext, useState } from 'react';
import Cookies from 'js-cookie';

// État partagé par toute l'application (utilisateur, conversation ouverte,
// notifications…). On y accède avec ChatState() dans n'importe quel composant.
const ChatContext = createContext();

const ChatProvider = ({ children }) => {
  // Utilisateur connecté, gardé dans localStorage entre deux visites.
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || '');
  // JWT envoyé aux routes protégées, gardé un jour en cookie.
  const [token, setToken] = useState(Cookies.get('token') || false);
  // Conversation ouverte dans la partie droite.
  const [selectedChat, setSelectedChat] = useState(
    sessionStorage.getItem('selectedChat') || false
  );
  const [image, setImage] = useState(sessionStorage.getItem('image'));
  // Bascule à chaque ouverture de conversation : Chat.js recharge alors les
  // messages (voir son useEffect sur `search`).
  const [search, setSearch] = useState(false);
  // Messages reçus dans une conversation qui n'est pas ouverte.
  const [notifications, setNotifications] = useState([]);
  // Id du correspondant de la conversation ouverte (indicateur « In Room »).
  const [remoteId, setRemoteId] = useState('');
  // Photo et profil du correspondant, affichés dans l'en-tête du chat.
  const [selectedPic, setSelectedPic] = useState('');
  const [selectedUser, setSelectedUser] = useState();
  // Conversations de la barre de gauche.
  const [friendList, setFriendList] = useState([]);

  return (
    <ChatContext.Provider
      value={{
        user,
        setUser,
        token,
        setToken,
        selectedChat,
        setSelectedChat,
        image,
        setImage,
        search,
        setSearch,
        notifications,
        setNotifications,
        remoteId,
        setRemoteId,
        friendList,
        setFriendList,
        selectedPic,
        setSelectedPic,
        selectedUser,
        setSelectedUser,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const ChatState = () => useContext(ChatContext);

export default ChatProvider;
