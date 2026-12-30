// The chart and the project illustrations share one animation loop and an 800 × 640 drawing space.
window.createField = function createField() {
  const { sin, cos, PI, abs, exp } = Math
  const tau = PI * 2
  const ink = '#1c1e1d'
  const accent = '#d44023'
  const paper = '#f7f6f0'
  let canvas, ctx, scene
  let frame, t = 0, previous = 0, start = 0
  let paused = false
  let x = 0, y = 0, aimX = 0, aimY = 0
  let picked = -1, dragging = false, spin = 0, tilt = 0, inertia = 0
  let lastX, lastY
  let focus = [0, 0], skill = 0, period = 0, broadcast = -2
  const points = Array.from(document.querySelectorAll('.node i'))
  const fullStop = document.querySelector('#name span')
  const anchors = []
  const cat = new Image()
  cat.src = 'assets/pet.svg'
  cat.onload = () => { if (scene === 'pet') render() }

  function line(path, color = ink, width = 1, alpha = 1, fill) {
    ctx.beginPath()
    for (let i = 0; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1])
    ctx.globalAlpha = alpha
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }

  function dot(a, b, r, color = ink, opacity = 1) {
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(a, b, r, 0, tau)
    ctx.fill()
  }

  function ring(a, b, r, color, alpha, width = 1) {
    ctx.beginPath()
    ctx.arc(a, b, r, 0, tau)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.globalAlpha = alpha
    ctx.stroke()
  }

  function label(str, a, b, color = ink, size = 15) {
    ctx.fillStyle = color
    ctx.globalAlpha = .84
    ctx.font = size + 'px Consolas, monospace'
    ctx.textAlign = 'center'
    ctx.fillText(str, a, b)
  }

  function at(theta, r) { return [cos(theta) * r, sin(theta) * r] }

  function tickMarks(radius, angle, color = ink, n = 144) {
    for (let k = 0; k < n; k++) {
      const a = k / n * tau + angle
      const long = k % 12 === 0
      line([at(a, radius), at(a, radius + (long ? 13 : 4))], color, long ? 1.5 : 1, long ? .66 : .36)
    }
  }

  function grid(color = ink) {
    for (let i = -9; i <= 9; i++) {
      const extent = 1 - abs(i) / 10
      line([[i*40,-278],[i*40,278]],color,.8,.10 * extent)
      line([[-355,i*32],[355,i*32]],color,.8,.10 * extent)
    }
    for (const a of [-335,335]) for (const b of [-238,238]) {
      line([[a-7,b],[a+7,b]],color,1,.66)
      line([[a,b-7],[a,b+7]],color,1,.66)
    }
  }

  // Deterministic scatter, including the fine stipple on the central sphere.
  let seed = 497
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const dust = Array.from({length: 660}, () => [random()*tau, random(), random(), random()])
  const sun = document.createElement('canvas')
  sun.width = sun.height = 320
  const s = sun.getContext('2d')
  const fill = s.createRadialGradient(106,94,12,163,155,154)
  fill.addColorStop(0,'#ff7043')
  fill.addColorStop(.56,'#ed4522')
  fill.addColorStop(1,'#b02611')
  s.fillStyle = fill
  s.beginPath()
  s.arc(160,160,158,0,tau)
  s.fill()
  s.clip()
  s.fillStyle = '#511b09'
  for (let i=0;i<10000;i++) {
    const u = random()*320, v = random()*320
    s.globalAlpha = .34 * ((u+v)/640)**2
    s.fillRect(u,v,2,2)
  }

  // One second per cycle. A strong beat, a smaller echo, then a quiet interval.
  function heartbeat(time) {
    const phase = time % 1
    function peak(center, width) {
      const d = abs(phase - center) / width
      return d < 1 ? .5 + .5*cos(PI*d) : 0
    }
    return peak(.11,.11) - .19*peak(.22,.06) + .58*peak(.35,.12) - .08*peak(.49,.1)
  }

  function atlas() {
    const pulse = heartbeat(t)
    const swell = 3.4 * heartbeat(t - .08)
    fullStop.style.transform = 'scale(' + (1 + .14*pulse) + ')'
    grid()
    ctx.setLineDash([3,6])
    ring(0,0,264,ink,.43)
    line([[-376,0],[376,0]],ink,.75,.43)
    line([[0,-308],[0,308]],ink,.75,.43)
    ctx.setLineDash([])
    ring(0,0,281,ink,.32,.85)
    tickMarks(284,t*.043)
    // The same pointer rotation is applied to every filament, including the loose particles.
    const yaw = spin + .22 * x + .16 * t
    const pitch = .44 + .11 * sin(.44*t) + tilt + .23*y
    const ca = cos(pitch), sa = sin(pitch)
    function point(u, v, offset=0) {
      const a = u + yaw
      const w = v + u*2 + t*.42
      const twist = 3*u + t*.56
      const tube = 65 + 17*sin(twist+.7) + offset
      const radial = 169 + swell + 18*sin(twist) + tube*cos(w)
      const depth = 59 * cos(twist) + (tube + 15) * sin(w)
      const h = radial*sin(a)
      const z = h * sa + depth * ca
      const perspective = 1120 / (1120-z)
      return [radial*cos(a)*perspective, (h*ca - depth*sa)*perspective, z]
    }

    for (let i = 0; i < 166; i++) {
      const path = []
      const v = tau * (i / 166) + .17*sin(i/166*tau*3+t*.35)
      for (let k = 0; k <= 168; k++) path.push(point(tau*k/168,v))
      const brightness = .44 + .28*cos(v*2+.4)
      line(path,ink,.84, brightness)
    }
    for (let i = 0; i < 54; i++) {
      const path = []
      for (let j = 0; j <= 64; j++) path.push(point(tau*i/54, tau*j/64))
      line(path,ink,.77,.28)
    }
    for (const [u,v,r,w] of dust) {
      const [a,b,z] = point(u + t*.14,v*tau,9 + 71*r*r)
      const size = (.42 + w*w*1.42) * (1 + z*.0018)
      dot(a,b,size, r>.96 ? accent : ink,.27+.57*w)
    }
    // The four registration points are measured from the actual links, even after a locale change.
    anchors.forEach(([a,b], i) => {
      const on = i === picked
      const c = on ? accent : ink
      const theta = Math.atan2(b,a) + .12 * sin(t*.84+i)
      const end = at(theta,205+8*sin(t+i))
      const elbow = [a - Math.sign(a)*35,b]
      line([[a,b],elbow,end], c,on?1.7:1, on?1:.63)
      dot(...end,on?6:3,c)
      if (on) {
        const phase = t%1
        ring(a,b,17 + phase*17,c,1-phase,1.4)
        line([end,[0,0]],accent,1,.77)
        dot(end[0]*(1-phase),end[1]*(1-phase),5,accent)
      }
    })

    // An inclined orbital plane surrounds the torus.
    ctx.save()
    ctx.rotate(-.38+.11*x+.035*sin(t))
    ctx.beginPath()
    ctx.ellipse(0,0,365,113+14*y,0,0,tau)
    ctx.strokeStyle = accent
    ctx.globalAlpha = .87
    ctx.lineWidth = 1.15
    ctx.stroke()
    for (let j=0;j<3;j++) {
      const a = t*.46 + j*2.14
      const p = [365*cos(a),(113+14*y)*sin(a)]
      dot(...p,j===0 ? 8 : 5,paper)
      dot(...p,j===0 ? 6.3 : 3.6, j ? ink : accent)
    }
    ctx.restore()
    const radius = picked >= 0 ? 65 + 6*pulse : 51 + 9*pulse
    focus = [10*x,10*y]
    // The first beat sends one fine wave out into the surrounding filaments.
    const wave = (t%1 - .11) / .64
    if (wave > 0 && wave < 1) {
      const opacity = .48 * Math.min(1, wave*8) * (1-wave)**2
      ring(...focus, (picked >= 0 ? 78 : 60) + 78*wave, accent, opacity, 1.6)
    }
    ctx.globalAlpha = 1
    ctx.drawImage(sun,-radius+10*x,-radius+10*y,radius*2,radius*2)
    if (picked >= 0) {
      const glyph = points[picked].parentElement.querySelector('span').textContent
      ctx.fillStyle = paper
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '500 ' + (glyph.length>7 ? 18 : glyph.length>3 ? 23 : 29) + 'px Arial, sans-serif'
      ctx.fillText(glyph,10*x,10*y,105)
      ring(10*x,10*y,radius+7,accent,.7)
    }
  }

  // Isometric sketches illustrate each project. They are not live measurements.
  function iso(u,v,z) {
    const a = .68 + .08*sin(t*.55)+x*.16
    return [u*cos(a) - v*sin(a), (u*sin(a) + v*cos(a))*(.45+.07*y)-z]
  }

  function block(u,v,width,length,h,solid=false) {
    const base = [[u,v],[u+width,v],[u+width,v+length],[u,v+length]]
    const low = base.map(([a,b]) => iso(a,b,0))
    const top = base.map(([a,b]) => iso(a,b,h))
    for (const side of [1,2]) {
      const k = side+1
      line([low[side],low[k],top[k],top[side]],ink,1.4,1,solid?accent:side===2?paper:ink)
    }
    line(top,ink,1.3,1,solid?accent:paper)
  }

  function stocks() {
    ctx.translate(0,78)
    const heights=[90,145,112,197,177,246,202,267,229,286,274,345]
    const trend=[]
    const selected = Math.floor((t*1.5+4)%12)
    for(let i=0;i<12;i++) {
      const u = (i-6)*49
      const h = heights[i]+sin(i+t*1.7)*15
      block(u,-36,32,76,h,i===selected)
      trend.push(iso(u+16,0,h+48))
    }
    line(trend,accent,3)
    trend.forEach((p,i)=>dot(...p,i===selected?8:4,accent))
    ring(...trend[selected],17,accent,.66,1.6)
    focus = [trend[selected][0],trend[selected][1]+78]
  }

  function surface() {
    function sample(a,b) {
      const h = 100*sin(a*.012+t*.52) * cos(.012*b) + a*.21 + b*.57
      return iso(a,b,h)
    }
    const v = Math.round(18+17*sin(t*.87))
    for (let i=0;i<=36;i++) {
      const a = i*12-216
      const row = [], col = []
      for(let j=-216;j<=216;j+=4) {
        row.push(sample(a,j))
        col.push(sample(j,a))
      }
      line(row,i===v ? accent:ink,i===v?3:1.1)
      line(col,ink,1,.72)
    }
    const p = sample(v*12-216,110*cos(t))
    focus = p
    dot(...p,7,accent)
    ring(...p,15,accent,.8)
  }

  function vision() {
    if(!cat.naturalWidth) return
    ctx.globalAlpha=1
    ctx.drawImage(cat,-390,-226,780,452)
    const sweep=187*sin(t*1.6)
    const trail=ctx.createLinearGradient(0,sweep-60,0,sweep)
    trail.addColorStop(0,'rgba(208,68,35,0)')
    trail.addColorStop(1,'rgba(208,68,35,.22)')
    ctx.fillStyle=trail
    ctx.fillRect(-242,sweep-60,484,60)
    line([[-242,sweep],[242,sweep]],accent,2)
    focus = [242,sweep]
    dot(...focus,7,accent)
    ring(...focus,15,accent,.8)
    for(const [a,b] of [[-129,-3],[126,-2],[0,79]]) {
      ring(a,b,10+sin(t*3)*3,accent,.8,2)
      dot(a,b,3,accent)
    }
  }

  function navigation() {
    for (let j=-240;j<=240;j+=30) {
      line([iso(-240,j,0),iso(240,j,0)],ink,.94,.45)
      line([iso(j,-240,0),iso(j,240,0)],ink,.94,.45)
    }
    block(-246,-246,492,12,65)
    block(-246,-234,12,468,65)
    block(-135,-230,20,197,58)
    block(43,-135,19,271,58)
    const route = [[-190,-170],[-190,60],[-51,60],[-51,-182],[126,-182],[126,165]]
    const progress = (t*.49+2.55)%5
    const j = Math.floor(progress)
    const [u,v] = route[j].map((a,i)=> a + (route[j+1][i]-a)*(progress-j))
    ctx.setLineDash([9,6])
    line(route.map(([a,b])=>iso(a,b,1)),accent,3)
    ctx.setLineDash([])
    const [a,b] = iso(u,v,0)
    ctx.globalAlpha = 1
    ctx.fillStyle=ink
    for(let i=0;i<=36;i+=3) {
      ctx.beginPath()
      ctx.ellipse(a,b-i,30,15,0,0,tau)
      ctx.fillStyle=i===36?accent:ink
      ctx.fill()
    }
    focus = [a,b-36]
    dot(a,b-36,6,paper)
    for(let i=0;i<3;i++) {
      const phase=(t*.55+i/3)%1
      ring(a,b-36,20+phase*84,accent,.8*(1-phase),2)
    }
    block(-160,170,132,20,55)
  }
  function timeline() {
    // Each year lies on the same horizontal scale. The highlighted region marks the internship.
    for(let i=0;i<63;i++) {
      const path=[]
      for (let j=-300;j<=300;j+=4) {
        const a = j/300
        const wave = i*.035+3.6*a+t*.64
        const b = (148+28*x) * cos(wave) * sin(PI*a) + (i-32)*1.3
        path.push([j,b])
      }
      line(path,i%15===0 ? accent : ink,1,.69)
    }
    line([[-320,0],[320,0]],ink,1,.5)
    for (let i=0;i<=4;i++) {
      const a=i*150-300
      ctx.setLineDash([4,7])
      line([[a,0],[a,221]],ink,1,.54)
      ctx.setLineDash([])
      dot(a,0,6,ink)
      label(String(2023+i),a,247,ink,19)
    }
    const study = period === 1
    const left = study ? -300 : 75
    const right = study ? 300 : 99
    const center = (left + right) / 2
    focus = [center + (right-left)*.5*sin(t*(study ? .6 : 1.7)), 0]
    line([[left,0],[right,0]],accent,4)
    dot(...focus,8,accent)
    ring(...focus,17,accent,.83,1.6)
    line([[center,0],[center,-211],[156,-211]],accent,1.5)
    ctx.globalAlpha=1
    ctx.fillStyle=paper
    ctx.fillRect(162,-224,141,26)
    label(study ? '2023 – 2027' : '2025.07 – 09',231,-205,accent,18)
  }

  // Four planes in the same coordinate system as the home atlas.
  // Their apogees are labelled in project order. The selected plane faces the reader.
  const endpoints = []
  function orbits() {
    grid()
    ring(0,0,271,ink,.32)
    tickMarks(276,t*.043)
    const compact = canvas.clientWidth < 250
    endpoints.length = 0
    for (let i=0;i<4;i++) {
      const a = (i-1.5)*PI/4 + .09*x + .045*sin(t*.34)
      const active = i===skill
      const major = 230
      endpoints.push(at(a,major))
      ctx.save()
      ctx.rotate(a)
      const phase = t*.57 + i*1.1 + y*.3
      const minor = 58 + 24*sin(phase)
      for (let j=-10;j<=10;j++) {
        ctx.beginPath()
        ctx.ellipse(0,0,major-j*j*.14, minor + j*2.6, j*.018,0,tau)
        ctx.strokeStyle = active ? accent : ink
        ctx.lineWidth = j===0 ? 2 : 1.1
        ctx.globalAlpha = j===0 ? .87 : (active ? .56 : .29)
        ctx.stroke()
      }
      const q = phase + PI
      dot(major*cos(q),minor*sin(q),active ? 9 : 5,active ? accent : ink)
      ctx.restore()
    }
    endpoints.forEach(([a,b], i) => {
      const active = i===skill
      const color = active ? accent : ink
      const size = compact ? 30 : 14
      dot(a,b,size+4,paper)
      ring(a,b,size,color,1,active ? 2.5 : 1.5)
      dot(a,b,active ? size*.69 : size*.37,color)
      if (active) {
        focus = [a,b]
        const phase = (t*.65)%1
        ring(a,b,size+phase*28,accent,.9*(1-phase),2)
      }
      if (!compact) {
        const tx = a + 58
        line([[a+size+4,b],[tx-20,b]],color,1.3,.85)
        dot(tx,b,16,paper)
        label('0'+(i+1),tx,b+6,color,19)
      }
    })
    ctx.globalAlpha=1
    const r=(compact ? 63 : 45) * (1 + .08*heartbeat(t))
    ctx.drawImage(sun,-r,-r,r*2,r*2)
    ctx.font = 'italic ' + (compact ? 82 : 54) + 'px Newsreader, Georgia, serif'
    ctx.fillStyle = paper
    ctx.textAlign = 'center'
    ctx.fillText('G',-1,r*.42)
  }

  function globe() {
    const angle = t*.25+.46*x
    ring(0,0,240,paper,.38)
    tickMarks(254,-angle*.24,paper)
    for (let j=-26;j<=26;j++) {
      const v = j*PI/54
      const r = cos(v)
      const count = Math.floor(r*126)
      for (let i=0;i<count;i++) {
        const a = i*tau/count + angle
        const depth = r*sin(a)
        const bump = 1+.04*cos(8*v+4*a+t*1.7)
        const u = r*cos(a)*210*bump
        const h = sin(v)*210*bump
        const radius = depth>.1 ? 1.8+depth : 1.1
        dot(u,h,radius,abs(sin(3*a+v+t))>.96?'#ff6846':paper,.55+depth*.39)
      }
    }
    ctx.rotate(-.45)
    const u = 326*cos(t*.76)
    const v = 95*sin(t*.76)
    ctx.beginPath()
    ctx.ellipse(0,0,326,95,0,0,tau)
    ctx.strokeStyle='#ff6846'
    ctx.lineWidth=1.5
    ctx.globalAlpha=1
    ctx.stroke()
    focus = [u*cos(-.45)-v*sin(-.45), u*sin(-.45)+v*cos(-.45)]
    const elapsed = t-broadcast
    for (let i=0;i<3;i++) {
      const wave = elapsed - .19*i
      if (wave>=0 && wave<1.2) ring(u,v,22+120*wave,'#ff6846',1-wave/1.2,2.3)
    }
    dot(u,v,8,'#ff6846')
    ring(u,v,16,'#ff6846',.8,1.8)
  }

  const sketches = {stock:stocks,air:surface,pet:vision,robot:navigation,experience:timeline}
  function render() {
    if (!ctx || !canvas.width || !canvas.height) return
    ctx.setTransform(canvas.width/800,0,0,canvas.height/640,canvas.width/2,canvas.height/2)
    ctx.clearRect(-400,-320,800,640)
    ctx.save()
    if (scene === 'home') atlas()
    else if (scene === 'about') orbits()
    else if (scene === 'contact') globe()
    else {
      grid()
      ring(0,0,277,ink,.15)
      tickMarks(282,t*.043,ink,96)
      sketches[scene]()
    }
    ctx.restore()
  }

  function resize() {
    if (!canvas) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const factor = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w*factor)
    canvas.height = Math.round(h*factor)
    if (scene === 'home') {
      const box = canvas.parentElement.getBoundingClientRect()
      anchors.length = 0
      for (const node of points) {
        const r = node.getBoundingClientRect()
        anchors.push([(r.x+r.width/2-box.x)*800/w-400,(r.y+r.height/2-box.y)*640/h-320])
      }
    }
    render()
  }
  const observer = new ResizeObserver(resize)
  function loop(now) {
    if (!canvas || paused || document.hidden) return
    frame = requestAnimationFrame(loop)
    if (now-previous<1000/48) return
    const dt = Math.min((now-previous)/1000,.055)
    previous=now
    t+=dt
    const ease=1-exp(-dt*5.6)
    x+=(aimX-x)*ease
    y+=(aimY-y)*ease
    if (scene === 'home' && !dragging) {
      spin+=inertia*dt
      inertia*=exp(-dt*3.7)
      tilt*=exp(-dt*1.4)
    }
    render()
  }
  function schedule() {
    cancelAnimationFrame(frame)
    if (canvas && !paused && !document.hidden) frame = requestAnimationFrame(loop)
  }
  document.addEventListener('visibilitychange',schedule)
  document.addEventListener('pointermove', event => {
    if(dragging || event.pointerType === 'touch') return
    aimX=2*event.clientX/innerWidth-1
    aimY=2*event.clientY/innerHeight-1
  }, {passive:true})

  const map = document.querySelector('.map canvas')
  map.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0) return
    map.setPointerCapture(event.pointerId)
    dragging=true
    lastX=event.clientX
    lastY=event.clientY
    start=performance.now()
    inertia=0
  })
  map.addEventListener('pointermove',event=>{
    if(!dragging || !event.isPrimary) return
    const now=performance.now()
    const delta = (event.clientX-lastX)*5/map.clientWidth
    spin+=delta
    tilt=Math.max(-1.1,Math.min(.9,tilt+(event.clientY-lastY)*3/map.clientHeight))
    inertia = Math.min(6,Math.max(-6,delta*1000/Math.max(9,now-start)))
    lastX=event.clientX
    lastY=event.clientY
    start=now
    if (paused) render()
  })
  map.addEventListener('lostpointercapture',()=>{
    if (performance.now()-start > 70) inertia=0
    dragging=false
  })

  return {
    show(next, name) {
      observer.disconnect()
      canvas=next
      scene=name
      ctx=canvas.getContext('2d')
      observer.observe(canvas)
      resize()
      schedule()
    },
    position() {
      const bounds = canvas.getBoundingClientRect()
      return [
        bounds.left + bounds.width * (.5 + focus[0]/800),
        bounds.top + bounds.height * (.5 + focus[1]/640)
      ]
    },
    orbitAt(event) {
      if (scene !== 'about') return -1
      const box = canvas.getBoundingClientRect()
      const u = (event.clientX-box.left)/box.width*800-400
      const v = (event.clientY-box.top)/box.height*640-320
      const radius = Math.min(83, Math.max(32, 19*800/box.width))
      return endpoints.findIndex(([a,b]) => {
        const span = box.width >= 250 ? 62 : 0
        return Math.hypot(Math.max(a-u, u-a-span, 0), v-b) <= radius
      })
    },
    skill(index) {
      skill=index
      if (scene==='about') render()
    },
    period(index) {
      period=index
      if (scene==='experience') render()
    },
    signal() {
      if (!paused) broadcast=t
    },
    select(index) {
      picked=index
      if (paused && scene==='home') render()
    },
    pause(value) {
      paused=value
      schedule()
      if (paused) render()
    }
  }
}
