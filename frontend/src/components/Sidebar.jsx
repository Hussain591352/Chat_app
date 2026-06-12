import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import Avatar from './Avatar';
import CreateGroupModal from './CreateGroupModal';
import JoinGroupModal from './JoinGroupModal';

export default function Sidebar({ onChatSelect }) {
  const { user, logout } = useAuth();
  const { users, groups, selectedChat, selectChat, onlineUsers, unreadCounts } = useChat();
  const [tab, setTab] = useState('chats'); // 'chats' | 'groups'
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showJoinGroup, setShowJoinGroup] = useState(false);
  const [search, setSearch] = useState('');
  const [showUserMenu, setShowUserMenu] = useState(false);

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const filteredGroups = groups.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (type, data) => {
    selectChat(type, data);
    onChatSelect?.();
  };

  return (
    <div className="flex flex-col h-full bg-surface-900 border-r border-surface-800">
      {/* Header */}
      <div className="px-4 py-4 border-b border-surface-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <span className="font-bold text-white text-base">ChatSphere</span>
          </div>
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 hover:bg-surface-800 rounded-xl p-1.5 transition"
            >
              <Avatar name={user?.name} size="sm" online />
            </button>
            {showUserMenu && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-surface-800 rounded-xl shadow-xl border border-surface-700 overflow-hidden z-50">
                <div className="px-3 py-2.5 border-b border-surface-700">
                  <p className="text-white text-sm font-medium truncate">{user?.name}</p>
                  <p className="text-surface-400 text-xs truncate">{user?.email}</p>
                </div>
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-rose-400 hover:bg-rose-500/10 text-sm transition"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full bg-surface-800 text-white placeholder-surface-500 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 border border-surface-700"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-800 px-4">
        <button
          onClick={() => setTab('chats')}
          className={`flex-1 py-3 text-sm font-medium transition border-b-2 ${
            tab === 'chats'
              ? 'border-primary-500 text-primary-400'
              : 'border-transparent text-surface-400 hover:text-surface-300'
          }`}
        >
          People
        </button>
        <button
          onClick={() => setTab('groups')}
          className={`flex-1 py-3 text-sm font-medium transition border-b-2 ${
            tab === 'groups'
              ? 'border-primary-500 text-primary-400'
              : 'border-transparent text-surface-400 hover:text-surface-300'
          }`}
        >
          Groups
        </button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto py-2">
        {tab === 'chats' ? (
          filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-surface-500">
              <p className="text-sm">No users found</p>
            </div>
          ) : (
            filteredUsers.map(u => {
              const isSelected = selectedChat?.type === 'user' && selectedChat.data._id === u._id;
              const unread = unreadCounts[u._id] || 0;
              const isOnline = onlineUsers.has(u._id);
              return (
                <button
                  key={u._id}
                  onClick={() => handleSelect('user', u)}
                  className={`w-full flex items-center gap-3 px-4 py-3 transition hover:bg-surface-800 ${
                    isSelected ? 'bg-primary-600/20 border-r-2 border-primary-500' : ''
                  }`}
                >
                  <Avatar name={u.name} size="md" online={isOnline} />
                  <div className="flex-1 min-w-0 text-left">
                    <p className={`text-sm font-medium truncate ${isSelected ? 'text-primary-300' : 'text-white'}`}>
                      {u.name}
                    </p>
                    <p className="text-xs text-surface-400 truncate">
                      {isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                  {unread > 0 && (
                    <span className="min-w-[20px] h-5 bg-primary-500 rounded-full text-white text-xs flex items-center justify-center px-1.5 font-medium">
                      {unread}
                    </span>
                  )}
                </button>
              );
            })
          )
        ) : (
          <>
            {/* Group actions */}
            <div className="px-4 py-2 flex gap-2">
              <button
                onClick={() => setShowCreateGroup(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-primary-600/20 text-primary-400 hover:bg-primary-600/30 text-xs font-medium transition border border-primary-500/20"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
                New Group
              </button>
              <button
                onClick={() => setShowJoinGroup(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-surface-800 text-surface-300 hover:bg-surface-700 text-xs font-medium transition border border-surface-700"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Join
              </button>
            </div>

            {filteredGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-surface-500">
                <p className="text-sm">No groups yet</p>
              </div>
            ) : (
              filteredGroups.map(g => {
                const isSelected = selectedChat?.type === 'group' && selectedChat.data._id === g._id;
                const unread = unreadCounts[`group_${g._id}`] || 0;
                return (
                  <button
                    key={g._id}
                    onClick={() => handleSelect('group', g)}
                    className={`w-full flex items-center gap-3 px-4 py-3 transition hover:bg-surface-800 ${
                      isSelected ? 'bg-primary-600/20 border-r-2 border-primary-500' : ''
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                      {g.name[0].toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className={`text-sm font-medium truncate ${isSelected ? 'text-primary-300' : 'text-white'}`}>
                        {g.name}
                      </p>
                      <p className="text-xs text-surface-400">{g.members?.length || 0} members</p>
                    </div>
                    {unread > 0 && (
                      <span className="min-w-[20px] h-5 bg-primary-500 rounded-full text-white text-xs flex items-center justify-center px-1.5 font-medium">
                        {unread}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </>
        )}
      </div>

      {showCreateGroup && <CreateGroupModal onClose={() => setShowCreateGroup(false)} />}
      {showJoinGroup && <JoinGroupModal onClose={() => setShowJoinGroup(false)} />}

      {/* Click outside to close user menu */}
      {showUserMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
      )}
    </div>
  );
}
