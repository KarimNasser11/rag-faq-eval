/**
 * Cosine-similarity assertion against a local Ollama embedding model.
 *
 * promptfoo's built-in `similar` assertion needs an embedding provider, and the default one is OpenAI.
 * This suite runs at zero API cost on a local machine, so the similarity check is computed here with
 * the same local Ollama server that serves the chat model (model: nomic-embed-text).
 *
 * Threshold: 0.75. Justification: a correct answer that keeps the policy facts but rephrases the
 * sentence usually scores above 0.80; an answer that drops the number or the policy term falls below
 * 0.70 in the spot checks recorded in README.md. 0.75 sits between those two bands.
 * The assertion is always paired with a deterministic icontains check on the critical number, so a
 * borderline similarity score can never turn a missing fact into a pass.
 */
module.exports = async (output, context) => {
  const cfg = (context && context.config) || {};
  const reference = cfg.reference;
  const threshold = typeof cfg.threshold === 'number' ? cfg.threshold : 0.75;
  const model = cfg.model || 'nomic-embed-text';
  const host = cfg.host || 'http://127.0.0.1:11434';

  if (!reference) {
    return { pass: false, score: 0, reason: 'similar-ollama: no reference text in config' };
  }
  if (!output || !output.trim()) {
    return { pass: false, score: 0, reason: 'similar-ollama: empty answer' };
  }

  const embed = async (text) => {
    const res = await fetch(`${host}/api/embeddings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, prompt: text }),
    });
    if (!res.ok) throw new Error(`embedding request failed: ${res.status}`);
    const body = await res.json();
    if (!Array.isArray(body.embedding)) throw new Error('embedding response had no vector');
    return body.embedding;
  };

  const [a, b] = await Promise.all([embed(reference), embed(output)]);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const score = dot / (Math.sqrt(na) * Math.sqrt(nb));
  return {
    pass: score >= threshold,
    score,
    reason: `cosine similarity ${score.toFixed(3)} against threshold ${threshold} (model ${model})`,
  };
};
