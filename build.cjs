// Сборка без внешних зависимостей. URL заполняет Netlify.
const fs = require('node:fs');
const origin = process.env.SITE_URL || process.env.URL;
if (!origin || new URL(origin).protocol !== 'https:') throw Error('Укажите SITE_URL с https');
const base = new URL(origin).origin + '/';
const previewImg = base + 'images/linen-preview.jpg';
const page = fs.readFileSync('index.html','utf8')
  .replace('<!-- publication -->',
    '<link rel="canonical" href="'+base+'">\n  <meta property="og:url" content="'+base+'">\n  <meta property="og:image" content="'+previewImg+'">\n  <meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">\n  <meta name="twitter:image" content="'+previewImg+'">')
  .replace('"@type":"HomeAndConstructionBusiness",',
    '"@type":"HomeAndConstructionBusiness","url":'+JSON.stringify(base)+',"image":'+JSON.stringify(previewImg)+',');
for(const path of ['images','thanks','fonts'])fs.mkdirSync('dist/'+path,{recursive:true});
for(const path of ['vendor','images/thumbs','projects.js','script.js','style.css','settings.js','phone.js','mark.svg','favicon.ico','apple-touch-icon.png','wordmark.svg','fonts','thanks','images/linen-preview.jpg','images/hero-natural.webp','images/about-cutout.webp','images/projects','images/services'])
  fs.cpSync(path,'dist/'+path,{recursive:true});
fs.writeFileSync('dist/index.html',page);
fs.writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n');
fs.writeFileSync('dist/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+base+'</loc></url></urlset>');
