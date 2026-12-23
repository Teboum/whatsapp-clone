import React from 'react';
import './SidebarChat.css';
import { Avatar } from '@material-ui/core';
import { ChatState } from './context/CharProvider';
import { messagePreview } from './messagePreview';

// Une conversation dans la barre de gauche : photo et nom du correspondant,
// aperçu du dernier message. Un clic ouvre la conversation.
function SidebarChat({ contact, chat }) {
  const { setSelectedChat, setSearch, selectedChat, notifications, setNotifications } =
    ChatState();
  const unread = notifications.some((n) => n._id === chat._id);

  const open = () => {
    setSearch((prev) => !prev);
    setSelectedChat(chat);
    // La conversation est lue : on retire sa notification.
    setNotifications((prev) => prev.filter((n) => n._id !== chat._id));
  };

  return (
    <div
      className={`sidebarChat ${chat._id === selectedChat._id ? 'selected-chat' : ''}`}
      onClick={open}
    >
      <Avatar src={contact.picture} />
      <div className="sidebarChat__info">
        <h2>{contact.name}</h2>
        <p>{messagePreview(chat.lastMessage)}</p>
      </div>
      {unread && <span className="sidebarChat__unread" title="Nouveau message" />}
    </div>
  );
}

export default SidebarChat;
