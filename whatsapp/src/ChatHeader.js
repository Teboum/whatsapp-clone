import React, { useState } from 'react';
import { Avatar, IconButton } from '@material-ui/core';
import { MoreVert } from '@material-ui/icons';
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
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const toggleNotifications = () => {
    if (notifications.length > 0) setShowNotifications(!showNotifications);
  };

  return (
    <div className="chat__header">
      <Avatar src={picture || null} />
      <div className="chat__headerInfo">
        <h3>{name}</h3>
        {remoteInRoom && <strong style={{ color: 'green' }}>In Room</strong>}
      </div>

      <div className="chat__headerRight">
        <IconButton onClick={onLogout}>
          <BiLogOut style={{ color: 'red' }} title="Logout" />
        </IconButton>

        <IconButton
          title="New Message"
          style={{ position: 'relative' }}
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
                  style={{ borderBottom: '1px solid black', listStyleType: 'none' }}
                  className="notification"
                  onClick={() => onOpenNotification(notification, i)}
                >
                  <span style={{ paddingRight: '6px', borderRight: '1px solid black' }}>
                    {capitalize(notification.senderName)}
                  </span>
                  <span style={{ paddingLeft: '4px' }}>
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
