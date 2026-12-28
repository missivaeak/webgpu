const uiShader = `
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

  @vertex
  fn ui_vertex_main(
    @builtin(instance_index) id: u32,
    @location(0) vertexPos: vec3f,
    @location(1) vertexUV: vec2f
  ) -> Fragment {
    let modelMatrix = objects.model[id];
    let projMatrix = mat4x4f(
      1.6974939107894897, 0.0, 0.0, 0.0,
      0.0, 2.4142136573791504, 0.0, 0.0,
      0.0, 0.0, -0.1, -1.0,
      0.0, 0.0, 0.0,1.0);

    var output: Fragment;
    output.Position = projMatrix * modelMatrix * vec4(vertexPos, 1.0);
    output.UV = vertexUV;
    output.Normal = vec4f(vertexPos, 1.0);
    output.WPos = modelMatrix * vec4f(vertexPos, 1.0);

    return output;
  }

  @fragment
  fn ui_fragment_main(
    @location(0) UV: vec2f,
    @location(1) Normal: vec4f,
    @location(2) WPos: vec4f
  ) -> @location(0) vec4f {
    // Normalise interpolated normals
    let normal = normalize(Normal);
    let glossFactor = textureSample(myGlossMap, mySampler, UV, 1).x;;

    // Diffuse light
    let lambert = saturate(dot(normal, uniformUBO.lightVec));
    let diffuseLight = uniformUBO.lightCol.xyz * vec3f(lambert);

    // Specular light
    let V = normalize(uniformUBO.cameraPos - WPos);
    let H = normalize(uniformUBO.lightVec + V);
    var specularFactor = saturate(dot(H, normal)) * f32(lambert > 0.0);
    let specularExponent = exp2(glossFactor * 5.0) + 1.0;
    specularFactor = pow(specularFactor, specularExponent) * glossFactor;
    let specularLight = uniformUBO.lightCol.xyz * vec3f(specularFactor);

    var texelColor = textureSample(myTexture, mySampler, UV, 0);
    texelColor = (vec4f(diffuseLight, 1.0) * texelColor) + vec4f(specularLight, 1.0);

    return texelColor;
  }
`

export default uiShader;
