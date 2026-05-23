import React, { useEffect, useState } from 'react';
import { useRoom } from '../context/RoomContext';
import { useYouTubePlayer } from '../hooks/useYouTubePlayer';

interface ActiveEmoji {
  id: number;
  emoji: string;
  style: React.CSSProperties;
  username: string;
}

export const VideoPlayer: React.FC = () => {
  const { syncState, role, playVideo, pauseVideo, seekVideo, emojiReaction } = useRoom();
  const [floatingEmojis, setFloatingEmojis] = useState<ActiveEmoji[]>([]);

  //spectator mode blocks clicks on YouTube frame
  const isControlsDisabled = role === 'participant';

  useYouTubePlayer({
    containerId: 'yt-player-iframe',
    videoId: syncState.videoId,
    isPlaying: syncState.isPlaying,
    currentTime: syncState.currentTime,
    isControlsDisabled,
    onPlay: playVideo,
    onPause: pauseVideo,
    onSeek: seekVideo,
  });

  // Floating emoji reaction animations
  useEffect(() => {
    if (!emojiReaction) return;

    const id = emojiReaction.id;
    const randomLeft = Math.floor(Math.random() * 80) + 10; // 10% to 90%
    const randomDuration = 2.5 + Math.random() * 1.5; 
    const randomSize = 28 + Math.floor(Math.random() * 20); 

    const newEmoji: ActiveEmoji = {
      id,
      emoji: emojiReaction.emoji,
      username: emojiReaction.username,
      style: {
        left: `${randomLeft}%`,
        animationDuration: `${randomDuration}s`,
        fontSize: `${randomSize}px`,
      },
    };

    setFloatingEmojis((prev) => [...prev, newEmoji]);

    const timer = setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== id));
    }, randomDuration * 1000);

    return () => clearTimeout(timer);
  }, [emojiReaction]);

  return (
    <div className="video-player-container">
      <div className="player-wrapper">
        <div id="yt-player-iframe"></div>
        {isControlsDisabled && (
          <div className="player-click-blocker">
            <div className="sync-banner">Synced with Host</div>
          </div>
        )}
      </div>

      {/* Emoji reaction container */}
      <div className="emoji-overlay">
        {floatingEmojis.map((emojiObj) => (
          <div key={emojiObj.id} className="floating-emoji-item" style={emojiObj.style}>
            <span className="emoji-bubble">{emojiObj.emoji}</span>
            <span className="emoji-username">{emojiObj.username}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
export default VideoPlayer;
