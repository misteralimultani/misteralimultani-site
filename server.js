const express=require('express'),Database=require('better-sqlite3'),multer=require('multer'),session=require('express-session'),bcrypt=require('bcryptjs'),helmet=require('helmet'),rate=require('express-rate-limit'),path=require('path'),fs=require('fs'),crypto=require('crypto');
const SITE=process.env.SITE_URL||'https://misteralimultani.com.pk',PORT=process.env.PORT||3000;
const DATA=process.env.DATA_DIR||path.join(__dirname,'data'),UP=path.join(DATA,'uploads');
if(!process.env.ADMIN_PASSWORD||process.env.ADMIN_PASSWORD.length<10){console.error('Set ADMIN_PASSWORD (at least 10 characters).');process.exit(1)}
const HASH=bcrypt.hashSync(process.env.ADMIN_PASSWORD,10),USER=process.env.ADMIN_USER||'admin';
fs.mkdirSync(UP,{recursive:true});
const db=new Database(path.join(DATA,'site.db'));
const T={services:['name','description','price','image'],social:['platform','account','url'],portfolio:['title','image'],team:['name','role','photo'],products:['name','description','price','image','link'],testimonials:['name','text'],announcements:['text'],orders:['name','whatsapp','service','details','image','created'],messages:['name','contact','message','created']};
const PUBLIC=['services','social','portfolio','team','products','testimonials','announcements'];
db.exec('CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT)');
for(const[t,c]of Object.entries(T))db.exec(`CREATE TABLE IF NOT EXISTS ${t}(id INTEGER PRIMARY KEY,${c.map(x=>x+' TEXT').join(',')})`);
const S=db.prepare('INSERT OR IGNORE INTO settings VALUES(?,?)');
Object.entries({tagline:'Official Social Media & Content Creator',about:'Edit this text in the Admin Dashboard.',whatsapp:'923245576186',email:'',accent:'#c9a24b',ga_id:'',seo_title:'MISTER ALI MULTANI | Official Social Media & Content Creator',seo_desc:'Official website of MISTER ALI MULTANI: content creator, graphic designing and digital services by TEAM MISTER ALI MULTANI.',logo:'',profile:'',banner:''}).forEach(([k,v])=>S.run(k,v));
if(!db.prepare('SELECT COUNT(*) n FROM services').get().n){const i=db.prepare('INSERT INTO services(name,description,price,image) VALUES(?,?,?,?)');
[['Professional Logo Designing','$5'],['YouTube Thumbnail Designing','$5'],['Business Card Designing'],['Visiting Card Designing'],['Social Media Post Designing'],['Posters and Banners'],['Cover Photo Designing'],['Brand Identity Designing'],['Custom Graphic Designing'],['Other Creative Digital Services']].forEach(r=>i.run(r[0],'',r[1]||'',''))}
if(!db.prepare('SELECT COUNT(*) n FROM social').get().n){const i=db.prepare('INSERT INTO social(platform,account,url) VALUES(?,?,?)');['TikTok','Facebook','Instagram','YouTube'].forEach(p=>i.run(p,'',''))}
const app=express();app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","'unsafe-inline'","https://www.googletagmanager.com"],styleSrc:["'self'","'unsafe-inline'","https://fonts.googleapis.com"],fontSrc:["https://fonts.gstatic.com"],imgSrc:["'self'","data:","https://www.google-analytics.com"],connectSrc:["'self'","https://www.google-analytics.com"]}}}));
app.use(express.json({limit:'100kb'}));
app.use(session({secret:process.env.SESSION_SECRET||crypto.randomBytes(32).toString('hex'),resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:864e5}}));
const EXT={'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp'};
const up=multer({storage:multer.diskStorage({destination:UP,filename:(q,f,cb)=>cb(null,crypto.randomBytes(16).toString('hex')+EXT[f.mimetype])}),limits:{fileSize:3e6,files:1},fileFilter:(q,f,cb)=>cb(null,!!EXT[f.mimetype])});
const clean=(v,n=500)=>String(v==null?'':v).trim().slice(0,n);
const lim=rate({windowMs:36e5,max:20});
// Visitor Counter - MISTER ALI MULTAN
db.exec('CREATE TABLE IF NOT EXISTS visitors(count INTEGER)');
if(!db.prepare('SELECT COUNT(*) n FROM visitors').get().n){db.prepare('INSERT INTO visitors VALUES(0)').run()}
app.get('/api/visit',(q,r)=>{db.prepare('UPDATE visitors SET count=count+1').run();r.json({count:db.prepare('SELECT count FROM visitors').get().count})});
app.get('/api/visitors',(q,r)=>{r.json({count:db.prepare('SELECT count FROM visitors').get().count})});
app.get('/api/site',(q,r)=>{const o={settings:Object.fromEntries(db.prepare('SELECT * FROM settings').all().map(x=>[x.key,x.value]))};PUBLIC.forEach(t=>o[t]=db.prepare(`SELECT * FROM ${t} ORDER BY id`).all());r.json(o)});
app.post('/api/order',lim,up.single('image'),(q,r)=>{const b=q.body;if(b.website)return r.json({ok:true});
const n=clean(b.name,100),w=clean(b.whatsapp,20).replace(/[^\d+]/g,''),s=clean(b.service,120),d=clean(b.details,2000);
if(!n||w.length<10||!s||!d)return r.status(400).json({error:'Please fill in all required fields correctly.'});
db.prepare('INSERT INTO orders(name,whatsapp,service,details,image,created) VALUES(?,?,?,?,?,?)').run(n,w,s,d,q.file?'/uploads/'+q.file.filename:'',new Date().toISOString());r.json({ok:true})});
app.post('/api/message',lim,(q,r)=>{const b=q.body;if(b.website)return r.json({ok:true});
const n=clean(b.name,100),c=clean(b.contact,150),m=clean(b.message,2000);
if(!n||!c||!m)return r.status(400).json({error:'Please fill in all fields.'});
db.prepare('INSERT INTO messages(name,contact,message,created) VALUES(?,?,?,?)').run(n,c,m,new Date().toISOString());r.json({ok:true})});
const auth=(q,r,n)=>q.session.admin?n():r.status(401).json({error:'Login required'});
const chk=(q,r,n)=>T[q.params.t]?n():r.status(404).json({error:'Not found'});
app.post('/admin/login',rate({windowMs:9e5,max:10}),(q,r)=>{const{user,password}=q.body||{};
if(user===USER&&bcrypt.compareSync(String(password||''),HASH))q.session.regenerate(()=>{q.session.admin=true;r.json({ok:true})});else r.status(401).json({error:'Wrong username or password.'})});
app.post('/admin/logout',(q,r)=>q.session.destroy(()=>r.json({ok:true})));
app.get('/admin/me',auth,(q,r)=>r.json({ok:true}))
app.get('/admin/settings',auth,(q,r)=>r.json(Object.fromEntries(db.prepare('SELECT * FROM settings').all().map(x=>[x.key,x.value]))));
app.put('/admin/settings',auth,(q,r)=>{const u=db.prepare('UPDATE settings SET value=? WHERE key=?');for(const k of Object.keys(q.body||{}))u.run(clean(q.body[k],4000),k);r.json({ok:true})});
app.post('/admin/upload',auth,up.single('file'),(q,r)=>q.file?r.json({path:'/uploads/'+q.file.filename}):r.status(400).json({error:'Use a JPG, PNG or WebP image under 3 MB.'}));
app.get('/admin/data/:t',auth,chk,(q,r)=>r.json(db.prepare(`SELECT * FROM ${q.params.t} ORDER BY id DESC`).all()));
app.post('/admin/data/:t',auth,chk,(q,r)=>{const c=T[q.params.t];const i=db.prepare(`INSERT INTO ${q.params.t}(${c}) VALUES(${c.map(()=>'?')})`).run(...c.map(x=>clean(q.body[x],2000)));r.json({id:i.lastInsertRowid})});
app.put('/admin/data/:t/:id',auth,chk,(q,r)=>{const c=T[q.params.t];db.prepare(`UPDATE ${q.params.t} SET ${c.map(x=>x+'=?')} WHERE id=?`).run(...c.map(x=>clean(q.body[x],2000)),q.params.id);r.json({ok:true})});
app.delete('/admin/data/:t/:id',auth,chk,(q,r)=>{db.prepare(`DELETE FROM ${q.params.t} WHERE id=?`).run(q.params.id);r.json({ok:true})});
app.get('/admin',(q,r)=>r.sendFile(path.join(__dirname,'views','admin.html')));
app.get('/robots.txt',(q,r)=>r.type('text').send(`User-agent: *\nDisallow: /admin\nSitemap: ${SITE}/sitemap.xml\n`));
app.get('/sitemap.xml',(q,r)=>r.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url></urlset>`));
app.use('/uploads',express.static(UP,{setHeaders:r=>r.setHeader('X-Content-Type-Options','nosniff')}));
app.use(express.static(path.join(__dirname,'public')));
app.use((e,q,r,n)=>r.status(400).json({error:e.code==='LIMIT_FILE_SIZE'?'Image must be under 3 MB.':'Something went wrong. Please try again.'}));
app.listen(PORT,()=>console.log('Running on port '+PORT));
