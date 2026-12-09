// 실제 방송처럼 보이는 화면: 장면 1 뉴스룸(점 세계 지도 벽 + 넓은 앵커 데스크, 5가지 색)과
// 장면 2 날씨 예보(왼쪽 날씨 표 + 날씨에 따라 바뀌는 흐릿한 사진 느낌 배경). 2026-11 교사가 고른 시안 A(뉴스룸)·B(날씨 예보).
// 여기 색 값은 영상 속 꾸미기(배경 그림)다 — CLAUDE.md 의 꾸미기 전용 파일 예외.
import { W, H, rr, font, fitText, lin, drawIcon, layer, drawPhoto, DUST_COLOR } from "./art.js?v=2.8";
import { weatherLabel, newsLabel } from "./data.js?v=2.8";

const TAU = Math.PI * 2;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const fill = (ctx, c) => { ctx.fillStyle = c; ctx.fill(); };

/* ───────── 세계 지도(점) ───────── */
const LAND = [
  [[-168, 66], [-160, 71], [-140, 70], [-120, 74], [-95, 72], [-80, 73], [-62, 60], [-55, 52], [-66, 45], [-75, 38], [-81, 30], [-80, 25], [-90, 29], [-97, 26], [-97, 20], [-88, 15], [-83, 9], [-78, 8], [-92, 15], [-105, 20], [-112, 28], [-117, 32], [-124, 40], [-125, 48], [-135, 58], [-150, 60], [-165, 60]],
  [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-60, 82], [-70, 77], [-55, 70]],
  [[-78, 8], [-60, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-65, -42], [-68, -55], [-75, -50], [-72, -30], [-70, -18], [-80, -5], [-80, 2]],
  [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 58], [5, 62], [15, 69], [28, 71], [40, 68], [45, 60], [40, 45], [30, 41], [27, 36], [20, 40], [15, 38], [12, 44], [5, 43], [0, 38]],
  [[-6, 50], [2, 51], [0, 55], [-3, 59], [-6, 56]],
  [[-17, 21], [-16, 14], [-12, 7], [-5, 5], [5, 4], [9, 4], [10, -2], [13, -12], [12, -18], [18, -34], [25, -34], [32, -28], [35, -20], [40, -15], [40, -5], [43, 0], [51, 11], [43, 12], [35, 28], [32, 31], [20, 32], [10, 37], [0, 36], [-9, 32], [-13, 27]],
  [[44, -13], [50, -15], [47, -25], [44, -22]],
  [[40, 45], [36, 36], [34, 28], [43, 13], [52, 16], [57, 23], [62, 25], [67, 25], [72, 20], [77, 8], [80, 15], [88, 22], [92, 21], [98, 16], [100, 13], [103, 1], [105, 10], [109, 12], [108, 21], [117, 23], [122, 30], [121, 40], [127, 36], [129, 35], [129, 42], [140, 46], [142, 53], [137, 55], [156, 58], [163, 60], [178, 65], [180, 70], [140, 73], [110, 77], [80, 73], [68, 69], [55, 68], [45, 60]],
  [[130, 31], [136, 34], [140, 36], [142, 40], [141, 45], [139, 42], [135, 35]],
  [[95, 5], [105, -6], [115, -8], [125, -9], [140, -3], [150, -6], [140, -9], [120, -10], [105, -7], [97, 2]],
  [[114, -22], [122, -17], [130, -12], [137, -12], [142, -11], [146, -19], [153, -27], [150, -37], [141, -38], [135, -34], [129, -32], [115, -34]],
  [[172, -34], [178, -38], [174, -41], [168, -46], [166, -45]],
];
const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
let DOTS = null;
function landDots(step = 3) {
  if (DOTS) return DOTS;
  DOTS = [];
  for (let lat = 80; lat >= -58; lat -= step) for (let lon = -180; lon < 180; lon += step) if (LAND.some((p) => inPoly(lon, lat, p))) DOTS.push([lon, lat]);
  return DOTS;
}
/** 점으로 찍은 세계 지도. (x,y,w,h) 안에 경도 -180~180, 위도 80~-58 */
function worldMap(ctx, x, y, w, h, color, r) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [lon, lat] of landDots()) {
    const px = x + ((lon + 180) / 360) * w, py = y + ((80 - lat) / 138) * h;
    ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU);
  }
  ctx.fill();
}

/* ───────── 공통: 오른쪽 위 방송 로고, 왼쪽 위 LIVE ───────── */
export function logo(ctx, name) {
  const text = String(name || "").trim() ? newsLabel(name) : "";   // 비워 두면 아이콘만
  ctx.save();
  ctx.font = font(900, 40);
  const tw = text ? Math.min(380, ctx.measureText(text).width) : -6;
  const x1 = W - 40, x0 = x1 - tw - 58, y = 58;
  // 마크: 겹친 원 두 개
  ctx.beginPath(); ctx.arc(x0 + 18, y, 18, 0, TAU); fill(ctx, "#ff8a00");
  ctx.beginPath(); ctx.arc(x0 + 34, y, 18, 0, TAU); ctx.globalAlpha = 0.9; fill(ctx, "#0a84ff"); ctx.globalAlpha = 1;
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
  ctx.fillStyle = "#ffffff"; ctx.textBaseline = "middle";
  if (text) fitText(ctx, text, x1, y + 2, 380, 40, 900, "right");
  ctx.restore();
}
export function liveTag(ctx, dateText) {
  ctx.save();
  rr(ctx, 36, 34, 92, 40, 8); fill(ctx, "#e0193b");
  ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.font = font(900, 22); ctx.textAlign = "left";
  ctx.beginPath(); ctx.arc(56, 54, 6, 0, TAU); ctx.fill(); ctx.fillText("LIVE", 68, 55);
  if (dateText) { ctx.font = font(700, 22); ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8; ctx.fillText(dateText, 140, 55); }
  ctx.restore();
}

/* ───────── 뉴스룸 5가지 색(스튜디오 고르기) ───────── */
const THEMES = {
  1: { wall: ["#1f6fe0", "#0b3f9e", "#041a4f"], grid: "rgba(140,200,255,.13)", map: "rgba(120,190,255,.75)", glow: "#7cc4ff", floor: ["#0e5cc8", "#06266b"], line: "#3aa0ff" },
  2: { wall: ["#24408f", "#0f1d4f", "#03081f"], grid: "rgba(150,170,255,.12)", map: "rgba(150,175,255,.7)", glow: "#9fb4ff", floor: ["#18286a", "#050b22"], line: "#6f8cff" },
  3: { wall: ["#8150e6", "#45209e", "#1b0a4f"], grid: "rgba(210,180,255,.13)", map: "rgba(205,175,255,.75)", glow: "#d2b8ff", floor: ["#5a2fc8", "#220b6b"], line: "#b48cff" },
  4: { wall: ["#e2474f", "#9e1f2a", "#4f0a12"], grid: "rgba(255,180,180,.13)", map: "rgba(255,185,185,.7)", glow: "#ffc0c0", floor: ["#c03a3a", "#5a0d12"], line: "#ff7a7a" },
  5: { wall: ["#1fb59a", "#0b7a6a", "#043f39"], grid: "rgba(160,255,225,.12)", map: "rgba(160,255,225,.7)", glow: "#a8ffe2", floor: ["#109a80", "#044038"], line: "#4fe0c0" },
};

/* ───────── 넓은 앵커 데스크(사람 앞에 그려 허리 아래를 가림) ───────── */
function desk(ctx, th) {
  // 데스크는 화면 아래 약 1/9(가운데 높이 약 84px)만: 기상캐스터 상반신이 잘 보이게 낮게
  const x0 = 70, x1 = W - 70, top = 640;
  ctx.save();
  // 윗판(둥글게)
  ctx.beginPath();
  ctx.moveTo(x0, top + 12); ctx.quadraticCurveTo(W / 2, top - 20, x1, top + 12);
  ctx.lineTo(x1 - 6, top + 24); ctx.quadraticCurveTo(W / 2, top + 2, x0 + 6, top + 24); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, top - 16, 0, top + 24, ["#f4f8ff", "#b9cbe6"]); ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 20; ctx.fill();
  ctx.shadowColor = "transparent";
  // 앞판
  ctx.beginPath();
  ctx.moveTo(x0 + 6, top + 24); ctx.quadraticCurveTo(W / 2, top + 2, x1 - 6, top + 24);
  ctx.lineTo(x1 - 24, H); ctx.lineTo(x0 + 24, H); ctx.closePath();
  ctx.fillStyle = lin(ctx, x0, 0, x1, 0, ["#e9f0fb", "#9fb6d8", "#e9f0fb"]); ctx.fill();
  // 빛 줄
  ctx.strokeStyle = th.line; ctx.lineWidth = 4; ctx.shadowColor = th.line; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(x0 + 20, top + 42); ctx.quadraticCurveTo(W / 2, top + 18, x1 - 20, top + 42); ctx.stroke();
  ctx.shadowColor = "transparent";
  // 앞판 글자
  ctx.save(); ctx.translate(W / 2 + 330, top + 62); ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = th.line; ctx.font = font(900, 30); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.shadowColor = th.line; ctx.shadowBlur = 12; ctx.fillText("NEWS", 0, 0); ctx.restore();
  ctx.restore();
}

/* ───────── 장면 1 뉴스룸 뒤 배경(점 세계 지도 벽, 천장 빛 띠) ───────── */
function newsroom(ctx, th) {
  const g = ctx.createRadialGradient(W / 2, 300, 60, W / 2, 360, 900);
  g.addColorStop(0, th.wall[0]); g.addColorStop(0.55, th.wall[1]); g.addColorStop(1, th.wall[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = th.grid; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 70); ctx.lineTo(x, 600); ctx.stroke(); }
  for (let y = 70; y <= 600; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.save(); ctx.shadowColor = th.glow; ctx.shadowBlur = 10;
  worldMap(ctx, 40, 90, W - 80, 470, th.map, 3.2);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 10; ctx.shadowColor = th.glow; ctx.shadowBlur = 40;
  ctx.beginPath(); ctx.ellipse(W / 2, -120, 760, 190, 0, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W / 2, -90, 700, 150, 0, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 7; i++) {
    const x = 140 + i * 166, gg = ctx.createRadialGradient(x, 70, 0, x, 70, 70);
    gg.addColorStop(0, "rgba(255,255,255,.55)"); gg.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = gg; ctx.fillRect(x - 70, 0, 140, 140);
  }
  ctx.fillStyle = lin(ctx, 0, 600, 0, H, th.floor); ctx.fillRect(0, 600, W, H - 600);
  ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.fillRect(0, 600, W, 3);
}

/** 장면 1 뉴스룸. id = 스튜디오 번호(1~5), person(ctx) = 사람 그리기(데스크 뒤) */
export function drawNewsroom(ctx, id, st, person, cache, photo = null) {
  const th = THEMES[id] || THEMES[1];
  // 학생이 고른 사진이 있으면 뉴스룸 벽 대신 사진(데스크·로고는 그대로)
  if (photo) drawPhoto(ctx, photo, "none", 0);
  else layer(ctx, cache, `room:${id}`, (c) => newsroom(c, th));
  person(ctx);
  desk(ctx, th);
  liveTag(ctx, "");
  logo(ctx, st.setup.news);
}

/* ───────── 장면 2 배경: 흐릿한 사진 느낌(날씨별) ───────── */
function backdrop(out, weather) {
  // 흐림 효과는 다 그린 뒤 한 번만 건다(선마다 걸면 아주 느림)
  const layer = document.createElement("canvas"); layer.width = W; layer.height = H;
  let ctx = layer.getContext("2d");
  const kind = ["snow", "cold"].includes(weather) ? "frost" : ["rain", "heavy", "storm"].includes(weather) ? "rain"
    : ["cloudy", "fog", "dust", "wind"].includes(weather) ? "gray" : "sun";
  const sky = { frost: ["#c9dcef", "#f2f7fc"], rain: ["#5b6f86", "#9fb0c2"], gray: ["#8e9aa8", "#cfd6de"], sun: ["#3d8fe6", "#bfe0ff"] }[kind];
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, sky); ctx.fillRect(0, 0, W, H);
  if (kind === "frost") {
    // 서리 내린 나뭇가지
    const branch = (x, y, a, len, w, d) => {
      if (d > 5 || len < 8) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      ctx.strokeStyle = d < 2 ? "rgba(90,105,125,.8)" : "rgba(235,245,255,.95)"; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
      branch(x2, y2, a - 0.45 - rnd(d * 7 + len) * 0.3, len * 0.72, w * 0.7, d + 1);
      branch(x2, y2, a + 0.4 + rnd(d * 3 + len) * 0.3, len * 0.68, w * 0.7, d + 1);
    };
    for (let i = 0; i < 18; i++) branch(rnd(i) * W, H + 20, -Math.PI / 2 + (rnd(i + 3) - 0.5) * 0.9, 130 + rnd(i + 5) * 150, 12, 0);
    for (let i = 0; i < 10; i++) branch(i % 2 ? -10 : W + 10, rnd(i + 30) * H, i % 2 ? -0.3 + rnd(i) * 0.4 : Math.PI + 0.3 - rnd(i) * 0.4, 160, 9, 1);
  } else if (kind === "rain") {
    for (let i = 0; i < 24; i++) { ctx.fillStyle = "rgba(40,52,68,.6)"; const h = 120 + rnd(i) * 260; ctx.fillRect(i * 56, H - h, 46, h); }
    for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(rnd(i) * W, 380 + rnd(i + 2) * 340, 10 + rnd(i + 4) * 30, 0, TAU); fill(ctx, `rgba(255,${190 + rnd(i) * 60 | 0},120,${0.2 + rnd(i + 8) * 0.35})`); }
  } else if (kind === "gray") {
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.ellipse(rnd(i) * W, 100 + rnd(i + 1) * 300, 220, 80, 0, 0, TAU); fill(ctx, "rgba(255,255,255,.25)"); }
    for (let i = 0; i < 20; i++) { ctx.fillStyle = "rgba(70,80,95,.5)"; const h = 80 + rnd(i) * 200; ctx.fillRect(i * 66, H - h, 54, h); }
  } else {
    const g = ctx.createRadialGradient(1000, 90, 10, 1000, 90, 420); g.addColorStop(0, "rgba(255,250,220,.95)"); g.addColorStop(1, "rgba(255,250,220,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { ctx.beginPath(); ctx.arc(rnd(i) < 0.5 ? rnd(i + 1) * 260 : W - rnd(i + 1) * 300, 380 + rnd(i + 2) * 360, 26 + rnd(i + 3) * 40, 0, TAU); fill(ctx, `rgba(${60 + rnd(i) * 50 | 0},${150 + rnd(i + 5) * 60 | 0},${70 + rnd(i) * 40 | 0},.75)`); }
  }
  out.fillStyle = lin(out, 0, 0, 0, H, sky); out.fillRect(0, 0, W, H);   // 가장자리가 흐려져 비지 않게 바탕을 먼저
  if ("filter" in out) out.filter = "blur(6px)";
  out.drawImage(layer, 0, 0);
  out.filter = "none";
  layer.width = 0;
  ctx = out;
  // 왼쪽 어둡게(글자가 잘 보이게)
  ctx.fillStyle = lin(ctx, 0, 0, W * 0.6, 0, ["rgba(0,10,30,.35)", "rgba(0,10,30,0)"]); ctx.fillRect(0, 0, W * 0.6, H);
  if (kind === "rain") {   // 유리창에 맺힌 빗방울(또렷하게)
    for (let i = 0; i < 140; i++) {
      const x = rnd(i + 50) * W, y = rnd(i + 90) * H, r = 2 + rnd(i + 7) * 7;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); fill(ctx, "rgba(220,235,255,.28)");
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, TAU); fill(ctx, "rgba(255,255,255,.6)");
      if (rnd(i + 3) > 0.8) { ctx.fillStyle = "rgba(220,235,255,.22)"; ctx.fillRect(x - 1, y, 2, 30 + rnd(i) * 60); }
    }
  }
  if (kind === "frost") {   // 반짝이는 서리
    for (let i = 0; i < 90; i++) { ctx.beginPath(); ctx.arc(rnd(i + 11) * W, rnd(i + 13) * H, 1 + rnd(i) * 2.5, 0, TAU); fill(ctx, "rgba(255,255,255,.85)"); }
  }
}

function tempPair(ctx, x, y, a, b, size = 48) {
  ctx.save(); ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.font = font(900, size);
  ctx.fillStyle = "#7cc8ff"; ctx.fillText(a === "" ? "-" : String(a), x, y);
  ctx.fillStyle = "#ffd94a"; ctx.fillText(b === "" ? "-" : String(b), x + size * 2.1, y);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = font(700, size * 0.5); ctx.fillText("/", x + size * 1.05, y);
  ctx.restore();
}

/** 장면 2 왼쪽 날씨 표: 활동지 '날씨 조사하기' 표처럼 항목 | 오늘 | 내일, 아래에 과학 한 줄·생활 꿀팁 */
function forecastTable(ctx, st, t) {
  const f = st.forecast, x = 36, y = 72, w = 600, kw = 150;
  const cw = (w - kw) / 2, c1 = x + kw + cw / 2, c2 = x + kw + cw * 1.5;   // 오늘·내일 칸 가운데
  // 빈칸·'.'(모르는 칸) → "-", 강수량 0 → "-"(기상청 표기)
  const dash = (v, unit = "", zeroDash = false) => { const s = String(v ?? "").trim(); return s === "" || s === "." || (zeroDash && Number(s) === 0) ? "-" : `${s}${unit}`; };
  ctx.save();
  ctx.textBaseline = "middle";
  // 머리줄: 지역 | 오늘 (날짜) | 내일 (날짜)
  ctx.fillStyle = "#0a84ff"; ctx.fillRect(x, y, w, 52);
  ctx.fillStyle = "#fff"; fitText(ctx, f.region || "날씨", x + 18, y + 27, kw - 24, 28, 900);
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.date || "");
  let d1 = "", d2 = "";
  if (d) {
    const a = new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3])), b = new Date(a); b.setDate(a.getDate() + 1);
    const W = "일월화수목금토";
    d1 = ` ${a.getMonth() + 1}월 ${a.getDate()}일 (${W[a.getDay()]})`; d2 = ` ${b.getMonth() + 1}월 ${b.getDate()}일 (${W[b.getDay()]})`;
  }
  fitText(ctx, `오늘${d1}`, c1, y + 27, cw - 16, 28, 900, "center");
  fitText(ctx, `내일${d2}`, c2, y + 27, cw - 16, 28, 900, "center");
  // 날씨 그림줄
  const iy = y + 52;
  ctx.fillStyle = "rgba(8,30,70,.84)"; ctx.fillRect(x, iy, w, 96);
  ctx.fillStyle = "rgba(255,255,255,.85)"; fitText(ctx, "날씨", x + 18, iy + 48, kw - 24, 24, 700);
  drawIcon(ctx, f.weather, c1, iy + 36, 60, t);
  drawIcon(ctx, f.tweather, c2, iy + 36, 60, t);
  ctx.fillStyle = "#fff";
  fitText(ctx, weatherLabel(f.weather), c1, iy + 78, cw - 16, 22, 900, "center");
  fitText(ctx, weatherLabel(f.tweather), c2, iy + 78, cw - 16, 22, 900, "center");
  // 항목 줄(활동지 순서)
  const rows = [
    ["기온", null, null],
    ["체감온도", [dash(f.feel, "°"), "#fff"], [dash(f.tfeel, "°"), "#fff"]],
    ["강수량", [dash(f.rain, "mm", true), "#fff"], [dash(f.train, "mm", true), "#fff"]],
    ["습도", [dash(f.humid, "%"), "#fff"], [dash(f.thumid, "%"), "#fff"]],
    ["바람", [f.wind, "#fff"], [f.twind, "#fff"]],
    ["구름의 양", [f.cloud, "#fff"], [f.tcloud, "#fff"]],
    ["미세먼지", [f.dust, DUST_COLOR[f.dust] || "#fff"], [f.tdust, DUST_COLOR[f.tdust] || "#fff"]],
  ];
  const ry = iy + 96, rh = 42;
  rows.forEach(([k, a, b], i) => {
    const yy = ry + i * rh, cy = yy + rh / 2;
    ctx.fillStyle = i % 2 ? "rgba(8,30,70,.72)" : "rgba(12,40,90,.8)"; ctx.fillRect(x, yy, w, rh);
    ctx.fillStyle = "rgba(255,255,255,.85)"; fitText(ctx, k, x + 18, cy, kw - 24, 22, 700);
    if (!a) {   // 기온: 최저(파랑) / 최고(노랑)
      tempMini(ctx, c1, cy, f.tmin, f.tmax); tempMini(ctx, c2, cy, f.ttmin, f.ttmax);
      return;
    }
    ctx.fillStyle = a[1]; fitText(ctx, a[0], c1, cy, cw - 16, 24, 900, "center");
    ctx.fillStyle = b[1]; fitText(ctx, b[0], c2, cy, cw - 16, 24, 900, "center");
  });
  // 과학 한 줄·생활 꿀팁
  let by = ry + rows.length * rh + 6;
  const bar = (tag, text, bg, tagBg, ink) => {
    ctx.fillStyle = bg; ctx.fillRect(x, by, w, 50);
    ctx.fillStyle = tagBg; ctx.fillRect(x, by, 78, 50);
    ctx.fillStyle = "#fff"; fitText(ctx, tag, x + 39, by + 26, 66, 22, 900, "center");
    ctx.fillStyle = ink; fitText(ctx, text, x + 92, by + 26, w - 106, 23, 900, "left", 15);
    by += 54;
  };
  const real = (v) => { const s = String(v ?? "").trim(); return s !== "" && s !== "."; };
  if (real(f.sci)) bar("과학", f.sci, "rgba(224,242,255,.95)", "#0a84ff", "#06264d");
  if (real(f.tip)) bar("꿀팁", f.tip, "rgba(255,214,10,.95)", "#b8860b", "#3a2a00");
  ctx.restore();
}

/** 기온 한 칸: 최저(파랑) / 최고(노랑) */
function tempMini(ctx, cx, cy, a, b) {
  ctx.save(); ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.font = font(900, 26);
  const nd = (v) => { const s = String(v ?? "").trim(); return s === "" || s === "."; };
  ctx.fillStyle = "#7cc8ff"; ctx.fillText(nd(a) ? "-" : `${a}°`, cx - 46, cy);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = font(700, 18); ctx.fillText("/", cx, cy);
  ctx.fillStyle = "#ffd94a"; ctx.font = font(900, 26); ctx.fillText(nd(b) ? "-" : `${b}°`, cx + 46, cy);
  ctx.restore();
}

/** 장면 2 날씨 예보. 배경은 오늘 날씨에 따라 바뀐다 */
export function drawForecast(ctx, st, t, person, cache, photo = null, compact = false) {
  if (photo) {
    // 학생이 고른 사진 위에, 왼쪽을 조금 어둡게 해서 날씨 표 글자가 잘 보이게
    drawPhoto(ctx, photo, "none", 0);
    ctx.fillStyle = lin(ctx, 0, 0, W * 0.6, 0, ["rgba(0,10,30,.45)", "rgba(0,10,30,0)"]); ctx.fillRect(0, 0, W * 0.6, H);
  } else layer(ctx, cache, `bd:${st.forecast.weather}`, (c) => backdrop(c, st.forecast.weather));
  person(ctx);
  // compact: 아래에 자막 띠가 있으면 날씨 표를 조금 줄여(90%) 자막과 겹치지 않게
  if (compact) { ctx.save(); ctx.translate(36, 72); ctx.scale(0.88, 0.88); ctx.translate(-36, -72); }
  forecastTable(ctx, st, t);
  if (compact) ctx.restore();
  logo(ctx, st.setup.news);
}
