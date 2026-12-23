import React, { useState } from 'react';
import { Avatar, IconButton } from '@material-ui/core';
import { ArrowBack, MoreVert } from '@material-ui/icons';
import { BiLogOut } from 'react-icons/bi';
import { messagePreview } from './messagePreview';

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// En-tête du chat : correspondant, indicateur « In Room », déconnexion et
// liste des notifications (messages reçus dans d'autres conversations).
function ChatHeader({
  picture,
  name,
  remoteInRoom,
  notifications,
  onOpenNotification,
  onLogout,
  onBack,
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const toggleNotifications = () => {
    if (notifications.length > 0) setShowNotifications(!showNotifications);
  };

  return (
    <div className="chat__header">
      {/* Retour à la liste des conversations (mobile uniquement) */}
      <IconButton className="mobile-only chat__back" onClick={onBack} title="Retour">
        <ArrowBack />
      </IconButton>
      <Avatar src={picture || null} />
      <div className="chat__headerInfo">
        <h3>{name}</h3>
        {remoteInRoom && <strong className="chat__inRoom">In Room</strong>}
      </div>

      <div className="chat__headerRight">
        <IconButton onClick={onLogout} title="Logout">
          <BiLogOut style={{ color: 'red' }} title="Logout" />
        </IconButton>

        <IconButton
          title="New Message"
          className="chat__notificationsButton"
          onClick={toggleNotifications}
        >
          <MoreVert />

          {/* Compteur, qui clignote quand il y a des notifications */}
          {!showNotifications && (
            <span
              style={{ marginLeft: '2px' }}
              className={notifications.length > 0 ? 'notifications-number' : null}
            >
              {notifications.length}
            </span>
          )}

          {showNotifications && (
            <ul id="notifications">
              {notifications.map((notification, i) => (
                <li
                  key={i}
                  className="notification"
                  onClick={() => onOpenNotification(notification, i)}
                >
                  <span className="notification__sender">
                    {capitalize(notification.senderName)}
                  </span>
                  <span className="notification__text">
                    {messagePreview(notification.message, notification.vocal)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </IconButton>
      </div>
    </div>
  );
}

export default ChatHeader;
