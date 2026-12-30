const one = (selector, parent = document) => parent.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const root = document.documentElement
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const english = () => root.lang === 'en'
const translate = (zh, en) => english() ? en : zh

const translations = all('[data-en]').map(node => ({
  node, zh: [...node.childNodes], en: document.createTextNode(node.dataset.en)
}))
const labels = all('[data-label]').map(node => [node, node.getAttribute('aria-label')])
const language = one('.language')

function setLanguage(en) {
  root.lang = en ? 'en' : 'zh-CN'
  language.lang = en ? 'zh-CN' : 'en'
  language.setAttribute('aria-label', en ? '切换至中文' : 'Switch to English')
  one('span', language).textContent = en ? '中' : 'EN'
  translations.forEach(t => t.node.replaceChildren(...(en ? [t.en] : t.zh)))
  labels.forEach(([el, zh]) => el.setAttribute('aria-label', en ? el.dataset.label : zh))
}

const nav = one('#nav')
const menu = one('.menu')
const links = all('#nav a')
const sections = links.map(link => one(link.hash))
const masthead = one('.masthead')

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('visible', open)
}

menu.addEventListener('click', event => {
  const open = !nav.classList.contains('visible')
  showMenu(open)
  if (open && event.detail === 0) links[0].focus()
})
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('focusin', event => {
  if (!masthead.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('visible')) {
    showMenu(false)
    menu.focus()
  }
})

const clock = one('.local-time time')
const beijingTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit'
})
function tick() {
  clock.textContent = beijingTime.format(new Date())
}
tick()
setInterval(tick, 1000)

const copy = one('.copy')
const email = one('.email')
let feedback
copy.addEventListener('click', async () => {
  art.signal()
  const status = one('span', copy)
  clearTimeout(feedback)
  try {
    await navigator.clipboard.writeText(email.textContent)
    status.textContent = translate('已复制', 'Copied')
  } catch {
    const range = document.createRange()
    range.selectNodeContents(email)
    const selection = getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    status.textContent = translate('已选中，请复制', 'Selected for copying')
  }
  feedback = setTimeout(() => { status.textContent = '' }, 2600)
})


// One active screen. A project can be opened directly with #projects/air, etc.
const pages = all('.page')
const cases = all('.case')
const choices = all('.choices a')
const nodes = all('.node')
const gauge = all('.pages i')
const pause = one('.motion')
const art = window.createField()
const guide = one('.guide span')
const descriptions = [
  ['行情变化示意', 'Illustrative market data'],
  ['模糊推理曲面示意', 'Fuzzy response surface'],
  ['目标检测示意', 'Object detection'],
  ['自主导航路径示意', 'Navigation path']
]
let current = -1
let project = 0
let frozen = reduceMotion.matches

// Each row acts as a legend for the drawing and links to its project.
const skills = all('.skill-link')
const related = one('.related')
const periods = all('.period')
let skillIndex = 0

function showSkill(index) {
  skillIndex = index
  skills.forEach((link, i) => link.classList.toggle('lit', i === index))
  related.href = skills[index].hash
  one('span', related).textContent = one('h3', cases[index]).textContent
  art.skill(index)
}
skills.forEach((link, i) => {
  link.addEventListener('pointerenter', () => showSkill(i))
  link.addEventListener('focus', () => showSkill(i))
})
const orbitMap = one('.skill-map canvas')
orbitMap.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return
  const index = art.orbitAt(event)
  orbitMap.style.cursor = index < 0 ? '' : 'pointer'
  if (index >= 0 && index !== skillIndex) showSkill(index)
})
orbitMap.addEventListener('click', event => {
  const index = art.orbitAt(event)
  if (index < 0) return
  showSkill(index)
  openRoute(skills[index].hash)
})
periods.forEach((button, i) => {
  function showPeriod() {
    periods.forEach((other, j) => other.setAttribute('aria-pressed', String(i === j)))
    art.period(i)
  }
  button.closest('.entry').addEventListener('pointerenter', showPeriod)
  button.addEventListener('focus', showPeriod)
  button.addEventListener('click', showPeriod)
})

function highlight(index) {
  if (current !== 0) index = -1
  const node = nodes[index]
  nodes.forEach(item => item.classList.toggle('lit', item === node))
  guide.textContent = node ? translate(node.dataset.info, node.dataset.hint)
    : translate('拖动旋转，点击节点进入', 'Drag to rotate, select a node to explore')
  guide.parentElement.classList.toggle('previewing', !!node)
  art.select(index)
}
// A short click on the surface opens the highlighted quadrant. A drag only changes the view.
const surface = one('.map canvas')
function sector(event) {
  const box = surface.getBoundingClientRect()
  const u = (event.clientX - box.x) / box.width - .5
  const v = (event.clientY - box.y) / box.height - .5
  if (Math.hypot(u, v*.8) > .35) return -1
  if (Math.hypot(u, v*.8) < .095) return 0
  return (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)
}
let press
let hovered = -1
surface.addEventListener('pointerdown', event => {
  press = event.isPrimary && event.button === 0 ? { x: event.clientX, y: event.clientY } : null
})
surface.addEventListener('pointermove', event => {
  if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press = null
  const region = event.buttons ? -1 : sector(event)
  if (region !== hovered) {
    highlight(region)
    hovered = region
  }
})
surface.addEventListener('pointerup', event => {
  const region = sector(event)
  if (press && region !== -1 && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 6) {
    openRoute(nodes[region].hash)
  }
  press = null
})
surface.addEventListener('pointercancel', () => { press = null })
surface.addEventListener('pointerleave', () => {
  hovered = -1
  highlight(-1)
})
nodes.forEach((node, i) => {
  for (const target of [node, links[i + 1]]) {
    target.addEventListener('pointerenter', () => highlight(i))
    target.addEventListener('pointerleave', () => highlight(-1))
    target.addEventListener('focus', () => highlight(i))
    target.addEventListener('blur', () => highlight(-1))
  }
})

function describeMotion() {
  const label = frozen ? translate('开启动效', 'Play motion') : translate('暂停动效', 'Pause motion')
  pause.setAttribute('aria-label', label)
  one('span', pause).textContent = label
  root.classList.toggle('paused', frozen)
  art.pause(frozen)
  if (frozen) stopTrace()
}

function syncLabels() {
  const title = current === 1 ? one('h3', cases[project]).textContent : links[current].textContent
  document.title = 'Genesis — ' + (current === 0 ? translate('个人作品集', 'Portfolio') : title)
  one('.figure-name').textContent = 'Fig. 0' + (project + 1) + '  /  ' + translate(...descriptions[project])
  if (current === 3) showSkill(skillIndex)
  highlight(-1)
  describeMotion()
}

function animateIn(element, direction) {
  if (frozen) return
  const items = element.querySelectorAll(':scope > *')
  items.forEach((child, i) => {
    child.getAnimations().forEach(anim => {
      if (anim.id === 'enter') anim.cancel()
    })
    child.animate([
      { opacity: 0, transform: 'translate3d(' + 26 * direction + 'px, 12px, 0)' },
      { opacity: 1, transform: 'none' }
    ], { id: 'enter', duration: 520, delay: Math.min(i, 5) * 50, fill: 'backwards', easing: 'cubic-bezier(.17,.76,.17,1)' })
  })
}

// Carry the full stop in the wordmark to the live focus of each drawing.
const tracer = one('.tracer')
let flight
function stopTrace() {
  cancelAnimationFrame(flight)
  tracer.hidden = true
}
function traceFocus(origin) {
  stopTrace()
  if (frozen || !origin) return
  const start = performance.now()
  const [x0, y0] = origin
  tracer.hidden = false
  function move(now) {
    const [x, y] = art.position()
    const u = Math.min(1, Math.max(0, (now - start) / 620))
    const a = u*u*(3 - 2*u)
    const rise = Math.sin(a*Math.PI) * Math.min(72, .19*Math.hypot(x-x0,y-y0))
    const scale = 1 + .45*Math.sin(a*Math.PI)
    tracer.style.transform = 'translate(' + (x0+(x-x0)*a) + 'px,' + (y0+(y-y0)*a-rise) + 'px) scale(' + scale + ')'
    tracer.style.opacity = Math.min(1,(1-u)*6)
    if (u < 1) flight = requestAnimationFrame(move)
    else stopTrace()
  }
  move(start)
}

function loadRoute() {
  const [slug, projectID] = location.hash.slice(1).split('/')
  const next = Math.max(0, sections.findIndex(s => s.id === slug))
  const nextCase = next === 1 ? Math.max(0, cases.findIndex(c => c.dataset.project === projectID)) : 0
  const last = current
  const lastCase = project
  if (last === next && nextCase === project) return
  const origin = last === -1 ? null : art.position()
  current = next
  project = nextCase
  const activePage = sections[current]
  const changingPage = last !== current
  const direction = Math.sign(changingPage ? next - last : project - lastCase)
  showMenu(false)
  root.dataset.screen = activePage.id
  pages.forEach(page => { page.hidden = page !== activePage })
  links.forEach((link, index) => {
    if (index === current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  cases.forEach((item, index) => {
    item.hidden = index !== project
    if (index === project) choices[index].setAttribute('aria-current', 'true')
    else choices[index].removeAttribute('aria-current')
  })
  one('.page-number').textContent = String(current + 1).padStart(2, '0')
  gauge.forEach((el, i) => el.classList.toggle('on', i === current))
  activePage.scrollTop = 0
  if (current === 3 && last === 1) skillIndex = lastCase
  syncLabels()
  art.show(one('canvas', activePage), current === 1 ? cases[project].dataset.project : activePage.id)
  if (last === -1 && current === 0 && !frozen) {
    // Measure the punctuation after the display face has loaded.
    document.fonts.ready.then(() => {
      if (current !== 0 || frozen) return
      const period = one('h1 span').getBoundingClientRect()
      traceFocus([period.left + period.width * .5, period.top + period.height * .74])
    })
  } else traceFocus(origin)
  if (last !== -1 && changingPage) {
    activePage.setAttribute('tabindex', '-1')
    activePage.focus({ preventScroll: true })
  }
  const group = ['.intro', '.case:not([hidden])', '.timeline', '.profile-copy', '.channels'][current]
  if (last !== -1 || current !== 0) animateIn(one(group), direction)
  if (changingPage && !frozen) {
    one('canvas', activePage).animate([
      {opacity: .08, transform: 'scale(.9)'},
      {opacity: 1, transform: 'none'}
    ], {duration: 680, easing: 'cubic-bezier(.18,.82,.18,1)'})
  }
}

function openRoute(hash) {
  if (location.hash !== hash) history.pushState(null, '', hash)
  loadRoute()
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  openRoute(link.hash)
})
window.addEventListener('hashchange', loadRoute)
window.addEventListener('popstate', loadRoute)

function flip(step, cycle = false) {
  let target = current + step
  if (cycle) target = (target + sections.length) % sections.length
  if (links[target]) openRoute(links[target].hash)
}
function nextProject(step) {
  openRoute(choices[(project + step + cases.length) % cases.length].hash)
}
one('.before').addEventListener('click', () => flip(-1, true))
one('.after').addEventListener('click', () => flip(1, true))
one('.next-case').addEventListener('click', () => nextProject(1))
one('.prev-case').addEventListener('click', () => nextProject(-1))

function canScroll(direction) {
  const el = sections[current]
  return direction > 0 ? el.scrollHeight - el.scrollTop - el.clientHeight > 2 : el.scrollTop > 2
}

document.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || nav.classList.contains('visible')) return
  const key = event.key
  const step = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1}[key]
  if (step === undefined || event.repeat) return
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight'
  if (!horizontal && canScroll(step)) return
  event.preventDefault()
  if (horizontal && event.target.closest('.choices, .pair')) {
    nextProject(step)
    if (event.target.closest('.choices')) choices[project].focus({preventScroll:true})
  } else flip(step)
})

// Discard touchpad inertia after a turn, while leaving short screens natively scrollable.
let wheelTotal = 0
let lastWheel = 0
let lastTurn = -1000
window.addEventListener('wheel', event => {
  if (event.ctrlKey || nav.classList.contains('visible') || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return
  const now = performance.now()
  const direction = Math.sign(event.deltaY)
  const gap = now - lastWheel
  lastWheel = now
  if (gap > 170 || Math.sign(wheelTotal) !== direction) wheelTotal = 0
  if (now - lastTurn < 540 || !Number.isFinite(wheelTotal)) {
    event.preventDefault()
    return
  }
  if (canScroll(direction)) {
    wheelTotal = 0
    return
  }
  event.preventDefault()
  wheelTotal += event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 300 : 1)
  if (Math.abs(wheelTotal) >= 52) {
    flip(direction)
    lastTurn = now
    wheelTotal = direction * Infinity
  }
}, {passive: false})

let start = null
one('main').addEventListener('touchstart', event => {
  start = null
  if (event.touches.length !== 1 || event.target.closest('.map canvas')) return
  const {clientX: x, clientY: y} = event.touches[0]
  start = { x, y, top: sections[current].scrollTop, page: current }
}, {passive:true})
one('main').addEventListener('touchend', event => {
  if (!start || start.page !== current || event.touches.length || window.visualViewport?.scale > 1) return
  const dx = start.x - event.changedTouches[0].clientX
  const dy = start.y - event.changedTouches[0].clientY
  const moved = Math.abs(sections[current].scrollTop - start.top)
  start = null
  if (moved > 4) return
  if (Math.abs(dx) > 60 && Math.abs(dx) > 1.3 * Math.abs(dy)) {
    if (current === 1 && event.target.closest('.diagram')) nextProject(Math.sign(dx))
    else flip(Math.sign(dx))
  } else if (Math.abs(dy) > 62 && Math.abs(dy) > 1.4 * Math.abs(dx) && !canScroll(Math.sign(dy))) {
    flip(Math.sign(dy))
  }
}, {passive:true})

language.addEventListener('click', () => {
  setLanguage(!english())
  syncLabels()
  try { localStorage.setItem('genesis-language', root.lang) } catch { /* Storage is optional. */ }
})
pause.addEventListener('click', () => {
  frozen = !frozen
  describeMotion()
})
reduceMotion.addEventListener('change', event => {
  frozen = event.matches
  describeMotion()
})

let saved
try { saved = localStorage.getItem('genesis-language') } catch { /* Use Chinese by default. */ }
root.classList.add('ready')
setLanguage(saved === 'en')
loadRoute()
