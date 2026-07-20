The Radio That Saved A Moment
==============================

Files:
- index.html   the page
- style.css    all visuals (radio, room, notebook — all drawn in CSS, no images)
- script.js    the timeline engine, synced to audio.currentTime
- music.mp3    PLACEHOLDER ONLY — 2:42 of silence

IMPORTANT ABOUT THE MUSIC:
I can't include the actual "Golden Brown" audio (it's a copyrighted
commercial recording), so music.mp3 in this zip is just silent filler
at the correct length (2:42) so you can test the timing.

To finish: replace music.mp3 with your own legally-obtained copy of the
song, keeping the same filename. If your copy isn't exactly 2:42, open
script.js and adjust the numbers inside CONFIG.timeline (each entry is
a timestamp in seconds — e.g. `{ t: 30, action: "station", index: 1 }`
means "station 2 appears at 0:30") so the scenes still line up with
the music.

Everything else — all text, typing speeds, and scene timings — is
editable at the top of script.js inside the CONFIG object.
