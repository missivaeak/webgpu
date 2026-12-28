import type { vec2, vec3 } from "gl-matrix";

async function runWorker<T>(worker: Worker, input: unknown, transfer: Transferable[] = []) {
	try {
		return await new Promise<T>((resolve, reject) => {
			worker.onmessage = (event) => resolve(event.data);
			worker.onerror = (event) => reject(event.error ?? new Error(event.message));
			worker.onmessageerror = reject;
			worker.postMessage(input, transfer);
		});
	} finally {
		worker.terminate();
	}
}

export default {
	noiseWorkerWork(offset: vec2) {
		const worker = new Worker(new URL("./NoiseWorker.ts", import.meta.url), {
			type: "module",
		});
		return runWorker<Float32Array>(worker, offset);
	},

	terrainMeshWorkerWork(noise: Float32Array, lod: 0 | 1 | 2 | 3 | 4 | 5 | 6) {
		const worker = new Worker(new URL("./TerrainMeshWorker.ts", import.meta.url), {
			type: "module",
		});
		return runWorker<{ triangles: Float32Array; points: vec3[][] }>(
			worker,
			{ noise, lod },
			[noise.buffer],
		);
	},
};
