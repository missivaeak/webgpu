const shader = `
  @binding(0) @group(0) var<uniform> uniformUBO: UniformData;
  @binding(1) @group(0) var<storage, read> objects: ObjectData;

  @binding(0) @group(1) var mySampler: sampler;
  @binding(1) @group(1) var myTexture: texture_2d<f32>;
  @binding(2) @group(1) var myGlossMap: texture_2d<f32>;
  @binding(3) @group(1) var myNormalMap: texture_2d<f32>;
  @binding(4) @group(1) var myHeightMap: texture_2d<f32>;

  struct UniformData {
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
    @location(2) WPos: vec4f
  };

  @vertex
  fn standard_vertex_main(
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
  fn standard_fragment_main(
    @location(0) UV: vec2f,
    @location(1) Normal: vec4f,
    @location(2) WPos: vec4f,
  ) -> @location(0) vec4f {
    // Normalise interpolated normals
    var normal = normalize(Normal);
    var glossFactor = 0.01;

    // Diffuse light
    var lambert = saturate(dot(normal, uniformUBO.lightVec.xyzw));
    var diffuseLight = uniformUBO.lightCol.xyz * vec3f(lambert, lambert, lambert);

    // Specular light
    var V = normalize(uniformUBO.cameraPos - WPos);
    var H = normalize(uniformUBO.lightVec + V);
    var specularFactor = saturate(dot(H, normal)) * f32(lambert > 0.0);
    var specularExponent = exp2(glossFactor * 10.0) + 1.0;
    specularFactor = pow(specularFactor, specularExponent) * glossFactor;
    var specularLight = uniformUBO.lightCol.xyz * vec3f(specularFactor, specularFactor, specularFactor);

    return (vec4f(diffuseLight, 1.0) * textureSample(myTexture, mySampler, UV)) + vec4f(specularLight, 1.0);
  }
`

export default shader;
