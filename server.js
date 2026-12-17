const express=require('express'), cors=require('cors'), fs=require('fs'), path=require('path');
const bcrypt=require('bcryptjs'), jwt=require('jsonwebtoken');
const app=express(), PORT=process.env.PORT||3000, SECRET=process.env.JWT_SECRET||'change-this-demo-secret';
app.use(cors()); app.use(express.json({limit:'1mb'})); app.use(express.static(path.join(__dirname,'public')));
const DB=path.join(__dirname,'data.json');
const initial={users:[],products:[
{id:1,name:'Wireless Headphones',description:'Comfortable over-ear audio for everyday listening.',price:2499,emoji:'🎧',stock:12},
{id:2,name:'Smart Watch',description:'A clean everyday watch with activity features.',price:3999,emoji:'⌚',stock:8},
{id:3,name:'Laptop Backpack',description:'Padded backpack for work and study.',price:1499,emoji:'🎒',stock:20},
{id:4,name:'Desk Lamp',description:'Adjustable LED lamp for your workspace.',price:899,emoji:'💡',stock:15}],orders:[]};
function read(){if(!fs.existsSync(DB))fs.writeFileSync(DB,JSON.stringify(initial,null,2));return JSON.parse(fs.readFileSync(DB))}
function save(d){fs.writeFileSync(DB,JSON.stringify(d,null,2))}
function auth(req,res,next){try{const t=(req.headers.authorization||'').replace('Bearer ','');req.user=jwt.verify(t,SECRET);next()}catch(e){res.status(401).json({error:'Please sign in first.'})}}
app.get('/api/products',(req,res)=>res.json(read().products));
app.post('/api/register',async(req,res)=>{const {name,email,password}=req.body;if(!name||!email||!password||password.length<6)return res.status(400).json({error:'Enter name, email and a password of at least 6 characters.'});let d=read();if(d.users.some(u=>u.email===email.toLowerCase()))return res.status(409).json({error:'Email already registered.'});const user={id:Date.now(),name,email:email.toLowerCase(),password:await bcrypt.hash(password,10)};d.users.push(user);save(d);res.json({token:jwt.sign({id:user.id,name:user.name},SECRET),name:user.name})});
app.post('/api/login',async(req,res)=>{const {email,password}=req.body;const u=read().users.find(x=>x.email===String(email||'').toLowerCase());if(!u||!await bcrypt.compare(password||'',u.password))return res.status(401).json({error:'Invalid email or password.'});res.json({token:jwt.sign({id:u.id,name:u.name},SECRET),name:u.name})});
app.post('/api/orders',auth,(req,res)=>{const {items,address}=req.body;if(!Array.isArray(items)||!items.length||!address)return res.status(400).json({error:'Cart and delivery address are required.'});let d=read(),total=0,lines=[];for(const item of items){const p=d.products.find(x=>x.id===Number(item.id)),qty=Math.max(1,Math.min(20,Number(item.qty)||1));if(!p||p.stock<qty)return res.status(400).json({error:'A product is unavailable or has insufficient stock.'});p.stock-=qty;total+=p.price*qty;lines.push({id:p.id,name:p.name,price:p.price,qty})}const order={id:'ORD-'+Date.now(),userId:req.user.id,items:lines,address,total,status:'Received',createdAt:new Date().toISOString()};d.orders.push(order);save(d);res.json(order)});
app.get('/api/orders',auth,(req,res)=>res.json(read().orders.filter(o=>o.userId===req.user.id)));
app.get('/api/health',(req,res)=>res.json({ok:true}));app.listen(PORT,()=>console.log(`E-commerce app: http://localhost:${PORT}`));
