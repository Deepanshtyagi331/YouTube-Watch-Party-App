import React, { useState, useEffect } from 'react';
import { useRoom } from '../context/RoomContext';

export const Home: React.FC = () => {
  const { createRoom, joinRoom, error, setError } = useRoom();
  const [usernameInput, setUsernameInput] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Auto-fill room code if present in the URL query string (?room=xxxx)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setRoomCodeInput(roomParam);
    }
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setError('Please enter a username first.');
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const roomId = await createRoom(usernameInput.trim());
      joinRoom(roomId, usernameInput.trim());
    } catch (err) {
      console.error('Failed to create room:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setError('Please enter a username.');
      return;
    }
    if (!roomCodeInput.trim()) {
      setError('Please enter a room code.');
      return;
    }

    setError(null);
    joinRoom(roomCodeInput.trim(), usernameInput.trim());
  };

  return (
    <div className="home-container">
      <div className="hero-background-glow"></div>
      
      <div className="home-card card-glow">
        <h1 className="logo-title">Sync<span>Play</span></h1>
        <p className="hero-subtitle">Watch YouTube videos with friends in perfect synchronization.</p>

        {error && <div className="error-alert">{error}</div>}

        <div className="form-sections">
          <div className="input-group">
            <label htmlFor="username" className="input-label">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your nickname..."
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              className="text-input"
              maxLength={20}
            />
          </div>

          <div className="divider-line"></div>

          <div className="actions-grid">
            <div className="action-col">
              <h3>Start a Party</h3>
              <p>Host your own room and share the link with friends.</p>
              <button 
                onClick={handleCreate} 
                disabled={loading || !usernameInput.trim()} 
                className="btn btn-primary btn-full-width"
              >
                {loading ? 'Creating...' : 'Create Room'}
              </button>
            </div>

            <div className="vertical-divider"></div>

            <div className="action-col">
              <h3>Join a Party</h3>
              <form onSubmit={handleJoin} className="join-form">
                <input
                  type="text"
                  placeholder="Enter 8-digit Room Code..."
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value)}
                  className="text-input"
                />
                <button 
                  type="submit" 
                  disabled={!usernameInput.trim() || !roomCodeInput.trim()} 
                  className="btn btn-secondary btn-full-width"
                >
                  Join Room
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Home;
