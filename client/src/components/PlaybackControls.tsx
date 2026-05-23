import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';

export const PlaybackControls: React.FC = () => {
  const { syncState, role, playVideo, pauseVideo, changeVideo } = useRoom();
  const [videoUrl, setVideoUrl] = useState('');

  const isAuthorized = role === 'host' || role === 'moderator';

  // Helper to extract 11-char YouTube Video ID from any YT URL format
  const extractVideoId = (input: string): string => {
    const trimmed = input.trim();
    if (trimmed.length === 11) return trimmed; // already direct video id

    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = trimmed.match(regExp);
    return match && match[2].length === 11 ? match[2] : trimmed;
  };

  const handleLoadVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl.trim()) return;
    const id = extractVideoId(videoUrl);
    changeVideo(id);
    setVideoUrl('');
  };

  return (
    <div className="playback-controls-panel">
      {isAuthorized ? (
        <>
          <div className="controls-row">
            <button 
              onClick={syncState.isPlaying ? pauseVideo : playVideo} 
              className={`btn control-btn ${syncState.isPlaying ? 'pause-btn' : 'play-btn'}`}
            >
              {syncState.isPlaying ? (
                <>
                  <span className="icon">⏸</span> Pause Party
                </>
              ) : (
                <>
                  <span className="icon">▶</span> Play Party
                </>
              )}
            </button>
            
            <div className="playback-status-badge">
              Status: <span className={syncState.isPlaying ? 'status-playing' : 'status-paused'}>
                {syncState.isPlaying ? 'Playing' : 'Paused'}
              </span>
            </div>
          </div>

          <form onSubmit={handleLoadVideo} className="change-video-form">
            <input
              type="text"
              placeholder="Paste YouTube Link or Video ID (e.g. https://www.youtube.com/watch?v=...)"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              className="text-input"
            />
            <button type="submit" className="btn btn-primary">
              Change Video
            </button>
          </form>
        </>
      ) : (
        <div className="unauthorized-controls-view">
          <span className="icon">🔒</span>
          <span>Playback and video queue are synchronized. Only Host and Moderators can modify playback.</span>
        </div>
      )}
    </div>
  );
};
export default PlaybackControls;
