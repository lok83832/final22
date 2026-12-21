// Сборка без внешних зависимостей. URL заполняет Netlify.
const fs = require('node:fs');
const origin = process.env.SITE_URL || process.env.URL;
if (!origin || new URL(origin).protocol !== 'https:') throw Error('Укажите SITE_URL с https');
const base = new URL(origin).origin + '/';
const page = fs.readFileSync('index.html','utf8').replace('<!-- publication -->',
  '<link rel="canonical" href="'+base+'">\n  <meta property="og:url" content="'+base+'">\n  <meta property="og:image" content="'+base+'01-photos/images/linen-preview.jpg">');
for(const path of ['images','thanks','fonts'])fs.mkdirSync('dist/'+path,{recursive:true});
for(const path of ['vendor','images/thumbs','projects.js','script.js','style.css','settings.js','phone.js','mark.svg','wordmark.svg','fonts','thanks','01-photos/images'])
  fs.cpSync(path,'dist/'+path,{recursive:true});
fs.writeFileSync('dist/index.html',page);
fs.writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
fs.writeFileSync('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+base+'</loc></url></urlset>');
