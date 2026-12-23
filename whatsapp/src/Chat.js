import React, { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';
import './Chat.css';
import axios from './axios';
import { ChatState } from './context/CharProvider';
import { SOCKET_URL } from './config';
import { getRemoteUser, updateFriendList } from './chatUtils';
import { formatDate } from './formatDate';
import { messagePreview } from './messagePreview';
import useVoiceRecorder from './hooks/useVoiceRecorder';
import ChatHeader from './ChatHeader';
import ChatFooter from './ChatFooter';
import VoiceMessage from './VoiceMessage';

// Partie droite de l'application : la conversation ouverte.
// Ce composant gère la connexion Socket.IO, les messages et leur envoi ;
// l'affichage de l'en-tête et du pied est délégué à ChatHeader et ChatFooter.
function Chat({ onBack, onLogout }) {
  const {
    user,
    selectedChat,
    setSelectedChat,
    search,
    setSearch,
    notifications,
    setNotifications,
    remoteId,
    setRemoteId,
    setFriendList,
    selectedPic,
    setSelectedPic,
    selectedUser,
    setSelectedUser,
  } = ChatState();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  // Correspondants présents dans la conversation : [{ id, status }].
  const [inRoom, setInRoom] = useState([]);
  // Faux tant qu'aucune conversation n'a été ouverte : la flèche « Scroll To
  // Bottom » est alors affichée. Ensuite, on défile automatiquement.
  const [autoScroll, setAutoScroll] = useState(false);

  const chatBody = useRef(null);
  const socketRef = useRef(null);
  // Les écouteurs socket sont enregistrés une seule fois : ils lisent la
  // conversation ouverte via cette ref pour toujours avoir la valeur à jour.
  const selectedChatRef = useRef(selectedChat);
  selectedChatRef.current = selectedChat;

  // Nom du fichier audio : <correspondant>-<moi>-<horodatage>.
  const recorder = useVoiceRecorder(
    () => `${selectedUser._id}-${user._id}-${Date.now()}`
  );

  // ----- Socket.IO -----

  // Connexion, une seule fois : on rejoint la room qui porte son id.
  useEffect(() => {
    const socket = io(SOCKET_URL);
    socketRef.current = socket;
    socket.emit('setup', user._id);
    return () => socket.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Écouteurs des événements reçus du serveur.
  useEffect(() => {
    const socket = socketRef.current;

    const onMessageReceived = (newMessage) => {
      const chat = selectedChatRef.current;
      const isOpenChat =
        chat &&
        chat._id === newMessage._id &&
        chat.users.some((u) => u._id === newMessage.sender);

      if (isOpenChat) {
        setMessages((prev) => [...prev, newMessage]);
      } else {
        // Une seule notification par conversation, la plus récente en tête.
        setNotifications((prev) => [
          newMessage,
          ...prev.filter((n) => n._id !== newMessage._id),
        ]);
      }

      setFriendList((prev) =>
        updateFriendList(
          prev,
          newMessage._id,
          messagePreview(newMessage.message, newMessage.vocal),
          {
            _id: newMessage.sender,
            name: newMessage.senderName,
            picture: newMessage.senderPicture,
          }
        )
      );
    };

    // Le correspondant ouvre la conversation.
    const onInRoom = (id) => {
      setInRoom((prev) =>
        prev.some((e) => e.id === id)
          ? prev.map((e) => (e.id === id ? { ...e, status: true } : e))
          : [...prev, { id, status: true }]
      );
    };

    // Le correspondant quitte la conversation.
    const onLeave = (id) => {
      setInRoom((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status: false } : e))
      );
    };

    socket.on('message received', onMessageReceived);
    socket.on('inRoom', onInRoom);
    socket.on('leave', onLeave);
    return () => {
      socket.off('message received', onMessageReceived);
      socket.off('inRoom', onInRoom);
      socket.off('leave', onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ----- Ouverture d'une conversation -----

  // `search` change à chaque fois qu'une conversation est ouverte (depuis la
  // barre de gauche, la recherche ou une notification).
  useEffect(() => {
    setAutoScroll(true);
    if (!selectedChat || !selectedChat._id) return;

    const socket = socketRef.current;
    const remoteUser = getRemoteUser(selectedChat, user._id);
    setSelectedPic(remoteUser.picture);
    setSelectedUser(remoteUser);
    setMessages([]);

    // On quitte la conversation précédente…
    if (remoteId) {
      socket.emit('outRoom', { id: user._id, remoteId });
    }
    // …puis on charge les messages et on signale qu'on est là.
    axios.get(`/messages/sync?chatId=${selectedChat._id}`).then(({ data }) => {
      setMessages(data);
      socket.emit('inRoom', { id: user._id, remoteId: remoteUser._id });
      setRemoteId(remoteUser._id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // ----- Défilement -----

  // Défile jusqu'en bas de la zone de messages, quel que soit le type du
  // dernier message (texte ou vocal).
  const scrollToBottom = () => {
    if (chatBody.current) {
      chatBody.current.scrollTop = chatBody.current.scrollHeight;
    }
  };

  useEffect(() => {
    if (autoScroll) scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  // ----- Actions -----

  // Envoie le texte saisi ou le vocal enregistré : enregistrement par l'API,
  // puis transmission au destinataire par Socket.IO.
  const sendMessage = async (e) => {
    e.preventDefault();
    const { voiceFile } = recorder;
    if (!input && !voiceFile) return;

    const formData = new FormData();
    if (voiceFile) formData.append('message', voiceFile, voiceFile.name);
    else formData.append('message', input);
    formData.append('sender', user._id);
    formData.append('_id', selectedChat._id);
    formData.append('userName', user.name);

    // Le serveur ne renvoie pas la date du message : on la fixe ici pour
    // l'afficher tout de suite, chez soi et chez le destinataire.
    const createdAt = new Date().toISOString();

    try {
      const remoteUser = getRemoteUser(selectedChat, user._id);
      const { data } = await axios.post('/messages/new', formData);

      socketRef.current.emit('newMessage', {
        createdAt,
        message: voiceFile ? data.message : input,
        vocal: Boolean(voiceFile),
        sender: user._id,
        senderName: user.name,
        senderPicture: user.picture,
        remoteId: remoteUser._id,
        _id: selectedChat._id,
      });

      recorder.reset();
      setMessages((prev) => [...prev, { createdAt, ...data }]);
      setFriendList((prev) =>
        updateFriendList(
          prev,
          selectedChat._id,
          messagePreview(data.message, data.vocal),
          { _id: remoteUser._id, name: remoteUser.name, picture: remoteUser.picture }
        )
      );
    } catch (err) {
      console.log(err);
    }
    setInput('');
  };

  // Clic sur une notification : on la retire et on ouvre sa conversation.
  const openNotification = (notification, index) => {
    setNotifications((prev) => prev.filter((_, i) => i !== index));
    setSelectedChat({
      _id: notification._id,
      lastMessage: messagePreview(notification.message, notification.vocal),
      users: [
        {
          _id: notification.sender,
          name: notification.senderName,
          picture: notification.senderPicture,
        },
      ],
    });
    setSearch((prev) => !prev);
  };

  // ----- Affichage -----

  const remoteUser = selectedChat._id ? getRemoteUser(selectedChat, user._id) : null;
  const remoteInRoom = Boolean(
    remoteUser && inRoom.some((e) => e.id === remoteUser._id && e.status)
  );

  return (
    <div className="chat">
      <ChatHeader
        picture={selectedPic}
        name={selectedUser && selectedUser.name}
        remoteInRoom={remoteInRoom}
        notifications={notifications}
        onOpenNotification={openNotification}
        onLogout={onLogout}
        onBack={onBack}
      />

      <div className="chat__body" ref={chatBody}>
        {!autoScroll && (
          <img
            title="Scroll To Bottom"
            alt="Scroll To Bottom"
            className="scroll__arrow"
            src="arrow.png"
            onClick={scrollToBottom}
          />
        )}

        {!remoteUser && (
          <div className="chat__empty">
            <h2>WhatsClone</h2>
            <p>Sélectionne une conversation ou recherche un contact par son numéro.</p>
          </div>
        )}

        {messages.map((message, i) =>
          message.message && message.vocal ? (
            <VoiceMessage message={message} key={i} />
          ) : (
            <p
              key={i}
              className={`chat__message ${
                message.sender === user._id && 'chat__receiver'
              }`}
            >
              <span className="chat__name">{message.name}</span>
              {message.message}
              <span className="chat__timestamp">
                {formatDate(message.createdAt)}
              </span>
            </p>
          )
        )}
      </div>

      {remoteUser && (
        <ChatFooter
          input={input}
          setInput={setInput}
          recorder={recorder}
          onSend={sendMessage}
        />
      )}
    </div>
  );
}

export default Chat;
