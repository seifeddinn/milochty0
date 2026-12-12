# milochty — Our Little Universe

A private romantic website (Arabic + English, RTL/LTR) made by Seif Edinne.
It is a static site (HTML, CSS, JavaScript): no build step, so it can be
deployed as-is on Netlify or Vercel.

Secret code: **1209** (the month, then the day: 12 / 09).
This is a gentle "locked door", not real security; anyone who reads the source can find it.

## Structure

```
index.html            page
css/style.css         styles
js/config.js          public settings (start date, song info, Supabase)
js/i18n.js            all Arabic / English texts
js/app.js             gate, counter, letter, gifts, gallery, player, finale
assets/music/         put song.mp3 here
netlify.toml, vercel.json
```

## Run locally

Any static server works (opening the file directly also works for most parts):

```
python3 -m http.server 8080
```

then open http://localhost:8080

## The song (so she can hear it too)

1. Put your MP3 at `assets/music/song.mp3`.
2. Set `music.title` and `music.artist` in `js/config.js`.
3. Redeploy.

The "Add an MP3" button only stores a file on the device that picks it; it is for trying songs, not for sharing.
Music never starts by itself; she must press play.

## Photos: local vs cloud

Without setup, photos are saved in the browser (IndexedDB) of the device that
uploads them. **She will not see them on her own phone** unless you configure
cloud storage. The site already contains the integration for Supabase Storage
(plain REST calls, no secret keys), but it has **not been tested against a real
project**: test it after setup.

### Supabase setup

1. Create a free project at https://supabase.com.
2. Storage -> New bucket, name `moments`, **Public bucket: on**.
3. SQL editor, run (lets visitors of the site list, upload and delete in this bucket only):

```sql
create policy "moments read"   on storage.objects for select to anon using (bucket_id = 'moments');
create policy "moments upload" on storage.objects for insert to anon with check (bucket_id = 'moments');
create policy "moments delete" on storage.objects for delete to anon using (bucket_id = 'moments');
```

4. Settings -> API: copy the Project URL and the `anon` public key into `js/config.js`:

```js
supabase: { url: "https://xxxx.supabase.co", anonKey: "eyJ...", bucket: "moments" }
```

Never use the `service_role` key in this file.
Because the site URL is private and the policies are limited to one bucket, this is reasonable for a personal gift,
but anyone who has the site and finds the key could upload or delete photos. Keep the link to yourselves.

When cloud storage is active, the gallery shows "Photos are saved in the cloud."

## Deploy

**Netlify**: drag the project folder to https://app.netlify.com/drop, or connect a Git repo (no build command, publish directory `.`).

**Vercel**: `npx vercel` in this folder (framework "Other", no build command), or import the repo from the dashboard.

Both configs add `noindex` so search engines do not list the site.

## Notes

- Counter start: `2026-12-09T00:00:00+01:00` (Algeria, UTC+1, no daylight saving). Change `startDate` in `js/config.js` if needed.
- Fonts (Playfair Display, Cairo) load from Google Fonts; offline they fall back to system fonts.
- The app respects `prefers-reduced-motion`.
