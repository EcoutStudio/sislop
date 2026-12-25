// Atualiza a versão do cache offline do afinador. Rode depois de alterar public/afinador.
import {createHash} from 'node:crypto';import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../public/afinador/',import.meta.url),sw=readFileSync(new URL('sw.js',root),'utf8');
const hash=createHash('sha256');for(const [,file] of sw.match(/FILES=\[(.*?)\]/)[1].matchAll(/'(.*?)'/g))hash.update(readFileSync(new URL(file==='./'?'index.html':file,root)));
writeFileSync(new URL('sw.js',root),sw.replace(/VERSION='.*?'/,`VERSION='sistom-${hash.digest('hex').slice(0,10)}'`));
