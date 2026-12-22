import React from 'react';
import './App.css';
import Login from './Login';
import Home from './Home';
import { ChatState } from './context/CharProvider';

// Affiche le chat si l'utilisateur est connecté, sinon la page de connexion.
function App() {
  const { user } = ChatState();
  return <div className="app">{user ? <Home /> : <Login />}</div>;
}

export default App;
