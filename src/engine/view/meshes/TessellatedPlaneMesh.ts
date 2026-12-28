import { vec3 } from "gl-matrix";
import ReadVerticesError from "../../errors/ReadVerticesError";
import constants from "../../utils/constants";

export default class TessellatedPlaneMesh {
  device: GPUDevice | null = null;
  buffer: GPUBuffer | null = null;
  points: vec3[][] = [];
  triangleVertices: Float32Array | null = null;
  vertexCount = 0;
  valuesPerVertex = 5;

  static bufferLayout: GPUVertexBufferLayout | null = {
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

  initialize(device: GPUDevice, width: number, depth: number) {
    this.device = device;
    this.makePoints(width, depth);
    if (!this.points) throw new ReadVerticesError("make grid");

    this.makeTriangles(width, depth);
    if (!this.triangleVertices) throw new ReadVerticesError("make triangles");

    this.vertexCount = this.triangleVertices.length / this.valuesPerVertex;

    this.buffer = device.createBuffer({
      size: this.triangleVertices.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      mappedAtCreation: true,
    });

    new Float32Array(this.buffer.getMappedRange()).set(this.triangleVertices);
    this.buffer.unmap();
  }

  makePoints(width: number, depth: number) {
    const topLeftX = (width - 1) / -2;
    const topLeftY = (depth - 1) / -2;

    this.points = [];

    // Add data to vertices array with values [x, y, z]
    // i is for the current point in the noise map
    let i = 0;

    // x and y are for the terrain plane positions
    for (let x = 0; x < width; x++) {
      this.points[x] = [];

      for (let y = 0; y < depth; y++) {
        // Create data
        const vertex = vec3.fromValues(
          (topLeftX + x) * constants.CHUNK_GRID_SCALE,
          (topLeftY + y) * constants.CHUNK_GRID_SCALE,
          0,
        );

        this.points[x][y] = vertex;

        i++;
      }
    }
  }

  makeTriangles(width: number, depth: number) {
    if (!this.points) throw new ReadVerticesError("make points");

    let i = 0;

    this.triangleVertices = new Float32Array(
      width * depth * 6 * this.valuesPerVertex * 3,
    );

    for (let x = 0; x < width - 1; x++) {
      for (let y = 0; y < depth - 1; y++) {
        // shape is xyz uv nxnynz
        const tLeft = [...this.points[x][y], 0.0, 0.0];
        const tRight = [...this.points[x + 1][y], 1.0, 0.0];
        const bLeft = [...this.points[x][y + 1], 0.0, 1.0];
        const bRight = [...this.points[x + 1][y + 1], 1.0, 1.0];

        this.triangleVertices.set(
          [...tLeft, ...bRight, ...tRight, ...tLeft, ...bLeft, ...bRight],
          i * 6 * this.valuesPerVertex * 3,
        );

        i++;
      }
    }
  }
}
