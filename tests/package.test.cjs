const {test}=require('node:test'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
test('the offline edition embeds all scripts, fonts and art',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'waves-test-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const out=path.join(dir,'game.html');
  execFileSync(process.execPath,[path.resolve(__dirname,'../tools/pack.cjs'),out]);
  const html=fs.readFileSync(out,'utf8');
  assert.doesNotMatch(html,/<script src=|<link rel=|<img[^>]*src="(?!data:)|url\(['"]?(?:vendor|https?:)/i);
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,11);
  for(const match of scripts)new vm.Script(match[1]);
  const files=Array.from(html.matchAll(/data:(?:font\/woff2|image\/webp);base64,([A-Za-z0-9+/=]+)/g),m=>Buffer.from(m[1],'base64'));
  assert.equal(files.length,5);
  for(const file of ['vendor/barlow.woff2','vendor/space.woff2','assets/nest.webp','assets/sea.webp','assets/logo.webp']){
    const data=fs.readFileSync(path.join(__dirname,'..',file));
    assert.ok(files.some(buf=>buf.equals(data)));
  }
  assert.match(html,/The MIT License/);
  assert.equal((html.match(/data-license=/g)||[]).length,3);
});
