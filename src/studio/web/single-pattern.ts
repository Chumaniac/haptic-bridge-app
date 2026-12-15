import { validatedPeriod } from './android-waveform.ts';

// The browser works on one pattern. Reject other libraries before replacing any edits.
export function readSinglePattern(text: string) {
  const data = JSON.parse(text);
  if (data?.version !== 1 || !Array.isArray(data.patterns) || data.patterns.length !== 1) {
    throw Error('请选择只含一个模式的 v1 模式库。多模式库请在 Mac 版打开。');
  }
  const pattern = data.patterns[0];
  const name = pattern?.name;
  if (typeof name !== 'string' || !name.trim() || name.length > 48 || /[\u0000-\u001f\u007f]/u.test(name)) {
    throw Error('模式名称无效，请检查文件。');
  }
  const {id, steps, cycles} = pattern;
  if (typeof id !== 'string' || !/^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id)) {
    throw Error('模式编号无效，请从原编辑器重新导出。');
  }
  if (!Array.isArray(steps) || steps.some(step => !step || typeof step !== 'object')) {
    throw Error('模式步骤无效。');
  }
  validatedPeriod(steps, cycles);
  const {defaultIntensity, defaultDurationMs} = data.preferences ?? {};
  validatedPeriod([{value:defaultIntensity, durationMs:defaultDurationMs}], 1);
  return {name:name.trim(), id, steps, cycles, preferences:{defaultIntensity,defaultDurationMs}};
}
