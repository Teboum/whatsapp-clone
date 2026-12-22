import React from 'react';
import './SidebarChat.css';
import { Avatar } from '@material-ui/core';
import { ChatState } from './context/CharProvider';
import { messagePreview } from './messagePreview';

// Une conversation dans la barre de gauche : photo et nom du correspondant,
// aperçu du dernier message. Un clic ouvre la conversation.
function SidebarChat({ contact, chat }) {
  const { setSelectedChat, setSearch, selectedChat } = ChatState();

  const open = () => {
    setSearch((prev) => !prev);
    setSelectedChat(chat);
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
    </div>
  );
}

export default SidebarChat;
