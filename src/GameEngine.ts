// GameEngine.ts
import { Player, Ball, InputState, Vector2D } from './types';

export class GameEngine {
  players: Player[] = [];
  ball: Ball = { position: { x: 400, y: 300 }, velocity: { x: 0, y: 0 }, ownerId: null };
  
  // Tuning parameters
  kickPower = 12;
  friction = 0.96;
  possessionRadius = 20;

  constructor() {
    this.initializePlayers();
  }

  initializePlayers() {
    this.players.push({
      id: 'p1', team: 'player', position: { x: 300, y: 300 }, velocity: { x: 0, y: 0 }, 
      heading: { x: 1, y: 0 }, basePosition: { x: 300, y: 300 }, speed: 4, hasBall: false, isControlled: true, state: 'IDLE'
    });
    this.players.push({
      id: 'p2', team: 'player', position: { x: 300, y: 150 }, velocity: { x: 0, y: 0 }, 
      heading: { x: 1, y: 0 }, basePosition: { x: 300, y: 150 }, speed: 4, hasBall: false, isControlled: false, state: 'IDLE'
    });
    this.players.push({
      id: 'c1', team: 'computer', position: { x: 500, y: 300 }, velocity: { x: 0, y: 0 }, 
      heading: { x: -1, y: 0 }, basePosition: { x: 500, y: 300 }, speed: 3.5, hasBall: false, isControlled: false, state: 'IDLE'
    });
  }

  // --- Discrete Actions (Called directly from React keydown events) ---

  switchPlayer() {
    const playerTeam = this.players.filter(p => p.team === 'player');
    // Find the player closest to the ball who isn't currently controlled
    let closestPlayer = playerTeam[0];
    let minDistance = Infinity;

    playerTeam.forEach(p => {
      p.isControlled = false; // Reset all
      const dist = Math.hypot(p.position.x - this.ball.position.x, p.position.y - this.ball.position.y);
      if (dist < minDistance) {
        minDistance = dist;
        closestPlayer = p;
      }
    });

    closestPlayer.isControlled = true;
  }

  kickBall() {
    const activePlayer = this.players.find(p => p.isControlled);
    if (activePlayer && this.ball.ownerId === activePlayer.id) {
      // Apply velocity to the ball in the direction the player is facing
      this.ball.velocity.x = activePlayer.heading.x * this.kickPower;
      this.ball.velocity.y = activePlayer.heading.y * this.kickPower;
      this.ball.ownerId = null;
      activePlayer.hasBall = false;
    }
  }

  // --- The Main Loop ---

  update(inputs: InputState) {
    this.updateHumanPlayer(inputs);
    this.updateAI();
    this.updatePhysics();
  }

  private updateHumanPlayer(inputs: InputState) {
    const activePlayer = this.players.find(p => p.isControlled);
    if (!activePlayer) return;

    activePlayer.velocity.x = (inputs.right ? 1 : 0) - (inputs.left ? 1 : 0);
    activePlayer.velocity.y = (inputs.down ? 1 : 0) - (inputs.up ? 1 : 0);

    // Normalize diagonal movement & update heading
    if (activePlayer.velocity.x !== 0 || activePlayer.velocity.y !== 0) {
      const length = Math.hypot(activePlayer.velocity.x, activePlayer.velocity.y);
      activePlayer.heading.x = activePlayer.velocity.x / length;
      activePlayer.heading.y = activePlayer.velocity.y / length;
      
      activePlayer.position.x += activePlayer.heading.x * activePlayer.speed;
      activePlayer.position.y += activePlayer.heading.y * activePlayer.speed;
    }
  }

  private updateAI() {
    const bots = this.players.filter(p => p.team === 'computer');

    bots.forEach(bot => {
      const distToBall = Math.hypot(this.ball.position.x - bot.position.x, this.ball.position.y - bot.position.y);

      // 1. Evaluate State Transitions
      if (this.ball.ownerId && this.ball.ownerId !== bot.id) {
        bot.state = 'RETURN_TO_POSITION';
      } else if (distToBall < 200) { // Aggro radius
        bot.state = 'CHASE_BALL';
      } else {
        bot.state = 'IDLE';
      }

      // 2. Execute State Logic
      let target: Vector2D | null = null;

      switch (bot.state) {
        case 'CHASE_BALL':
          target = this.ball.position;
          break;
        case 'RETURN_TO_POSITION':
          const distToBase = Math.hypot(bot.basePosition.x - bot.position.x, bot.basePosition.y - bot.position.y);
          if (distToBase > 5) target = bot.basePosition;
          break;
        case 'IDLE':
        default:
          break;
      }

      // Move towards target
      if (target) {
        const dx = target.x - bot.position.x;
        const dy = target.y - bot.position.y;
        const dist = Math.hypot(dx, dy);
        
        bot.heading.x = dx / dist;
        bot.heading.y = dy / dist;
        bot.position.x += bot.heading.x * bot.speed;
        bot.position.y += bot.heading.y * bot.speed;
      }
    });
  }

  private updatePhysics() {
    // Move ball
    this.ball.position.x += this.ball.velocity.x;
    this.ball.position.y += this.ball.velocity.y;
    
    // Apply friction
    this.ball.velocity.x *= this.friction;
    this.ball.velocity.y *= this.friction;

    // Stop completely if very slow
    if (Math.abs(this.ball.velocity.x) < 0.1) this.ball.velocity.x = 0;
    if (Math.abs(this.ball.velocity.y) < 0.1) this.ball.velocity.y = 0;

    // Check Possession (Who is touching the ball?)
    let newOwner = null;
    for (const p of this.players) {
      const dist = Math.hypot(p.position.x - this.ball.position.x, p.position.y - this.ball.position.y);
      if (dist < this.possessionRadius) {
        newOwner = p.id;
        p.hasBall = true;
        // Snap ball to player
        this.ball.position.x = p.position.x + p.heading.x * 10;
        this.ball.position.y = p.position.y + p.heading.y * 10;
        this.ball.velocity = { x: 0, y: 0 };
        break; // First player to touch it gets it
      } else {
        p.hasBall = false;
      }
    }
    this.ball.ownerId = newOwner;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // (Drawing logic remains similar to previous step)
    ctx.clearRect(0, 0, 800, 600);
    ctx.fillStyle = '#2e8b57';
    ctx.fillRect(0, 0, 800, 600);

    // Draw players and headings
    this.players.forEach(p => {
      ctx.fillStyle = p.team === 'player' ? 'blue' : 'red';
      if (p.isControlled) ctx.strokeStyle = 'yellow';
      
      ctx.beginPath();
      ctx.arc(p.position.x, p.position.y, 15, 0, Math.PI * 2);
      ctx.fill();
      if (p.isControlled) { ctx.lineWidth = 3; ctx.stroke(); }

      // Draw heading indicator
      ctx.strokeStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(p.position.x, p.position.y);
      ctx.lineTo(p.position.x + p.heading.x * 20, p.position.y + p.heading.y * 20);
      ctx.stroke();
    });

    // Draw ball
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(this.ball.position.x, this.ball.position.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}