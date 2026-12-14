import { colors } from './lessons.js';
import { partAnchors } from './part-views.js';

export const TAU = Math.PI * 2;
export const rad = degrees => degrees * Math.PI / 180;
export const wrap = (value, span) => ((value % span) + span) % span;

export function surface(part) {
  return Object.assign([], { part });
}

export function face(mesh, points, material, part = mesh.part) {
  mesh.push({ points, material, part });
}

const ringPoint = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];

export function box(mesh, center, size, material) {
  const points = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ].map(point => point.map((v, i) => center[i] + v * size[i] / 2));
  for (const indices of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [0, 1, 5, 4], [3, 7, 6, 2]]) {
    face(mesh, indices.map(i => points[i]), material);
  }
}

export function tube(mesh, x1, x2, inner, outer, material, start = 0, end = TAU, segments = 32) {
  const point = (x, r, i) => ringPoint(x, r, start + (end - start) * i / segments);
  for (let i = 0; i < segments; i++) {
    const a = point(x1, outer, i), b = point(x1, outer, i + 1);
    const c = point(x2, outer, i + 1), d = point(x2, outer, i);
    const e = point(x1, inner, i), f = point(x1, inner, i + 1);
    const g = point(x2, inner, i + 1), h = point(x2, inner, i);
    face(mesh, [a, b, c, d], material);
    face(mesh, [a, e, f, b], material);
    face(mesh, [d, c, g, h], material);
    if (inner) face(mesh, [e, h, g, f], material);
    if (i === 0 && end - start < TAU) face(mesh, [a, d, h, e], material);
    if (i === segments - 1 && end - start < TAU) face(mesh, [b, f, g, c], material);
  }
}

export function cylinder(mesh, x1, x2, radius, material, segments = 32) {
  tube(mesh, x1, x2, 0, radius, material, 0, TAU, segments);
}

export function revolve(point, angle) {
  const [x, y, z] = point;
  return [x, y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
}

export function rotateZ(point, angle) {
  const [x, y, z] = point;
  return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle), z];
}

export function merge(target, source, transform = point => point) {
  for (const { points, material, part } of source) face(target, points.map(transform), material, part);
  return target;
}

export function bar(mesh, from, to, width, material) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const piece = surface();
  box(piece, [length / 2, 0, 0], [length, width, width], material);
  merge(mesh, piece, point => rotateZ(point, angle).map((value, i) => value + from[i]));
}

const rgb = hex => hex.match(/\w\w/g).map(value => parseInt(value, 16));
const palette = new Map();
function tint(material, brightness, dim) {
  const key = `${material}:${Math.round(brightness * 32)}:${dim}`;
  if (palette.has(key)) return palette.get(key);
  const lit = rgb(colors[material]).map(channel => Math.min(255, channel * brightness + Math.max(0, brightness - 1) * 20));
  const gray = lit[0] * .213 + lit[1] * .715 + lit[2] * .072;
  const result = lit.map(channel => Math.round(dim === 'context'
    ? channel * .21 + gray * .27 + 239 * .52
    : dim ? channel * .47 + 229 * .53 : channel));
  const color = `rgb(${result.join(',')})`;
  palette.set(key, color);
  return color;
}

function projectFace({ points, material, part }, view, center, scale, selected, contextual) {
  const vertices = points.map(point => view(point, part));
  const [a, b, c, d = a] = vertices;
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  let normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (Math.hypot(...normal) < 1e-5) {
    const w = d.map((n, i) => n - a[i]);
    normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  }
  const length = Math.hypot(...normal);
  if (length < 1e-5 || normal[2] < .0002) return null;
  const light = (.64 * normal[1] - .28 * normal[0] + .58 * normal[2]) / length;
  const brightness = .77 + .42 * light;
  return {
    focused: part === selected,
    vertices: vertices.map(([x, y]) => [center[0] + x * scale, center[1] - y * scale]),
    z: vertices.reduce((total, point) => total + point[2], 0) / vertices.length,
    fill: tint(material, brightness, selected && part !== selected && (contextual ? 'context' : true)),
  };
}

const cueColors = { field: '#7255a5', current: '#186e5b', motion: '#286181', signal: '#94542a', support: '#536b80' };
const focusInk = '#853921';

function trace(path, points, closed = false) {
  path.moveTo(...points[0]);
  for (const point of points.slice(1)) path.lineTo(...point);
  if (closed) path.closePath();
}

function drawPath(ctx, points, color, { directed, travel = 0, moving = false } = {}) {
  const segments = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const dx = points[i][0] - x, dy = points[i][1] - y;
    const length = Math.hypot(dx, dy);
    if (length > .1) segments.push({ x, y, dx, dy, length, start: total });
    total += length;
  }
  if (total < 12) return;
  const at = fraction => {
    const distance = fraction * total;
    const segment = segments.find(item => item.start + item.length >= distance) ?? segments.at(-1);
    const t = (distance - segment.start) / segment.length;
    return [segment.x + segment.dx * t, segment.y + segment.dy * t, Math.atan2(segment.dy, segment.dx)];
  };

  ctx.beginPath();
  trace(ctx, points);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fffdf6';
  ctx.stroke();
  ctx.lineWidth = directed ? 2.25 : 1.6;
  ctx.strokeStyle = color;
  ctx.setLineDash(directed ? [] : [3, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  if (!directed) return;
  ctx.fillStyle = color;
  for (const fraction of total > 170 ? [.24, .53, .83] : [.84]) {
    const [x, y, angle] = at(fraction);
    const wings = [-1, 1].map(side => {
      const wing = angle + side * .52;
      return [x - 10 * Math.cos(wing), y - 10 * Math.sin(wing)];
    });
    ctx.beginPath();
    trace(ctx, [[x, y], ...wings], true);
    ctx.fill();
  }
  if (moving) {
    const [x, y] = at(wrap(travel, 1));
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#fffdf6';
    ctx.stroke();
  }
}

function drawCue(ctx, mesh, cue, position) {
  const color = cueColors[cue.kind];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = cue.signalOn ? .93 : .25;
  if (cue.paths) {
    for (const line of cue.paths.lines) {
      drawPath(ctx, line.map(([part, point]) => position(point, part)), color, {
        directed: true, moving: cue.paths.moving, travel: cue.elapsed * .63,
      });
    }
    for (const [text, part, point] of cue.paths.labels ?? []) {
      const [x, y] = position(point, part);
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, TAU);
      ctx.fillStyle = '#fffdf6';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.35;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y);
    }
  } else if (cue.arcs.length) {
    const centers = partAnchors(mesh, cue.arcs.map(arc => arc.part));
    cue.arcs.forEach(({ part, axis, radius, sign, center }, index) => {
      const anchor = center ?? (axis === 'x' ? [centers[index][0], 0, 0] : centers[index]);
      const points = Array.from({ length: 19 }, (_, i) => {
        const angle = .33 + sign * i * .19;
        const y = radius * Math.cos(angle), side = radius * Math.sin(angle);
        const [x0, y0, z0] = anchor;
        return position(axis === 'x' ? [x0, y0 + y, z0 + side] : [x0 - side, y0 + y, z0], part);
      });
      drawPath(ctx, points, color, { directed: true });
    });
  } else {
    const points = partAnchors(mesh, cue.parts).map((point, i) => position(point, cue.parts[i]));
    drawPath(ctx, points, color);
  }
  ctx.restore();
}

function drawOutline(ctx, faces) {
  const outline = new Path2D();
  for (const { vertices } of faces) trace(outline, vertices, true);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#fffdf6';
  ctx.stroke(outline);
  ctx.lineWidth = 3.7;
  ctx.strokeStyle = focusInk;
  ctx.stroke(outline);
  ctx.restore();
}

function drawFocusLeader(ctx, faces, start, width, height) {
  const centers = faces.map(({ vertices }) => [
    vertices.reduce((sum, point) => sum + point[0], 0) / vertices.length,
    vertices.reduce((sum, point) => sum + point[1], 0) / vertices.length,
  ]).filter(([x, y]) => x > 4 && y > 4 && x < width - 4 && y < height - 4);
  if (!centers.length) return;
  const nearest = ([x, y]) => (x - start[0]) ** 2 + (y - start[1]) ** 2;
  const [x, y] = centers.reduce((best, point) => nearest(point) < nearest(best) ? point : best);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  trace(ctx, [start, [start[0], start[1] + 9], [x, y]]);
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#fffdf6';
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = focusInk;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 4.3, 0, TAU);
  ctx.fillStyle = focusInk;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#fffdf6';
  ctx.stroke();
  ctx.restore();
}

export function render(canvas, mesh, camera, selected, { layout, cue, focusOrigin, outline = Boolean(focusOrigin) } = {}) {
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
  const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
  const view = (point, part) => {
    const translation = layout?.translations[part];
    const origin = layout?.center;
    const x = point[0] + (translation?.[0] ?? 0) - (origin?.[0] ?? 0);
    const y = point[1] + (translation?.[1] ?? 0) - (origin?.[1] ?? 0);
    const z = point[2] + (translation?.[2] ?? 0) - (origin?.[2] ?? 0);
    const depth = x * sy + z * cy;
    return [x * cy - z * sy, y * cp - depth * sp, y * sp + depth * cp];
  };
  const scale = Math.min(width / 9.3, height / 5.9) * camera.zoom * (layout?.scale ?? 1);
  const center = [width / 2, height * .49];
  const shadow = ctx.createRadialGradient(center[0], center[1] + 1.55 * scale, 0, center[0], center[1] + 1.55 * scale, 3.7 * scale);
  shadow.addColorStop(0, '#4c432234');
  shadow.addColorStop(.58, '#4c432211');
  shadow.addColorStop(1, '#4c432200');
  ctx.save();
  ctx.translate(center[0], center[1] + 1.55 * scale);
  ctx.scale(1, .19);
  ctx.translate(-center[0], -center[1] - 1.55 * scale);
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
  const faces = mesh.map(item => projectFace(item, view, center, scale, selected, outline)).filter(Boolean);
  faces.sort((a, b) => a.z - b.z);
  const focusedFaces = outline ? faces.filter(item => item.focused) : [];
  if (focusedFaces.length) drawOutline(ctx, focusedFaces);
  ctx.lineJoin = 'round';
  ctx.lineWidth = .55;
  for (const item of faces) {
    ctx.beginPath();
    item.vertices.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = item.fill;
    ctx.strokeStyle = item.fill;
    ctx.fill();
    ctx.stroke();
  }
  if (cue) drawCue(ctx, mesh, cue, (point, part) => {
    const [x, y] = view(point, part);
    return [center[0] + x * scale, center[1] - y * scale];
  });
  if (focusOrigin && focusedFaces.length) drawFocusLeader(ctx, focusedFaces, focusOrigin, width, height);
}
