import { useCallback, useEffect, useRef, useState } from 'react';

const MUTE_KEY = 'deckdash-muted';
type Sound = 'correct' | 'wrong' | 'clock' | 'fanfare';
const FILES: Sound[] = ['correct', 'wrong', 'clock', 'fanfare'];

export function useSounds() {
  const [muted, setMuted] = useState(() => typeof window !== 'undefined' && localStorage.getItem(MUTE_KEY) === 'true');
  const audio = useRef<Partial<Record<Sound, HTMLAudioElement>>>({});

  useEffect(() => {
    const players = audio.current;
    for (const name of FILES) {
      const player = new Audio(`/${name}.mp3`);
      player.preservesPitch = false; // so a faster rate also sounds higher
      players[name] = player;
    }
    players.clock!.loop = true;
    players.clock!.volume = 0.35;
    return () => FILES.forEach(name => players[name]?.pause());
  }, []);

  useEffect(() => {
    for (const player of Object.values(audio.current)) player.muted = muted;
    localStorage.setItem(MUTE_KEY, String(muted));
  }, [muted]);

  const play = useCallback((name: Sound, rate = 1) => {
    const player = audio.current[name];
    if (!player) return;
    if (name !== 'clock') player.currentTime = 0;
    player.playbackRate = rate;
    player.play().catch(() => {}); // blocked until the first tap
  }, []);
  const stop = useCallback((name: Sound) => audio.current[name]?.pause(), []);

  return { muted, toggleMuted: useCallback(() => setMuted(m => !m), []), play, stop };
}
