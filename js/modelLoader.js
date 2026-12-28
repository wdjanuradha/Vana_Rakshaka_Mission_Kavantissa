// Smart Optional .glb 3D Model Loader with DRACOLoader (CDN)
// Checks for optional custom models (assets/models/kavantissa.glb, jeep.glb, officer.glb),
// auto-normalizes scale, grounds Y to 0, enables castShadow/receiveShadow, and falls back
// gracefully to sculpted procedural models when .glb files are not present yet.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

/**
 * Attempts to load an optional .glb model without throwing console errors if missing.
 * @param {string} url - Relative path e.g. 'assets/models/kavantissa.glb'
 * @param {object} opts - { targetHeight, targetLength, groundToZero }
 * @returns {Promise<{ scene: THREE.Group, animations: THREE.AnimationClip[] } | null>}
 */
export async function loadOptionalModel(url, { targetHeight = null, targetLength = null, groundToZero = true } = {}) {
  if (!window.VR_ENABLE_CUSTOM_GLB) return null;
  try {
    const safeUrl = url.startsWith('./') || url.startsWith('http') ? url : `./${url.replace(/^\/+/, '')}`;
    const head = await fetch(safeUrl, { method: 'HEAD' });
    if (!head.ok) return null;

    const gltf = await gltfLoader.loadAsync(safeUrl);
    const root = gltf.scene;

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // Compute bounds to auto-normalize scale & ground Y cleanly
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    let scale = 1.0;
    if (targetHeight && size.y > 0.001) {
      scale = targetHeight / size.y;
    } else if (targetLength && size.z > 0.001) {
      scale = targetLength / size.z;
    }

    root.scale.multiplyScalar(scale);

    // Recompute grounded bounds after scaling
    const scaledBox = new THREE.Box3().setFromObject(root);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    root.position.x -= scaledCenter.x;
    root.position.z -= scaledCenter.z;
    if (groundToZero) {
      root.position.y -= scaledBox.min.y;
    }

    return { scene: root, animations: gltf.animations || [] };
  } catch {
    return null;
  }
}
