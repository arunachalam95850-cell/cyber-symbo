import './style.css'

/* =========================================================
   CYBERSEC '26 — Interactive Canvas, Cursor & Animations
   ========================================================= */

// ---------- High-DPI Canvas Setup ----------
const canvas = document.getElementById('bg-canvas')
const ctx = canvas.getContext('2d')
let DPR = Math.min(window.devicePixelRatio || 1, 2)
let W = 0, H = 0

function resizeCanvas() {
  DPR = Math.min(window.devicePixelRatio || 1, 2)
  W = window.innerWidth
  H = window.innerHeight
  canvas.width = W * DPR
  canvas.height = H * DPR
  canvas.style.width = W + 'px'
  canvas.style.height = H + 'px'
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0)
}
resizeCanvas()
window.addEventListener('resize', resizeCanvas)

// ---------- Particle Network ----------
const PARTICLE_COUNT = Math.min(Math.floor((W * H) / 14000), 120)
const particles = []
const CONNECT_DIST = 140
const BEAM_DIST = 220
const MAGNET_DIST = 180

class Particle {
  constructor() {
    this.x = Math.random() * W
    this.y = Math.random() * H
    this.vx = (Math.random() - 0.5) * 0.3
    this.vy = (Math.random() - 0.5) * 0.3
    this.radius = Math.random() * 1.8 + 0.6
    this.baseRadius = this.radius
    this.pulse = Math.random() * Math.PI * 2
    this.pulseSpeed = 0.02 + Math.random() * 0.02
  }
  update() {
    // Magnetic attraction toward cursor
    if (mouse.active) {
      const dx = mouse.x - this.x
      const dy = mouse.y - this.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < MAGNET_DIST && dist > 1) {
        const force = (1 - dist / MAGNET_DIST) * 0.08
        this.vx += (dx / dist) * force
        this.vy += (dy / dist) * force
      }
    }
    // Friction so magnetism doesn't accumulate infinitely
    this.vx *= 0.97
    this.vy *= 0.97
    // Restore gentle drift
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy)
    if (speed < 0.15) {
      this.vx += (Math.random() - 0.5) * 0.02
      this.vy += (Math.random() - 0.5) * 0.02
    }

    this.x += this.vx
    this.y += this.vy
    if (this.x < 0 || this.x > W) this.vx *= -1
    if (this.y < 0 || this.y > H) this.vy *= -1
    this.x = Math.max(0, Math.min(W, this.x))
    this.y = Math.max(0, Math.min(H, this.y))

    this.pulse += this.pulseSpeed
    this.radius = this.baseRadius + Math.sin(this.pulse) * 0.5
  }
  draw() {
    const r = Math.max(0.3, this.radius)
    // Glow
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 6)
    grad.addColorStop(0, 'rgba(255,23,68,0.7)')
    grad.addColorStop(0.4, 'rgba(255,77,109,0.2)')
    grad.addColorStop(1, 'rgba(128,0,32,0)')
    ctx.beginPath()
    ctx.arc(this.x, this.y, r * 6, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
    // Core
    ctx.beginPath()
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,180,190,0.95)'
    ctx.fill()
  }
}

for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle())

// ---------- Mouse / Touch Tracking ----------
const mouse = { x: W / 2, y: H / 2, active: false }
const cursorAura = document.getElementById('cursor-aura')
const scene = document.getElementById('parallax-scene')

function updateCursor(x, y) {
  mouse.x = x
  mouse.y = y
  mouse.active = true
  cursorAura.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
  // Parallax tilt
  const cx = W / 2
  const cy = H / 2
  const tiltX = ((mouse.y - cy) / cy) * 4
  const tiltY = ((mouse.x - cx) / cx) * -4
  scene.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`
}

window.addEventListener('mousemove', (e) => updateCursor(e.clientX, e.clientY))
window.addEventListener('mouseleave', () => { mouse.active = false })

window.addEventListener('touchmove', (e) => {
  if (e.touches.length > 0) {
    updateCursor(e.touches[0].clientX, e.touches[0].clientY)
  }
}, { passive: true })
window.addEventListener('touchstart', (e) => {
  if (e.touches.length > 0) {
    updateCursor(e.touches[0].clientX, e.touches[0].clientY)
  }
}, { passive: true })

// Cursor hover on interactive elements
document.querySelectorAll('a, button, .event-card').forEach((el) => {
  el.addEventListener('mouseenter', () => cursorAura.classList.add('hovering'))
  el.addEventListener('mouseleave', () => cursorAura.classList.remove('hovering'))
})

// ---------- Draw Connections & Laser Beams ----------
function drawConnections() {
  for (let i = 0; i < particles.length; i++) {
    const p1 = particles[i]
    // Particle-to-particle connections
    for (let j = i + 1; j < particles.length; j++) {
      const p2 = particles[j]
      const dx = p1.x - p2.x
      const dy = p1.y - p2.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < CONNECT_DIST) {
        const alpha = (1 - dist / CONNECT_DIST) * 0.25
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y)
        ctx.lineTo(p2.x, p2.y)
        ctx.strokeStyle = `rgba(255,23,68,${alpha})`
        ctx.lineWidth = 0.6
        ctx.stroke()
      }
    }
    // Magnetic laser beams from cursor aura ring to nearby particles
    if (mouse.active) {
      const dx = p1.x - mouse.x
      const dy = p1.y - mouse.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < BEAM_DIST) {
        const alpha = (1 - dist / BEAM_DIST) * 0.75
        const grad = ctx.createLinearGradient(mouse.x, mouse.y, p1.x, p1.y)
        grad.addColorStop(0, `rgba(255,77,109,${alpha})`)
        grad.addColorStop(0.5, `rgba(255,23,68,${alpha * 0.6})`)
        grad.addColorStop(1, `rgba(255,77,109,${alpha * 0.2})`)
        ctx.beginPath()
        ctx.moveTo(mouse.x, mouse.y)
        ctx.lineTo(p1.x, p1.y)
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.3
        ctx.shadowColor = 'rgba(255,23,68,0.7)'
        ctx.shadowBlur = 10
        ctx.stroke()
        ctx.shadowBlur = 0
      }
    }
  }
}

// ---------- Animation Loop (60fps throttle) ----------
let lastTime = 0
function animate(time) {
  if (time - lastTime < 16) {
    requestAnimationFrame(animate)
    return
  }
  lastTime = time

  ctx.clearRect(0, 0, W, H)

  for (const p of particles) {
    p.update()
    p.draw()
  }
  drawConnections()

  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)

// ---------- Countdown Timer ----------
const EVENT_DATE = new Date('2026-03-25T09:00:00').getTime()
const elDays = document.getElementById('cd-days')
const elHours = document.getElementById('cd-hours')
const elMins = document.getElementById('cd-mins')
const elSecs = document.getElementById('cd-secs')

function updateCountdown() {
  const now = Date.now()
  let diff = Math.max(0, EVENT_DATE - now)
  const days = Math.floor(diff / 86400000); diff -= days * 86400000
  const hours = Math.floor(diff / 3600000); diff -= hours * 3600000
  const mins = Math.floor(diff / 60000); diff -= mins * 60000
  const secs = Math.floor(diff / 1000)

  elDays.textContent = String(days).padStart(2, '0')
  elHours.textContent = String(hours).padStart(2, '0')
  elMins.textContent = String(mins).padStart(2, '0')
  elSecs.textContent = String(secs).padStart(2, '0')
}
updateCountdown()
setInterval(updateCountdown, 1000)

// ---------- 3D Card Tilt ----------
document.querySelectorAll('[data-tilt]').forEach((card) => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const cx = rect.width / 2
    const cy = rect.height / 2
    const rotateX = ((y - cy) / cy) * -10
    const rotateY = ((x - cx) / cx) * 10

    card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`

    const glow = card.querySelector('.card-glow')
    if (glow) {
      glow.style.left = (x - 100) + 'px'
      glow.style.top = (y - 100) + 'px'
    }
  })
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(800px) rotateX(0) rotateY(0) translateZ(0)'
  })
})

// ---------- Scroll Reveal ----------
const revealEls = document.querySelectorAll('.section-head, .event-card')
revealEls.forEach((el) => el.classList.add('reveal'))

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), i * 100)
      observer.unobserve(entry.target)
    }
  })
}, { threshold: 0.15 })

revealEls.forEach((el) => observer.observe(el))

// ---------- Registration Modal & Cyber Dragon Unlock Animation ----------
const regModal = document.getElementById('reg-modal')
const unlockModal = document.getElementById('unlock-modal')
const regForm = document.getElementById('reg-form')
const modalClose = document.getElementById('modal-close')
const registerBtn = document.getElementById('register-btn')
const navRegisterBtn = document.getElementById('nav-register-btn')
const unlockClose = document.getElementById('unlock-close')
const cyberPadlock = document.getElementById('cyber-padlock')
const termLine1 = document.getElementById('terminal-line-1')
const termLine2 = document.getElementById('terminal-line-2')
const termLine3 = document.getElementById('terminal-line-3')

function openRegModal() {
  regModal.classList.add('active')
  document.body.style.overflow = 'hidden'
}
function closeRegModal() {
  regModal.classList.remove('active')
  document.body.style.overflow = ''
}

registerBtn.addEventListener('click', openRegModal)
navRegisterBtn.addEventListener('click', (e) => { e.preventDefault(); openRegModal() })
modalClose.addEventListener('click', closeRegModal)
regModal.addEventListener('click', (e) => {
  if (e.target === regModal) closeRegModal()
})

regForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const inputs = regForm.querySelectorAll('input[required]')
  let valid = true
  inputs.forEach((input) => {
    if (!input.value.trim()) {
      valid = false
      input.style.borderColor = 'var(--crimson)'
      input.style.boxShadow = '0 0 12px rgba(255,23,68,0.3)'
    } else {
      input.style.borderColor = ''
      input.style.boxShadow = ''
    }
  })
  if (!valid) return

  closeRegModal()
  startUnlockAnimation()
})

function startUnlockAnimation() {
  // Reset state
  unlockModal.classList.remove('step1', 'step2', 'step3')
  termLine1.classList.remove('show', 'success', 'crimson')
  termLine2.classList.remove('show', 'success', 'crimson')
  termLine3.classList.remove('show', 'success', 'crimson')
  cyberPadlock.textContent = '🔒'

  unlockModal.classList.add('active')
  document.body.style.overflow = 'hidden'

  // Step 1 (0.8s): Dragon flies in and breathes laser into keyhole
  setTimeout(() => {
    unlockModal.classList.add('step1')
    termLine1.textContent = '[0.0s] CYBER_DRAGON: LAUNCHING... [OK]'
    termLine1.classList.add('show', 'crimson')
  }, 200)

  // Step 2 (1.8s): Terminal log — dragon injecting cyber fire
  setTimeout(() => {
    unlockModal.classList.add('step2')
    termLine2.textContent = '[1.8s] DRAGON_KEY_PROTOCOL: INJECTING_CYBER_FIRE... [OK]'
    termLine2.classList.add('show', 'crimson')
  }, 1200)

  // Step 3 (2.8s): Padlock snaps open with green shockwave + ACCESS GRANTED
  setTimeout(() => {
    unlockModal.classList.remove('step1', 'step2')
    unlockModal.classList.add('step3')
    cyberPadlock.textContent = '🔓'
    termLine3.textContent = '[2.8s] CODE SUCCESS // ACCESS GRANTED!'
    termLine3.classList.add('show', 'success')
  }, 2200)
}

unlockClose.addEventListener('click', () => {
  unlockModal.classList.remove('active', 'step1', 'step2', 'step3')
  document.body.style.overflow = ''
  regForm.reset()
})
