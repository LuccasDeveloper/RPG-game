import Phaser from 'phaser';
import {
  TILE_SIZE,
  buildAshenfallMap,
  getSubAreaName,
  type InteractablePlacement,
  type RegionMapData,
} from '../maps/ashenfallMap';
import { Player } from '../player/Player';
import { Enemy } from '../enemies/Enemy';
import { SkeletonWarrior } from '../enemies/SkeletonWarrior';
import { CorruptedWolf } from '../enemies/CorruptedWolf';
import { CombatSystem } from '../combat/CombatSystem';
import { AtmosphereSystem } from '../systems/AtmosphereSystem';
import { ParticleSystem } from '../systems/ParticleSystem';
import {
  ASHEN_POSTFX_KEY,
  AshenPostFXController,
  AshenPostFXRenderNode,
} from '../shaders/PostProcessPipeline';
import { audioSystem } from '../systems/AudioSystem';
import { LORE_ENTRIES } from '../dialogue/loreEntries';
import { RARITY_META, getItemById } from '../inventory/items';
import {
  ENEMY_LOOT_TABLES,
  RESOURCE_NODE_TABLES,
  rollLootTable,
} from '../inventory/lootTables';
import { buildUpgradePreview } from '../inventory/upgradeSystem';
import { MERCHANT_NAME, MERCHANT_STOCK, computeSellPrice } from '../inventory/merchantCatalog';
import { gameEventBus } from '../eventBus';
import { emitHudSnapshot } from '../ui/hudBridge';
import { saveService } from '../../services/saveService';
import { computeSoulCostForLevel } from '../../saves/defaultSave';
import type { DroppedSouls, GameSettings, SaveData } from '../../types/game';
import type { BootSceneData } from './BootScene';

interface WorldInteractable {
  data: InteractablePlacement;
  worldX: number;
  worldY: number;
  sprite?: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
  consumed?: boolean;
}

interface WorldLootDrop {
  id: string;
  x: number;
  y: number;
  gold: number;
  items: Array<{ itemId: string; quantity: number; upgradeLevel: number }>;
  sprite: Phaser.GameObjects.Sprite;
  label: string;
}

export class AshenfallScene extends Phaser.Scene {
  private mapData!: RegionMapData;
  private saveData!: SaveData;
  private settings!: GameSettings;

  private particles!: ParticleSystem;
  private combat!: CombatSystem;
  private atmosphere!: AtmosphereSystem;
  private postFxController: AshenPostFXController | null = null;
  private player!: Player;
  private enemies: Enemy[] = [];
  private wallBodies!: Phaser.Physics.Arcade.StaticGroup;
  private enemyGroup!: Phaser.Physics.Arcade.Group;
  private swayingTrees: Array<{ img: Phaser.GameObjects.Image; phase: number }> = [];

  private interactables: WorldInteractable[] = [];
  private lootDrops: WorldLootDrop[] = [];
  private droppedSouls: DroppedSouls | null = null;
  private soulsEchoSprite: Phaser.GameObjects.Sprite | null = null;

  private keyInteract!: Phaser.Input.Keyboard.Key;
  private isPaused = false;
  private isRightMouseDown = false;
  private currentSubArea = '';
  private hudSyncAccum = 0;
  private autoSaveAccum = 0;
  private swayTime = 0;
  private baseCameraZoom = 2.4;
  private cameraLookOffsetX = 0;
  private cameraLookOffsetY = 0;
  private enemiesDefeated = 0;
  private openedChestIds = new Set<string>();
  private gatheredNodeIds = new Set<string>();
  private discoveredLoreIds = new Set<string>();
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super('AshenfallScene');
  }

  public init(data: BootSceneData): void {
    this.saveData = data.saveData;
    this.settings = data.settings;
    this.droppedSouls = data.saveData.droppedSouls ? { ...data.saveData.droppedSouls } : null;
    this.enemiesDefeated = data.saveData.enemiesDefeated ?? 0;
    this.openedChestIds = new Set(data.saveData.openedChestIds ?? []);
    this.gatheredNodeIds = new Set(data.saveData.gatheredNodeIds ?? []);
    this.discoveredLoreIds = new Set(data.saveData.discoveredLoreIds ?? []);
  }

  public create(): void {
    this.mapData = buildAshenfallMap();
    const worldW = this.mapData.width * TILE_SIZE;
    const worldH = this.mapData.height * TILE_SIZE;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBackgroundColor('#09090c');

    this.particles = new ParticleSystem(this, this.settings.graphics.particlesQuality);
    this.combat = new CombatSystem(this, this.particles);
    this.combat.setScreenShake(this.settings.screenShake);

    this.atmosphere = new AtmosphereSystem(this);
    this.wallBodies = this.physics.add.staticGroup();
    this.enemyGroup = this.physics.add.group();
    this.swayingTrees = [];

    this.buildTileLayer();
    this.buildPropsAndCollisions();
    this.buildInteractables();

    // Spawn player knight
    this.player = new Player(
      this,
      this.saveData,
      this.combat,
      this.settings.healHotkey,
      () => this.handlePlayerDeath(),
      () => this.handleReturnToSanctuary(),
      (text, tone) => gameEventBus.emit('message:toast', { text, tone })
    );
    this.physics.add.collider(this.player, this.wallBodies);

    // Spawn enemies
    this.spawnEnemies();
    this.physics.add.collider(this.enemyGroup, this.wallBodies);
    this.physics.add.collider(this.enemyGroup, this.enemyGroup);

    if (this.droppedSouls && this.droppedSouls.regionId === 'ashenfall') {
      this.createSoulsEchoVisual(this.droppedSouls.x, this.droppedSouls.y);
    }

    this.atmosphere.init(worldW, worldH, this.settings.atmosphericRain, this.settings.graphics);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    this.applyResponsiveZoom();
    cam.startFollow(this.player, true, 0.11, 0.11);
    cam.setRoundPixels(true);

    // Attach optional WebGL CRT / Bloom / Color Grading PostFX strictly to the game camera
    this.setupPostProcessingPipeline();

    this.scale.on('resize', this.applyResponsiveZoom, this);

    this.keyInteract = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      audioSystem.startAmbient();
      if (this.isPaused || this.player.isDead) return;
      if (pointer.rightButtonDown()) {
        this.isRightMouseDown = true;
      } else if (pointer.leftButtonDown()) {
        this.player.triggerLightAttack(this.enemies, pointer.worldX, pointer.worldY);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.rightButtonDown()) {
        this.isRightMouseDown = false;
      }
    });

    this.bindReactEvents();

    this.currentSubArea = getSubAreaName(this.mapData, this.player.x, this.player.y);
    this.atmosphere.setBiomeMood(this.currentSubArea);
    gameEventBus.emit('region:banner', {
      title: this.mapData.name,
      subtitle: this.currentSubArea,
    });
    this.pushHudState();
  }

  private setupPostProcessingPipeline(): void {
    if (this.game.renderer.type !== Phaser.WEBGL) {
      this.postFxController = null;
      return;
    }
    try {
      const renderer = this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      if (!renderer.renderNodes.hasNode(ASHEN_POSTFX_KEY)) {
        renderer.renderNodes.addNodeConstructor(ASHEN_POSTFX_KEY, AshenPostFXRenderNode);
      }
      const controller = new AshenPostFXController(this.cameras.main);
      this.cameras.main.filters.external.add(controller);
      controller.applyGraphicsSettings(this.settings.graphics);
      this.postFxController = controller;
    } catch {
      // Gracefully degrade to clean WebGL rendering if custom shader fails on exotic GPUs
      this.postFxController = null;
    }
  }

  private applyResponsiveZoom(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const width = this.scale.width;
    this.baseCameraZoom = width >= 1200 ? 2.45 : width >= 820 ? 2.15 : 1.85;
    cam.setZoom(this.baseCameraZoom);
  }

  private tweenCameraZoom(factor: number, duration = 360): void {
    const cam = this.cameras.main;
    if (!cam) return;
    this.tweens.killTweensOf(cam);
    this.tweens.add({
      targets: cam,
      zoom: this.baseCameraZoom * factor,
      duration,
      ease: 'Sine.easeInOut',
    });
  }

  private buildTileLayer(): void {
    for (let y = 0; y < this.mapData.height; y++) {
      for (let x = 0; x < this.mapData.width; x++) {
        const kind = this.mapData.tiles[y][x];
        const wx = x * TILE_SIZE + TILE_SIZE / 2;
        const wy = y * TILE_SIZE + TILE_SIZE / 2;
        const hash = (x * 37 + y * 17) & 0xff;

        let texKey = 'tile_earth_0';
        if (kind === 'flagstone') texKey = `tile_flagstone_${hash % 4}`;
        else if (kind === 'cobble') texKey = `tile_cobble_${hash % 2}`;
        else if (kind === 'earth') texKey = `tile_earth_${hash % 3}`;
        else if (kind === 'wall') texKey = 'tile_wall';
        else if (kind === 'wall_moss') texKey = 'tile_wall_moss';

        const tile = this.add.image(wx, wy, texKey);
        if (kind === 'wall' || kind === 'wall_moss') {
          tile.setDepth(wy + 8);
          const col = this.add.rectangle(wx, wy + 2, TILE_SIZE, TILE_SIZE - 4, 0x000000, 0);
          this.wallBodies.add(col);
        } else {
          tile.setDepth(-100);
        }
      }
    }
  }

  private addStaticBoxCollider(x: number, y: number, w: number, h: number): void {
    const box = this.add.rectangle(x, y, w, h, 0x000000, 0);
    this.wallBodies.add(box);
  }

  private buildPropsAndCollisions(): void {
    for (const prop of this.mapData.props) {
      const wx = prop.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = prop.tileY * TILE_SIZE + TILE_SIZE / 2;

      switch (prop.kind) {
        case 'pillar':
          this.add.image(wx, wy - 10, 'prop_pillar').setDepth(wy + 4);
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 4, 22, 16);
          break;
        case 'gravestone':
          this.add.image(wx, wy - 4, 'prop_gravestone').setDepth(wy);
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 3, 18, 12);
          break;
        case 'tree_dead': {
          const tree = this.add.image(wx, wy - 14, 'prop_tree_dead').setDepth(wy + 8);
          this.swayingTrees.push({ img: tree, phase: wx * 0.03 + wy * 0.02 });
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 4, 24, 16);
          break;
        }
        case 'fence':
          this.add.image(wx, wy, 'prop_fence').setDepth(wy);
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 2, 30, 12);
          break;
        case 'altar':
          this.add.image(wx, wy - 2, 'prop_altar').setDepth(wy + 4);
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 4, 52, 18);
          this.atmosphere.addColoredLight(wx, wy - 6, 'crimson', 1.25, 0.58);
          break;
        case 'catacombs_gate':
          this.add.image(wx, wy - 4, 'prop_catacombs_gate').setDepth(wy + 10);
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 4, 88, 28);
          this.atmosphere.addColoredLight(wx, wy - 8, 'curse', 1.45, 0.56);
          break;
        case 'forge': {
          const forge = this.add.sprite(wx, wy - 4, 'prop_forge', 0).setDepth(wy + 4);
          forge.play('prop_forge_glow');
          if (prop.solid) this.addStaticBoxCollider(wx, wy + 4, 38, 18);
          this.atmosphere.addColoredLight(wx - 6, wy - 6, 'fire', 1.45, 0.72);
          break;
        }
        case 'torch': {
          const torch = this.add.sprite(wx, wy - 6, 'torch', 0).setDepth(wy);
          torch.play('torch_flame');
          this.atmosphere.addColoredLight(wx, wy - 10, 'fire', 1.1, 0.6);
          break;
        }
      }
    }
  }

  private buildInteractables(): void {
    for (const item of this.mapData.interactables) {
      const wx = item.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = item.tileY * TILE_SIZE + TILE_SIZE / 2;

      if (item.kind === 'sanctuary') {
        const sprite = this.add.sprite(wx, wy - 8, 'sanctuary', 0).setDepth(wy + 2);
        sprite.play('sanctuary_flame');
        this.addStaticBoxCollider(wx, wy + 4, 22, 14);
        this.atmosphere.addColoredLight(wx, wy - 12, 'sanctuary', 1.95, 0.85);
        this.interactables.push({ data: item, worldX: wx, worldY: wy, sprite });
      } else if (item.kind === 'blacksmith') {
        // 48x48 NPC sprite has boots at y=41 -> wy - 14 aligns feet to tile ground
        const sprite = this.add.sprite(wx, wy - 14, 'npc_blacksmith', 0).setDepth(wy + 2);
        sprite.play('npc_blacksmith_idle');
        this.addStaticBoxCollider(wx, wy + 4, 18, 12);
        this.interactables.push({ data: item, worldX: wx, worldY: wy, sprite });
      } else if (item.kind === 'merchant') {
        const sprite = this.add.sprite(wx, wy - 14, 'npc_merchant', 0).setDepth(wy + 2);
        sprite.play('npc_merchant_idle');
        this.addStaticBoxCollider(wx, wy + 4, 18, 12);
        this.atmosphere.addColoredLight(wx + 8, wy - 10, 'fire', 0.9, 0.46);
        this.interactables.push({ data: item, worldX: wx, worldY: wy, sprite });
      } else if (item.kind === 'monolith') {
        const img = this.add.image(wx, wy - 6, 'prop_monolith').setDepth(wy + 2);
        this.addStaticBoxCollider(wx, wy + 4, 18, 12);
        this.atmosphere.addColoredLight(wx, wy - 10, 'magic', 0.95, 0.44);
        this.interactables.push({ data: item, worldX: wx, worldY: wy, sprite: img });
      } else if (item.kind === 'chest') {
        const alreadyOpened = this.openedChestIds.has(item.id);
        const sprite = this.add
          .sprite(wx, wy - 2, 'chest', alreadyOpened ? 1 : 0)
          .setDepth(wy + 2);
        this.addStaticBoxCollider(wx, wy + 4, 22, 14);
        this.interactables.push({
          data: item,
          worldX: wx,
          worldY: wy,
          sprite,
          consumed: alreadyOpened,
        });
      } else if (item.kind === 'resource_node') {
        const alreadyGathered = this.gatheredNodeIds.has(item.id);
        if (alreadyGathered) continue;
        const tex =
          item.resourceType === 'silver_vein'
            ? 'node_silver'
            : item.resourceType === 'corrupted_root'
              ? 'node_root'
              : item.resourceType === 'bone_pile'
                ? 'node_bones'
                : 'node_iron';
        const img = this.add.image(wx, wy - 2, tex).setDepth(wy + 1);
        this.interactables.push({
          data: item,
          worldX: wx,
          worldY: wy,
          sprite: img,
          consumed: false,
        });
      } else if (item.kind === 'gate_lore') {
        this.interactables.push({ data: item, worldX: wx, worldY: wy });
      }
    }
  }

  private spawnEnemies(): void {
    this.enemies = [];
    for (const spawn of this.mapData.enemies) {
      const wx = spawn.tileX * TILE_SIZE + TILE_SIZE / 2;
      const wy = spawn.tileY * TILE_SIZE + TILE_SIZE / 2;
      const enemy =
        spawn.type === 'wolf'
          ? new CorruptedWolf(
              this,
              wx,
              wy,
              spawn.id,
              spawn.name,
              spawn.patrolRadius,
              this.combat,
              (e) => this.handleEnemyKilled(e, 'wolf')
            )
          : new SkeletonWarrior(
              this,
              wx,
              wy,
              spawn.id,
              spawn.name,
              spawn.patrolRadius,
              this.combat,
              (e) => this.handleEnemyKilled(e, 'skeleton')
            );
      this.enemies.push(enemy);
      this.enemyGroup.add(enemy);
    }
  }

  private handleEnemyKilled(enemy: Enemy, archetype: 'skeleton' | 'wolf'): void {
    this.player.souls += enemy.soulsReward;
    this.enemiesDefeated += 1;

    // Roll Loot Table and drop physical WorldLootDrop at enemy death coordinates
    const table = ENEMY_LOOT_TABLES[archetype];
    if (table) {
      const rolled = rollLootTable(table);
      if (rolled.gold > 0 || rolled.items.length > 0) {
        this.spawnWorldLootDrop(enemy.x, enemy.y + 4, rolled.gold, rolled.items);
      }
    }

    gameEventBus.emit('message:toast', {
      text: `${enemy.displayName} derrotado · +${enemy.soulsReward} Almas`,
      tone: 'souls',
    });
    this.persistProgress();
    this.pushHudState();
  }

  private spawnWorldLootDrop(
    x: number,
    y: number,
    gold: number,
    items: Array<{ itemId: string; quantity: number; upgradeLevel: number }>
  ): void {
    // Limit active ground drops to keep memory crisp
    if (this.lootDrops.length >= 24) {
      const oldest = this.lootDrops.shift();
      oldest?.sprite.destroy();
    }

    // Highlight drop tint based on highest rarity item inside
    let bestTint = 0xd9b85b;
    let bestRank = 0;
    for (const entry of items) {
      const def = getItemById(entry.itemId);
      if (def) {
        const meta = RARITY_META[def.rarity];
        if (meta.rank > bestRank) {
          bestRank = meta.rank;
          bestTint = meta.glowHex;
        }
      }
    }

    const sprite = this.add.sprite(x, y, 'loot_drop', 0).setDepth(Math.floor(y) + 3);
    sprite.setTint(bestTint);
    sprite.play('loot_drop_gleam');

    const firstDef = items[0] ? getItemById(items[0].itemId) : undefined;
    const label = firstDef
      ? items.length > 1
        ? `Coletar ${firstDef.name} e mais ${items.length - 1}`
        : `Coletar ${firstDef.name}${items[0].quantity > 1 ? ` x${items[0].quantity}` : ''}`
      : `Coletar ${gold} Moedas`;

    this.lootDrops.push({
      id: `drop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x,
      y,
      gold,
      items,
      sprite,
      label,
    });
  }

  private collectLootDrop(drop: WorldLootDrop): void {
    const collectedNames: string[] = [];
    const leftoverItems: WorldLootDrop['items'] = [];

    if (drop.gold > 0) {
      this.player.gold += drop.gold;
      collectedNames.push(`+${drop.gold} Moedas`);
      drop.gold = 0;
    }

    for (const entry of drop.items) {
      const res = this.player.inventory.addItem(entry.itemId, entry.quantity, entry.upgradeLevel);
      if (res.added > 0) {
        const def = getItemById(entry.itemId);
        collectedNames.push(
          `${def?.name ?? entry.itemId}${res.added > 1 ? ` x${res.added}` : ''}`
        );
      }
      if (res.remainder > 0) {
        leftoverItems.push({ ...entry, quantity: res.remainder });
      }
    }

    if (leftoverItems.length === 0) {
      drop.sprite.destroy();
      this.lootDrops = this.lootDrops.filter((d) => d.id !== drop.id);
    } else {
      drop.items = leftoverItems;
      gameEventBus.emit('message:toast', {
        text: 'Inventário cheio! Alguns itens permaneceram no chão.',
        tone: 'danger',
      });
    }

    if (collectedNames.length > 0) {
      this.player.playInteractAnimation();
      audioSystem.playHeal();
      this.particles.burst({ x: drop.x, y: drop.y, kind: 'magic', tint: 0xe6c373, countMultiplier: 0.7 });
      this.player.recalculateDerivedStats(false);
      gameEventBus.emit('message:toast', {
        text: `Coletado: ${collectedNames.join(' · ')}`,
        tone: 'lore',
      });
      this.persistProgress();
      this.pushHudState();
    }
  }

  private handleReturnToSanctuary(): void {
    const spawnX = this.mapData.spawnTile.x * TILE_SIZE + 16;
    const spawnY = this.mapData.spawnTile.y * TILE_SIZE + 16;
    this.player.setPosition(spawnX, spawnY);
    this.combat.spawnImpactSparks(spawnX, spawnY, 'spark');
    gameEventBus.emit('message:toast', {
      text: 'Pedra de Retorno usada: você regressou ao Santuário das Cinzas.',
      tone: 'sanctuary',
    });
    this.persistProgress();
    this.pushHudState();
  }

  private handlePlayerDeath(): void {
    const lostSouls = this.player.souls;
    if (lostSouls > 0) {
      this.droppedSouls = {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        amount: lostSouls,
        regionId: 'ashenfall',
      };
      this.player.souls = 0;
      this.createSoulsEchoVisual(this.droppedSouls.x, this.droppedSouls.y);
    } else if (this.droppedSouls) {
      this.droppedSouls = null;
      this.soulsEchoSprite?.destroy();
      this.soulsEchoSprite = null;
    }

    this.persistProgress();
    this.pushHudState();
    gameEventBus.emit('player:died', { lostSouls });
  }

  private createSoulsEchoVisual(x: number, y: number): void {
    this.soulsEchoSprite?.destroy();
    this.soulsEchoSprite = this.add.sprite(x, y, 'souls_echo', 0).setDepth(Math.floor(y) + 5);
    this.soulsEchoSprite.play('souls_echo_pulse');
  }

  private findClosestInteraction(): { prompt: string; action: () => void } | null {
    // Priority 1: Dropped Souls Echo
    if (this.droppedSouls && this.droppedSouls.regionId === 'ashenfall') {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.droppedSouls.x,
        this.droppedSouls.y
      );
      if (dist <= 38) {
        const amount = this.droppedSouls.amount;
        return {
          prompt: `Recuperar ${amount} Almas Perdidas`,
          action: () => {
            this.player.souls += amount;
            this.droppedSouls = null;
            this.soulsEchoSprite?.destroy();
            this.soulsEchoSprite = null;
            audioSystem.playSanctuaryChime();
            this.combat.spawnImpactSparks(this.player.x, this.player.y, 'spark');
            gameEventBus.emit('message:toast', {
              text: `Almas recuperadas: +${amount}`,
              tone: 'souls',
            });
            this.persistProgress();
            this.pushHudState();
          },
        };
      }
    }

    // Priority 2: Ground World Loot Drops
    let bestDrop: WorldLootDrop | null = null;
    let bestDropDist = 40;
    for (const drop of this.lootDrops) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, drop.x, drop.y);
      if (dist < bestDropDist) {
        bestDropDist = dist;
        bestDrop = drop;
      }
    }
    if (bestDrop) {
      const chosenDrop = bestDrop;
      return {
        prompt: chosenDrop.label,
        action: () => this.collectLootDrop(chosenDrop),
      };
    }

    // Priority 3: Map interactables (Sanctuary, Blacksmith, Merchant, Chests, Resource Nodes, Lore)
    let best: WorldInteractable | null = null;
    let bestDist = 52;
    for (const inter of this.interactables) {
      if (inter.consumed) continue;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        inter.worldX,
        inter.worldY
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = inter;
      }
    }

    if (!best) return null;
    const chosen = best;
    return {
      prompt: chosen.data.label,
      action: () => this.executeInteractable(chosen),
    };
  }

  private executeInteractable(target: WorldInteractable): void {
    const { data } = target;

    if (data.kind === 'sanctuary') {
      this.player.playInteractAnimation();
      this.player.restAtSanctuary();
      this.enemies.forEach((e) => e.respawn());
      this.tweenCameraZoom(1.12, 420);
      this.persistProgress();
      this.pushHudState();
      gameEventBus.emit('sanctuary:open', {
        sanctuaryId: data.id,
        name: 'Santuário das Cinzas — Pátio de Ashenfall',
      });
      return;
    }

    if (data.kind === 'blacksmith') {
      this.player.playInteractAnimation();
      this.tweenCameraZoom(1.1, 380);
      this.pushHudState();
      gameEventBus.emit('blacksmith:open', { name: 'Bram, o Ferreiro das Cinzas' });
      return;
    }

    if (data.kind === 'merchant') {
      this.player.playInteractAnimation();
      this.tweenCameraZoom(1.1, 380);
      this.pushHudState();
      gameEventBus.emit('merchant:open', { name: MERCHANT_NAME });
      return;
    }

    if ((data.kind === 'monolith' || data.kind === 'gate_lore') && data.loreId) {
      const lore = LORE_ENTRIES[data.loreId];
      if (lore) {
        this.discoveredLoreIds.add(lore.id);
        this.persistProgress();
        gameEventBus.emit('lore:open', lore);
      }
      return;
    }

    if (data.kind === 'chest' && !target.consumed) {
      // Check free space before marking opened (prevents losing unique chest loot!)
      const itemsToGive = data.rewardItems ?? [];
      if (!this.player.inventory.hasSpaceForBatch(itemsToGive)) {
        gameEventBus.emit('message:toast', {
          text: 'Inventário cheio! Libere espaço antes de abrir este relicário.',
          tone: 'danger',
        });
        return;
      }

      target.consumed = true;
      this.openedChestIds.add(data.id);
      this.player.playInteractAnimation();
      if (target.sprite && 'setFrame' in target.sprite) {
        (target.sprite as Phaser.GameObjects.Sprite).setFrame(1);
      }
      audioSystem.playSanctuaryChime();
      this.particles.burst({ x: target.worldX, y: target.worldY - 6, kind: 'heal', tint: 0xf2cb72 });

      const summary: string[] = [];
      for (const reward of itemsToGive) {
        this.player.inventory.addItem(reward.itemId, reward.quantity, reward.upgradeLevel ?? 0);
        const def = getItemById(reward.itemId);
        summary.push(
          `${def?.name ?? reward.itemId}${reward.quantity > 1 ? ` x${reward.quantity}` : ''}`
        );
      }
      if (data.rewardSouls) {
        this.player.souls += data.rewardSouls;
        summary.push(`+${data.rewardSouls} Almas`);
      }
      if (data.rewardGold) {
        this.player.gold += data.rewardGold;
        summary.push(`+${data.rewardGold} Moedas`);
      }

      this.player.recalculateDerivedStats(false);
      gameEventBus.emit('message:toast', {
        text: `Relicário saqueado: ${summary.join(' · ')}`,
        tone: 'lore',
      });
      this.persistProgress();
      this.pushHudState();
      return;
    }

    if (data.kind === 'resource_node' && !target.consumed && data.resourceType) {
      const table = RESOURCE_NODE_TABLES[data.resourceType];
      if (!table) return;
      const rolled = rollLootTable(table);

      if (!this.player.inventory.hasSpaceForBatch(rolled.items)) {
        gameEventBus.emit('message:toast', {
          text: 'Inventário sem espaço para coletar este recurso.',
          tone: 'danger',
        });
        return;
      }

      target.consumed = true;
      this.gatheredNodeIds.add(data.id);
      this.player.playInteractAnimation();
      target.sprite?.destroy();
      audioSystem.playHit(false);
      this.particles.burst({ x: target.worldX, y: target.worldY - 4, kind: 'fragments' });
      this.particles.burst({ x: target.worldX, y: target.worldY - 4, kind: 'sparks', countMultiplier: 0.65 });

      const summary: string[] = [];
      for (const item of rolled.items) {
        this.player.inventory.addItem(item.itemId, item.quantity, item.upgradeLevel);
        const def = getItemById(item.itemId);
        summary.push(`${def?.name ?? item.itemId} x${item.quantity}`);
      }
      if (rolled.gold > 0) {
        this.player.gold += rolled.gold;
        summary.push(`+${rolled.gold} Moedas`);
      }

      this.player.recalculateDerivedStats(false);
      gameEventBus.emit('message:toast', {
        text: `Coletado: ${summary.join(' · ')}`,
        tone: 'neutral',
      });
      this.persistProgress();
      this.pushHudState();
    }
  }

  private bindReactEvents(): void {
    this.unsubscribers.push(
      gameEventBus.on('game:pause', (paused) => {
        this.isPaused = paused;
        if (paused) {
          this.isRightMouseDown = false;
        } else {
          this.tweenCameraZoom(1.0, 320);
        }
      }),
      gameEventBus.on('game:respawn', () => {
        const spawnX = this.mapData.spawnTile.x * TILE_SIZE + 16;
        const spawnY = this.mapData.spawnTile.y * TILE_SIZE + 16;
        this.player.respawnAt(spawnX, spawnY);
        this.enemies.forEach((e) => e.respawn());
        this.persistProgress();
        this.pushHudState();
        gameEventBus.emit('message:toast', {
          text: 'Você despertou novamente junto ao Santuário das Cinzas.',
          tone: 'sanctuary',
        });
      }),
      gameEventBus.on('game:sanctuary:rest', () => {
        this.player.restAtSanctuary();
        this.enemies.forEach((e) => e.respawn());
        this.persistProgress();
        this.pushHudState();
        gameEventBus.emit('message:toast', {
          text: 'Vida, Stamina e Frascos restaurados. As ruínas voltam a se agitar.',
          tone: 'sanctuary',
        });
      }),
      gameEventBus.on('game:sanctuary:levelup', ({ attribute }) => {
        const cost = computeSoulCostForLevel(this.player.level);
        if (this.player.souls < cost) return;
        this.player.souls -= cost;
        this.player.level += 1;
        this.player.attributes[attribute] += 1;
        this.player.recalculateDerivedStats(true);
        audioSystem.playHeal();
        this.persistProgress();
        this.pushHudState();
      }),

      // ---- INVENTORY & EQUIPMENT COMMANDS ----
      gameEventBus.on('inv:equip', ({ slotIndex, targetSlot }) => {
        const res = this.player.inventory.equipFromSlot(
          slotIndex,
          this.player.attributes,
          targetSlot
        );
        if (!res.ok) {
          gameEventBus.emit('message:toast', {
            text: res.error ?? 'Não foi possível equipar.',
            tone: 'danger',
          });
          return;
        }
        this.player.recalculateDerivedStats(false);
        audioSystem.playShieldBlock(false);
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('inv:unequip', ({ equipSlot, targetSlotIndex }) => {
        const res = this.player.inventory.unequipSlot(equipSlot, targetSlotIndex);
        if (!res.ok) {
          gameEventBus.emit('message:toast', {
            text: res.error ?? 'Não foi possível desequipar.',
            tone: 'danger',
          });
          return;
        }
        this.player.recalculateDerivedStats(false);
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('inv:move', ({ fromIndex, toIndex }) => {
        if (this.player.inventory.moveOrSwapSlot(fromIndex, toIndex)) {
          this.persistProgress();
          this.pushHudState();
        }
      }),
      gameEventBus.on('inv:split', ({ slotIndex, amount }) => {
        const res = this.player.inventory.splitStack(slotIndex, amount);
        if (!res.ok) {
          gameEventBus.emit('message:toast', {
            text: res.error ?? 'Não foi possível dividir a pilha.',
            tone: 'danger',
          });
          return;
        }
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('inv:discard', ({ slotIndex, amount }) => {
        const res = this.player.inventory.removeFromSlot(slotIndex, amount ?? 1, false);
        if (!res.ok) {
          gameEventBus.emit('message:toast', {
            text: res.error ?? 'Este item não pode ser descartado.',
            tone: 'danger',
          });
          return;
        }
        const def = res.removedItem ? getItemById(res.removedItem.itemId) : undefined;
        this.player.recalculateDerivedStats(false);
        gameEventBus.emit('message:toast', {
          text: `Descartado: ${def?.name ?? 'Item'} x${res.removedItem?.quantity ?? 1}`,
          tone: 'neutral',
        });
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('inv:sort', ({ mode }) => {
        this.player.inventory.sortInventory(mode);
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('inv:use', ({ slotIndex, itemId }) => {
        let targetItemId = itemId;
        if (!targetItemId && typeof slotIndex === 'number') {
          targetItemId = this.player.inventory.slots[slotIndex]?.itemId;
        }
        if (!targetItemId) return;
        if (this.player.useConsumable(targetItemId, slotIndex)) {
          this.persistProgress();
          this.pushHudState();
        }
      }),
      gameEventBus.on('inv:swapWeapons', () => {
        if (this.player.swapWeapons()) {
          this.persistProgress();
          this.pushHudState();
        }
      }),
      gameEventBus.on('inv:bindHotbar', ({ hotbarIndex, itemId }) => {
        this.player.hotbar.slots[hotbarIndex] = itemId;
        this.persistProgress();
        this.pushHudState();
        const def = itemId ? getItemById(itemId) : undefined;
        gameEventBus.emit('message:toast', {
          text: def
            ? `Atalho [${hotbarIndex + 1}] vinculado a ${def.name}.`
            : `Atalho [${hotbarIndex + 1}] limpo.`,
          tone: 'neutral',
        });
      }),

      // ---- BLACKSMITH UPGRADE (+0 to +10) ----
      gameEventBus.on('forge:upgrade', ({ instanceId }) => {
        const found = this.player.inventory.findInstanceById(instanceId);
        if (!found) return;
        const preview = buildUpgradePreview(found.instance, this.player.souls, (matId) =>
          this.player.inventory.countItem(matId)
        );
        if (!preview.canUpgrade || !preview.recipe) {
          gameEventBus.emit('message:toast', {
            text: preview.reason ?? 'Requisitos de forja não atendidos.',
            tone: 'danger',
          });
          return;
        }

        // Deduct souls & materials atomically
        this.player.souls -= preview.recipe.soulsCost;
        for (const mat of preview.recipe.materials) {
          this.player.inventory.consumeItemById(mat.itemId, mat.quantity);
        }
        found.instance.upgradeLevel = preview.nextLevel;
        this.player.recalculateDerivedStats(false);
        audioSystem.playShieldBlock(true);

        const def = getItemById(found.instance.itemId);
        gameEventBus.emit('message:toast', {
          text: `${def?.name ?? 'Equipamento'} aprimorado para +${preview.nextLevel}!`,
          tone: 'sanctuary',
        });
        this.persistProgress();
        this.pushHudState();
      }),

      // ---- MERCHANT BUY & SELL ----
      gameEventBus.on('shop:buy', ({ itemId, quantity }) => {
        const stock = MERCHANT_STOCK.find((s) => s.itemId === itemId);
        const def = getItemById(itemId);
        if (!stock || !def || quantity <= 0) return;

        const qty = def.stackable ? Math.max(1, Math.floor(quantity)) : 1;
        const totalCost = stock.buyPrice * qty;
        if (this.player.gold < totalCost) {
          gameEventBus.emit('message:toast', {
            text: `Moedas insuficientes (${this.player.gold}/${totalCost}).`,
            tone: 'danger',
          });
          return;
        }
        if (!this.player.inventory.hasSpaceFor(itemId, qty)) {
          gameEventBus.emit('message:toast', {
            text: 'Inventário cheio! Libere um espaço antes de comprar.',
            tone: 'danger',
          });
          return;
        }

        this.player.gold -= totalCost;
        this.player.inventory.addItem(itemId, qty, 0);
        this.player.recalculateDerivedStats(false);
        audioSystem.playHeal();

        gameEventBus.emit('message:toast', {
          text: `Comprado: ${def.name}${qty > 1 ? ` x${qty}` : ''} (-${totalCost} Moedas)`,
          tone: 'souls',
        });
        this.persistProgress();
        this.pushHudState();
      }),
      gameEventBus.on('shop:sell', ({ slotIndex, quantity }) => {
        const inst = this.player.inventory.slots[slotIndex];
        if (!inst) return;
        const def = getItemById(inst.itemId);
        if (!def || def.protected || def.category === 'quest') {
          gameEventBus.emit('message:toast', {
            text: 'Itens de missão ou essenciais não podem ser vendidos.',
            tone: 'danger',
          });
          return;
        }

        const qty = Math.min(inst.quantity, Math.max(1, Math.floor(quantity)));
        const unitPrice = computeSellPrice(inst.itemId, inst.upgradeLevel);
        const totalGain = unitPrice * qty;

        const rem = this.player.inventory.removeFromSlot(slotIndex, qty, false);
        if (!rem.ok) return;

        this.player.gold += totalGain;
        this.player.recalculateDerivedStats(false);
        audioSystem.playSanctuaryChime();

        gameEventBus.emit('message:toast', {
          text: `Vendido: ${def.name}${qty > 1 ? ` x${qty}` : ''} (+${totalGain} Moedas)`,
          tone: 'souls',
        });
        this.persistProgress();
        this.pushHudState();
      }),

      gameEventBus.on('game:save:request', () => {
        this.persistProgress();
        gameEventBus.emit('message:toast', {
          text: 'Progresso e inventário salvos localmente.',
          tone: 'sanctuary',
        });
      }),
      gameEventBus.on('game:settings:changed', (next) => {
        this.settings = { ...next, graphics: { ...next.graphics } };
        this.combat.setScreenShake(next.screenShake);
        this.particles.setQuality(next.graphics.particlesQuality);
        this.atmosphere.applyGraphicsSettings(next.graphics, next.atmosphericRain);
        this.postFxController?.applyGraphicsSettings(next.graphics);
        this.player.setHealHotkey(next.healHotkey);
        audioSystem.updateSettings(next);
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.scale.off('resize', this.applyResponsiveZoom, this);
      this.atmosphere.destroy();
      this.particles.destroy();
    });
  }

  private persistProgress(): void {
    const nextSave: SaveData = {
      ...this.saveData,
      regionId: 'ashenfall',
      playerX: Math.round(this.player.x),
      playerY: Math.round(this.player.y),
      level: this.player.level,
      souls: this.player.souls,
      gold: this.player.gold,
      hp: Math.max(1, Math.round(this.player.hp)),
      mana: Math.round(this.player.mana),
      potions: this.player.inventory.countItem('frasco_cura'),
      attributes: { ...this.player.attributes },
      inventorySlots: this.player.inventory.cloneSlots(),
      equipped: this.player.inventory.cloneEquipped(),
      hotbar: {
        slots: [...this.player.hotbar.slots] as [
          string | null,
          string | null,
          string | null,
          string | null,
        ],
      },
      discoveredLoreIds: Array.from(this.discoveredLoreIds),
      openedChestIds: Array.from(this.openedChestIds),
      gatheredNodeIds: Array.from(this.gatheredNodeIds),
      droppedSouls: this.droppedSouls ? { ...this.droppedSouls } : null,
      enemiesDefeated: this.enemiesDefeated,
      savedAt: new Date().toISOString(),
    };
    this.saveData = nextSave;
    saveService.writeSave(nextSave);
    gameEventBus.emit('save:updated', nextSave);
  }

  private pushHudState(interactPrompt: string | null = null): void {
    emitHudSnapshot(
      this.player,
      this.mapData.id,
      this.mapData.name,
      this.currentSubArea,
      this.droppedSouls,
      this.enemiesDefeated,
      interactPrompt
    );
  }

  public override update(_time: number, delta: number): void {
    const clampedDelta = Math.min(delta, 50);

    this.combat.update(clampedDelta);
    const inHitStop = this.combat.isHitStopped();

    if (!inHitStop) {
      this.player.updatePlayer(clampedDelta, this.enemies, this.isRightMouseDown, this.isPaused);
      for (const enemy of this.enemies) {
        enemy.updateAI(clampedDelta, this.player, this.isPaused);
      }
    } else {
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    }

    this.atmosphere.update(clampedDelta, this.player.x, this.player.y);

    // Subtle wind sway on dead trees
    this.swayTime += clampedDelta * 0.0018;
    for (const t of this.swayingTrees) {
      t.img.setRotation(Math.sin(this.swayTime + t.phase) * 0.022);
    }

    // Subtle smooth velocity-based camera look-ahead anticipation
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const targetOffsetX = Phaser.Math.Clamp(-pBody.velocity.x * 0.12, -16, 16);
    const targetOffsetY = Phaser.Math.Clamp(-pBody.velocity.y * 0.12, -12, 12);
    this.cameraLookOffsetX = Phaser.Math.Linear(this.cameraLookOffsetX, targetOffsetX, 0.07);
    this.cameraLookOffsetY = Phaser.Math.Linear(this.cameraLookOffsetY, targetOffsetY, 0.07);
    this.cameras.main.setFollowOffset(
      Math.round(this.cameraLookOffsetX),
      Math.round(this.cameraLookOffsetY)
    );

    const closest = !this.isPaused && !this.player.isDead ? this.findClosestInteraction() : null;
    if (closest && Phaser.Input.Keyboard.JustDown(this.keyInteract)) {
      audioSystem.startAmbient();
      closest.action();
    }

    const nextSubArea = getSubAreaName(this.mapData, this.player.x, this.player.y);
    if (nextSubArea !== this.currentSubArea) {
      this.currentSubArea = nextSubArea;
      this.atmosphere.setBiomeMood(nextSubArea);
      gameEventBus.emit('region:banner', {
        title: this.mapData.name,
        subtitle: this.currentSubArea,
      });
    }

    this.hudSyncAccum += clampedDelta;
    if (this.hudSyncAccum >= 55) {
      this.hudSyncAccum = 0;
      this.pushHudState(closest?.prompt ?? null);
    }

    if (!this.isPaused && !this.player.isDead) {
      this.autoSaveAccum += clampedDelta;
      if (this.autoSaveAccum >= 18000) {
        this.autoSaveAccum = 0;
        this.persistProgress();
      }
    }
  }
}
