// Local integration smoke test. Requires Playwright and installed Chrome.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',json:'application/json',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
(async()=>{
 const server=http.createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  try{
   let data=await fs.readFile(file);
   if(file.endsWith('index.html')&&!file.includes('tracker'))data=data.toString().replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/aframevr[^"]+/,'/build/aframe.min.js');
   res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'application/octet-stream');res.end(data);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://localhost:'+server.address().port;
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']});
 try{
  const page=await browser.newPage({permissions:['camera'],viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  await page.getByRole('button',{name:'Body tracking',exact:true}).click();
  await page.waitForURL(/body=1/);
  await page.locator('iframe[title="Body tracking preview"]').waitFor({timeout:60000});
  const tracker=page.frameLocator('iframe[title="Body tracking preview"]');
  await tracker.getByRole('button',{name:'Start camera',exact:true}).click();
  await tracker.locator('#status').filter({hasText:'Full'}).waitFor({timeout:60000});
  for(const mode of ['camera','both','cartoon'])await tracker.locator('#view').selectOption(mode);
  await page.getByRole('button',{name:'Hide preview',exact:true}).click();
  await page.getByRole('button',{name:'Show preview',exact:true}).click();
  await tracker.getByRole('button',{name:'Stop camera',exact:true}).click();
  await page.waitForFunction(()=>['leftHand','rightHand'].every(id=>!document.getElementById(id).object3D.visible));
  const child=page.frames().find(f=>f.url().includes('/tracker/index.html'));
  const send=pose=>child.evaluate(pose=>parent.postMessage({type:'apollo-pose',pose,aspect:4/3,sentAt:Date.now()},location.origin),pose);
  const pose=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));
  pose[11].x=.4;pose[12].x=.6;pose[15].x=.25;pose[16].x=.75;
  await send(pose);
  await page.waitForFunction(()=>['leftHand','rightHand'].every(id=>document.getElementById(id).object3D.visible));
  const before=await page.evaluate(()=>document.getElementById('leftHand').object3D.position.x);
  pose[15].x=.15;await send(pose);
  await page.waitForFunction(x=>document.getElementById('leftHand').object3D.position.x>x,before);
  // Warm up continuous tracking, then sample a downward wrist stroke.
  for(let i=0;i<6;i++){await new Promise(r=>setTimeout(r,33));await send(pose);}
  const priorY=await page.evaluate(()=>document.getElementById('leftHand').object3D.position.y);
  await new Promise(r=>setTimeout(r,33));pose[15].y+=.12;await send(pose);
  await page.waitForFunction(y=>document.getElementById('leftHand').object3D.position.y<y,priorY);
  const motion=await page.evaluate(()=>{
    const b=document.getElementById('leftHand').components.blade;
    b.updateVelocity(16);const speed=b.strokeSpeed;
    for(let i=0;i<8;i++)b.updateVelocity(8);
    return {speed,after:b.strokeSpeed,down:b.strokeDirectionVector.y};
  });
  assert.ok(motion.speed>=1,'Downward camera stroke must have measurable speed');
  assert.equal(motion.after,motion.speed,'Extra render frames must not erase camera velocity');
  assert.ok(motion.down<-.95,'Downward wrist must remain a down cut');
  const edge=await page.evaluate(()=>{
    const box=new THREE.Box3(new THREE.Vector3(-.5,-.5,-.5),new THREE.Vector3(.5,.5,.5)).expandByScalar(.02);
    const vertices=[new THREE.Vector3(-.1,.6,0),new THREE.Vector3(.1,.6,0),new THREE.Vector3(0,.4,0)];
    return {visible:box.intersectsTriangle(new THREE.Triangle(...vertices)),legacy:box.intersectsTriangle(new THREE.Triangle(...vertices.map(v=>v.clone().multiplyScalar(1.75))))};
  });
  assert.equal(edge.visible,true,'A downward sweep across the visible top must intersect');
  assert.equal(edge.legacy,false,'Old scaling must reproduce the delayed edge contact');
  console.log('Top-edge regression:',edge);
  await new Promise(r=>setTimeout(r,33));await send(pose);
  await page.waitForFunction(()=>{const b=document.getElementById('leftHand').components.blade;b.updateVelocity(16);return b.strokeSpeed===0;});
  await send(null);
  await page.waitForFunction(()=>['leftHand','rightHand'].every(id=>!document.getElementById(id).object3D.visible));
  await page.getByRole('button',{name:'Off',exact:true}).click();
  await page.getByRole('button',{name:'Body tracking',exact:true}).waitFor();
  assert.equal(await page.locator('iframe[title="Body tracking preview"]').count(),0);
  // Song APIs can fail offline; tracker/integration exceptions must not.
  assert.deepEqual(errors.filter(e=>!e.includes('Failed to fetch')),[]);
  console.log('Passed: optional mode, Full model camera, three preview modes, hide/show, wrist moves game hand, lost pose clears hands, Off restores normal mode');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
