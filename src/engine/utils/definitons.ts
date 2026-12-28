import type { mat4 } from "gl-matrix";
import type Terrain from "../model/Terrain";

export enum objectTypes {
	TRIANGLE = 0,
	QUAD = 1,
	CHUNK = 2,
}

export interface RenderData {
	viewTransform: mat4;
	modelTransforms: Float32Array;
	objectCounts: { [obj in objectTypes]: number };
	terrainChunkMap: Map<string, Terrain>;
}

export enum pipelineTypes {
	SKY = 0,
	TERRAIN = 1,
	WATER = 2,
}

export enum materialTypes {
	TEXTURE_SINGLE = 0,
	TEXTURE_ARRAY = 1,
}

export type Mip = {
	data: Uint8Array;
	width: number;
	height: number;
};
