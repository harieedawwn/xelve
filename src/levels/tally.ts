// The plain board inside Đống: blank paper with ruled lines (no marks).
import * as THREE from 'three'

export function tallyTex() {
  const cv = document.createElement('canvas'); cv.width = 136; cv.height = 96; const g = cv.getContext('2d')!
  g.fillStyle = '#ECEBE6'; g.fillRect(0, 0, 136, 96)
  g.strokeStyle = '#B8B7B1'; g.lineWidth = 1
  for (let y = 8; y < 96; y += 13) { g.beginPath(); g.moveTo(6, y); g.lineTo(130, y); g.stroke() }
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** group origin at the base of the wall so it can settle on the ground */
export function tallyWall() {
  const grp = new THREE.Group(), geo = new THREE.PlaneGeometry(3.4, 2.4)
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tallyTex(), side: THREE.DoubleSide })); m.position.y = 1.2
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x16161a })); e.position.y = 1.2
  grp.add(m, e); return grp
}
