import React, { useEffect, useState } from 'react';
import './Sidebar.css';
import ChatIcon from '@material-ui/icons/Chat';
import DonutLargeIcon from '@material-ui/icons/DonutLarge';
import MoreVertIcon from '@material-ui/icons/MoreVert';
import { Avatar, IconButton } from '@material-ui/core';
import { SearchOutlined } from '@material-ui/icons';
import SidebarChat from './SidebarChat';
import { ChatState } from './context/CharProvider';
import axios, { authHeader } from './axios';
import { getRemoteUser } from './chatUtils';

// Partie gauche de l'application : recherche de contacts par numéro et liste
// des conversations.
function Sidebar() {
  const { user, setUser, token, setSelectedChat, search, setSearch, friendList, setFriendList } =
    ChatState();
  const [input, setInput] = useState('');
  // Résultats de la recherche, affichés sous le champ.
  const [searchResults, setSearchResults] = useState([]);

  // Chargement des conversations à l'ouverture. Si le jeton n'est plus
  // valide (expiré ou clés changées), on revient à la page de connexion.
  useEffect(() => {
    axios
      .get(`/friend-list?_id=${user._id}`, authHeader(token))
      .then(({ data }) => setFriendList(data.chats))
      .catch((err) => {
        console.log(err);
        if (err.message === 'invalid Token') {
          setUser(false);
          localStorage.setItem('user', false);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const searchChange = (e) => {
    const value = e.target.value;
    setInput(value);
    if (value === '') {
      setSearchResults([]);
      return;
    }
    axios
      .get('/search-friend', { params: { value, userId: user._id } })
      .then(({ data }) => setSearchResults(data))
      .catch((err) => console.log(err));
  };

  // Ouvre (ou crée) la conversation avec un contact trouvé par la recherche.
  const openChat = async (contactId) => {
    try {
      const { data } = await axios.get(`/set-chat?contactId=${contactId}`, authHeader(token));
      sessionStorage.setItem('selectedChat', data);
      setSelectedChat(data);
      setSearchResults([]);
      setSearch(!search);
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar__header">
        <Avatar src={user.picture} />
        <div className="sidebar__headerRight">
          <IconButton>
            <DonutLargeIcon />
          </IconButton>
          <IconButton>
            <ChatIcon />
          </IconButton>
          <IconButton>
            <MoreVertIcon />
          </IconButton>
        </div>
      </div>

      <div className="sidebar__search" style={{ position: 'relative' }}>
        <div className="sidebar__searchContainer">
          <SearchOutlined />
          <div className={search ? 'search__container' : null}>
            <input
              placeholder="Search or start new chat"
              type="text"
              value={input}
              onChange={searchChange}
            />

            <ul
              className="dropdpwn"
              style={{ minWidth: '23%', position: 'absolute', backgroundColor: 'white' }}
            >
              {searchResults.map((contact, i) => (
                <li
                  key={i}
                  className="dropdown__list"
                  style={{ cursor: 'pointer', borderBottom: '1px solid black' }}
                  onClick={() => openChat(contact._id)}
                >
                  <h4>{contact.name}</h4>
                  <p>
                    {contact.phone}
                    <span className={search ? 'active' : null}>
                      {contact.active ? ' Active' : ''}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="sidebar__chats">
        {friendList.map((chat, i) => {
          const contact = getRemoteUser(chat, user._id);
          return contact && <SidebarChat key={i} chat={chat} contact={contact} />;
        })}
      </div>
    </div>
  );
}

export default Sidebar;
