// The check page's plain three.js test: one red square, drawn once, and the results written into the page.
import * as THREE from "three";
export function plainThree(host: HTMLElement): string {
  try {
    const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
    r.setSize(200, 120);
    host.appendChild(r.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#ff3355");
    const cam = new THREE.PerspectiveCamera(50, 200 / 120, 0.1, 10); cam.position.z = 3;
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#33ff88" })));
    r.render(scene, cam);
    return `three ${THREE.REVISION} drew`;
  } catch (e) { return `three failed: ${String(e)}`; }
}
