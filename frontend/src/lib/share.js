import { pathFor } from './input';

// A share link holds the whole workload after the "#", so nothing extra is saved in the database:
//   https://site/replace#w=eyJtb2RlIjoi...
// The browser never sends the part after "#" to the server.

// JSON -> text that is safe inside a link (base64 without + / =)
export function encodeWorkload(request) {
  return btoa(JSON.stringify(request)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Back to JSON. Throws if the link was cut or changed.
export function decodeWorkload(text) {
  try {
    const request = JSON.parse(atob(text.replace(/-/g, '+').replace(/_/g, '/')));
    if (pathFor(request.mode) === '/') throw new Error('unknown mode');
    return request;
  } catch {
    throw new Error('This share link is broken. Ask your friend to copy it again.');
  }
}

export const shareLink = (request, origin = window.location.origin) =>
  `${origin}${pathFor(request.mode)}#w=${encodeWorkload(request)}`;

// "#w=abc" -> the workload, or null when the page was opened without a share link
export const workloadFromHash = (hash) => (hash.startsWith('#w=') ? decodeWorkload(hash.slice(3)) : null);
