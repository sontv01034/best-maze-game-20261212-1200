// Tiny particle pool for lantern sparks, flood splashes, chalk dust and
// the burst of dawn light when a hall is finished.

export class SparkParticles {
  constructor() {
    this.sparks = [];
  }

  burst(x, y, options = {}) {
    const count = options.count || 18;
    const colours = options.colours || ["#ffd97a", "#ffb84d", "#fff3c4"];
    const speed = options.speed || 90;
    const life = options.life || 0.8;
    const gravity = options.gravity ?? 60;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.3 + Math.random() * 0.9);
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - speed * 0.35,
        age: 0,
        life: life * (0.6 + Math.random() * 0.7),
        size: 1.6 + Math.random() * 2.6,
        colour: colours[i % colours.length],
        gravity,
      });
    }
    if (this.sparks.length > 700) this.sparks.splice(0, this.sparks.length - 700);
  }

  lanternEmber(x, y) {
    if (Math.random() > 0.35) return;
    this.sparks.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y - 6,
      vx: (Math.random() - 0.5) * 14,
      vy: -22 - Math.random() * 20,
      age: 0,
      life: 0.9 + Math.random() * 0.6,
      size: 1.2 + Math.random() * 1.6,
      colour: "#ffcf7d",
      gravity: -12,
    });
  }

  update(dt) {
    for (const spark of this.sparks) {
      spark.age += dt;
      spark.vy += spark.gravity * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 0.985;
    }
    this.sparks = this.sparks.filter((spark) => spark.age < spark.life);
  }

  draw(ctx) {
    for (const spark of this.sparks) {
      const fade = 1 - spark.age / spark.life;
      ctx.globalAlpha = Math.max(0, fade) * 0.9;
      ctx.fillStyle = spark.colour;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    this.sparks = [];
  }
}
