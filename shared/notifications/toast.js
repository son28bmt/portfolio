const listeners = new Set();
const timers = new Map();
let items = [];
let nextId = 0;

export const getToasts = () => items;

export const subscribeToToasts = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const publish = (next) => {
  items = next;
  listeners.forEach((listener) => listener());
};

export const dismissToast = (id) => {
  clearTimeout(timers.get(id));
  timers.delete(id);
  if (items.some((item) => item.id === id)) publish(items.filter((item) => item.id !== id));
};

const expire = (id, type) => {
  if (type !== 'loading') {
    timers.set(id, setTimeout(() => dismissToast(id), type === 'error' ? 6500 : 4200));
  }
};

const show = (type, message) => {
  if (type !== 'loading' && items.some((item) => item.type === type && item.message === message)) return;
  const id = ++nextId;
  publish([...items, { id, type, message }]);
  expire(id, type);
  return id;
};

const settle = (id, type, message) => {
  if (!items.some((item) => item.id === id)) return;
  clearTimeout(timers.get(id));
  publish(items.map((item) => item.id === id ? { id, type, message } : item));
  expire(id, type);
};

export const toast = {
  info: (message) => show('info', message),
  success: (message) => show('success', message),
  error: (message) => show('error', message),
  loading: (message) => {
    const id = show('loading', message);
    return {
      success: (text) => settle(id, 'success', text),
      error: (text) => settle(id, 'error', text),
      dismiss: () => dismissToast(id),
    };
  },
};
