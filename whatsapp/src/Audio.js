import Axios from './axios';
import React, { useEffect, useState } from 'react';
import { ChatState } from './context/CharProvider';
import { formatDate } from './formatDate';

const Audio = ({ message }) => {
  const { user } = ChatState();
  return (
    <div
      className="chat__audio"
      style={{
        marginLeft: message.sender === user._id ? 'auto' : null,
      }}
    >
      <audio src={'/getAudio?_id=' + message.message} controls />
      <span className="chat__timestamp">{formatDate(message.createdAt)}</span>
    </div>
  );
};

export default Audio;
