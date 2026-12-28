export default class TriangleMesh {
	buffer: GPUBuffer;
	bufferLayout: GPUVertexBufferLayout;

	constructor(device: GPUDevice) {
		// x y z u v
		const vertices = new Float32Array([
			// xyz uv gloss nxnynz
			-0.5, 0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,

			-0.5, -0.5, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0,

			0.5, -0.5, 0.0, 1.0, 1.0, 0.0, 0.0, 0.0,
		]);

		this.buffer = device.createBuffer({
			size: vertices.byteLength,
			usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
			mappedAtCreation: true,
		});

		new Float32Array(this.buffer.getMappedRange()).set(vertices);
		this.buffer.unmap();

		this.bufferLayout = {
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
	}
}
