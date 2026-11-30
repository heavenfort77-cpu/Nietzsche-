// Session 60 (F71): every probe's pages wait up to 180 s to load, the same cap the probes already give "the game is ready".
// Playwright's own default is 30 s; on a software-GL runner the second and later pages opened in one browser sometimes spend about
// 80 s between the last script arriving and the page's first request (probe run 208), and the probe then died on page.goto before
// reaching what it checks. No probe judges load time; the real-GPU job does (gpu_night1.mjs).
// Use: require('./probe_nav.cjs')(browser) right after the browser is launched.
module.exports = (browser) => {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (opts) => { const ctx = await open(opts); ctx.setDefaultNavigationTimeout(180000); return ctx; };
  const page = browser.newPage.bind(browser);
  browser.newPage = async (opts) => { const pg = await page(opts); pg.setDefaultNavigationTimeout(180000); return pg; };
  return browser;
};
