"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group } from "three";
import {
  DiscoDandyReactions,
  createNeonClubEnvironment,
  type DiscoDandyState,
} from "./discoDandyReactions";

export const DISCO_DANDY_URL = "/avatar/disco-dandy-web.glb";

function DiscoDandy({
  state,
  onReady,
}: {
  state: DiscoDandyState;
  onReady: () => void;
}) {
  // useGLTF(url, useDraco, useMeshopt): meshopt activado, draco no hace falta.
  const { scene: gltf } = useGLTF(DISCO_DANDY_URL, false, true);
  const model = useMemo(() => gltf.clone(true), [gltf]);
  const { scene, gl } = useThree();
  const group = useRef<Group>(null);
  const fx = useRef<DiscoDandyReactions | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const holder = group.current;
    if (!holder) return;
    const env = createNeonClubEnvironment(gl);
    scene.environment = env.texture;
    holder.add(model);
    const instance = new DiscoDandyReactions(model, { scene });
    instance.setState(stateRef.current);
    fx.current = instance;
    onReady();
    return () => {
      instance.dispose();
      holder.remove(instance.pivot);
      fx.current = null;
      scene.environment = null;
      env.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, scene, gl]);

  useEffect(() => {
    fx.current?.setState(state);
  }, [state]);

  useFrame((_, dt) => {
    fx.current?.update(dt);
    fx.current?.updateEnvironment(dt);
  });

  return <group ref={group} />;
}

export default function DiscoDandyScene({
  state,
  active,
  distance,
  onReady,
  onError,
}: {
  state: DiscoDandyState;
  active: boolean;
  distance: number;
  onReady: () => void;
  onError: () => void;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0.98, distance], fov: 30, near: 0.1, far: 50 }}
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      onCreated={({ gl, camera }) => {
        camera.lookAt(0, 0.95, 0);
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onError();
        });
      }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.35} />
      <directionalLight intensity={1.4} position={[2.5, 3, 4]} />
      <directionalLight color="#ffc14d" intensity={2.2} position={[-3, 2.5, -3.5]} />
      <DiscoDandy onReady={onReady} state={state} />
    </Canvas>
  );
}
