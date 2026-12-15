
import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import SceneErrorBoundary from "./SceneErrorBoundary";

function FloatingIngredients() {
  return (
    <>
      <ambientLight intensity={1.8} />
      <directionalLight position={[3, 5, 5]} intensity={2.5} />
      <pointLight position={[3, 2, 2]} color="#ff6b00" intensity={35} />

      {/* Floating tomato */}
      <Float speed={1.5} rotationIntensity={1} floatIntensity={1}>
        <mesh position={[2.8, 1.5, 0]}>
          <sphereGeometry args={[0.16, 32, 32]} />
          <meshStandardMaterial color="#e93620" roughness={0.4} />
        </mesh>
      </Float>

      {/* Pepperoni */}
      <Float speed={2} rotationIntensity={1.5} floatIntensity={0.8}>
        <mesh position={[4, -0.8, 0.5]} rotation={[0.4, 0.3, 0.5]}>
          <cylinderGeometry args={[0.18, 0.18, 0.07, 32]} />
          <meshStandardMaterial color="#a92718" roughness={0.5} />
        </mesh>
      </Float>

      {/* Basil leaf */}
      <Float speed={1.8} rotationIntensity={1.5} floatIntensity={0.9}>
        <mesh position={[3.7, 1.1, 0.2]} rotation={[0.5, 0.5, 0.7]}>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial color="#56852e" roughness={0.5} />
        </mesh>
      </Float>

      {/* Cheese piece */}
      <Float speed={1.3} rotationIntensity={1} floatIntensity={1}>
        <mesh position={[2.1, -1.3, 0]}>
          <boxGeometry args={[0.17, 0.17, 0.17]} />
          <meshStandardMaterial color="#ffc34d" roughness={0.5} />
        </mesh>
      </Float>

      <Sparkles
        count={45}
        scale={7}
        size={2}
        speed={0.35}
        color="#ff9b35"
        opacity={0.65}
      />
    </>
  );
}

function Hero3D() {
  const reduceMotion = useReducedMotion();
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  return (
    <section
      id="home"
      className="relative min-h-[calc(100vh-80px)] flex items-center overflow-hidden bg-[#0b0705]"
      onPointerMove={(event) => {
        if (reduceMotion) return;
        const rect = event.currentTarget.getBoundingClientRect();
        setPointer({
          x: ((event.clientX - rect.left) / rect.width - 0.5) * 10,
          y: ((event.clientY - rect.top) / rect.height - 0.5) * 8,
        });
      }}
      onPointerLeave={() => setPointer({ x: 0, y: 0 })}
    >
      {/* Original Cinematic Pizza Image */}
      <motion.img
        src="/images/hero-pizza.png"
        alt="PizzaChamber cinematic pizza background"
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.5 }}
        className="absolute inset-0 w-full h-full object-cover object-center"
        style={{
          transform: `scale(1.03) translate(${pointer.x}px, ${pointer.y}px)`,
          transition: reduceMotion ? "none" : "transform 300ms ease-out",
        }}
      />

      {/* Cinematic Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/30" />
      <div className="absolute inset-0 bg-black/15" />

      {/* 3D Floating Ingredients */}
      {!reduceMotion && (
        <div className="hidden md:block absolute inset-0 z-[2] pointer-events-none" aria-hidden="true">
          <SceneErrorBoundary fallback={null}>
            <Canvas
              camera={{ position: [0, 0, 8], fov: 45 }}
              dpr={[1, 1.5]}
              gl={{ alpha: true, antialias: true }}
              performance={{ min: 0.5 }}
              fallback={null}
            >
              <FloatingIngredients />
            </Canvas>
          </SceneErrorBoundary>
        </div>
      )}

      {/* Original Hero Content */}
      <div className="relative z-10 w-full max-w-[1500px] mx-auto px-6 md:px-12 py-16">

        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1 }}
          className="max-w-2xl"
        >
          <p className="text-orange-500 uppercase tracking-[4px] text-xs md:text-sm font-semibold mb-7">
            ✦ Freshly Baked • Freshly Delivered
          </p>

          <h1 className="text-5xl sm:text-6xl md:text-7xl font-serif font-bold leading-tight">
            Your <span className="text-orange-500">Pizza.</span>
            <br />
            Your Way.
          </h1>

          <p className="text-gray-300 text-base md:text-lg leading-relaxed mt-7 max-w-lg">
            Order your favorite pizzas, customize your own,
            track orders, and enjoy exclusive offers.
            Every bite made just for you.
          </p>

          <div className="flex flex-wrap gap-4 mt-9">
            <a
              href="#menu"
              className="flex items-center gap-2 px-7 py-4 rounded-full bg-gradient-to-r from-orange-500 to-orange-600 hover:scale-105 transition font-bold"
            >
              Explore Menu →
            </a>

            <Link
              to="/build-pizza"
              className="flex items-center gap-2 px-7 py-4 rounded-full border border-white/30 hover:border-orange-500 transition"
            >
              🍕 Build Your Pizza
            </Link>
          </div>

          <div className="flex gap-8 md:gap-12 mt-12 text-sm text-gray-200">
            <div>🚚 Fast Delivery</div>
            <div>🍕 Custom Pizza</div>
            <div>🎁 Exclusive Offers</div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default Hero3D;
