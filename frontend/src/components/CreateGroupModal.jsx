import React, { useState } from 'react';
import { useChat } from '../context/ChatContext';
import Avatar from './Avatar';

export default function CreateGroupModal({ onClose }) {
  const { users, createGroup, selectChat } = useChat();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggleMember = (userId) => {
    setSelectedMembers(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Group name is required');
    setLoading(true);
    setError('');
    try {
      const group = await createGroup(name.trim(), description.trim(), selectedMembers);
      selectChat('group', group);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-surface-900 rounded-2xl w-full max-w-md border border-surface-800 shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-800">
          <h2 className="text-white font-semibold text-base">Create New Group</h2>
          <button onClick={onClose} className="text-surface-400 hover:text-white transition">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1.5">Group Name *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Design Team"
              className="w-full bg-surface-800 border border-surface-700 rounded-xl px-4 py-2.5 text-white placeholder-surface-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1.5">Description</label>
            <input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Optional description"
              className="w-full bg-surface-800 border border-surface-700 rounded-xl px-4 py-2.5 text-white placeholder-surface-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1.5">
              Add Members ({selectedMembers.length} selected)
            </label>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search people..."
              className="w-full bg-surface-800 border border-surface-700 rounded-xl px-4 py-2.5 text-white placeholder-surface-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 mb-2"
            />
            <div className="max-h-48 overflow-y-auto space-y-1 rounded-xl border border-surface-700 bg-surface-800 p-1">
              {filtered.map(u => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition ${
                    selectedMembers.includes(u._id) ? 'bg-primary-600/20' : 'hover:bg-surface-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(u._id)}
                    onChange={() => toggleMember(u._id)}
                    className="sr-only"
                  />
                  <Avatar name={u.name} size="sm" />
                  <span className="text-white text-sm flex-1 truncate">{u.name}</span>
                  {selectedMembers.includes(u._id) && (
                    <svg className="w-4 h-4 text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-surface-700 text-surface-300 hover:bg-surface-800 text-sm font-medium transition">
              Cancel
            </button>
            <button type="submit" disabled={loading || !name.trim()} className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-40 text-white text-sm font-medium transition flex items-center justify-center gap-2">
              {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
              Create Group
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
