import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();

const check = async (url, label) => {
  await page.goto(url, { waitUntil: 'networkidle0' });
  const info = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('main [class*="rounded"]'));
    return els.slice(0, 5).map((el) => ({ class: el.className, radius: getComputedStyle(el).borderRadius }));
  });
  console.log(label, url, JSON.stringify(info));
};

await check('http://localhost:3000/clinician-interview', 'clinician-interview-list');
await check('http://localhost:3000/guardian-interview', 'guardian-interview-step1');
await check('http://localhost:3000/cases', 'cases-list (should stay rounded)');
await check('http://localhost:3000/', 'dashboard (should stay rounded)');

// 보호자 케이스를 하나 만들어 guardian-review 화면 라운딩 확인
const clickByText = async (text) => {
  const [el] = await page.$$(`xpath/.//button[contains(., "${text}")]`);
  await el.click();
};
await page.goto('http://localhost:3000/guardian-interview', { waitUntil: 'networkidle0' });
await page.type('input[placeholder="예: 김*진"]', '라운딩체크');
await clickByText('다음: 증상 영상 업로드');
await new Promise(r => setTimeout(r, 400));
const caseId = page.url().match(/cases\/([^/]+)\//)[1];
await check(`http://localhost:3000/cases/${caseId}/guardian-review`, 'guardian-review-summary (should stay rounded, but no AI data yet so just checks render)');

await browser.close();
