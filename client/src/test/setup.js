import '@testing-library/jest-dom/vitest'; // adds checks such as toBeInTheDocument()
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup(); // every test starts with an empty page
  vi.clearAllMocks();
});

// jsdom does not implement showModal() and close() of <dialog>, so we add a minimal version
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function close() {
  this.removeAttribute('open');
};
