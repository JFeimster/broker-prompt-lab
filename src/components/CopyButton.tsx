import { useState } from 'react';

export function CopyButton({ text, label = 'Copy text' }: { text: string; label?: string }) {
  const [fallback, setFallback] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true); setFallback(false);
      setTimeout(() => setCopied(false), 2200);
    } catch { setFallback(true); }
  }
  return <div className="copy-control"><button type="button" className="button button-dark" onClick={copy}>{copied ? 'Copied ✓' : label}</button>{fallback && <div className="copy-fallback"><label>Clipboard unavailable. Select and copy this text:<textarea readOnly value={text} onFocus={event => event.currentTarget.select()} /></label></div>}</div>;
}
