export type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  url: string;
  mood: string;
};

/** Royalty-free preview tracks (Mixkit license) */
export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "serene",
    title: "Serene View",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-serene-view-443.mp3",
    mood: "Chill",
  },
  {
    id: "romantic",
    title: "Romantic Vibes",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-romantic-haze-464.mp3",
    mood: "Romance",
  },
  {
    id: "happy",
    title: "Sunny Day",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-happy-445.mp3",
    mood: "Happy",
  },
  {
    id: "dreamy",
    title: "Dreaming",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-dreaming-big-31.mp3",
    mood: "Dreamy",
  },
  {
    id: "night",
    title: "Late Night",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-night-445.mp3",
    mood: "Night",
  },
  {
    id: "energy",
    title: "Energy Boost",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-energy-448.mp3",
    mood: "Upbeat",
  },
  {
    id: "love",
    title: "Falling in Love",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-falling-in-love-17.mp3",
    mood: "Love",
  },
  {
    id: "travel",
    title: "World Explorer",
    artist: "Mixkit",
    url: "https://assets.mixkit.co/music/preview/mixkit-world-explorer-464.mp3",
    mood: "Travel",
  },
];

export type SelectedMusic = {
  url: string;
  title: string;
  artist: string;
};
