import puppeteer from 'puppeteer-core';
import fs from 'fs';

const OUT = './.verify-shots-guardian-merge';
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 2400 });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror @ ' + page.url() + ': ' + e.message));
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('console @ ' + page.url() + ': ' + msg.text()); });

const shot = async (name) => { await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true }); console.log('saved', name); };
const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")] | .//a[contains(., "${text}")]`);
  if (el) { await el.click(); return true; }
  throw new Error('not found: ' + text);
};
const textContains = async (text) => (await page.evaluate(() => document.body.innerText)).includes(text);

// 1) Step1: 기본값이 미리 채워진 채로 아무것도 입력하지 않고 바로 다음 단계 진행
await page.goto('http://localhost:3000/guardian-interview', { waitUntil: 'networkidle0' });
const childNameValue = await page.$eval('input[placeholder="예: 김*진"]', (el) => el.value);
console.log('childName default value:', childNameValue);
if (!childNameValue) throw new Error('Step1 기본값이 비어있음');
await shot('01-info-defaults');
await clickByText('다음: 증상 영상 업로드');
await new Promise((r) => setTimeout(r, 400));
console.log('after step1 submit:', page.url());
if (!page.url().includes('/upload')) throw new Error('Step1 -> Step2 이동 실패: ' + page.url());
const caseId = page.url().match(/cases\/([^/]+)\//)[1];
console.log('createdCaseId:', caseId);

// 2) Step2: 업로드 버튼 클릭 -> Step3(병합된 AI 분석/후보 검토)
await shot('02-upload');
await clickByText('다음: AI 분석 결과 및 틱 후보 확인');
await new Promise((r) => setTimeout(r, 800));
console.log('after step2:', page.url());
if (!page.url().includes('/candidates')) throw new Error('Step2 -> Step3 이동 실패: ' + page.url());

// 3) Step3: 시연용 안내문구 제거 확인 + 각 Tic point 별 영상/AI결과/검토 영역 확인
await new Promise((r) => setTimeout(r, 1000));
await shot('03-candidates-merged');
const noticeText = '현재 표시되는 AI 탐지 결과는 시스템의 분석 기능을';
const hasNotice = await textContains(noticeText);
console.log('demo notice present on guardian candidates page (should be false):', hasNotice);
if (hasNotice) throw new Error('보호자 인터뷰 화면에 시연용 안내 문구가 남아있음');

const tp1 = await textContains('Tic Point 1 — 0:02');
const tp2 = await textContains('Tic Point 2 — 0:04');
console.log('Tic Point 1 shown:', tp1, '/ Tic Point 2 shown:', tp2);
if (!tp1 || !tp2) throw new Error('두 틱 후보 블록이 모두 표시되지 않음');

const videoPlayerCount = await page.$$eval('[id^="yt-player-"]', (els) => els.length);
console.log('per-candidate VideoPlayer instance count:', videoPlayerCount);
if (videoPlayerCount < 2) throw new Error('후보별 영상 플레이어가 2개 미만: ' + videoPlayerCount);

// 각 후보를 독립적으로 다르게 설정: 1번은 '확정'(기본), 2번은 '수정'+메모
const textareas = await page.$$('textarea');
await textareas[1].click();
await textareas[1].type('두번째 후보는 실제로는 더 약하게 나타났어요.');
await new Promise((r) => setTimeout(r, 300));
await shot('04-candidates-filled');

await clickByText('다음: 전체 동의 여부 및 의견');
await new Promise((r) => setTimeout(r, 500));
console.log('after step3:', page.url());
if (!page.url().includes('/agreement')) throw new Error('Step3 -> Step4 이동 실패: ' + page.url());

// 4) Step4: 전체 후보 요약 + 동의 여부 + 의견 -> 제출
await shot('05-agreement-summary');
const summaryHasNote = await textContains('두번째 후보는 실제로는 더 약하게 나타났어요.');
console.log('agreement page shows point-specific note:', summaryHasNote);
if (!summaryHasNote) throw new Error('최종 검토 화면에 후보별 메모가 표시되지 않음');

await page.type('textarea', '전체적으로 동의합니다. 참고 부탁드려요.');
await clickByText('검토 결과 제출');
await new Promise((r) => setTimeout(r, 500));
console.log('after submit:', page.url());
await shot('06-complete');

// 5) 의료진 인터뷰 화면에서 동일 정보 확인
await page.goto('http://localhost:3000/clinician-interview', { waitUntil: 'networkidle0' });
await clickByText('상세 보기');
await new Promise((r) => setTimeout(r, 500));
console.log('clinician detail url:', page.url());
await shot('07-clinician-detail');
const clinicianHasPoint2 = await textContains('TIC Point 0:04');
console.log('clinician view shows TIC Point 0:04 evidence:', clinicianHasPoint2);

console.log('ERRORS', JSON.stringify(errors, null, 2));
await browser.close();
