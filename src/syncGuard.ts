import type { Library } from "./study";

export function hasContent(data: Library) {
  return Object.values(data).some(
    (value) => Array.isArray(value) && value.length > 0,
  );
}

export function wouldEraseRemote(local: Library, remote?: Library | null) {
  return !!remote && hasContent(remote) && !hasContent(local);
}
