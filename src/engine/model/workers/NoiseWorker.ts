import { zufall as makeRandom } from "@tstelzer/zufall";
import { vec2 } from "gl-matrix";
import constants from "../../utils/constants";

addEventListener("message", main);

function main(event: MessageEvent) {
	const buffer: Float32Array = new Float32Array(
		(constants.CHUNK_SIZE + 24) * (constants.CHUNK_SIZE + 24),
	);
	const offset: vec2 = event.data;

	noiseMap(
		buffer,
		constants.CHUNK_SIZE,
		constants.TERRAIN_NOISE_SCALE,
		constants.SEED,
		offset,
	);

	return postMessage(buffer, { transfer: [buffer.buffer] });
}

function noiseMap(
	map: Float32Array,
	size: number,
	scalePossiblyZero: number,
	seed: string,
	offset: vec2,
) {
	const seedString = seed ?? Math.random().toString();
	const random = makeRandom(seedString);

	// For some reason i need to swap x and y and signs
	const xOffset = -offset[1] * (size - 1);
	const yOffset = -offset[0] * (size - 1);

	// Clamp scale
	let scale = scalePossiblyZero;
	if (scale <= 0) scale = 0.0001;

	let i = 0;

	for (let y = 0; y < size + 24; y++) {
		for (let x = 0; x < size + 24; x++) {
			let amplitude = 1;
			let frequency = 1;
			let noiseHeight = 0;

			// Octaves
			for (let o = 0; o < constants.TERRAIN_NOISE_OCTAVES; o++) {
				const sampleX = ((x + xOffset) / scale) * frequency;
				const sampleY = ((y + yOffset) / scale) * frequency;

				// add to height
				const perlinValue = noiseFunction(random.noise2D(sampleX, sampleY));
				noiseHeight += perlinValue * amplitude;

				amplitude *= constants.TERRAIN_NOISE_PERSISTENCE;
				frequency *= constants.TERRAIN_NOISE_LACUNARITY;
			}

			map[i] = noiseHeight + constants.TERRAIN_HEIGHT_OFFSET;
			i++;
		}
	}

	return map;
}

function noiseFunction(value: number) {
	return (
		(value * constants.TERRAIN_NOISE_FUN_MULTI) **
		constants.TERRAIN_NOISE_FUN_EXP
	);
}
