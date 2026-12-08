import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseResults } from './youtube.js';

test('parseResults reads id, title, channel and length from a search page', () => {
  const data = {
    contents: [
      { videoRenderer: { videoId: 'zgujOk-FUAw', title: { runs: [{ text: 'Dhoop Kinaray - Episode 01' }] }, ownerText: { runs: [{ text: 'PTV Digital' }] }, lengthText: { simpleText: '45:38' } } },
      { videoRenderer: { videoId: 'abcdefghijk', title: { runs: [{ text: 'Clip' }] }, ownerText: { runs: [{ text: 'Someone' }] }, lengthText: { simpleText: '1:02:03' } } },
    ],
  };
  const html = `<script>var ytInitialData = ${JSON.stringify(data)};</script>`;
  assert.deepEqual(parseResults(html), [
    { id: 'zgujOk-FUAw', title: 'Dhoop Kinaray - Episode 01', channel: 'PTV Digital', seconds: 2738 },
    { id: 'abcdefghijk', title: 'Clip', channel: 'Someone', seconds: 3723 },
  ]);
  assert.deepEqual(parseResults('<html></html>'), []);
});
