import { mat4, vec4 } from "gl-matrix";

import NoBufferError from "../errors/NoBufferError";
import NoContextError from "../errors/NoContextError";
import NoDepthStencilAttachmentError from "../errors/NoDepthStencilAttachmentError";
import NoDeviceError from "../errors/NoDeviceError";
import NoFactoryError from "../errors/NoFactoryError";
import NoFormatError from "../errors/NoFormatError";
import NoMaterialError from "../errors/NoMaterialError";
import NoPipelineError from "../errors/NoPipelineError";

import constants from "../utils/constants";
import {
	type RenderData,
	materialTypes,
	// objectTypes,
	pipelineTypes,
} from "../utils/definitons";

import type Camera from "../model/Camera";

import type CubeMaterial from "./materials/CubeMaterial";
import type MipMaterial from "./materials/MipMaterial";

// import type IcoSphereMesh from "./meshes/IcoSphereMesh";
// import type ObjMesh from "./meshes/ObjMesh";
// import type QuadMesh from "./meshes/QuadMesh";
// import type TriangleMesh from "./meshes/TriangleMesh";
import type TerrainMesh from "./meshes/TerrainMesh";
import type TessellatedPlaneMesh from "./meshes/TessellatedPlaneMesh";

import AssetFactory from "./factories/AssetFactory";
import PipelineFactory from "./factories/PipelineFactory";

export default class Renderer {
	/* HTML */
	canvas: HTMLCanvasElement;
	startTimestamp: number;
	renderTimestamp: number;
	msPerFrame: number;
	seed: string;

	/* Device */
	adapter: GPUAdapter | null = null;
	device: GPUDevice | null = null;
	context: GPUCanvasContext | null = null;
	format: GPUTextureFormat | null = null;

	/* Factories */
	pipelineFactory: PipelineFactory | null = null;
	assetFactory: AssetFactory | null = null;

	/* Pipeline */
	uniformBuffer: GPUBuffer | null = null;
	pipelines: { [pipeline in pipelineTypes]: GPURenderPipeline | null };
	frameGroupLayouts: {
		[pipeline in pipelineTypes]: GPUBindGroupLayout | null;
	};
	materialGroupLayouts: {
		[material in materialTypes]: GPUBindGroupLayout | null;
	};
	frameBindGroups: { [pipeline in pipelineTypes]: GPUBindGroup | null };

	/* Depth stencil */
	depthStencilAttachment: GPURenderPassDepthStencilAttachment | null = null;

	/* Assets */
	terrainMesh: TerrainMesh | null = null;
	waterMesh: TessellatedPlaneMesh | null = null;

	triangleMaterial: MipMaterial | null = null;
	quadMaterial: MipMaterial | null = null;
	skyMaterial: CubeMaterial | null = null;
	terrainMaterial: MipMaterial | null = null;
	waterMaterial: MipMaterial | null = null;
	stickMaterial: MipMaterial | null = null;

	objectBuffer: GPUBuffer | null = null;
	parameterBuffer: GPUBuffer | null = null;
	waterParameterBuffer: GPUBuffer | null = null;

	constructor(canvas: HTMLCanvasElement, seed: string) {
		this.canvas = canvas;
		this.context = canvas.getContext("webgpu");
		this.startTimestamp = Date.now();
		this.renderTimestamp = Date.now();
		this.msPerFrame = 1;
		this.seed = seed;

		// Initialize all object depending on their pipeline types
		this.pipelines = {
			[pipelineTypes.SKY]: null,
			[pipelineTypes.TERRAIN]: null,
			[pipelineTypes.WATER]: null,
		};
		this.frameBindGroups = {
			[pipelineTypes.SKY]: null,
			[pipelineTypes.TERRAIN]: null,
			[pipelineTypes.WATER]: null,
		};
		this.frameGroupLayouts = {
			[pipelineTypes.SKY]: null,
			[pipelineTypes.TERRAIN]: null,
			[pipelineTypes.WATER]: null,
		};
		this.materialGroupLayouts = {
			[materialTypes.TEXTURE_SINGLE]: null,
			[materialTypes.TEXTURE_ARRAY]: null,
		};
	}

	async initialize() {
		await this.setupDevice();

		this.makeFactories();
		if (!this.pipelineFactory) throw new NoFactoryError("pipeline factory");
		if (!this.assetFactory) throw new NoFactoryError("asset factory");

		this.pipelineFactory.makeBindGroupLayouts();
		await this.assetFactory.makeAssets();
		this.pipelineFactory.makePipelines();
		this.pipelineFactory.makeBindGroups();
	}

	async setupDevice() {
		this.adapter = await navigator.gpu?.requestAdapter();
		this.device = (await this.adapter?.requestDevice()) ?? null;
		// this.format = navigator.gpu?.getPreferredCanvasFormat();
		this.format = "rgba8unorm";

		if (!this.context) throw new NoContextError();
		if (!this.device) throw new NoDeviceError();
		if (!this.format) throw new NoFormatError();

		this.context.configure({
			device: this.device,
			format: this.format,
			alphaMode: "premultiplied",
		});
	}

	destroy() {
		this.device?.destroy();
	}

	makeFactories() {
		if (!this.device) throw new NoDeviceError();
		if (!this.format) throw new NoFormatError();

		this.pipelineFactory = new PipelineFactory(this.device, this.format, this);
		this.assetFactory = new AssetFactory(this.device, this.format, this);
	}

	prepareScene(renderables: RenderData, camera: Camera) {
		if (!this.device) throw new NoDeviceError();
		if (!this.uniformBuffer) throw new NoBufferError("uniform buffer");
		if (!this.objectBuffer) throw new NoBufferError("object buffer");
		if (!this.parameterBuffer) throw new NoBufferError("parameter buffer");
		if (!this.waterParameterBuffer)
			throw new NoBufferError("water parameter buffer");

		// Transformations

		// Object buffer
		this.device.queue.writeBuffer(
			this.objectBuffer,
			0,
			renderables.modelTransforms,
			0,
			renderables.modelTransforms.length,
		);

		/** Uniform buffer */
		// View matrix
		this.device.queue.writeBuffer(
			this.uniformBuffer,
			0,
			renderables.viewTransform as unknown as ArrayBuffer,
		);

		// Projection matrix
		const projection = mat4.create();
		mat4.perspective(
			projection,
			Math.PI / 4,
			constants.RESOLUTION_WIDTH / constants.RESOLUTION_HEIGHT,
			0.1, // Near clipping plane
			Number.POSITIVE_INFINITY, // Far clipping plane
		);
		this.device.queue.writeBuffer(
			this.uniformBuffer,
			64,
			projection as unknown as ArrayBuffer,
		);

		// Time
		const time = (Date.now() - this.startTimestamp) / 1000;
		this.msPerFrame = Date.now() - this.renderTimestamp;
		this.renderTimestamp = Date.now();
		const times = new Float32Array([
			time / 20,
			time,
			time * 2,
			this.msPerFrame,
		]);
		this.device.queue.writeBuffer(this.uniformBuffer, 128, times, 0, 4);

		// Light and camera data
		const lightVector = vec4.fromValues(...constants.LIGHT_VECTOR);
		vec4.normalize(lightVector, lightVector);
		const lightColor = vec4.fromValues(...constants.LIGHT_COLOR);
		const cameraPos = vec4.fromValues(
			camera.position[0],
			camera.position[1],
			camera.position[2],
			1.0,
		);

		this.device.queue.writeBuffer(
			this.uniformBuffer,
			144,
			new Float32Array([...lightVector, ...lightColor, ...cameraPos]),
		);

		// Parameter buffer for skybox
		const dy = Math.tan(Math.PI / 8);
		const dx = dy * (constants.RESOLUTION_WIDTH / constants.RESOLUTION_HEIGHT);
		this.device.queue.writeBuffer(
			this.parameterBuffer,
			0,
			new Float32Array([
				camera.forwards[0],
				camera.forwards[1],
				camera.forwards[2],
				0.0,
				dx * camera.right[0],
				dx * camera.right[1],
				dx * camera.right[2],
				0.0,
				dy * camera.up[0],
				dy * camera.up[1],
				dy * camera.up[2],
				0.0,
			]),
			0,
			12,
		);

		/**
		 * 	struct WaterData {
		 * 		steep: f32,
		 *   	length: f32,
		 *    opacity: f32,
		 *   	gravity: f32,
		 * 	  dir: vec2f
		 * 	}
		 */
		this.device.queue.writeBuffer(
			this.waterParameterBuffer,
			0,
			new Float32Array([
				constants.WATER_STEEP,
				constants.WATER_WAVELENGTH,
				constants.WATER_OPACITY,
				constants.GRAVITY,
				constants.WATER_DIR[0],
				constants.WATER_DIR[1],
			]),
		);
	}

	async render(renderables: RenderData, camera: Camera) {
		if (!this.device) throw new NoDeviceError();
		if (!this.context) throw new NoContextError();

		// if (!this.pipelines[pipelineTypes.STANDARD])
		// 	throw new NoPipelineError("standard");
		if (!this.pipelines[pipelineTypes.SKY]) throw new NoPipelineError("sky");
		if (!this.pipelines[pipelineTypes.TERRAIN])
			throw new NoPipelineError("terrain");
		if (!this.pipelines[pipelineTypes.WATER])
			throw new NoPipelineError("water");

		if (!this.depthStencilAttachment) throw new NoDepthStencilAttachmentError();
		if (!this.terrainMaterial) throw new NoMaterialError("terrain material");
		if (!this.skyMaterial) throw new NoMaterialError("sky material");
		if (!this.waterMaterial) throw new NoMaterialError("water material");

		this.prepareScene(renderables, camera);

		const commandEncoder = this.device.createCommandEncoder();
		const textureView = this.context.getCurrentTexture().createView();
		const renderpass = commandEncoder.beginRenderPass({
			colorAttachments: [
				{
					view: textureView,
					clearValue: constants.CLEAR_VALUE,
					loadOp: "clear",
					storeOp: "store",
				},
			],
			depthStencilAttachment: this.depthStencilAttachment,
		});

		/** Sky pass */
		// Sky cubemap draw
		renderpass.setPipeline(this.pipelines[pipelineTypes.SKY]);
		renderpass.setBindGroup(0, this.frameBindGroups[pipelineTypes.SKY]);
		renderpass.draw(6, 1, 0, 0);

		let objectsDrawn = 0;

		/** World pass */
		// Terrain chunks
		renderpass.setPipeline(this.pipelines[pipelineTypes.TERRAIN]);
		renderpass.setBindGroup(0, this.frameBindGroups[pipelineTypes.TERRAIN]);
		renderpass.setBindGroup(1, this.terrainMaterial.bindGroup);

		for (const [_, terrain] of renderables.terrainChunkMap) {
			if (terrain.terrainMesh) {
				renderpass.setVertexBuffer(0, terrain.terrainMesh.buffer);
				renderpass.draw(terrain.terrainMesh.vertexCount, 1, 0, objectsDrawn);
				objectsDrawn++;
			}
		}

		/** Water pass */
		// Water
		renderpass.setPipeline(this.pipelines[pipelineTypes.WATER]);
		renderpass.setBindGroup(0, this.frameBindGroups[pipelineTypes.WATER]);
		renderpass.setBindGroup(1, this.waterMaterial.bindGroup);

		for (const [_, terrain] of renderables.terrainChunkMap) {
			renderpass.setVertexBuffer(0, terrain.waterMesh.buffer);
			renderpass.draw(terrain.waterMesh.vertexCount, 1, 0, objectsDrawn);
			objectsDrawn++;
		}

		renderpass.end();

		this.device.queue.submit([commandEncoder.finish()]);
	}
}
