import { MODE_NAMES, RoundResult } from './game';

/** Link that deals the same cards again and shows the score to beat. */
export function challengeUrl(result: RoundResult): string {
  if (result.mode === 'daily') return `${window.location.origin}/play/daily`;
  const path = `${window.location.origin}/${encodeURIComponent(result.topicId)}`;
  if (result.mode === 'missed') return path;
  return `${path}?mode=${result.mode}&seed=${result.seed}&beat=${result.score}`;
}

export function challengeText(result: RoundResult): string {
  const score = result.score.toLocaleString('en');
  if (result.mode === 'daily') {
    const squares = result.answers.map(a => (a.correct ? '🟦' : '🟥')).join('');
    return `Deck Dash daily: ${score}\n${squares}`;
  }
  return `I scored ${score} on ${result.topicName} (${MODE_NAMES[result.mode]}). Same cards, your turn:`;
}

/** Returns a message to show, or null when the share sheet took care of it. */
export async function shareLink(text: string, url: string): Promise<string | null> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Deck Dash', text, url });
      return null;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return 'Link copied';
  } catch {
    return 'Copying is blocked here. Copy the address bar instead.';
  }
}

export async function shareImage(blob: Blob, text: string): Promise<string | null> {
  const file = new File([blob], 'deck-dash.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return null;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'Picture saved';
}
