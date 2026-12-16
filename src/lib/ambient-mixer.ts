import { amounts } from "@/lib/story-timeline";

// Put these files in /public/audio/. Missing files stay silent instead of crashing.
const TRACKS = {
  music: { src: "/audio/background-music.mp3", base: 0.35 },
  forest: { src: "/audio/forest-ambience.mp3", base: 0.45 },
  birds: { src: "/audio/morning-birds.mp3", base: 0.7 },
  rain: { src: "/audio/rain.mp3", base: 0.6 },
  city: { src: "/audio/city-hum.mp3", base: 0.4 },
  traffic: { src: "/audio/traffic.mp3", base: 0.5 },
  smoke: { src: "/audio/dry-wind.mp3", base: 0.3 },
} as const;

type Key = keyof typeof TRACKS;

export class AmbientMixer {
  private els: Partial<Record<Key, HTMLAudioElement>> = {};
  private levels: Record<Key, number> = {
    music: 0,
    forest: 0,
    birds: 0,
    rain: 0,
    city: 0,
    traffic: 0,
    smoke: 0,
  };
  private muted = false;

  start(existingMusic?: HTMLAudioElement) {
    (Object.keys(TRACKS) as Key[]).forEach((key) => {
      const el =
        key === "music" && existingMusic
          ? existingMusic
          : new Audio(TRACKS[key].src);

      el.loop = true;

      if (key === "music" && existingMusic) {
        // Keep the soundtrack playing without restarting it
        this.levels.music = 1;
        el.volume = TRACKS.music.base;
      } else {
        el.volume = 0;
      }

      this.els[key] = el;

      el.play().catch(() => {
        // Missing files or blocked playback stay silent
      });
    });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  update(p: number) {
    const a = amounts(p);
    const targets: Record<Key, number> = {
      music: 1 - a.dead * 0.4,
      forest: (1 - a.city) * (1 - a.dead),
      birds: a.birds,
      rain: a.rain,
      city: a.city * (1 - a.dead * 0.5),
      traffic: a.cars > 0 ? 1 : 0,
      smoke: a.smoke * 0.7 + a.dead * 0.3,
    };

    (Object.keys(TRACKS) as Key[]).forEach((key) => {
      this.levels[key] += (targets[key] - this.levels[key]) * 0.04;
      const el = this.els[key];
      if (!el) return;
      const v = TRACKS[key].base * this.levels[key] * (this.muted ? 0 : 1);
      el.volume = Math.min(1, Math.max(0, v));
    });
  }

  stop() {
    Object.values(this.els).forEach((el) => el?.pause());
  }
}
