import type { vec2, vec3 } from "gl-matrix";
import ReadFileError from "../../errors/ReadFileError";

export default class ObjMesh {
	buffer: GPUBuffer | null = null;
	bufferLayout: GPUVertexBufferLayout | null = null;
	v: vec3[] = [];
	vt: vec2[] = [];
	vn: vec3[] = [];
	vertices: Float32Array | null = null;
	vertexCount = 0;

	async initialize(device: GPUDevice, url: string) {
		await this.readFile(url);

		if (!this.vertices) throw new ReadFileError();

		// Because we have xyzuv, 5 values per vertex
		this.vertexCount = this.vertices.length / 5;

		this.buffer = device.createBuffer({
			size: this.vertices.byteLength,
			usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			mappedAtCreation: true,
		});

		new Float32Array(this.buffer.getMappedRange()).set(this.vertices);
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

	async readFile(url: string) {
		const result: number[] = [];
		const response = await fetch(url);
		const blob = await response.blob();
		const fileContents = await blob.text();
		const lines = fileContents.split("\n");

		for (const line of lines) {
			switch (line.substring(0, 2)) {
				case "v ":
					this.readVertexLine(line);
					break;
				case "vt":
					this.readTexCoordLine(line);
					break;
				case "vn":
					this.readNormalLine(line);
					break;
				case "f ":
					this.readFaceLine(line, result);
					break;
			}
		}

		this.vertices = new Float32Array(result);
	}

	readVertexLine(line: string) {
		// ["v", "x", "y", "z"]
		const components = line.split(" ");
		const vertex: vec3 = [
			Number.parseFloat(components[1]),
			Number.parseFloat(components[2]),
			Number.parseFloat(components[3]),
		];

		this.v.push(vertex);
	}

	readTexCoordLine(line: string) {
		// ["vt", "u", "v"]
		const components = line.split(" ");
		const texCoord: vec2 = [
			Number.parseFloat(components[1]),
			Number.parseFloat(components[2]),
		];

		this.vt.push(texCoord);
	}

	readNormalLine(line: string) {
		// ["vn", "nx", "ny", "nz"]
		const components = line.split(" ");
		const normal: vec3 = [
			Number.parseFloat(components[1]),
			Number.parseFloat(components[2]),
			Number.parseFloat(components[3]),
		];

		this.vn.push(normal);
	}

	readFaceLine(line: string, result: number[]) {
		// Make sure there's not a final newline
		line.replace("\n", "");

		// ["f", "v1", "v2", ...]
		const vertexDescriptions = line.split(" ");
		const triangleCount = vertexDescriptions.length - 3;

		for (let i = 0; i < triangleCount; i++) {
			this.readCorner(vertexDescriptions[1], result);
			this.readCorner(vertexDescriptions[2 + i], result);
			this.readCorner(vertexDescriptions[3 + i], result);
		}
	}

	readCorner(vertexDescription: string, result: number[]) {
		const v_vt_vn = vertexDescription.split("/");
		const v = this.v[Number.parseInt(v_vt_vn[0]) - 1];
		const vt = this.vt[Number.parseInt(v_vt_vn[1]) - 1];
		// const vn = this.vt[Number.parseInt(v_vt_vn[2]) - 1];

		result.push(...v, ...vt);
	}
}
