import { generate } from '@/lib/lorem';

const API_URL = '/api/lorem';
const TIMEOUT = 1500;

const QUERIES = {
  heading: () => ({ type: 'heading' }),
  sentence: () => ({ type: 'sentences', count: 1 }),
  paragraphs: (count) => ({ type: 'paragraphs', count }),
};

// The API sleeps when idle, so this starts it before the first real request
export const wakeLorem = () => fetch(`${API_URL}/health`).catch(() => {});

export const getLorem = async (type, count, signal) => {
  try {
    const response = await fetch(`${API_URL}?${new URLSearchParams(QUERIES[type](count))}`, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]),
    });
    if (!response.ok) throw new Error(`Lorem API returned ${response.status}`);
    const { text } = await response.json();
    return text;
  } catch {
    return generate(type, count);
  }
};
