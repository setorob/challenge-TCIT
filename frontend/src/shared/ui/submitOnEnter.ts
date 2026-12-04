import type { KeyboardEvent } from 'react';

// Material text fields keep their <input> in a shadow root, so Enter doesn't submit the form by itself.
export function submitOnEnter(e: KeyboardEvent<HTMLFormElement>) {
  if (e.key === 'Enter' && (e.target as Element).tagName === 'MD-OUTLINED-TEXT-FIELD') {
    e.preventDefault();
    e.currentTarget.requestSubmit();
  }
}
