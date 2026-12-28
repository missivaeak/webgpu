const waterShader = `
  const TAU = 6.283185;

  @binding(0) @group(0) var<uniform> uniformUBO: UniformData;
  @binding(1) @group(0) var<storage, read> objects: ObjectData;
  @binding(2) @group(0) var<uniform> waterUBO: WaterData;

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
    @location(2) WPos: vec4f,
  };

  struct WaterData {
    steep: f32,
    length: f32,
    opacity: f32,
    gravity: f32,
    dir: vec2f
  }

  // Function for an irregular border
  fn irrBorder(x: f32, y: f32) -> f32 {
    let pi = radians(180.0);

    return (
      sin(x*8.0) + sin(y*5.0) +
      cos(y*8.0) + cos(x*5.0)
    ) / 10.0;
  }

  // Generates positions in gerstner waves
  // Modifies tangent and binormals in place
  fn gerstnerWave(
    dir: vec2f,
    steep: f32,
    length: f32,
    point: vec2f,
    tangent: ptr<function, vec3f>,
    binormal: ptr<function, vec3f>
  ) -> vec3f {
    var k: f32 = TAU / length;
    var c: f32 = sqrt(waterUBO.gravity / k);
    var d: vec2f = normalize(dir);
    var f: f32 = k * (dot(d, point.xy) - c * uniformUBO.time.y);
    var a: f32 = steep / k;
    
    //p.x += d.x * (a * cos(f));
    //p.y = a * sin(f);
    //p.z += d.y * (a * cos(f));

    *tangent += vec3f(
      -d.x * d.x * (steep * sin(f)),
      -d.x * d.y * (steep * sin(f)),
      d.x * (steep * cos(f)),
    );
    *binormal += vec3f(
      -d.x * d.y * (steep * sin(f)),
      -d.y * d.y * (steep * sin(f)),
      d.y * (steep * cos(f)),
    );

    return vec3f(
      d.x * (a * cos(f)),
      d.y * (a * cos(f)),
      a * sin(f),
    );
  }

  // Takes existing wave data and outputs adjusted values
  fn newWave(waterData: WaterData, angleOffset: f32, steepnessFactor: f32, lengthFactor: f32) -> vec4f {
    return vec4f(
      waterUBO.dir.x * cos(angleOffset) - waterUBO.dir.y * sin(angleOffset),
      waterUBO.dir.x * sin(angleOffset) + waterUBO.dir.y * cos(angleOffset),
      waterData.steep * steepnessFactor,
      waterData.length * lengthFactor
    );
  }

  @vertex
  fn water_vertex_main(
    @builtin(instance_index) id: u32,
    @location(0) vertexPos: vec3f,
    @location(1) vertexUV: vec2f,
  ) -> Fragment {
    // Get the correct model matrix
    let modelMatrix = objects.model[id];

    // Gerstner waves
    var vPos = vertexPos.xyz;
    var wPos = modelMatrix * vec4f(vertexPos, 1.0);
    var tangent = vec3f(1.0, 0.0, 0.0);
    var binormal = vec3f(0.0, 1.0, 0.0);
    vPos += gerstnerWave(waterUBO.dir, waterUBO.steep, waterUBO.length, wPos.xy, &tangent, &binormal);

    // Additional waves
    var secWave = newWave(waterUBO, 10.0, 0.4, 3.0);
    vPos += gerstnerWave(secWave.xy, secWave.z, secWave.w, wPos.xy, &tangent, &binormal);
    var thirdWave = newWave(waterUBO, 45.0, 0.1, 5.0);
    vPos += gerstnerWave(thirdWave.xy, thirdWave.z, thirdWave.w, wPos.xy, &tangent, &binormal);
    var fourthWave = newWave(waterUBO, -25.0, 0.2, 0.5);
    vPos += gerstnerWave(fourthWave.xy, fourthWave.z, fourthWave.w, wPos.xy, &tangent, &binormal);
    var fifthWave = newWave(waterUBO, -35.0, 1.0, 2.0);
    vPos += gerstnerWave(fifthWave.xy, fifthWave.z, fifthWave.w, wPos.xy, &tangent, &binormal);

    // Fragment output
    var output: Fragment;
    output.UV = vertexUV;
    output.WPos = wPos;
    output.Normal = vec4f(normalize(cross(tangent, binormal)), 1.0);
    output.Position = uniformUBO.projection * uniformUBO.view * modelMatrix * vec4f(vPos, 1.0);
    return output;
  }

  @fragment
  fn water_fragment_main(
    @location(0) UV: vec2f,
    @location(1) Normal: vec4f,
    @location(2) WPos: vec4f,
  ) -> @location(0) vec4f {
    // Normalise normal
    var normal = normalize(Normal);

    // Determine glossiness
    let gloss = textureSample(myGlossMap, mySampler, UV).x;

    // Diffuse light
    var lambert = saturate(dot(normal, uniformUBO.lightVec));
    var diffuseLight = uniformUBO.lightCol.xyz * vec3f(lambert);

    // Specular light
    var V = normalize(uniformUBO.cameraPos - WPos);
    var H = normalize(uniformUBO.lightVec + V);
    var specularFactor = saturate(dot(H, normal)) * f32(lambert > 0.0);
    var specularExponent = exp2(gloss * 5.0) + 1.0;
    specularFactor = pow(specularFactor, specularExponent) * gloss;
    var specularLight = uniformUBO.lightCol.xyz * vec3f(specularFactor);

    // Sample texture
    var texelColor = textureSample(myTexture, mySampler, WPos.xy);

    // Add transparency
    texelColor = texelColor * waterUBO.opacity;

    // Add lighting
    // texelColor = (vec4f(diffuseLight, 1.0) * texelColor) + vec4f(specularLight, 1.0);
    texelColor = vec4f(diffuseLight * texelColor.xyz + specularLight, waterUBO.opacity);

    return texelColor;
  }
`

export default waterShader;
