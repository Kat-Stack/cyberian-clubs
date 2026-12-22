export type DiffOp = "equal" | "add" | "remove";

export interface DiffToken {
  op: DiffOp;
  value: string;
}

export interface ListDiff {
  added: string[];
  removed: string[];
  kept: string[];
}

/**
 * Tokenizes text into words + whitespace/newlines so word-level diffs
 * preserve exact paragraph breaks and punctuation cleanly.
 */
function tokenize(text: string): string[] {
  return text.match(/\S+|\s+/g) ?? [];
}

/**
 * Pure TypeScript LCS word-level diff (zero external deps).
 * Falls back to paragraph-level diff if texts are unusually huge.
 */
export function diffWords(oldText: string, newText: string): DiffToken[] {
  if (oldText === newText) {
    return oldText ? [{ op: "equal", value: oldText }] : [];
  }
  if (!oldText) {
    return newText ? [{ op: "add", value: newText }] : [];
  }
  if (!newText) {
    return [{ op: "remove", value: oldText }];
  }

  const a = tokenize(oldText);
  const b = tokenize(newText);

  // Guard against O(N*M) blowup on extremely long texts
  if (a.length * b.length > 400_000) {
    return diffParagraphs(oldText, newText);
  }

  const m = a.length;
  const n = b.length;

  // Flat Int32Array DP table for speed & low memory
  const dp = new Int32Array((m + 1) * (n + 1));
  const width = n + 1;

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i * width + j] = dp[(i + 1) * width + (j + 1)] + 1;
      } else {
        const down = dp[(i + 1) * width + j];
        const right = dp[i * width + (j + 1)];
        dp[i * width + j] = down >= right ? down : right;
      }
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ op: "equal", value: a[i] });
      i++;
      j++;
    } else if (dp[(i + 1) * width + j] >= dp[i * width + (j + 1)]) {
      raw.push({ op: "remove", value: a[i] });
      i++;
    } else {
      raw.push({ op: "add", value: b[j] });
      j++;
    }
  }
  while (i < m) {
    raw.push({ op: "remove", value: a[i++] });
  }
  while (j < n) {
    raw.push({ op: "add", value: b[j++] });
  }

  return coalesceTokens(raw);
}

function diffParagraphs(oldText: string, newText: string): DiffToken[] {
  const a = oldText.split(/\n\s*\n/);
  const b = newText.split(/\n\s*\n/);
  const bSet = new Set(b);
  const aSet = new Set(a);
  const tokens: DiffToken[] = [];
  for (const p of a) {
    if (!bSet.has(p)) {
      tokens.push({ op: "remove", value: p + "\n\n" });
    }
  }
  for (const p of b) {
    tokens.push({
      op: aSet.has(p) ? "equal" : "add",
      value: p + "\n\n",
    });
  }
  return coalesceTokens(tokens);
}

function coalesceTokens(tokens: DiffToken[]): DiffToken[] {
  const merged: DiffToken[] = [];
  for (const tok of tokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.op === tok.op) {
      prev.value += tok.value;
    } else {
      merged.push({ ...tok });
    }
  }
  return merged;
}

export function diffLists(oldList: string[], newList: string[]): ListDiff {
  const oldNorm = new Map(oldList.map((x) => [x.trim().toLowerCase(), x]));
  const newNorm = new Map(newList.map((x) => [x.trim().toLowerCase(), x]));

  const kept: string[] = [];
  const added: string[] = [];
  const removed: string[] = [];

  for (const [k, v] of newNorm.entries()) {
    if (oldNorm.has(k)) kept.push(v);
    else added.push(v);
  }
  for (const [k, v] of oldNorm.entries()) {
    if (!newNorm.has(k)) removed.push(v);
  }

  return { added, removed, kept };
}

export function countDiffStats(tokens: DiffToken[]): {
  addedWords: number;
  removedWords: number;
} {
  let addedWords = 0;
  let removedWords = 0;
  for (const t of tokens) {
    const words = t.value.trim().split(/\s+/).filter(Boolean).length;
    if (t.op === "add") addedWords += words;
    else if (t.op === "remove") removedWords += words;
  }
  return { addedWords, removedWords };
}
