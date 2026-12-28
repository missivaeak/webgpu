import { type vec2, vec3 } from "gl-matrix";
import constants from "../utils/constants";
import TerrainMesh from "../view/meshes/TerrainMesh";
import TessellatedPlaneMesh from "../view/meshes/TessellatedPlaneMesh";
import Chunk from "./objects/Chunk";
import TessellatedPlane from "./objects/TessellatedPlane";

export default class Terrain {
	device: GPUDevice;
	seed: string;
	lod: 0 | 1 | 2 | 3 | 4 | 5 | 6;
	coord: vec2;
	chunkSize: number;
	chunk: Chunk;
	terrainMesh: TerrainMesh;
	water: TessellatedPlane;
	waterMesh: TessellatedPlaneMesh;

	constructor(device: GPUDevice, coord: vec2, seed: string) {
		this.chunkSize = constants.CHUNK_SIZE - 1;
		this.chunk = new Chunk(
			[
				-coord[0] * this.chunkSize * constants.CHUNK_GRID_SCALE,
				-coord[1] * this.chunkSize * constants.CHUNK_GRID_SCALE,
				0,
			],
			[1, 1, 1],
		);
		this.chunk.update();
		this.coord = coord;
		this.device = device;
		this.seed = seed;
		this.terrainMesh = new TerrainMesh();
		this.lod = 6;
		this.water = new TessellatedPlane(
			[
				-coord[0] * this.chunkSize * constants.CHUNK_GRID_SCALE,
				-coord[1] * this.chunkSize * constants.CHUNK_GRID_SCALE,
				0,
			],
			[1, 1, 1],
		);
		this.waterMesh = new TessellatedPlaneMesh();
	}

	async makeMesh(lod: 0 | 1 | 2 | 3 | 4 | 5 | 6) {
		await this.terrainMesh.initialize(
			this.device,
			constants.CHUNK_SIZE,
			constants.CHUNK_GRID_SCALE,
			lod,
			this.coord,
		);
		this.lod = lod;

		this.waterMesh.initialize(
			this.device,
			constants.CHUNK_SIZE,
			constants.CHUNK_SIZE,
		);

		return this;
	}

	distance(viewPos: vec3) {
		return vec3.distance(viewPos, this.chunk.position);
	}

	selectLod(distance: number, maxDst: number) {
		let lod: 0 | 1 | 2 | 3 | 4 | 5 | 6;
		const fraction = distance / maxDst;

		switch (true) {
			case fraction < 0.4:
				lod = 0;
				break;
			case fraction < 0.6:
				lod = 2;
				break;
			default:
				lod = 6;
				break;
		}

		this.terrainMesh.updateTerrain(lod, this.coord);
	}
}
