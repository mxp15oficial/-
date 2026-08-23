import './style.css'

type Actor = { x: number; y: number; kind: 'citizen' | 'rebel' | 'police'; speed: number; angle: number }

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <main class="shell">
    <header class="topbar"><div class="brand"><span class="brand-mark">V</span><span><b>VÉRTICE</b><small>ONLINE CITY</small></span></div><div class="server"><i></i> SERVIDOR BRASIL 01 <strong>12/64</strong></div><button class="icon-button" id="sound" aria-label="Alternar som">♫</button></header>
    <section class="game-wrap">
      <canvas id="world" aria-label="Mundo aberto de Vértice"></canvas>
      <div class="mission"><span class="eyebrow">MISSÃO ATIVA</span><b>Ronda tranquila</b><p>Proteja a avenida e mantenha a ordem.</p><div class="progress"><i></i></div><small>RECOMPENSA <strong>$ 850</strong></small></div>
      <div class="toast" id="toast">A cidade está calma. Faça sua escolha.</div>
      <div class="activities" aria-label="Atividades da cidade"><span class="eyebrow">ATIVIDADES</span><button data-activity="clothes">Roupas <small>$ 180</small></button><button data-activity="food">Comida <small>$ 35</small></button><button data-activity="bank">Banco <small>risco alto</small></button><button data-activity="rural">Trabalho rural <small>+$ 300</small></button><button data-activity="gang">Gangue <small>reputação</small></button></div>
      <div class="map"><canvas id="minimap"></canvas><span class="map-label">VÉRTICE</span></div>
      <div class="crosshair">+</div>
      <div class="joystick" id="joystick" aria-label="Analógico virtual"><div class="stick" id="stick"></div></div>
    </section>
    <section class="dashboard">
      <div class="stat"><span>STATUS</span><b id="status">CIDADÃO LIVRE</b><em id="status-dot"></em></div><div class="stat"><span>REPUTAÇÃO</span><b id="rep">72</b><div class="rep-bar"><i id="rep-fill"></i></div></div><div class="stat"><span>CARTEIRA</span><b id="cash">$ 2.480</b></div><div class="stat"><span>VEÍCULO</span><b id="vehicle">A PÉ</b></div>
      <div class="controls"><kbd>SETAS</kbd><span>mover</span><kbd>MOUSE</kbd><span>clicar para andar</span><kbd>E</kbd><span>entrar</span></div>
    </section>
  </main>`

const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const ctx = canvas.getContext('2d')!
const mini = document.querySelector<HTMLCanvasElement>('#minimap')!
const mctx = mini.getContext('2d')!
const keys = new Set<string>()
const moveTarget = { x: 0, y: 0, active: false }
const joystickInput = { x: 0, y: 0 }
const player = { x: 0, y: 0, angle: 0, inCar: false, rep: 72, wanted: 0, cash: 2480, food: 70, outfit: 'Básico' }
const actors: Actor[] = []
for (let i = 0; i < 32; i++) actors.push({ x: (Math.random() - .5) * 1500, y: (Math.random() - .5) * 1000, kind: i < 5 ? 'rebel' : i < 9 ? 'police' : 'citizen', speed: 18 + Math.random() * 20, angle: Math.random() * 7 })
const cars = Array.from({ length: 12 }, (_, i) => ({ x: (i % 4 - 1.5) * 260 + 30, y: (Math.floor(i / 4) - 1) * 230, color: ['#e16b42', '#d8b34b', '#5b8fb9', '#d9e0dc'][i % 4], angle: i % 2 ? Math.PI / 2 : 0 }))
let last = performance.now(); let messageTimer = 0

function resize() { const dpr = devicePixelRatio || 1; canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
addEventListener('resize', resize); resize()
addEventListener('keydown', (event) => { keys.add(event.code); if (event.code === 'KeyE') enterCar(); if (event.code === 'Space') action(); if (event.code === 'KeyR') reset() })
addEventListener('keyup', (event) => keys.delete(event.code))
canvas.addEventListener('click', (event) => { const rect = canvas.getBoundingClientRect(); moveTarget.x = player.x + event.clientX - rect.left - canvas.clientWidth / 2; moveTarget.y = player.y + event.clientY - rect.top - canvas.clientHeight / 2; moveTarget.active = true; notify('Destino marcado no mapa.') })
document.querySelectorAll<HTMLButtonElement>('[data-activity]').forEach(button => button.addEventListener('click', () => doActivity(button.dataset.activity!)))

const joystick = document.querySelector<HTMLDivElement>('#joystick')!
const stick = document.querySelector<HTMLDivElement>('#stick')!
function updateJoystick(event: TouchEvent) { const touch = event.touches[0]; if (!touch) return; const rect = joystick.getBoundingClientRect(); const radius = rect.width / 2 - 27; const rawX = touch.clientX - (rect.left + rect.width / 2); const rawY = touch.clientY - (rect.top + rect.height / 2); const distance = Math.hypot(rawX, rawY); const scale = Math.min(1, radius / Math.max(radius, distance)); joystickInput.x = rawX / radius * scale; joystickInput.y = rawY / radius * scale; stick.style.transform = `translate(${joystickInput.x * radius}px, ${joystickInput.y * radius}px)` }
joystick.addEventListener('touchstart', (event) => { event.preventDefault(); updateJoystick(event) }, { passive: false })
joystick.addEventListener('touchmove', (event) => { event.preventDefault(); updateJoystick(event) }, { passive: false })
joystick.addEventListener('touchend', () => { joystickInput.x = 0; joystickInput.y = 0; stick.style.transform = 'translate(0, 0)' })

function enterCar() { const nearest = cars.find(car => Math.hypot(car.x - player.x, car.y - player.y) < 70); if (nearest || player.inCar) { player.inCar = !player.inCar; document.querySelector('#vehicle')!.textContent = player.inCar ? 'COUPE TURBO' : 'A PÉ'; notify(player.inCar ? 'Você assumiu um veículo.' : 'Veículo estacionado.'); } }
function doActivity(activity: string) { if (activity === 'clothes' && player.cash >= 180) { player.cash -= 180; player.outfit = 'Urbano'; notify('Roupa nova comprada. Seu estilo mudou.') } else if (activity === 'food' && player.cash >= 35) { player.cash -= 35; player.food = Math.min(100, player.food + 30); notify(`Você comeu e recuperou energia (${player.food}%).`) } else if (activity === 'bank') { player.cash += 650; player.wanted = Math.min(3, player.wanted + 2); player.rep = Math.max(0, player.rep - 12); notify('Alarme do banco acionado. A polícia está a caminho!') } else if (activity === 'rural') { player.cash += 300; player.rep = Math.min(100, player.rep + 4); notify('Trabalho rural concluído. Pagamento recebido.') } else if (activity === 'gang') { player.wanted = Math.min(3, player.wanted + 1); player.rep = Math.max(0, player.rep - 6); notify('Você entrou em uma área de gangue. Evite conflito.') } else if (activity === 'clothes' || activity === 'food') notify('Dinheiro insuficiente para esta atividade.') }
function action() { if (player.inCar) { player.cash += 120; player.wanted = Math.min(3, player.wanted + 1); player.rep = Math.max(0, player.rep - 3); notify('Veículo roubado. A polícia recebeu o alerta.') } else notify('Escolha uma atividade ou encontre um veículo.') }
function reset() { player.x = 0; player.y = 0; player.wanted = 0; player.rep = 72; notify('Você voltou ao ponto seguro.') }
function notify(text: string) { document.querySelector('#toast')!.textContent = text; messageTimer = 3 }
function worldToScreen(x: number, y: number) { return [x - player.x + canvas.clientWidth / 2, y - player.y + canvas.clientHeight / 2] }
function drawWorld() { const w = canvas.clientWidth, h = canvas.clientHeight; ctx.fillStyle = '#213b3d'; ctx.fillRect(0, 0, w, h); const [ox, oy] = worldToScreen(0, 0); ctx.strokeStyle = '#9b8e76'; ctx.lineWidth = 92; ctx.beginPath(); ctx.moveTo(ox - 1000, oy); ctx.lineTo(ox + 1000, oy); ctx.moveTo(ox, oy - 1000); ctx.lineTo(ox, oy + 1000); ctx.stroke(); ctx.strokeStyle = '#cbbd9a'; ctx.lineWidth = 3; ctx.setLineDash([25, 20]); ctx.beginPath(); ctx.moveTo(ox - 1000, oy); ctx.lineTo(ox + 1000, oy); ctx.moveTo(ox, oy - 1000); ctx.lineTo(ox, oy + 1000); ctx.stroke(); ctx.setLineDash([]); for (let x = -900; x < 900; x += 180) for (let y = -700; y < 700; y += 170) { const [sx, sy] = worldToScreen(x, y); if (sx > -100 && sx < w + 100 && sy > -100 && sy < h + 100) { ctx.fillStyle = (x / 180 + y / 170) % 2 ? '#b7a782' : '#a49370'; ctx.fillRect(sx, sy, 125, 105); ctx.fillStyle = '#8c9f80'; ctx.fillRect(sx + 12, sy + 12, 101, 18) } } cars.forEach(car => { const [x, y] = worldToScreen(car.x, car.y); ctx.save(); ctx.translate(x, y); ctx.rotate(car.angle); ctx.fillStyle = '#172328'; ctx.fillRect(-27, -14, 54, 28); ctx.fillStyle = car.color; ctx.fillRect(-23, -11, 46, 22); ctx.fillStyle = '#9bb9b7'; ctx.fillRect(-11, -9, 19, 18); ctx.restore() }); actors.forEach(actor => { const [x, y] = worldToScreen(actor.x, actor.y); if (x < -20 || y < -20 || x > w + 20 || y > h + 20) return; ctx.fillStyle = actor.kind === 'police' ? '#69a9cc' : actor.kind === 'rebel' ? '#d45a4c' : '#e2c178'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#1b272d'; ctx.fillRect(x - 5, y + 7, 10, 9) }); ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(player.angle); ctx.fillStyle = '#f2dfbd'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#ef795f'; ctx.fillRect(-7, -15, 14, 9); ctx.restore() }
function drawMini() { mctx.fillStyle = '#1a3436'; mctx.fillRect(0, 0, 150, 100); mctx.strokeStyle = '#b09b72'; mctx.lineWidth = 12; mctx.beginPath(); mctx.moveTo(0, 50); mctx.lineTo(150, 50); mctx.moveTo(75, 0); mctx.lineTo(75, 100); mctx.stroke(); actors.forEach(a => { const x = 75 + (a.x - player.x) / 14, y = 50 + (a.y - player.y) / 14; if (x > 0 && x < 150 && y > 0 && y < 100) { mctx.fillStyle = a.kind === 'police' ? '#70bdd5' : a.kind === 'rebel' ? '#e66559' : '#dfc173'; mctx.fillRect(x, y, 3, 3) } }); mctx.fillStyle = '#f17c60'; mctx.fillRect(73, 48, 5, 5) }
function tick(now: number) { const dt = Math.min(.04, (now - last) / 1000); last = now; let dx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) + joystickInput.x; let dy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0) + joystickInput.y; if (!dx && !dy && moveTarget.active) { const targetX = moveTarget.x - player.x, targetY = moveTarget.y - player.y, distance = Math.hypot(targetX, targetY); if (distance > 8) { dx = targetX / distance; dy = targetY / distance } else moveTarget.active = false } const length = Math.hypot(dx, dy); if (length > 1) { dx /= length; dy /= length } const speed = player.inCar ? 170 : 90; if (dx || dy) { player.x += dx * speed * dt; player.y += dy * speed * dt; player.angle = Math.atan2(dy, dx) } actors.forEach(a => { a.x += Math.cos(a.angle) * a.speed * dt; a.y += Math.sin(a.angle) * a.speed * dt; if (Math.abs(a.x) > 900) a.angle = Math.PI - a.angle; if (Math.abs(a.y) > 650) a.angle = -a.angle; if (a.kind === 'police' && player.wanted && Math.hypot(a.x - player.x, a.y - player.y) < 22) { notify('Você foi detido pela polícia. Reputação restaurada.'); player.wanted = 0; player.rep = Math.max(25, player.rep - 10); player.x = 0; player.y = 0 } }); messageTimer -= dt; if (messageTimer < 0) document.querySelector('#toast')!.textContent = player.wanted ? 'Atenção: a polícia está procurando você.' : 'A cidade está calma. Faça sua escolha.'; document.querySelector('#rep')!.textContent = String(player.rep); document.querySelector('#rep-fill')!.setAttribute('style', `width:${player.rep}%`); document.querySelector('#cash')!.textContent = `$ ${player.cash.toLocaleString('pt-BR')}`; document.querySelector('#status')!.textContent = player.wanted ? `PROCURADO ${'★'.repeat(player.wanted)}` : 'CIDADÃO LIVRE'; document.querySelector('#status-dot')!.className = player.wanted ? 'hot' : ''; drawWorld(); drawMini(); requestAnimationFrame(tick) }
requestAnimationFrame(tick)
