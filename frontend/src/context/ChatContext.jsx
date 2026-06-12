import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSocket } from '../utils/socket';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null); // { type: 'user'|'group', data: {...} }
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // { userId/groupId: [userId,...] }
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});

  // Load users and groups
  useEffect(() => {
    if (!user) return;
    fetchUsers();
    fetchGroups();
  }, [user]);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !user) return;

    const handleReceiveMessage = (msg) => {
      if (
        selectedChat?.type === 'user' &&
        (msg.sender._id === selectedChat.data._id || msg.receiver._id === selectedChat.data._id)
      ) {
        setMessages((prev) => [...prev, msg]);
        // Mark as seen
        socket.emit('message-seen', { senderId: msg.sender._id });
      } else {
        setUnreadCounts((prev) => ({
          ...prev,
          [msg.sender._id]: (prev[msg.sender._id] || 0) + 1,
        }));
      }
    };

    const handleGroupMessage = (msg) => {
      if (selectedChat?.type === 'group' && msg.groupId === selectedChat.data._id) {
        setMessages((prev) => [...prev, msg]);
        socket.emit('group-message-seen', { groupId: msg.groupId });
      } else {
        setUnreadCounts((prev) => ({
          ...prev,
          [`group_${msg.groupId}`]: (prev[`group_${msg.groupId}`] || 0) + 1,
        }));
      }
    };

    const handleTyping = ({ senderId }) => {
      setTypingUsers((prev) => ({ ...prev, [senderId]: true }));
    };

    const handleStopTyping = ({ senderId }) => {
      setTypingUsers((prev) => {
        const next = { ...prev };
        delete next[senderId];
        return next;
      });
    };

    const handleGroupTyping = ({ groupId, user: typingUser }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [`group_${groupId}`]: { ...prev[`group_${groupId}`], [typingUser._id]: typingUser.name },
      }));
    };

    const handleGroupStopTyping = ({ groupId, userId }) => {
      setTypingUsers((prev) => {
        const groupTypers = { ...(prev[`group_${groupId}`] || {}) };
        delete groupTypers[userId];
        return { ...prev, [`group_${groupId}`]: groupTypers };
      });
    };

    const handleMessageSeen = ({ seenBy, senderId }) => {
      if (user._id === senderId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.sender._id === senderId && m.receiver._id === seenBy
              ? { ...m, seen: true }
              : m
          )
        );
      }
    };

    const handleUserOnline = ({ userId }) => {
      setOnlineUsers((prev) => new Set([...prev, userId]));
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isOnline: true } : u))
      );
    };

    const handleUserOffline = ({ userId }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isOnline: false } : u))
      );
    };

    const handleGroupCreated = (group) => {
      setGroups((prev) => {
        const exists = prev.find((g) => g._id === group._id);
        if (exists) return prev;
        return [group, ...prev];
      });
    };

    socket.on('receive-message', handleReceiveMessage);
    socket.on('group-message', handleGroupMessage);
    socket.on('typing', handleTyping);
    socket.on('stop-typing', handleStopTyping);
    socket.on('group-typing', handleGroupTyping);
    socket.on('group-stop-typing', handleGroupStopTyping);
    socket.on('message-seen', handleMessageSeen);
    socket.on('user-online', handleUserOnline);
    socket.on('user-offline', handleUserOffline);
    socket.on('group-created', handleGroupCreated);

    return () => {
      socket.off('receive-message', handleReceiveMessage);
      socket.off('group-message', handleGroupMessage);
      socket.off('typing', handleTyping);
      socket.off('stop-typing', handleStopTyping);
      socket.off('group-typing', handleGroupTyping);
      socket.off('group-stop-typing', handleGroupStopTyping);
      socket.off('message-seen', handleMessageSeen);
      socket.off('user-online', handleUserOnline);
      socket.off('user-offline', handleUserOffline);
      socket.off('group-created', handleGroupCreated);
    };
  }, [user, selectedChat]);

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/api/users');
      setUsers(data);
      const onlineIds = data.filter((u) => u.isOnline).map((u) => u._id);
      setOnlineUsers(new Set(onlineIds));
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const fetchGroups = async () => {
    try {
      const { data } = await api.get('/api/groups');
      setGroups(data);
    } catch (err) {
      console.error('Error fetching groups:', err);
    }
  };

  const selectChat = useCallback(async (type, data) => {
    setSelectedChat({ type, data });
    setMessages([]);
    setLoadingMessages(true);

    // Clear unread counts
    const key = type === 'group' ? `group_${data._id}` : data._id;
    setUnreadCounts((prev) => { const n = { ...prev }; delete n[key]; return n; });

    try {
      if (type === 'user') {
        const { data: msgs } = await api.get(`/api/messages/${data._id}`);
        setMessages(msgs);
        const socket = getSocket();
        socket?.emit('message-seen', { senderId: data._id });
      } else {
        const { data: msgs } = await api.get(`/api/groups/${data._id}/messages`);
        setMessages(msgs);
        const socket = getSocket();
        socket?.emit('group-message-seen', { groupId: data._id });
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const sendMessage = useCallback(async (text) => {
    if (!selectedChat || !text.trim()) return;
    const socket = getSocket();

    if (selectedChat.type === 'user') {
      socket?.emit('send-message', {
        receiverId: selectedChat.data._id,
        message: text,
      });
    } else {
      socket?.emit('group-message', {
        groupId: selectedChat.data._id,
        message: text,
      });
    }
  }, [selectedChat]);

  const createGroup = async (name, description, memberIds) => {
    const { data } = await api.post('/api/groups', { name, description, memberIds });
    setGroups((prev) => [data, ...prev]);
    return data;
  };

  const joinGroup = async (groupId) => {
    const { data } = await api.post(`/api/groups/${groupId}/join`);
    setGroups((prev) => {
      const exists = prev.find((g) => g._id === groupId);
      if (exists) return prev.map((g) => g._id === groupId ? data : g);
      return [data, ...prev];
    });
    const socket = getSocket();
    socket?.emit('join-group', { groupId });
    return data;
  };

  return (
    <ChatContext.Provider value={{
      users, groups, selectedChat, messages, typingUsers,
      onlineUsers, loadingMessages, unreadCounts,
      selectChat, sendMessage, createGroup, joinGroup,
      fetchUsers, fetchGroups, setGroups,
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
};
