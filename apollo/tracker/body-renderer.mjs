// Camera-space renderer: every view shares the same mirrored body coordinates.
const limbs=[[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,25],[25,27],[24,26],[26,28]];
export function drawBody(ctx,pose,width,height){
  if(!pose||![11,12].every(i=>pose[i]?.visibility>.5))return;
  const xy=p=>[(1-p.x)*width,p.y*height];
  const visible=i=>pose[i]?.visibility>.5;
  const unit=Math.hypot((pose[11].x-pose[12].x)*width,(pose[11].y-pose[12].y)*height);
  if(unit<3)return;
  const dot=(p,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(...xy(p),r,0,Math.PI*2);ctx.fill();};
  ctx.lineCap='round';ctx.lineJoin='round';
  if([11,12,23,24].every(visible)){
    ctx.fillStyle='#ffda53';ctx.beginPath();
    [11,12,24,23].forEach((i,n)=>n?ctx.lineTo(...xy(pose[i])):ctx.moveTo(...xy(pose[i])));ctx.closePath();ctx.fill();
  }
  for(const [a,b] of limbs){
    if(!visible(a)||!visible(b))continue;
    ctx.strokeStyle=a>=23?'#a18aff':a%2?'#ff81bd':'#66e6ff';ctx.lineWidth=unit*.23;
    ctx.beginPath();ctx.moveTo(...xy(pose[a]));ctx.lineTo(...xy(pose[b]));ctx.stroke();dot(pose[b],unit*.13,ctx.strokeStyle);
  }
  for(const i of [27,28])if(visible(i))dot(pose[i],unit*.19,'#fcfcff');
  if(visible(0)){
    dot(pose[0],unit*.44,'#a18aff');dot(pose[0],unit*.38,'#ffe0ac');
    const [x,y]=xy(pose[0]);ctx.fillStyle='#35214e';
    for(const offset of [-.12,.12]){ctx.beginPath();ctx.arc(x+unit*offset,y-unit*.06,unit*.045,0,7);ctx.fill();}
    ctx.strokeStyle='#b94a6c';ctx.lineWidth=Math.max(2,unit*.035);ctx.beginPath();ctx.arc(x,y+unit*.03,unit*.13,0,Math.PI);ctx.stroke();
  }
  for(const i of [15,16])if(visible(i)){dot(pose[i],unit*.21,'white');dot(pose[i],unit*.16,i===15?'#ff55ab':'#40dfff');}
}
