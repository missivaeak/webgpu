import { mat4, vec3 } from "gl-matrix";
import NoModelError from "../../errors/NoModelError";

export default class Quad {
	position: vec3;
	scale: vec3;
	eulers: vec3;
	model: mat4;

	constructor(position: vec3, scale: vec3) {
		this.position = position;
		this.eulers = vec3.create();
		this.scale = vec3.fromValues(scale[0], scale[1], scale[2]);
		this.model = mat4.create();
	}

	update() {
		this.model = mat4.create();
		mat4.translate(this.model, this.model, this.position);
		mat4.scale(this.model, this.model, this.scale);
	}

	getModel(): mat4 {
		if (!this.model) throw new NoModelError();

		return this.model;
	}
}
