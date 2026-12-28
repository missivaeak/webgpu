import { mat4, vec3 } from "gl-matrix";
import NoModelError from "../../errors/NoModelError";
import { deg2Rad } from "../../utils/helpers";

export default class Triangle {
	position: vec3;
	eulers: vec3;
	model: mat4;

	constructor(position: vec3, theta: number) {
		this.position = position;
		this.eulers = vec3.create();
		this.eulers[2] = theta;
		this.model = mat4.create();
	}

	update() {
		this.model = mat4.create();
		mat4.translate(this.model, this.model, this.position);
		mat4.rotateZ(this.model, this.model, deg2Rad(this.eulers[2]));
	}

	spinByDegrees(degrees: number) {
		this.eulers[2] += degrees;
		this.eulers[2] %= 360;

		this.model = mat4.create();
		mat4.rotateZ(this.model, this.model, deg2Rad(this.eulers[2]));
	}

	getModel(): mat4 {
		if (!this.model) throw new NoModelError();

		return this.model;
	}
}
