// M143: the receipt as a real 3D slip (pmndrs/react-three-fiber with drei), on the proven result only. Its lines are the
// receipt's own (passed in). drei's Text needs a .ttf (public/fx/geist-mono.ttf). Still with Reduce Motion: one frame.
import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, RoundedBox, Text } from "@react-three/drei";
import type { Group } from "three";
import { token, useStill } from "./still.ts";

function Slip({ lines, still }: { lines: string[]; still: boolean }) {
  const g = useRef<Group>(null);
  useFrame((s) => {
    if (still || !g.current) return;
    g.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.5) * 0.35 + s.pointer.x * 0.25;
    g.current.rotation.x = -0.12 + s.pointer.y * -0.12;
  });
  const ok = token("--ok", "#34D399");
  const body = (
    <group ref={g}>
      <RoundedBox args={[2.2, 3.1, 0.03]} radius={0.02} smoothness={4}><meshStandardMaterial color="#f4f3ee" roughness={0.85} /></RoundedBox>
      {lines.slice(0, 10).map((t, i) => <Text key={i} position={[-0.9, 1.25 - i * 0.26, 0.02]} anchorX="left" font="./fx/geist-mono.ttf" fontSize={i === 0 ? 0.17 : 0.12}
        color="#16161a" letterSpacing={0.02} maxWidth={1.9}>{t}</Text>)}
      <mesh position={[0.6, -1.3, 0.025]} rotation={[0, 0, -0.25]}><ringGeometry args={[0.26, 0.31, 48]} /><meshBasicMaterial color={ok} /></mesh>
    </group>
  );
  return still ? body : <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.4}>{body}</Float>;
}

export default function ReceiptSlip({ lines }: { lines: string[] }) {
  const still = useStill();
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 40 }} dpr={[1, 2]} frameloop={still ? "demand" : "always"} gl={{ preserveDrawingBuffer: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
      <ambientLight intensity={0.7} /><directionalLight position={[3, 4, 5]} intensity={1.4} />
      <Suspense fallback={null}><Slip lines={lines} still={still} /></Suspense>
      <ContactShadows position={[0, -1.85, 0]} opacity={0.35} blur={2.6} scale={7} />
    </Canvas>
  );
}
