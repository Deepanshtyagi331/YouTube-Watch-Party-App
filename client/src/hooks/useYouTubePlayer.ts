import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

interface UseYouTubePlayerProps {
  containerId: string;
  videoId: string;
  isPlaying: boolean;
  currentTime: number;
  isControlsDisabled: boolean;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (time: number) => void;
}

export function useYouTubePlayer({
  containerId,
  videoId,
  isPlaying,
  currentTime,
  isControlsDisabled,
  onPlay,
  onPause,
  onSeek,
}: UseYouTubePlayerProps) {
  const [player, setPlayer] = useState<any>(null);
  const isSyncing = useRef<boolean>(false);
  const playerRef = useRef<any>(null);
  const currentVideoIdRef = useRef<string>(videoId);
  const lastTimeRef = useRef<number>(currentTime);

  playerRef.current = player;
  currentVideoIdRef.current = videoId;

  // 1. Load YouTube IFrame API Script on mount
  useEffect(() => {
    if (window.YT && window.YT.Player) {
      initPlayer();
      return;
    }

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (previousCallback) previousCallback();
      initPlayer();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
    }
  }, [containerId]);

  const initPlayer = () => {
    if (!window.YT || playerRef.current) return;
    
    try {
      new window.YT.Player(containerId, {
        height: '100%',
        width: '100%',
        videoId: currentVideoIdRef.current,
        playerVars: {
          autoplay: 0,
          controls: isControlsDisabled ? 0 : 1, 
          disablekb: isControlsDisabled ? 1 : 0, 
          rel: 0,
          modestbranding: 1,
          fs: 1,
          origin: window.location.origin
        },
        events: {
          onReady: (event: any) => {
            setPlayer(event.target);
          },
          onStateChange: (event: any) => {
            if (!window.YT) return;
            const state = event.data;
            
            if (isSyncing.current) {
              // Echo suppression: skip event emission and reset syncing flag
              isSyncing.current = false;
              return;
            }

            if (state === window.YT.PlayerState.PLAYING) {
              onPlay();
            } else if (state === window.YT.PlayerState.PAUSED) {
              onPause();
            }
          },
        },
      });
    } catch (e) {
      console.error('Failed to initialize YouTube IFrame API Player:', e);
    }
  };

  // Sync player state with room state (WebSockets data)
  useEffect(() => {
    if (!player) return;

    try {
      const rawUrl = typeof player.getVideoUrl === 'function' ? player.getVideoUrl() : '';
      const playerVideoUrl = rawUrl || '';
      const loadedVideoId = playerVideoUrl.includes('v=') ? playerVideoUrl.split('v=')[1]?.split('&')[0] : '';
      
      // 1. Sync Video ID changes
      if (videoId !== loadedVideoId && videoId) {
        isSyncing.current = true;
        player.loadVideoById({
          videoId: videoId,
          startSeconds: currentTime,
        });
        lastTimeRef.current = currentTime;
        return;
      }

      // 2. Sync playback status (Play/Pause)
      const playerState = player.getPlayerState();
      const isCurrentlyPlaying = playerState === window.YT.PlayerState.PLAYING;

      if (isPlaying && !isCurrentlyPlaying) {
        isSyncing.current = true;
        player.playVideo();
      } else if (!isPlaying && isCurrentlyPlaying) {
        isSyncing.current = true;
        player.pauseVideo();
      }

      // 3. Sync seek location (if distance > 2 seconds)
      const playerTime = player.getCurrentTime();
      if (Math.abs(playerTime - currentTime) > 2) {
        isSyncing.current = true;
        player.seekTo(currentTime, true);
        lastTimeRef.current = currentTime;
      }
    } catch (err) {
      console.error('Error applying sync state to YouTube Player:', err);
    }
  }, [player, videoId, isPlaying, currentTime]);

  // 4. Polling to detect manual user seeks (only for hosts/moderators)
  useEffect(() => {
    if (!player || isControlsDisabled) return;

    const interval = setInterval(() => {
      try {
        const playerState = player.getPlayerState();
        if (playerState !== window.YT.PlayerState.PLAYING && playerState !== window.YT.PlayerState.PAUSED) {
          return;
        }

        const playerTime = player.getCurrentTime();
        const isPlayingState = playerState === window.YT.PlayerState.PLAYING;

        // In 500ms, the video should advance by ~0.5s if playing, or 0s if paused.
        // If the deviation is > 2 seconds, the user manually seeked.
        const expectedAdvance = isPlayingState ? 0.5 : 0;
        const deviation = Math.abs(playerTime - (lastTimeRef.current + expectedAdvance));

        if (deviation > 2 && !isSyncing.current) {
          onSeek(playerTime);
        }

        lastTimeRef.current = playerTime;
      } catch (e) {
        // Player might not be fully loaded/ready
      }
    }, 500);

    return () => clearInterval(interval);
  }, [player, isControlsDisabled, onSeek]);

  return player;
}

