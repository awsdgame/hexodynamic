const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const TILE_RADIUS = 40;
const gridRows = 5;
const gridCols = 7;

const SIDES = 6;

// Hex tile class
class HexTile {
  constructor(q, r) {
    this.q = q; // column
    this.r = r; // row
    this.rotation = 0; // in steps of 60°
    this.connections = [1, 0, 1, 0, 0, 0]; 
    // default: a "pipe" connecting two opposite sides
    this.isSource = false;
    this.isGoal = false;
    this.powered = false;
  }

  draw() {
    const { x, y } = this.hexToPixel();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.rotation * Math.PI / 3);

    // Hex outline
    ctx.beginPath();
    for (let i = 0; i < SIDES; i++) {
      let angle = Math.PI / 3 * i;
      let vx = TILE_RADIUS * Math.cos(angle);
      let vy = TILE_RADIUS * Math.sin(angle);
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.strokeStyle = this.powered ? "#00ff99" : "#66ccff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw connections
    ctx.strokeStyle = this.powered ? "#00ff99" : "#888";
    ctx.lineWidth = 6;
    for (let i = 0; i < SIDES; i++) {
      if (this.connections[i]) {
        let angle = Math.PI / 3 * i;
        let vx = (TILE_RADIUS - 10) * Math.cos(angle);
        let vy = (TILE_RADIUS - 10) * Math.sin(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(vx, vy);
        ctx.stroke();
      }
    }

    // Mark source/goal
    if (this.isSource) {
      ctx.fillStyle = "yellow";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.isGoal) {
      ctx.fillStyle = "red";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  hexToPixel() {
    let x = TILE_RADIUS * Math.sqrt(3) * (this.q + this.r / 2);
    let y = TILE_RADIUS * 3/2 * this.r;
    return { x: x + 100, y: y + 100 };
  }

  containsPoint(mx, my) {
    const { x, y } = this.hexToPixel();
    return Math.hypot(mx - x, my - y) < TILE_RADIUS;
  }

  rotatedConnections() {
    let arr = [...this.connections];
    for (let i = 0; i < this.rotation; i++) {
      arr.unshift(arr.pop()); // rotate array right
    }
    return arr;
  }
}

// Create grid
let tiles = [];
for (let r = 0; r < gridRows; r++) {
  for (let q = 0; q < gridCols; q++) {
    tiles.push(new HexTile(q, r));
  }
}

// Mark source and goal
tiles[0].isSource = true;
tiles[0].connections = [1, 0, 0, 0, 0, 1]; // vertical pipe
tiles[gridCols * gridRows - 1].isGoal = true;
tiles[gridCols * gridRows - 1].connections = [1, 0, 0, 0, 0, 1];

canvas.addEventListener("click", e => {
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  for (let tile of tiles) {
    if (tile.containsPoint(mx, my)) {
      tile.rotation = (tile.rotation + 1) % 6;
      checkFlow();
      break;
    }
  }
});

// Flow checking
function checkFlow() {
  tiles.forEach(t => t.powered = false);

  let frontier = [tiles.find(t => t.isSource)];
  frontier[0].powered = true;

  while (frontier.length > 0) {
    let current = frontier.pop();
    let neighbors = getNeighbors(current);

    let conns = current.rotatedConnections();
    for (let i = 0; i < SIDES; i++) {
      if (conns[i]) {
        let neighbor = neighbors[i];
        if (neighbor) {
          let backSide = (i + 3) % 6; // opposite side
          if (neighbor.rotatedConnections()[backSide]) {
            if (!neighbor.powered) {
              neighbor.powered = true;
              frontier.push(neighbor);
            }
          }
        }
      }
    }
  }

  if (tiles.find(t => t.isGoal).powered) {
    setTimeout(() => {
      alert("⚡ Energy connected! You win!");
    }, 100);
  }
}

// Get neighbors in hex grid
function getNeighbors(tile) {
  const directions = [
    [+1, 0], [0, +1], [-1, +1],
    [-1, 0], [0, -1], [+1, -1]
  ];
  let result = [];
  for (let [dq, dr] of directions) {
    let nq = tile.q + dq;
    let nr = tile.r + dr;
    let neighbor = tiles.find(t => t.q === nq && t.r === nr);
    result.push(neighbor || null);
  }
  return result;
}

function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  tiles.forEach(tile => tile.draw());
  requestAnimationFrame(gameLoop);
}
gameLoop();

checkFlow(); // initial
