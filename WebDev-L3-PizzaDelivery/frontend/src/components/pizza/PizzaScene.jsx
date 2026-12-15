import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls, Sparkles } from "@react-three/drei";
import { useRef } from "react";
import SceneErrorBoundary from "./SceneErrorBoundary";

const toppingPositions = [
  [-0.55, 0.18, 0.48],
  [0.5, 0.38, 0.42],
  [0.05, -0.42, 0.46],
  [-0.38, -0.58, 0.42],
  [0.62, -0.26, 0.44],
  [0.02, 0.68, 0.4],
];

function Pizza({ vegetables, cheese }) {
  const group = useRef(null);

  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.12;
  });

  const cheeseColor =
    cheese === "cheddar"
      ? "#f2a900"
      : cheese === "parmesan"
        ? "#f4d795"
        : cheese === "four-cheese"
          ? "#f4c85a"
          : "#ffd66b";

  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.25}>
      <group ref={group} rotation={[0.55, 0, 0]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[1.75, 1.85, 0.25, 64]} />
          <meshStandardMaterial color="#b86626" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[1.58, 1.62, 0.13, 64]} />
          <meshStandardMaterial color="#d84727" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.23, 0]} receiveShadow>
          <cylinderGeometry args={[1.48, 1.48, 0.08, 64]} />
          <meshStandardMaterial color={cheeseColor} roughness={0.55} />
        </mesh>
        {vegetables.slice(0, 6).map((vegetable, index) => (
          <mesh
            key={vegetable}
            position={toppingPositions[index]}
            rotation={[Math.PI / 2, 0, index * 0.7]}
            castShadow
          >
            {vegetable === "mushroom" ? (
              <sphereGeometry args={[0.17, 20, 20]} />
            ) : vegetable === "olive" ? (
              <torusGeometry args={[0.14, 0.055, 12, 24]} />
            ) : (
              <sphereGeometry args={[0.15, 20, 20]} />
            )}
            <meshStandardMaterial
              color={
                vegetable === "jalapeno" || vegetable === "bell-pepper" || vegetable === "basil"
                  ? "#4f8a34"
                  : vegetable === "tomato"
                    ? "#d63828"
                    : vegetable === "onion"
                      ? "#b986c5"
                      : vegetable === "corn"
                        ? "#f4c52f"
                        : "#4b2c20"
              }
              roughness={0.5}
            />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

function PizzaScene({ vegetables = [], cheese = "mozzarella" }) {
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const fallback = (
    <div className="flex h-[320px] items-center justify-center rounded-3xl border border-orange-500/20 bg-gradient-to-b from-[#29170d] to-[#0b0705] sm:h-[420px]">
      <div className="text-center">
        <div className="mx-auto h-44 w-44 rounded-full border-[16px] border-amber-700 bg-[#d66b22] shadow-2xl">
          <div className="m-4 h-28 w-28 rounded-full bg-[#efc870]" />
        </div>
        <p className="mt-5 text-sm text-gray-400">
          3D preview unavailable. Your customization summary remains live.
        </p>
      </div>
    </div>
  );

  if (reduceMotion) return fallback;

  return (
    <div className="h-[320px] w-full overflow-hidden rounded-3xl bg-gradient-to-b from-[#29170d] to-[#0b0705] sm:h-[420px]">
      <SceneErrorBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 2.8, 5.5], fov: 38 }}
          gl={{ alpha: true, antialias: true }}
          fallback={fallback}
        >
          <ambientLight intensity={1.35} />
          <directionalLight position={[4, 6, 5]} intensity={2.2} castShadow />
          <pointLight position={[-3, 2, 3]} color="#ff7a18" intensity={18} />
          <Pizza vegetables={vegetables} cheese={cheese} />
          <ContactShadows position={[0, -1.45, 0]} opacity={0.45} scale={6} blur={2.5} />
          <Sparkles count={28} scale={5} size={1.4} speed={0.2} color="#ff9a3d" opacity={0.35} />
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={0.8}
            maxPolarAngle={1.35}
          />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}

export default PizzaScene;