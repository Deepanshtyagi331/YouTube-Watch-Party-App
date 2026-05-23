import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';

export const RoomHeader: React.FC = () => {
  const { roomId, leaveRoom } = useRoom();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!roomId) return;
    const inviteLink = `${window.location.origin}/?room=${roomId}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy invite link:', err);
    }
  };

  return (
    <header className="room-header">
      <div className="room-info">
        <h1 className="logo-text">Sync<span>Play</span></h1>
        <div className="room-badge">
          Room Code: <span className="code">{roomId}</span>
        </div>
      </div>
      <div className="header-actions">
        <button 
          onClick={handleCopy} 
          className={`btn btn-secondary copy-btn ${copied ? 'copied' : ''}`}
        >
          {copied ? (
            <>
              <span className="icon">✓</span> Copied Link
            </>
          ) : (
            <>
              <span className="icon">🔗</span> Copy Invite Link
            </>
          )}
        </button>
        <button onClick={leaveRoom} className="btn btn-danger leave-btn">
          Leave Room
        </button>
      </div>
    </header>
  );
};
export default RoomHeader;
