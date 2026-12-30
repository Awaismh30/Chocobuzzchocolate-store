// Builds the React + Tailwind source in src/ into public/app.js and public/app.css.
// Run after changing anything in src/:  npm install  then  npm run build:site
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const esbuild=require('esbuild'), {compile}=require('tailwindcss');

await esbuild.build({entryPoints:['src/main.jsx'],bundle:true,minify:true,format:'esm',target:'es2020',jsx:'automatic',
  outfile:'public/app.js',external:['https://*'],define:{'process.env.NODE_ENV':'"production"'},
  nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean),legalComments:'none'});

const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(path.join(dir,f.name)):[path.join(dir,f.name)]);
const classes=new Set(files('src').filter(f=>f.endsWith('.jsx')||f.endsWith('.js')).flatMap(f=>readFileSync(f,'utf8').split(/[\s"'`{}]+/)));
const sheet=id=>require.resolve(id==='tailwindcss'?'tailwindcss/index.css':id);
const tw=await compile(readFileSync('src/styles.css','utf8'),{base:'.',loadStylesheet:async(id,base)=>({path:sheet(id),base,content:readFileSync(sheet(id),'utf8')})});
const css=tw.build([...classes]);
writeFileSync('public/app.css',(await esbuild.transform(css,{loader:'css',minify:true})).code);

const pages={index:['home','Choco Buzz | Homemade chocolates from Akola','Handmade dry fruit and Nutella chocolate bites, gift packs and gift boxes. Made fresh in Akola.'],
  about:['about','About Choco Buzz','Purely homemade chocolates, made in small batches in Akola.'],
  contact:['contact','Contact Choco Buzz','Call, WhatsApp or message Choco Buzz.'],
  checkout:['checkout','Checkout | Choco Buzz','Delivery details and payment.'],
  'order-success':['success','Your order | Choco Buzz','Your order summary.'],
  privacy:['privacy','Privacy policy | Choco Buzz','How Choco Buzz uses your information.'],
  admin:['admin','Admin | Choco Buzz','Shop management.']};
const v=Date.now().toString(36);  // so browsers fetch the new files after an update
for(const [file,[page,title,about]] of Object.entries(pages))writeFileSync(`public/${file}.html`,`<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${about}">${['checkout','order-success','admin'].includes(file)?'<meta name="robots" content="noindex">':''}
<link rel="icon" href="/logo.webp">
<script>try{if(localStorage.getItem('cb_mode')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css?v=${v}">
</head>
<body data-page="${page}">
<div id="root"><noscript>Please turn on JavaScript to shop at Choco Buzz, or message us on WhatsApp: +91 8446304470.</noscript></div>
<script type="module" src="/app.js?v=${v}"></script>
</body>
</html>
`);
console.log('Built public/app.js, public/app.css and',Object.keys(pages).length,'pages.');
