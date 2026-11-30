const { chromium, devices } = require('playwright');
// Browser smoke test (desktop + iPhone 13). Requires Playwright and a local server:
//   python3 -m http.server 8080   then   node tests/ui.e2e.cjs [screenshotDir]
const OUT = process.argv[2] || '.';
const URL = process.env.APP_URL || 'http://localhost:8080/index.html';
const results = [];
const check = (name, cond, extra='') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };

(async () => {
  const browser = await chromium.launch();
  for (const [label, ctxOpts] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['mobile', devices['iPhone 13']]]) {
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    const txt = async (sel) => (await page.textContent(sel)).trim();

    // Story 1: SHS 100x100x5 cold default
    check(`${label}: SHS 100x100x5 cold = 14.41 kg/m`, await txt('#wKgM') === '14.41', await txt('#wKgM'));
    check(`${label}: piece 6 m total`, await txt('#wTotal') === '86.46', await txt('#wTotal'));
    const info = await txt('#radiusInfo');
    check(`${label}: radius source shown`, info.includes('EN 10219-2') && info.includes('Standard'), '');
    check(`${label}: Ro default 10`, await page.inputValue('#Ro') === '10');
    const details = await txt('#wDetails');
    check(`${label}: result lists Ro/Ri/source`, details.includes('Ro = 10.00 mm') && details.includes('Ri = 5.00 mm') && details.includes('Radius source'));
    if (label === 'desktop') await page.screenshot({ path: `${OUT}/${label}-weight.png`, fullPage: true });

    // hot finished
    await page.selectOption('#process', 'hot');
    check(`${label}: hot-finished = 14.70`, await txt('#wKgM') === '14.70', await txt('#wKgM'));
    await page.selectOption('#process', 'cold');

    // manual radius override
    await page.fill('#Ro', '12');
    check(`${label}: manual Ro recalculates`, await txt('#wKgM') !== '14.41', await txt('#wKgM'));
    check(`${label}: badge User-defined`, (await txt('#radiusInfo')).includes('User-defined'));
    check(`${label}: Ri locked = Ro − T`, await page.inputValue('#Ri') === '7');
    await page.click('#resetR');
    check(`${label}: reset restores 14.41`, await txt('#wKgM') === '14.41');

    // CHS
    await page.click('#typeSeg button[data-type="CHS"]');
    await page.fill('#D', '168.3'); await page.fill('#T', '6.3');
    check(`${label}: CHS 168.3x6.3 = 25.17`, await txt('#wKgM') === '25.17', await txt('#wKgM'));
    check(`${label}: radius card hidden for CHS`, await page.isHidden('#radiusCard'));

    // RHS + qty
    await page.click('#typeSeg button[data-type="RHS"]');
    await page.fill('#B', '150'); await page.fill('#H', '100'); await page.fill('#T', '8');
    await page.fill('#qty', '10');
    check(`${label}: RHS 150x100x8 Ro=20 (2.5T)`, await page.inputValue('#Ro') === '20');
    const rhs = await txt('#wKgM');
    // A = 2*8*(250-16) - (4-pi)(400-144) = 3744 - 219.75 = 3524.25 -> 27.665
    check(`${label}: RHS 150x100x8 = 27.67`, rhs === '27.67', rhs);
    check(`${label}: total for 10 pcs`, await txt('#wTotal') === '1,659.92', await txt('#wTotal'));
    if (label === 'mobile') await page.screenshot({ path: `${OUT}/${label}-weight.png`, fullPage: true });

    // invalid input
    await page.fill('#T', '80');
    check(`${label}: invalid thickness error`, (await txt('#secErrors')).includes('too large'));
    await page.fill('#T', '8');

    // Story 2: convert
    await page.click('.tab[data-tab="convert"]');
    await page.fill('#cvLen', '120');
    const w = await txt('#cvMain');
    check(`${label}: 120 m RHS -> weight`, w === '3,319.84', w);
    await page.click('#cvSeg button[data-mode="w2l"]');
    await page.fill('#cvW', '1000');
    const l = await txt('#cvMain');
    check(`${label}: 1000 kg -> length`, l === '36.146', l);
    check(`${label}: pieces shown`, (await txt('#cvDetails')).includes('Full pieces'));
    // unit change
    await page.click('details.units summary');
    await page.selectOption('#wUnit', 't');
    check(`${label}: weight unit t converts input`, await page.inputValue('#cvW') === '1', await page.inputValue('#cvW'));
    check(`${label}: length unchanged after unit change`, await txt('#cvMain') === '36.146');
    await page.selectOption('#lenUnit', 'ft');
    check(`${label}: length in ft`, await txt('#cvMain') === '118.590', await txt('#cvMain'));
    if (label === 'mobile') await page.screenshot({ path: `${OUT}/${label}-convert.png`, fullPage: true });
    await page.selectOption('#lenUnit', 'm'); await page.selectOption('#wUnit', 'kg');

    // Story 3: crane
    await page.click('.tab[data-tab="crane"]');
    await page.fill('#crLoad', '2000'); await page.fill('#crRadius', '6');
    check(`${label}: crane no chart -> NOT AVAILABLE`, (await txt('#crResult')).includes('RESULT NOT AVAILABLE'));
    check(`${label}: no approval wording`, !(await txt('#crResult')).toLowerCase().includes('within'));
    if (label === 'mobile') await page.screenshot({ path: `${OUT}/${label}-crane-na.png`, fullPage: true });

    // form validation: missing source/confirm rejected
    await page.click('#crAdd');
    await page.fill('#cfMan', 'TEST'); await page.fill('#cfModel', 'FIXTURE'); await page.fill('#cfConfig', 'test cfg');
    await page.fill('#cfRows', '3,10\n5,6\n8,3');
    await page.click('#crForm button[type="submit"]');
    check(`${label}: chart rejected without source+confirm`, (await txt('#cfErrors')).includes('Source'));
    await page.fill('#cfSource', 'e2e fixture (not real)');
    await page.check('#cfConfirm');
    await page.click('#crForm button[type="submit"]');
    check(`${label}: chart saved`, await page.isHidden('#crForm'));
    // radius 6 -> next larger 8 -> 3 t ; load 2000 -> 66.7%
    let cr = await txt('#crResult');
    check(`${label}: conservative chart radius 8`, cr.includes('Within entered chart capacity') && cr.includes('8.00 m') && cr.includes('66.7'), cr.slice(0,120));
    await page.fill('#crRig', '1500');
    cr = await txt('#crResult');
    check(`${label}: overload`, cr.includes('OVERLOAD – DO NOT LIFT'));
    if (label === 'desktop') await page.screenshot({ path: `${OUT}/${label}-crane-overload.png`, fullPage: true });
    await page.fill('#crRadius', '9');
    check(`${label}: beyond chart -> NA`, (await txt('#crResult')).includes('RESULT NOT AVAILABLE'));

    // method tab
    await page.click('.tab[data-tab="method"]');
    check(`${label}: method tab visible`, await page.isVisible('#tab-method'));

    // horizontal overflow on mobile
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    check(`${label}: no horizontal page scroll`, !overflow);
    check(`${label}: no JS errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter(r=>r.startsWith('PASS')).length}/${results.length} passed`);
})();
