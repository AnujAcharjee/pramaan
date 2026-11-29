// Lightweight ESM-compatible jQuery.extend shim for unified/react-markdown in Vite builds
export default function extend(deepOrTarget: unknown, ...args: unknown[]): Record<string, unknown> {
  let deep = false;
  let i = 0;
  let target: Record<string, unknown>;

  if (typeof deepOrTarget === 'boolean') {
    deep = deepOrTarget;
    target = (args[0] && typeof args[0] === 'object' ? args[0] : {}) as Record<string, unknown>;
    i = 1;
  } else {
    target = (deepOrTarget && typeof deepOrTarget === 'object' ? deepOrTarget : {}) as Record<string, unknown>;
    i = 0;
  }

  for (; i < args.length; i++) {
    const options = args[i];
    if (!options || typeof options !== 'object') continue;
    const src = options as Record<string, unknown>;

    for (const name of Object.keys(src)) {
      if (name === '__proto__') continue;
      const copy = src[name];
      if (copy === target) continue;

      if (deep && copy && typeof copy === 'object') {
        const current = target[name];
        if (Array.isArray(copy)) {
          const clone = Array.isArray(current) ? current : [];
          target[name] = extend(true, clone, copy);
        } else {
          const clone = current && typeof current === 'object' && !Array.isArray(current) ? current : {};
          target[name] = extend(true, clone, copy);
        }
      } else if (copy !== undefined) {
        target[name] = copy;
      }
    }
  }

  return target;
}
