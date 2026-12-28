import NoBindGroupLayoutError from "../../errors/NoBindGroupLayoutError";

import type Renderer from "../Renderer";

import constants from "../../utils/constants";
import { materialTypes } from "../../utils/definitons";

import CubeMaterial from "../materials/CubeMaterial";
import MipMaterial from "../materials/MipMaterial";

export default class AssetFactory {
	device: GPUDevice;
	format: GPUTextureFormat;
	renderer: Renderer;

	constructor(device: GPUDevice, format: GPUTextureFormat, renderer: Renderer) {
		this.device = device;
		this.format = format;
		this.renderer = renderer;
	}

	async makeAssets() {
		this.makeBuffers();
		// await this.makeMeshes();
		await this.makeMaterials();
	}

	makeBuffers() {
		/**
		 * 	struct UniformData {
		 * 		view: mat4x4f,
		 *		projection: mat4x4f,
		 *		time: vec4f,
		 *		lightVec: vec4f,
		 *		lightCol: vec4f,
		 *		cameraPos: vec4f
		 *	};
		 */
		this.renderer.uniformBuffer = this.device.createBuffer({
			size: 64 + 64 + 16 + 16 + 16 + 16,
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
		});

		/**
		 *  struct ObjectData {
		 *    model: array<mat4x4f>
		 *  };
		 */
		this.renderer.objectBuffer = this.device.createBuffer({
			size: 64 * 2048,
			usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
		});

		/**
		 *  struct Camera {
		 *    forwards: vec3f,
		 *    right: vec3f,
		 *    up: vec3f,
		 *  };
		 */
		this.renderer.parameterBuffer = this.device.createBuffer({
			size: 48,
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
		});

		/**
		 * 	struct WaterData {
		 * 		steep: f32,
		 * 		length: f32,
		 * 		opacity: f32,
		 * 		gravity: f32,
		 * 		dir: vec2f
		 * 	}
		 */
		this.renderer.waterParameterBuffer = this.device.createBuffer({
			size: 24,
			usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
		});
	}

	async makeMaterials() {
		if (!this.renderer.materialGroupLayouts[materialTypes.TEXTURE_SINGLE])
			throw new NoBindGroupLayoutError("material group layout single texture");
		if (!this.renderer.materialGroupLayouts[materialTypes.TEXTURE_ARRAY])
			throw new NoBindGroupLayoutError("material group layout array texture");

		// Sky assets
		this.renderer.skyMaterial = new CubeMaterial();
		await this.renderer.skyMaterial.initialize(
			this.device,
			[
				"/img/webgpu/skybox/water/right.jpg", //x+
				"/img/webgpu/skybox/water/left.jpg", //x-
				"/img/webgpu/skybox/water/top.jpg", //y+
				"/img/webgpu/skybox/water/bottom.jpg", //y-
				"/img/webgpu/skybox/water/front.jpg", //z+
				"/img/webgpu/skybox/water/back.jpg", //z-
			],
			this.format,
		);

		// Terrain assets
		this.renderer.terrainMaterial = new MipMaterial();
		await this.renderer.terrainMaterial.initialize(
			this.device,
			360,
			360,
			this.format,
			this.renderer.materialGroupLayouts[materialTypes.TEXTURE_ARRAY],
			[
				"/img/webgpu/tiles/yellow.png",
				"/img/webgpu/tiles/green.png",
				"/img/webgpu/tiles/grey.png",
				"/img/webgpu/tiles/white.png",
				"/img/webgpu/tiles/brown.png",
			],
			[constants.TERRAIN_GLOSS],
		);

		// Water assets
		this.renderer.waterMaterial = new MipMaterial();
		await this.renderer.waterMaterial.initialize(
			this.device,
			360,
			360,
			this.format,
			this.renderer.materialGroupLayouts[materialTypes.TEXTURE_SINGLE],
			["/img/webgpu/tiles/blue.png"],
			[constants.WATER_GLOSS],
		);
	}
}
