const test = require('node:test'), assert = require('node:assert');
const ann = require('../quiz/annotate.js');
const tag = m => '{{img:' + JSON.stringify({ src: 'https://x.test/h.png?alt=media&token=1', marks: [m] }) + ':img}}';
const ok = { type: 'curve', x: .1, y: .2, to: [.5, .5], target: 'C=O pi bond' };
test('valid annotation passes and target stays hidden', () => {
  assert.deepStrictEqual(ann.validateText(tag(ok)), []);
  assert.ok(!ann.svg(tag(ok).slice(6, -6)).includes('pi bond'));
});
test('bad annotation is rejected', () => [{ ...ok, x: 2 }, { ...ok, target: '' }, { ...ok, to: null }, { ...ok, label: '<b>' }]
  .forEach(m => assert.ok(ann.validateText(tag(m)).length)));
test('circle and double arrow draw', () => ['circle', 'double'].forEach(type => assert.ok(ann.svg(JSON.stringify({ src: '/a.png', marks: [{ ...ok, type }] })).includes('<'))));
test('push a box: forces A to D', () => assert.deepStrictEqual(require('../quiz/physics.js').validateText('{{phy:' + JSON.stringify({ kind: 'scene', objects: [{ id: 'g', type: 'ground', x: 160, y: 180 }, { id: 'b', type: 'block', x: 180, y: 180 }, { id: 'p', type: 'human', x: 130, y: 180, action: 'push' }], arrows: [90, 270, 0, 180].map((angle, i) => ({ target: 'b', angle, label: 'ABCD'[i] })) }) + ':phy}}'), []));
test('extensionless Storage URL and marks on generated diagrams', () => {
  assert.deepStrictEqual(ann.validateText('{{img:' + JSON.stringify({ src: 'https://x.test/o/a%2Fb?alt=media', marks: [ok] }) + ':img}}'), []);
  assert.ok(require('../quiz/biology.js').svg(JSON.stringify({ diagram: 'eye', marks: [ok] })).includes('<svg x="0"'));
});
