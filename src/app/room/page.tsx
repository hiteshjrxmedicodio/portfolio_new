"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
    Html,
    Grid,
    SoftShadows,
    PointerLockControls,
    KeyboardControls,
    useKeyboardControls,
} from "@react-three/drei";
import { Suspense, useMemo, useRef, useState } from "react";
import * as THREE from "three";

// Type for our keyboard map keys
export type Controls = "forward" | "backward" | "left" | "right";

// ---- Room sizes ----
const ROOM_WIDTH = 20;
const ROOM_DEPTH = 15;
const ROOM_HEIGHT = 8;

const COLORS = {
    floor: "#8a7f70",
    wall: "#1e3799", // royal blue
    ceiling: "#ffffff",
    trim: "#d6d3cc",
};

// This is the corrected component for the red carpet
function RedPath() {
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -ROOM_DEPTH / 4]} receiveShadow>
            <planeGeometry args={[2, ROOM_DEPTH / 2]} />
            <meshStandardMaterial
                color="#ff0000"
                roughness={0.5}
                metalness={0.2}
            />
        </mesh>
    );
}

function Floor() {
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
            <meshStandardMaterial color={COLORS.floor} roughness={0.9} metalness={0} />
        </mesh>
    );
}

function Ceiling() {
    return (
        <mesh position={[0, ROOM_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[ROOM_WIDTH, ROOM_DEPTH]} />
            <meshStandardMaterial color={COLORS.ceiling} roughness={1} />
        </mesh>
    );
}

function Walls() {
    const THICKNESS = 0.05;
    const HALF_W = ROOM_WIDTH / 2;
    const HALF_D = ROOM_DEPTH / 2;
    const HALF_H = ROOM_HEIGHT / 2;

    const walls = useMemo(
        () => [
            { pos: [0, HALF_H, HALF_D], size: [ROOM_WIDTH, ROOM_HEIGHT, THICKNESS], color: COLORS.wall }, // back
            { pos: [0, HALF_H, -HALF_D], size: [ROOM_WIDTH, ROOM_HEIGHT, THICKNESS], color: COLORS.wall }, // front
            { pos: [-HALF_W, HALF_H, 0], size: [THICKNESS, ROOM_HEIGHT, ROOM_DEPTH], color: "#000000" }, // left
            { pos: [HALF_W, HALF_H, 0], size: [THICKNESS, ROOM_HEIGHT, ROOM_DEPTH], color: "#000000" }, // right
        ],
        [HALF_D, HALF_H, HALF_W]
    );

    return (
        <group>
            {walls.map((w, i) => (
                <mesh key={i} position={w.pos as [number, number, number]} castShadow receiveShadow>
                    <boxGeometry args={w.size as [number, number, number]} />
                    <meshStandardMaterial color={w.color} roughness={0.95} />
                </mesh>
            ))}
            <mesh position={[0, 0.02, 0]} receiveShadow>
                <boxGeometry args={[ROOM_WIDTH, 0.04, ROOM_DEPTH]} />
                <meshStandardMaterial color={COLORS.trim} roughness={1} />
            </mesh>
        </group>
    );
}

function Bench() {
    return (
        <group rotation={[0, 0, 0]} position={[0, 0, 0]}>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[2, 0.1, 0.6]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
            <mesh position={[-0.8, 0.225, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.1, 0.45, 0.5]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
            <mesh position={[0.8, 0.225, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.1, 0.45, 0.5]} />
                <meshStandardMaterial color="#ffffff" roughness={0.9} />
            </mesh>
        </group>
    );
}

function Lights() {
    return (
        <group>
            <ambientLight intensity={0.35} />
            <directionalLight
                position={[4, 6, 4]}
                intensity={1.1}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
            />
            <directionalLight position={[-4, 2, -2]} intensity={0.3} />
        </group>
    );
}

const SPEED = 3;
const MARGIN = 0.35;

function clampToRoom(p: THREE.Vector3) {
    const halfW = ROOM_WIDTH / 2 - MARGIN;
    const halfD = ROOM_DEPTH / 2 - MARGIN;
    p.x = Math.min(halfW, Math.max(-halfW, p.x));
    p.z = Math.min(halfD, Math.max(-halfD, p.z));
    p.y = 1.6;
    return p;
}

function Player() {
    const { camera } = useThree();
    const [, get] = useKeyboardControls<Controls>();
    const dir = useRef(new THREE.Vector3());
    const front = useRef(new THREE.Vector3());
    const side = useRef(new THREE.Vector3());

    useFrame((_, delta) => {
        const { forward, backward, left, right } = get();

        // Set initial position once
        if (camera.position.y > 5) { // A simple check to see if it's the initial default camera
             camera.position.set(0, 1.6, -ROOM_DEPTH / 4);
        }

        camera.getWorldDirection(front.current);
        front.current.y = 0;
        front.current.normalize();
        side.current.copy(front.current).cross(camera.up).normalize();

        dir.current.set(0, 0, 0);
        if (forward) dir.current.add(front.current);
        if (backward) dir.current.sub(front.current);
        if (right) dir.current.add(side.current);
        if (left) dir.current.sub(side.current);

        if (dir.current.lengthSq() > 0) {
            dir.current.normalize().multiplyScalar(SPEED * delta);
            const next = camera.position.clone().add(dir.current);
            camera.position.copy(clampToRoom(next));
        } else {
             clampToRoom(camera.position);
        }
    });
    return null;
}

export default function Page() {
    const [locked, setLocked] = useState(false);

    return (
        <div style={{ width: "100vw", height: "100vh" }}>
            <div className="absolute left-4 top-4 z-10 rounded-2xl bg-white/70 px-4 py-2 shadow">
                <h1 className="text-lg font-semibold">3D Room — First‑Person</h1>
                <p className="text-xs text-neutral-600">Click canvas to lock cursor · Move: WASD/Arrows · Look: mouse · Esc to unlock</p>
            </div>

            <Canvas shadows dpr={[1, 2]}>
                <SoftShadows size={25} samples={16} focus={0.8} />

                <KeyboardControls
                    map={[
                        { name: "forward", keys: ["KeyW", "ArrowUp"] },
                        { name: "backward", keys: ["KeyS", "ArrowDown"] },
                        { name: "left", keys: ["KeyA", "ArrowLeft"] },
                        { name: "right", keys: ["KeyD", "ArrowRight"] },
                    ]}
                >
                    <Suspense fallback={<Html center>Loading…</Html>}>
                        <Lights />
                        <group>
                            <Floor />
                            <Ceiling />
                            <RedPath />
                            <Walls />
                            <Bench />
                            <Grid args={[ROOM_WIDTH, ROOM_DEPTH]} position={[0, 0.001, 0]} fadeDistance={12} />
                        </group>
                        <Player />

                        <PointerLockControls
                            onLock={() => setLocked(true)}
                            onUnlock={() => setLocked(false)}
                        />

                        {!locked && (
                            <Html center>
                                <div className="rounded-xl bg-white/80 px-4 py-3 text-center shadow">
                                    <div className="text-sm font-medium">Click to enter first‑person</div>
                                    <div className="text-xs text-neutral-600">Use WASD/Arrows to move · Mouse to look</div>
                                </div>
                            </Html>
                        )}
                    </Suspense>
                </KeyboardControls>
            </Canvas>
        </div>
    );
}