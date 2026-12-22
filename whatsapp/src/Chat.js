import React, { useEffect, useRef, useState } from 'react';
import './Chat.css';
import { Avatar, IconButton } from '@material-ui/core';
import { MoreVert } from '@material-ui/icons';
import InsertEmoticonIcon from '@material-ui/icons/InsertEmoticon';
import MicIcon from '@material-ui/icons/Mic';
import { BiLogOut } from 'react-icons/bi';
import SendIcon from '@material-ui/icons/Send';
import axios from './axios';
import { ChatState } from './context/CharProvider';
import io from 'socket.io-client';
import { useReactMediaRecorder } from 'react-media-recorder';
import CancelIcon from '@material-ui/icons/Cancel';
import StopIcon from '@material-ui/icons/Stop';
import DeleteIcon from '@material-ui/icons/Delete';
import Audio from './Audio';
import Cookies from 'js-cookie';
import { formatDate } from './formatDate';
import { messagePreview } from './messagePreview';

// En prod, le front est servi par le backend : on se connecte au même domaine
// que la page (ex. https://whatsclone.onrender.com).
// En local (npm start), le front (port 3000) et le backend (port 9000) sont séparés.
const ENDPOINT =
  process.env.NODE_ENV === 'production'
    ? window.location.origin
    : 'http://localhost:9000';
var socket;

// Place l'élément d'id `id` en tête de liste (sans muter `list`).
const moveToFront = (list, id) => {
  const item = list.find((e) => e._id === id);
  return item ? [item, ...list.filter((e) => e._id !== id)] : list;
};

function Chat() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [inRoom, setInRoom] = useState([]);
  const [displayNotifications, setDisplayNotifications] = useState(false);
  const [limit, setLimit] = useState(15);
  const [media, setMedia] = useState();
  const [scrollBoolean, setScrollBoolean] = useState(true);
  const {
    status,
    startRecording,
    stopRecording,
    mediaBlobUrl,
    clearBlobUrl,
  } = useReactMediaRecorder({
    audio: true,
  });
  const isRecording = status === 'recording';
  const [recordingTime, setRecordingTime] = useState(0);
  // Passe à true quand on annule pendant l'enregistrement : l'audio produit
  // à l'arrêt sera alors ignoré.
  const discardRecording = useRef(false);

  useEffect(() => {
    if (!isRecording) return;
    setRecordingTime(0);
    const timer = setInterval(() => setRecordingTime((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [isRecording]);

  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const cancelRecording = () => {
    if (isRecording) {
      discardRecording.current = true;
      stopRecording();
    } else {
      clearBlobUrl();
    }
    setMedia(null);
  };

  const step = 5;
  const chatBody = useRef(null);
  const socketRef = useRef(null);

  const {
    user,
    setUser,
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
    friendList,
    setSelectedPic,
    selectedUser,
    setSelectedUser,
  } = ChatState();

  // Les écouteurs socket sont enregistrés une seule fois : ils lisent la
  // conversation ouverte via cette ref pour toujours avoir la valeur à jour.
  const selectedChatRef = useRef(selectedChat);
  selectedChatRef.current = selectedChat;

  useEffect(() => {
    if (mediaBlobUrl && discardRecording.current) {
      discardRecording.current = false;
      clearBlobUrl();
      return;
    }
    mediaBlobUrl &&
      fetch(mediaBlobUrl)
        .then((r) => {
          return r.blob();
        })
        .then(
          (file) =>
            new File(
              [file],
              selectedUser._id + '-' + user._id + '-' + Date.now(),
              {
                type: 'audio/wav',
              }
            )
        )
        .then((file) => setMedia(file));
  }, [mediaBlobUrl]);

  useEffect(() => {
    if (socketRef.current == null) {
      socketRef.current = io(ENDPOINT);
    }
    socket = socketRef.current;
    socket.emit('setup', user._id);

    return () => socket.close();
  }, []);

  // Défile jusqu'en bas de la zone de messages, quel que soit le type du
  // dernier message (texte ou vocal).
  const scrollToBottom = () => {
    if (chatBody.current) {
      chatBody.current.scrollTop = chatBody.current.scrollHeight;
    }
  };

  useEffect(() => {
    !scrollBoolean && scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  useEffect(() => {
    const onMessageReceived = (newMessage) => {
      const chat = selectedChatRef.current;
      const isOpenChat =
        chat &&
        chat._id === newMessage._id &&
        chat.users.some((e) => e._id === newMessage.sender);

      if (isOpenChat) {
        setMessages((prev) => [...prev, newMessage]);
      } else {
        // Une seule notification par conversation, la plus récente en tête.
        setNotifications((prev) => [
          newMessage,
          ...prev.filter((e) => e._id !== newMessage._id),
        ]);
      }

      setFriendList((prev) => {
        if (prev.some((e) => e._id === newMessage._id)) {
          const updated = prev.map((e) =>
            e._id === newMessage._id
              ? { ...e, lastMessage: messagePreview(newMessage.message, newMessage.vocal) }
              : e
          );
          return moveToFront(updated, newMessage._id);
        }
        return [
          {
            _id: newMessage._id,
            lastMessage: messagePreview(newMessage.message, newMessage.vocal),
            users: [
              {
                _id: newMessage.sender,
                name: newMessage.senderName,
                picture: newMessage.senderPicture,
              },
            ],
          },
          ...prev,
        ];
      });
    };

    const onInRoom = (id) => {
      setInRoom((prev) =>
        prev.some((e) => e.id === id)
          ? prev.map((e) => (e.id === id ? { ...e, status: true } : e))
          : [...prev, { id, status: true }]
      );
    };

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

  useEffect(() => {
    setLimit(15);
    setScrollBoolean(false);
    if (selectedChat && selectedChat._id) {
      setSelectedPic(
        selectedChat.users.find((e) => e._id !== user._id).picture
      );

      setSelectedUser(selectedChat.users.find((e) => e._id !== user._id));
      setMessages([]);
      if (remoteId) {
        socket.emit('outRoom', {
          id: user._id,
          remoteId: remoteId,
        });
      }
      axios
        .get(`/messages/sync?chatId=${selectedChat._id}`)
        .then(({ data }) => {
          setMessages(data);
          socket.emit('inRoom', {
            id: user._id,
            remoteId: selectedChat.users.find((e) => {
              return e._id !== user._id;
            })._id,
          });

          setRemoteId(selectedChat.users.find((e) => e._id !== user._id)._id);
        });
    }
    return;
  }, [search]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (input || media) {
      var formData = new FormData();
      media
        ? formData.append('message', media, media.name)
        : formData.append('message', input);

      formData.append('sender', user._id);
      formData.append('_id', selectedChat._id);
      formData.append('userName', user.name);

      // Le serveur ne renvoie pas la date du message : on la fixe ici pour
      // l'afficher tout de suite, chez soi et chez le destinataire.
      const createdAt = new Date().toISOString();
      try {
        const { data } = await axios.post('/messages/new', formData);
        socket.emit('newMessage', {
          createdAt,
          message: media ? data.message : input,
          vocal: media ? true : false,
          sender: user._id,
          senderName: user.name,
          senderPicture: user.picture,
          remoteId: selectedChat.users.find((e) => e._id !== user._id)._id,
          _id: selectedChat._id,
        });
        setMedia(null);
        clearBlobUrl();
        setLimit((e) => e + 1);
        setMessages((prev) => [...prev, { createdAt, ...data }]);
        setFriendList((prev) => {
          if (prev.some((e) => e._id === selectedChat._id)) {
            const updated = prev.map((e) =>
              e._id === selectedChat._id
                ? { ...e, lastMessage: messagePreview(data.message, data.vocal) }
                : e
            );
            return moveToFront(updated, selectedChat._id);
          }
          const remoteUser = selectedChat.users.find((e) => e._id !== user._id);
          return [
            {
              _id: selectedChat._id,
              lastMessage: messagePreview(data.message, data.vocal),
              users: [
                {
                  _id: remoteUser._id,
                  name: remoteUser.name,
                  picture: remoteUser.picture,
                },
              ],
            },
            ...prev,
          ];
        });
      } catch (err) {
        console.log(err);
      }
      setInput('');
    }
  };

  const notificationsHandler = (e, i) => {
    setNotifications((prev) => prev.filter((_, index) => index !== i));
    setSelectedChat({
      _id: e._id,
      lastMessage: messagePreview(e.message, e.vocal),
      users: [{ _id: e.sender, name: e.senderName, picture: e.senderPicture }],
    });
    setSearch((e) => !e);
  };

  // const messagesScrollHandler = (e) => {
  //   if (
  //     e.target.scrollHeight - e.target.scrollTop - e.target.clientHeight <=
  //     100
  //   )
  //     setScrollBoolean(false);
  //   else setScrollBoolean(true);
  //   if (e.target.scrollTop <= 0) {
  //     axios
  //       .get(
  //         `/messages/sync?chatId=${selectedChat._id}&limit=${limit}&step=${step}`
  //       )
  //       .then(({ data }) => {
  //         setScrollBoolean(true);
  //         setMessages((prev) => [...data, ...prev]);
  //         console.log(data);
  //         socket.emit("inRoom", {
  //           id: user._id,
  //           remoteId: selectedChat.users.find((e) => {
  //             return e._id !== user._id;
  //           })._id,
  //         });

  //         setRemoteId(selectedChat.users.find((e) => e._id !== user._id)._id);
  //       });
  //     setLimit((e) => e + 5);
  //   }
  // };
  const logout = () => {
    setUser('');
    localStorage.setItem('user', false);
    Cookies.set('token', false);
    sessionStorage.setItem('image', '');
    sessionStorage.setItem('selectedChat', '');
  };
  return (
    <div className="chat">
      <div className="chat__header">
        <Avatar src={selectedPic ? selectedPic : null} />
        <div className="chat__headerInfo">
          <h3>{selectedUser && selectedUser.name}</h3>
          {selectedChat._id &&
            inRoom.find(
              (e) =>
                e.id === selectedChat.users.find((e) => e._id !== user._id)._id
            ) &&
            inRoom.find(
              (e) =>
                e.id === selectedChat.users.find((e) => e._id !== user._id)._id
            ).status && <strong style={{ color: 'green' }}>In Room</strong>}
        </div>
        <div className="chat__headerRight">
          <IconButton onClick={logout}>
            <BiLogOut style={{ color: 'red' }} title="Logout" />
          </IconButton>
          <IconButton
            title="New Message"
            style={{ position: 'relative' }}
            onClick={() =>
              notifications.length > 0 &&
              setDisplayNotifications(!displayNotifications)
            }
          >
            <MoreVert />

            {!displayNotifications && (
              <span
                style={{ marginLeft: '2px' }}
                className={
                  notifications.length > 0 ? 'notifications-number' : null
                }
              >
                {notifications.length}
              </span>
            )}

            {displayNotifications && (
              <ul id="notifications">
                {notifications.map((e, i) => (
                  <li
                    key={i}
                    style={{
                      borderBottom: '1px solid black',
                      listStyleType: 'none',
                    }}
                    className="notification"
                    onClick={() => notificationsHandler(e, i)}
                  >
                    <span
                      style={{
                        paddingRight: '6px',
                        borderRight: '1px solid black',
                      }}
                    >
                      {e.senderName.charAt(0).toUpperCase() +
                        e.senderName.slice(1)}
                    </span>
                    <span
                      style={{
                        paddingLeft: '4px',
                      }}
                    >
                      {messagePreview(e.message, e.vocal)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </IconButton>
        </div>
      </div>
      {
        <div
          className="chat__body"
          ref={chatBody}
          // onScroll={messagesScrollHandler}
        >
          {scrollBoolean && (
            <img
              title="Scroll To Bottom"
              className="scroll__arrow"
              src="arrow.png"
              onClick={scrollToBottom}
            />
          )}
          {messages.map((message, i) => {
            if (message.message && message.vocal) {
              return <Audio message={message} key={i} />;
            } else {
              return (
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
              );
            }
          })}
        </div>
      }
      {selectedChat && (
        <div className="chat__footer">
          <InsertEmoticonIcon />
          <form>
            {isRecording ? (
              <div className="chat__recording">
                <span className="chat__recordingDot" />
                Enregistrement… {formatTime(recordingTime)}
              </div>
            ) : media ? (
              <audio src={mediaBlobUrl} controls />
            ) : (
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  status === 'permission_denied'
                    ? 'Micro refusé : autorise-le dans les paramètres du navigateur'
                    : 'Type a message'
                }
                className={
                  status === 'permission_denied' ? 'chat__micDenied' : null
                }
              />
            )}
            <button onClick={sendMessage} type="submit">
              send a message
            </button>
          </form>
          {isRecording ? (
            <>
              <DeleteIcon
                style={{ color: 'red', cursor: 'pointer' }}
                titleAccess="Annuler"
                onClick={cancelRecording}
              />
              <StopIcon
                style={{ color: 'red', cursor: 'pointer' }}
                titleAccess="Arrêter l'enregistrement"
                onClick={stopRecording}
              />
            </>
          ) : media ? (
            <>
              <CancelIcon
                style={{ color: 'red', cursor: 'pointer' }}
                titleAccess="Annuler"
                onClick={cancelRecording}
              />
              <SendIcon
                style={{ cursor: 'pointer' }}
                titleAccess="Envoyer"
                onClick={sendMessage}
              />
            </>
          ) : (
            <>
              <SendIcon
                style={{ cursor: 'pointer' }}
                titleAccess="Envoyer"
                onClick={sendMessage}
              />
              <MicIcon
                style={{ cursor: 'pointer' }}
                titleAccess="Enregistrer un vocal"
                onClick={startRecording}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default Chat;
