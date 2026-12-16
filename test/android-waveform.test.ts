import assert from 'node:assert/strict';
import test from 'node:test';
import { androidWaveform } from '../src/studio/web/android-waveform.ts';

test('Android export preserves pauses, finite cycles and amplitude endpoints', () => {
  assert.deepEqual(androidWaveform([{value:0,durationMs:100},{value:50,durationMs:200},{value:100,durationMs:300}],2), {
    timings:[100,200,300,100,200,300], amplitudes:[0,128,255,0,128,255], repeat:-1
  });
  assert.throws(()=>androidWaveform([{value:101,durationMs:100}],1));
  assert.throws(()=>androidWaveform(Array(3).fill({value:100,durationMs:30000}),10));
});

import { readLibrary, copyName, patternLimit } from '../src/studio/web/android-waveform.ts';
import { initialLibrary, librarySchema, limits } from '../src/studio/schema.ts';

test('web library round trips every pattern, rejects malformed siblings and duplicate IDs', () => {
  const data = initialLibrary().data;
  const parse = () => readLibrary(JSON.stringify(data));
  assert.deepEqual(parse(), librarySchema.parse(data));
  const [first, last] = data.patterns;
  last!.steps = Array(64).fill({value:0,durationMs:100});
  assert.equal(parse().patterns[1]!.steps.length,64);
  last!.steps.push(last!.steps[0]!);
  assert.throws(parse);
  last!.steps.pop();
  assert.throws(() => readLibrary(JSON.stringify({...data, extra:true})));
  assert.throws(() => readLibrary(JSON.stringify({...data, patterns:[]})));
  assert.throws(() => readLibrary(JSON.stringify({...data, patterns:[first,first]})));
  data.patterns = [first!];
  assert.deepEqual(parse(),data);
  data.preferences.defaultIntensity = 101;
  assert.throws(parse);
  assert.throws(()=>readLibrary('{'));
});

test('copy names remain distinct and valid when the original uses the full name limit', () => {
  const data = initialLibrary().data;
  const source = '响'.repeat(44) + '🎵🎵';
  const first = copyName(source, data.patterns);
  data.patterns[0]!.name = first;
  const second = copyName(source, data.patterns);
  assert.equal(first, '响'.repeat(44) + ' 副本');
  assert.ok(second.endsWith(' 副本 2') && second.length <= 48);
  assert.equal(patternLimit, limits.patterns);
  data.patterns[1]!.name = second;
  assert.deepEqual(readLibrary(JSON.stringify(data)), librarySchema.parse(data));
});
