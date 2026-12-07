// TARKAM's picture: a kampung pitch at dusk, under floodlights and
// string lights, market stalls at the corners and a crowd that jumps
// when the ball crosses the line. The pitch itself stays clean and
// high-contrast — a TV broadcast of a street game — so the scoreboard,
// the kits and the ball read at a glance, even shrunk to a thumbnail.
import { BALL, CROWD, PITCH, PLAYER, TEAMS, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CY = PITCH.y + PITCH.height / 2;
const CX = PITCH.x + PITCH.width / 2;

// A fixed-seed crowd, so a staged screenshot is the same every time.
function seededCrowd(seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  const palette = ['#e8b04b', '#d96a4a', '#5a8fd6', '#7ec850', '#c65a9e', '#f2ead8', '#8a6fc0', '#4ab5a0'];
  const people = [];
  for (let band = 0; band < 2; band += 1) {
    const yBase = band === 0 ? CROWD.topY : CROWD.bottomY;
    for (let row = 0; row < CROWD.rows; row += 1) {
      for (let x = 24; x < VIEW.width - 24; x += CROWD.gap) {
        people.push({
          x: x + next() * 12, y: yBase + row * 18,
          r: 6 + next() * 3, color: palette[Math.floor(next() * palette.length)],
          jump: next(), band,
        });
      }
    }
  }
  const stars = [];
  for (let i = 0; i < 60; i += 1) stars.push({ x: next() * VIEW.width, y: next() * 70, r: 0.6 + next() * 1.2 });
  return { people, stars };
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const crowd = seededCrowd(20261207);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, PITCH.y + 40);
    g.addColorStop(0, '#241640');
    g.addColorStop(0.55, '#6e2a4e');
    g.addColorStop(1, '#e8724a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, PITCH.y + 40);
    ctx.fillStyle = '#fff8e0';
    for (const s of crowd.stars) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    // Low sun sinking behind the far stalls.
    const sun = ctx.createRadialGradient(1080, 78, 4, 1080, 78, 60);
    sun.addColorStop(0, 'rgba(255,214,130,0.95)');
    sun.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(1010, 8, 140, 140);
  }

  function drawFloodlights() {
    for (const x of [120, VIEW.width - 120]) {
      ctx.strokeStyle = '#20242e';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 92); ctx.stroke();
      ctx.fillStyle = '#20242e';
      ctx.fillRect(x - 34, 0, 68, 14);
      const cone = ctx.createRadialGradient(x, 12, 4, x, 12, 260);
      cone.addColorStop(0, 'rgba(255,246,200,0.34)');
      cone.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(x - 30, 12); ctx.lineTo(x + 30, 12); ctx.lineTo(x + 150, 300); ctx.lineTo(x - 150, 300); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff6c8';
      for (const dx of [-22, 0, 22]) { ctx.beginPath(); ctx.arc(x + dx, 8, 4, 0, Math.PI * 2); ctx.fill(); }
    }
    // String lights across the top, sagging between the poles.
    ctx.strokeStyle = '#1c2029';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(120, 12);
    ctx.quadraticCurveTo(VIEW.width / 2, 66, VIEW.width - 120, 12);
    ctx.stroke();
    for (let t = 0; t <= 1; t += 0.045) {
      const x = 120 + t * (VIEW.width - 240);
      const y = 12 + Math.sin(t * Math.PI) * 42;
      ctx.fillStyle = ['#ffd76a', '#ff9d5c', '#7ee0a3', '#7ec8ff'][Math.floor(t * 22) % 4];
      ctx.beginPath(); ctx.arc(x, y + 5, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawStalls() {
    // Pasar malam stalls at the four corners, warm light spilling out.
    const stalls = [
      { x: 6, y: PITCH.y + PITCH.height + 8, w: 150, awning: '#d94f3d', sign: 'SATE' },
      { x: VIEW.width - 156, y: PITCH.y + PITCH.height + 8, w: 150, awning: '#3d8fd9', sign: 'ES TEH' },
    ];
    for (const s of stalls) {
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(s.x, s.y, s.w, 44);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(s.x + 6, s.y + 8, s.w - 12, 28);
      ctx.fillStyle = s.awning;
      ctx.beginPath(); ctx.moveTo(s.x - 4, s.y); ctx.lineTo(s.x + s.w + 4, s.y); ctx.lineTo(s.x + s.w - 2, s.y + 14); ctx.lineTo(s.x + 2, s.y + 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(s.sign, s.x + s.w / 2, s.y + 22);
    }
  }

  function drawCrowd(state) {
    const excite = state.crowdExcite;
    for (const p of crowd.people) {
      const jump = excite > 0.55 ? Math.abs(Math.sin((state.time * 7 + p.jump * 9))) * 14 * excite : 0;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y - jump, p.r, 0, Math.PI * 2); ctx.fill();
      if (excite > 0.55) {
        // Arms up when the crowd erupts.
        ctx.strokeStyle = p.color; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p.x - p.r * 0.7, p.y - jump - p.r * 0.4);
        ctx.lineTo(p.x - p.r * 1.4, p.y - jump - p.r * 1.6);
        ctx.moveTo(p.x + p.r * 0.7, p.y - jump - p.r * 0.4);
        ctx.lineTo(p.x + p.r * 1.4, p.y - jump - p.r * 1.6);
        ctx.stroke();
      }
    }
  }

  function drawPitch() {
    // Worn kampung grass: mowing stripes and a few bare patches.
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#3f9e4d' : '#379144';
      ctx.fillRect(PITCH.x + (i * PITCH.width) / 12, PITCH.y, PITCH.width / 12 + 1, PITCH.height);
    }
    ctx.fillStyle = 'rgba(138,122,74,0.35)';
    for (const [x, y, r] of [[0.2, 0.3, 46], [0.62, 0.68, 58], [0.85, 0.22, 34], [0.44, 0.55, 26]]) {
      ctx.beginPath(); ctx.ellipse(PITCH.x + x * PITCH.width, PITCH.y + y * PITCH.height, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
    // The low fence around the pitch.
    ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 5;
    ctx.strokeRect(PITCH.x - 2, PITCH.y - 2, PITCH.width + 4, PITCH.height + 4);
    // Markings.
    ctx.strokeStyle = '#f5f5f0'; ctx.lineWidth = 3; ctx.fillStyle = '#f5f5f0';
    ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    ctx.beginPath(); ctx.moveTo(CX, PITCH.y); ctx.lineTo(CX, PITCH.y + PITCH.height); ctx.stroke();
    ctx.beginPath(); ctx.arc(CX, CY, 78, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(CX, CY, 4, 0, Math.PI * 2); ctx.fill();
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? 1 : -1;
      // Penalty box and six-yard box.
      ctx.strokeRect(Math.min(x0, x0 + dir * 150), CY - 150, 150, 300);
      ctx.strokeRect(Math.min(x0, x0 + dir * 62), CY - 92, 62, 184);
      ctx.beginPath(); ctx.arc(x0 + dir * 104, CY, 4, 0, Math.PI * 2); ctx.fill();
      // Penalty arc.
      ctx.beginPath(); ctx.arc(x0 + dir * 104, CY, 62, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3); ctx.stroke();
      // Corner arcs.
      for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
        ctx.beginPath(); ctx.arc(x0, cy, 18, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  function drawGoals() {
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
      // Net, seen from above as a hatched box behind the line.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x0, CY - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
      for (let i = 1; i < 5; i += 1) {
        ctx.beginPath(); ctx.moveTo(x0 + (i * PITCH.goalDepth) / 5, CY - PITCH.goalHalf); ctx.lineTo(x0 + (i * PITCH.goalDepth) / 5, CY + PITCH.goalHalf); ctx.stroke();
      }
      for (let i = 1; i < 8; i += 1) {
        ctx.beginPath(); ctx.moveTo(x0, CY - PITCH.goalHalf + (i * PITCH.goalHalf * 2) / 8); ctx.lineTo(x0 + PITCH.goalDepth, CY - PITCH.goalHalf + (i * PITCH.goalHalf * 2) / 8); ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(side === 0 ? PITCH.x - 5 : PITCH.x + PITCH.width - 1, CY - PITCH.goalHalf - 3, 6, 8);
      ctx.fillRect(side === 0 ? PITCH.x - 5 : PITCH.x + PITCH.width - 1, CY + PITCH.goalHalf - 5, 6, 8);
      ctx.fillRect(side === 0 ? PITCH.x - 5 : PITCH.x + PITCH.width - 1, CY - PITCH.goalHalf - 3, 6, PITCH.goalHalf * 2 + 6);
    }
  }

  function drawPlayers(state, screen, me) {
    for (const p of state.players) {
      const team = TEAMS[p.team];
      const isMe = p === me;
      if (isMe && screen === SCREEN_PLAY) {
        // The ring that says "this one is yours".
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 7, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 11, 0, Math.PI * 2); ctx.stroke();
      }
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + PLAYER.radius * 0.75, PLAYER.radius * 0.9, PLAYER.radius * 0.35, 0, 0, Math.PI * 2); ctx.fill();
      // Kit: a shirt circle, trim ring, shorts wedge, number.
      ctx.fillStyle = team.kit;
      ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = team.trim; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius - 1.5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = team.shorts;
      ctx.beginPath(); ctx.arc(p.x, p.y + PLAYER.radius * 0.45, PLAYER.radius * 0.55, 0, Math.PI); ctx.fill();
      ctx.fillStyle = p.team === 0 ? '#ffffff' : '#1c2733';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.index + 1), p.x, p.y - 1);
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.faceX * (PLAYER.radius + 5), p.y + p.faceY * (PLAYER.radius + 5)); ctx.stroke();
      if (isMe && screen === SCREEN_PLAY) {
        // Stamina bar above your player: sprint is fast, tiring is slow.
        const w = 44; const h = 6;
        ctx.fillStyle = 'rgba(10,14,20,0.75)';
        roundRect(p.x - w / 2, p.y - PLAYER.radius - 16, w, h, 3); ctx.fill();
        ctx.fillStyle = p.stamina < 25 ? '#ff5a4a' : '#7ee0a3';
        roundRect(p.x - w / 2 + 1, p.y - PLAYER.radius - 15, (w - 2) * (p.stamina / 100), h - 2, 2); ctx.fill();
      }
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    // Motion trail: the ball reads at speed.
    if (speed > 240) {
      const steps = 5;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const bx = ball.x - (ball.vx / speed) * t * 34;
        const by = ball.y - (ball.vy / speed) * t * 34;
        ctx.fillStyle = `rgba(255,255,255,${0.28 * (1 - t)})`;
        ctx.beginPath(); ctx.arc(bx, by, BALL.radius * (1 - t * 0.45), 0, Math.PI * 2); ctx.fill();
      }
    }
    // Shadow on the grass, shrinking as the shot rises.
    const lift = ball.z * 26;
    ctx.fillStyle = `rgba(0,0,0,${0.3 - ball.z * 0.16})`;
    ctx.beginPath(); ctx.ellipse(ball.x + 4, ball.y + 7, BALL.radius * 0.95, BALL.radius * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    const r = BALL.radius + ball.z * 5;
    ctx.fillStyle = '#f8f8f2';
    ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#22252c'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ball.x, ball.y - lift, r, 0, Math.PI * 2); ctx.stroke();
    // The classic pentagon.
    ctx.fillStyle = '#22252c';
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const px = ball.x + Math.cos(a) * r * 0.45;
      const py = ball.y - lift + Math.sin(a) * r * 0.45;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawScoreboard(state, clockText) {
    const w = 560; const h = 46; const x = (VIEW.width - w) / 2; const y = 8;
    ctx.fillStyle = 'rgba(10,14,20,0.88)';
    roundRect(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    roundRect(x, y, w, h, 10); ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Team chips.
    ctx.fillStyle = TEAMS[0].kit;
    roundRect(x + 14, y + 9, 92, 28, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(TEAMS[0].name, x + 60, y + 24);
    ctx.fillStyle = TEAMS[1].kit;
    roundRect(x + w - 106, y + 9, 92, 28, 6); ctx.fill();
    ctx.fillStyle = '#1c2733'; ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(TEAMS[1].name, x + w - 60, y + 24);
    // Score, big.
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${state.score[0]}  –  ${state.score[1]}`, x + w / 2 - 52, y + 24);
    // Clock.
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(clockText, x + w / 2 + 92, y + 24);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : 'TARKAM', x + w / 2 + 92, y + 40);
  }

  function drawGoalBanner(state) {
    if (!state.celebrate) return;
    const team = TEAMS[state.celebrate.team];
    const t = state.celebrate.timer;
    const pop = Math.min(1, (2.2 - t) * 5);
    const scale = 0.7 + 0.3 * pop;
    ctx.save();
    ctx.translate(VIEW.width / 2, 330);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, pop * 1.4);
    ctx.fillStyle = 'rgba(10,14,20,0.82)';
    roundRect(-260, -52, 520, 104, 18); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3;
    roundRect(-260, -52, 520, 104, 18); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GOOOL!', 0, -6);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${team.name} scores — ${state.score[0]} : ${state.score[1]}`, 0, 34);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(16,12,34,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.fillText('TARKAM', VIEW.width / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('Sepak Bola Kampung  •  RW 05 vs RW 07', VIEW.width / 2, 318);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('WASD / panah gerak  •  Spasi oper  •  X tembak  •  Shift sprint', VIEW.width / 2, 372);
    ctx.fillText('Lima lawan lima di lapangan kampung — 90 menit, siapa paling banyak gol menang.', VIEW.width / 2, 404);
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.fillStyle = '#7ee0a3';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('Tekan Enter atau klik untuk main', VIEW.width / 2, 470);
    }
    if (best > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`Gol terbanyakmu dalam satu laga: ${best}`, VIEW.width / 2, 520);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,14,20,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('JEDA', VIEW.width / 2, 330);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Tekan P atau Enter untuk lanjut', VIEW.width / 2, 390);
  }

  function drawFullTime(state) {
    ctx.fillStyle = 'rgba(16,12,34,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('FULL TIME', VIEW.width / 2, 240);
    const winner = state.score[0] === state.score[1] ? null : (state.score[0] > state.score[1] ? 0 : 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(`${TEAMS[0].name}  ${state.score[0]}  –  ${state.score[1]}  ${TEAMS[1].name}`, VIEW.width / 2, 330);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = winner === null ? '#ffffff' : '#7ee0a3';
    ctx.fillText(
      winner === null ? 'Seri! Kampung tetap rukun.' : `${TEAMS[winner].name} juara kampung malam ini!`,
      VIEW.width / 2, 392,
    );
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Tekan Enter untuk main lagi', VIEW.width / 2, 452);
  }

  return {
    draw(state, screen, best, clockText, me) {
      ctx.save();
      if (state.shake > 0.4) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
      }
      drawSky();
      drawFloodlights();
      drawCrowd(state);
      drawPitch();
      drawGoals();
      drawPlayers(state, screen, me);
      drawBall(state);
      drawStalls();
      drawScoreboard(state, clockText);
      drawGoalBanner(state);
      ctx.restore();
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawFullTime(state);
    },
  };
}
