import { preset, maxDuration } from './preset.js';

import { androidWaveform } from './android-waveform.js';

// A script failure is said on the page instead of leaving controls that silently do nothing.
const showPageError = () => { document.querySelector('#page-error').hidden = false; };
window.addEventListener('error', showPageError);
window.addEventListener('unhandledrejection', showPageError);

const exportButton = document.querySelector('#export-android');
const list = document.querySelector('#steps');
const trace = document.querySelector('#trace');
const output = document.querySelector('output');
const androidPreview = document.querySelector('#android-preview');
const androidRows = document.querySelector('#android-steps');
const androidSummary = document.querySelector('#android-summary');
function field(parent, text, value, min, max) {
  const label = document.createElement('label');
  label.textContent = text;
  const input = document.createElement('input');
  Object.assign(input, { type:'number', required:true, value, min, max, step:1 });
  label.append(input); parent.append(label);
  return input;
}
const steps = preset.steps.map((step,index) => {
  const row = document.createElement('fieldset');
  const title = document.createElement('legend');
  title.textContent = '步骤 ' + (index+1); row.append(title); list.append(row);
  return { level: field(row,'强度（%）',step.value,0,100),
    time: field(row,'时长（ms）',step.durationMs,100,30000) };
});
const form = document.querySelector('form');
const cyclesInput = document.querySelector('#cycles');
let editorDirty=false;
const libraryButton = document.querySelector('#export-library');
function clear() {
  trace.removeAttribute('d');
  androidRows.replaceChildren();
  androidSummary.textContent = '请重新预览，查看当前参数。';
  exportButton.disabled = !form.checkValidity() || steps.reduce((sum,s)=>sum+s.time.valueAsNumber,0) * cyclesInput.valueAsNumber > maxDuration;
  libraryButton.disabled = exportButton.disabled;
  output.textContent = '参数已修改，请重新预览。';
}
function preview() {
  if (!form.reportValidity()) return null;
  const draft = steps.map(step => ({value:step.level.valueAsNumber,durationMs:step.time.valueAsNumber}));
  const cycles = cyclesInput.valueAsNumber;
  let params;
  try {
    params = androidWaveform(draft, cycles);
  } catch (error) {
    clear();
    output.textContent = error.message;
    return null;
  }
  const period = draft.reduce((sum,step)=>sum+step.durationMs,0);
  const total = period * cycles;
  let elapsed=0;
  const points = ['M0 120'];
  for(const step of draft) {
    elapsed += step.durationMs;
    points.push('V'+(120-step.value),'H'+(600*elapsed/period).toFixed(2));
  }
  trace.setAttribute('d',points.join(' '));
  output.textContent = '一次循环 '+period+' ms · 总时长 '+total+' ms';
  androidSummary.textContent = `${cycles} 次循环已展开为 ${params.timings.length} 步，${total} ms 后停止。强度 0 表示停顿。`;
  androidRows.replaceChildren(...draft.map((_,index)=>{
    const row = document.createElement('tr');
    for (const value of [index+1, params.timings[index], params.amplitudes[index]]) {
      const cell = document.createElement('td');
      cell.textContent=String(value);
      row.append(cell);
    }
    return row;
  }));
  return params;
}
exportButton.addEventListener('click', () => {
  const params = preview();
  if (!params) return;
  androidPreview.open = true;
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(params,null,2)], {type:'application/json'}));
    const link = document.createElement('a'); link.href=url; link.download='android-waveform.json'; link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);editorDirty=false;
  } catch (error) { output.textContent=error.message; }
});
form.addEventListener('input',()=>{editorDirty=true;clear();});
form.addEventListener('submit',event=>{event.preventDefault();preview()});
preview();

libraryButton.addEventListener('click', () => {
  if (!form.reportValidity()) return;
  try {
    const name=document.querySelector('#pattern-name').value.trim();
    if (!name || /[\u0000-\u001f\u007f]/u.test(name)) throw Error('请填写有效的模式名称。');
    const draft=steps.map(s=>({value:s.level.valueAsNumber,durationMs:s.time.valueAsNumber})),cycles=cyclesInput.valueAsNumber;
    androidWaveform(draft,cycles);
    const library={version:1,preferences:{defaultIntensity:20,defaultDurationMs:1000},patterns:[{id:newId(),name,cycles,steps:draft}]};
    const url=URL.createObjectURL(new Blob([JSON.stringify(library,null,2)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='haptic-studio-library.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);editorDirty=false;
    output.textContent='模式库文件已下载。';
  } catch (error) { output.textContent=error.message; }
});

const examples={
 wave:{name:'低强起伏',values:[0,10,20,0],durations:[1000,1000,1000,1000]},
 double:{name:'双击提醒',values:[25,0,16,0],durations:[200,200,200,600]},
 pulse:{name:'规律间歇',values:[18,0,18,0],durations:[600,600,600,600]},
};
const templateChoice=document.querySelector('#template-choice');
function describeTemplate(){const e=examples[templateChoice.value];if(!e)return;document.querySelector('#template-detail').textContent=`${e.name} · 最高 ${Math.max(...e.values)}% · 一次循环 ${e.durations.reduce((n,v)=>n+v,0)} ms`;}
templateChoice.addEventListener('change',describeTemplate);
document.querySelector('#template-load').addEventListener('click',()=>{
 const e=examples[templateChoice.value];if(!e)return;
 if(editorDirty&&!window.confirm('载入样例会替换当前的四步参数，继续吗？'))return;
 steps.forEach((s,i)=>{s.level.value=String(e.values[i]);s.time.value=String(e.durations[i]);});cyclesInput.value='1';document.querySelector('#pattern-name').value=e.name;editorDirty=true;clear();preview();document.querySelector('#steps input').focus();document.querySelector('#steps').scrollIntoView({block:'center'});
});
window.addEventListener('beforeunload',event=>{if(editorDirty){event.preventDefault();event.returnValue='';}});
describeTemplate();

// crypto.randomUUID exists only on HTTPS and localhost; a copy opened from another host still has to export.
function newId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

// Ctrl/⌘ + Enter previews, Ctrl/⌘ + S exports the library file, with Shift the Android parameters.
window.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 'enter' && !event.shiftKey) { event.preventDefault(); preview(); }
  else if (key === 's') { event.preventDefault(); (event.shiftKey ? exportButton : libraryButton).click(); }
});

// Appearance follows the system until the reader chooses; only that choice is stored.
const themeToggle = document.querySelector('#theme-toggle');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme = null;
try { const saved = localStorage.getItem('haptic.editor.theme'); if (saved === 'dark' || saved === 'light') chosenTheme = saved; } catch {}
function paintTheme() {
  const theme = chosenTheme || (darkQuery.matches ? 'dark' : 'light');
  if (chosenTheme) document.documentElement.dataset.theme = chosenTheme;
  themeToggle.dataset.shows = theme;
  themeToggle.setAttribute('aria-label', theme === 'dark' ? '切换到浅色外观' : '切换到深色外观');
}
themeToggle.addEventListener('click', () => {
  chosenTheme = themeToggle.dataset.shows === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('haptic.editor.theme', chosenTheme); } catch {}
  paintTheme();
});
darkQuery.addEventListener('change', paintTheme);
paintTheme();
