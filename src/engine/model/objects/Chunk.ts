import { mat4, vec3 } from "gl-matrix";
import NoModelError from "../../errors/NoModelError";
import { deg2Rad } from "../../utils/helpers";

export default class Chunk {
	position: vec3;
	eulers: vec3;
	model: mat4;
	scale: vec3;

	constructor(position: vec3, scale: vec3) {
		this.position = position;
		this.eulers = vec3.create();
		this.scale = vec3.fromValues(scale[0], scale[1], scale[2]);
		this.model = mat4.create();
		this.update();
	}

	update() {
		this.model = mat4.create();
		mat4.translate(this.model, this.model, this.position);
		mat4.rotateX(this.model, this.model, deg2Rad(this.eulers[0]));
		mat4.rotateY(this.model, this.model, deg2Rad(this.eulers[1]));
		mat4.rotateZ(this.model, this.model, deg2Rad(this.eulers[2]));
		mat4.scale(this.model, this.model, this.scale);
	}

	spinByDegrees(degrees: number) {
		this.eulers[2] += degrees;
		this.eulers[2] %= 360;

		mat4.rotateZ(this.model, this.model, deg2Rad(this.eulers[2]));
	}

	getModel(): mat4 {
		if (!this.model) throw new NoModelError();

		return this.model;
	}
}
