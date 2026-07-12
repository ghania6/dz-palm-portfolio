import puppeteer from 'puppeteer';

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 900 });

// Navigate to homepage with login trigger
await page.goto('http://localhost:3099/?login=required', { waitUntil: 'networkidle0', timeout: 15000 });
await new Promise(r => setTimeout(r, 3000));

// Screenshot the homepage to see what we're working with
await page.screenshot({ path: 'screenshot-debug-home.png', fullPage: false });
console.log('Debug home screenshot saved');

// Look for the modal / input
const html = await page.content();
const hasInput = await page.$('input');
console.log('Has input:', !!hasInput);

if (hasInput) {
  // Type access code
  await hasInput.click();
  await page.keyboard.type('TEST-1234', { delay: 50 });
  await new Promise(r => setTimeout(r, 500));
  
  // Find and click the submit/enter button
  const buttons = await page.$$('button');
  for (const btn of buttons) {
    const text = await page.evaluate(el => el.textContent?.trim(), btn);
    console.log('Button found:', text);
    if (text && (text.includes('ENTER') || text.includes('ACCESS') || text.includes('→'))) {
      await btn.click();
      console.log('Clicked:', text);
      break;
    }
  }
  
  await new Promise(r => setTimeout(r, 4000));
  console.log('After login URL:', page.url());
}

// Navigate to portal
await page.goto('http://localhost:3099/portal', { waitUntil: 'networkidle0', timeout: 15000 });
await new Promise(r => setTimeout(r, 3000));
console.log('Portal URL:', page.url());

// Take screenshot of meetings tab
await page.screenshot({ path: 'screenshot-meetings-tab.png', fullPage: true });
console.log('Meetings tab screenshot saved');

await browser.close();
