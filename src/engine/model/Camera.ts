import { mat3, mat4, vec3 } from "gl-matrix";
import NoViewError from "../errors/NoViewError";
import { deg2Rad } from "../utils/helpers";

export default class Camera {
	position: vec3;
	eulers: vec3;
	view: mat4 | null = null;
	forwards: vec3;
	right: vec3;
	up: vec3;

	constructor(position: vec3, theta: number, phi: number) {
		this.position = position;
		this.eulers = vec3.fromValues(0, phi, theta);
		this.forwards = vec3.create();
		this.right = vec3.create();
		this.up = vec3.create();

		this.update();
	}

	update() {
		this.forwards = [
			Math.cos(deg2Rad(this.eulers[2])) * Math.cos(deg2Rad(this.eulers[1])),
			Math.sin(deg2Rad(this.eulers[2])) * Math.cos(deg2Rad(this.eulers[1])),
			Math.sin(deg2Rad(this.eulers[1])),
		];
		vec3.normalize(this.forwards, this.forwards);

		vec3.cross(this.right, this.forwards, [0, 0, 1]);
		vec3.normalize(this.right, this.right);

		vec3.cross(this.up, this.right, this.forwards);
		vec3.normalize(this.up, this.up);

		const target = vec3.create();
		vec3.add(target, this.position, this.forwards);
		this.view = mat4.create();
		mat4.lookAt(this.view, this.position, target, this.up);
	}

	getView(): mat4 {
		if (!this.view) throw new NoViewError();

		return this.view;
	}

	getRotationMatrix() {
		return mat3.fromValues(
			this.forwards[0],
			this.forwards[1],
			this.forwards[2],
			this.right[0],
			this.right[1],
			this.right[2],
			this.up[0],
			this.up[1],
			this.up[2],
		);
	}
}
