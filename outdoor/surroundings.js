import {southStreet} from './south-street.js'
import * as T from 'three'
import {winterBranches} from './winter-branches.js'

// Photo-matched urban surroundings strictly outside the campus boundary and outer roads.
export function buildSurroundings(scene, plan, closeDetails, pillars) {
  const poly = plan.boundary || []
  const group = new T.Group()
  group.name = 'surrounding-city'
  scene.add(group)

  let seed = 202612
  const rnd = () => (seed = (48271 * seed) % 2147483647) / 2147483647

  function inPoly(x, z) {
    let inside = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j]
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
    }
    return inside
  }
  function segDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz))
  }
  function polyDist(x, z) {
    let best = 1e9
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const d = segDist(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1])
      if (d < best) best = d
    }
    return best
  }
  function southRoadZ(x) {
    if (x >= -18) return 344
    if (x >= -50) return 344 + (-18 - x) / 32 * 4
    if (x >= -125) return 348 + (-50 - x) / 75 * 12
    return 360 + (-125 - x) / 75 * 14
  }
  function hitsRoad(x, z, w, d) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
    const rz = southRoadZ(x)
    if (z1 > rz - 15 && z0 < rz + 15 && x1 > -300 && x0 < 305) return true // 学成路
    if (x1 > 250 && x0 < 301 && z1 > -365 && z0 < 470) return true // 才都大道
    if (z1 > -358 && z0 < -343 && x1 > 45 && x0 < 295) return true // 翰林路
    // 临川大道 NW diagonal corridor
    const rad = Math.hypot(w, d) * 0.42 + 11
    if (segDist(x, z, -194, -233, 94, -434) < rad) return true
    return false
  }
  function canPlace(x, z, w, d, pad = 11) {
    if (hitsRoad(x, z, w, d)) return false
    const pts = [
      [x, z], [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
      [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
      [x, z - d / 2], [x, z + d / 2], [x - w / 2, z], [x + w / 2, z],
    ]
    for (const [px, pz] of pts) {
      if (inPoly(px, pz) || polyDist(px, pz) < pad) return false
    }
    return true
  }

  // Shared materials with procedural facade windows & night glow
  const uNight = { value: 0 }
  const slabMat = new T.MeshLambertMaterial({ color: 0xffffff })
  slabMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight
    s.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvec4 wp4=instanceMatrix*vec4(position,1.0);vWp=wp4.xyz;vWn=normalize(mat3(instanceMatrix)*normal);'
    )
    s.fragmentShader = 'uniform float uNight; varying vec3 vWp; varying vec3 vWn;\n' + s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float isWall = step(abs(vWn.y), 0.5);
      vec2 uv = vec2(vWp.x + vWp.z, vWp.y) / vec2(3.6, 3.1);
      vec2 cell = floor(uv);
      vec2 f = fract(uv);
      float winX = smoothstep(0.18, 0.22, f.x) * (1.0 - smoothstep(0.78, 0.82, f.x));
      float winY = smoothstep(0.22, 0.27, f.y) * (1.0 - smoothstep(0.74, 0.79, f.y));
      float isWin = winX * winY * isWall;
      float hash = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
      float slabBand = 1.0 - smoothstep(0.0, 0.08, abs(f.y - 0.04));
      vec3 glassCol = mix(vec3(0.20, 0.28, 0.34), vec3(0.32, 0.42, 0.48), step(0.5, hash));
      float lit = step(0.62, hash) * uNight;
      glassCol = mix(glassCol, vec3(1.0, 0.78, 0.44), lit);
      diffuseColor.rgb *= 1.0 - slabBand * 0.14 * isWall;
      diffuseColor.rgb = mix(diffuseColor.rgb, glassCol, isWin * 0.88);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.81,.85,.84), .89*smoothstep(65.,320.,cameraPosition.y)*(1.-uNight));`
    ).replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.95, 0.70, 0.34) * (isWin * step(0.66, hash) * uNight * 0.9);`
    )
  }

  // Street-front commercial fascia CanvasTexture (colorful signage + recessed glass)
  const shopCan = document.createElement('canvas')
  shopCan.width = 512; shopCan.height = 64
  const sc = shopCan.getContext('2d')
  const signCols = ['#c2352c', '#1e5d9e', '#2d8b57', '#d97222', '#263952', '#e8e2d5', '#b53848', '#2f6d80']
  for (let i = 0; i < 8; i++) {
    sc.fillStyle = '#202b33'
    sc.fillRect(i * 64, 24, 64, 40)
    sc.fillStyle = '#536875'
    sc.fillRect(i * 64 + 4, 28, 56, 32)
    sc.fillStyle = '#1b242c'
    sc.fillRect(i * 64 + 14, 32, 36, 28)
    sc.fillStyle = signCols[(i + 1) % signCols.length]
    sc.fillRect(i * 64 + 1, 2, 62, 20)
    sc.fillStyle = 'rgba(255,255,255,0.72)'
    sc.fillRect(i * 64 + 10, 9, 44, 6)
  }
  const shopTex = new T.CanvasTexture(shopCan)
  shopTex.colorSpace = T.SRGBColorSpace
  shopTex.wrapS = T.RepeatWrapping
  shopTex.repeat.set(3, 1)
  const shopMat = new T.MeshLambertMaterial({ map: shopTex })
  const plainMat = new T.MeshLambertMaterial({ color: 0xffffff })

  // Buckets for InstancedMeshes
  const slabs = []   // { x, y, z, w, h, d, col, ry? }
  const solids = []  // plain roofs, balconies, awnings, penthouses, hipped roofs
  const hipped = []  // pitched red roof caps (ConeGeometry 4 sides)
  const shops = []   // ground-floor shop strips

  const addSlab = (x, z, w, d, h, col, y0 = 0, ry = 0) => {
    slabs.push({ x, y: y0 + h / 2 - 1.7, z, w, h, d, col, ry })
  }
  const addSolid = (x, z, w, d, h, col, y0 = 0, ry = 0) => {
    solids.push({ x, y: y0 + h / 2 - 1.7, z, w, h, d, col, ry })
  }
  const addHip = (x, z, w, d, h, col, y0 = 0) => {
    hipped.push({ x, y: y0 + h / 2 - 1.7, z, w, h, d, col })
  }
  const addShop = (x, z, w, d, h = 4.4, ry = 0) => {
    shops.push({ x, y: h / 2 - 1.7, z, w, h, d, ry })
  }

  // Helper: ~12F warm dusty-terracotta residential-over-shop slab along 学成路 (Fig. 1 red-circled style)
  function addSouthShopSlab(x, z, w, d, h, ry = 0) {
    if (!canPlace(x, z, w, d, 10)) return
    const cr = Math.cos(ry), sr = Math.sin(ry)
    addShop(x, z, w + 0.3, d + 0.3, 4.2, ry)
    addSolid(x, z, w + 0.9, d + 0.9, 0.35, 0xc8cbc9, 4.2, ry)
    addSlab(x, z, w, d, h - 4.55, 0xbc6747, 4.55, ry)
    const nCol = Math.max(2, Math.floor(w / 14))
    for (let i = 0; i < nCol; i++) {
      const dx = -w / 2 + (i + 0.5) * (w / nCol)
      const bx = x + dx * cr, bz = z - dx * sr
      addSlab(bx, bz, 3.4, d + 0.55, h - 4.55, 0xdfe3e6, 4.55, ry)
      addSolid(bx, bz, 3.6, 4.2, 2.2, 0xcfd4d9, h, ry)
    }
    addSolid(x, z, w + 0.55, d + 0.55, 0.55, 0xe2e5e8, h, ry)
  }

  // Helper: Warm muted residential high-rise with windowed balcony stacks (no candy-cane stripes!)
  function addBrickHighRise(x, z, w, d, h) {
    if (!canPlace(x, z, w, d, 12)) return
    addSlab(x, z, w, d, h, 0x9e5544)
    for (const dx of [-w * 0.28, 0, w * 0.28]) {
      addSlab(x + dx, z, 3.8, d + 0.65, h - 0.8, 0xdce0e4, 0.8)
      addSolid(x + dx, z, 4.2, d * 0.55, 2.4, 0xd3d8dc, h)
    }
    addSolid(x, z, w + 0.6, d + 0.6, 0.8, 0xdadce0, h - 0.3)
  }

  // === ZONE 1: SOUTH ACROSS 学成路 — 3-Tier Height Layout (Fig. 1) ===
  // Row 1: Uniform tall ~12F street-facing terracotta slabs ALL along 学成路 (red-circled style)
  addSouthShopSlab(-14, 372, 54, 14, 37.5, 0)
  const street = southStreet(group,addSolid,addSlab,closeDetails,pillars)
  addSouthShopSlab(224, 372, 46, 14, 37.5, 0)
  addSouthShopSlab(-78, 381, 56, 14, 37.5, -0.155)
  addSouthShopSlab(-142, 392, 56, 14, 38.0, -0.175)
  addSouthShopSlab(-206, 404, 56, 14, 37.5, -0.180)
  addSouthShopSlab(-266, 415, 50, 14, 37.0, -0.180)
  // Detailed 3D bus stop shelter (公交站台) grounded on the south canal sidewalk (z = 329.7).
  const busStop = new T.Group()
  busStop.name = 'south-bus-stop'
  const bsSteel = new T.MeshLambertMaterial({ color: 0x2d3a42 })
  const bsTeal = new T.MeshLambertMaterial({ color: 0x1e6f78 })
  const bsPlat = new T.MeshLambertMaterial({ color: 0xd4d6d2 })
  const bsGlass = new T.MeshLambertMaterial({ color: 0x9ec5cc, transparent: true, opacity: 0.65 })
  const bsWood = new T.MeshLambertMaterial({ color: 0xb37845 })
  const bsLightMat = new T.MeshStandardMaterial({ color: 0xfff2cf, emissive: 0xffe4a0, emissiveIntensity: 0.15, roughness: 0.3 })
  const bsBox = (w, h, d, mat, x, y, z) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    m.castShadow = true
    m.receiveShadow = true
    busStop.add(m)
    return m
  }
  // Raised boarding platform (y = 0.00 .. 0.14)
  bsBox(10.4, 0.14, 2.5, bsPlat, 46.0, 0.07, 329.7)
  // 3 rear columns & cantilevered roof arms
  for (const bx of [41.8, 46.0, 50.2]) {
    bsBox(0.16, 2.75, 0.16, bsSteel, bx, 0.14 + 2.75 / 2, 328.9)
    bsBox(0.14, 0.12, 2.25, bsSteel, bx, 2.78, 329.9)
  }
  // Cantilevered canopy, teal front fascia trim, skylight panes & recessed ceiling lights
  bsBox(9.6, 0.14, 2.45, bsSteel, 46.0, 2.86, 329.85)
  bsBox(9.64, 0.16, 0.10, bsTeal, 46.0, 2.86, 331.08)
  for (const gx of [43.9, 48.1]) {
    bsBox(3.75, 0.05, 1.85, bsGlass, gx, 2.94, 329.85)
    bsBox(2.2, 0.05, 0.22, bsLightMat, gx, 2.77, 329.75)
  }
  // Illuminated route-map & transit lightbox CanvasTexture
  const lbCan = document.createElement('canvas')
  lbCan.width = 512; lbCan.height = 256
  const lbc = lbCan.getContext('2d')
  lbc.fillStyle = '#f5f7f8'; lbc.fillRect(0, 0, 512, 256)
  lbc.fillStyle = '#1e6f78'; lbc.fillRect(0, 0, 512, 54)
  lbc.fillStyle = '#ffffff'; lbc.font = 'bold 26px sans-serif'
  lbc.fillText('临川一中站  LINCHUAN NO.1', 20, 36)
  const routes = [['1路', '#c8342d'], ['7路', '#1e5d9e'], ['15路', '#2d8b57'], ['22路', '#d97222'], ['B1路', '#263952']]
  routes.forEach(([label, col], idx) => {
    const ry = 76 + idx * 34
    lbc.fillStyle = col; lbc.fillRect(18, ry, 58, 24)
    lbc.fillStyle = '#fff'; lbc.font = 'bold 16px sans-serif'
    lbc.fillText(label, 28, ry + 18)
    lbc.strokeStyle = '#9aa8b2'; lbc.lineWidth = 3
    lbc.beginPath(); lbc.moveTo(92, ry + 12); lbc.lineTo(486, ry + 12); lbc.stroke()
    for (let s = 0; s < 8; s++) {
      lbc.fillStyle = s === 3 ? '#d6302a' : '#1e6f78'
      lbc.beginPath(); lbc.arc(102 + s * 54, ry + 12, s === 3 ? 6 : 4, 0, Math.PI * 2); lbc.fill()
    }
  })
  const lbTex = new T.CanvasTexture(lbCan)
  lbTex.colorSpace = T.SRGBColorSpace
  const lbMat = new T.MeshStandardMaterial({ map: lbTex, emissive: 0xffffff, emissiveMap: lbTex, emissiveIntensity: 0.12, roughness: 0.35 })
  for (const lx of [43.9, 48.1]) {
    bsBox(3.74, 1.78, 0.14, bsSteel, lx, 1.52, 328.96)
    bsBox(3.52, 1.58, 0.17, lbMat, lx, 1.52, 328.96)
  }
  // Wooden waiting bench (right bay)
  for (const bx of [46.8, 48.1, 49.4]) {
    bsBox(0.10, 0.34, 0.42, bsSteel, bx, 0.31, 329.45)
  }
  for (const sz of [329.31, 329.45, 329.59]) {
    bsBox(3.2, 0.06, 0.11, bsWood, 48.1, 0.48, sz)
  }
  // Standing bus route pole sign (east end)
  const bsPole = new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 2.95, 10), bsSteel)
  bsPole.position.set(51.4, 1.5, 330.5)
  bsPole.castShadow = true
  busStop.add(bsPole)
  const psCan = document.createElement('canvas')
  psCan.width = 128; psCan.height = 192
  const psc = psCan.getContext('2d')
  psc.fillStyle = '#ffffff'; psc.fillRect(0, 0, 128, 192)
  psc.fillStyle = '#1e5d9e'; psc.fillRect(0, 0, 128, 66)
  psc.fillStyle = '#ffffff'; psc.font = 'bold 26px sans-serif'; psc.fillText('临川一中', 12, 42)
  psc.fillStyle = '#1e6f78'; psc.fillRect(18, 84, 92, 54)
  psc.fillStyle = '#ffffff'; psc.font = 'bold 22px sans-serif'; psc.fillText('BUS', 40, 120)
  psc.fillStyle = '#c8342d'; psc.fillRect(10, 152, 108, 22)
  const psTex = new T.CanvasTexture(psCan)
  psTex.colorSpace = T.SRGBColorSpace
  const psMat = new T.MeshLambertMaterial({ map: psTex })
  bsBox(0.62, 0.95, 0.08, psMat, 51.4, 2.15, 330.5)
  // Two-compartment street trash bin (west end)
  bsBox(0.72, 0.92, 0.42, bsSteel, 40.7, 0.60, 329.4)
  bsBox(0.32, 0.06, 0.44, bsTeal, 40.53, 1.08, 329.4)
  bsBox(0.32, 0.06, 0.44, new T.MeshLambertMaterial({ color: 0x2d8b57 }), 40.87, 1.08, 329.4)
  group.add(busStop)
  // Leave gaps behind the shopfronts and keep only a few distant towers.
  const lowPalette = [0xd6ccb8, 0xcab9a4, 0xd4d2cc, 0xc28a74, 0xc8bfb2]
  for (const [x, setback] of [[-248, 49], [-191, 49], [-104, 72], [-42, 72], [45, 44], [141, 61], [205, 61]]) {
    const z = southRoadZ(x) + 28 + setback
    const w = 34 + rnd() * 6, d = 12.5, h = 21 + rnd() * 2.5
    const ry = x < -30 ? -0.16 : 0
    if (!canPlace(x, z, w, d, 12)) continue
    addSlab(x, z, w, d, h, lowPalette[Math.floor(rnd() * lowPalette.length)], 0, ry)
    addSolid(x, z, w + 0.5, d + 0.5, 0.45, 0xdcdfe2, h, ry)
  }
  for (const [x, z, h] of [[-220, 536, 59], [-162, 531, 65], [-14, 489, 54], [101, 528, 73], [164, 516, 68]]) {
    addSlab(x, z, 29, 17, h, rnd() > 0.5 ? 0xc9beae : 0xb8c0c4)
  }

  // West: narrow gables face the street, stacked enclosed balconies face south.
  const ivory=0xe3dfd4, smoke=0x526369, stone=0xbcb8ae
  const westX=z=>-282+.267*z
  for(let i=0;i<15;i++){
    const z=-83+i*27, x=westX(z), floors=i<11?7:9+i%3
    const h=floors*3.1, brick=i<11?0xab7062:0xdac6a3
    for(const end of [x,x-61]){
      addSolid(end-25,z,58,24,.12,0x8a8983)
      addSlab(end-24,z,48,13,h,ivory)
      addSolid(end-24,z,48.5,13.6,.45,0x767674,h)
      addSolid(end-17,z,6,5,2,stone,h+.45)
      for(let b=0;b<4;b++){
        addSolid(end-5-b*11,z+4,2.6,1.85,.45,0x526573,h+.46)
        addSolid(end-5-b*11,z+3,2.7,.56,.78,ivory,h+.46)
      }
      for(const side of [-1,1]){
        addSolid(end+.12,z+side*4.6,.35,3.9,h-2,brick)
        addSolid(end-1.7,z+side*6.56,3.6,.24,h-2,brick)
      }
      for(let j=0;j<floors;j++){
        const y=j*3.1
        addSolid(end+.21,z,.48,3.65,.38,ivory,y)
        addSolid(end+.49,z,.12,2.54,1.82,smoke,y+.75)
        addSolid(end+.56,z,.08,.12,1.84,stone,y+.74)
        for(let b=0;b<5;b++){
          const u=end-5.6-b*9.5
          addSolid(u,z+7,6.8,1.34,3.08,ivory,y)
          addSolid(u,z+7.7,6.46,.12,1.82,smoke,y+.86)
          for(const dx of [-1.6,0,1.6])addSolid(u+dx,z+7.79,.09,.08,1.85,stone,y+.85)
        }
      }
    }
    // Leave breaks for the side streets.
    const width=i%4===2?18:27.9
    addShop(x+5.6,z,width,5.8,4.25,-1.31)
    addSolid(x+5.6,z,width,6.15,.35,stone,4.25,-1.31)
    addSolid(x+8.46,z-.76,width-.1,.22,1.05,0x49545b,3.16,-1.31)
    addSolid(x+12,z,27.94,11,.10,0x99968c,0,-1.31)
    if(i%2===0)addSlab(x-140,z,26,16,40+i%3*9,0xcfc9bd)
  }

  // === ZONE 3: NORTH SIDE BEHIND 信息大楼 / 食堂 / 风雨操场 (Photos 4, 6, 8) ===
  // L-shaped residential frontage outside the dormitory wall. Local +v faces campus.
  function housing(x,z,side,bays,floors,tile,rounded=false){
    const length=bays*5, h=floors*3.12+1.7
    function part(u,v,w,d,height,col,y,angle=0){
      addSolid(x+(side?v:u),z+(side?-u:v),w,d,height,col,y,angle+side*Math.PI/2)
    }
    part(0,-7,length,14,h,tile,0)
    part(0,-7,length+.38,14.38,.23,0x86827e,h)
    part(-length*.28,-8,5,4,1.85,tile,h)
    part(0,-7,length+.1,13.9,.14,0x686865,h+.24)
    const frame=0xbdbcb4
    for(let f=0;f<floors;f++){
      const y=2.6+f*3.12
      for(let i=0;i<bays;i++){
        const u=(i+.5)*5-length/2,depth=i%3===1?.16:.76
        const pane=[0x60787c,0x536369,0x708583,0x465659][(f*7+i*3+bays)%4]
        part(u,depth/2,4.96,depth,3.11,tile,y-.9)
        part(u,depth+.04,4.62,.1,1.91,pane,y)
        for(let j=-2;j<=2;j++)part(u+j*.78,depth+.115,.047,.07,1.92,frame,y)
        part(u,depth+.12,4.64,.08,.055,frame,y+1.43)
        part(u,depth+.12,4.9,.28,.11,0x918677,y-.1)
        for(let line=0;line<6;line++)part(u,depth+.012,4.93,.027,.018,0xa59889,y-.84+.125*line)
        if(i%3===1){
          for(let j=-10;j<=10;j++)part(u+j*.215,.38,.028,.04,1.88,0x8b8a83,y)
          part(u-1.55,.68,.94,.55,.68,0xe1ded3,y+.09)
          part(u-1.55,.97,.55,.05,.47,0x545c60,y+.19)
        }
      }
      if(rounded){
        for(const dz of [4.1,8.8,12.2]){
          addSolid(x+length/2+.04,z-dz,.1,2.8,1.94,0x53656b,y)
          for(let k=-3;k<=3;k++)addSolid(x+length/2+.13,z-dz+k*.4,.06,.038,1.94,frame,y)
          addSolid(x+length/2+.13,z-dz,.06,2.8,.05,frame,y+1.38)
        }
        for(let j=0;j<12;j++){
          const a=(j+.5)*Math.PI/24,r=2.25
          for(const [bottom,dh,col] of [[-.9,.9,tile],[0,1.91,0x58676b],[1.91,.31,tile]]){
            part(length/2-1.6+r*Math.sin(a),-1.3+r*Math.cos(a),.315,.15,dh,col,y+bottom,a)
          }
        }
      }
    }
  }
  housing(111,-126,0,6,6,0xd9d5c8)
  housing(143,-126,0,6,7,0xc7afa4,true)
  for(let i=0;i<5;i++)housing(158,-156-29*i,1,5,6+i%2,[0xc7afa4,0xccc9bf,0xc8bfb1][i%3])

  // Low residential blocks parallel to the north wall, with recessed window bands.
  for(const [x,z,w,slope,floors] of [
    [-78,-100,26,.257,6],[-50,-107,28,.257,7],[-19,-113,31,.161,6],
    [15,-118.5,34,.161,7],[50,-124,33,.161,6],[80,-130,25,.36,6]
  ]){
    const a=Math.atan(slope),h=floors*3.15+1.7
    const face=(u,v,width,depth,height,color,y)=>addSolid(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a),width,depth,height,color,y,a)
    face(0,0,w,13,h,0xc9c6bb,0)
    face(0,0,w+.5,13.6,.36,0x737674,h)
    face(-w*.29,0,4.6,5,1.6,0xaba69a,h+.36)
    for(let j=0;j<floors;j++){
      const y=2.54+j*3.15
      face(0,6.56,w-1,.16,1.97,0x465857,y)
      face(0,6.75,w,.58,.16,0xe3ded0,y-.16)
    }
    for(let u=1;u<w;u+=3.15)face(u-w/2,6.69,.16,.22,h,0xbfbdb2,0)
    face(w*.31,6.9,2.65,1.3,h+.32,0xadaea8,0)
  }

  // North: angled street front follows the two fence lines around the tennis courts.
  const taupe=[0xc1afa2,0xd4c8b5,0xb3b1a8,0xc9b5ac]
  for(const [x,z,a,w,floors,k] of [
    [-286,-112,.61,29,6,3],[-257,-126,.44,27,6,2],[-230,-139,.44,30,7,0],[-201,-153,.44,31,7,0],
    [-170,-165,.06,28,7,3],[-134,-151,-1.06,21,6,2],[-121,-129,-1.06,23,8,1],
    [-108,-106,-1.06,26,7,2]
  ]){
    const h=4+floors*3.1, c=Math.cos(a), s=Math.sin(a)
    const part=(u,v,b,d,t,col,y)=>addSolid(x+c*u+s*v,z-s*u+c*v,b,d,t,col,y,a)
    part(0,3,w,23,.09,0x99948a,0)
    addShop(x,z,w,13,4,a)
    addSlab(x,z,w,13,h-4,k===1?0xe0bd81:taupe[k],4,a)
    part(0,0,w+.6,13.6,.42,0x827977,h)
    part(-w*.28,-1,5,5,1.7,stone,h+.42)
    for(let b=0;b<3;b++){
      const u=(b-1)*w/3, width=w/3-1.3
      part(u,7,width,1.22,h-4,taupe[k],4)
      for(let j=0;j<floors;j++){
        const y=4+j*3.1
        part(u,7.68,width-.26,.15,1.85,(j+b)%3?0x45595a:0x687574,y+.84)
        part(u,7.82,width,.38,.15,ivory,y+.68)
        for(const dx of [-.25,0,.25])part(u+dx*width,7.8,.09,.1,1.85,stone,y+.84)
        if((b+j)%3===0)part(u+width*.32,8,.89,.56,.59,ivory,y+.1)
      }
    }
  }
  for(const [x,z,w,h] of [[-318,-111,23,21],[-304,-144,36,20],[-260,-161,37,24],[-104,-159,24,21],[-82,-141,32,18],[-50,-135,26,22],[-17,-137,30,19],[18,-139,31,24],[54,-142,30,19]]){
    addSlab(x,z,w,12,h,taupe[h%4])
    addSolid(x,z,w+.5,12.6,.5,0x796e68,h)
  }
  // Staggered second and third rows leave lanes between the apartment blocks.
  for(let row=0;row<4;row++){
    for(let i=0;i<10;i++){
      const x=-272+i*39+row%2*8, z=-190-row*26+Math.min(35,Math.max(0,x+140)*.24)
      const h=16+(i+row*3)%5*3.1
      if(!canPlace(x,z,35,15,6))continue
      addSolid(x,z,38,24,.08,0x99968c)
      addSlab(x,z,34,14,h,taupe[(i+row)%4])
      addSolid(x,z,34.6,14.5,.45,0x827a74,h)
      addSolid(x+8,z,5,4,1.8,stone,h+.45)
    }
  }
  // Northern High-Rise Horizon (Photo 8 top skyline)
  for (const [nx, nz, w, d, h, col] of [
    [-142, -302, 42, 14, 52, 0xe6e8ea],
    [-82, -302, 42, 14, 52, 0xe2e4e6],
    [10, -316, 44, 15, 58, 0x465360],
    [72, -316, 44, 15, 58, 0x495663],
    [134, -316, 44, 15, 58, 0x45515e],
  ]) {
    if (canPlace(nx, nz, w, d, 16)) {
      addSlab(nx, nz, w, d, h, col)
      addSolid(nx, nz, w + 0.6, d + 0.6, 1.2, col === 0x465360 || col === 0x495663 || col === 0x45515e ? 0x36414c : 0xd0d5da, h)
      addSolid(nx, nz, w * 0.35, d * 0.5, 3.0, 0xcad0d6, h + 1.0)
    }
  }
  // Far-NE & far-north skyline behind 翰林路
  for (let x = -210; x <= 440; x += 146) {
    const z = -395 - rnd() * 55
    const w = 26 + rnd() * 16, d = 15 + rnd() * 6, h = 58 + rnd() * 30
    if (canPlace(x, z, w, d, 18)) {
      addSlab(x, z, w, d, h, [0xd7d9dc, 0xc8c2b7, 0xb6bec4, 0xcab2a0][Math.floor(rnd() * 4)])
      addSolid(x, z, w * 0.45, d * 0.55, 3.2, 0xcfd5da, h)
    }
  }

  // East: shop podium, cream low-rise homes with slate dormers, then towers.
  for(let i=0;i<20;i++){
    const z=-268+i*30, blue=i>=7&&i<=14
    const floors=blue?4:6+i%3, h=5+floors*3.1, w=blue?19:26
    addSolid(354,z,104,29.98,.09,0xa59f92)
    addShop(320,z,29.94,19,4.65,Math.PI/2)
    addSolid(320,z,30,19.6,.35,ivory,4.65)
    addSlab(320,z,15,w,h-5,blue?0xe0d5b9:taupe[i%4],5)
    if(blue){
      addSolid(320,z,16,w+1,.32,ivory,h)
      addHip(320,z,16,w+1,3.85,0x53697c,h+.32)
      for(const side of [-1,1]){
        addSolid(313.6,z+side*4,2.5,3,1.9,ivory,h+.32)
        addSolid(312.3,z+side*4,.12,1.64,1.37,smoke,h+.5)
        addHip(313.6,z+side*4,3.1,3.5,1,0x44586a,h+2.22)
      }
    }else{
      addSolid(320,z,15.6,w+.6,.45,0x766961,h)
      for(let j=0;j<floors;j++){
        addSolid(312,z,1.25,w-4,2.9,ivory,5+j*3.1)
        addSolid(311.3,z,.18,w-5,1.85,smoke,5.8+j*3.1)
      }
      for(let b=-2;b<=2;b++)addSolid(311.1,z+b*4,.35,.28,h-5,stone,5)
    }
    addSlab(353,z,31,15,18+i%3*3,taupe[i%4])
    for(const x of [395,454]){
      if((i+(x===454?2:0))%6===0)continue
      const tz=z+(x===454?12:0), top=44+((i*7+x)%11)*3.1
      addSlab(x,tz,20,24,top,[0xd9d5cc,0xd5c4b7,0xc9c7c0][i%3])
      for(const side of [-1,1]){
        addSlab(x-10,tz+side*8,3,6,top+1,0xb7ac9e)
        addSolid(x-11.7,tz+side*5,.5,1.35,top,smoke)
      }
      addSolid(x,tz,21,25,.55,stone,top)
      addSolid(x,tz,9,11,3,stone,top+.55)
    }
  }

  // Build InstancedMeshes cleanly
  function commit(list, geo, mat, cast = false) {
    if (!list.length) return null
    const im = new T.InstancedMesh(geo, mat, list.length)
    const m4 = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), c = new T.Color()
    list.forEach((b, i) => {
      p.set(b.x, b.y, b.z)
      q.setFromAxisAngle(new T.Vector3(0, 1, 0), b.ry || 0)
      s.set(b.w, b.h, b.d)
      m4.compose(p, q, s)
      im.setMatrixAt(i, m4)
      if (b.col !== undefined) im.setColorAt(i, c.setHex(b.col))
    })
    im.receiveShadow = true
    im.castShadow = cast
    group.add(im)
    return im
  }
  const boxGeo = new T.BoxGeometry(1, 1, 1)
  const hipGeo = new T.CylinderGeometry(.42, .71, 1, 4).rotateY(Math.PI / 4)
  plainMat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight
    s.fragmentShader = 'uniform float uNight;\n' + s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.78),.90*smoothstep(65.,320.,cameraPosition.y)*(1.-uNight));')
  }
  commit(slabs, boxGeo, slabMat, true)
  // Isolate facade trim by block so off-screen streets can be culled.
  const blocks = new Map()
  for (const item of solids) {
    const key = Math.floor(item.x / 130) + ',' + Math.floor(item.z / 130)
    if (!blocks.has(key)) blocks.set(key, [])
    blocks.get(key).push(item)
  }
  for (const items of blocks.values()) commit(items, boxGeo, plainMat, false)
  commit(hipped, hipGeo, plainMat, false)
  commit(shops, boxGeo, shopMat, false)

  // === OUTER BOULEVARD & PERIMETER STREET TREES (2 draw calls) ===
  const bTrees = []
  const pushT = (x, z, h = 8.2) => {
    if (!inPoly(x, z)) bTrees.push({ x, z, h })
  }
  for (let x = -230; x <= 250; x += 15) {
    if (x < 60 || x > 148) pushT(x, 362, 7.8 + rnd() * 2.2) // 学成路 south curb
  }
  for(const x of [65,80,94,117,132,146]) pushT(x,360,5.6)
  for(const x of [99,111]) pushT(x,384,7.2)
  for (let z = -310; z <= 350; z += 16) {
    if (z < 12 || z > 62) pushT(250, z, 8.2 + rnd() * 2.0)  // 才都大道 west curb
    pushT(299, z, 8.2 + rnd() * 2.0)                        // 才都大道 east curb
  }
  for (let i = 0; i < 18; i++) {
    const t = i / 17
    pushT(-182 - t * 110, 315 - t * 412, 8.0 + rnd() * 2.2)  // Outer west river bank
  }
  for(let z=-84;z<293;z+=8)pushT(westX(z)+18,z,9+rnd()*3)
  for(let z=-240;z<320;z+=11)pushT(305,z,8+rnd()*2)
  let setSeason=()=>{},setSnow=()=>{}
  if (bTrees.length) {
    const tTrunks = new T.InstancedMesh(new T.CylinderGeometry(0.16, 0.26, 1, 7), new T.MeshLambertMaterial({ color: 0x4d3b2c }), bTrees.length)
    const tCrowns = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), bTrees.length * 3)
    const dummy = new T.Object3D(), col = new T.Color()
    const greens = [0x315f34, 0x43743b, 0x2c5633, 0x568743]
    bTrees.forEach(({ x, z, h }, i) => {
      dummy.position.set(x, h * 0.28, z); dummy.scale.set(1, h * 0.56, 1); dummy.updateMatrix()
      tTrunks.setMatrixAt(i, dummy.matrix)
      const offsets = [[0, 0.72, 0, 0.34, 0.27], [-0.17, 0.65, 0.14, 0.25, 0.22], [0.16, 0.68, -0.14, 0.24, 0.21]]
      offsets.forEach(([ox, oy, oz, sr, sy], k) => {
        dummy.position.set(x + h * ox, h * oy, z + h * oz)
        dummy.scale.set(h * sr, h * sy, h * sr)
        dummy.updateMatrix()
        tCrowns.setMatrixAt(i * 3 + k, dummy.matrix)
        tCrowns.setColorAt(i * 3 + k, col.setHex(greens[(i + k) % greens.length]))
      })
    })
    const crowns=tCrowns.instanceMatrix.array.slice()
    let bare
    setSeason=season=>{
      const winter=season==='winter'
      if(winter&&!bare){
        bare=winterBranches(bTrees.filter((_,i)=>i%3).map(({x,z,h})=>[x,z,h]))
        group.add(bare.mesh)
      }
      if(bare)bare.mesh.visible=winter
      const colors=season==='autumn'?[0xa46528,0xce912e,0xb65021,0xe8bd57]:
        season==='summer'?[0x28572c,0x366931,0x1d492c,0x467735]:greens
      tCrowns.instanceMatrix.array.set(crowns)
      for(let i=0;i<tCrowns.count;i++){
        const tree=Math.floor(i/3)
        if(winter&&tree%3)tCrowns.instanceMatrix.array.fill(0,i*16,i*16+16)
        tCrowns.setColorAt(i,col.setHex((tree%3?colors:greens)[(tree+i%3)%4]))
      }
      tCrowns.instanceMatrix.needsUpdate=tCrowns.instanceColor.needsUpdate=true
    }
    setSnow=amount=>{
      if(!bare?.mesh.visible)return
      bare.frost(amount)
      const snow=new T.Color(0xd8e2ed)
      for(let i=0;i<tCrowns.count;i+=9)for(let j=0;j<3;j++){
        tCrowns.setColorAt(i+j,col.setHex(greens[(i/3+j)%4]).lerp(snow,amount*(j?.34:.66)))
      }
      tCrowns.instanceColor.needsUpdate=true
    }
    group.add(tTrunks, tCrowns)
  }

  return {
    setSeason,setSnow,
    setTheme(i) {
      uNight.value = i === 2 ? 1.0 : i === 1 ? 0.28 : 0.0
      street.emissiveIntensity = uNight.value * .78
      lbMat.emissiveIntensity = i === 2 ? 0.78 : i === 1 ? 0.35 : 0.12
      bsLightMat.emissiveIntensity = i === 2 ? 1.15 : i === 1 ? 0.45 : 0.15
    },
  }
}
