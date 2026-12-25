import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface KhatwaStepsSceneProps {
  className?: string;
}

/**
 * Borderless atmospheric Three.js 3D glass monument for Khatwa Skills.
 * Renders Khatwa's ascending 3-step glass sculpture with luminous sky/cobalt rim lights,
 * orbiting luminous arcs, and floating starlight particles — tuned for silky 60fps on phones and desktop.
 */
export const KhatwaStepsScene: React.FC<KhatwaStepsSceneProps> = ({ className }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 380;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    camera.position.set(0.35, 0.95, isMobile ? 8.6 : 7.6);
    camera.lookAt(0.2, 0.05, 0);

    // Rich electric cobalt + sky studio lighting
    scene.add(new THREE.AmbientLight(0x88b8ff, 0.72));

    const keyLight = new THREE.DirectionalLight(0x9be0ff, 3.6);
    keyLight.position.set(4.5, 6.4, 5.2);
    scene.add(keyLight);

    const cobaltRim = new THREE.PointLight(0x1e3df5, 24, 22);
    cobaltRim.position.set(-4.4, -1.6, 3.6);
    scene.add(cobaltRim);

    const skyRim = new THREE.PointLight(0x7ee0ff, 18, 20);
    skyRim.position.set(3.8, 3.6, -2.4);
    scene.add(skyRim);

    const monument = new THREE.Group();
    monument.rotation.y = -0.36;
    monument.rotation.x = 0.14;
    scene.add(monument);

    const stepConfigs = [
      { w: 3.55, h: 0.72, d: 1.52, x: -0.1, y: -1.1, z: 0.0, color: 0x1038a8, emissive: 0x092074 },
      { w: 2.62, h: 0.72, d: 1.42, x: 0.36, y: -0.12, z: 0.14, color: 0x2052eb, emissive: 0x1132a8 },
      { w: 1.72, h: 0.72, d: 1.32, x: 0.82, y: 0.86, z: 0.28, color: 0x4588ff, emissive: 0x1f52e8 },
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
        emissiveIntensity: 0.55 + idx * 0.18,
        metalness: 0.18,
        roughness: 0.12,
        transmission: 0.54,
        thickness: 1.15,
        ior: 1.48,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.93,
      });
      materialsToDispose.push(glassMat);
      stepGroup.add(new THREE.Mesh(boxGeo, glassMat));

      const edgeGeo = new THREE.EdgesGeometry(boxGeo);
      geometriesToDispose.push(edgeGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: idx === 2 ? 0xc8f0ff : 0x6fc8ff,
        transparent: true,
        opacity: 0.55 + idx * 0.16,
      });
      materialsToDispose.push(edgeMat);
      stepGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));

      monument.add(stepGroup);
      stepMeshes.push(stepGroup);
    });

    // Dual luminous orbital rings creating unmistakable kinetic depth
    const ringGeo1 = new THREE.TorusGeometry(2.95, 0.018, 16, 120);
    geometriesToDispose.push(ringGeo1);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x6fc8ff,
      transparent: true,
      opacity: 0.36,
    });
    materialsToDispose.push(ringMat1);
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI * 0.42;
    ring1.rotation.y = 0.25;
    ring1.position.set(0.3, -0.02, -0.25);
    monument.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(3.45, 0.011, 12, 100);
    geometriesToDispose.push(ringGeo2);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x254cc2,
      transparent: true,
      opacity: 0.42,
    });
    materialsToDispose.push(ringMat2);
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = Math.PI * 0.55;
    ring2.rotation.y = -0.35;
    ring2.position.set(0.3, -0.02, -0.35);
    monument.add(ring2);

    // Orbiting luminous spark sphere traveling along the primary ring
    const sparkGeo = new THREE.SphereGeometry(0.085, 16, 16);
    geometriesToDispose.push(sparkGeo);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xeaf8ff });
    materialsToDispose.push(sparkMat);
    const sparkOrb = new THREE.Mesh(sparkGeo, sparkMat);
    monument.add(sparkOrb);

    // Floating sky-blue light nodes
    const particleCount = isMobile ? 48 : 82;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 2.3 + (i % 7) * 0.48;
      positions[i * 3] = Math.cos(angle) * radius + Math.sin(i * 3.1) * 0.55;
      positions[i * 3 + 1] = ((i % 11) - 5) * 0.48;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.6;
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometriesToDispose.push(ptsGeo);
    const ptsMat = new THREE.PointsMaterial({
      color: 0xa6e4ff,
      size: 0.062,
      transparent: true,
      opacity: 0.78,
    });
    materialsToDispose.push(ptsMat);
    const particles = new THREE.Points(ptsGeo, ptsMat);
    scene.add(particles);

    let targetPx = 0;
    let targetPy = 0;
    let currentPx = 0;
    let currentPy = 0;
    let isVisible = true;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      targetPx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetPy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    // Pause WebGL loop automatically when offscreen to save phone battery
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      if (!renderer) return;
      if (isVisible) {
        const t = clock.getElapsedTime();
        currentPx += (targetPx - currentPx) * 0.055;
        currentPy += (targetPy - currentPy) * 0.055;

        if (!prefersReducedMotion) {
          monument.rotation.y = -0.36 + Math.sin(t * 0.55) * 0.16 + currentPx * 0.24;
          monument.rotation.x = 0.14 + Math.cos(t * 0.42) * 0.06 + currentPy * 0.14;

          stepMeshes.forEach((step, idx) => {
            const baseY = stepConfigs[idx].y;
            step.position.y = baseY + Math.sin(t * 1.45 + idx * 0.95) * 0.11;
            step.position.x = stepConfigs[idx].x + Math.cos(t * 0.9 + idx) * 0.05 + currentPx * (idx - 1) * 0.09;
          });

          ring1.rotation.z = t * 0.24;
          ring2.rotation.z = -t * 0.18;

          const orbitAngle = t * 0.95;
          sparkOrb.position.set(
            0.3 + Math.cos(orbitAngle) * 2.95,
            -0.02 + Math.sin(orbitAngle) * 0.85,
            -0.25 + Math.sin(orbitAngle) * 2.65
          );

          particles.rotation.y = t * 0.075;
        }
        renderer.render(scene, camera);
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(animId);
      io.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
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
