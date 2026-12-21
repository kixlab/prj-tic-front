import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = './.verify-shots-flow2';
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

// 1) 보호자 인터뷰로 새 케이스 생성 (guardianSubmission 있는 케이스 필요)
await page.goto('http://localhost:3000/guardian-interview', { waitUntil: 'networkidle0' });
await page.type('input[placeholder="예: 김*진"]', 'Flow2테스트');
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

// 2) /clinician-interview 목록에서 상세보기 클릭 -> /cases/:caseId (환자 대시보드)
await page.goto('http://localhost:3000/clinician-interview', { waitUntil: 'networkidle0' });
await shot('01-clinician-interview-list');
await clickByText('상세 보기');
await new Promise(r => setTimeout(r, 500));
console.log('after detail click:', page.url());
await shot('02-patient-dashboard');

// 3) "현재 단계로 이동" 클릭 -> 보호자 제출 정보 확인 화면
await clickByText('현재 단계로 이동');
await new Promise(r => setTimeout(r, 500));
console.log('after current-step click:', page.url());
await shot('03-guardian-review-summary');

// 4) "Phase 1 진행하기" 클릭 -> 기존 Phase1
await clickByText('진행하기');
await new Promise(r => setTimeout(r, 500));
console.log('after phase button click:', page.url());
await shot('04-phase1');

console.log('ERRORS', JSON.stringify(errors, null, 2));
await browser.close();
