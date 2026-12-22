// Bundle the offline review copy with stock Node.js. No network or build dependencies.
const fs = require('node:fs'),path = require('node:path');
const target = path.resolve(process.argv[2] || 'Dude-Make-Waves.html');
const root = path.resolve(__dirname,'..');
const read = (src,format='utf8')=>fs.readFileSync(path.join(root,src),format);
const url = (src,type)=>'data:'+type+';base64,'+read(src,'base64');
const html=read('index.html')
 .replace(/<script src="([^"]+)"><\/script>/g,(tag,file)=>'<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>')
 .replace(/url\('(vendor\/[^']+\.woff2)'\)/g,(_,src)=>"url('"+url(src,'font/woff2')+"')")
 .replace(/src="(assets\/[^"]+\.webp)"/g,(_,src)=>'src="'+url(src,'image/webp')+'"')
 .replace('</body>',()=>['LICENSE-three.txt','Barlow-Condensed-OFL.txt','Space-Grotesk-OFL.txt'].map(f=>'<script type="text/plain" data-license="'+f+'">\n'+read('vendor/'+f)+'\n</script>').join('\n')+'\n</body>');
fs.writeFileSync(target,html);
console.log(target,fs.statSync(target).size,'bytes');
