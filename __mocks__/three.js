// Stub minimal three untuk Jest (T-405). Hanya API yang dipakai HeartView3D
// dan muatGlb — kelas menyimpan argumen konstruktor agar tes bisa memeriksa
// properti material (mis. opacity). Bukan three beneran; jangan dipakai
// untuk logika yang butuh geometri nyata.
class Vector3 {
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  clone() {
    return new Vector3(this.x, this.y, this.z);
  }
  copy(v) {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  toArray() {
    return [this.x, this.y, this.z];
  }
}

class Color {
  constructor(c) {
    // T-414: terima string hex ('#962D2A'), angka, atau Color lain
    // (komponen mengoper Color hasil clone sebagai color/emissive).
    this.value = c instanceof Color ? c.value : c;
  }
  set(c) {
    this.value = c instanceof Color ? c.value : c;
    return this;
  }
  clone() {
    return new Color(this.value);
  }
  // T-414: tes memeriksa warna material lewat getHexString().
  getHexString() {
    const v = this.value;
    if (typeof v === 'string') return v.replace('#', '').toLowerCase();
    if (typeof v === 'number') return v.toString(16).padStart(6, '0');
    return '000000';
  }
}

class MeshStandardMaterial {
  constructor(params = {}) {
    Object.assign(this, params);
    this.isMeshStandardMaterial = true;
    this.color = new Color(params.color);
    this.emissive = new Color(params.emissive ?? 0);
    this.emissiveIntensity = params.emissiveIntensity ?? 1;
  }
}

// T-414: MeshPhysicalMaterial (clearcoat) — bentuk sama seperti Standard,
// ditambah penanda isMeshPhysicalMaterial.
class MeshPhysicalMaterial {
  constructor(params = {}) {
    Object.assign(this, params);
    this.isMeshPhysicalMaterial = true;
    this.color = new Color(params.color);
    this.emissive = new Color(params.emissive ?? 0);
    this.emissiveIntensity = params.emissiveIntensity ?? 1;
  }
}

class MeshBasicMaterial {
  constructor(params = {}) {
    Object.assign(this, params);
    this.isMeshBasicMaterial = true;
    this.color = new Color(params.color);
  }
}

class CatmullRomCurve3 {
  constructor(points = []) {
    this.points = points;
  }
  getPoint(t) {
    const n = this.points.length;
    if (n === 0) return new Vector3();
    if (n === 1) return this.points[0].clone();
    const k = Math.min(Math.max(t, 0), 1) * (n - 1);
    const i = Math.min(Math.floor(k), n - 2);
    const f = k - i;
    const a = this.points[i];
    const b = this.points[i + 1];
    return new Vector3(
      a.x + (b.x - a.x) * f,
      a.y + (b.y - a.y) * f,
      a.z + (b.z - a.z) * f,
    );
  }
}

class TubeGeometry {
  constructor(curve, segments, radius) {
    this.curve = curve;
    this.segments = segments;
    this.radius = radius;
  }
  dispose() {}
}

class SphereGeometry {
  constructor(radius) {
    this.radius = radius;
  }
  dispose() {}
}

class Box3 {
  constructor() {
    this.min = new Vector3();
    this.max = new Vector3();
  }
  setFromObject() {
    return this;
  }
  getSize(v) {
    return v.set(0, 1, 0);
  }
  getCenter(v) {
    return v.set(0, 0, 0);
  }
}

class Group {
  constructor() {
    this.children = [];
    this.position = new Vector3();
    this.scale = new Vector3(1, 1, 1);
    this.rotation = { x: 0, y: 0, z: 0 };
  }
  add(c) {
    this.children.push(c);
    return this;
  }
}

const DoubleSide = 2;
const FrontSide = 0;
const RGBAFormat = 1023;
const MathUtils = {
  clamp: (v, a, b) => Math.min(Math.max(v, a), b),
};

// T-431: DataTexture (tekstur gradasi panggung) — menyimpan data +
// ukuran + format agar tes bisa memeriksa; flipY/needsUpdate
// properti biasa seperti three asli.
class DataTexture {
  constructor(data, width, height, format) {
    this.image = { data, width, height };
    this.format = format;
    this.flipY = false;
    this.needsUpdate = false;
  }
  dispose() {}
}

module.exports = {
  Vector3,
  Color,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  MeshBasicMaterial,
  CatmullRomCurve3,
  TubeGeometry,
  SphereGeometry,
  Box3,
  Group,
  DoubleSide,
  FrontSide,
  RGBAFormat,
  DataTexture,
  MathUtils,
};
