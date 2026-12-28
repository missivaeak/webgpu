import type { vec2, vec3 } from "gl-matrix";
import NoDeviceError from "../../errors/NoDeviceError";
// import ReadNoiseError from "../../errors/ReadNoiseError";
// import ReadVerticesError from "../../errors/ReadVerticesError";
import WorkerManager from "../../model/workers/WorkerManager";
import constants from "../../utils/constants";

export default class TerrainMesh {
	device: GPUDevice | null = null;
	buffer: GPUBuffer | null = null;
	points: vec3[][] = [];
	pointNormals: vec3[][] = [];
	triangleVertices: Float32Array | null = null;
	vertexCount = 0;
	valuesPerVertex = 8;
	gridScale = 1;

	// LoD-adjusted values
	lod: 0 | 1 | 2 | 3 | 4 | 5 | 6 = 0;
	lodI = constants.CHUNK_LODS[this.lod];
	lodSize = 241;

	static bufferLayout: GPUVertexBufferLayout = {
		arrayStride: 32,
		attributes: [
			{
				shaderLocation: 0,
				format: "float32x3",
				offset: 0,
			},
			{
				shaderLocation: 1,
				format: "float32x2",
				offset: 12,
			},
			{
				shaderLocation: 2,
				format: "float32x3",
				offset: 20,
			},
		],
	};

	async initialize(
		device: GPUDevice,
		size: number,
		gridScale: number,
		lod: 0 | 1 | 2 | 3 | 4 | 5 | 6,
		offset: vec2,
	) {
		this.device = device;
		this.gridScale = gridScale;
		this.lod = lod;
		this.lodI = constants.CHUNK_LODS[this.lod];
		this.lodSize = (size - 1) / this.lodI + 1;

		const noise = await WorkerManager.noiseWorkerWork(offset);

		// await this.readNoise(noise, size, gridScale);
		// if (!this.points) throw new ReadNoiseError();

		// this.calculateNormals(size);
		// if (!this.pointNormals) throw new ReadNoiseError("normals");

		// this.readVertices(size);
		// if (!this.triangleVertices) throw new ReadVerticesError();

		const data = await WorkerManager.terrainMeshWorkerWork(noise, lod);

		this.triangleVertices = data.triangles;
		this.points = data.points;

		// Data is pos(xyz) texture(uv) normal(xyz), hence divide by 8
		this.vertexCount = this.triangleVertices.length / this.valuesPerVertex;

		this.buffer = device.createBuffer({
			size: this.triangleVertices.byteLength,
			usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			mappedAtCreation: true,
		});

		new Float32Array(this.buffer.getMappedRange()).set(this.triangleVertices);
		this.buffer.unmap();
	}

	// async readNoise(noise: Float32Array, size: number, gridScale: number) {
	// 	const topLeftX = (size - 1) / -2;
	// 	const topLeftY = (size - 1) / -2;

	// 	this.points = [];

	// 	// Add data to vertices array with values [x, y, z]
	// 	// i is for the current point in the noise map
	// 	let i = 0;

	// 	// x and y are for the terrain plane positions
	// 	for (let x = 0; x < size; x++) {
	// 		this.points[x] = [];
	// 		this.pointNormals[x] = [];

	// 		for (let y = 0; y < size; y++) {
	// 			// Create data
	// 			const vertex = vec3.fromValues(
	// 				(topLeftX + x) * gridScale,
	// 				(topLeftY + y) * gridScale,
	// 				noise[i],
	// 			);

	// 			this.points[x][y] = vertex;
	// 			this.pointNormals[x][y] = vec3.fromValues(0.0, 0.0, 1.0);

	// 			i++;
	// 		}
	// 	}
	// }

	// calculateNormals(size: number) {
	// 	if (!this.points) throw new ReadNoiseError("positions");

	// 	this.pointNormals = [];

	// 	// Create all vector normals
	// 	for (let x = 0; x < size; x++) {
	// 		this.pointNormals[x] = [];
	// 		for (let y = 0; y < size; y++) {
	// 			this.pointNormals[x][y] = vec3.fromValues(1.0, 1.0, 1.0);
	// 		}
	// 	}

	// 	// x and y are for the terrain plane positions
	// 	for (let x = 0; x < size - 1; x++) {
	// 		for (let y = 0; y < size - 1; y++) {
	// 			// Determine all four points for this square
	// 			const tLeft = this.points[x][y];
	// 			const tRight = this.points[x + 1][y];
	// 			const bLeft = this.points[x][y + 1];
	// 			const bRight = this.points[x + 1][y + 1];

	// 			// Determine all four points for this square
	// 			const tLeftN = this.pointNormals[x][y];
	// 			const tRightN = this.pointNormals[x + 1][y];
	// 			const bLeftN = this.pointNormals[x][y + 1];
	// 			const bRightN = this.pointNormals[x + 1][y + 1];

	// 			// Intansiate necessary vec3s
	// 			const topEdge = vec3.create();
	// 			const rightEdge = vec3.create();
	// 			const bottomEdge = vec3.create();
	// 			const leftEdge = vec3.create();
	// 			const tRightSurfaceN = vec3.create();
	// 			const bLeftSurfaceN = vec3.create();

	// 			// Get the surface normal of top right triangle
	// 			vec3.subtract(topEdge, tLeft, tRight);
	// 			vec3.subtract(rightEdge, bRight, tRight);
	// 			vec3.cross(tRightSurfaceN, rightEdge, topEdge);

	// 			// Add to pointNormals tRight, bRight and tLeft and normalize
	// 			vec3.normalize(tRightN, vec3.add(tRightN, tRightN, tRightSurfaceN));
	// 			vec3.normalize(bRightN, vec3.add(bRightN, bRightN, tRightSurfaceN));
	// 			vec3.normalize(tLeftN, vec3.add(tLeftN, tLeftN, tRightSurfaceN));

	// 			// Get surface normal of bottom left triangle
	// 			vec3.subtract(leftEdge, tLeft, bLeft);
	// 			vec3.subtract(bottomEdge, bRight, bLeft);
	// 			vec3.cross(bLeftSurfaceN, leftEdge, bottomEdge);

	// 			// Add to pointNormals bLeft, tLeft, bRight and normalize
	// 			vec3.normalize(bLeftN, vec3.add(bLeftN, bLeftN, bLeftSurfaceN));
	// 			vec3.normalize(bRightN, vec3.add(bRightN, bRightN, bLeftSurfaceN));
	// 			vec3.normalize(tLeftN, vec3.add(tLeftN, tLeftN, bLeftSurfaceN));
	// 		}
	// 	}
	// }

	// readVertices(size: number) {
	// 	if (!this.points) throw new ReadNoiseError("positions");
	// 	if (!this.pointNormals) throw new ReadNoiseError("normals");

	// 	let i = 0;
	// 	let j = 0;

	// 	this.triangleVertices = new Float32Array(
	// 		this.lodSize * this.lodSize * 6 * this.valuesPerVertex * 3,
	// 	);

	// 	for (let x = 0; x < size - 1; x += this.lodI) {
	// 		for (let y = 0; y < size - 1; y += this.lodI) {
	// 			// shape is xyz uv nxnynz
	// 			const tLeft = [
	// 				...this.points[x][y],
	// 				0.0,
	// 				0.0,
	// 				...this.pointNormals[x][y],
	// 			];
	// 			const tRight = [
	// 				...this.points[x + this.lodI][y],
	// 				1.0,
	// 				0.0,
	// 				...this.pointNormals[x + this.lodI][y],
	// 			];
	// 			const bLeft = [
	// 				...this.points[x][y + this.lodI],
	// 				0.0,
	// 				1.0,
	// 				...this.pointNormals[x][y + this.lodI],
	// 			];
	// 			const bRight = [
	// 				...this.points[x + this.lodI][y + this.lodI],
	// 				1.0,
	// 				1.0,
	// 				...this.pointNormals[x + this.lodI][y + this.lodI],
	// 			];

	// 			this.triangleVertices.set(
	// 				[...tLeft, ...bRight, ...tRight, ...tLeft, ...bLeft, ...bRight],
	// 				j * 6 * this.valuesPerVertex * 3,
	// 			);

	// 			j++;
	// 			i += this.lodI;
	// 		}
	// 	}
	// }

	updateTerrain(lod: 0 | 1 | 2 | 3 | 4 | 5 | 6, coord: vec2) {
		if (!this.device) throw new NoDeviceError();

		if (this.lod !== lod) {
			this.initialize(
				this.device,
				constants.CHUNK_SIZE,
				this.gridScale,
				lod,
				coord,
			);
		}

		this.lod = lod;
	}
}
