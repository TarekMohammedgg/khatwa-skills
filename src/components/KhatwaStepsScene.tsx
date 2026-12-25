import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface KhatwaStepsSceneProps {
  className?: string;
}

/**
 * Interactive Three.js 3D glass sculpture inspired by Khatwa Agency's
 * 3-step ascending glass monument over a deep-navy luminous stage.
 */
export const KhatwaStepsScene: React.FC<KhatwaStepsSceneProps> = ({ className }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0.4, 1.05, 8.2);
    camera.lookAt(0, 0.15, 0);

    // Lighting rig matching Khatwa's cobalt & luminous sky studio stage
    const ambientLight = new THREE.AmbientLight(0x88b4ff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x88d4ff, 3.3);
    keyLight.position.set(4.5, 6.2, 5.5);
    scene.add(keyLight);

    const cobaltRim = new THREE.PointLight(0x2d5cff, 20, 20);
    cobaltRim.position.set(-4.2, -1.8, 3.4);
    scene.add(cobaltRim);

    const skyRim = new THREE.PointLight(0xa8e4ff, 14, 18);
    skyRim.position.set(3.4, 3.6, -2.5);
    scene.add(skyRim);

    // Master sculpture group
    const monument = new THREE.Group();
    monument.rotation.y = -0.34;
    monument.rotation.x = 0.12;
    scene.add(monument);

    // Three ascending Khatwa glass steps (widest at bottom, compact luminous crown at top)
    const stepConfigs = [
      { w: 3.45, h: 0.72, d: 1.48, x: 0.0, y: -1.12, z: 0.0, color: 0x10359c, emissive: 0x081e6a },
      { w: 2.55, h: 0.72, d: 1.38, x: 0.45, y: -0.14, z: 0.12, color: 0x1e4ee0, emissive: 0x102e96 },
      { w: 1.68, h: 0.72, d: 1.28, x: 0.88, y: 0.84, z: 0.24, color: 0x3b7bff, emissive: 0x1b47d6 },
    ];

    const stepMeshes: THREE.Group[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    stepConfigs.forEach((cfg, idx) => {
      const stepGroup = new THREE.Group();
      stepGroup.position.set(cfg.x, cfg.y, cfg.z);

      const boxGeo = new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d);
      geometriesToDispose.push(boxGeo);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: cfg.color,
        emissive: cfg.emissive,
        emissiveIntensity: 0.45 + idx * 0.16,
        metalness: 0.15,
        roughness: 0.14,
        transmission: 0.52,
        thickness: 1.1,
        ior: 1.46,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.92,
      });
      materialsToDispose.push(glassMat);

      const mesh = new THREE.Mesh(boxGeo, glassMat);
      stepGroup.add(mesh);

      // Luminous architectural edge lines
      const edgeGeo = new THREE.EdgesGeometry(boxGeo);
      geometriesToDispose.push(edgeGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: idx === 2 ? 0xaee4ff : 0x6fc8ff,
        transparent: true,
        opacity: 0.45 + idx * 0.16,
      });
      materialsToDispose.push(edgeMat);
      const edges = new THREE.LineSegments(edgeGeo, edgeMat);
      stepGroup.add(edges);

      // Top glossy rim highlight strip
      const capGeo = new THREE.PlaneGeometry(cfg.w - 0.12, cfg.d - 0.12);
      geometriesToDispose.push(capGeo);
      const capMat = new THREE.MeshBasicMaterial({
        color: 0x9edbff,
        transparent: true,
        opacity: 0.12 + idx * 0.05,
        side: THREE.DoubleSide,
      });
      materialsToDispose.push(capMat);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.rotation.x = -Math.PI / 2;
      cap.position.y = cfg.h / 2 + 0.004;
      stepGroup.add(cap);

      monument.add(stepGroup);
      stepMeshes.push(stepGroup);
    });

    // Subtle geometric framing orbit ring
    const ringGeo = new THREE.TorusGeometry(2.85, 0.014, 16, 120);
    geometriesToDispose.push(ringGeo);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x6fc8ff,
      transparent: true,
      opacity: 0.24,
    });
    materialsToDispose.push(ringMat);
    const orbitRing = new THREE.Mesh(ringGeo, ringMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = 0.28;
    orbitRing.position.set(0.35, -0.05, -0.35);
    monument.add(orbitRing);

    // Floating crisp sky-blue light nodes
    const particleCount = 64;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 2.4 + (i % 7) * 0.45;
      positions[i * 3] = Math.cos(angle) * radius + (Math.sin(i * 3.1) * 0.5);
      positions[i * 3 + 1] = ((i % 11) - 5) * 0.48;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.6;
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometriesToDispose.push(ptsGeo);
    const ptsMat = new THREE.PointsMaterial({
      color: 0x99dcff,
      size: 0.055,
      transparent: true,
      opacity: 0.72,
    });
    materialsToDispose.push(ptsMat);
    const particles = new THREE.Points(ptsGeo, ptsMat);
    scene.add(particles);

    // Pointer tracking for subtle luxury depth parallax
    let targetPx = 0;
    let targetPy = 0;
    let currentPx = 0;
    let currentPy = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handlePointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave);

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (!renderer) return;
      const t = clock.getElapsedTime();

      currentPx += (targetPx - currentPx) * 0.05;
      currentPy += (targetPy - currentPy) * 0.05;

      if (!prefersReducedMotion) {
        monument.rotation.y = -0.34 + Math.sin(t * 0.45) * 0.1 + currentPx * 0.22;
        monument.rotation.x = 0.12 + Math.cos(t * 0.35) * 0.04 + currentPy * 0.14;

        stepMeshes.forEach((step, idx) => {
          const baseY = stepConfigs[idx].y;
          step.position.y = baseY + Math.sin(t * 1.15 + idx * 0.9) * 0.075;
          step.position.x = stepConfigs[idx].x + currentPx * (idx - 1) * 0.09;
        });

        orbitRing.rotation.z = t * 0.12;
        particles.rotation.y = t * 0.055;
      }

      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      resizeObserver.disconnect();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  return <div ref={containerRef} className={className} aria-hidden="true" />;
};
