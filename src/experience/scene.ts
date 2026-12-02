import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { BEAM, BOX, CENTER, LIT, MARK, gradientAt, headAt, poseFor, smoothstep } from "./mark";
import { F, type SceneApi, type SceneOpts } from "./protocol";

/**
 * The Turn in 3D: the logo's real pieces extruded to slabs, and the beam drawn along the light.
 * A "dumb" renderer: every frame it receives the controller's Float32Array (see protocol.ts) and draws it.
 * Runs in a Web Worker on an OffscreenCanvas (preferred) or on the main thread as a fallback.
 * Local units: the logo box is 1 wide, origin at its centre, y up.
 */

const W = BOX.w;
const toLocal = (x: number, y: number) => new THREE.Vector2((x - CENTER[0]) / W, -(y - CENTER[1]) / W);
const DEPTH = 0.04;
const CAM_Z = 10;
const FOV = 30;
const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

/** the beam's polyline as a curve, parameterised by arc length so the tube's uv.x is the arc position */
class BeamCurve extends THREE.Curve<THREE.Vector3> {
  private pts: THREE.Vector3[];
  private s: number[];
  constructor() {
    super();
    const p = MARK.beam.pts;
    this.pts = [];
    for (let i = 0; i < p.length; i += 2) {
      const v = toLocal(p[i], p[i + 1]);
      this.pts.push(new THREE.Vector3(v.x, v.y, 0.018));
    }
    this.s = MARK.beam.s;
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const { s, pts } = this;
    let i = 1;
    while (i < s.length - 1 && s[i] < t) i++;
    const f = Math.min(1, Math.max(0, (t - s[i - 1]) / (s[i] - s[i - 1] || 1)));
    return target.copy(pts[i - 1]).lerp(pts[i], f);
  }
}

function glowTexture() {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.min(1, Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2));
      const a = Math.pow(1 - d, 2.2);
      data.set([255, 255, 255, Math.round(a * 255)], (y * n + x) * 4);
    }
  const tex = new THREE.DataTexture(data, n, n);
  tex.needsUpdate = true;
  return tex;
}

type PieceMesh = { mesh: THREE.Mesh; mat: THREE.MeshPhysicalMaterial; lit: { value: number }; home: THREE.Vector2 };

export async function createScene(canvas: HTMLCanvasElement | OffscreenCanvas, o: SceneOpts): Promise<SceneApi> {
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(o.dpr);
  renderer.setSize(o.width, o.height, false);
  // no tone mapping: the lit mark must match the SVG's hex colours exactly at the hand-off (spec step 7)
  renderer.toneMapping = THREE.NoToneMapping;
  await breathe();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  pmrem.dispose();
  await breathe();

  const camera = new THREE.PerspectiveCamera(FOV, o.width / o.height, 0.1, 100);
  camera.position.z = CAM_Z;

  // on paper: a soft daylight key from the top-right (where the logo's gradient is lit) and a cool fill
  const key = new THREE.DirectionalLight("#ffffff", 1.05);
  key.position.set(4, 5, 6);
  const fill = new THREE.DirectionalLight("#b9cbff", 0.7);
  fill.position.set(-5, -2, 3);
  scene.add(new THREE.HemisphereLight("#ffffff", "#a9b8d4", 0.45));
  scene.add(key, fill);

  const root = new THREE.Group();
  scene.add(root);

  // ── pieces ──
  const hot = new THREE.Color(LIT.hot);
  const base = new THREE.Color(LIT.base);
  const pieces: PieceMesh[] = MARK.pieces.map((piece) => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < piece.outline.length; i += 2) pts.push(toLocal(piece.outline[i], piece.outline[i + 1]));
    const home = toLocal(piece.centroid[0], piece.centroid[1]);
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
      depth: DEPTH,
      bevelEnabled: !o.lite,
      bevelThickness: 0.004,
      bevelSize: 0.0025,
      bevelSegments: 2,
      curveSegments: 1,
    });
    // pivot at the centroid, front face on z = 0 (so the flat mark at rest projects to the exact px size)
    geo.translate(-home.x, -home.y, -DEPTH);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let v = 0; v < pos.count; v++) {
      const x = (pos.getX(v) + home.x) * W + CENTER[0];
      const y = -(pos.getY(v) + home.y) * W + CENTER[1];
      c.copy(hot).lerp(base, gradientAt(x, y));
      col.set([c.r, c.g, c.b], v * 3);
    }
    geo.setAttribute("gcol", new THREE.BufferAttribute(col, 3));

    const lit = { value: 0 };
    // unlit: porcelain on paper; lit: the logo's own gradient (emissive, so the hand-off matches the SVG)
    const mat = new THREE.MeshPhysicalMaterial({
      color: "#cfd9ec",
      roughness: 0.3,
      metalness: 0,
      clearcoat: o.lite ? 0 : 0.8,
      clearcoatRoughness: 0.22,
      transparent: true,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uLit = lit;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 gcol;\nvarying vec3 vGcol;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGcol = gcol;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uLit;\nvarying vec3 vGcol;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= (1.0 - uLit);")
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGcol * uLit;",
        );
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(home.x, home.y, 0);
    root.add(mesh);
    return { mesh, mat, lit, home };
  });
  await breathe();

  // ── the beam ──
  const tube = new THREE.TubeGeometry(new BeamCurve(), 860, 0.0055, o.lite ? 5 : 8, false);
  const beamU = {
    uHead: { value: 0 },
    uAlpha: { value: 1 },
    uHot: { value: new THREE.Color(BEAM.head) },
    uBase: { value: new THREE.Color(BEAM.tail) },
  };
  // normal blending: additive light disappears on a white page
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamU,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying float vU;
      void main() { vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uHead; uniform float uAlpha; uniform vec3 uHot; uniform vec3 uBase;
      varying float vU;
      void main() {
        if (vU > uHead) discard;
        float tail = smoothstep(uHead - 0.3, uHead, vU);
        float a = uAlpha * (0.3 + 0.7 * tail);
        gl_FragColor = vec4(mix(uBase, uHot, tail), a);
        #include <colorspace_fragment>
      }`,
  });
  const beam = new THREE.Mesh(tube, beamMat);
  root.add(beam);

  const headMat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: new THREE.Color(BEAM.head),
    depthWrite: false,
    transparent: true,
  });
  const head = new THREE.Sprite(headMat);
  head.scale.setScalar(0.075);
  root.add(head);
  const headLight = new THREE.PointLight(BEAM.glow, 0, 0, 1.2);
  root.add(headLight);

  await renderer.compileAsync(scene, camera);

  let vw = o.width;
  let vh = o.height;
  return {
    render(st) {
      const visH = 2 * CAM_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
      const unit = visH / st[F.vh];
      const scale = st[F.w] * unit;
      root.position.set((st[F.cx] - st[F.vw] / 2) * unit, -(st[F.cy] - st[F.vh] / 2) * unit, 0);
      root.scale.setScalar(scale);
      root.rotation.set(st[F.ty], st[F.tx], 0);

      MARK.pieces.forEach((piece, i) => {
        const a = st[F.a0 + i];
        const p = poseFor(piece, i, a, st[F.k0 + i]);
        const { mesh, mat, lit, home } = pieces[i];
        mesh.position.set(home.x + p.dx / W, home.y - p.dy / W, p.dz);
        mesh.rotation.set(p.rx, p.ry, -p.rz);
        mat.opacity = p.opacity;
        lit.value = smoothstep(0.72, 1, a);
        // lit pieces show the logo's own colours: reflections of the white room fade out as they light
        mat.envMapIntensity = 1 - lit.value;
        mat.specularIntensity = 1 - lit.value;
        if (!o.lite) mat.clearcoat = Math.max(0.01, 0.8 * (1 - lit.value));
      });

      const draw = st[F.draw];
      const h = headAt(draw);
      beamU.uHead.value = h.s;
      beamU.uAlpha.value = st[F.beam];
      beam.visible = draw > 0.001 && st[F.beam] > 0.001;
      const hv = toLocal(h.x, h.y);
      const headOn = smoothstep(0, 0.02, draw) * (1 - smoothstep(0.97, 1, draw)) * st[F.beam];
      head.position.set(hv.x, hv.y, 0.03);
      headMat.opacity = headOn;
      head.visible = headOn > 0.001;
      headLight.position.set(hv.x, hv.y, 0.12);
      headLight.intensity = headOn * 3.2;
      headLight.distance = 0.55 * scale;

      if (vw !== st[F.vw] || vh !== st[F.vh]) {
        vw = st[F.vw];
        vh = st[F.vh];
      }
      renderer.render(scene, camera);
    },
    resize(w, hgt) {
      if (!w || !hgt) return;
      camera.aspect = w / hgt;
      camera.updateProjectionMatrix();
      renderer.setSize(w, hgt, false);
    },
  };
}
