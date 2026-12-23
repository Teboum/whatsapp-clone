import React, { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import Sidebar from "./Sidebar";
import Chat from "./Chat";
import { ChatState } from "./context/CharProvider";

// Écran principal : liste des conversations + conversation ouverte.
// Sur grand écran, les deux panneaux sont côte à côte. Sur mobile, un seul
// est visible à la fois : `chatOpen` indique lequel (voir App.css).
function Home() {
  const { search, setUser } = ChatState();
  const [chatOpen, setChatOpen] = useState(false);
  const firstRender = useRef(true);

  // `search` bascule à chaque ouverture de conversation : on affiche alors
  // le panneau du chat (sauf au premier rendu).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setChatOpen(true);
  }, [search]);

  const logout = () => {
    setUser("");
    localStorage.setItem("user", false);
    Cookies.set("token", false);
    sessionStorage.setItem("image", "");
    sessionStorage.setItem("selectedChat", "");
  };

  return (
    <div className={`app__body ${chatOpen ? "app__body--chatOpen" : ""}`}>
      <Sidebar onLogout={logout} />
      <Chat onBack={() => setChatOpen(false)} onLogout={logout} />
    </div>
  );
}

export default Home;
