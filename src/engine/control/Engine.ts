import { vec3 } from "gl-matrix";

import DebugWidget from "./DebugWidget";

import NoHTMLElementError from "../errors/NoHTMLElementError";

import constants from "../utils/constants";

import NoDeviceError from "../errors/NoDeviceError";
import Scene from "../model/Scene";
import Renderer from "../view/Renderer";

export default class Engine {
	private running: boolean = false;
	private canvas: HTMLCanvasElement;
	private renderer: Renderer;
	private scene: Scene;
	private seed: string;

	private pressedKeys: Map<string, boolean>;
	private pressedButtons: Map<string, boolean>;


	constructor(canvas: HTMLCanvasElement) {
		this.seed = constants.SEED;
		this.canvas = canvas;
		this.renderer = new Renderer(canvas, this.seed);
		this.scene = new Scene();
		this.pressedKeys = new Map();
		this.pressedButtons = new Map();

		this.setupControls();
		this.renderLoadbar();

		new DebugWidget(this.scene.getPlayer(), this.renderer);
	}

	async initialize() {
		await this.renderer.initialize();

		if (!this.renderer.device) throw new NoDeviceError();
		this.scene.makeWorld(this.renderer.device, this.seed);
	}

	private renderLoadbar() {
		const main = document.getElementById("main-canvas");
		const overlay = document.createElement("div");
		const loadbar = document.createElement("div");
		const progress = document.createElement("div");

		overlay.id = "load-overlay";
		loadbar.id = "load-loadbar";
		progress.id = "load-progress";

		if (!main) throw new NoHTMLElementError("main");
		main.appendChild(overlay);
		overlay.appendChild(loadbar);
		loadbar.appendChild(progress);
	}

	private updateLoadbar() {
		const overlay = document.getElementById("load-overlay");
		const progress = document.getElementById("load-progress");
		const progressFraction = this.scene.world?.loadProgress ?? 0;

		if (progressFraction === 1) {
			overlay?.remove();
			return;
		}

		if (progress) {
			const progressPercent = `${progressFraction * 100}%`;
			progress.style.width = progressPercent;
		}
	}

	private setupControls() {
		// Mouse and keyboard
		this.setupMkb();

		// UI
		this.setupUi();
	}

	private setupMkb() {
		this.canvas.addEventListener("click", this.handlePointerLock);
		document.addEventListener(
			"pointerlockchange",
			this.handlePointerLockChange,
		);
	}

	private setupUi() {
		this.setupUiCamera();
		this.setupUiPlayer();
		this.setupUiJump();
	}

	private setupUiCamera() {
		const up = document.getElementById("ui-up");
		const left = document.getElementById("ui-left");
		const down = document.getElementById("ui-down");
		const right = document.getElementById("ui-right");

		if (!up) throw new NoHTMLElementError("ui-up");
		if (!left) throw new NoHTMLElementError("ui-left");
		if (!down) throw new NoHTMLElementError("ui-down");
		if (!right) throw new NoHTMLElementError("ui-right");

		up.addEventListener("mousedown", this.handleButtonDown("pitchUp"));
		right.addEventListener("mousedown", this.handleButtonDown("yawRight"));
		left.addEventListener("mousedown", this.handleButtonDown("yawLeft"));
		down.addEventListener("mousedown", this.handleButtonDown("pitchDown"));

		window.addEventListener("mouseup", this.handleButtonUp("pitchUp"));
		window.addEventListener("mouseup", this.handleButtonUp("yawRight"));
		window.addEventListener("mouseup", this.handleButtonUp("yawLeft"));
		window.addEventListener("mouseup", this.handleButtonUp("pitchDown"));

		up.addEventListener("touchstart", this.handleButtonDown("pitchUp"), {
			passive: false,
		});
		right.addEventListener("touchstart", this.handleButtonDown("yawRight"), {
			passive: false,
		});
		left.addEventListener("touchstart", this.handleButtonDown("yawLeft"), {
			passive: false,
		});
		down.addEventListener("touchstart", this.handleButtonDown("pitchDown"), {
			passive: false,
		});

		window.addEventListener("touchend", this.handleButtonUp("pitchUp"));
		window.addEventListener("touchend", this.handleButtonUp("yawRight"));
		window.addEventListener("touchend", this.handleButtonUp("yawLeft"));
		window.addEventListener("touchend", this.handleButtonUp("pitchDown"));

		window.addEventListener("touchcancel", this.handleButtonUp("pitchUp"));
		window.addEventListener("touchcancel", this.handleButtonUp("yawRight"));
		window.addEventListener("touchcancel", this.handleButtonUp("yawLeft"));
		window.addEventListener("touchcancel", this.handleButtonUp("pitchDown"));
	}

	private setupUiPlayer() {
		const up = document.getElementById("ui-w");
		const left = document.getElementById("ui-a");
		const down = document.getElementById("ui-s");
		const right = document.getElementById("ui-d");

		if (!up) throw new NoHTMLElementError("ui-up");
		if (!left) throw new NoHTMLElementError("ui-a");
		if (!down) throw new NoHTMLElementError("ui-s");
		if (!right) throw new NoHTMLElementError("ui-d");

		up.addEventListener("mousedown", this.handleButtonDown("forward"));
		right.addEventListener("mousedown", this.handleButtonDown("right"));
		left.addEventListener("mousedown", this.handleButtonDown("left"));
		down.addEventListener("mousedown", this.handleButtonDown("back"));

		window.addEventListener("mouseup", this.handleButtonUp("forward"));
		window.addEventListener("mouseup", this.handleButtonUp("right"));
		window.addEventListener("mouseup", this.handleButtonUp("left"));
		window.addEventListener("mouseup", this.handleButtonUp("back"));

		up.addEventListener("touchstart", this.handleButtonDown("forward"), {
			passive: false,
		});
		right.addEventListener("touchstart", this.handleButtonDown("right"), {
			passive: false,
		});
		left.addEventListener("touchstart", this.handleButtonDown("left"), {
			passive: false,
		});
		down.addEventListener("touchstart", this.handleButtonDown("back"), {
			passive: false,
		});

		window.addEventListener("touchend", this.handleButtonUp("forward"));
		window.addEventListener("touchend", this.handleButtonUp("right"));
		window.addEventListener("touchend", this.handleButtonUp("left"));
		window.addEventListener("touchend", this.handleButtonUp("back"));

		window.addEventListener("touchcancel", this.handleButtonUp("forward"));
		window.addEventListener("touchcancel", this.handleButtonUp("right"));
		window.addEventListener("touchcancel", this.handleButtonUp("left"));
		window.addEventListener("touchcancel", this.handleButtonUp("back"));
	}

	private setupUiJump() {
		const up = document.getElementById("ui-space");
		const down = document.getElementById("ui-c");

		if (!up) throw new NoHTMLElementError("ui-space");
		if (!down) throw new NoHTMLElementError("ui-c");

		up.addEventListener("mousedown", this.handleButtonDown("up"));
		down.addEventListener("mousedown", this.handleButtonDown("down"));

		window.addEventListener("mouseup", this.handleButtonUp("up"));
		window.addEventListener("mouseup", this.handleButtonUp("down"));

		up.addEventListener("touchstart", this.handleButtonDown("up"), {
			passive: false,
		});
		down.addEventListener("touchstart", this.handleButtonDown("down"), {
			passive: false,
		});

		window.addEventListener("touchend", this.handleButtonUp("up"));
		window.addEventListener("touchend", this.handleButtonUp("down"));

		window.addEventListener("touchcancel", this.handleButtonUp("up"));
		window.addEventListener("touchcancel", this.handleButtonUp("down"));
	}

	private handleButtonDown(button: string) {
		return () => {
			this.pressedButtons.set(button, true);
		};
	}

	private handleButtonUp(button: string) {
		return () => {
			this.pressedButtons.delete(button);
		};
	}

	start() {
		this.running = true;
		this.run();
	}

	stop() {
		this.renderer.destroy();
		this.running = false;
	}

	private run = () => {
		// Movement
		const moveForward =
			this.pressedKeys.has(constants.FORWARDS_MOVE_KEY) ||
			this.pressedButtons.has("forward");
		const moveBack =
			this.pressedKeys.has(constants.BACK_MOVE_KEY) ||
			this.pressedButtons.has("back");
		const moveRight =
			this.pressedKeys.has(constants.RIGHT_MOVE_KEY) ||
			this.pressedButtons.has("right");
		const moveLeft =
			this.pressedKeys.has(constants.LEFT_MOVE_KEY) ||
			this.pressedButtons.has("left");
		const moveUp =
			this.pressedKeys.has(constants.UP_MOVE_KEY) ||
			this.pressedButtons.has("up");
		const moveDown =
			this.pressedKeys.has(constants.DOWN_MOVE_KEY) ||
			this.pressedButtons.has("down");
		// vector with values -1, 0 or 1
		const movement = vec3.fromValues(
			+moveForward - +moveBack,
			+moveRight - +moveLeft,
			+moveUp - +moveDown,
		);

		// Rotation
		const ySpinDir =
			+this.pressedButtons.has("pitchUp") -
			+this.pressedButtons.has("pitchDown");
		const xSpinDir =
			+this.pressedButtons.has("yawRight") -
			+this.pressedButtons.has("yawLeft");
		this.scene.spinPlayer(
			(xSpinDir * constants.PLAYER_ANGULAR_VELOCITY) / 20,
			(ySpinDir * constants.PLAYER_ANGULAR_VELOCITY) / 20,
		);

		this.scene.update();
		this.scene.movePlayer(movement, this.renderer);
		this.renderer.render(
			this.scene.getRenderables(),
			this.scene.getPlayer().camera,
		);

		this.updateLoadbar();

		if (this.running) {
			requestAnimationFrame(this.run);
		}
	};

	private handlePointerLock = async () => {
		if (!this.canvas) throw new NoHTMLElementError("canvas");

		await this.canvas.requestPointerLock();

		async function unlock() {
			await document.exitPointerLock();
			document.removeEventListener("click", unlock);
		}

		document.addEventListener("click", unlock);
	};

	private handlePointerLockChange = () => {
		if (!this.canvas) throw new NoHTMLElementError("canvas");

		/* Toggle control event listeners */
		if (document.pointerLockElement) {
			document.addEventListener("keydown", this.handleKeyDown);
			document.addEventListener("keyup", this.handleKeyUp);
			this.canvas.addEventListener("mousemove", this.handleMouseMove);
		} else {
			document.removeEventListener("keydown", this.handleKeyDown);
			document.removeEventListener("keyup", this.handleKeyUp);
			this.canvas.removeEventListener("mousemove", this.handleMouseMove);

			/* Clear all pressed keys to make all movement stop when control is released */
			this.pressedKeys.clear();
		}
	};

	private handleKeyDown = (event: KeyboardEvent) => {
		this.pressedKeys.set(event.code, true);
	};

	private handleKeyUp = (event: KeyboardEvent) => {
		this.pressedKeys.delete(event.code);
	};

	private handleMouseMove = (event: MouseEvent) => {
		this.scene.spinPlayer(
			(event.movementX * constants.PLAYER_ANGULAR_VELOCITY) / 100,
			(-event.movementY * constants.PLAYER_ANGULAR_VELOCITY) / 100,
		);
	};
}
