// Public site configuration. Do NOT put secret keys here.
// The Supabase "anon" key is designed to be public, but access is controlled
// by the storage policies described in README.md.
window.SITE_CONFIG = {
  // Start of the story. Fixed +01:00 offset (Algeria has no daylight saving).
  startDate: "2026-12-09T00:00:00+01:00",

  // Song shown in the player. The file itself must be placed at assets/music/song.mp3
  music: {
    src: "assets/music/song.mp3",
    title: "",   // e.g. "Our Song"  (leave empty to use the default label)
    artist: ""   // e.g. "Artist name"
  },

  // Cloud photo storage (optional). Leave url/anonKey empty to store photos
  // only on the device that uploads them. See README.md for setup.
  supabase: {
    url: "",
    anonKey: "",
    bucket: "moments"
  }
};
