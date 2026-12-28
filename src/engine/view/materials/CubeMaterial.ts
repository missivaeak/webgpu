import NoTextureError from "../../errors/NoTextureError";

export default class CubeMapMaterial {
	texture: GPUTexture | null = null;
	view: GPUTextureView | null = null;
	sampler: GPUSampler | null = null;

	async initialize(
		device: GPUDevice,
		urls: string[],
		format: GPUTextureFormat,
	) {
		const imageData: ImageBitmap[] = new Array(6);

		for (let i = 0; i < 6; i++) {
			const response = await fetch(urls[i]);
			const blob = await response.blob();
			imageData[i] = await createImageBitmap(blob, {
				imageOrientation: "from-image",
			});
		}

		await this.loadImageBitmaps(device, imageData, format);

		if (!this.texture) throw new NoTextureError();

		this.view = this.texture.createView({
			format: format,
			dimension: "cube",
			aspect: "all",
			baseMipLevel: 0,
			mipLevelCount: 1,
			baseArrayLayer: 0,
			arrayLayerCount: imageData.length,
		});

		this.sampler = device.createSampler({
			addressModeU: "repeat",
			addressModeV: "repeat",
			magFilter: "linear",
			minFilter: "nearest",
			mipmapFilter: "nearest",
			maxAnisotropy: 1,
		});
	}

	async loadImageBitmaps(
		device: GPUDevice,
		imageData: ImageBitmap[],
		format: GPUTextureFormat,
	) {
		this.texture = device.createTexture({
			dimension: "2d",
			size: {
				width: imageData[0].width,
				height: imageData[0].height,
				depthOrArrayLayers: imageData.length,
			},
			format: format,
			usage:
				GPUTextureUsage.TEXTURE_BINDING |
				GPUTextureUsage.COPY_DST |
				GPUTextureUsage.RENDER_ATTACHMENT,
		});

		for (let i = 0; i < imageData.length; i++) {
			device.queue.copyExternalImageToTexture(
				{ source: imageData[i] },
				{ texture: this.texture, origin: [0, 0, i] },
				[imageData[i].width, imageData[i].height],
			);
		}
	}
}
