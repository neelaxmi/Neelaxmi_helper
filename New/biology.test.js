const test = require('node:test'), assert = require('node:assert');
const phy = require('../quiz/biology.js');
test('examples are valid', () => require('../mcp/biology-examples.json').forEach(q => assert.deepStrictEqual(phy.validateText(q.question), [])));
test('bad data is rejected', () => ['{"diagram":"x"}', '{"diagram":"eye","highlight":["wing"]}', '{"diagram":"punnett","p1":"Tt","p2":"Rr"}', '{"diagram":"mitosis"}']
  .forEach(j => assert.ok(phy.validateText('{{bio:' + j + ':bio}}').length, j)));
test('markers hide the answer', () => assert.ok(!phy.svg('{"diagram":"nephron","markers":{"A":"glomerulus"}}').includes('glomerulus')));
