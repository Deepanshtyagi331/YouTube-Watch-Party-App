import React, { useState, useEffect, useRef } from 'react';
import { useRoom } from '../context/RoomContext';

export const Chat: React.FC = () => {
  const { chatMessages, sendChatMessage, sendEmojiReaction } = useRoom();
  const [text, setText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const emojiList = ['😂', '❤️', '👍', '😮', '🎉', '🔥', '👏', '😢'];

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendChatMessage(text.trim());
    setText('');
  };

  return (
    <div className="chat-panel">
      <h3 className="panel-title">Live Chat</h3>
      
      {/* Messages list */}
      <div className="chat-log">
        {chatMessages.map((msg) => {
          if (msg.type === 'system') {
            return (
              <div key={msg.id} className="system-message">
                {msg.message}
              </div>
            );
          }

          return (
            <div key={msg.id} className="user-message">
              <div className="message-header">
                <span className="sender-name">{msg.senderName}</span>
                <span className="timestamp">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="message-text">{msg.message}</div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Emoji reactions bar */}
      <div className="emoji-picker-row">
        {emojiList.map((emoji) => (
          <button
            key={emoji}
            onClick={() => sendEmojiReaction(emoji)}
            className="emoji-btn"
            title={`React with ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Chat text input */}
      <form onSubmit={handleSend} className="chat-input-form">
        <input
          type="text"
          placeholder="Send a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="text-input"
        />
        <button type="submit" className="btn btn-primary send-btn">
          Send
        </button>
      </form>
    </div>
  );
};
export default Chat;
