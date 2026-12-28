// Director's Cut v2.0 — Cinematic In-Engine 3D Cutscene Manager
// Transforms all 6 key story moments into authentic GTA/Story-Game video-style cutscenes:
// - Smooth Cinema Letterbox Black Bars (hides HUD/joysticks cleanly)
// - Multi-shot interpolated Three.js camera choreography (Close-up, OTS reverse, Wide pan, Hero crane)
// - Talking NPC & Officer head/arm/walkie-talkie animations
// - Bilingual Cinema Subtitles (Bold Spoken Sinhala + English translation) synced to real MP3 audio
// - Instant top-right "මඟහරින්න ⏭️ (Skip)" pill!

import * as THREE from 'three';
import { DIALOGUE_LINES } from './voice.js';

export class CutsceneManager {
  constructor(camera, world, player, jeep, kavantissa, voice, music) {
    this.camera = camera;
    this.world = world;
    this.player = player;
    this.jeep = jeep;
    this.kavantissa = kavantissa;
    this.voice = voice;
    this.music = music;

    this.active = false;
    this.lang = 'si';
    this.runToken = 0;
    this.shotElapsed = 0;
    this.currentShot = null;
    this.activeSpeakerRig = null;
    this.onDoneCallback = null;

    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.tmpPos = new THREE.Vector3();
    this.tmpLook = new THREE.Vector3();

    this._cacheUI();
    this._bindUI();
  }

  _cacheUI() {
    this.elOverlay = document.getElementById('cutscene-overlay');
    this.elSpeaker = document.getElementById('cutscene-speaker');
    this.elSubSi = document.getElementById('cutscene-sub-si');
    this.elSubEn = document.getElementById('cutscene-sub-en');
    this.elSkipBtn = document.getElementById('btn-cutscene-skip');
  }

  _bindUI() {
    this.elSkipBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.skip();
    });
    window.addEventListener('keydown', (e) => {
      if (this.active && (e.code === 'Escape' || e.code === 'Enter')) {
        this.skip();
      }
    });
  }

  setLanguage(lang) {
    this.lang = lang === 'en' ? 'en' : 'si';
  }

  _setSpeakerTalking(rig, talking) {
    if (!rig) return;
    rig.talking = talking;
  }

  _clearAllTalking() {
    if (this.world?.npcs) {
      for (const k of Object.keys(this.world.npcs)) {
        if (this.world.npcs[k]) this.world.npcs[k].talking = false;
      }
    }
    if (this.kavantissa?.vetDoctorRig) {
      this.kavantissa.vetDoctorRig.talking = false;
    }
    this.activeSpeakerRig = null;
  }

  _showSubtitle(lineId) {
    const line = DIALOGUE_LINES[lineId];
    if (!line) return;
    const meta = this.voice.getSpeakerMeta(line.speaker);
    if (this.elSpeaker) {
      this.elSpeaker.textContent = `${meta.icon} ${this.lang === 'si' ? meta.si : meta.en}`;
    }
    if (this.elSubSi) this.elSubSi.textContent = line.si;
    if (this.elSubEn) this.elSubEn.textContent = line.en;
  }

  async play(sceneId, onComplete = null) {
    if (this.active) this.skip();

    const myToken = ++this.runToken;
    this.active = true;
    this.onDoneCallback = onComplete;

    // Exit pointer lock cleanly & slide in cinema letterbox bars
    if (document.pointerLockElement) document.exitPointerLock?.();
    document.body.classList.add('cutscene-active');
    this.elOverlay?.classList.remove('hidden');
    this.voice.setCutsceneMode(true);

    // Ensure officer body is visible for third-person cinematic shots
    const prevFPV = this.player.isFPV;
    this.player.setViewMode(false);

    const shots = this._buildShotsForScene(sceneId);

    for (const shot of shots) {
      if (this.runToken !== myToken) break;

      this._clearAllTalking();
      this.currentShot = shot;
      this.shotElapsed = 0;

      // Snap camera on cut or smoothly start from previous position
      const p0 = shot.fromPos();
      const l0 = shot.fromLook();
      if (shot.hardCut !== false) {
        this.camPos.copy(p0);
        this.camLook.copy(l0);
      }

      if (shot.speakerRig) {
        this.activeSpeakerRig = shot.speakerRig;
        this._setSpeakerTalking(shot.speakerRig, true);
      }
      if (shot.onStart) shot.onStart();

      if (shot.lineId) {
        this._showSubtitle(shot.lineId);
        await this.voice.playForCutscene(shot.lineId);
      } else {
        await new Promise((r) => setTimeout(r, shot.durationMs || 2400));
      }
    }

    if (this.runToken === myToken) {
      this._finish(prevFPV);
    }
  }

  skip() {
    if (!this.active) return;
    this.runToken++;
    this.voice.clearQueue();
    this._finish(null);
  }

  _finish(restoreFPV) {
    this._clearAllTalking();
    this.active = false;
    this.currentShot = null;
    document.body.classList.remove('cutscene-active');
    this.elOverlay?.classList.add('hidden');
    this.voice.setCutsceneMode(false);

    if (restoreFPV !== null) {
      this.player.setViewMode(restoreFPV);
    }
    const cb = this.onDoneCallback;
    this.onDoneCallback = null;
    if (cb) cb();
  }

  _buildShotsForScene(sceneId) {
    const w = this.world;
    const p = this.player;

    // 1. Beat Office Morning Briefing (Senior Officer talking face-to-face with Officer)
    if (sceneId === 'briefing') {
      const boss = w.npcs.seniorOfficer;
      const bp = boss.root.position;
      return [
        {
          lineId: 'm1_briefing',
          speakerRig: boss,
          durationSec: 9.0,
          onStart: () => {
            // Face officer and boss toward each other nicely outside Beat Office
            boss.root.lookAt(p.position.x, bp.y, p.position.z);
            p.yaw = Math.atan2(bp.x - p.position.x, bp.z - p.position.z);
            p.root.rotation.y = p.yaw;
          },
          // Over-the-shoulder close-up gliding smoothly into Senior Officer portrait
          fromPos: () => new THREE.Vector3(p.position.x + 1.4, bp.y + 1.72, p.position.z + 1.5),
          toPos: () => new THREE.Vector3(bp.x + 1.9, bp.y + 1.62, bp.z + 1.9),
          fromLook: () => new THREE.Vector3(bp.x, bp.y + 1.52, bp.z),
          toLook: () => new THREE.Vector3((bp.x + p.position.x) * 0.5, bp.y + 1.48, (bp.z + p.position.z) * 0.5),
        },
      ];
    }

    // 2. Village Watchhut Tip-off (Farmer NPC at rustic Chena watchhut -> Officer response!)
    if (sceneId === 'farmer') {
      const farmer = w.npcs.farmer;
      const fWorld = new THREE.Vector3();
      farmer.root.getWorldPosition(fWorld);
      const offPos = p.inJeep ? this.jeep.position.clone() : p.position.clone();

      return [
        {
          lineId: 'm2_farmer_1',
          speakerRig: farmer,
          durationSec: 9.0,
          onStart: () => {
            farmer.root.lookAt(offPos.x, fWorld.y, offPos.z);
          },
          // Warm close-up of Village Farmer holding kerosene lantern with watchhut behind
          fromPos: () => new THREE.Vector3(fWorld.x - 2.6, fWorld.y + 1.75, fWorld.z + 2.4),
          toPos: () => new THREE.Vector3(fWorld.x - 1.85, fWorld.y + 1.58, fWorld.z + 2.0),
          fromLook: () => new THREE.Vector3(fWorld.x, fWorld.y + 1.42, fWorld.z),
          toLook: () => new THREE.Vector3(fWorld.x + 0.25, fWorld.y + 1.52, fWorld.z),
        },
        {
          lineId: 'm2_farmer_2',
          speakerRig: null,
          durationSec: 6.0,
          // Reverse over-the-shoulder shot onto our Officer replying respectfully
          fromPos: () => new THREE.Vector3(fWorld.x + 0.9, fWorld.y + 1.78, fWorld.z - 0.8),
          toPos: () => new THREE.Vector3(fWorld.x + 0.4, fWorld.y + 1.72, fWorld.z - 0.4),
          fromLook: () => new THREE.Vector3(offPos.x, offPos.y + 1.5, offPos.z),
          toLook: () => new THREE.Vector3(offPos.x, offPos.y + 1.55, offPos.z),
        },
      ];
    }

    // 3. Police Checkpost Handover (Pan across arrested loggers & jeep -> Police Officer close-up!)
    if (sceneId === 'police') {
      const pol = w.npcs.policeOfficer;
      const pWorld = new THREE.Vector3();
      pol.root.getWorldPosition(pWorld);
      const jp = this.jeep.position;

      return [
        {
          lineId: 'm3_police',
          speakerRig: pol,
          durationSec: 6.8,
          // Cinematic pan from arrested loggers & jeep smoothly framing the Sri Lankan Police Officer
          fromPos: () => new THREE.Vector3(jp.x + 5.5, pWorld.y + 2.4, jp.z + 4.8),
          toPos: () => new THREE.Vector3(pWorld.x + 2.1, pWorld.y + 1.65, pWorld.z + 2.6),
          fromLook: () => new THREE.Vector3(jp.x, pWorld.y + 1.2, jp.z),
          toLook: () => new THREE.Vector3(pWorld.x, pWorld.y + 1.52, pWorld.z),
        },
      ];
    }

    // 4. Finding Gunshot-Wounded Kavantissa (Dramatic low-angle sweep through rain!)
    if (sceneId === 'found_kavantissa') {
      const kp = this.kavantissa.tuskerRoot.position;
      return [
        {
          lineId: 'm5_found_kavantissa',
          speakerRig: null,
          durationSec: 10.2,
          onStart: () => {
            this.music?.setMood('EMOTIONAL');
            this.world.setStormMode(true);
          },
          // Emotional slow low-angle sweep through falling rain revealing wounded Kavantissa & ivory tusks
          fromPos: () => new THREE.Vector3(kp.x - 7.8, kp.y + 1.15, kp.z + 6.4),
          toPos: () => new THREE.Vector3(kp.x + 5.6, kp.y + 2.1, kp.z + 5.2),
          fromLook: () => new THREE.Vector3(kp.x, kp.y + 1.35, kp.z + 0.8),
          toLook: () => new THREE.Vector3(kp.x - 0.4, kp.y + 1.45, kp.z + 0.6),
        },
      ];
    }

    // 5. Vet Rescue Team Arrival (Tracks flashing Vet Jeep & bright LED floodlights -> Vet Doctor!)
    if (sceneId === 'vet_arrive') {
      const kp = this.kavantissa.tuskerRoot.position;
      const vet = this.kavantissa.vetDoctorRig;
      const vWorld = new THREE.Vector3();
      return [
        {
          lineId: 'm5_vet_arrive',
          speakerRig: vet,
          durationSec: 8.8,
          onStart: () => {
            this.kavantissa.deployVetTeam();
            vet.root.getWorldPosition(vWorld);
          },
          // Sweeps past flashing Vet Rescue Jeep & glowing LED tripod floodlights into Vet Doctor briefing
          fromPos: () => new THREE.Vector3(kp.x - 10.2, kp.y + 2.8, kp.z + 9.2),
          toPos: () => new THREE.Vector3(kp.x - 4.4, kp.y + 1.65, kp.z + 3.4),
          fromLook: () => new THREE.Vector3(kp.x - 3.0, kp.y + 1.4, kp.z + 2.5),
          toLook: () => new THREE.Vector3(kp.x - 1.5, kp.y + 1.45, kp.z + 1.1),
        },
      ];
    }

    // 6. Golden Dawn Sunrise Release (Wide breathtaking crane-shot over Kavantissa & lotus-filled Wewa!)
    if (sceneId === 'sunrise_release') {
      const kp = this.kavantissa.tuskerRoot.position;
      const wewa = this.world.wewaCenter;
      return [
        {
          lineId: 'm5_sunrise_victory',
          speakerRig: null,
          durationSec: 8.6,
          onStart: () => {
            this.world.setSunriseMode(true);
            this.music?.setMood('VICTORY');
          },
          // Sweeping golden sunrise crane-shot rising majestically behind Kavantissa overlooking the Wewa!
          fromPos: () => new THREE.Vector3(kp.x - 7.5, kp.y + 2.1, kp.z - 5.5),
          toPos: () => new THREE.Vector3(kp.x - 9.5, kp.y + 8.5, kp.z - 9.2),
          fromLook: () => new THREE.Vector3(kp.x + 2.2, kp.y + 2.0, kp.z + 1.8),
          toLook: () => new THREE.Vector3(
            THREE.MathUtils.lerp(kp.x, wewa.x, 0.42),
            kp.y + 1.8,
            THREE.MathUtils.lerp(kp.z, wewa.z, 0.42)
          ),
        },
      ];
    }

    return [];
  }

  update(dt) {
    if (!this.active || !this.currentShot) return;
    this.shotElapsed += dt;

    const shot = this.currentShot;
    const dur = Math.max(1.5, shot.durationSec || 6.0);
    const t = Math.min(1, this.shotElapsed / dur);
    // Smooth cinematic ease-in-out
    const ease = t * t * (3 - 2 * t);

    const p0 = shot.fromPos();
    const p1 = shot.toPos();
    const l0 = shot.fromLook();
    const l1 = shot.toLook();

    this.tmpPos.lerpVectors(p0, p1, ease);
    this.tmpLook.lerpVectors(l0, l1, ease);

    // Subtle organic handheld film breathing
    this.tmpPos.y += Math.sin(this.shotElapsed * 1.4) * 0.04;

    this.camPos.lerp(this.tmpPos, Math.min(1, dt * 6.5));
    this.camLook.lerp(this.tmpLook, Math.min(1, dt * 6.5));

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Subtle Officer listening/nodding animation during cutscenes
    if (this.player?.headGroup) {
      this.player.headGroup.rotation.x = Math.sin(this.shotElapsed * 2.2) * 0.06;
    }
  }
}
