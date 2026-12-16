"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX, Play, Pause } from "lucide-react";
import { STAGES } from "@/lib/story-timeline";
import { AmbientMixer } from "@/lib/ambient-mixer";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export default function NatureExperience() {
  const progress = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const mixerRef = useRef<AmbientMixer | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  const [started, setStarted] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioError, setAudioError] = useState("");

  // Create the music player
  useEffect(() => {
    const audio = new Audio("/audio/background-music.mp3");

    audio.preload = "auto";
    audio.loop = true;
    audio.volume = 0.35;

    musicRef.current = audio;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration || 0);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      musicRef.current = null;
    };
  }, []);

  // Scroll progress drives the scene and captions
  useEffect(() => {
    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;

      const travel = el.offsetHeight - window.innerHeight;

      const p = Math.min(
        1,
        Math.max(0, -el.getBoundingClientRect().top / travel)
      );

      progress.current = p;

      const idx = STAGES.findIndex(
        (stage) => p >= stage.start && p < stage.end
      );

      setStageIndex(idx === -1 ? STAGES.length - 1 : idx);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Start the ambient mixer after the user begins the experience
  useEffect(() => {
    if (!started) return;

    const mixer = new AmbientMixer();
    mixerRef.current = mixer;

    // Reuse the music the user already started.
    // This avoids restarting the track when Begin is clicked.
    mixer.start(musicRef.current ?? undefined);

    let raf = 0;

    const tick = () => {
      mixer.update(progress.current);
      raf = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(raf);
      mixer.stop();
      mixerRef.current = null;
    };
  }, [started]);

  const togglePlayback = async () => {
    const audio = musicRef.current;
    if (!audio) return;

    if (audio.paused) {
      try {
        await audio.play();
        setHasPlayed(true);
        setAudioError("");
      } catch {
        setAudioError(
          "Unable to play the music. Check that the audio file exists."
        );
      }
    } else {
      audio.pause();
    }
  };

  const handleBegin = async () => {
    const audio = musicRef.current;
    if (!audio || !hasPlayed) return;

    // Ensure the music continues when the experience begins
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        setAudioError("Please play the music before continuing.");
        return;
      }
    }

    setStarted(true);
  };

  const seekMusic = (value: number) => {
    const audio = musicRef.current;
    if (!audio) return;

    audio.currentTime = value;
    setCurrentTime(value);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    mixerRef.current?.setMuted(next);
  };

  const stage = STAGES[stageIndex];

  return (
    <div
      ref={containerRef}
      className="relative bg-black"
      style={{ height: "800vh" }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <Scene progress={progress} />

        {/* Cinematic story captions */}
        {started && (
          <AnimatePresence mode="wait">
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(5px)" }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center px-6 md:bottom-20"
            >
              <div className="max-w-3xl text-center text-white">
                <p className="mb-5 text-[10px] uppercase tracking-[0.4em] text-white/55 md:text-xs">
                  {stage.title}
                </p>

                <p
                  className="text-3xl leading-tight tracking-[-0.02em] drop-shadow-lg md:text-5xl lg:text-6xl"
                  style={{
                    fontFamily: "var(--font-instrument-serif), Georgia, serif",
                  }}
                >
                  {stage.line}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {/* Persistent sound control */}
        {started && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="absolute right-6 top-14 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur-xl transition hover:bg-white/15"
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        )}

        {/* Intro and required music player */}
        {!started && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/75 px-6 text-white backdrop-blur-[2px]">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
              className="flex w-full max-w-md flex-col items-center"
            >
              <p className="mb-7 text-[10px] uppercase tracking-[0.45em] text-white/55">
                Sound on
              </p>

              <h1
                className="mb-10 max-w-md text-center text-4xl leading-tight md:text-5xl"
                style={{
                  fontFamily: "var(--font-instrument-serif), Georgia, serif",
                }}
              >
                Before there were cities, there was this.
              </h1>

              {/* Custom audio player */}
              <div className="mb-8 w-full max-w-sm">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={isPlaying ? "Pause music" : "Play music"}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 transition hover:bg-white hover:text-black"
                  >
                    {isPlaying ? (
                      <Pause size={18} />
                    ) : (
                      <Play size={18} className="ml-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs tracking-wide text-white/85">
                        Original soundtrack
                      </span>

                      <span className="text-[10px] tabular-nums text-white/45">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={duration || 1}
                      step={0.1}
                      value={Math.min(currentTime, duration || 1)}
                      onChange={(event) =>
                        seekMusic(Number(event.target.value))
                      }
                      aria-label="Music playback position"
                      className="h-1 w-full cursor-pointer accent-white"
                    />
                  </div>
                </div>

                <p className="mt-3 text-center text-[10px] tracking-wide text-white/40">
                  {isPlaying
                    ? "Let the music take you there."
                    : hasPlayed
                    ? "Your soundtrack is ready."
                    : "Play the soundtrack to continue."}
                </p>

                {audioError && (
                  <p
                    role="alert"
                    className="mt-3 text-center text-xs text-red-300"
                  >
                    {audioError}
                  </p>
                )}
              </div>

              <motion.button
                type="button"
                onClick={handleBegin}
                disabled={!hasPlayed}
                whileHover={hasPlayed ? { scale: 1.04 } : {}}
                whileTap={hasPlayed ? { scale: 0.97 } : {}}
                className="rounded-full border border-white/40 px-9 py-3 text-xs uppercase tracking-[0.2em] transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30"
              >
                Begin
              </motion.button>

              {!hasPlayed && (
                <p className="mt-4 text-[10px] text-white/35">
                  Music playback is required to begin.
                </p>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
