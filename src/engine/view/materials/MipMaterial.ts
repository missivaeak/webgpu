import {
	createTextureFromImages,
	createTextureFromSource,
	numMipLevels,
} from "webgpu-utils";

import constants from "../../utils/constants";

import NoBindGroupLayoutError from "../../errors/NoBindGroupLayoutError";
import NoDeviceError from "../../errors/NoDeviceError";
import NoFormatError from "../../errors/NoFormatError";
import NoSamplerError from "../../errors/NoSamplerError";
import NoValueError from "../../errors/NoValueError";
import NoViewError from "../../errors/NoViewError";

export default class MipMaterial {
	// texture: GPUTexture | null = null;
	mapAlbedo: GPUTextureView | null = null;
	mapNormal: GPUTextureView | null = null;
	mapHeight: GPUTextureView | null = null;
	mapGloss: GPUTextureView | null = null;
	sampler: GPUSampler | null = null;
	bindGroup: GPUBindGroup | null = null;
	bindGroupLayout: GPUBindGroupLayout | null = null;

	mapCount: number | null = 1;
	mipCount: number | null = 0;

	format: GPUTextureFormat | null = null;
	device: GPUDevice | null = null;
	width: number | null = null;
	height: number | null = null;

	async initialize(
		device: GPUDevice,
		width: number,
		height: number,
		format: GPUTextureFormat,
		bindGroupLayout: GPUBindGroupLayout,
		urlsAlbedo: string[],
		urlsGloss?: string[] | [number],
		urlsNormal?: string[] | [number, number, number, number],
		urlsHeight?: string[] | [number, number, number, number],
	) {
		this.device = device;
		this.format = format;
		this.width = width;
		this.height = height;
		this.bindGroupLayout = bindGroupLayout;
		this.mipCount = numMipLevels([this.width, this.height]);
		this.mapCount = urlsAlbedo.length;

		this.mapAlbedo = await this.makeMap(urlsAlbedo);
		this.mapGloss = await this.makeGlossMap(urlsGloss);
		this.mapNormal = await this.makeNormalMap(urlsNormal);
		this.mapHeight = await this.makeHeightMap(urlsHeight);

		this.sampler = device.createSampler({
			addressModeU: "repeat",
			addressModeV: "repeat",
			magFilter: "linear",
			minFilter: "nearest",
			mipmapFilter: "nearest",
			maxAnisotropy: 1,
		});

		this.makeBindGroup(urlsAlbedo.toString());
	}

	makeBindGroup(label: string) {
		if (!this.device) throw new NoDeviceError();
		if (!this.bindGroupLayout) throw new NoBindGroupLayoutError();
		if (!this.sampler) throw new NoSamplerError();
		if (!this.mapAlbedo) throw new NoViewError("albedo");
		if (!this.mapGloss) throw new NoViewError("gloss");
		if (!this.mapNormal) throw new NoViewError("normal");
		if (!this.mapHeight) throw new NoViewError("height");

		this.bindGroup = this.device.createBindGroup({
			label: label,
			layout: this.bindGroupLayout,
			entries: [
				{
					binding: 0,
					resource: this.sampler,
				},
				{
					binding: 1,
					resource: this.mapAlbedo,
				},
				{
					binding: 2,
					resource: this.mapGloss,
				},
				{
					binding: 3,
					resource: this.mapNormal,
				},
				{
					binding: 4,
					resource: this.mapHeight,
				},
			],
		});
	}

	async makeGlossMap(urlsGloss?: string[] | [number]) {
		if (urlsGloss && typeof urlsGloss[0] === "string") {
			return await this.makeMap(urlsGloss as string[]);
		}

		if (urlsGloss && typeof urlsGloss[0] === "number") {
			return await this.makeFlatMap([
				urlsGloss[0],
				urlsGloss[0],
				urlsGloss[0],
				urlsGloss[0],
			]);
		}

		return await this.makeFlatMap([
			constants.DEFAULT_GLOSS,
			constants.DEFAULT_GLOSS,
			constants.DEFAULT_GLOSS,
			constants.DEFAULT_GLOSS,
		]);
	}

	async makeNormalMap(urlsGloss?: string[] | [number, number, number, number]) {
		if (urlsGloss && typeof urlsGloss[0] === "string") {
			return await this.makeMap(urlsGloss as string[]);
		}

		if (urlsGloss && typeof urlsGloss[0] === "number") {
			return await this.makeFlatMap(
				urlsGloss as [number, number, number, number],
			);
		}

		return await this.makeFlatMap([0, 0, 1, 1]);
	}

	async makeHeightMap(urlsGloss?: string[] | [number, number, number, number]) {
		if (urlsGloss && typeof urlsGloss[0] === "string") {
			return await this.makeMap(urlsGloss as string[]);
		}

		if (urlsGloss && typeof urlsGloss[0] === "number") {
			return await this.makeFlatMap(
				urlsGloss as [number, number, number, number],
			);
		}

		return await this.makeFlatMap([0, 0, 0, 0]);
	}

	async makeFlatMap(value: [number, number, number, number]) {
		if (!this.device) throw new NoDeviceError();
		if (!this.format) throw new NoFormatError();
		if (!this.width) throw new NoValueError("width");
		if (!this.height) throw new NoValueError("height");
		if (!this.mapCount) throw new NoValueError("map count");
		if (!this.mipCount) throw new NoValueError("mip count");

		const valueUint = value.map((v) => {
			return Math.round(v * 255);
		});

		const texture = createTextureFromSource(this.device, {
			data: valueUint,
			width: 1,
			height: 1,
		});

		return texture.createView({
			format: this.format,
			dimension: this.mapCount === 1 ? "2d" : "2d-array",
			aspect: "all",
			baseMipLevel: 0,
			mipLevelCount: 1,
			baseArrayLayer: 0,
			arrayLayerCount: 1,
		});
	}

	async makeMap(urls: string[]) {
		if (!this.device) throw new NoDeviceError();
		if (!this.format) throw new NoFormatError();
		if (!this.width) throw new NoValueError("width");
		if (!this.height) throw new NoValueError("height");
		if (!this.mipCount) throw new NoValueError("mip count");

		const texture = await createTextureFromImages(this.device, urls, {
			mips: true,
			format: this.format,
		});

		return texture.createView({
			format: this.format,
			dimension: urls.length === 1 ? "2d" : "2d-array",
			aspect: "all",
			baseMipLevel: 0,
			mipLevelCount: this.mipCount,
			baseArrayLayer: 0,
			arrayLayerCount: urls.length,
		});
	}

	async setGloss(gloss: number) {
		this.mapGloss = await this.makeGlossMap([gloss]);
		this.makeBindGroup("debug update");
	}
}
