const test = require('node:test');
const assert = require('node:assert');
const { validateQuestions } = require('../mcp/chem-validate');
const examples = require('../mcp/examples.json');
const base = { question: 'Q', options: { A: '1', B: '2', C: '3', D: '4' }, answer: 'A' };
const errs = patch => validateQuestions([{ ...base, ...patch }]);

test('examples and legacy text questions pass', async () => {
  assert.deepStrictEqual(await validateQuestions([...examples, base]), []);
});
test('bad input is rejected', async () => {
  for (const patch of [{ question: '{{smiles:C1CC}}' }, { question: '{{smiles:C(C)(C)(C)(C)C}}' },
    { question: '{{smiles:}}' }, { question: '{{rxn:C=C>HBr}}' }, { answer: 'E' }])
    assert.ok((await errs(patch)).length, JSON.stringify(patch));
});
