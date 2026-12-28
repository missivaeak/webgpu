import { type mat4, vec2, vec3 } from "gl-matrix";

import constants from "../utils/constants";

import Terrain from "./Terrain";

export default class World {
	device: GPUDevice;
	chunkMap: Map<string, Terrain> = new Map();
	chunkSize: number;
	chunkRadiusCount: number;
	viewDst: number;
	viewPos: vec3;
	seed: string;
	loadProgress: number;
	updating: boolean;

	constructor(device: GPUDevice, position: vec3, seed: string) {
		this.device = device;
		this.seed = seed;
		this.chunkSize = constants.CHUNK_SIZE - 1;
		this.viewDst = constants.CHUNK_VIEW_DISTANCE;
		this.viewPos = vec3.copy(vec3.create(), position);
		this.chunkRadiusCount = Math.round(this.viewDst / this.chunkSize);
		this.updating = false;
		this.loadProgress = 0.0;
		this.updateVisibleChunks(this.viewPos);
	}

	getChunkModels() {
		const models: mat4[] = [];
		for (const [_, terrain] of this.chunkMap) {
			models.push(terrain.chunk.getModel());
		}

		return models;
	}

	getWaterModels() {
		const models: mat4[] = [];
		for (const [_, terrain] of this.chunkMap) {
			models.push(terrain.water.getModel());
		}

		return models;
	}

	getChunkCoord(position: vec3) {
		// convert position into chunk coords
		const chunkCoord = vec3.copy(vec3.create(), position);
		vec3.scale(chunkCoord, chunkCoord, constants.CHUNK_GRID_SCALE ** -1);
		vec3.scale(chunkCoord, chunkCoord, -1);

		return vec2.fromValues(
			Math.round(chunkCoord[0] / this.chunkSize),
			Math.round(chunkCoord[1] / this.chunkSize),
		);
	}

	getPositionOnChunk(position: vec3, coord: vec2) {
		// Convert lateral position into the scale of the chunks, with origin at the corner
		const lateralPos = vec2.fromValues(position[0], position[1]);
		vec2.scale(lateralPos, lateralPos, constants.CHUNK_GRID_SCALE ** -1);
		vec2.add(lateralPos, lateralPos, [this.chunkSize / 2, this.chunkSize / 2]);

		// Get the offset for the current: chunk size * chunk coord
		const chunkSizeOffset = vec2.copy(vec2.create(), coord);
		vec2.scale(chunkSizeOffset, chunkSizeOffset, this.chunkSize);

		// Add offset to position
		vec2.add(lateralPos, lateralPos, chunkSizeOffset);

		return lateralPos;
	}

	updateVisibleChunks(position: vec3) {
		// If game is updating do nothing
		if (this.updating) {
			return;
		}

		this.updating = true;

		// convert position into chunk coords
		const [chunkX, chunkY] = this.getChunkCoord(position);

		this.getPositionOnChunk(position, [chunkX, chunkY]);

		const radius = this.chunkRadiusCount;
		const counter = (() => {
			let count = 0;

			return {
				value() {
					return count;
				},
				increment() {
					count++;
				},
			};
		})();
		const chunkAmount = ((radius + 1) * 2 - 1) ** 2;

		const checkCount = () => {
			counter.increment();
			const count = counter.value();
			this.updating = count < chunkAmount;

			if (this.loadProgress < 1) {
				this.loadProgress = count / chunkAmount;
			}
		};

		for (const key of this.chunkMap.keys()) {
			const vec = this.keyToVec(key);
			const xDst = Math.abs(vec[0] - chunkX);
			const yDst = Math.abs(vec[1] - chunkY);

			if (xDst > radius || yDst > radius) {
				this.chunkMap.delete(key);
			}
		}

		for (let xOffset = -radius; xOffset <= radius; xOffset++) {
			for (let yOffset = -radius; yOffset <= radius; yOffset++) {
				const chunkCoord = vec2.fromValues(chunkX + xOffset, chunkY + yOffset);
				const chunkKey = this.vecToKey(chunkCoord);

				if (this.chunkMap.has(chunkKey)) {
					const terrain = this.chunkMap.get(chunkKey) as Terrain;
					const dst = terrain.distance(position);
					terrain.selectLod(dst, this.viewDst);
					checkCount();
				} else {
					const terrain = new Terrain(this.device, chunkCoord, this.seed);
					terrain.makeMesh(6).then((terrain) => {
						this.chunkMap.set(chunkKey, terrain);
						checkCount();
					});
				}
			}
		}
	}

	keyToVec(key: string) {
		const split = key.split(",");
		return vec2.fromValues(
			Number.parseFloat(split[0]),
			Number.parseFloat(split[1]),
		);
	}

	vecToKey(vec: vec2) {
		return `${vec[0]},${vec[1]}`;
	}
}
