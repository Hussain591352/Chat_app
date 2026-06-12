import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { useChat } from '../context/ChatContext';

export default function ChatPage() {
  const { selectedChat } = useChat();
  const [showSidebar, setShowSidebar] = useState(true);

  // On mobile, show sidebar OR chat, not both
  const handleChatSelect = () => {
    setShowSidebar(false);
  };

  const handleBack = () => {
    setShowSidebar(true);
  };

  return (
    <div className="h-full flex overflow-hidden">
      {/* Sidebar - always visible on desktop, conditional on mobile */}
      <div className={`
        ${showSidebar ? 'flex' : 'hidden'}
        md:flex
        w-full md:w-80 lg:w-96
        flex-shrink-0
        flex-col
        h-full
      `}>
        <Sidebar onChatSelect={handleChatSelect} />
      </div>

      {/* Chat Window - always visible on desktop, conditional on mobile */}
      <div className={`
        ${!showSidebar ? 'flex' : 'hidden'}
        md:flex
        flex-1
        flex-col
        min-w-0
        h-full
      `}>
        <ChatWindow onBackClick={handleBack} />
      </div>
    </div>
  );
}
