import { mat3, type vec2, vec3 } from "gl-matrix";
import constants from "../utils/constants";
import type Camera from "./Camera";

// import OutOfBoundsError from "../errors/OutOfBoundsError";
import type World from "./World";

export default class Player {
	camera: Camera;
	falling: boolean;
	gravityAffected: boolean;
	velocity: vec3;
	accLocal: vec3;
	accWorld: vec3;
	accMagnitude: number;
	decelMagnitude: number;
	maxSpeed: number;
	lastGoodPos: vec3;
	forwards: vec3;
	right: vec3;
	up: vec3;
	world: World | null = null;

	constructor(camera: Camera) {
		this.camera = camera;
		this.falling = true;
		this.gravityAffected = true;
		this.velocity = vec3.fromValues(0, 0, 0);
		this.accLocal = vec3.fromValues(0, 0, 0);
		this.accWorld = vec3.fromValues(0, 0, 0);
		this.accMagnitude = constants.BASE_ACCELERATION;
		this.decelMagnitude = constants.BASE_DECELERATION;
		this.maxSpeed = 20;
		this.lastGoodPos = camera.position;
		this.forwards = vec3.fromValues(1, 0, 0);
		this.right = vec3.fromValues(0, 1, 0);
		this.up = vec3.fromValues(0, 0, 1);

		this.updateDirection();
	}

	addWorld(world: World) {
		this.world = world;
	}

	updateDirection() {
		vec3.copy(this.forwards, this.camera.forwards);
		this.forwards[2] = 0;
		vec3.normalize(this.forwards, this.forwards);
		vec3.cross(this.right, this.forwards, this.up);
	}

	applyMovement(msThisFrame: number) {
		// Time factor to give the speed unit/second
		const timeFactor = msThisFrame / 1000;

		this.jumpCheck();
		this.adjustAccLocal();

		this.addVelocity(timeFactor);
		this.limitVelocity();
		this.updatePosition(timeFactor);

		if (this.gravityAffected && this.world) {
			const coord = this.world.getChunkCoord(this.camera.position);
			const posOnChunk = this.world.getPositionOnChunk(
				this.camera.position,
				coord,
			);
			const chunkKey = this.world.vecToKey(coord);
			const chunk = this.world.chunkMap.get(chunkKey);

			if (chunk) {
				const terrainMap = chunk.terrainMesh.points;
				this.limitPosition(terrainMap, posOnChunk);
				this.lastGoodPos = this.camera.position;
			}
		}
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

	localToWorld(localVec: vec3) {
		return vec3.transformMat3(
			vec3.create(),
			localVec,
			this.getRotationMatrix(),
		);
	}

	worldToLocal(worldVec: vec3) {
		const worldToLocal = mat3.transpose(
			mat3.create(),
			this.getRotationMatrix(),
		);

		return vec3.transformMat3(vec3.create(), worldVec, worldToLocal);
	}

	interpolateHeight(
		cellHeights: [[number, number], [number, number]],
		cellPosition: vec3,
	) {
		// Get first two diagonal points
		const heightA = cellHeights[0][0];
		const ptA = vec3.fromValues(0, 0, 0);
		const heightB = cellHeights[1][1];
		const ptB = vec3.fromValues(1, 1, 0);

		// Third point is the closest of the remaining two
		const distTopRight = vec3.dist(cellPosition, [1, 0, 0]);
		const distBotLeft = vec3.dist(cellPosition, [0, 1, 0]);
		const heightC =
			distBotLeft < distTopRight ? cellHeights[0][1] : cellHeights[1][0];
		const ptC = vec3.fromValues(
			distBotLeft < distTopRight ? 0 : 1,
			distBotLeft < distTopRight ? 1 : 0,
			0,
		);

		// Get vectors from the cellPosition to the vertices of the triangle
		const vecA = vec3.sub(vec3.create(), ptA, cellPosition);
		const vecB = vec3.sub(vec3.create(), ptB, cellPosition);
		const vecC = vec3.sub(vec3.create(), ptC, cellPosition);

		// Get relatives areas
		const area = vec3.length(
			vec3.cross(
				vec3.create(),
				vec3.sub(vec3.create(), ptA, ptB),
				vec3.sub(vec3.create(), ptA, ptC),
			),
		);
		const areaA = vec3.length(vec3.cross(vec3.create(), vecB, vecC)) / area;
		const areaB = vec3.length(vec3.cross(vec3.create(), vecC, vecA)) / area;
		const areaC = vec3.length(vec3.cross(vec3.create(), vecA, vecB)) / area;

		// Interpolate using areas
		const height = heightA * areaA + heightB * areaB + heightC * areaC;

		return height;
	}

	decelLocalVec(index: number, timeFactor: number) {
		const velLocal = this.getLocalVelocity();
		const decelMag = this.decelMagnitude * timeFactor;

		if (velLocal[index] > decelMag) {
			velLocal[index] -= decelMag;
		} else {
			velLocal[index] = 0;
		}

		this.velocity = this.localToWorld(velLocal);
		// console.log(velLocal[index]);
	}

	getLocalVelocity() {
		return this.worldToLocal(this.velocity);
	}

	jumpCheck() {
		if (this.accLocal[2] > 0 && !this.falling && this.gravityAffected) {
			this.velocity[2] += 20;
			this.falling = true;
		}
	}

	adjustAccLocal() {
		// Construct acceleration vector with a fixed Y rotation
		const accFixed = vec3.fromValues(this.accLocal[0], this.accLocal[1], 0);

		// Magnitudes
		const magLocal = vec3.len(this.accLocal);
		const magFixed = vec3.len(accFixed);

		// Do nothing if standing still
		if (magFixed === 0 || magLocal === 0) return;

		// Adjust magnitude to original
		const magFactor = magLocal / magFixed;
		vec3.scale(accFixed, accFixed, magFactor);
	}

	addVelocity(timeFactor: number) {
		// World and local acceleration
		const resultantAcc = vec3.create();
		vec3.add(resultantAcc, resultantAcc, this.accWorld);
		vec3.add(resultantAcc, resultantAcc, this.localToWorld(this.accLocal));

		// Add gravity
		vec3.add(resultantAcc, resultantAcc, [
			0,
			0,
			+this.gravityAffected * constants.GRAVITY * -1,
		]);

		// Decelerate in directions the player is not running in
		if (this.accLocal[0] === 0) this.decelLocalVec(0, timeFactor);
		if (this.accLocal[1] === 0) this.decelLocalVec(1, timeFactor);

		// If not affected by gravity player also decelerates in Z direction
		if (!this.gravityAffected && this.accLocal[2] === 0) {
			this.decelLocalVec(2, timeFactor);
		}

		// Scale according to frame length
		vec3.scale(resultantAcc, resultantAcc, timeFactor);

		// Update velocity
		vec3.add(this.velocity, this.velocity, resultantAcc);
		// console.log(this.velocity);
	}

	limitVelocity() {
		const speed = vec3.len(this.velocity);

		if (speed > this.maxSpeed) {
			vec3.scale(this.velocity, this.velocity, this.maxSpeed / speed);
		}
	}

	updatePosition(timeFactor: number) {
		const displacement = vec3.copy(vec3.create(), this.velocity);
		vec3.scale(displacement, displacement, timeFactor);
		vec3.add(this.camera.position, this.camera.position, displacement);
	}

	limitPosition(terrainMap: vec3[][], posOnChunk: vec2) {
		// Get the bounds of the current cell
		const xPosUpper = Math.ceil(posOnChunk[0]);
		const xPosLower = Math.floor(posOnChunk[0]);
		const yPosUpper = Math.ceil(posOnChunk[1]);
		const yPosLower = Math.floor(posOnChunk[1]);

		// Limit vertical position
		const cellHeights: [[number, number], [number, number]] = [
			[
				terrainMap[xPosLower][yPosLower][2],
				terrainMap[xPosLower][yPosUpper][2],
			],
			[
				terrainMap[xPosUpper][yPosLower][2],
				terrainMap[xPosUpper][yPosUpper][2],
			],
		];
		const cellPos = vec3.fromValues(
			posOnChunk[0] - xPosLower,
			posOnChunk[1] - yPosLower,
			0,
		);
		const terrainHeight = this.interpolateHeight(cellHeights, cellPos);

		// Do not set position lower than terrain height
		if (this.camera.position[2] < terrainHeight + 1) {
			this.camera.position[2] = terrainHeight + 1;
			this.falling = false;
			this.velocity[2] = 0;
		}
	}
}
