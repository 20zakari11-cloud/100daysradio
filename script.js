/* ============================================================
   THE RADIO THAT SAVED A MOMENT — timeline controller
   ------------------------------------------------------------
   Everything you'd want to tweak (text + timing) lives in
   CONFIG below. The song is the clock: every scene change is
   scheduled against audio.currentTime, not a random setTimeout.

   Song length assumed: 2:42 (162s). If you swap the track,
   just edit CONFIG.timeline seconds to match the new structure.
   ============================================================ */

const CONFIG = {

  // ---- pre-audio intro (radio "booting up" before the music starts) ----
  // each entry is one screen "page": an array of lines, typed one after another.
  intro: {
    pages: [
      ["UNKNOWN FREQUENCY", "Searching..."],
      ["FOUND", "", "Frequency:", "100.00"],
    ],
    typeSpeed: 48,      // ms per character
    linePause: 350,     // ms between lines within a page
    pauseBetween: 900,  // ms between pages
  },

  // ---- station fragments (scene 2 in the brief) ----
  stations: [
    { label: "STATION 01", line: "A stranger appeared." },
    { label: "STATION 02", line: "A conversation started." },
    { label: "STATION 03", line: "Somebody became familiar." },
  ],

  // ---- the notebook (scene 3 in the brief) ----
  notebook: {
    subject: "A very interesting person.",
    observations: "- Different way of thinking\n- Unique personality\n- Beautiful dreams",
  },

  // ---- final transmission (scene 4 in the brief) ----
  finalText:
    "FINAL TRANSMISSION\n100 DAYS COMPLETED\n\n" +
    "I don't know how this story\nwill continue.\n\n" +
    "But I'm glad I was here\nfor this chapter.",

  // ---- the timeline, in seconds from the moment the song starts.
  // Edit these numbers to re-sync scenes to a different recording. ----
  timeline: [
    { t: 0,   action: "operating" },   // radio comes alive, soundwave starts
    { t: 10,  action: "station", index: 0 },
    { t: 30,  action: "station", index: 1 },
    { t: 52,  action: "station", index: 2 },
    { t: 74,  action: "room" },
    { t: 118, action: "final" },
    { t: 150, action: "end" },
  ],
};

/* ============================================================
   Helpers
   ============================================================ */

function typeText(el, text, speed, onDone) {
  el.textContent = "";
  const cursor = document.createElement("span");
  cursor.className = "cursor";
  let i = 0;

  function step() {
    if (i <= text.length) {
      el.textContent = text.slice(0, i);
      el.appendChild(cursor);
      i++;
      setTimeout(step, speed);
    } else {
      cursor.remove();
      if (onDone) onDone();
    }
  }
  step();
}

/* Types a page of lines into the radio's .screen-lines container, one
   line at a time, each in its own .screen-line element so the CRT
   display can center them as a fixed, non-clipping block. */
function typeScreenPage(container, lines, speed, linePause, onDone) {
  container.innerHTML = "";
  let li = 0;

  function nextLine() {
    if (li >= lines.length) {
      if (onDone) onDone();
      return;
    }
    const lineEl = document.createElement("div");
    lineEl.className = "screen-line";
    container.appendChild(lineEl);

    const text = lines[li];
    if (text === "") {
      lineEl.classList.add("spacer");
      li++;
      setTimeout(nextLine, linePause);
      return;
    }

    typeText(lineEl, text, speed, () => {
      li++;
      setTimeout(nextLine, linePause);
    });
  }
  nextLine();
}

function activateScene(id) {
  document.querySelectorAll(".scene").forEach((s) => {
    s.dataset.active = s.id === id ? "true" : "false";
  });
}

/* ---------- Web Audio static burst, used between stations ---------- */
let audioCtx = null;
function staticBurst(durationMs = 700, peakGain = 0.12) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const bufferSize = audioCtx.sampleRate * (durationMs / 1000);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(peakGain, audioCtx.currentTime + durationMs / 4000);
    gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + durationMs / 1000);

    noise.connect(gain).connect(audioCtx.destination);
    noise.start();
    noise.stop(audioCtx.currentTime + durationMs / 1000);
  } catch (e) {
    // Web Audio unavailable — the CSS static overlay still sells the moment.
  }
}

/* ============================================================
   Scene 0 — intro sequence (runs once, before the music)
   ============================================================ */

const screenLines = document.getElementById("screen-lines");
const tuneBtn = document.getElementById("tune-btn");
const radioLed = document.getElementById("radio-led");
const radioEl = document.getElementById("radio");
const radioWrap = document.querySelector(".radio-wrap");

function runIntroSequence() {
  const pages = CONFIG.intro.pages;
  let pi = 0;

  function nextPage() {
    if (pi >= pages.length) {
      tuneBtn.hidden = false;
      requestAnimationFrame(() => tuneBtn.classList.add("show"));
      return;
    }
    typeScreenPage(screenLines, pages[pi], CONFIG.intro.typeSpeed, CONFIG.intro.linePause, () => {
      pi++;
      setTimeout(nextPage, CONFIG.intro.pauseBetween);
    });
  }
  nextPage();
}

runIntroSequence();

/* ============================================================
   Tune-in — this is where the music (and the real timeline) begins
   ============================================================ */

const music = document.getElementById("music");
const dialNeedle = document.getElementById("dial-needle");

tuneBtn.addEventListener("click", () => {
  tuneBtn.classList.remove("show");
  tuneBtn.hidden = true;

  staticBurst(500);
  radioLed.classList.add("on");
  radioEl.style.animationDuration = "3s";
  dialNeedle.style.left = "70%";
  screenLines.innerHTML = "";
  radioWrap.classList.add("operating");

  music.currentTime = 0;
  music.play().catch(() => {
    // Autoplay might be blocked on first tap in some browsers —
    // a second tap on the radio itself will retry.
    radioEl.addEventListener("click", () => music.play(), { once: true });
  });
});

/* ============================================================
   Timeline engine — driven by audio.currentTime
   ============================================================ */

let fired = new Set();

const stationLabelEl = document.getElementById("station-label");
const stationLineEl = document.getElementById("station-line");
const notebookEl = document.getElementById("notebook");
const nbSubjectEl = document.getElementById("nb-subject");
const nbObservationsEl = document.getElementById("nb-observations");
const finalTextEl = document.getElementById("final-text");
const endRadioEl = document.getElementById("end-radio");
const endTextEl = document.getElementById("end-text");
const endSubtextEl = document.getElementById("end-subtext");

function runStation(index) {
  activateScene("scene-stations");
  staticBurst(600);
  stationLabelEl.classList.remove("show");
  stationLineEl.classList.remove("show");
  stationLineEl.textContent = "";

  setTimeout(() => {
    const s = CONFIG.stations[index];
    stationLabelEl.textContent = s.label;
    stationLabelEl.classList.add("show");
    setTimeout(() => {
      typeText(stationLineEl, s.line, 55);
      stationLineEl.classList.add("show");
    }, 400);
  }, 350);
}

function runRoom() {
  activateScene("scene-room");
  setTimeout(() => {
    notebookEl.classList.add("open");
    setTimeout(() => {
      typeText(nbSubjectEl, CONFIG.notebook.subject, 45, () => {
        setTimeout(() => {
          typeText(nbObservationsEl, CONFIG.notebook.observations, 30);
        }, 500);
      });
    }, 900);
  }, 300);
}

function runFinal() {
  activateScene("scene-final");
  const lines = CONFIG.finalText.split("\n\n");
  finalTextEl.innerHTML = '<span class="heading">' + lines[0].replace("\n", "<br>") + "</span>";
  const rest = lines.slice(1).join("\n\n");
  const p = document.createElement("div");
  finalTextEl.appendChild(p);
  setTimeout(() => typeText(p, rest, 35), 600);
}

function runEnd() {
  activateScene("scene-end");
  staticBurst(900, 0.18);
  endRadioEl.classList.add("dying");
  setTimeout(() => endTextEl.classList.add("show"), 1600);
  setTimeout(() => endSubtextEl.classList.add("show"), 2600);
  // fade whole page to silence as the track closes out
  const fadeStart = Math.max(0, (music.duration || 162) - 6);
  music.addEventListener("timeupdate", function fadeOut() {
    if (music.currentTime >= fadeStart) {
      const remaining = (music.duration - music.currentTime) / 6;
      document.body.style.opacity = String(Math.max(0, remaining));
    }
  });
}

music.addEventListener("timeupdate", () => {
  for (const step of CONFIG.timeline) {
    if (music.currentTime >= step.t && !fired.has(step.t)) {
      fired.add(step.t);
      switch (step.action) {
        case "operating":
          activateScene("scene-intro");
          document.getElementById("intro-static").style.opacity = "0.15";
          break;
        case "station":
          runStation(step.index);
          break;
        case "room":
          runRoom();
          break;
        case "final":
          runFinal();
          break;
        case "end":
          runEnd();
          break;
      }
    }
  }
});

music.addEventListener("ended", () => {
  document.body.style.transition = "opacity 1.5s ease";
  document.body.style.opacity = "0";
});
