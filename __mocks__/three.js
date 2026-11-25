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
    this.value = c;
  }
  set(c) {
    this.value = c;
    return this;
  }
  clone() {
    return new Color(this.value);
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
const MathUtils = {
  clamp: (v, a, b) => Math.min(Math.max(v, a), b),
};

module.exports = {
  Vector3,
  Color,
  MeshStandardMaterial,
  MeshBasicMaterial,
  CatmullRomCurve3,
  TubeGeometry,
  SphereGeometry,
  Box3,
  Group,
  DoubleSide,
  FrontSide,
  MathUtils,
};
