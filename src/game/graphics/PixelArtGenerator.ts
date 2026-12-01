import Phaser from 'phaser';

type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function makeTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: DrawFn): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.refresh();
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number): void {
  ctx.fillStyle = 'rgba(10, 14, 12, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMarceloFrame(
  ctx: CanvasRenderingContext2D,
  step: number,
  mode: 'walk' | 'hit' | 'victory' | 'defeat',
): void {
  const bob = mode === 'walk' ? (step % 2 === 1 ? -1 : 0) : mode === 'victory' ? -2 : 0;
  const legL = mode === 'walk' ? (step === 1 ? -2 : step === 3 ? 2 : 0) : 0;
  const legR = -legL;

  if (mode === 'defeat') {
    drawShadow(ctx, 16, 26, 12, 4);
    px(ctx, 5, 19, 22, 8, '#1b1f22');
    px(ctx, 7, 17, 16, 8, '#587f4f');
    px(ctx, 20, 16, 7, 7, '#f2b98e');
    px(ctx, 21, 14, 7, 4, '#3b8b91');
    return;
  }

  drawShadow(ctx, 16, 30, 9, 3);

  // Legs & Black Cargo Pants
  px(ctx, 10, 21 + bob, 5, 6 + Math.max(0, legL * 0.5), '#171b1e');
  px(ctx, 17, 21 + bob, 5, 6 + Math.max(0, legR * 0.5), '#171b1e');
  // Veg patch on left pant leg (from reference!)
  px(ctx, 18, 23 + bob, 3, 2, '#d8f0d6');
  px(ctx, 19, 23 + bob, 1, 2, '#43a047');

  // Dark green sneakers with white trim
  px(ctx, 9, 26 + Math.min(2, legL), 6, 3, '#2d5738');
  px(ctx, 9, 28 + Math.min(2, legL), 6, 1, '#e8efe9');
  px(ctx, 17, 26 + Math.min(2, legR), 6, 3, '#2d5738');
  px(ctx, 17, 28 + Math.min(2, legR), 6, 1, '#e8efe9');

  // Black T-shirt core + Las Lilis chest emblem
  px(ctx, 9, 13 + bob, 14, 9, '#191d20');
  px(ctx, 13, 15 + bob, 6, 5, '#e8f5e9');
  px(ctx, 14, 16 + bob, 4, 3, '#43a047');
  px(ctx, 15, 17 + bob, 2, 1, '#fb8c00');

  // Olive-green utility cargo vest (both sides + pockets)
  px(ctx, 8, 12 + bob, 5, 10, '#557d4d');
  px(ctx, 19, 12 + bob, 5, 10, '#557d4d');
  px(ctx, 9, 18 + bob, 3, 3, '#3f6139');
  px(ctx, 20, 18 + bob, 3, 3, '#3f6139');
  px(ctx, 8, 12 + bob, 1, 10, '#273b24');
  px(ctx, 23, 12 + bob, 1, 10, '#273b24');

  // Arms
  if (mode === 'victory') {
    px(ctx, 5, 8 + bob, 3, 8, '#f2b98e');
    px(ctx, 24, 8 + bob, 3, 8, '#f2b98e');
    px(ctx, 6, 12 + bob, 3, 4, '#191d20');
    px(ctx, 23, 12 + bob, 3, 4, '#191d20');
  } else {
    px(ctx, 6, 13 + bob, 3, 4, '#191d20');
    px(ctx, 6, 17 + bob + (step === 1 ? -1 : 0), 3, 4, '#f2b98e');
    px(ctx, 23, 13 + bob, 3, 4, '#191d20');
    px(ctx, 23, 17 + bob + (step === 3 ? -1 : 0), 3, 4, '#f2b98e');
  }

  // Shaggy dark hair sides
  px(ctx, 9, 6 + bob, 14, 7, '#191820');
  // Face
  px(ctx, 11, 6 + bob, 10, 7, '#f2b98e');
  // Full dark beard & big cheerful grin
  px(ctx, 10, 10 + bob, 12, 4, '#1c1b22');
  px(ctx, 12, 13 + bob, 8, 1, '#1c1b22');
  px(ctx, 13, 11 + bob, 6, 1, '#ffffff'); // smile!
  // Eyes & eyebrows
  px(ctx, 13, 8 + bob, 2, 2, '#141318');
  px(ctx, 17, 8 + bob, 2, 2, '#141318');
  px(ctx, 13, 8 + bob, 1, 1, '#ffffff');
  px(ctx, 17, 8 + bob, 1, 1, '#ffffff');

  // Signature Teal Baseball Cap with leaf emblem
  px(ctx, 9, 2 + bob, 14, 5, '#3b8b91');
  px(ctx, 11, 2 + bob, 10, 2, '#5cb8bf');
  px(ctx, 8, 5 + bob, 16, 2, '#29676c');
  px(ctx, 14, 3 + bob, 4, 2, '#e8f5e9');
  px(ctx, 15, 3 + bob, 2, 2, '#43a047');

  if (mode === 'hit') {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(0, 0, 32, 32);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawLiliFrame(
  ctx: CanvasRenderingContext2D,
  step: number,
  mode: 'walk' | 'hit' | 'victory' | 'defeat',
): void {
  const bob = mode === 'walk' ? (step % 2 === 1 ? -1 : 0) : mode === 'victory' ? -2 : 0;
  const legL = mode === 'walk' ? (step === 1 ? -2 : step === 3 ? 2 : 0) : 0;
  const legR = -legL;

  if (mode === 'defeat') {
    drawShadow(ctx, 16, 26, 12, 4);
    px(ctx, 5, 19, 22, 8, '#23262b');
    px(ctx, 9, 18, 12, 7, '#474c52');
    px(ctx, 20, 16, 7, 7, '#f5be93');
    return;
  }

  drawShadow(ctx, 16, 30, 8, 3);

  // Black leggings
  px(ctx, 11, 21 + bob, 4, 6 + Math.max(0, legL * 0.5), '#181b1f');
  px(ctx, 17, 21 + bob, 4, 6 + Math.max(0, legR * 0.5), '#181b1f');

  // Black & white sneakers
  px(ctx, 10, 26 + Math.min(2, legL), 5, 3, '#22262b');
  px(ctx, 10, 28 + Math.min(2, legL), 5, 1, '#f4f4f4');
  px(ctx, 17, 26 + Math.min(2, legR), 5, 3, '#22262b');
  px(ctx, 17, 28 + Math.min(2, legR), 5, 1, '#f4f4f4');

  // Black zip hoodie + white V-neck + red pendant necklace
  px(ctx, 10, 12 + bob, 12, 8, '#23262b');
  px(ctx, 14, 12 + bob, 4, 3, '#f2f0e8');
  px(ctx, 15, 13 + bob, 2, 2, '#e0352b'); // Red pendant!

  // Dark gray feria waist apron + signature blue cloth in pocket
  px(ctx, 9, 17 + bob, 14, 6, '#484e54');
  px(ctx, 9, 17 + bob, 14, 1, '#2a2e33');
  px(ctx, 10, 19 + bob, 4, 3, '#33383e');
  px(ctx, 11, 19 + bob, 3, 3, '#2f8ee6'); // Blue cloth!
  px(ctx, 18, 19 + bob, 4, 3, '#33383e');

  // Arms
  if (mode === 'victory') {
    px(ctx, 6, 8 + bob, 3, 8, '#23262b');
    px(ctx, 6, 7 + bob, 3, 2, '#f5be93');
    px(ctx, 23, 8 + bob, 3, 8, '#23262b');
    px(ctx, 23, 7 + bob, 3, 2, '#f5be93');
  } else {
    px(ctx, 7, 13 + bob, 3, 6, '#23262b');
    px(ctx, 7, 18 + bob + (step === 1 ? -1 : 0), 3, 2, '#f5be93');
    px(ctx, 22, 13 + bob, 3, 6, '#23262b');
    px(ctx, 22, 18 + bob + (step === 3 ? -1 : 0), 3, 2, '#f5be93');
  }

  // Messy hair bun at top + bangs
  px(ctx, 12, 1 + bob, 8, 4, '#1d1a24');
  px(ctx, 13, 2 + bob, 5, 2, '#343040');
  px(ctx, 9, 4 + bob, 14, 8, '#1d1a24');

  // Face
  px(ctx, 11, 5 + bob, 10, 7, '#f5be93');
  // Bangs framing forehead
  px(ctx, 10, 4 + bob, 4, 3, '#1d1a24');
  px(ctx, 18, 4 + bob, 4, 3, '#1d1a24');
  px(ctx, 14, 4 + bob, 4, 2, '#1d1a24');
  // Bright eyes & warm smile
  px(ctx, 13, 7 + bob, 2, 2, '#18141a');
  px(ctx, 17, 7 + bob, 2, 2, '#18141a');
  px(ctx, 13, 7 + bob, 1, 1, '#ffffff');
  px(ctx, 17, 7 + bob, 1, 1, '#ffffff');
  px(ctx, 14, 10 + bob, 4, 1, '#b85c42');
  // Signature red dangling earrings!
  px(ctx, 9, 9 + bob, 2, 3, '#e0352b');
  px(ctx, 21, 9 + bob, 2, 3, '#e0352b');

  if (mode === 'hit') {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(0, 0, 32, 32);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawEnemySprite(ctx: CanvasRenderingContext2D, id: string, frame: number, hit: boolean): void {
  const bob = frame === 1 ? -1 : 0;
  drawShadow(ctx, 16, 29, 9, 3);

  switch (id) {
    case 'cliente_apurado': {
      // Hurried shopper in bright coral jacket + shopping bag
      px(ctx, 11, 21, 4, 7 + bob, '#2b3a4a');
      px(ctx, 17, 21, 4, 7 - bob, '#2b3a4a');
      px(ctx, 9, 12 + bob, 14, 10, '#e65100');
      px(ctx, 11, 13 + bob, 10, 8, '#ff7043');
      px(ctx, 11, 5 + bob, 10, 7, '#f2c19b');
      px(ctx, 10, 3 + bob, 12, 4, '#3e2723');
      px(ctx, 13, 8 + bob, 2, 2, '#111');
      px(ctx, 17, 8 + bob, 2, 2, '#111');
      // Shopping bag
      px(ctx, 23, 16 + bob, 6, 8, '#ffd54f');
      px(ctx, 24, 14 + bob, 4, 2, '#f57f17');
      break;
    }
    case 'casero_desesperado': {
      // Frantic shopper holding basket overhead
      px(ctx, 11, 22, 4, 6 + bob, '#37474f');
      px(ctx, 17, 22, 4, 6 - bob, '#37474f');
      px(ctx, 9, 13 + bob, 14, 10, '#7b1fa2');
      px(ctx, 11, 7 + bob, 10, 7, '#e8b38a');
      px(ctx, 13, 9 + bob, 2, 2, '#fff');
      px(ctx, 17, 9 + bob, 2, 2, '#fff');
      px(ctx, 14, 10 + bob, 1, 1, '#111');
      px(ctx, 18, 10 + bob, 1, 1, '#111');
      px(ctx, 14, 12 + bob, 4, 2, '#5d1919');
      // Basket on head
      px(ctx, 7, 2 + bob, 18, 5, '#c68b59');
      px(ctx, 9, 1 + bob, 5, 3, '#e53935');
      px(ctx, 16, 1 + bob, 5, 3, '#43a047');
      break;
    }
    case 'carro_descontrolado': {
      // Metallic shopping cart overflowing with produce
      px(ctx, 6, 9 + bob, 20, 14, '#78909c');
      px(ctx, 8, 11 + bob, 16, 10, '#cfd8dc');
      // Wire grid
      for (let x = 10; x <= 22; x += 4) px(ctx, x, 11 + bob, 1, 10, '#546e7a');
      px(ctx, 8, 15 + bob, 16, 1, '#546e7a');
      // Veggies inside
      px(ctx, 9, 6 + bob, 5, 5, '#e53935');
      px(ctx, 15, 5 + bob, 6, 6, '#43a047');
      px(ctx, 19, 7 + bob, 5, 4, '#fdd835');
      // Handle & wheels
      px(ctx, 4, 8 + bob, 3, 9, '#d32f2f');
      px(ctx, 8, 24, 5, 5, '#212121');
      px(ctx, 19, 24, 5, 5, '#212121');
      break;
    }
    case 'gaviota_ladrona': {
      // Valpo seagull flapping wings
      const wingY = frame === 1 ? 6 : 14;
      px(ctx, 3, wingY, 9, 5, '#eceff1');
      px(ctx, 20, wingY, 9, 5, '#eceff1');
      px(ctx, 3, wingY + 3, 7, 2, '#90a4ae');
      px(ctx, 22, wingY + 3, 7, 2, '#90a4ae');
      // Body & head
      px(ctx, 10, 11 + bob, 12, 10, '#ffffff');
      px(ctx, 12, 6 + bob, 8, 7, '#ffffff');
      // Orange beak & mischievous eye
      px(ctx, 14, 11 + bob, 4, 4, '#ff9800');
      px(ctx, 13, 8 + bob, 2, 2, '#111');
      px(ctx, 17, 8 + bob, 2, 2, '#111');
      break;
    }
    case 'nino_corredor': {
      // Fast kid in red/blue stripes & backwards cap
      px(ctx, 12, 22, 3, 6 + bob, '#1565c0');
      px(ctx, 17, 22, 3, 6 - bob, '#1565c0');
      px(ctx, 11, 14 + bob, 10, 8, '#e53935');
      px(ctx, 11, 16 + bob, 10, 2, '#ffffff');
      px(ctx, 11, 19 + bob, 10, 2, '#1e88e5');
      px(ctx, 12, 8 + bob, 8, 6, '#f4c69c');
      px(ctx, 11, 6 + bob, 11, 3, '#fdd835');
      px(ctx, 14, 10 + bob, 1, 2, '#111');
      px(ctx, 17, 10 + bob, 1, 2, '#111');
      break;
    }
    case 'feriante_rival': {
      // Rival vendor in red bandana & brown apron holding throwable crate
      px(ctx, 10, 22, 5, 6 + bob, '#263238');
      px(ctx, 17, 22, 5, 6 - bob, '#263238');
      px(ctx, 9, 13 + bob, 14, 10, '#4e342e');
      px(ctx, 11, 14 + bob, 10, 8, '#8d6e63');
      px(ctx, 11, 6 + bob, 10, 7, '#e2a97e');
      px(ctx, 10, 4 + bob, 12, 3, '#c62828'); // bandana
      px(ctx, 13, 8 + bob, 2, 2, '#111');
      px(ctx, 17, 8 + bob, 2, 2, '#111');
      px(ctx, 13, 11 + bob, 6, 1, '#3e2723');
      // Crate at side
      px(ctx, 22, 13 + bob, 7, 7, '#a1683a');
      px(ctx, 23, 14 + bob, 5, 2, '#c68b59');
      break;
    }
    case 'perro_callejero': {
      // Scruffy Valparaíso street dog (quiltro)
      px(ctx, 7, 14 + bob, 16, 8, '#b67d43');
      px(ctx, 9, 15 + bob, 12, 5, '#d49a5c');
      // Head & floppy ears
      px(ctx, 19, 10 + bob, 8, 7, '#b67d43');
      px(ctx, 18, 9 + bob, 3, 5, '#6d4c2c');
      px(ctx, 25, 13 + bob, 3, 3, '#212121'); // nose
      px(ctx, 22, 11 + bob, 2, 2, '#111');
      // Wagging tail & running paws
      px(ctx, 4, 11 + (frame === 1 ? 0 : 2), 4, 4, '#8d5b2d');
      px(ctx, 8, 22 + bob, 3, 6, '#8d5b2d');
      px(ctx, 13, 22 - bob, 3, 6, '#8d5b2d');
      px(ctx, 19, 22 + bob, 3, 6, '#8d5b2d');
      break;
    }
    case 'cliente_regateador': {
      // Sturdy haggler in yellow vest + stern eyebrows
      px(ctx, 9, 22, 6, 6 + bob, '#212121');
      px(ctx, 17, 22, 6, 6 - bob, '#212121');
      px(ctx, 7, 11 + bob, 18, 12, '#f9a825');
      px(ctx, 9, 12 + bob, 14, 10, '#fbc02d');
      px(ctx, 10, 4 + bob, 12, 8, '#ebb286');
      px(ctx, 9, 2 + bob, 14, 3, '#424242');
      px(ctx, 12, 7 + bob, 3, 2, '#111');
      px(ctx, 17, 7 + bob, 3, 2, '#111');
      px(ctx, 13, 10 + bob, 6, 1, '#5d4037');
      break;
    }
    case 'carro_carga':
    default: {
      // Heavy cargo flatbed stacked with potato sacks
      px(ctx, 4, 17 + bob, 24, 7, '#6d4c41');
      px(ctx, 5, 18 + bob, 22, 4, '#8d6e63');
      // Potato sacks stacked
      px(ctx, 7, 8 + bob, 9, 10, '#c8a165');
      px(ctx, 16, 6 + bob, 9, 12, '#b58d52');
      px(ctx, 10, 5 + bob, 8, 6, '#d7b47c');
      // Heavy wheels
      px(ctx, 6, 23, 6, 6, '#1c1c1c');
      px(ctx, 20, 23, 6, 6, '#1c1c1c');
      px(ctx, 8, 25, 2, 2, '#9e9e9e');
      px(ctx, 22, 25, 2, 2, '#9e9e9e');
      break;
    }
  }

  if (hit) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(0, 0, 32, 32);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawBossSprite(ctx: CanvasRenderingContext2D, id: string, frame: number, hit: boolean): void {
  const bob = frame === 1 ? -2 : 0;
  drawShadow(ctx, 32, 58, 22, 6);

  if (id === 'gaviota_gigante') {
    const wy = frame === 1 ? 10 : 24;
    px(ctx, 2, wy, 20, 12, '#eceff1');
    px(ctx, 42, wy, 20, 12, '#eceff1');
    px(ctx, 2, wy + 8, 18, 4, '#78909c');
    px(ctx, 44, wy + 8, 18, 4, '#78909c');
    px(ctx, 18, 18 + bob, 28, 26, '#ffffff');
    px(ctx, 22, 8 + bob, 20, 14, '#ffffff');
    // Angry eyes & huge orange beak
    px(ctx, 25, 13 + bob, 4, 4, '#111');
    px(ctx, 35, 13 + bob, 4, 4, '#111');
    px(ctx, 24, 11 + bob, 6, 2, '#d32f2f');
    px(ctx, 34, 11 + bob, 6, 2, '#d32f2f');
    px(ctx, 27, 19 + bob, 10, 10, '#ff8f00');
    px(ctx, 29, 25 + bob, 6, 6, '#e65100');
    // Tiny harbor pirate hat
    px(ctx, 21, 3 + bob, 22, 6, '#263238');
    px(ctx, 29, 4 + bob, 6, 4, '#f2b705');
  } else if (id === 'carro_caos') {
    // Giant monster shopping cart with hazard stripes
    px(ctx, 8, 16 + bob, 48, 30, '#455a64');
    px(ctx, 12, 20 + bob, 40, 22, '#b0bec5');
    for (let x = 16; x <= 48; x += 6) px(ctx, x, 20 + bob, 2, 22, '#37474f');
    px(ctx, 12, 30 + bob, 40, 2, '#37474f');
    // Hazard bumper
    px(ctx, 8, 42 + bob, 48, 6, '#fbc02d');
    for (let x = 10; x < 54; x += 8) px(ctx, x, 42 + bob, 4, 6, '#111');
    // Overflowing giant produce & angry headlight eyes
    px(ctx, 14, 8 + bob, 12, 12, '#d32f2f');
    px(ctx, 26, 6 + bob, 14, 14, '#2e7d32');
    px(ctx, 40, 10 + bob, 10, 10, '#fdd835');
    px(ctx, 14, 48, 12, 10, '#111');
    px(ctx, 38, 48, 12, 10, '#111');
    px(ctx, 18, 51, 4, 4, '#ef5350');
    px(ctx, 42, 51, 4, 4, '#ef5350');
  } else if (id === 'cliente_domingo') {
    // Colossal Sunday shopper with towering bags
    px(ctx, 18, 44, 10, 12 + bob, '#283593');
    px(ctx, 36, 44, 10, 12 - bob, '#283593');
    px(ctx, 12, 20 + bob, 40, 26, '#c62828');
    px(ctx, 16, 22 + bob, 32, 22, '#ef5350');
    px(ctx, 20, 6 + bob, 24, 16, '#f2bd94');
    px(ctx, 18, 4 + bob, 28, 5, '#4e342e');
    px(ctx, 24, 12 + bob, 4, 4, '#111');
    px(ctx, 36, 12 + bob, 4, 4, '#111');
    px(ctx, 26, 18 + bob, 12, 3, '#6d1b1b');
    // Giant shopping bags in both hands
    px(ctx, 2, 22 + bob, 12, 20, '#fbc02d');
    px(ctx, 50, 22 + bob, 12, 20, '#29b6f6');
  } else {
    // Final Boss: El Rey del Regateo
    px(ctx, 18, 45, 10, 12 + bob, '#1a1a2e');
    px(ctx, 36, 45, 10, 12 - bob, '#1a1a2e');
    // Royal purple poncho with gold trim
    px(ctx, 10, 20 + bob, 44, 28, '#4a148c');
    px(ctx, 14, 22 + bob, 36, 24, '#7b1fa2');
    px(ctx, 10, 44 + bob, 44, 4, '#f2b705');
    // Head & booming mustache
    px(ctx, 20, 10 + bob, 24, 14, '#f0b88c');
    px(ctx, 22, 18 + bob, 20, 4, '#212121'); // big mustache
    px(ctx, 25, 14 + bob, 4, 3, '#ff1744'); // glowing eyes
    px(ctx, 35, 14 + bob, 4, 3, '#ff1744');
    // Golden Crown
    px(ctx, 18, 2 + bob, 28, 9, '#f2b705');
    px(ctx, 20, 0 + bob, 4, 4, '#fff176');
    px(ctx, 30, 0 + bob, 4, 5, '#fff176');
    px(ctx, 40, 0 + bob, 4, 4, '#fff176');
    px(ctx, 30, 5 + bob, 4, 4, '#e53935'); // ruby gem
    // Golden price-tag staff
    px(ctx, 54, 10 + bob, 4, 42, '#f2b705');
    px(ctx, 49, 8 + bob, 13, 10, '#fff8e1');
    px(ctx, 52, 11 + bob, 7, 4, '#d32f2f');
  }

  if (hit) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(0, 0, 64, 64);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function drawWeaponSprite(ctx: CanvasRenderingContext2D, id: string, evolved: boolean): void {
  const s = evolved ? 28 : 20;
  const c = s / 2;

  if (evolved) {
    // Subtle golden/radiant aura ring baked into evolved sprite
    ctx.fillStyle = 'rgba(255, 238, 88, 0.35)';
    ctx.beginPath();
    ctx.arc(c, c, c - 1, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (id) {
    case 'tomate':
      ctx.fillStyle = '#8e1b18';
      ctx.beginPath(); ctx.arc(c, c + 1, c - 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#ff3d00' : '#e53935';
      ctx.beginPath(); ctx.arc(c, c + 1, c - 4.5, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 3, 3, 6, 3, '#43a047');
      px(ctx, c - 3, c - 2, 3, 3, '#ff8a80');
      break;
    case 'lechuga':
      ctx.fillStyle = '#1b5e20';
      ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#00e676' : '#66bb6a';
      ctx.beginPath(); ctx.arc(c, c, c - 4, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 4, c - 3, 8, 2, '#c8e6c9');
      px(ctx, c - 2, c + 1, 5, 2, '#a5d6a7');
      break;
    case 'ajo':
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath(); ctx.arc(c, c + 1, c - 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#b9f6ca' : '#f5efe0';
      ctx.beginPath(); ctx.arc(c, c + 1, c - 4.5, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 1, 2, 3, 4, '#d7ccc8');
      px(ctx, c - 1, c - 3, 1, 8, '#bcaaa4');
      break;
    case 'limon':
      ctx.fillStyle = '#9e8600';
      ctx.beginPath(); ctx.ellipse(c, c, c - 2, c - 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#c6ff00' : '#fdd835';
      ctx.beginPath(); ctx.ellipse(c, c, c - 3.5, c - 5.5, 0, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 3, c - 2, 4, 2, '#fff9c4');
      break;
    case 'papa':
      ctx.fillStyle = evolved ? '#d84315' : '#6d4c41';
      ctx.beginPath(); ctx.ellipse(c, c, c - 2, c - 3.5, 0.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#ff9100' : '#c68b59';
      ctx.beginPath(); ctx.ellipse(c, c, c - 3.5, c - 5, 0.25, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 3, c - 1, 2, 2, '#5d4037');
      px(ctx, c + 2, c + 1, 2, 2, '#5d4037');
      break;
    case 'zanahoria':
      // Pointing right for clean rotation
      ctx.fillStyle = '#e65100';
      ctx.beginPath();
      ctx.moveTo(s - 2, c);
      ctx.lineTo(6, c - 5);
      ctx.lineTo(6, c + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = evolved ? '#ffab00' : '#ff9800';
      ctx.beginPath();
      ctx.moveTo(s - 4, c);
      ctx.lineTo(7, c - 3.5);
      ctx.lineTo(7, c + 3.5);
      ctx.closePath();
      ctx.fill();
      px(ctx, 2, c - 3, 5, 6, '#43a047');
      break;
    case 'pimenton':
      px(ctx, 4, 5, s - 8, s - 8, evolved ? '#ffea00' : '#e53935');
      px(ctx, 6, 7, 4, s - 12, '#ff8a65');
      px(ctx, c - 2, 2, 4, 4, '#2e7d32');
      break;
    case 'cilantro':
      px(ctx, c - 1, 4, 2, s - 8, '#1b5e20');
      px(ctx, 4, 5, 6, 5, evolved ? '#69f0ae' : '#43a047');
      px(ctx, s - 10, 6, 6, 5, evolved ? '#00e676' : '#2e7d32');
      px(ctx, 5, s - 10, 6, 5, '#66bb6a');
      px(ctx, s - 11, s - 11, 6, 5, '#43a047');
      break;
    case 'champinon':
      px(ctx, c - 3, c, 6, c - 3, '#ede7f6');
      ctx.fillStyle = evolved ? '#d500f9' : '#8e24aa';
      ctx.beginPath(); ctx.arc(c, c, c - 3, Math.PI, 0); ctx.fill();
      px(ctx, c - 4, c - 4, 3, 3, '#f3e5f5');
      px(ctx, c + 2, c - 5, 3, 3, '#f3e5f5');
      break;
    case 'brocoli':
      px(ctx, c - 3, c, 6, c - 3, '#8bc34a');
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.arc(c - 3, c - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(c + 3, c - 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#76ff03' : '#558b2f';
      ctx.beginPath(); ctx.arc(c, c - 4, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'alcachofa':
      ctx.fillStyle = '#33691e';
      ctx.beginPath(); ctx.arc(c, c, c - 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = evolved ? '#b2ff59' : '#7cb342';
      ctx.beginPath(); ctx.arc(c, c, c - 4, 0, Math.PI * 2); ctx.fill();
      px(ctx, c - 4, c - 4, 3, 3, '#dcedc8');
      px(ctx, c + 1, c - 4, 3, 3, '#dcedc8');
      px(ctx, c - 2, c + 1, 4, 3, '#aed581');
      break;
    case 'bolsa':
    default:
      px(ctx, 4, 6, s - 8, s - 9, evolved ? '#00e5ff' : '#29b6f6');
      px(ctx, 6, 8, s - 12, s - 13, '#b3e5fc');
      px(ctx, 6, 2, 3, 5, '#0288d1');
      px(ctx, s - 9, 2, 3, 5, '#0288d1');
      px(ctx, c - 2, c, 4, 4, '#2e7d32');
      break;
  }
}

function drawLasLilisStall(ctx: CanvasRenderingContext2D, level: number): void {
  // 160x104 iconic Las Lilis stall that grows from Level 1 to Level 5
  const w = 160;
  const h = 104;
  // Ground shadow
  px(ctx, 8, 22, w - 16, h - 24, 'rgba(0,0,0,0.28)');

  // Wooden base deck (wider at higher levels)
  const margin = level >= 3 ? 8 : 22;
  px(ctx, margin, 26, w - margin * 2, 66, '#5c3a21');
  px(ctx, margin + 3, 29, w - margin * 2 - 6, 60, '#7c4f2b');

  // Produce crates arranged on counter
  const crates = [
    { x: margin + 8, y: 54, c1: '#e53935', c2: '#ff8a80' }, // tomatoes
    { x: margin + 32, y: 54, c1: '#43a047', c2: '#a5d6a7' }, // lettuce
    { x: margin + 56, y: 54, c1: '#fdd835', c2: '#fff59d' }, // lemons
    { x: margin + 80, y: 54, c1: '#fb8c00', c2: '#ffcc80' }, // carrots
  ];
  const crateCount = level === 1 ? 2 : level === 2 ? 3 : 4;
  for (let i = 0; i < crateCount; i++) {
    const cr = crates[i];
    if (cr.x + 20 > w - margin) continue;
    px(ctx, cr.x, cr.y, 20, 18, '#4a2c16');
    px(ctx, cr.x + 2, cr.y + 2, 16, 14, cr.c1);
    px(ctx, cr.x + 4, cr.y + 4, 5, 4, cr.c2);
    px(ctx, cr.x + 11, cr.y + 9, 5, 4, cr.c2);
  }

  // Extra lower crates for Lv 3+
  if (level >= 3) {
    px(ctx, 18, 76, 26, 14, '#c8a165'); // potato sacks
    px(ctx, 116, 76, 26, 14, '#ab47bc'); // eggplants/mushrooms
  }

  // Awning / Roof (Lv 2+)
  if (level >= 2) {
    const awningColorA = level >= 5 ? '#1b8a4e' : '#2e7d32';
    const awningColorB = level >= 5 ? '#f2b705' : '#f5f1e1';
    for (let x = margin - 2; x < w - margin + 2; x += 12) {
      const idx = Math.floor((x - margin) / 12);
      px(ctx, x, 14, 12, 34, idx % 2 === 0 ? awningColorA : awningColorB);
      px(ctx, x, 46, 12, 5, idx % 2 === 0 ? '#145a32' : '#d4c8a8');
    }
    px(ctx, margin - 2, 12, w - margin * 2 + 4, 4, '#263238');
  } else {
    // Simple wooden posts & small green tarp for Level 1
    px(ctx, margin + 2, 18, 5, 32, '#3e2723');
    px(ctx, w - margin - 7, 18, 5, 32, '#3e2723');
    px(ctx, margin, 16, w - margin * 2, 26, '#388e3c');
    px(ctx, margin, 40, w - margin * 2, 3, '#1b5e20');
  }

  // Painted Signboard "LAS LILIS"
  const signW = level >= 4 ? 96 : 72;
  const signX = Math.floor((w - signW) / 2);
  px(ctx, signX, 4, signW, 16, '#1a241d');
  px(ctx, signX + 2, 6, signW - 4, 12, level >= 5 ? '#f2b705' : '#2d8a4e');
  ctx.fillStyle = level >= 5 ? '#1a241d' : '#fffef5';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LAS LILIS', w / 2, 15);

  // Level 4+: Festive warm fairy lights + boombox speaker
  if (level >= 4) {
    for (let x = margin + 4; x < w - margin - 4; x += 14) {
      px(ctx, x, 49, 4, 4, (x / 14) % 2 === 0 ? '#ffeb3b' : '#ff5252');
    }
    // Portable boombox on right corner
    px(ctx, w - margin - 18, 72, 16, 12, '#212121');
    px(ctx, w - margin - 16, 75, 5, 6, '#42a5f5');
    px(ctx, w - margin - 9, 75, 5, 6, '#42a5f5');
  }

  // Level 5: Golden crown emblem & royal banner trim
  if (level >= 5) {
    px(ctx, w / 2 - 8, 0, 16, 5, '#f2b705');
    px(ctx, margin - 4, 12, 4, 40, '#f2b705');
    px(ctx, w - margin, 12, 4, 40, '#f2b705');
  }
}

export function generateAllPixelTextures(scene: Phaser.Scene): void {
  // 1. Marcelo sprites (32x32)
  for (let i = 0; i < 4; i++) {
    makeTexture(scene, `marcelo_${i}`, 32, 32, (ctx) => drawMarceloFrame(ctx, i, 'walk'));
  }
  makeTexture(scene, 'marcelo_hit', 32, 32, (ctx) => drawMarceloFrame(ctx, 0, 'hit'));
  makeTexture(scene, 'marcelo_victory', 32, 32, (ctx) => drawMarceloFrame(ctx, 0, 'victory'));
  makeTexture(scene, 'marcelo_defeat', 32, 32, (ctx) => drawMarceloFrame(ctx, 0, 'defeat'));

  // 2. Lili sprites (32x32)
  for (let i = 0; i < 4; i++) {
    makeTexture(scene, `lili_${i}`, 32, 32, (ctx) => drawLiliFrame(ctx, i, 'walk'));
  }
  makeTexture(scene, 'lili_hit', 32, 32, (ctx) => drawLiliFrame(ctx, 0, 'hit'));
  makeTexture(scene, 'lili_victory', 32, 32, (ctx) => drawLiliFrame(ctx, 0, 'victory'));
  makeTexture(scene, 'lili_defeat', 32, 32, (ctx) => drawLiliFrame(ctx, 0, 'defeat'));

  // 3. Normal Enemies (32x32 x2 frames + hit frame)
  const enemyIds = [
    'cliente_apurado',
    'casero_desesperado',
    'carro_descontrolado',
    'gaviota_ladrona',
    'nino_corredor',
    'feriante_rival',
    'perro_callejero',
    'cliente_regateador',
    'carro_carga',
  ];
  for (const id of enemyIds) {
    makeTexture(scene, `enemy_${id}_0`, 32, 32, (ctx) => drawEnemySprite(ctx, id, 0, false));
    makeTexture(scene, `enemy_${id}_1`, 32, 32, (ctx) => drawEnemySprite(ctx, id, 1, false));
    makeTexture(scene, `enemy_${id}_hit`, 32, 32, (ctx) => drawEnemySprite(ctx, id, 0, true));
  }

  // 4. Bosses (64x64 x2 frames + hit frame)
  const bossIds = ['gaviota_gigante', 'carro_caos', 'cliente_domingo', 'rey_regateo'];
  for (const id of bossIds) {
    makeTexture(scene, `boss_${id}_0`, 64, 64, (ctx) => drawBossSprite(ctx, id, 0, false));
    makeTexture(scene, `boss_${id}_1`, 64, 64, (ctx) => drawBossSprite(ctx, id, 1, false));
    makeTexture(scene, `boss_${id}_hit`, 64, 64, (ctx) => drawBossSprite(ctx, id, 0, true));
  }

  // 5. Weapons + Evolutions
  const weaponIds = [
    'tomate', 'lechuga', 'ajo', 'limon', 'papa', 'zanahoria',
    'pimenton', 'cilantro', 'champinon', 'brocoli', 'alcachofa', 'bolsa',
  ];
  for (const id of weaponIds) {
    makeTexture(scene, `proj_${id}`, 20, 20, (ctx) => drawWeaponSprite(ctx, id, false));
    makeTexture(scene, `proj_${id}_evo`, 28, 28, (ctx) => drawWeaponSprite(ctx, id, true));
  }

  // Enemy thrown crate
  makeTexture(scene, 'enemy_proj_crate', 16, 16, (ctx) => {
    px(ctx, 2, 2, 12, 12, '#5d4037');
    px(ctx, 3, 3, 10, 10, '#a1683a');
    px(ctx, 3, 7, 10, 2, '#5d4037');
    px(ctx, 5, 4, 3, 3, '#e53935');
  });

  // 6. Pickups & Chests
  makeTexture(scene, 'xp_small', 12, 12, (ctx) => {
    px(ctx, 4, 1, 4, 10, '#00897b');
    px(ctx, 2, 3, 8, 6, '#26a69a');
    px(ctx, 4, 3, 4, 4, '#a7ffeb');
  });
  makeTexture(scene, 'xp_med', 14, 14, (ctx) => {
    px(ctx, 5, 1, 4, 12, '#2e7d32');
    px(ctx, 2, 4, 10, 6, '#00e676');
    px(ctx, 5, 4, 4, 4, '#ffffff');
  });
  makeTexture(scene, 'xp_large', 16, 16, (ctx) => {
    px(ctx, 5, 1, 6, 14, '#6a1b9a');
    px(ctx, 2, 4, 12, 8, '#e040fb');
    px(ctx, 5, 4, 5, 5, '#fce4ec');
  });
  makeTexture(scene, 'pickup_coin', 14, 14, (ctx) => {
    px(ctx, 3, 2, 8, 10, '#b27a00');
    px(ctx, 4, 3, 6, 8, '#ffd54f');
    px(ctx, 5, 4, 2, 5, '#fff9c4');
  });
  makeTexture(scene, 'pickup_empanada', 18, 16, (ctx) => {
    ctx.fillStyle = '#8d4e1f';
    ctx.beginPath(); ctx.arc(9, 11, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e69f45';
    ctx.beginPath(); ctx.arc(9, 11, 5.5, Math.PI, 0); ctx.fill();
    px(ctx, 4, 10, 10, 2, '#c77c26');
  });
  makeTexture(scene, 'pickup_magnet', 16, 16, (ctx) => {
    px(ctx, 3, 3, 4, 10, '#d32f2f');
    px(ctx, 9, 3, 4, 10, '#d32f2f');
    px(ctx, 3, 10, 10, 4, '#d32f2f');
    px(ctx, 3, 2, 4, 3, '#cfd8dc');
    px(ctx, 9, 2, 4, 3, '#cfd8dc');
  });

  const chestColors: Record<string, [string, string, string]> = {
    comun: ['#5d4037', '#8d6e63', '#cfd8dc'],
    poco_comun: ['#1b5e20', '#43a047', '#ffd54f'],
    epico: ['#4a148c', '#8e24aa', '#ffd54f'],
    legendario: ['#b27a00', '#f2b705', '#fff9c4'],
  };
  for (const [rarity, [dark, main, trim]] of Object.entries(chestColors)) {
    makeTexture(scene, `chest_${rarity}`, 26, 22, (ctx) => {
      drawShadow(ctx, 13, 20, 11, 3);
      px(ctx, 2, 4, 22, 15, dark);
      px(ctx, 4, 6, 18, 11, main);
      px(ctx, 2, 9, 22, 3, trim);
      px(ctx, 11, 8, 4, 6, trim);
      px(ctx, 12, 10, 2, 2, '#1a1a1a');
    });
  }

  // 7. Environment & Avenida Argentina Tile / Props
  makeTexture(scene, 'tile_street', 64, 64, (ctx) => {
    // Sunlit Valparaíso Avenida Argentina cobblestone/pavement
    px(ctx, 0, 0, 64, 64, '#46504a');
    for (let y = 0; y < 64; y += 16) {
      for (let x = 0; x < 64; x += 16) {
        const offset = (y / 16) % 2 === 0 ? 0 : 8;
        const bx = (x + offset) % 64;
        px(ctx, bx, y, 15, 15, (x + y) % 32 === 0 ? '#505b54' : '#4a554e');
        px(ctx, bx, y, 15, 1, '#5a665f');
        px(ctx, bx, y + 15, 15, 1, '#363f3a');
      }
    }
    // Subtle pebble & warm dust speckles
    px(ctx, 11, 9, 2, 2, '#626e66');
    px(ctx, 44, 27, 2, 2, '#343c37');
    px(ctx, 26, 51, 3, 2, '#5e6a62');
  });

  for (let lv = 1; lv <= 5; lv++) {
    makeTexture(scene, `stall_lilis_${lv}`, 160, 104, (ctx) => drawLasLilisStall(ctx, lv));
  }

  // Neighboring feria market stalls (obstacles with vibrant striped Valpo awnings)
  const awningPalettes: [string, string, string, string][] = [
    ['red', '#d93829', '#fff8e1', '#e53935'],
    ['blue', '#1e88e5', '#fff8e1', '#fdd835'],
    ['yellow', '#f2b705', '#2e7d32', '#fb8c00'],
    ['teal', '#00897b', '#fff8e1', '#43a047'],
  ];
  for (const [name, c1, c2, veg] of awningPalettes) {
    makeTexture(scene, `prop_stall_${name}`, 84, 54, (ctx) => {
      px(ctx, 4, 14, 76, 38, 'rgba(0,0,0,0.3)');
      px(ctx, 6, 16, 72, 32, '#5c3a21');
      px(ctx, 8, 18, 68, 28, '#7a4e2d');
      // Produce display crates
      px(ctx, 10, 34, 28, 12, '#3e2723');
      px(ctx, 12, 36, 24, 8, veg);
      px(ctx, 14, 37, 5, 3, '#fff9c4');
      px(ctx, 44, 34, 28, 12, '#3e2723');
      px(ctx, 46, 36, 24, 8, '#66bb6a');
      px(ctx, 49, 37, 6, 3, '#c8e6c9');
      // Crisp striped awning top (fixed parity index!)
      for (let i = 0; i < 8; i++) {
        const x = 4 + i * 9.5;
        px(ctx, x, 4, 10, 26, i % 2 === 0 ? c1 : c2);
        px(ctx, x, 29, 10, 4, i % 2 === 0 ? '#1f2622' : '#d7ccb4');
      }
      px(ctx, 4, 3, 76, 2, '#1c2420');
    });
  }

  // Wooden crate cluster obstacle
  makeTexture(scene, 'prop_crates', 44, 38, (ctx) => {
    px(ctx, 2, 10, 40, 26, 'rgba(0,0,0,0.28)');
    px(ctx, 3, 6, 20, 20, '#5d3a1f');
    px(ctx, 5, 8, 16, 16, '#8d5b32');
    px(ctx, 6, 10, 14, 10, '#e53935');
    px(ctx, 22, 12, 20, 20, '#5d3a1f');
    px(ctx, 24, 14, 16, 16, '#9c6638');
    px(ctx, 25, 16, 14, 10, '#fdd835');
  });

  // Supply truck obstacle
  makeTexture(scene, 'prop_truck', 112, 56, (ctx) => {
    px(ctx, 4, 10, 104, 44, 'rgba(0,0,0,0.32)');
    // Cargo bed
    px(ctx, 6, 8, 68, 38, '#cfd8dc');
    px(ctx, 9, 11, 62, 32, '#eceff1');
    px(ctx, 12, 14, 24, 26, '#558b2f');
    px(ctx, 40, 14, 26, 26, '#d84315');
    // Cab
    px(ctx, 74, 10, 32, 34, '#1565c0');
    px(ctx, 84, 14, 16, 26, '#81d4fa');
    // Tires
    px(ctx, 16, 44, 14, 8, '#1a1a1a');
    px(ctx, 80, 44, 14, 8, '#1a1a1a');
  });

  // Valparaíso colorful hillside houses for north horizon border
  const houseColors = [
    ['#d93829', '#f2b705'],
    ['#1e88e5', '#eceff1'],
    ['#2e7d32', '#ffcc80'],
    ['#8e24aa', '#fff176'],
  ];
  houseColors.forEach(([wall, roof], i) => {
    makeTexture(scene, `prop_valpo_house_${i}`, 72, 68, (ctx) => {
      px(ctx, 4, 22, 64, 44, wall);
      px(ctx, 0, 14, 72, 10, roof);
      px(ctx, 8, 6, 56, 10, roof);
      // Windows & door
      px(ctx, 12, 30, 12, 14, '#1b262c');
      px(ctx, 14, 32, 8, 10, '#ffd54f');
      px(ctx, 48, 30, 12, 14, '#1b262c');
      px(ctx, 50, 32, 8, 10, '#ffd54f');
      px(ctx, 29, 42, 14, 24, '#4e342e');
    });
  });

  // Musical note & speaker for Cumbia Ultimate
  makeTexture(scene, 'fx_note', 16, 16, (ctx) => {
    px(ctx, 3, 10, 5, 4, '#ffeb3b');
    px(ctx, 10, 8, 5, 4, '#00e5ff');
    px(ctx, 6, 3, 2, 9, '#ffeb3b');
    px(ctx, 13, 2, 2, 8, '#00e5ff');
    px(ctx, 6, 2, 9, 3, '#ff4081');
  });

  makeTexture(scene, 'fx_speaker', 24, 24, (ctx) => {
    px(ctx, 3, 2, 18, 20, '#1a1a1a');
    px(ctx, 5, 4, 14, 16, '#37474f');
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath(); ctx.arc(12, 14, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(12, 14, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath(); ctx.arc(12, 7, 2, 0, Math.PI * 2); ctx.fill();
  });
}
