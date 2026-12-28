// import Noise from "noise-ts";
// import { perlinNoise2dFactory } from "squeaker";
import makeRandom from "@tstelzer/zufall";
import constants from "../utils/constants";

export default class NoiseMap {
	map: Float32Array;
	mapHeight: number;
	mapWidth: number;

	constructor(
		mapWidth: number,
		mapHeight: number,
		scalePossiblyZero: number,
		seed?: string,
	) {
		this.mapWidth = mapWidth;
		this.mapHeight = mapHeight;

		const seedString = seed ?? Math.random().toString();
		const random = makeRandom(seedString);

		// Clamp scale
		let scale = scalePossiblyZero;
		if (scale <= 0) scale = 0.0001;

		this.map = new Float32Array(mapHeight * mapWidth);

		let i = 0;

		for (let y = 0; y < mapHeight; y++) {
			for (let x = 0; x < mapWidth; x++) {
				let amplitude = 1;
				let frequency = 1;
				let noiseHeight = 0;

				// Octaves
				for (let o = 0; o < constants.TERRAIN_NOISE_OCTAVES; o++) {
					const sampleX = (x / scale) * frequency;
					const sampleY = (y / scale) * frequency;

					// add to noisemap
					const perlinValue = this.noiseFunction(
						random.noise2D(sampleX, sampleY),
					);
					noiseHeight += perlinValue * amplitude;

					amplitude *= constants.TERRAIN_NOISE_PERSISTENCE;
					frequency *= constants.TERRAIN_NOISE_LACUNARITY;
				}

				this.map[i] = noiseHeight + constants.TERRAIN_HEIGHT_OFFSET;
				i++;
			}
		}

		// this.debugLog();
	}

	noiseFunction(value: number) {
		return (
			(value * constants.TERRAIN_NOISE_FUN_MULTI) **
			constants.TERRAIN_NOISE_FUN_EXP
		);
	}

	debugLog() {
		let i = 0;
		for (let row = 0; row < this.mapHeight - 1; row++) {
			let debugStr = "";
			for (let col = 0; col < this.mapWidth - 1; col++) {
				debugStr += `${Math.round(this.map[i] * 100)}\t`;
				i++;
			}
			console.log(debugStr);
		}
	}
}
