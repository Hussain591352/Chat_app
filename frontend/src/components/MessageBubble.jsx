import React from 'react';
import Avatar from './Avatar';
import { formatTime } from '../utils/helpers';

export default function MessageBubble({ message, isMine, isGroup, showAvatar }) {
  const time = formatTime(message.createdAt);
  const senderName = message.sender?.name || 'Unknown';

  return (
    <div className={`flex items-end gap-2 mb-1 message-enter ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar for group chats */}
      {isGroup && !isMine && (
        <div className="w-7 flex-shrink-0">
          {showAvatar ? <Avatar name={senderName} size="xs" /> : null}
        </div>
      )}

      <div className={`max-w-[70%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
        {/* Sender name in groups */}
        {isGroup && !isMine && showAvatar && (
          <span className="text-xs text-primary-400 font-medium mb-1 ml-1">{senderName}</span>
        )}

        <div
          className={`relative px-4 py-2.5 rounded-2xl ${
            isMine
              ? 'bg-primary-600 text-white rounded-br-sm'
              : 'bg-surface-800 text-white rounded-bl-sm border border-surface-700'
          }`}
        >
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.message}</p>
        </div>

        {/* Time and seen status */}
        <div className={`flex items-center gap-1 mt-1 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
          <span className="text-xs text-surface-500">{time}</span>
          {isMine && !isGroup && (
            <span className={`text-xs ${message.seen ? 'text-primary-400' : 'text-surface-500'}`}>
              {message.seen ? (
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M1.5 12.5L7 18 15.5 6M6 12.5L11.5 18 20.5 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
          )}
          {isMine && isGroup && (
            <span className="text-xs text-surface-500">
              {message.seenBy?.length > 1 ? 'Seen' : 'Sent'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
