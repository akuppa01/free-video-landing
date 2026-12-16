import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEvent } from '../../assets/js/track.mjs';

test('unknown events are rejected', () => {
  assert.equal(buildEvent('page_scrolled'), null);
});

test('only allow-listed, plain properties are sent', () => {
  const evt = buildEvent('lead_submitted', { offer: 'intro', email: 'jane@example.com', location: 'hero', topic: 'a b' });
  assert.deepEqual(evt, { event: 'lead_submitted', offer: 'intro', location: 'hero' });
});

test('partner inquiry carries its topic', () => {
  assert.deepEqual(buildEvent('partner_inquiry', { topic: 'partner' }), { event: 'partner_inquiry', topic: 'partner' });
});
