import { vec3 } from "gl-matrix";
import ReadVerticesError from "../../errors/ReadVerticesError";

export default class IcoSphereMesh {
	device: GPUDevice | null = null;
	buffer: GPUBuffer | null = null;
	bufferLayout: GPUVertexBufferLayout | null = null;
	points: vec3[] = [];
	triangles: number[] = [];
	triangleVertices: Float32Array | null = null;
	vertexCount = 0;
	triangleCount = 0;
	valuesPerVertex = 5;

	initialize(device: GPUDevice, subdivs: number) {
		this.device = device;

		this.makeIcosahedron();
		if (!this.points) throw new ReadVerticesError("make icosahedron");

		this.subdivide(subdivs);

		this.makeTriangles();
		if (!this.triangleVertices) throw new ReadVerticesError("make triangles");

		this.vertexCount = this.triangleVertices.length / this.valuesPerVertex;

		this.buffer = device.createBuffer({
			size: this.triangleVertices.byteLength,
			usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			mappedAtCreation: true,
		});

		new Float32Array(this.buffer.getMappedRange()).set(this.triangleVertices);
		this.buffer.unmap();

		this.bufferLayout = {
			arrayStride: 20,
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
			],
		};
	}

	makeIcosahedron() {
		const phi = (1 + Math.sqrt(5)) * 0.5;
		const one = 1;
		const invPhi = 1 / phi;

		const a = vec3.normalize(vec3.create(), vec3.fromValues(0, invPhi, -one));
		const b = vec3.normalize(vec3.create(), vec3.fromValues(invPhi, one, 0));
		const c = vec3.normalize(vec3.create(), vec3.fromValues(-invPhi, one, 0));
		const d = vec3.normalize(vec3.create(), vec3.fromValues(0, invPhi, one));
		const e = vec3.normalize(vec3.create(), vec3.fromValues(0, -invPhi, one));
		const f = vec3.normalize(vec3.create(), vec3.fromValues(-one, 0, invPhi));
		const g = vec3.normalize(vec3.create(), vec3.fromValues(0, -invPhi, -one));
		const h = vec3.normalize(vec3.create(), vec3.fromValues(one, 0, -invPhi));
		const i = vec3.normalize(vec3.create(), vec3.fromValues(one, 0, invPhi));
		const j = vec3.normalize(vec3.create(), vec3.fromValues(-one, 0, -invPhi));
		const k = vec3.normalize(vec3.create(), vec3.fromValues(invPhi, -one, 0));
		const l = vec3.normalize(vec3.create(), vec3.fromValues(-invPhi, -one, 0));

		this.points.push(a, b, c, d, e, f, g, h, i, j, k, l);

		this.triangles.push(2, 1, 0);
		this.triangles.push(1, 2, 3);
		this.triangles.push(5, 4, 3);
		this.triangles.push(4, 8, 3);
		this.triangles.push(7, 6, 0);
		this.triangles.push(6, 9, 0);
		this.triangles.push(11, 10, 4);
		this.triangles.push(10, 11, 6);
		this.triangles.push(9, 5, 2);
		this.triangles.push(5, 9, 11);
		this.triangles.push(8, 7, 1);
		this.triangles.push(7, 8, 10);
		this.triangles.push(2, 5, 3);
		this.triangles.push(8, 1, 3);
		this.triangles.push(9, 2, 0);
		this.triangles.push(1, 7, 0);
		this.triangles.push(11, 9, 6);
		this.triangles.push(7, 10, 6);
		this.triangles.push(5, 11, 4);
		this.triangles.push(10, 8, 4);
	}

	makeTriangles() {
		if (!this.points) throw new ReadVerticesError("make points");

		this.triangleCount = 0;

		this.triangleVertices = new Float32Array(
			this.triangles.length * this.valuesPerVertex * 3,
		);

		for (let i = 0; i < this.triangles.length; i += 3) {
			this.makeTriangle(i);

			this.triangleCount++;
		}
	}

	makeTriangle(index: number) {
		if (!this.triangleVertices)
			throw new ReadVerticesError("make triangle array");

		const triangles = [
			...this.points[this.triangles[index]],
			0.5,
			1.0,
			...this.points[this.triangles[index + 1]],
			0.0,
			0.0,
			...this.points[this.triangles[index + 2]],
			1.0,
			0.0,
		];
		const offset = this.triangleCount * this.valuesPerVertex * 3;

		this.triangleVertices.set(triangles, offset);
	}

	subdivide(subdivs: number) {
		if (subdivs === 0) {
			return;
		}

		const triangleCache = this.triangles;
		this.triangles = [];

		for (let i = 0; i < triangleCache.length; i += 3) {
			// Get indexes
			const indexA = triangleCache[i];
			const indexB = triangleCache[i + 1];
			const indexC = triangleCache[i + 2];
			const indexD = this.points.length;
			const indexE = indexD + 1;
			const indexF = indexD + 2;

			// Define all points
			const ptA = this.points[indexA];
			const ptB = this.points[indexB];
			const ptC = this.points[indexC];
			const ptD = vec3.create();
			const ptE = vec3.create();
			const ptF = vec3.create();

			// Put new points halfway between existing points
			vec3.add(ptD, ptA, ptB);
			vec3.add(ptE, ptB, ptC);
			vec3.add(ptF, ptC, ptA);
			vec3.scale(ptD, ptD, 0.5);
			vec3.scale(ptE, ptE, 0.5);
			vec3.scale(ptF, ptF, 0.5);

			// Normalise, i.e. make the icosphere spherical
			// vec3.normalize(ptA, ptA);
			// vec3.normalize(ptB, ptB);
			// vec3.normalize(ptC, ptC);
			vec3.normalize(ptD, ptD);
			vec3.normalize(ptE, ptE);
			vec3.normalize(ptF, ptF);

			this.points.push(ptD, ptE, ptF);
			this.triangles.push(indexA, indexD, indexF);
			this.triangles.push(indexB, indexD, indexE);
			this.triangles.push(indexC, indexE, indexF);
			this.triangles.push(indexD, indexE, indexF);
			// this.triangles.push(ptA);
			// this.triangles.push(ptB);
			// this.triangles.push(ptC);
		}

		// this.triangles = triangleCache;

		this.subdivide(subdivs - 1);
	}
}
