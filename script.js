// Audio setup
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const analyser = audioContext.createAnalyser();

// FFT size controls frequency resolution
analyser.fftSize = 2048;

const buffer = new Float32Array(analyser.fftSize);

// DOM elements
const noteEl = document.getElementById("note");
const freqEl = document.getElementById("frequency");
const needle = document.getElementById("needle");

// Note names (chromatic scale)
const notes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Request microphone access
navigator.mediaDevices
  .getUserMedia({ audio: true })
  .then((stream) => {
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);
    update();
  })
  .catch(() => alert("Microphone access required"));

// Main update loop
function update() {
  analyser.getFloatTimeDomainData(buffer);

  const frequency = autoCorrelate(buffer, audioContext.sampleRate);

  if (frequency !== -1) {
    const note = getNoteFromFrequency(frequency);
    const cents = getCentsOff(frequency, note.frequency);

    noteEl.textContent = note.name;
    freqEl.textContent = frequency.toFixed(2) + " Hz";

    // Move needle based on tuning accuracy
    needle.style.transform = `translateX(${cents}px)`;
  }

  requestAnimationFrame(update);
}

// ---- Pitch Detection (Autocorrelation) ----
function autoCorrelate(buffer, sampleRate) {
  let bestOffset = -1;
  let bestCorrelation = 0;

  for (let offset = 20; offset < 1000; offset++) {
    let correlation = 0;

    for (let i = 0; i < 1000; i++) {
      correlation += buffer[i] * buffer[i + offset];
    }

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestOffset = offset;
    }
  }

  if (bestCorrelation > 0.01) {
    return sampleRate / bestOffset;
  }

  return -1;
}

// ---- Frequency → Musical Note ----
function getNoteFromFrequency(freq) {
  const A4 = 440;
  const noteNumber = Math.round(12 * Math.log2(freq / A4)) + 69;
  const name = notes[noteNumber % 12];
  const frequency = A4 * Math.pow(2, (noteNumber - 69) / 12);

  return { name, frequency };
}

// ---- Cents difference for tuning meter ----
function getCentsOff(freq, noteFreq) {
  return Math.floor(1200 * Math.log2(freq / noteFreq));
}
