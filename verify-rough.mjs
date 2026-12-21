import puppeteer from 'puppeteer-core';
import fs from 'fs';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://localhost:3000';
const OUT = '/tmp/shots-rough';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1600 });

const errors = [];
page.on('pageerror', (e) => errors.push('pageerror @ ' + page.url() + ': ' + e.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console @ ' + page.url() + ': ' + msg.text()); });

const shot = async (name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log('saved', name);
};

const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  throw new Error('button not found: ' + text);
};

// 0. 대시보드 / 사이드바
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await shot('00-dashboard');

// 1. 보호자 인터뷰 플로우 (7단계)
await page.goto(`${BASE}/guardian-interview`, { waitUntil: 'networkidle0' });
await page.type('input[placeholder="예: 김*진"]', 'Puppeteer테스트');
await page.type('input[placeholder="예: 7세"]', '8세');
await clickByText('있음');
await page.type('input[placeholder="예: 약 3개월째 지속"]', '2개월');
await page.type('input[placeholder="예: 눈 깜빡임, 어깨 들썩임 등"]', '눈 깜빡임');
await shot('01-guardian-info');
await clickByText('다음: 증상 영상 업로드');
await new Promise((r) => setTimeout(r, 500));
await shot('02-guardian-upload');
console.log('URL after info submit:', page.url());

await clickByText('다음: AI 분석 결과 확인');
await new Promise((r) => setTimeout(r, 800));
await shot('03-guardian-ai-result');
console.log('URL after upload:', page.url());

await clickByText('다음: 틱 후보별 결과 확인');
await new Promise((r) => setTimeout(r, 500));
await shot('04-guardian-candidates');
console.log('URL after result:', page.url());

await clickByText('다음: 전체 동의 여부 및 의견');
await new Promise((r) => setTimeout(r, 500));
await shot('05-guardian-agreement');
console.log('URL after candidates:', page.url());

await clickByText('검토 결과 제출');
await new Promise((r) => setTimeout(r, 500));
await shot('06-guardian-complete');
console.log('URL after agreement:', page.url());

const caseIdMatch = page.url().match(/cases\/([^/]+)\//) || (await page.evaluate(() => location.href)).match(/cases\/([^/]+)\//);
console.log('createdCaseUrl:', page.url());

// 2. 의료진 인터뷰 (목록 + 요약)
await page.goto(`${BASE}/clinician-interview`, { waitUntil: 'networkidle0' });
await shot('07-clinician-interview-list');

const [firstCaseLink] = await page.$$('a[href^="/clinician-interview/cases/"]');
if (firstCaseLink) {
  await firstCaseLink.click();
  await new Promise((r) => setTimeout(r, 800));
  await shot('08-clinician-interview-summary');
  console.log('summary URL:', page.url());

  await clickByText('기존 임상의 평가 화면으로 이동');
  await new Promise((r) => setTimeout(r, 500));
  await shot('09-patient-dashboard-from-summary');
  console.log('after move to clinician screen:', page.url());
}

// 3. 기존 /cases 플로우 - 틱 세부유형 다중선택 + 시연 안내문 확인
await page.goto(`${BASE}/cases/C-77823/phase1`, { waitUntil: 'networkidle0' });
await shot('10-phase1-initial');
await clickByText('행동 틱');
await clickByText('복합 틱');
await shot('11-phase1-multiselect');
await clickByText('초기 판단 저장 및 2단계 이동');
await new Promise((r) => setTimeout(r, 500));
await shot('12-phase2-review');
console.log('phase2 URL:', page.url());

// 4. interview 플로우 (디자인만 변경, 기능 유지됨을 스크린샷으로 확인)
await page.goto(`${BASE}/interview/cases/C-77821/ai-first/step1`, { waitUntil: 'networkidle0' });
await shot('13-interview-aifirst-step1');

console.log('ERRORS:', JSON.stringify(errors, null, 2));

await browser.close();
