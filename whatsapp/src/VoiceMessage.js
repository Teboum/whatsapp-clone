import React from 'react';
import { ChatState } from './context/CharProvider';
import { formatDate } from './formatDate';

// Un message vocal dans la conversation : lecteur audio + date.
// Les vocaux envoyés par l'utilisateur sont alignés à droite.
const VoiceMessage = ({ message }) => {
  const { user } = ChatState();
  return (
    <div
      className="chat__audio"
      style={{ marginLeft: message.sender === user._id ? 'auto' : null }}
    >
      <audio src={'/getAudio?_id=' + message.message} controls />
      <span className="chat__timestamp">{formatDate(message.createdAt)}</span>
    </div>
  );
};

export default VoiceMessage;
