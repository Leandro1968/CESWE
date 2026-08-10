// Background examination clock. Runs off the main thread so that tab throttling
// does not distort the remaining time shown to the candidate.
let intervalId = null;
let endsAt = 0;

function tick() {
  const remainingMs = endsAt - Date.now();
  if (remainingMs <= 0) {
    self.postMessage({ type: "tick", remainingSeconds: 0 });
    self.postMessage({ type: "expired" });
    clearInterval(intervalId);
    intervalId = null;
    return;
  }
  self.postMessage({ type: "tick", remainingSeconds: Math.ceil(remainingMs / 1000) });
}

self.onmessage = (event) => {
  const data = event.data || {};
  if (data.type === "start") {
    endsAt = data.endsAt;
    if (intervalId) clearInterval(intervalId);
    tick();
    intervalId = setInterval(tick, 250);
  } else if (data.type === "stop") {
    if (intervalId) clearInterval(intervalId);
    intervalId = null;
  }
};
