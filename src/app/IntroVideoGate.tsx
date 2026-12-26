'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

export function IntroVideoGate() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [fading, setFading] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [useCover, setUseCover] = useState(true);
  const [needsManualTap, setNeedsManualTap] = useState(false);

  const dismissIntro = useCallback(() => {
    setFading(true);
    window.setTimeout(() => {
      setDismissed(true);
    }, 450);
  }, []);

  const updateResponsiveFit = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const videoRatio = video.videoWidth / video.videoHeight;
    const viewportRatio = window.innerWidth / Math.max(1, window.innerHeight);
    const distortion = Math.max(viewportRatio / videoRatio, videoRatio / viewportRatio);

    // Fill edge-to-edge when screen aspect ratio matches closely; contain cleanly on portrait/ultrawide so nothing is cropped
    setUseCover(distortion <= 1.38);
  }, []);

  const enforcePlaybackSettings = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.defaultPlaybackRate = 2;
    video.playbackRate = 2;
    updateResponsiveFit();
  }, [updateResponsiveFit]);

  const tryStartPlayback = useCallback(() => {
    const video = videoRef.current;
    if (!video || dismissed) return;
    enforcePlaybackSettings();
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => setNeedsManualTap(false))
        .catch(() => {
          setNeedsManualTap(true);
        });
    }
  }, [dismissed, enforcePlaybackSettings]);

  useEffect(() => {
    if (dismissed) return;
    tryStartPlayback();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismissIntro();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updateResponsiveFit, { passive: true });
    window.addEventListener('orientationchange', updateResponsiveFit);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updateResponsiveFit);
      window.removeEventListener('orientationchange', updateResponsiveFit);
    };
  }, [dismissed, dismissIntro, tryStartPlayback, updateResponsiveFit]);

  if (dismissed) return null;

  return (
    <div
      role="dialog"
      aria-label="Platform introduction video"
      onClick={needsManualTap ? tryStartPlayback : undefined}
      className={`fixed inset-0 z-50 flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#102B63_0%,#06132E_58%,#030814_100%)] transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <video
        ref={videoRef}
        src="/videos/landing-intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onLoadedMetadata={enforcePlaybackSettings}
        onCanPlay={tryStartPlayback}
        onPlay={enforcePlaybackSettings}
        onEnded={dismissIntro}
        onError={dismissIntro}
        className={
          useCover
            ? 'h-full w-full object-cover object-center'
            : 'max-h-[100dvh] max-w-full w-auto h-auto object-contain shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
        }
      />

      {needsManualTap && (
        <button
          type="button"
          onClick={tryStartPlayback}
          className="fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-black/65 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-black/80"
        >
          Tap to Play Intro (2x)
        </button>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismissIntro();
        }}
        style={{
          bottom: 'max(1.25rem, env(safe-area-inset-bottom))',
          right: 'max(1.25rem, env(safe-area-inset-right))',
        }}
        className="fixed z-10 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/30 bg-black/50 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-black/75 focus:outline-none focus:ring-2 focus:ring-white/60 sm:text-sm"
      >
        Skip Intro &rarr;
      </button>
    </div>
  );
}
