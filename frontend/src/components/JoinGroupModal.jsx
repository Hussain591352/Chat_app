import React, { useState, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import api from '../utils/api';

export default function JoinGroupModal({ onClose }) {
  const { groups: myGroups, joinGroup, selectChat } = useChat();
  const [allGroups, setAllGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(null);

  useEffect(() => {
    // Fetch discoverable groups (for this demo, we show all groups not joined)
    const fetchAll = async () => {
      try {
        // You can add a public groups endpoint; for now derive from users' groups
        // This is a simplified approach - in production you'd have a search endpoint
        setAllGroups([]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const myGroupIds = new Set(myGroups.map(g => g._id));

  const handleJoin = async (groupId) => {
    setJoining(groupId);
    try {
      const group = await joinGroup(groupId);
      selectChat('group', group);
      onClose();
    } catch (err) {
      console.error('Failed to join:', err);
    } finally {
      setJoining(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-surface-900 rounded-2xl w-full max-w-md border border-surface-800 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
          <h2 className="text-white font-semibold text-base">Join a Group</h2>
          <button onClick={onClose} className="text-surface-400 hover:text-white transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-4">
          <div className="relative mb-4">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search groups..."
              className="w-full bg-surface-800 border border-surface-700 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-surface-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {myGroups.length === 0 ? (
                <div className="text-center py-8 text-surface-500 text-sm">
                  <p>No groups available to join.</p>
                  <p className="mt-1">Create a new group to get started!</p>
                </div>
              ) : (
                myGroups
                  .filter(g => g.name.toLowerCase().includes(search.toLowerCase()))
                  .map(group => (
                    <div key={group._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-800 transition">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-semibold flex-shrink-0">
                        {group.name[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-sm font-medium truncate">{group.name}</p>
                        <p className="text-surface-400 text-xs">{group.members?.length || 0} members</p>
                      </div>
                      <span className="text-xs text-emerald-400 font-medium">Joined</span>
                    </div>
                  ))
              )}
            </div>
          )}

          <button onClick={onClose} className="mt-4 w-full py-2.5 rounded-xl border border-surface-700 text-surface-300 hover:bg-surface-800 text-sm font-medium transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
