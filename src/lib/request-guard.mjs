// Defence in depth for mutations: the request must come from this site, and the
// same actor cannot hammer a money or permission action without limit. Next's
// own server-action protection is the first line; this is the second.
export function sameOrigin(originHeader, hostHeader) {
  if (!originHeader || !hostHeader) return false;
  try {
    return new URL(originHeader).host === hostHeader;
  } catch {
    return false;
  }
}

export function mutationBudgetKey(actorId, action) {
  return `mut:${action}:${actorId}`;
}
