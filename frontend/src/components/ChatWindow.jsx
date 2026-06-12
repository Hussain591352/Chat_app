import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { getSocket } from '../utils/socket';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import { groupMessagesByDate } from '../utils/helpers';

export default function ChatWindow({ onBackClick }) {
  const { user } = useAuth();
  const { selectedChat, messages, typingUsers, onlineUsers, loadingMessages, sendMessage } = useChat();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  useEffect(() => {
    inputRef.current?.focus();
    setInput('');
  }, [selectedChat]);

  const handleTyping = useCallback(() => {
    const socket = getSocket();
    if (!socket || !selectedChat) return;

    if (!isTyping) {
      setIsTyping(true);
      if (selectedChat.type === 'user') {
        socket.emit('typing', { receiverId: selectedChat.data._id });
      } else {
        socket.emit('group-typing', { groupId: selectedChat.data._id });
      }
    }

    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      if (selectedChat.type === 'user') {
        socket.emit('stop-typing', { receiverId: selectedChat.data._id });
      } else {
        socket.emit('group-stop-typing', { groupId: selectedChat.data._id });
      }
    }, 1500);
  }, [isTyping, selectedChat]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const text = input.trim();
    setInput('');

    // Stop typing
    const socket = getSocket();
    if (socket && selectedChat) {
      if (selectedChat.type === 'user') {
        socket.emit('stop-typing', { receiverId: selectedChat.data._id });
      } else {
        socket.emit('group-stop-typing', { groupId: selectedChat.data._id });
      }
    }
    clearTimeout(typingTimerRef.current);
    setIsTyping(false);

    await sendMessage(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  if (!selectedChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-surface-950 text-center px-8">
        <div className="w-24 h-24 rounded-3xl bg-surface-900 flex items-center justify-center mb-6 border border-surface-800">
          <svg className="w-12 h-12 text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">Start chatting</h2>
        <p className="text-surface-400 text-sm max-w-xs">Select a person or group from the sidebar to begin a conversation.</p>
      </div>
    );
  }

  const isGroup = selectedChat.type === 'group';
  const chatData = selectedChat.data;
  const isOnline = !isGroup && onlineUsers.has(chatData._id);

  // Get typing info
  const getTypingLabel = () => {
    if (isGroup) {
      const typers = typingUsers[`group_${chatData._id}`];
      if (!typers || Object.keys(typers).length === 0) return null;
      const names = Object.values(typers);
      if (names.length === 1) return `${names[0]} is typing`;
      if (names.length === 2) return `${names[0]} and ${names[1]} are typing`;
      return `${names.length} people are typing`;
    } else {
      return typingUsers[chatData._id] ? `${chatData.name} is typing` : null;
    }
  };

  const typingLabel = getTypingLabel();
  const groupedMessages = groupMessagesByDate(messages);

  return (
    <div className="flex-1 flex flex-col bg-surface-950 min-w-0">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-surface-800 bg-surface-900">
        {/* Back button (mobile) */}
        <button
          onClick={onBackClick}
          className="md:hidden p-2 rounded-lg hover:bg-surface-800 text-surface-400 transition"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {isGroup ? (
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
            {chatData.name[0].toUpperCase()}
          </div>
        ) : (
          <Avatar name={chatData.name} size="md" online={isOnline} />
        )}

        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-white text-sm truncate">{chatData.name}</h2>
          <p className="text-xs text-surface-400">
            {isGroup
              ? `${chatData.members?.length || 0} members`
              : isOnline ? 'Online' : 'Offline'}
          </p>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loadingMessages ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-surface-500 text-sm">No messages yet. Say hello! 👋</p>
          </div>
        ) : (
          groupedMessages.map((group, gi) => (
            <div key={gi}>
              <div className="flex items-center justify-center my-4">
                <div className="bg-surface-800 text-surface-400 text-xs px-3 py-1 rounded-full">
                  {group.date}
                </div>
              </div>
              {group.messages.map((msg, mi) => {
                const isMine = msg.sender._id === user._id || msg.sender === user._id;
                const prevMsg = mi > 0 ? group.messages[mi - 1] : null;
                const showAvatar = isGroup && !isMine && (!prevMsg || prevMsg.sender._id !== msg.sender._id);
                return (
                  <MessageBubble
                    key={msg._id}
                    message={msg}
                    isMine={isMine}
                    isGroup={isGroup}
                    showAvatar={showAvatar}
                  />
                );
              })}
            </div>
          ))
        )}

        {/* Typing indicator */}
        {typingLabel && (
          <div className="flex items-center gap-2 px-2 py-1">
            <TypingIndicator label={typingLabel} />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="px-4 pb-4 pt-2">
        <form onSubmit={handleSend} className="flex items-end gap-2">
          <div className="flex-1 bg-surface-800 rounded-2xl border border-surface-700 focus-within:border-primary-500 focus-within:ring-1 focus-within:ring-primary-500 transition">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => { setInput(e.target.value); handleTyping(); }}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="w-full bg-transparent text-white placeholder-surface-500 px-4 py-3 text-sm focus:outline-none resize-none max-h-32"
              style={{ minHeight: '44px' }}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim()}
            className="w-11 h-11 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition flex-shrink-0"
          >
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
