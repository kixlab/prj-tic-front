import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = './.verify-shots-phase0';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 1400 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror @ ' + page.url() + ': ' + e.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console @ ' + page.url() + ': ' + msg.text()); });

const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); console.log('saved', name); };
const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")] | .//a[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  throw new Error('not found: ' + text);
};

// 1) 보호자 인터뷰로 새 케이스 생성
await page.goto('http://localhost:3000/guardian-interview', { waitUntil: 'networkidle0' });
await page.type('input[placeholder="예: 김*진"]', 'Phase0테스트');
await clickByText('다음: 증상 영상 업로드');
await new Promise(r => setTimeout(r, 400));
await clickByText('다음: AI 분석 결과 확인');
await new Promise(r => setTimeout(r, 600));
await clickByText('다음: 틱 후보별 결과 확인');
await new Promise(r => setTimeout(r, 400));
await clickByText('다음: 전체 동의 여부 및 의견');
await new Promise(r => setTimeout(r, 400));
await clickByText('검토 결과 제출');
await new Promise(r => setTimeout(r, 400));
const caseId = page.url().match(/cases\/([^/]+)\//)[1];
console.log('createdCaseId:', caseId);

// 2) /clinician-interview 목록 -> 상세보기 -> /clinician-interview/cases/:caseId
await page.goto('http://localhost:3000/clinician-interview', { waitUntil: 'networkidle0' });
await shot('01-clinician-interview-list');
await clickByText('상세 보기');
await new Promise(r => setTimeout(r, 500));
console.log('after detail click:', page.url());
if (!page.url().includes(`/clinician-interview/cases/${caseId}`)) throw new Error('detail route mismatch: ' + page.url());
await shot('02-clinician-interview-detail');

// 3) "임상의 평가 시작" -> /cases/:caseId/phase0
await clickByText('임상의 평가 시작');
await new Promise(r => setTimeout(r, 500));
console.log('after start click:', page.url());
if (!page.url().endsWith(`/cases/${caseId}/phase0`)) throw new Error('phase0 route mismatch: ' + page.url());
await shot('03-phase0');

// 4) Phase0 "다음 단계" -> Phase1
await clickByText('다음 단계');
await new Promise(r => setTimeout(r, 500));
console.log('after next click:', page.url());
if (!page.url().endsWith(`/cases/${caseId}/phase1`)) throw new Error('phase1 route mismatch: ' + page.url());
await shot('04-phase1');

// 5) Phase1 작성 후 저장 -> Phase2
await page.type('textarea[placeholder^="영상에서 관찰된"]', '초기 판단 근거 테스트 입력');
await clickByText('초기 판단 저장 및 2단계 이동');
await new Promise(r => setTimeout(r, 600));
console.log('after phase1 save:', page.url());
if (!page.url().endsWith(`/cases/${caseId}/phase2`)) throw new Error('phase2 route mismatch: ' + page.url());
await shot('05-after-phase1-save');

// 6) 환자 대시보드에서 "현재 단계로 이동" / "진단 분석 화면 진입" 버튼이 phase0가 아닌 올바른 phase로 이동하는지 확인
await page.goto(`http://localhost:3000/cases/${caseId}`, { waitUntil: 'networkidle0' });
await shot('06-patient-dashboard-after-phase1');

// 7) 보호자 제출 정보가 없는 일반 케이스의 phase0 접근 예외 처리 확인
await page.goto('http://localhost:3000/cases', { waitUntil: 'networkidle0' });
const generalCaseHref = await page.$eval('a[href^="/cases/C-"]', (a) => a.getAttribute('href'));
const generalCaseId = generalCaseHref.split('/')[2];
await page.goto(`http://localhost:3000/cases/${generalCaseId}/phase0`, { waitUntil: 'networkidle0' });
await shot('07-phase0-no-submission');
const hasExceptionMsg = await page.evaluate(() => document.body.innerText.includes('일반 케이스'));
console.log('general-case exception message shown:', hasExceptionMsg);
if (!hasExceptionMsg) throw new Error('phase0 exception message not shown for general case');

console.log('ERRORS', JSON.stringify(errors, null, 2));
await browser.close();
