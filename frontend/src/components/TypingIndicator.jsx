import React from 'react';

export default function TypingIndicator({ label }) {
  return (
    <div className="flex items-center gap-2 animate-fade-in">
      <div className="bg-surface-800 rounded-2xl rounded-bl-sm px-4 py-2.5 flex items-center gap-1.5 border border-surface-700">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
      {label && <span className="text-xs text-surface-500">{label}</span>}
    </div>
  );
}
