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

import { readSinglePattern } from '../src/studio/web/single-pattern.ts';
import { initialLibrary } from '../src/studio/schema.ts';

test('web import preserves one mode and refuses to truncate or accept invalid data', () => {
  const data = initialLibrary().data;
  assert.throws(() => readSinglePattern(JSON.stringify(data)));
  const item = data.patterns[0]!;
  data.patterns = [item];
  const parse = () => readSinglePattern(JSON.stringify(data));
  assert.deepEqual(parse(), {...item,preferences:data.preferences});
  item.steps = Array(64).fill({value:0,durationMs:100});
  assert.equal(parse().steps.length,64);
  item.steps.push(item.steps[0]!);
  assert.throws(parse);
  item.steps = [{value:100,durationMs:100}];
  data.preferences.defaultIntensity = 101;
  assert.throws(parse);
  assert.throws(()=>readSinglePattern('{'));
});
