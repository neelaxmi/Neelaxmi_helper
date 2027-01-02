const test = require('node:test'), assert = require('node:assert');
const phy = require('../quiz/physics.js');
test('examples are valid', () => require('../mcp/physics-examples.json').forEach(q => assert.deepStrictEqual(phy.validateText(q.question), [])));
test('bad data is rejected', () => ['{"kind":"x"}', '{"kind":"lens","type":"convex","u":10,"f":10}', '{"kind":"scene","objects":[{"type":"human","on":"z","x":1}]}', '{"kind":"circuit","load":{"type":"resistor"}}']
  .forEach(j => assert.ok(phy.validateText('{{phy:' + j + ':phy}}').length, j)));
