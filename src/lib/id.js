export function uid() {
  return crypto.randomUUID ? crypto.randomUUID() :
    'id-' + Math.random().toString(36).slice(2, 10);
}