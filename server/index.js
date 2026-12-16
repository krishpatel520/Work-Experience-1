const path = require('path');
const express = require('express');
const { sendToSupport } = require('./support');

const app = express();
const PORT = process.env.PORT || 3000;
const MIN_FILL_TIME_MS = 3000;

// Spam checks. A dropped submission gets the same success response as a real
// one, so bots have no signal to adapt to.
function spamReason(body) {
  if (String(body.website ?? '').trim()) return 'honeypot filled';

  // Both times come from the visitor's own clock, so clock differences
  // between their device and the server don't matter.
  const elapsed = Number(body.submittedAt) - Number(body.loadedAt);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_TIME_MS) return 'sent too fast';

  return null;
}

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

app.post('/contact', (req, res) => {
  const reason = spamReason(req.body);
  if (reason) {
    console.log(`[spam] Dropped contact form submission: ${reason}`);
    return res.json({ ok: true });
  }

  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const message = (req.body.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Please fill in your name, email and message.' });
  }

  sendToSupport({ name, email, message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
