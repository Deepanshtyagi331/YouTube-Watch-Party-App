import React from 'react';
import { useRoom } from '../context/RoomContext';
import RoomHeader from '../components/RoomHeader';
import VideoPlayer from '../components/VideoPlayer';
import PlaybackControls from '../components/PlaybackControls';
import ParticipantList from '../components/ParticipantList';
import Chat from '../components/Chat';

export const Room: React.FC = () => {
  const { error, setError } = useRoom();

  return (
    <div className="room-container">
      <RoomHeader />
      
      {error && (
        <div className="room-error-banner">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="close-banner-btn">✕</button>
        </div>
      )}

      <main className="room-main-layout">
        {/* Playback column */}
        <section className="player-column">
          <VideoPlayer />
          <PlaybackControls />
        </section>

        {/* Sidebar column */}
        <aside className="sidebar-column">
          <ParticipantList />
          <Chat />
        </aside>
      </main>
    </div>
  );
};
export default Room;
