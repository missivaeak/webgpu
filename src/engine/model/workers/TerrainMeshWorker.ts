import { vec3 } from "gl-matrix";
import constants from "../../utils/constants";

addEventListener("message", main);

function main(event: MessageEvent) {
	const noise: Float32Array = event.data.noise;
	const lod: 0 | 1 | 2 | 3 | 4 | 5 | 6 = event.data.lod;

	const { points, pointNormals } = readNoise(
		noise,
		constants.CHUNK_SIZE,
		constants.CHUNK_GRID_SCALE,
	);
	calculateNormals(points, pointNormals, constants.CHUNK_SIZE);
	const data = {
		triangles: readVertices(points, pointNormals, constants.CHUNK_SIZE, lod),
		points,
	};

	return postMessage(data, { transfer: [data.triangles.buffer] });
}

function readNoise(
	noise: Float32Array,
	size: number,
	gridScale: number,
): { points: vec3[][]; pointNormals: vec3[][] } {
	const topLeftX = (size - 1) / -2;
	const topLeftY = (size - 1) / -2;

	const points: vec3[][] = [];
	const pointNormals: vec3[][] = [];

	// Add data to vertices array with values [x,f3 y, z]
	// i is for the current point in the noise map
	let i = 0;

	// x and y are for the terrain plane positions
	for (let x = 0; x < size + 24; x++) {
		points[x] = [];
		pointNormals[x] = [];

		for (let y = 0; y < size + 24; y++) {
			// Create data
			const vertex = vec3.fromValues(
				(topLeftX + x) * gridScale,
				(topLeftY + y) * gridScale,
				noise[i],
			);

			points[x][y] = vertex;
			pointNormals[x][y] = vec3.fromValues(0.0, 0.0, 1.0);

			i++;
		}
	}

	return {
		points,
		pointNormals,
	};
}

function calculateNormals(
	points: vec3[][],
	pointNormals: vec3[][],
	size: number,
) {
	// x and y are for the terrain plane positions
	for (let x = 0; x < size - 1 + 24; x++) {
		for (let y = 0; y < size - 1 + 24; y++) {
			// Determine all four points for this square
			const tLeft = points[x][y];
			const tRight = points[x + 1][y];
			const bLeft = points[x][y + 1];
			const bRight = points[x + 1][y + 1];

			// Determine all four points for this square
			const tLeftN = pointNormals[x][y];
			const tRightN = pointNormals[x + 1][y];
			const bLeftN = pointNormals[x][y + 1];
			const bRightN = pointNormals[x + 1][y + 1];

			// Intansiate necessary vec3s
			const topEdge = vec3.create();
			const rightEdge = vec3.create();
			const bottomEdge = vec3.create();
			const leftEdge = vec3.create();
			const tRightSurfaceN = vec3.create();
			const bLeftSurfaceN = vec3.create();

			// Get the surface normal of top right triangle
			vec3.subtract(topEdge, tLeft, tRight);
			vec3.subtract(rightEdge, bRight, tRight);
			vec3.cross(tRightSurfaceN, rightEdge, topEdge);

			// Add to pointNormals tRight, bRight and tLeft and normalize
			vec3.normalize(tRightN, vec3.add(tRightN, tRightN, tRightSurfaceN));
			vec3.normalize(bRightN, vec3.add(bRightN, bRightN, tRightSurfaceN));
			vec3.normalize(tLeftN, vec3.add(tLeftN, tLeftN, tRightSurfaceN));

			// Get surface normal of bottom left triangle
			vec3.subtract(leftEdge, tLeft, bLeft);
			vec3.subtract(bottomEdge, bRight, bLeft);
			vec3.cross(bLeftSurfaceN, leftEdge, bottomEdge);

			// Add to pointNormals bLeft, tLeft, bRight and normalize
			vec3.normalize(bLeftN, vec3.add(bLeftN, bLeftN, bLeftSurfaceN));
			vec3.normalize(bRightN, vec3.add(bRightN, bRightN, bLeftSurfaceN));
			vec3.normalize(tLeftN, vec3.add(tLeftN, tLeftN, bLeftSurfaceN));
		}
	}
}

function readVertices(
	points: vec3[][],
	pointNormals: vec3[][],
	size: number,
	lod: 0 | 1 | 2 | 3 | 4 | 5 | 6,
) {
	const lodI = constants.CHUNK_LODS[lod];
	const lodSize = (size - 1) / lodI + 1;
	const valuesPerVertex = 8;
	let i = 0;
	let j = 0;

	const triangleVertices = new Float32Array(
		lodSize * lodSize * 6 * valuesPerVertex * 3,
	);

	for (let x = 12; x < size - 1 + 12; x += lodI) {
		for (let y = 12; y < size - 1 + 12; y += lodI) {
			// shape is xyz uv nxnynz
			const tLeft = [...points[x][y], 0.0, 0.0, ...pointNormals[x][y]];
			const tRight = [
				...points[x + lodI][y],
				1.0,
				0.0,
				...pointNormals[x + lodI][y],
			];
			const bLeft = [
				...points[x][y + lodI],
				0.0,
				1.0,
				...pointNormals[x][y + lodI],
			];
			const bRight = [
				...points[x + lodI][y + lodI],
				1.0,
				1.0,
				...pointNormals[x + lodI][y + lodI],
			];

			triangleVertices.set(
				[...tLeft, ...bRight, ...tRight, ...tLeft, ...bLeft, ...bRight],
				j * 6 * valuesPerVertex * 3,
			);

			j++;
			i += lodI;
		}
	}
	return triangleVertices;
}
