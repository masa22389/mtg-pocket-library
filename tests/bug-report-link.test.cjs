// 「不具合を報告」 fills the form with app and device facts only, never the user's cards or decks.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const start=code.indexOf('const BUG_REPORT_FORM'),source=code.slice(start,code.indexOf('function showView(',start));
const link={href:''};
const c={URLSearchParams,APP_VERSION:'v999',$:()=>link,state:{collection:[{name:'SECRETCARD'}],decks:[{name:'SECRETDECK'}]},
  window:{innerWidth:412,innerHeight:915,matchMedia:()=>({matches:true})},navigator:{userAgent:'UA/1 (Android)'}};
vm.createContext(c);vm.runInContext(source,c);
const info=()=>new URL(link.href).searchParams.get('entry.1034315406');
(async()=>{
  vm.runInContext('viewBeforeSettings="decks"',c);
  await c.updateBugReportLink();
  assert.match(info(),/^バージョン：v999\n直前の画面：デッキ\n開き方：インストールしたアプリ\n/);
  assert.match(info(),/ブラウザー：UA\/1 \(Android\)$/);assert.doesNotMatch(info(),/機種|SECRET/);
  assert.equal(new URL(link.href).host,'docs.google.com');
  c.navigator.userAgentData={getHighEntropyValues:async()=>({model:'Pixel 9',platform:'Android',platformVersion:'16'})};
  await c.updateBugReportLink();assert.match(info(),/機種：Pixel 9\nOS：Android 16\n/);
  c.navigator.userAgentData={getHighEntropyValues:async()=>{throw Error('denied');}};
  await c.updateBugReportLink();assert.match(info(),/バージョン：v999/,'the link still works without device details');
  // Before the script runs, the link already opens the same form.
  assert.ok(html.includes(`id="bugReportLink" class="bug-report-link" href="${vm.runInContext('BUG_REPORT_FORM',c)}"`));
})().catch(error=>{console.error(error);process.exitCode=1;});
