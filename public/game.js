import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();
const menu = document.querySelector("#menu");
const hud = document.querySelector("#hud");
const statusEl = document.querySelector("#status");
const nameInput = document.querySelector("#name");
const codeInput = document.querySelector("#roomCode");
const toast = document.querySelector("#toast");

let scene, camera, renderer, me, roomCode;
let yaw = 0, pitch = 0, keys = {}, remotes = new Map();
let joined = false, lastSend = 0;
let moveTouch = {x:0,z:0};

function say(message) { statusEl.textContent = message; }
function notify(message) {
  toast.textContent = message; toast.style.display = "block";
  setTimeout(() => toast.style.display = "none", 1800);
}
function makeWorld() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x91a9bd);
  scene.fog = new THREE.Fog(0x91a9bd, 25, 65);
  camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .1, 100);
  camera.position.set(0, 1.65, 5);
  renderer = new THREE.WebGLRenderer({antialias:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  document.body.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x53616d, 2));
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(8,15,6); scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.MeshStandardMaterial({color:0x65735f}));
  floor.rotation.x = -Math.PI/2; floor.position.y = -.05; scene.add(floor);
  const grid = new THREE.GridHelper(60,60,0x52604e,0x52604e);
  grid.position.y = -.03; scene.add(grid);

  const mat = new THREE.MeshStandardMaterial({color:0x858b91});
  for(let i=0;i<14;i++){
    const h = 1.5 + Math.random()*3;
    const box = new THREE.Mesh(new THREE.BoxGeometry(2,h,2), mat);
    box.position.set((Math.random()-.5)*38,h/2,(Math.random()-.5)*38);
    scene.add(box);
  }
  me = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.35,.8,4,8), new THREE.MeshStandardMaterial({color:0x2778c7}));
  body.position.y=.85; me.add(body); scene.add(me);
  window.addEventListener("resize", resize);
  animate();
}
function resize(){
  if(!camera||!renderer)return;
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight);
}
function addRemote(p){
  if(p.id===socket.id)return;
  let obj=remotes.get(p.id);
  if(!obj){
    obj=new THREE.Group();
    const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(.35,.8,4,8),new THREE.MeshStandardMaterial({color:0xd58b32}));
    mesh.position.y=.85; obj.add(mesh); scene.add(obj); remotes.set(p.id,obj);
  }
  obj.position.set(p.x,0,p.z); obj.rotation.y=p.yaw||0;
}
function removeRemote(id){const o=remotes.get(id);if(o){scene.remove(o);remotes.delete(id)}}
function enterGame(result){
  roomCode=result.code; joined=true;
  menu.style.display="none"; hud.hidden=false;
  document.querySelector("#codeLabel").textContent=roomCode;
  if(!scene)makeWorld();
  result.players.forEach(addRemote);
  updateCount(result.players.length);
}
function updateCount(n){document.querySelector("#playerCount").textContent=`${n}/4 jogadores`}

document.querySelector("#create").onclick=()=>{
  say("Criando sala...");
  socket.emit("create-room",{name:nameInput.value},r=>r.ok?enterGame(r):say(r.error));
};
document.querySelector("#join").onclick=()=>{
  say("Procurando sala...");
  socket.emit("join-room",{name:nameInput.value,code:codeInput.value},r=>r.ok?enterGame(r):say(r.error));
};
document.querySelector("#copy").onclick=async()=>{
  try{await navigator.clipboard.writeText(roomCode);notify("Código copiado!")}
  catch{notify("Código da sala: "+roomCode)}
};
socket.on("player-joined",addRemote);
socket.on("player-moved",p=>{const o=remotes.get(p.id);if(o){o.position.set(p.x,0,p.z);o.rotation.y=p.yaw}});
socket.on("player-left",removeRemote);
socket.on("room-update",players=>{players.forEach(addRemote);updateCount(players.length)});

document.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);
document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
rendererPointerSetup();
function rendererPointerSetup(){
  document.addEventListener("click",()=>{
    if(joined && matchMedia("(pointer:fine)").matches) document.body.requestPointerLock?.();
  });
  document.addEventListener("mousemove",e=>{
    if(document.pointerLockElement===document.body){yaw-=e.movementX*.0025;pitch-=e.movementY*.002;pitch=Math.max(-1.2,Math.min(1.2,pitch));}
  });
}
document.querySelector("#lookLeft").ontouchstart=()=>keys.lookLeft=true;
document.querySelector("#lookLeft").ontouchend=()=>keys.lookLeft=false;
document.querySelector("#lookRight").ontouchstart=()=>keys.lookRight=true;
document.querySelector("#lookRight").ontouchend=()=>keys.lookRight=false;
const stick=document.querySelector("#stick");
stick.addEventListener("touchmove",e=>{
  const r=stick.getBoundingClientRect(),t=e.touches[0];
  moveTouch.x=Math.max(-1,Math.min(1,(t.clientX-(r.left+r.width/2))/(r.width/2)));
  moveTouch.z=Math.max(-1,Math.min(1,(t.clientY-(r.top+r.height/2))/(r.height/2)));
},{passive:true});
stick.addEventListener("touchend",()=>moveTouch={x:0,z:0});

function animate(){
  requestAnimationFrame(animate);
  if(joined){
    if(keys.lookLeft)yaw+=.035;if(keys.lookRight)yaw-=.035;
    let forward=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-moveTouch.z;
    let side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+moveTouch.x;
    const speed=.11, sin=Math.sin(yaw), cos=Math.cos(yaw);
    me.position.x+=(side*cos+forward*sin)*speed;
    me.position.z+=(-side*sin+forward*cos)*speed;
    me.position.x=Math.max(-25,Math.min(25,me.position.x));
    me.position.z=Math.max(-25,Math.min(25,me.position.z));
    camera.position.set(me.position.x,1.65,me.position.z);
    camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0);
    const now=performance.now();
    if(now-lastSend>50){
      socket.emit("player-move",{x:me.position.x,z:me.position.z,yaw});lastSend=now;
    }
  }
  renderer?.render(scene,camera);
}