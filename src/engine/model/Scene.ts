import { vec3 } from "gl-matrix";

import NoWorldError from "../errors/NoWorldError";
import OutOfBoundsError from "../errors/OutOfBoundsError";

import { type RenderData, objectTypes } from "../utils/definitons";
import type Renderer from "../view/Renderer";
// import TerrainMesh from "../view/TerrainMesh";
import Camera from "./Camera";
import Player from "./Player";

import World from "./World";

export default class Scene {
	world: World | null = null;
	player: Player;
	objectData: Float32Array;

	constructor() {
		this.objectData = new Float32Array(16 * 1024);
		this.player = new Player(new Camera([0, 0, 20], 45, 0));
	}

	async makeWorld(device: GPUDevice, seed: string) {
		this.world = new World(device, this.player.camera.position, seed);
		this.player.addWorld(this.world);
	}

	update() {
		let i = 0;

		// Update world
		if (this.world) {
			this.world.updateVisibleChunks(this.player.camera.position);

			// Chunks
			for (const model of this.world.getChunkModels()) {
				this.objectData.set(model, i * 16);
				i++;
			}

			// Water
			for (const model of this.world.getWaterModels()) {
				this.objectData.set(model, i * 16);
				i++;
			}
		}

		this.player.camera.update();
	}

	spinPlayer(dX: number, dY: number) {
		this.player.camera.eulers[2] -= dX;
		this.player.camera.eulers[2] %= 360;

		this.player.camera.eulers[1] = Math.min(
			89,
			Math.max(-89, this.player.camera.eulers[1] + dY),
		);

		this.player.updateDirection();
	}

	getPlayer(): Player {
		return this.player;
	}

	getRenderables(): RenderData {
		if (!this.world) throw new NoWorldError();

		return {
			viewTransform: this.player.camera.getView(),
			modelTransforms: this.objectData,
			objectCounts: {
				[objectTypes.CHUNK]: 0,
				[objectTypes.TRIANGLE]: 0,
				[objectTypes.QUAD]: 0,
			},
			terrainChunkMap: this.world.chunkMap,
		};
	}

	movePlayer(movement: vec3, renderer: Renderer) {
		const msPerFrame = renderer.msPerFrame;

		// Create movement vector
		vec3.normalize(movement, movement);
		vec3.scale(movement, movement, this.player.accMagnitude);

		// Move player
		this.player.accLocal = movement;

		try {
			this.player.applyMovement(msPerFrame);
		} catch (e) {
			if (e instanceof OutOfBoundsError) {
				console.warn(e);
				return;
			}

			throw e;
		}
	}
}
