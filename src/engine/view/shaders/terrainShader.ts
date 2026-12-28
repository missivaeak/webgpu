const terrainShader = `
  @binding(0) @group(0) var<uniform> uniformUBO: UniformUBO;
  @binding(1) @group(0) var<storage, read> objects: ObjectData;

  @binding(0) @group(1) var mySampler: sampler;
  @binding(1) @group(1) var myTexture: texture_2d_array<f32>;
  @binding(2) @group(1) var myGlossMap: texture_2d_array<f32>;
  @binding(3) @group(1) var myNormalMap: texture_2d_array<f32>;
  @binding(4) @group(1) var myHeightMap: texture_2d_array<f32>;

  struct UniformUBO {
    view: mat4x4f,
    projection: mat4x4f,
    time: vec4f,
    lightVec: vec4f,
    lightCol: vec4f,
    cameraPos: vec4f
  };

  struct ObjectData {
    model: array<mat4x4f>
  };

  struct Fragment {
    @builtin(position) Position: vec4f,
    @location(0) UV: vec2f,
    @location(1) Normal: vec4f,
    @location(2) WPos: vec4f,
  };

  fn irrBorder(x: f32, y: f32) -> f32 {
    return (
      sin(x*8.0) + sin(y*5.0) +
      cos(y*8.0) + cos(x*5.0)
    ) / 10.0;
  }

  @vertex
  fn terrain_vertex_main(
    @builtin(instance_index) id: u32,
    @location(0) vertexPos: vec3f,
    @location(1) vertexUV: vec2f,
    @location(2) vertexNormal: vec3f,
  ) -> Fragment {
    let modelMatrix = objects.model[id];
    var output: Fragment;
    output.Position = uniformUBO.projection * uniformUBO.view * modelMatrix * vec4f(vertexPos, 1.0);
    output.UV = vertexUV;
    output.Normal = vec4f(vertexNormal, 1.0);
    output.WPos = modelMatrix * vec4f(vertexPos, 1.0);

    return output;
  }

  @fragment
  fn terrain_fragment_main(
    @location(0) UV: vec2f,
    @location(1) Normal: vec4f,
    @location(2) WPos: vec4f
  ) -> @location(0) vec4f {
    // Determine texture index
    var textureIndex = 2;
    let borderZ = irrBorder(WPos.x, WPos.y);

    // With regards to terrain height
    if WPos.z > borderZ + 12.0 {
      textureIndex = 3;
    } else if WPos.z > borderZ + 3.0 {
      textureIndex = 2;
    } else if WPos.z > 0.1 {
      textureIndex = 1;
    } else if WPos.z > borderZ - 3.0 {
      textureIndex = 0;
    }
    
    // With regards to terrain slope
    let normal = normalize(Normal);
    let slope = 1.0 - dot(vec3f(0.0, 0.0, 1.0), normal.xyz);
    if (slope > 0.65 + (borderZ / 80.0) ) {
      textureIndex = 2;
    }

    // Determine glossiness
    let gloss = textureSample(myGlossMap, mySampler, UV, 1).x;

    // Diffuse light
    let lambert = saturate(dot(normal, uniformUBO.lightVec));
    let diffuseLight = uniformUBO.lightCol.xyz * vec3f(lambert);

    // Specular light
    let V = normalize(uniformUBO.cameraPos - WPos);
    let H = normalize(uniformUBO.lightVec + V);
    var specularFactor = saturate(dot(H, normal)) * f32(lambert > 0.0);
    let specularExponent = exp2(gloss * 5.0) + 1.0;
    specularFactor = pow(specularFactor, specularExponent) * gloss;
    let specularLight = uniformUBO.lightCol.xyz * vec3f(specularFactor);


    var texelColor = textureSample(myTexture, mySampler, UV, textureIndex);
    texelColor = (vec4f(diffuseLight, 1.0) * texelColor) + vec4f(specularLight, 1.0);

    // Terrain farther away is a bit more grey
    let distance = distance(WPos, uniformUBO.cameraPos);
    let distanceFactor = 1.0 - saturate(100.0 / distance);
    texelColor = mix(texelColor, vec4f(0.4, 0.4, 0.4, 1.0), distanceFactor);

    return texelColor;
  }
  `;

export default terrainShader;
