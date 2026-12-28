const skyShader = `
  @group(0) @binding(0) var<uniform> camera: Camera;
  @group(0) @binding(1) var skySampler: sampler;
  @group(0) @binding(2) var skyTexture: texture_cube<f32>;

  struct Camera {
    forwards: vec3f,
    right: vec3f,
    up: vec3f,
  };

  struct VertexOutput {
    @builtin(position) Position: vec4f,
    @location(0) direction: vec3f
  };

  var<private> positions: array<vec2f, 6> = array<vec2f, 6>(
    vec2f( 1.0,  1.0),
    vec2f( 1.0, -1.0),
    vec2f(-1.0, -1.0),
    vec2f( 1.0,  1.0),
    vec2f(-1.0, -1.0),
    vec2f(-1.0,  1.0)
  );

  @vertex
  fn sky_vertex_main(@builtin(vertex_index) id: u32) -> VertexOutput {
    var output: VertexOutput;
    var position = positions[id];

    output.Position = vec4f(position, 1.0, 1.0);
    output.direction = normalize(camera.forwards + position.x * camera.right + position.y * camera.up);

    return output;
  }

  @fragment
  fn sky_fragment_main(@location(0) direction: vec3f) -> @location(0) vec4f {
    let rotationMatrix = mat3x3<f32>(
          vec3<f32>(1.0, 0.0, 0.0),
          vec3<f32>(0.0, 0.0, -1.0),
          vec3<f32>(0.0, 1.0, 0.0)
      );

    return textureSample(skyTexture, skySampler, rotationMatrix * direction);
  }
`

export default skyShader;
