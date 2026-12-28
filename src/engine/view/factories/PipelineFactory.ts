import IncompleteMaterialError from "../../errors/IncompleteMaterialError";
import NoBindGroupLayoutError from "../../errors/NoBindGroupLayoutError";
import NoBufferError from "../../errors/NoBufferError";
import NoMaterialError from "../../errors/NoMaterialError";

import constants from "../../utils/constants";
import { materialTypes, pipelineTypes } from "../../utils/definitons";

import type Renderer from "../Renderer";
import TerrainMesh from "../meshes/TerrainMesh";
import TessellatedPlaneMesh from "../meshes/TessellatedPlaneMesh";

import skyShader from "../shaders/skyShader";
import terrainShader from "../shaders/terrainShader";
import waterShader from "../shaders/waterShader";

export default class PipelineFactory {
  device: GPUDevice;
  format: GPUTextureFormat;
  renderer: Renderer;
  depthStencilState: GPUDepthStencilState | null = null;

  constructor(device: GPUDevice, format: GPUTextureFormat, renderer: Renderer) {
    this.device = device;
    this.format = format;
    this.renderer = renderer;
  }

  makeDepthStencil() {
    this.depthStencilState = {
      format: "depth24plus-stencil8",
      depthWriteEnabled: true,
      depthCompare: "less-equal",
    };

    const depthStencilBuffer = this.device.createTexture({
      size: {
        width: constants.RESOLUTION_WIDTH,
        height: constants.RESOLUTION_HEIGHT,
        depthOrArrayLayers: 1,
      },
      format: "depth24plus-stencil8",
      usage: GPUTextureUsage.RENDER_ATTACHMENT,
    });

    const depthStencilView = depthStencilBuffer.createView({
      format: "depth24plus-stencil8",
      dimension: "2d",
      aspect: "all",
    });

    this.renderer.depthStencilAttachment = {
      view: depthStencilView,
      depthClearValue: 1.0,
      depthLoadOp: "clear",
      depthStoreOp: "store",
      stencilLoadOp: "clear",
      stencilStoreOp: "discard",
    };
  }

  makePipelines() {
    if (!this.renderer.frameGroupLayouts[pipelineTypes.SKY])
      throw new NoBindGroupLayoutError("sky frame group layout");
    if (!this.renderer.frameGroupLayouts[pipelineTypes.TERRAIN])
      throw new NoBindGroupLayoutError("terrain frame group layout");
    if (!this.renderer.frameGroupLayouts[pipelineTypes.WATER])
      throw new NoBindGroupLayoutError("water frame group layout");
    if (!this.renderer.materialGroupLayouts[materialTypes.TEXTURE_SINGLE])
      throw new NoBindGroupLayoutError("material group layout single texture");
    if (!this.renderer.materialGroupLayouts[materialTypes.TEXTURE_ARRAY])
      throw new NoBindGroupLayoutError("material group layout array texture");

    /**
     * Sky pipeline
     */
    this.renderer.pipelines[pipelineTypes.SKY] = this.makePipeline(
      "sky",
      skyShader,
      [],
      [this.renderer.frameGroupLayouts[pipelineTypes.SKY]],
    );

    /**
     * Terrain pipeline
     */
    this.renderer.pipelines[pipelineTypes.TERRAIN] = this.makePipeline(
      "terrain",
      terrainShader,
      [TerrainMesh.bufferLayout],
      [
        this.renderer.frameGroupLayouts[pipelineTypes.TERRAIN],
        this.renderer.materialGroupLayouts[materialTypes.TEXTURE_ARRAY],
      ],
    );

    /**
     * Water pipeline
     */
    this.renderer.pipelines[pipelineTypes.WATER] = this.makePipeline(
      "water",
      waterShader,
      [TessellatedPlaneMesh.bufferLayout],
      [
        this.renderer.frameGroupLayouts[pipelineTypes.WATER],
        this.renderer.materialGroupLayouts[materialTypes.TEXTURE_SINGLE],
      ],
      {
        color: {
          operation: "add",
          srcFactor: "one",
          dstFactor: "one-minus-src-alpha",
        },
        alpha: {
          operation: "add",
          srcFactor: "one",
          dstFactor: "one-minus-src-alpha",
        },
      },
    );
  }

  makePipeline(
    label: string,
    shader: string,
    bufferLayout: Array<GPUVertexBufferLayout | null>,
    bindGroupLayouts: Array<GPUBindGroupLayout>,
    blendState?: GPUBlendState,
  ) {
    if (!this.depthStencilState) this.makeDepthStencil();

    return this.device.createRenderPipeline({
      label: label,
      vertex: {
        module: this.device.createShaderModule({
          code: shader,
        }),
        entryPoint: `${label}_vertex_main`,
        buffers: bufferLayout,
      },

      fragment: {
        module: this.device.createShaderModule({
          code: shader,
        }),
        entryPoint: `${label}_fragment_main`,
        targets: [
          {
            format: this.format,
            blend: blendState,
          },
        ],
      },

      primitive: {
        topology: "triangle-list",
      },

      layout: this.device.createPipelineLayout({
        label: label,
        bindGroupLayouts: bindGroupLayouts,
      }),
      depthStencil: this.depthStencilState ? this.depthStencilState : undefined,
    });
  }

  makeBindGroups() {
    if (!this.renderer.uniformBuffer) throw new NoBufferError("uniform buffer");
    if (!this.renderer.objectBuffer) throw new NoBufferError("object buffer");
    if (!this.renderer.parameterBuffer)
      throw new NoBufferError("parameter buffer");
    if (!this.renderer.waterParameterBuffer)
      throw new NoBufferError("water parameter buffer");

    if (!this.renderer.frameGroupLayouts[pipelineTypes.SKY])
      throw new NoBindGroupLayoutError("sky frame group layout");
    if (!this.renderer.frameGroupLayouts[pipelineTypes.TERRAIN])
      throw new NoBindGroupLayoutError("terrain frame group layout");
    if (!this.renderer.frameGroupLayouts[pipelineTypes.WATER])
      throw new NoBindGroupLayoutError("water frame group layout");

    if (!this.renderer.skyMaterial) throw new NoMaterialError("sky material");
    if (!this.renderer.skyMaterial.view)
      throw new IncompleteMaterialError("sky material view");
    if (!this.renderer.skyMaterial.sampler)
      throw new IncompleteMaterialError("sky material sampler");

    this.renderer.frameBindGroups[pipelineTypes.SKY] = this.makeBindGroup(
      "sky",
      this.renderer.frameGroupLayouts[pipelineTypes.SKY],
      [
        {
          buffer: this.renderer.parameterBuffer,
        },
        this.renderer.skyMaterial.sampler,
        this.renderer.skyMaterial.view,
      ],
    );

    this.renderer.frameBindGroups[pipelineTypes.TERRAIN] = this.makeBindGroup(
      "terrain",
      this.renderer.frameGroupLayouts[pipelineTypes.TERRAIN],
      [
        {
          buffer: this.renderer.uniformBuffer,
        },
        {
          buffer: this.renderer.objectBuffer,
        },
      ],
    );

    this.renderer.frameBindGroups[pipelineTypes.WATER] = this.makeBindGroup(
      "water",
      this.renderer.frameGroupLayouts[pipelineTypes.WATER],
      [
        {
          buffer: this.renderer.uniformBuffer,
        },
        {
          buffer: this.renderer.objectBuffer,
        },
        {
          buffer: this.renderer.waterParameterBuffer,
        },
      ],
    );
  }

  makeBindGroup(
    label: string,
    layout: GPUBindGroupLayout,
    resources: GPUBindingResource[],
  ) {
    return this.device.createBindGroup({
      label,
      layout,
      entries: resources.map((resource, index) => {
        return {
          binding: index,
          resource,
        };
      }),
    });
  }

  makeBindGroupLayouts() {
    /** Sky frame bindgroup layout */
    this.renderer.frameGroupLayouts[pipelineTypes.SKY] =
      this.makeSkyGroupLayout();

    /** Terrain bindgroup layout */
    this.renderer.frameGroupLayouts[pipelineTypes.TERRAIN] =
      this.makeTerrainGroupLayout();

    /** Water bindgroup layout */
    this.renderer.frameGroupLayouts[pipelineTypes.WATER] =
      this.makeWaterGroupLayout();

    /** Single texture bindgroup layout */
    this.renderer.materialGroupLayouts[materialTypes.TEXTURE_SINGLE] =
      this.makeTextureGroupLayout("2d");

    /** Texture array bindgroup layout */
    this.renderer.materialGroupLayouts[materialTypes.TEXTURE_ARRAY] =
      this.makeTextureGroupLayout("2d-array");
  }

  makeSkyGroupLayout() {
    return this.device.createBindGroupLayout({
      label: "Sky frame",
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {
            type: "uniform",
          },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: {},
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            viewDimension: "cube",
          },
        },
      ],
    });
  }

  makeTerrainGroupLayout() {
    return this.device.createBindGroupLayout({
      label: "Terrain frame",
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX,
          buffer: {
            type: "read-only-storage",
            hasDynamicOffset: false,
          },
        },
      ],
    });
  }

  makeWaterGroupLayout() {
    return this.device.createBindGroupLayout({
      label: "Water frame",
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX,
          buffer: {
            type: "read-only-storage",
            hasDynamicOffset: false,
          },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: {},
        },
      ],
    });
  }

  makeTextureGroupLayout(viewDimension: "2d" | "2d-array") {
    return this.device.createBindGroupLayout({
      label: "Texture single material",
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: {},
        },
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            viewDimension,
          },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            viewDimension,
          },
        },
        {
          binding: 3,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            viewDimension,
          },
        },
        {
          binding: 4,
          visibility: GPUShaderStage.FRAGMENT,
          texture: {
            viewDimension,
          },
        },
      ],
    });
  }
}
