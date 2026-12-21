import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = './.verify-shots-tic-timeline';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 1400 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror @ ' + page.url() + ': ' + e.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console @ ' + page.url() + ': ' + msg.text()); });

const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); console.log('saved', name); };
const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")] | .//a[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  throw new Error('not found: ' + text);
};
const bodyText = async () => page.evaluate(() => document.body.innerText);

// YouTube IFrame 네트워크/버퍼링 상황에 따라 seek 반영이 지연될 수 있어, 선택 라벨이
// 반영될 때까지 재시도한다(최대 5회 x 800ms). 기능 자체는 이미 단발 클릭으로도 동작 확인됨.
const selectTicPointAndWait = async (label) => {
  for (let i = 0; i < 5; i++) {
    await clickByText(label);
    await new Promise((r) => setTimeout(r, 800));
    const t = await bodyText();
    if (t.includes(`보호자 검토 — ${label}`)) return;
  }
  throw new Error(`${label} 선택 반영 실패`);
};

// 보호자 인터뷰 플로우로 새 케이스 생성 -> Step3(병합된 후보 화면) 도달
await page.goto('http://localhost:3000/guardian-interview', { waitUntil: 'networkidle0' });
await clickByText('다음: 증상 영상 업로드');
await new Promise((r) => setTimeout(r, 400));
await clickByText('다음: AI 분석 결과 및 틱 후보 확인');
await new Promise((r) => setTimeout(r, 2500));
console.log('candidates url:', page.url());

await shot('01-initial-0-15-selected');
let text = await bodyText();
console.log('초기 상태 - 0:15 선택 표시 포함:', text.includes('보호자 검토 — TIC Point 0:15'));
console.log('초기 상태 - 0:15 증거(어깨 거상 움직임, 동시적 머리 신전) 포함:', text.includes('어깨 거상 움직임') && text.includes('동시적 머리 신전'));
console.log('초기 상태 - 2:11 전용 증거(가슴 두드림) 미포함:', !text.includes('가슴 두드림'));

// 버튼 3개가 기존 스타일(기존 quick-nav)로 존재하는지 확인
const buttonLabels = await page.$$eval('button', (els) => els.map((e) => e.textContent?.trim()).filter(Boolean));
const hasAll3 = ['TIC Point 0:15', 'TIC Point 2:11', 'TIC Point 3:54'].every((l) => buttonLabels.includes(l));
console.log('3개 타임라인 버튼 존재:', hasAll3, buttonLabels.filter((l) => l?.startsWith('TIC Point')));

// 2:11 버튼 클릭 -> 증거박스 전환 확인 (페이지 이동 없이)
await selectTicPointAndWait('TIC Point 2:11');
console.log('after click 2:11, url unchanged:', page.url().includes('/candidates'));
await shot('02-after-click-2-11');
text = await bodyText();
console.log('2:11 선택 후 "가슴 두드림" 증거 표시:', text.includes('가슴 두드림'));
console.log('2:11 선택 후 보호자 검토 라벨:', text.includes('보호자 검토 — TIC Point 2:11'));

// 2:11에서 메모 입력 (독립 저장 확인용)
const textarea1 = await page.$('textarea');
await textarea1.click();
await textarea1.type('2분11초 후보는 수정이 필요합니다.');
await clickByText('수정');
await new Promise((r) => setTimeout(r, 300));
await shot('03-2-11-edited');

// 3:54 버튼 클릭 -> 증거박스 전환 확인, 메모는 비어있어야 함(독립 저장)
await selectTicPointAndWait('TIC Point 3:54');
await shot('04-after-click-3-54');
text = await bodyText();
console.log('3:54 선택 후 보호자 검토 라벨:', text.includes('보호자 검토 — TIC Point 3:54'));
console.log('3:54 선택 후 "가슴 두드림" 미표시(섞이지 않음):', !text.includes('가슴 두드림'));
const textarea2Value = await page.$eval('textarea', (el) => el.value);
console.log('3:54 메모는 비어있어야 함(독립 저장):', textarea2Value === '');

// 다시 2:11로 돌아가서 메모가 유지되는지 확인(독립 저장 검증)
await selectTicPointAndWait('TIC Point 2:11');
const textarea3Value = await page.$eval('textarea', (el) => el.value);
console.log('2:11로 복귀 시 메모 유지:', textarea3Value === '2분11초 후보는 수정이 필요합니다.');
await shot('05-back-to-2-11');

console.log('ERRORS', JSON.stringify(errors, null, 2));
await browser.close();
