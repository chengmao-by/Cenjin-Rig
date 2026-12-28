(async()=>{
const stream=new Blob([Uint8Array.from(atob(packed),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'));
const MODEL=await new Response(stream).json();
'use strict';
const $=s=>document.getElementById(s),cv=$('screen1'),g=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true}),M=MODEL;
const unpack=(s,T=Int16Array)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const F=unpack(M.f,Uint16Array),head=unpack(M.head),layers=M.layers.map(([idx,d])=>({idx,d:unpack(d)})),frames=M.frames.map(f=>unpack(f[0])),N=frames[0].length+head.length,P=new Float32Array(N),norm=new Float32Array(N),hot=new Float32Array(N/3);
for(const frame of frames){
 const bytes=new Uint8Array(frame.buffer.slice(0));
 for(let j=0;j<frame.length;j++)frame[j]=bytes[j]+256*bytes[j+frame.length];
}
for(let i=1;i<frames.length;i++){
 for(let j=0;j<frames[i].length;j++)frames[i][j]+=frames[i-1][j];
}
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s}
const pg=g.createProgram();
g.attachShader(pg,shader(g.VERTEX_SHADER,`attribute vec3 p,n;attribute float heat;uniform vec3 center,right,up,eye;uniform vec2 scale;varying vec3 normal;varying float mask;
void main(){vec3 a=p-center;gl_Position=vec4(dot(a,right)*scale.x,dot(a,up)*scale.y,-dot(a,eye)*.35,1.);normal=vec3(dot(n,right),dot(n,up),dot(n,eye));mask=heat;}`));
g.attachShader(pg,shader(g.FRAGMENT_SHADER,`precision highp float;varying vec3 normal;varying float mask;
void main(){vec3 n=normalize(normal);if(n.z<0.)n=-n;float l=max(0.,dot(n,normalize(vec3(-.45,.79,.5))));float rim=pow(1.-abs(n.z),3.);vec3 c=vec3(.29,.34,.39)+vec3(.57,.56,.53)*l+vec3(.12,.18,.19)*rim+vec3(.09)*n.z;c=mix(c,mix(vec3(.3,.97,.82),vec3(1.,.45,.17),min(1.,mask)),min(1.,mask*5.));gl_FragColor=vec4(c,1.);}`));
g.linkProgram(pg);g.useProgram(pg);g.enable(g.DEPTH_TEST);
function attr(name,size){let loc=g.getAttribLocation(pg,name),b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,size,g.FLOAT,false,0,0);return a=>{g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,a,g.DYNAMIC_DRAW)}}
let pos=attr('p',3),normal=attr('n',3),color=attr('heat',1);
g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,F,g.STATIC_DRAW);
const btn=["bic","lat"];let back=true,mode=0,wide=false,yaw=Math.PI,pitch=0,zoom=1,heat=false,playing=false,dir=1,bar=$('bar');
const uniform=(n,v)=>g.uniform3fv(g.getUniformLocation(pg,n),v);
function draw(){
let w=Math.floor(cv.clientWidth*Math.min(1.6,devicePixelRatio)/2),h=Math.floor(cv.clientHeight*Math.min(1.6,devicePixelRatio));if(cv.width!=2*w||cv.height!=h){cv.width=w*2;cv.height=h}
let r=+bar.value,z=31*mode+r,i=Math.floor(z),j=Math.ceil(z),t=z-i,L=M.frames[i][1].map((v,k)=>v*(1-t)+M.frames[j][1][k]*t);
let cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
uniform('right',[-sy,cy,0]);uniform('up',[-sp*cy,-sp*sy,cp]);uniform('eye',[cp*cy,cp*sy,sp]);
uniform('center',wide?[.18,0,1.16]:[.15,0,1.394]);
let width=(wide?Math.max(2.39,2.56*w/h):Math.max(.93,.81*w/h))/zoom;
g.uniform2f(g.getUniformLocation(pg,'scale'),2/width,2*w/h/width);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
for(let k=0;k<frames[i].length;k++)P[k]=(frames[i][k]*(1-t)+frames[j][k]*t)*.0001;
for(let k=0;k<head.length;k++)P[k+frames[i].length]=head[k]*.0001;
hot.fill(0);let peak=0;const base=P.slice();
for(let side=0;side<2;side++){
if(side){for(let l=0;l<2;l++){
 if(!$(btn[l]).classList.contains('on'))continue;
 const {idx,d}=layers[l],b=idx.length*3;
 for(let u=0;u<b;u++)P[idx[Math.floor(u/3)]*3+u%3]+=(d[i*b+u]*(1-t)+d[j*b+u]*t)*.00001*$('gain').value/100;
}
for(let v=0;v<frames[0].length;v+=3){let m=Math.hypot(P[v]-base[v],P[v+1]-base[v+1],P[v+2]-base[v+2]);peak=Math.max(peak,m);if(heat)hot[v/3]=m/.045}}
norm.fill(0);
for(let k=0;k<F.length;k+=3){let a=F[k]*3,b=F[k+1]*3,c=F[k+2]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],u=P[c]-P[a],v=P[c+1]-P[a+1],l=P[c+2]-P[a+2],X=y*l-z*v,Y=z*u-x*l,Z=x*v-y*u;
for(let j=k;j<k+3;j++){let b=F[j]*3;norm[b]+=X;norm[b+1]+=Y;norm[b+2]+=Z}}
pos(P);normal(norm);color(hot);g.viewport(side*w,0,w,h);g.drawElements(g.TRIANGLES,F.length,g.UNSIGNED_SHORT,0)}
$('values').textContent=mode===1?'前后伸 '+Math.round(-100+r*200/30):'抬臂 '+Math.round(25+(mode===0?130:125)*r/30);
$('info').textContent='峰值位移约 '+(peak*1000).toFixed(1)+' mm'+(heat?'　青 → 橙　0–45 mm':'');
for(let [name,on] of [['back',back],['wide',!back&&wide],['near',!back&&!wide],['heat',heat]])$(name).classList.toggle('on',on);
document.querySelectorAll('#modes button').forEach((b,i)=>b.classList.toggle('on',i===mode))}
function reset(){yaw=back?Math.PI:.04;pitch=0;zoom=1;draw()}
let raf=0;let pulse=0;function stop(){if(pulse){$('gain').value=100;$('pct').textContent='100%'}cancelAnimationFrame(pulse);pulse=0;$('mark').classList.remove('on');cancelAnimationFrame(raf);playing=false;$('play').textContent='往返播放'}
document.querySelectorAll('#modes button').forEach((b,i)=>b.onclick=()=>{stop();mode=i;back=true;wide=false;bar.value=i===2?14:0;reset();$('play').click()});
$('reset').onclick=reset;$('wide').onclick=()=>{back=false;wide=true;zoom=1;draw()};$('near').onclick=()=>{back=true;wide=false;yaw=Math.PI;zoom=1.26;draw()};$('front').onclick=()=>{back=false;yaw=pitch=0;draw()};$('angle').onclick=()=>{back=false;pitch=.08;yaw=2.36;draw()};$('heat').onclick=()=>{heat=!heat;draw()};
bar.oninput=()=>{stop();draw()};$('play').onclick=()=>{if(playing)return stop();stop();playing=true;dir=+bar.value>=30?-1:1;$('play').textContent='暂停';let last=performance.now();function tick(now){if(!playing)return;let r=+bar.value+dir*Math.min(80,now-last)*.008;last=now;if(r>=30||r<=0)dir*=-1;bar.value=r;draw();raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)};
cv.onpointerdown=e=>cv.setPointerCapture(e.pointerId);cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){yaw-=e.movementX*.009;pitch=Math.max(-1.55,Math.min(1.55,pitch+e.movementY*.009));draw()}};
cv.onwheel=e=>{e.preventDefault();zoom=Math.max(.5,Math.min(3,zoom*Math.exp(-e.deltaY*.001)));draw()};
$('back').onclick=()=>{back=true;wide=false;reset()};for(let id of btn)$(id).onclick=()=>{$(id).classList.toggle('on');draw()};$('gain').oninput=()=>{$('pct').textContent=$('gain').value+'%';draw()};$('all').onclick=()=>{for(let id of btn)$(id).classList.add('on');$('gain').value=100;$('gain').oninput()};bar.value=15;window.onresize=draw;draw();
$('mark').onclick=()=>{let was=$('mark').classList.contains('on');stop();$('all').click();if(was)return;mode=0;bar.value=15;back=true;wide=false;reset();$('mark').classList.add('on');let start=performance.now();function beat(t){$('gain').value=50+50*Math.cos((t-start)*.002);$('gain').oninput();pulse=requestAnimationFrame(beat)}pulse=requestAnimationFrame(beat)};
$('gain').onpointerdown=stop;$('all').addEventListener('click',stop);if(location.hash==='#heat')$('heat').click();else if(location.hash!=='#still')$('mark').click();

})().catch(error=>{document.querySelector('section').textContent='无法载入预览，请用新版 Chrome 或 Edge 打开，并启用 WebGL。';console.error(error)});
