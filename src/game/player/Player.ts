import Phaser from 'phaser';
import { Entity, type DamagePayload } from '../entities/Entity';
import { audioSystem } from '../systems/AudioSystem';
import { CombatSystem } from '../combat/CombatSystem';
import { getItemById } from '../inventory/items';
import { InventoryManager, computeCombatStats } from '../inventory/InventoryManager';
import type {
  ActiveBuff,
  CharacterAttributes,
  ComputedCombatStats,
  HotbarConfig,
  SaveData,
} from '../../types/game';
import type { Enemy } from '../enemies/Enemy';

export type FacingDir = 'down' | 'up' | 'left' | 'right';

export class Player extends Entity {
  public maxStamina: number;
  public stamina: number;
  public maxMana: number;
  public mana: number;
  public souls: number;
  public gold: number;
  public level: number;
  public maxPotions = 3;
  public attributes: CharacterAttributes;

  public inventory: InventoryManager;
  public hotbar: HotbarConfig;
  public activeBuffs: ActiveBuff[] = [];
  public computedStats: ComputedCombatStats;

  public facing: FacingDir = 'down';
  public aimAngle = Math.PI / 2;

  public isBlocking = false;
  public isDodging = false;
  public isAttacking = false;

  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeGhostAccum = 0;
  private dodgeDir = new Phaser.Math.Vector2(0, 1);
  private invulnTimer = 0;

  private attackTimer = 0;
  private attackRecoveryTimer = 0;
  private attackComboStep: 1 | 2 = 1;
  private comboResetTimer = 0;

  private specialAnimTimer = 0; // parry, hurt, or interact animation lock
  private blockStartTime = 0;
  private staminaRegenDelay = 0;
  private footstepTimer = 0;
  private consumableCooldowns = new Map<string, number>();

  private healHotkeyCode = 'Q';
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    k: Phaser.Input.Keyboard.Key;
    l: Phaser.Input.Keyboard.Key;
    r: Phaser.Input.Keyboard.Key;
    one: Phaser.Input.Keyboard.Key;
    two: Phaser.Input.Keyboard.Key;
    three: Phaser.Input.Keyboard.Key;
    four: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    h: Phaser.Input.Keyboard.Key;
  };

  private combat: CombatSystem;
  private onDeathCallback: () => void;
  private onReturnSanctuaryCallback: () => void;
  private onNotifyCallback: (
    text: string,
    tone: 'neutral' | 'souls' | 'lore' | 'danger' | 'sanctuary'
  ) => void;

  constructor(
    scene: Phaser.Scene,
    save: SaveData,
    combat: CombatSystem,
    healHotkey: string,
    onDeath: () => void,
    onReturnSanctuary: () => void,
    onNotify: (text: string, tone: 'neutral' | 'souls' | 'lore' | 'danger' | 'sanctuary') => void
  ) {
    const inv = new InventoryManager(save.inventorySlots, save.equipped);
    const initialStats = computeCombatStats(save.attributes, inv.equipped, inv.slots, []);

    super(scene, save.playerX, save.playerY, 'knight', 0, initialStats.maxHp, initialStats.physicalDef);

    this.combat = combat;
    this.healHotkeyCode = (healHotkey || 'Q').toUpperCase();
    this.onDeathCallback = onDeath;
    this.onReturnSanctuaryCallback = onReturnSanctuary;
    this.onNotifyCallback = onNotify;

    this.attributes = { ...save.attributes };
    this.level = save.level;
    this.souls = save.souls;
    this.gold = save.gold;
    this.inventory = inv;
    this.hotbar = {
      slots: [...save.hotbar.slots] as [string | null, string | null, string | null, string | null],
    };
    this.computedStats = initialStats;

    this.maxHp = initialStats.maxHp;
    this.hp = Math.min(this.maxHp, Math.max(1, save.hp));
    this.maxStamina = initialStats.maxStamina;
    this.stamina = this.maxStamina;
    this.maxMana = initialStats.maxMana;
    this.mana = Math.min(this.maxMana, save.mana);

    this.applyVisualGearTint();

    // 48x48 knight sprite has grounded feet at y = 41 -> align hitbox to feet
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 12);
    body.setOffset(17, 30);

    const kb = scene.input.keyboard!;
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      l: kb.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      r: kb.addKey(Phaser.Input.Keyboard.KeyCodes.R),
      one: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      two: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      three: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      four: kb.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      f: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      h: kb.addKey(Phaser.Input.Keyboard.KeyCodes.H),
    };
  }

  public setHealHotkey(hotkey: string): void {
    this.healHotkeyCode = (hotkey || 'Q').toUpperCase();
  }

  public playInteractAnimation(): void {
    if (this.isDead || this.isAttacking || this.isDodging) return;
    this.specialAnimTimer = 260;
    this.setFlipX(this.facing === 'left');
    this.play('knight_interact', true);
  }

  public applyVisualGearTint(): void {
    if (this.hitFlashTimer > 0) return;
    if (this.computedStats.armorVisualTint !== null) {
      this.setTint(this.computedStats.armorVisualTint);
    } else {
      this.clearTint();
    }
  }

  public recalculateDerivedStats(refillVitals = false): void {
    const prevMaxHp = this.maxHp;
    const stats = computeCombatStats(
      this.attributes,
      this.inventory.equipped,
      this.inventory.slots,
      this.activeBuffs
    );
    this.computedStats = stats;
    this.maxHp = stats.maxHp;
    this.maxStamina = stats.maxStamina;
    this.maxMana = stats.maxMana;
    this.defense = stats.physicalDef;

    if (refillVitals) {
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.mana = this.maxMana;
    } else {
      if (this.maxHp > prevMaxHp) {
        this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMaxHp));
      } else {
        this.hp = Math.min(this.maxHp, this.hp);
      }
      this.stamina = Math.min(this.maxStamina, this.stamina);
      this.mana = Math.min(this.maxMana, this.mana);
    }

    this.applyVisualGearTint();
  }

  public triggerLightAttack(enemies: Enemy[], targetWorldX?: number, targetWorldY?: number): void {
    if (this.isDead || this.isDodging || this.isAttacking || this.attackRecoveryTimer > 0) return;
    const cost = this.computedStats.attackStaminaCost;
    if (this.stamina < cost * 0.5) {
      this.combat.spawnFloatingText(this.x, this.y - 26, 'Sem Stamina', '#a89f91');
      return;
    }

    this.spendStamina(cost);
    this.executeAttack(enemies, false, targetWorldX, targetWorldY);
  }

  public triggerHeavyAttack(enemies: Enemy[], targetWorldX?: number, targetWorldY?: number): void {
    if (this.isDead || this.isDodging || this.isAttacking || this.attackRecoveryTimer > 0) return;
    const cost = Math.round(this.computedStats.attackStaminaCost * 1.65);
    if (this.stamina < cost * 0.65) {
      this.combat.spawnFloatingText(this.x, this.y - 26, 'Sem Stamina', '#a89f91');
      return;
    }

    this.spendStamina(cost);
    this.executeAttack(enemies, true, targetWorldX, targetWorldY);
  }

  private executeAttack(
    enemies: Enemy[],
    heavy: boolean,
    targetWorldX?: number,
    targetWorldY?: number
  ): void {
    this.isBlocking = false;
    this.isAttacking = true;
    this.specialAnimTimer = 0;

    // 2-hit alternating light combo within 680ms window
    const step: 1 | 2 = heavy ? 1 : this.comboResetTimer > 0 ? this.attackComboStep : 1;
    if (!heavy) {
      this.attackComboStep = step === 1 ? 2 : 1;
      this.comboResetTimer = 680;
    } else {
      this.attackComboStep = 1;
      this.comboResetTimer = 0;
    }

    const speed = Math.max(0.6, this.computedStats.attackSpeed);
    const baseSwing = heavy ? 310 : 195;
    const baseRecov = heavy ? 225 : 120;
    this.attackTimer = Math.round(baseSwing / speed);
    this.attackRecoveryTimer = Math.round(baseRecov / speed);

    if (typeof targetWorldX === 'number' && typeof targetWorldY === 'number') {
      this.aimAngle = Math.atan2(targetWorldY - this.y, targetWorldX - this.x);
      this.setFacingFromAngle(this.aimAngle);
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const lungeSpeed = (heavy ? 102 : 70) * this.computedStats.moveSpeedMultiplier;
    body.setVelocity(Math.cos(this.aimAngle) * lungeSpeed, Math.sin(this.aimAngle) * lungeSpeed);

    audioSystem.playSwordSwing(heavy || this.computedStats.weaponSubCategory === 'heavy');
    this.playAttackAnimation(heavy, step);

    // Subtle windup dust/glint for heavy strikes
    if (heavy) {
      this.combat.particles.burst({
        x: this.x,
        y: this.y + 14,
        kind: 'dust',
        countMultiplier: 0.7,
      });
    }

    const delayMs = Math.round((heavy ? 120 : 58) / speed);
    this.scene.time.delayedCall(delayMs, () => {
      if (this.isDead || !this.active) return;

      const scaleMult = Math.max(0.8, Math.min(1.45, this.computedStats.attackRange / 36));
      this.combat.spawnSlashEffect(
        this.x,
        this.y,
        this.aimAngle,
        heavy,
        this.computedStats.weaponSlashTint,
        scaleMult,
        step
      );

      const physMult = heavy ? this.computedStats.critMultiplier : step === 2 ? 1.08 : 1.0;
      const result = this.combat.performPlayerMeleeHitCheck({
        originX: this.x,
        originY: this.y,
        angleRad: this.aimAngle,
        range: heavy ? this.computedStats.attackRange + 8 : this.computedStats.attackRange,
        arcHalfRad:
          this.computedStats.weaponSubCategory === 'spear'
            ? 0.65
            : heavy
              ? 1.28
              : 1.0,
        physicalDamage: Math.round(this.computedStats.attackPower * physMult),
        magicDamage: Math.round(this.computedStats.magicAttackPower * (heavy ? 1.35 : 1.0)),
        fireDamage: this.computedStats.bonusFireDamage,
        heavy,
        enemies,
      });

      // Lifesteal from Cursed Sword / Scythe / Blood Crystal Ring / Cursed Armor
      if (result.totalDamageDealt > 0 && this.computedStats.lifestealPct > 0) {
        const healAmt = Math.max(
          1,
          Math.round(result.totalDamageDealt * this.computedStats.lifestealPct)
        );
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        this.combat.particles.burst({
          x: this.x,
          y: this.y,
          kind: 'heal',
          tint: 0xd4687a,
          countMultiplier: 0.55,
        });
        this.combat.spawnFloatingText(this.x, this.y - 30, `+${healAmt}`, '#d4687a');
      }
    });
  }

  public useConsumable(itemId: string, explicitSlotIndex?: number): boolean {
    if (this.isDead) return false;
    const def = getItemById(itemId);
    if (!def || def.category !== 'consumable' || !def.consumableEffect) return false;

    const cdLeft = this.consumableCooldowns.get(itemId) ?? 0;
    if (cdLeft > 0) {
      this.combat.spawnFloatingText(this.x, this.y - 26, 'Em recarga', '#9e9689');
      return false;
    }

    const hasItem =
      typeof explicitSlotIndex === 'number'
        ? this.inventory.slots[explicitSlotIndex]?.itemId === itemId
        : this.inventory.countItem(itemId) > 0;
    if (!hasItem) {
      this.combat.spawnFloatingText(this.x, this.y - 26, `Sem ${def.name}`, '#a89f91');
      return false;
    }

    if (def.consumableEffect === 'heal' && this.hp >= this.maxHp) {
      this.combat.spawnFloatingText(this.x, this.y - 26, 'Vida cheia', '#a89f91');
      return false;
    }
    if (def.consumableEffect === 'mana' && this.mana >= this.maxMana) {
      this.combat.spawnFloatingText(this.x, this.y - 26, 'Mana cheia', '#a89f91');
      return false;
    }

    if (typeof explicitSlotIndex === 'number') {
      this.inventory.removeFromSlot(explicitSlotIndex, 1, true);
    } else {
      this.inventory.consumeItemById(itemId, 1);
    }

    this.consumableCooldowns.set(itemId, (def.cooldownSec ?? 1.0) * 1000);

    switch (def.consumableEffect) {
      case 'heal': {
        const heal = Math.round((def.effectPower ?? 55) * this.computedStats.healPowerMultiplier);
        this.hp = Math.min(this.maxHp, this.hp + heal);
        audioSystem.playHeal();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'heal', tint: 0xe8b959 });
        this.combat.spawnFloatingText(this.x, this.y - 28, `+${heal} Vida`, '#e8b959');
        break;
      }
      case 'mana': {
        const gain = def.effectPower ?? 45;
        this.mana = Math.min(this.maxMana, this.mana + gain);
        audioSystem.playHeal();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'magic', tint: 0x7cb3f2 });
        this.combat.spawnFloatingText(this.x, this.y - 28, `+${gain} Mana`, '#7cb3f2');
        break;
      }
      case 'stamina_buff': {
        this.stamina = this.maxStamina;
        this.addOrRefreshBuff(
          'stamina_buff',
          def.name,
          (def.effectDurationSec ?? 40) * 1000,
          def.effectPower ?? 40
        );
        audioSystem.playHeal();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'energy', tint: 0x89b584 });
        this.combat.spawnFloatingText(this.x, this.y - 28, 'Resistência Elevada', '#89b584');
        this.onNotifyCallback(`${def.name} ativada (+40% Stamina Regen, +8 Def).`, 'neutral');
        break;
      }
      case 'strength_buff': {
        this.addOrRefreshBuff(
          'strength_buff',
          def.name,
          (def.effectDurationSec ?? 45) * 1000,
          def.effectPower ?? 30
        );
        audioSystem.playSanctuaryChime();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'energy', tint: 0xeb785b });
        this.combat.spawnFloatingText(this.x, this.y - 28, '+30% Força', '#eb785b');
        this.onNotifyCallback(`${def.name} ativo (+30% Ataque Físico).`, 'souls');
        break;
      }
      case 'antidote': {
        this.addOrRefreshBuff(
          'antidote',
          def.name,
          (def.effectDurationSec ?? 60) * 1000,
          def.effectPower ?? 50
        );
        audioSystem.playHeal();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'heal', tint: 0x7be088 });
        this.combat.spawnFloatingText(this.x, this.y - 28, 'Veneno Purificado', '#7be088');
        this.onNotifyCallback('Antídoto consumido (+50 Resistência a Veneno).', 'neutral');
        break;
      }
      case 'weapon_oil': {
        this.addOrRefreshBuff(
          'weapon_oil',
          'Chama na Lâmina',
          (def.effectDurationSec ?? 50) * 1000,
          def.effectPower ?? 16
        );
        audioSystem.playSanctuaryChime();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'fire' });
        this.combat.spawnFloatingText(this.x, this.y - 28, 'Arma Incandescente!', '#f29f38');
        this.onNotifyCallback('Óleo aplicado: +16 Dano de Fogo nos ataques.', 'sanctuary');
        break;
      }
      case 'return_sanctuary': {
        audioSystem.playSanctuaryChime();
        this.combat.particles.burst({ x: this.x, y: this.y, kind: 'magic', tint: 0xe8c47a });
        this.onReturnSanctuaryCallback();
        break;
      }
    }

    this.recalculateDerivedStats(false);
    return true;
  }

  private addOrRefreshBuff(
    effect: ActiveBuff['effect'],
    name: string,
    durationMs: number,
    power: number
  ): void {
    const existing = this.activeBuffs.find((b) => b.effect === effect);
    if (existing) {
      existing.remainingMs = durationMs;
      existing.durationMs = durationMs;
      existing.power = power;
    } else {
      this.activeBuffs.push({
        id: effect,
        name,
        effect,
        remainingMs: durationMs,
        durationMs,
        power,
      });
    }
  }

  public swapWeapons(): boolean {
    if (this.isDead || this.isAttacking || this.isDodging) return false;
    const swapped = this.inventory.swapActiveWeapons();
    if (!swapped) return false;
    this.recalculateDerivedStats(false);
    audioSystem.playSwordSwing(false);
    const mainName = this.inventory.equipped.mainWeapon
      ? getItemById(this.inventory.equipped.mainWeapon.itemId)?.name
      : 'Punhos';
    this.combat.spawnFloatingText(this.x, this.y - 28, mainName ?? 'Troca', '#e3d8c5');
    return true;
  }

  public restAtSanctuary(): void {
    this.isDead = false;
    this.specialAnimTimer = 0;
    const currentFlasks = this.inventory.countItem('frasco_cura');
    if (currentFlasks < this.maxPotions) {
      this.inventory.addItem('frasco_cura', this.maxPotions - currentFlasks);
    }
    this.recalculateDerivedStats(true);
    this.setAlpha(1);
    audioSystem.playSanctuaryChime();
    this.combat.particles.burst({ x: this.x, y: this.y, kind: 'heal', tint: 0xf0c96b });
    this.combat.spawnImpactRing(this.x, this.y + 12, 0xf0c96b, 1.0);
  }

  public respawnAt(x: number, y: number): void {
    this.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.isDead = false;
    this.isAttacking = false;
    this.isDodging = false;
    this.isBlocking = false;
    this.specialAnimTimer = 0;
    this.invulnTimer = 850;
    this.play('knight_idle_down', true);
    this.restAtSanctuary();
  }

  public override takeDamage(payload: DamagePayload): boolean {
    if (this.isDead || this.invulnTimer > 0) return false;

    // Check Shield Block / Parry using real Shield Efficiency & Stability
    if (this.isBlocking && this.stamina > 8) {
      const now = this.scene.time.now;
      const isParry = now - this.blockStartTime <= 195;

      if (isParry) {
        audioSystem.playShieldBlock(true);
        this.specialAnimTimer = 260;
        this.play('knight_parry', true);
        this.combat.spawnParryRing(this.x, this.y - 2);
        this.combat.spawnFloatingText(this.x, this.y - 30, 'PARRY!', '#ffe596');
        this.spendStamina(5);
        this.invulnTimer = 280;
        return false;
      }

      const blockEff = this.computedStats.shieldBlockEfficiency;
      const stability = this.computedStats.shieldStability;
      const staminaCost = Math.max(6, Math.round(28 * (1 - stability / 115)));
      const throughPct = Math.max(0.05, 1 - blockEff);
      const reduced = Math.max(1, Math.round(payload.amount * throughPct - this.defense * 0.2));

      this.hp = Math.max(0, this.hp - reduced);
      this.spendStamina(staminaCost);
      audioSystem.playShieldBlock(false);
      this.combat.particles.burst({ x: this.x, y: this.y - 2, kind: 'sparks' });
      this.combat.spawnFloatingText(this.x, this.y - 26, `-${reduced} (Bloq.)`, '#b8c4d9');

      const body = this.body as Phaser.Physics.Arcade.Body;
      const kbFactor = Math.max(0.2, 0.7 - stability / 180);
      body.setVelocity(payload.knockbackX * kbFactor, payload.knockbackY * kbFactor);
      this.knockbackTimer = 100;
      this.invulnTimer = 240;

      if (this.hp <= 0) {
        this.handleDeath();
      }
      return true;
    }

    // Unblocked hit mitigated by real total physical defense
    const mitigated = Math.max(2, Math.round(payload.amount - this.defense * 0.48));
    this.hp = Math.max(0, this.hp - mitigated);
    this.invulnTimer = 420;
    this.knockbackTimer = 165;
    this.isAttacking = false;
    this.specialAnimTimer = 220;
    this.triggerHitFlash(150);
    this.play('knight_hurt', true);
    audioSystem.playPlayerHurt();
    this.combat.particles.burst({ x: this.x, y: this.y, kind: 'blood' });
    this.combat.spawnFloatingText(this.x, this.y - 28, `-${mitigated}`, '#d94c4c');

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(payload.knockbackX, payload.knockbackY);

    if (this.hp <= 0) {
      this.handleDeath();
    }
    return true;
  }

  private handleDeath(): void {
    this.isDead = true;
    this.isAttacking = false;
    this.isBlocking = false;
    this.isDodging = false;
    this.specialAnimTimer = 0;
    this.activeBuffs = [];
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.play('knight_death', true);
    this.combat.particles.burst({ x: this.x, y: this.y + 4, kind: 'ash', countMultiplier: 1.5 });
    audioSystem.playDeathBell();
    this.onDeathCallback();
  }

  private spendStamina(cost: number): void {
    this.stamina = Math.max(0, this.stamina - cost);
    this.staminaRegenDelay = 480;
  }

  private isHealKeyJustDown(): boolean {
    if (this.healHotkeyCode === 'F') return Phaser.Input.Keyboard.JustDown(this.keys.f);
    if (this.healHotkeyCode === 'H') return Phaser.Input.Keyboard.JustDown(this.keys.h);
    return Phaser.Input.Keyboard.JustDown(this.keys.q);
  }

  public updatePlayer(
    delta: number,
    enemies: Enemy[],
    isPointerRightDown: boolean,
    isPaused: boolean
  ): void {
    const wasFlashing = this.hitFlashTimer > 0;
    this.updateBaseTimers(delta);
    if (wasFlashing && this.hitFlashTimer <= 0) {
      this.applyVisualGearTint();
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.isDead || isPaused) {
      body.setVelocity(0, 0);
      return;
    }

    if (this.comboResetTimer > 0) this.comboResetTimer -= delta;
    if (this.specialAnimTimer > 0) this.specialAnimTimer -= delta;

    // Update timed buffs & consumable cooldowns
    if (this.activeBuffs.length > 0) {
      let expired = false;
      for (const buff of this.activeBuffs) {
        buff.remainingMs -= delta;
        if (buff.remainingMs <= 0) expired = true;
      }
      if (expired) {
        this.activeBuffs = this.activeBuffs.filter((b) => b.remainingMs > 0);
        this.recalculateDerivedStats(false);
      }
    }
    for (const [key, val] of this.consumableCooldowns.entries()) {
      const next = val - delta;
      if (next <= 0) this.consumableCooldowns.delete(key);
      else this.consumableCooldowns.set(key, next);
    }

    if (this.invulnTimer > 0) this.invulnTimer -= delta;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= delta;

    // Stamina regeneration scaled by Weight Tier + Ring/Potion buffs
    if (this.staminaRegenDelay > 0) {
      this.staminaRegenDelay -= delta;
    } else if (!this.isAttacking && !this.isDodging) {
      const baseRegen = this.isBlocking ? 10 : 28;
      const rate = baseRegen * this.computedStats.staminaRegenMultiplier;
      this.stamina = Math.min(this.maxStamina, this.stamina + (rate * delta) / 1000);
    }

    // Mana regeneration
    if (this.mana < this.maxMana) {
      this.mana = Math.min(this.maxMana, this.mana + (2.5 * delta) / 1000);
    }

    // Configurable Heal Hotkey + 1-4 Hotbar + R Weapon Swap
    if (this.isHealKeyJustDown()) {
      this.useConsumable('frasco_cura');
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.one) && this.hotbar.slots[0]) {
      this.useConsumable(this.hotbar.slots[0]);
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.two) && this.hotbar.slots[1]) {
      this.useConsumable(this.hotbar.slots[1]);
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.three) && this.hotbar.slots[2]) {
      this.useConsumable(this.hotbar.slots[2]);
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.four) && this.hotbar.slots[3]) {
      this.useConsumable(this.hotbar.slots[3]);
    } else if (Phaser.Input.Keyboard.JustDown(this.keys.r)) {
      this.swapWeapons();
    }

    // Keyboard attacks
    if (Phaser.Input.Keyboard.JustDown(this.keys.j)) {
      this.triggerLightAttack(enemies);
    } else if (
      Phaser.Input.Keyboard.JustDown(this.keys.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.k)
    ) {
      this.triggerHeavyAttack(enemies);
    }

    // Active Dodge Roll with afterimage trail
    if (this.isDodging) {
      this.dodgeTimer -= delta;
      this.dodgeGhostAccum += delta;
      if (this.dodgeGhostAccum >= 52) {
        this.dodgeGhostAccum = 0;
        this.combat.spawnDodgeGhost(this, 0x7c93b0);
      }

      const rollSpeed = 238 * this.computedStats.dodgeDistanceMultiplier;
      body.setVelocity(this.dodgeDir.x * rollSpeed, this.dodgeDir.y * rollSpeed);
      if (this.dodgeTimer <= 0) {
        this.isDodging = false;
        this.setAlpha(1);
        this.combat.particles.burst({ x: this.x, y: this.y + 14, kind: 'dust', countMultiplier: 0.65 });
      }
      return;
    }

    // Active Attack lock
    if (this.isAttacking) {
      this.attackTimer -= delta;
      body.setVelocity(body.velocity.x * 0.85, body.velocity.y * 0.85);
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
      }
      return;
    }

    if (this.attackRecoveryTimer > 0) {
      this.attackRecoveryTimer -= delta;
    }

    if (this.knockbackTimer > 0) {
      body.setVelocity(body.velocity.x * 0.88, body.velocity.y * 0.88);
      return;
    }

    // 8-directional input vector
    let ix = 0;
    let iy = 0;
    if (this.keys.a.isDown || this.keys.left.isDown) ix -= 1;
    if (this.keys.d.isDown || this.keys.right.isDown) ix += 1;
    if (this.keys.w.isDown || this.keys.up.isDown) iy -= 1;
    if (this.keys.s.isDown || this.keys.down.isDown) iy += 1;

    const moveVec = new Phaser.Math.Vector2(ix, iy);
    const isMoving = moveVec.lengthSq() > 0;
    if (isMoving) {
      moveVec.normalize();
      this.aimAngle = Math.atan2(moveVec.y, moveVec.x);
      this.setFacingFromAngle(this.aimAngle);
    }

    // Dodge Roll trigger (Shift) with Weight penalties
    if (Phaser.Input.Keyboard.JustDown(this.keys.shift) && this.dodgeCooldown <= 0) {
      const dodgeCost = Math.round(22 * this.computedStats.dodgeStaminaMultiplier);
      if (this.stamina >= Math.min(dodgeCost, 18)) {
        this.spendStamina(dodgeCost);
        this.isBlocking = false;
        this.isDodging = true;
        this.dodgeGhostAccum = 0;
        const heavyRoll =
          this.computedStats.weightTier === 'pesada' ||
          this.computedStats.weightTier === 'sobrecarga';
        this.dodgeTimer = heavyRoll ? 330 : 255;
        this.invulnTimer =
          this.computedStats.weightTier === 'sobrecarga' ? 180 : heavyRoll ? 260 : 340;
        this.dodgeCooldown = heavyRoll ? 660 : 470;
        this.dodgeDir = isMoving
          ? moveVec.clone()
          : new Phaser.Math.Vector2(Math.cos(this.aimAngle), Math.sin(this.aimAngle));
        this.setAlpha(0.8);
        this.setFlipX(this.dodgeDir.x < -0.15);
        this.play('knight_dodge', true);
        audioSystem.playDodge();
        this.combat.spawnDodgeGhost(this, 0x9aaec7);
        this.combat.particles.burst({ x: this.x, y: this.y + 14, kind: 'dust', countMultiplier: 0.9 });
        if (this.computedStats.weightTier === 'sobrecarga') {
          this.combat.spawnFloatingText(this.x, this.y - 28, 'Sobrecarregado!', '#d96b43');
        }
        return;
      }
    }

    // Shield Block (Right Mouse or L)
    const wantsBlock = (isPointerRightDown || this.keys.l.isDown) && this.stamina > 6;
    if (wantsBlock && !this.isBlocking) {
      this.blockStartTime = this.scene.time.now;
    }
    this.isBlocking = wantsBlock;

    // Movement speed scaled by Weight Tier
    const baseSpeed = this.isBlocking ? 66 : 126;
    const speed = baseSpeed * this.computedStats.moveSpeedMultiplier;
    body.setVelocity(moveVec.x * speed, moveVec.y * speed);

    const isRunningPace = isMoving && !this.isBlocking && speed >= 112;

    if (isMoving) {
      this.footstepTimer -= delta;
      if (this.footstepTimer <= 0) {
        audioSystem.playFootstep();
        if (isRunningPace) {
          this.combat.particles.burst({
            x: this.x,
            y: this.y + 15,
            kind: 'dust',
            countMultiplier: 0.35,
          });
        }
        this.footstepTimer = this.isBlocking
          ? 420
          : Math.round(280 / Math.max(0.55, this.computedStats.moveSpeedMultiplier));
      }
    } else {
      this.footstepTimer = 80;
    }

    if (this.specialAnimTimer <= 0) {
      this.updateLocomotionAnim(isMoving, isRunningPace);
    }
  }

  private setFacingFromAngle(angle: number): void {
    const deg = Phaser.Math.RadToDeg(angle);
    if (deg >= -45 && deg <= 45) {
      this.facing = 'right';
    } else if (deg > 45 && deg < 135) {
      this.facing = 'down';
    } else if (deg >= -135 && deg < -45) {
      this.facing = 'up';
    } else {
      this.facing = 'left';
    }
  }

  private playAttackAnimation(heavy: boolean, comboStep: 1 | 2): void {
    const prefix = heavy
      ? 'knight_heavy'
      : comboStep === 2
        ? 'knight_attack2'
        : 'knight_attack1';

    if (this.facing === 'down') {
      this.setFlipX(false);
      this.play(`${prefix}_down`, true);
    } else if (this.facing === 'up') {
      this.setFlipX(false);
      this.play(`${prefix}_up`, true);
    } else if (this.facing === 'right') {
      this.setFlipX(false);
      this.play(`${prefix}_right`, true);
    } else {
      this.setFlipX(true);
      this.play(`${prefix}_right`, true);
    }
  }

  private updateLocomotionAnim(isMoving: boolean, isRunningPace: boolean): void {
    if (this.isBlocking) {
      if (this.facing === 'down') {
        this.setFlipX(false);
        this.play('knight_block_down', true);
      } else if (this.facing === 'up') {
        this.setFlipX(false);
        this.play('knight_block_up', true);
      } else if (this.facing === 'right') {
        this.setFlipX(false);
        this.play('knight_block_right', true);
      } else {
        this.setFlipX(true);
        this.play('knight_block_right', true);
      }
      return;
    }

    const prefix = !isMoving ? 'knight_idle' : isRunningPace ? 'knight_run' : 'knight_walk';
    if (this.facing === 'down') {
      this.setFlipX(false);
      this.play(`${prefix}_down`, true);
    } else if (this.facing === 'up') {
      this.setFlipX(false);
      this.play(`${prefix}_up`, true);
    } else if (this.facing === 'right') {
      this.setFlipX(false);
      this.play(`${prefix}_right`, true);
    } else {
      this.setFlipX(true);
      this.play(`${prefix}_right`, true);
    }
  }
}
