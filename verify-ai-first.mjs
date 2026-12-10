import puppeteer from 'puppeteer-core';
import fs from 'fs';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://localhost:3001';
const OUT = '/tmp/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1600 });

const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });

const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log('saved', name);
};

// 1. AI-first Step1
await page.goto(`${BASE}/interview/cases/C-77821/ai-first/step1`, { waitUntil: 'networkidle0' });
await page.waitForSelector('text/AI 분석 결과 전체에 동의하십니까', { timeout: 10000 }).catch(() => {});
await shot('01-aifirst-step1-initial');

const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  return false;
};

// 전체 동의여부 버튼은 "AI 분석 결과 전체에 동의하십니까?" 카드 안으로 범위를 좁혀 클릭
const clickOverall = async (text) => {
  const [el] = await page.$$(`xpath/.//h3[contains(., "AI 분석 결과 전체에 동의하십니까")]/following-sibling::div[1]//button[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  throw new Error('overall button not found: ' + text);
};

await clickOverall('부분 동의');
await new Promise(r => setTimeout(r, 300));
await shot('02-aifirst-step1-partial');

await clickOverall('불일치/오탐');
await new Promise(r => setTimeout(r, 300));
await shot('03-aifirst-step1-reject-modal');

await page.type('textarea[placeholder="거부 사유를 입력하세요. (필수)"]', '테스트 거부 사유입니다.');
await clickByText('거부 확인');
await new Promise(r => setTimeout(r, 300));
await shot('04-aifirst-step1-disagree');

await clickOverall('동의');
await new Promise(r => setTimeout(r, 300));
await shot('05-aifirst-step1-agree');

await clickByText('2단계');
await new Promise(r => setTimeout(r, 500));
await shot('06-aifirst-step2');
console.log('CURRENT URL after next:', page.url());

// 2. Clinician-first Phase1/2/3 for C-77823
await page.goto(`${BASE}/interview/cases/C-77823/clinician-first/step1`, { waitUntil: 'networkidle0' });
await shot('07-clinicianfirst-step1');

await page.goto(`${BASE}/interview/cases/C-77823/clinician-first/step2`, { waitUntil: 'networkidle0' });
await shot('08-clinicianfirst-step2');

await page.goto(`${BASE}/interview/cases/C-77823/clinician-first/step3`, { waitUntil: 'networkidle0' });
await shot('09-clinicianfirst-step3');

console.log('ERRORS:', JSON.stringify(errors, null, 2));

await browser.close();
