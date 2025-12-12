// Importamos Three.js desde CDN como módulo
import * as THREE from "https://unpkg.com/three@0.161.0/build/three.module.js";

// ============================
// CONFIGURACIÓN BÁSICA
// ============================

// Contenedor
const container = document.getElementById("scene-container");

// Escena
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // Cielo azul

// Cámara
const camera = new THREE.PerspectiveCamera(
  60,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);
camera.position.set(0, 25, 35);
camera.lookAt(0, 0, 0);

// Render
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Ajustar al redimensionar
window.addEventListener("resize", () => {
  const width = container.clientWidth;
  const height = container.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
});

// ============================
// LUCES Y SOL
// ============================

// Luz ambiental suave
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

// Luz direccional (sol)
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(30, 50, 10);
sun.castShadow = true;

// Ajustes de sombra del sol
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 150;
sun.shadow.camera.left = -50;
sun.shadow.camera.right = 50;
sun.shadow.camera.top = 50;
sun.shadow.camera.bottom = -50;

scene.add(sun);

// Esfera amarilla para representar el sol
const sunSphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.5, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xffff00 })
);
sunSphere.position.copy(sun.position);
scene.add(sunSphere);

// ============================
// CAMPO DE BÉISBOL
// ============================

// Tamaño general del pasto
const fieldWidth = 70;
const fieldHeight = 70;

// Tamaño interior del estadio (para paredes y límites del jugador / pelota)
const stadiumHalfX = 32;
const stadiumHalfZ = 32;

// Pasto
const grassGeometry = new THREE.PlaneGeometry(fieldWidth, fieldHeight);
const grassMaterial = new THREE.MeshPhongMaterial({ color: 0x2e8b57 });
const grass = new THREE.Mesh(grassGeometry, grassMaterial);
grass.rotation.x = -Math.PI / 2;
grass.receiveShadow = true;
scene.add(grass);

// ======== GEOMETRÍA DEL DIAMANTE ========

// Distancia entre bases (unidades de mundo)
const baseDistance = 6;

// Usamos un cuadrado perfecto girado 45°,
// con home cerca de las gradas de home y 2da hacia el jardín central.
const diag = Math.SQRT1_2; // 1 / Math.sqrt(2)

// Guardamos las posiciones en el plano XZ usando Vector2 (x, z)
const home = new THREE.Vector2(0, 0);
const firstBase = new THREE.Vector2(baseDistance * diag, baseDistance * diag);
const secondBase = new THREE.Vector2(0, baseDistance * Math.sqrt(2));
const thirdBase = new THREE.Vector2(-baseDistance * diag, baseDistance * diag);

// Infield de tierra con forma de diamante
const dirtMaterial = new THREE.MeshPhongMaterial({ color: 0xc2b280 });

const infieldShape = new THREE.Shape();
infieldShape.moveTo(home.x, home.y);
infieldShape.lineTo(firstBase.x, firstBase.y);
infieldShape.lineTo(secondBase.x, secondBase.y);
infieldShape.lineTo(thirdBase.x, thirdBase.y);
infieldShape.lineTo(home.x, home.y);

const infieldGeometry = new THREE.ShapeGeometry(infieldShape);
const infield = new THREE.Mesh(infieldGeometry, dirtMaterial);
infield.rotation.x = -Math.PI / 2;
infield.position.y = 0.01;
infield.receiveShadow = true;
scene.add(infield);

// Bases (1ra, 2da, 3ra) y home plate
const baseSize = 0.7;
const baseGeometry = new THREE.BoxGeometry(baseSize, 0.1, baseSize);
const baseMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });

function createBaseFrom2D(pos2D) {
  const base = new THREE.Mesh(baseGeometry, baseMaterial);
  base.position.set(pos2D.x, 0.06, pos2D.y);
  base.rotation.y = Math.PI / 4; // se ven como rombos
  base.castShadow = true;
  base.receiveShadow = true;
  scene.add(base);
}

function createHomePlate(pos2D, size) {
  const s = size;
  const shape = new THREE.Shape();
  // Frente recto en Z=0, punta hacia +Z (mound/2da)
  shape.moveTo(-s * 0.5, 0);
  shape.lineTo(s * 0.5, 0);
  shape.lineTo(s * 0.5, -s * 0.5);
  shape.lineTo(0, -s);
  shape.lineTo(-s * 0.5, -s * 0.5);
  shape.lineTo(-s * 0.5, 0);

  const geom = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geom, baseMaterial);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(pos2D.x, 0.061, pos2D.y);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// Creamos las bases
createHomePlate(home, 0.9);
createBaseFrom2D(firstBase);
createBaseFrom2D(secondBase);
createBaseFrom2D(thirdBase);

// ======== LÍNEAS DE CAL (FOUL + ENTRE BASES) ========

const chalkMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });

function createChalkLineFromVec(p1, p2, width = 0.12) {
  const dx = p2.x - p1.x;
  const dz = p2.y - p1.y;
  const length = Math.sqrt(dx * dx + dz * dz);

  const geom = new THREE.BoxGeometry(length, 0.02, width);
  const line = new THREE.Mesh(geom, chalkMaterial);
  line.castShadow = false;
  line.receiveShadow = true;

  line.position.set(
    (p1.x + p2.x) / 2,
    0.012,
    (p1.y + p2.y) / 2
  );

  const angle = Math.atan2(dz, dx);
  line.rotation.y = -angle;

  scene.add(line);
  return line;
}

// Líneas entre bases (los 4 lados del diamante)
createChalkLineFromVec(home, firstBase, 0.10);
createChalkLineFromVec(firstBase, secondBase, 0.10);
createChalkLineFromVec(secondBase, thirdBase, 0.10);
createChalkLineFromVec(thirdBase, home, 0.10);

// Foul lines extendidas hacia el jardín izquierdo y derecho
const foulLen = stadiumHalfZ + 5;

const rightDir = firstBase.clone().sub(home).normalize();
const leftDir = thirdBase.clone().sub(home).normalize();

const rightFoulEnd = new THREE.Vector2(
  rightDir.x * foulLen,
  rightDir.y * foulLen
);
const leftFoulEnd = new THREE.Vector2(
  leftDir.x * foulLen,
  leftDir.y * foulLen
);

// De home hacia jardín derecho e izquierdo
createChalkLineFromVec(home, rightFoulEnd, 0.14); // línea de 1ra
createChalkLineFromVec(home, leftFoulEnd, 0.14);  // línea de 3ra

// Montículo centrado entre home y 2da
const moundGeometry = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 16);
const moundMaterial = new THREE.MeshPhongMaterial({ color: 0xdeb887 });
const mound = new THREE.Mesh(moundGeometry, moundMaterial);
const moundPosZ = secondBase.y * 0.5;
mound.position.set(0, 0.15, moundPosZ);
mound.castShadow = true;
mound.receiveShadow = true;
scene.add(mound);

// ============================
// GRADAS (ESTADIO PEQUEÑO)
// ============================

const standsMaterial = new THREE.MeshPhongMaterial({ color: 0x999999 });

function createBleachersBlock(width, depth, stepCount, stepHeight) {
  const group = new THREE.Group();
  const stepDepth = depth / stepCount;

  for (let i = 0; i < stepCount; i++) {
    const w = width - i * 0.8; // cada nivel un poco más angosto
    const geo = new THREE.BoxGeometry(w, stepHeight, stepDepth);
    const mesh = new THREE.Mesh(geo, standsMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    mesh.position.set(
      0,
      stepHeight / 2 + i * stepHeight,
      -depth / 2 + stepDepth / 2 + i * stepDepth
    );
    group.add(mesh);
  }

  return group;
}

const standsWidth = 30;
const standsDepth = 10;
const standsSteps = 4;
const stepHeight = 0.7;

// Cuánto espacio dejamos entre las gradas y las paredes
const standsMarginToWall = 6;

// Detrás de home (gradas de backstop)
const homeStands = createBleachersBlock(
  standsWidth,
  standsDepth,
  standsSteps,
  stepHeight
);
homeStands.position.set(0, 0, -(stadiumHalfZ - standsMarginToWall));
homeStands.rotation.y = Math.PI; // miran hacia el campo
scene.add(homeStands);

// Jardín central
const outfieldStands = createBleachersBlock(
  standsWidth,
  standsDepth,
  standsSteps,
  stepHeight
);
outfieldStands.position.set(0, 0, stadiumHalfZ - standsMarginToWall);
// Sin giro extra, ya miran hacia el centro por la forma del bloque
scene.add(outfieldStands);

// Gradas laterales
const sideWidth = 24;
const sideDepth = 9;

const leftStands = createBleachersBlock(
  sideWidth,
  sideDepth,
  standsSteps,
  stepHeight
);
leftStands.position.set(-(stadiumHalfX - standsMarginToWall), 0, 0);
leftStands.rotation.y = -Math.PI / 2;
scene.add(leftStands);

const rightStands = createBleachersBlock(
  sideWidth,
  sideDepth,
  standsSteps,
  stepHeight
);
rightStands.position.set(stadiumHalfX - standsMarginToWall, 0, 0);
rightStands.rotation.y = Math.PI / 2;
scene.add(rightStands);

// ============================
// PAREDES DEL ESTADIO (CERRADO)
// ============================

const wallMaterial = new THREE.MeshPhongMaterial({ color: 0x555555 });
const wallThickness = 1;
const wallHeight = 12;

// Pared trasera (detrás de home)
const backWallGeometry = new THREE.BoxGeometry(
  stadiumHalfX * 2 + wallThickness * 2,
  wallHeight,
  wallThickness
);
const backWall = new THREE.Mesh(backWallGeometry, wallMaterial);
backWall.position.set(0, wallHeight / 2, -stadiumHalfZ);
backWall.castShadow = true;
backWall.receiveShadow = true;
scene.add(backWall);

// Pared del jardín
const frontWall = new THREE.Mesh(backWallGeometry, wallMaterial);
frontWall.position.set(0, wallHeight / 2, stadiumHalfZ);
frontWall.castShadow = true;
frontWall.receiveShadow = true;
scene.add(frontWall);

// Paredes laterales
const sideWallGeometry = new THREE.BoxGeometry(
  wallThickness,
  wallHeight,
  stadiumHalfZ * 2 + wallThickness * 2
);

const leftWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
leftWall.position.set(-stadiumHalfX, wallHeight / 2, 0);
leftWall.castShadow = true;
leftWall.receiveShadow = true;
scene.add(leftWall);

const rightWall = new THREE.Mesh(sideWallGeometry, wallMaterial);
rightWall.position.set(stadiumHalfX, wallHeight / 2, 0);
rightWall.castShadow = true;
rightWall.receiveShadow = true;
scene.add(rightWall);

// ============================
// JUGADOR AZUL CON GUANTE Y PELOTA
// ============================

const player = new THREE.Group();
const playerBlue = 0x1e3f66;

// Cuerpo
const bodyGeometry = new THREE.BoxGeometry(1, 2, 0.5);
const bodyMaterial = new THREE.MeshPhongMaterial({ color: playerBlue });
const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
body.position.y = 1;
body.castShadow = true;
player.add(body);

// Cabeza
const headGeometry = new THREE.SphereGeometry(0.5, 16, 16);
const headMaterial = new THREE.MeshPhongMaterial({ color: 0xffe0bd });
const head = new THREE.Mesh(headGeometry, headMaterial);
head.position.y = 2.3;
head.castShadow = true;
player.add(head);

// Gorra
const capGeometry = new THREE.CylinderGeometry(0.55, 0.55, 0.25, 16);
const capMaterial = new THREE.MeshPhongMaterial({ color: playerBlue });
const cap = new THREE.Mesh(capGeometry, capMaterial);
cap.position.y = 2.9;
cap.castShadow = true;
player.add(cap);

// Visera
const visorGeometry = new THREE.BoxGeometry(0.7, 0.05, 0.4);
const visor = new THREE.Mesh(visorGeometry, capMaterial);
visor.position.set(0, 2.8, 0.45);
visor.castShadow = true;
player.add(visor);

// Brazos
const armGeometry = new THREE.BoxGeometry(0.25, 0.8, 0.25);
const armMaterial = new THREE.MeshPhongMaterial({ color: playerBlue });

const leftArm = new THREE.Mesh(armGeometry, armMaterial);
leftArm.position.set(-0.7, 1.2, 0);
leftArm.castShadow = true;
player.add(leftArm);

const rightArm = new THREE.Mesh(armGeometry, armMaterial);
rightArm.position.set(0.7, 1.2, 0);
rightArm.castShadow = true;
player.add(rightArm);

// Manos
const handGeometry = new THREE.SphereGeometry(0.18, 16, 16);
const skinMaterial = headMaterial;

const leftHand = new THREE.Mesh(handGeometry, skinMaterial);
leftHand.position.set(0, -0.55, 0);
leftHand.castShadow = true;
leftArm.add(leftHand);

const rightHand = new THREE.Mesh(handGeometry, skinMaterial);
rightHand.position.set(0, -0.55, 0);
rightHand.castShadow = true;
rightArm.add(rightHand);

// Guante (mano izquierda)
const gloveGeometry = new THREE.SphereGeometry(0.28, 16, 16);
const gloveMaterial = new THREE.MeshPhongMaterial({ color: 0x8b4513 });
const glove = new THREE.Mesh(gloveGeometry, gloveMaterial);
glove.position.set(0, 0, 0.18);
glove.castShadow = true;
leftHand.add(glove);

// Pelota (mano derecha)
const ballGeometry = new THREE.SphereGeometry(0.22, 16, 16);
const ballMaterial = new THREE.MeshPhongMaterial({ color: 0xffffff });
const ball = new THREE.Mesh(ballGeometry, ballMaterial);
ball.position.set(0, 0, 0.18);
ball.castShadow = true;
rightHand.add(ball);

// Estado de la pelota
let ballState = "inHand"; // "inHand" | "flying" | "onGround"
const ballVelocity = new THREE.Vector3();
const ballGravity = new THREE.Vector3(0, -25, 0);

// Posición inicial del jugador (en home)
player.position.set(0, 0, 0);
scene.add(player);

// ============================
// CONTROLES DEL JUGADOR (WASD + salto + lanzar L)
// ============================

const keys = { w: false, a: false, s: false, d: false };

let canJump = true;
let playerVelocityY = 0;

const gravity = -30;
const moveSpeed = 10;
const jumpSpeed = 12;

// Límites del estadio
const boundX = stadiumHalfX - 1.5;
const boundZ = stadiumHalfZ - 1.5;

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "w") keys.w = true;
  if (key === "a") keys.a = true;
  if (key === "s") keys.s = true;
  if (key === "d") keys.d = true;

  if (event.code === "Space") {
    if (canJump) {
      playerVelocityY = jumpSpeed;
      canJump = false;
    }
  }

  // Lanzar pelota con L
  if (key === "l") {
    throwBall();
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "w") keys.w = false;
  if (key === "a") keys.a = false;
  if (key === "s") keys.s = false;
  if (key === "d") keys.d = false;
});

// Función para lanzar la pelota
function throwBall() {
  if (ballState !== "inHand") return;

  // Obtener posición global de la pelota (en la mano)
  const worldPos = new THREE.Vector3();
  ball.getWorldPosition(worldPos);

  // Quitarla de la mano y agregarla a la escena
  rightHand.remove(ball);
  ball.position.copy(worldPos);
  scene.add(ball);

  // Dirección "frente" del jugador (eje Z local) según rotación Y
  const forward = new THREE.Vector3(0, 0, 1);
  forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y).normalize();

  const throwSpeed = 25;
  ballVelocity.set(
    forward.x * throwSpeed,
    10, // un poco hacia arriba para que haga arco
    forward.z * throwSpeed
  );

  ballState = "flying";
}

// ============================
// CÁMARA ORBITANDO CON EL MOUSE
// ============================

// La cámara orbita alrededor del jugador usando coordenadas esféricas
let orbitRadius = 28; // un poco dentro del estadio
let orbitTheta = 0; // ángulo horizontal
let orbitPhi = Math.PI / 4; // ángulo vertical

let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

const orbitTarget = new THREE.Vector3();      // a dónde mira
const orbitTargetOffset = new THREE.Vector3(0, 2, 0); // un poco arriba del jugador

function updateCameraOrbit() {
  orbitTarget.copy(player.position).add(orbitTargetOffset);

  const sinPhi = Math.sin(orbitPhi);
  const x = orbitTarget.x + orbitRadius * sinPhi * Math.sin(orbitTheta);
  const y = orbitTarget.y + orbitRadius * Math.cos(orbitPhi);
  const z = orbitTarget.z + orbitRadius * sinPhi * Math.cos(orbitTheta);

  camera.position.set(x, y, z);
  camera.lookAt(orbitTarget);
}

// Eventos de mouse sobre el canvas
renderer.domElement.addEventListener("mousedown", (event) => {
  isDragging = true;
  lastMouseX = event.clientX;
  lastMouseY = event.clientY;
});

window.addEventListener("mouseup", () => {
  isDragging = false;
});

window.addEventListener("mousemove", (event) => {
  if (!isDragging) return;

  const dx = event.clientX - lastMouseX;
  const dy = event.clientY - lastMouseY;

  lastMouseX = event.clientX;
  lastMouseY = event.clientY;

  const rotateSpeed = 0.005;

  orbitTheta -= dx * rotateSpeed;
  orbitPhi -= dy * rotateSpeed;

  // Limitar para no pasar por debajo del suelo
  const minPhi = 0.2;
  const maxPhi = Math.PI / 2 - 0.1;
  if (orbitPhi < minPhi) orbitPhi = minPhi;
  if (orbitPhi > maxPhi) orbitPhi = maxPhi;
});

// Zoom con la rueda
renderer.domElement.addEventListener(
  "wheel",
  (event) => {
    event.preventDefault();
    orbitRadius += event.deltaY * 0.05;
    if (orbitRadius < 15) orbitRadius = 15;
    if (orbitRadius > 60) orbitRadius = 60; // no alejarse demasiado del estadio
  },
  { passive: false }
);

// ============================
// FÍSICA DEL JUGADOR Y LA PELOTA
// ============================

let lastTime = 0;

function updatePlayer(delta) {
  if (!delta) return;

  let moveX = 0;
  let moveZ = 0;

  if (keys.w) moveZ -= 1;
  if (keys.s) moveZ += 1;
  if (keys.a) moveX -= 1;
  if (keys.d) moveX += 1;

  const length = Math.hypot(moveX, moveZ);
  if (length > 0) {
    moveX /= length;
    moveZ /= length;

    player.position.x += moveX * moveSpeed * delta;
    player.position.z += moveZ * moveSpeed * delta;

    const angle = Math.atan2(moveX, moveZ);
    player.rotation.y = angle;
  }

  // Gravedad y salto
  playerVelocityY += gravity * delta;
  player.position.y += playerVelocityY * delta;

  if (player.position.y <= 0) {
    player.position.y = 0;
    playerVelocityY = 0;
    canJump = true;
  }

  // Límites del estadio (no atraviesa paredes)
  player.position.x = THREE.MathUtils.clamp(
    player.position.x,
    -boundX,
    boundX
  );
  player.position.z = THREE.MathUtils.clamp(
    player.position.z,
    -boundZ,
    boundZ
  );
}

// Actualizar física de la pelota
function updateBall(delta) {
  if (!delta) return;

  const ballRadius = 0.22;

  if (ballState === "flying") {
    // Aplicar gravedad
    ballVelocity.addScaledVector(ballGravity, delta);
    // Mover la pelota
    ball.position.addScaledVector(ballVelocity, delta);

    // Colisión con el suelo
    if (ball.position.y <= ballRadius) {
      ball.position.y = ballRadius;
      ballVelocity.set(0, 0, 0);
      ballState = "onGround";
    }

    // Colisión con paredes del estadio
    const limitX = stadiumHalfX - 1;
    const limitZ = stadiumHalfZ - 1;

    if (
      Math.abs(ball.position.x) > limitX ||
      Math.abs(ball.position.z) > limitZ
    ) {
      ball.position.x = THREE.MathUtils.clamp(ball.position.x, -limitX, limitX);
      ball.position.z = THREE.MathUtils.clamp(ball.position.z, -limitZ, limitZ);
      if (ball.position.y < ballRadius) ball.position.y = ballRadius;
      ballVelocity.set(0, 0, 0);
      ballState = "onGround";
    }
  }

  if (ballState === "onGround") {
    // Checar si el jugador está cerca para recogerla
    const pickUpDistance = 2;
    const dist = player.position.distanceTo(ball.position);
    if (dist < pickUpDistance) {
      // Recoger: quitar de la escena y volver a la mano
      scene.remove(ball);
      rightHand.add(ball);
      ball.position.set(0, 0, 0.18);
      ballState = "inHand";
    }
  }
}

// ============================
// LOOP DE ANIMACIÓN
// ============================

function animate(time) {
  requestAnimationFrame(animate);

  const t = time * 0.001;
  const delta = lastTime ? t - lastTime : 0;
  lastTime = t;

  updatePlayer(delta);
  updateBall(delta);
  updateCameraOrbit();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);