export const CANONICAL_INDENT = 2;

export function canonicalJson(doc) {
  return `${JSON.stringify(doc, null, CANONICAL_INDENT)}\n`;
}

export function isCanonicalJson(text) {
  const body = String(text).replace(/^﻿/, '');
  try {
    return body === canonicalJson(JSON.parse(body));
  } catch {
    return false;
  }
}
