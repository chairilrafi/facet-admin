import * as React from "react";

/**
 * State boolean yang disimpan di localStorage. Dipakai untuk preferensi UI
 * (mis. sidebar expand/collapse) agar bertahan antar-sesi.
 */
export function usePersistentFlag(
  key: string,
  initial: boolean,
): [boolean, (next: boolean) => void] {
  const [value, setValue] = React.useState<boolean>(() => {
    if (typeof localStorage === "undefined") return initial;
    const raw = localStorage.getItem(key);
    return raw === null ? initial : raw === "true";
  });

  const set = React.useCallback(
    (next: boolean) => {
      setValue(next);
      localStorage.setItem(key, String(next));
    },
    [key],
  );

  return [value, set];
}
