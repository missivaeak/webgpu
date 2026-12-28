import NoMaterialError from "../errors/NoMaterialError";
import NoMeshError from "../errors/NoMeshError";
import Debugger from "../model/Debugger";
import type Player from "../model/Player";
import constants from "../utils/constants";
import type Renderer from "../view/Renderer";

export default class DebugWidget {
	element: HTMLElement;
	debugger: Debugger;
	player: Player;
	renderer: Renderer;

	constructor(player: Player, renderer: Renderer) {
		this.element = document.createElement("details");
		this.element.id = "debugger";
		// this.element.setAttribute("open", "");
		this.debugger = new Debugger();
		this.player = player;
		this.renderer = renderer;

		// Start recording frame timestamps
		requestAnimationFrame(this.debugger.pushRenderTimestamp);

		// Render elements
		this.render();
	}

	render() {
		const main = document.getElementById("main");
		if (main) main.appendChild(this.element);

		this.renderHeader();
		this.renderFramerateCounter();
		this.renderPositionData();
		this.renderPlayerSettings();
		this.renderGlobalLightingSelector();
		// this.renderTerrainSelector();
		this.renderWaterSelector();
	}

	renderHeader() {
		const header = document.createElement("summary");

		// Title at the top of the debug element
		header.innerHTML = "Debug";

		this.element.appendChild(header);
	}

	renderFramerateCounter() {
		const framerateCounter = document.createElement("span");

		// Update FPS counter interval
		setInterval(() => {
			framerateCounter.innerHTML = `FPS: ${this.debugger.getFramerate()}`;
		}, constants.FPS_UPDATE_INTERVAL);

		this.element.appendChild(framerateCounter);
	}

	renderPositionData() {
		const positionData = document.createElement("span");

		// Update position data
		setInterval(() => {
			const xPos = Math.round(this.player.camera.position[0] * 10) / 10;
			const yPos = Math.round(this.player.camera.position[1] * 10) / 10;
			const zPos = Math.round(this.player.camera.position[2] * 10) / 10;

			positionData.innerHTML = `X: ${xPos} Y: ${yPos} Z: ${zPos}`;
		}, constants.FPS_UPDATE_INTERVAL);

		this.element.appendChild(positionData);
	}

	renderPlayerSettings() {
		// Create elements
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		const flyDiv = document.createElement("div");
		const flyLabel = document.createElement("label");
		const flyInput = document.createElement("input");
		const accelerationLabel = document.createElement("label");
		const accelerationInput = document.createElement("input");
		const decelerationLabel = document.createElement("label");
		const decelerationInput = document.createElement("input");
		const maxSpeedLabel = document.createElement("label");
		const maxSpeedInput = document.createElement("input");
		const angularVelocityLabel = document.createElement("label");
		const angularVelocityInput = document.createElement("input");

		// Set up the summary
		summary.innerText = "Player settings";

		// Update position data
		flyDiv.className = "checkbox-div";
		flyLabel.innerText = "Flying";
		flyInput.type = "checkbox";
		flyInput.checked = !this.player.gravityAffected;
		flyInput.addEventListener("change", () => {
			this.player.gravityAffected = !flyInput.checked;
		});

		// Acceleration selector
		accelerationLabel.innerText = "Acceleration";
		accelerationInput.type = "range";
		accelerationInput.min = "0";
		accelerationInput.max = "100";
		accelerationInput.step = "1";
		accelerationInput.value = this.player.accMagnitude.toString();
		accelerationInput.addEventListener("change", () => {
			this.player.accMagnitude = Number.parseFloat(accelerationInput.value);
		});

		// Deceleration selector
		decelerationLabel.innerText = "Deceleration";
		decelerationInput.type = "range";
		decelerationInput.min = "0";
		decelerationInput.max = "500";
		decelerationInput.step = "1";
		decelerationInput.value = this.player.decelMagnitude.toString();
		decelerationInput.addEventListener("change", () => {
			this.player.decelMagnitude = Number.parseFloat(decelerationInput.value);
		});

		// Max speed
		maxSpeedLabel.innerText = "Max speed";
		maxSpeedInput.type = "range";
		maxSpeedInput.min = "1";
		maxSpeedInput.max = "100";
		maxSpeedInput.step = "1";
		maxSpeedInput.value = this.player.maxSpeed.toString();
		maxSpeedInput.addEventListener("change", () => {
			this.player.maxSpeed = Number.parseFloat(maxSpeedInput.value);
		});

		// Angular velocity selector
		angularVelocityLabel.innerText = "Mouse sensitivity";
		angularVelocityInput.type = "range";
		angularVelocityInput.min = "1";
		angularVelocityInput.max = "30";
		angularVelocityInput.step = "0.1";
		angularVelocityInput.value = constants.PLAYER_ANGULAR_VELOCITY.toString();
		angularVelocityInput.addEventListener("change", () => {
			constants.PLAYER_ANGULAR_VELOCITY = Number.parseFloat(
				angularVelocityInput.value,
			);
		});

		// Attach elements to DOM
		this.element.appendChild(details);
		details.appendChild(summary);
		flyDiv.appendChild(flyInput);
		flyDiv.appendChild(flyLabel);
		details.appendChild(flyDiv);
		details.appendChild(accelerationLabel);
		details.appendChild(accelerationInput);
		details.appendChild(decelerationLabel);
		details.appendChild(decelerationInput);
		details.appendChild(maxSpeedLabel);
		details.appendChild(maxSpeedInput);
		details.appendChild(angularVelocityLabel);
		details.appendChild(angularVelocityInput);
	}

	renderGlobalLightingSelector() {
		// Create elements
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		const xLabel = document.createElement("label");
		const xInput = document.createElement("input");
		const yLabel = document.createElement("label");
		const yInput = document.createElement("input");
		const rLabel = document.createElement("label");
		const rInput = document.createElement("input");
		const gLabel = document.createElement("label");
		const gInput = document.createElement("input");
		const bLabel = document.createElement("label");
		const bInput = document.createElement("input");

		// Set up the summary
		summary.innerText = "Global lighting";

		// X selector
		xLabel.innerText = "X";
		xInput.type = "range";
		xInput.min = "-1";
		xInput.max = "1";
		xInput.step = "0.01";
		xInput.value = constants.LIGHT_VECTOR[0].toString();
		xInput.addEventListener("change", () => {
			constants.LIGHT_VECTOR[0] = Number.parseFloat(xInput.value);
		});

		// Y selector
		yLabel.innerText = "Y";
		yInput.type = "range";
		yInput.min = "-1";
		yInput.max = "1";
		yInput.step = "0.01";
		yInput.value = constants.LIGHT_VECTOR[1].toString();
		yInput.addEventListener("change", () => {
			constants.LIGHT_VECTOR[1] = Number.parseFloat(yInput.value);
		});

		// R selector
		rLabel.innerText = "Red";
		rInput.type = "range";
		rInput.min = "0";
		rInput.max = "1";
		rInput.step = "0.01";
		rInput.value = constants.LIGHT_COLOR[0].toString();
		rInput.addEventListener("change", () => {
			constants.LIGHT_COLOR[0] = Number.parseFloat(rInput.value);
		});

		// G selector
		gLabel.innerText = "Green";
		gInput.type = "range";
		gInput.min = "0";
		gInput.max = "1";
		gInput.step = "0.01";
		gInput.value = constants.LIGHT_COLOR[1].toString();
		gInput.addEventListener("change", () => {
			constants.LIGHT_COLOR[1] = Number.parseFloat(gInput.value);
		});

		// B selector
		bLabel.innerText = "Blue";
		bInput.type = "range";
		bInput.min = "0";
		bInput.max = "1";
		bInput.step = "0.01";
		bInput.value = constants.LIGHT_COLOR[2].toString();
		bInput.addEventListener("change", () => {
			constants.LIGHT_COLOR[2] = Number.parseFloat(bInput.value);
		});

		// Attach elements to DOM
		this.element.appendChild(details);
		details.appendChild(summary);
		details.appendChild(xLabel);
		details.appendChild(xInput);
		details.appendChild(yLabel);
		details.appendChild(yInput);
		details.appendChild(rLabel);
		details.appendChild(rInput);
		details.appendChild(gLabel);
		details.appendChild(gInput);
		details.appendChild(bLabel);
		details.appendChild(bInput);
	}

	renderTerrainSelector() {
		// Create elements
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		const seedLabel = document.createElement("label");
		const seedInput = document.createElement("input");
		const funMultiLabel = document.createElement("label");
		const funMultiInput = document.createElement("input");
		const funExpLabel = document.createElement("label");
		const funExpInput = document.createElement("input");
		const scaleLabel = document.createElement("label");
		const scaleInput = document.createElement("input");
		const octavesLabel = document.createElement("label");
		const octavesInput = document.createElement("input");
		const lacunarityLabel = document.createElement("label");
		const lacunarityInput = document.createElement("input");
		const persistenceLabel = document.createElement("label");
		const persistenceInput = document.createElement("input");
		const waterLevelLabel = document.createElement("label");
		const waterLevelInput = document.createElement("input");
		const glossLabel = document.createElement("label");
		const glossInput = document.createElement("input");
		const lodLabel = document.createElement("label");
		const lodInput = document.createElement("input");

		// Set up the summary
		summary.innerText = "Terrain settings";

		// Seed selector
		seedLabel.innerText = "Seed";
		seedInput.type = "text";
		seedInput.value = this.renderer.seed;
		seedInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			this.renderer.seed = seedInput.value;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Function multiplier selector
		funMultiLabel.innerText = `Noise function multiplier: ${constants.TERRAIN_NOISE_FUN_MULTI}`;
		funMultiInput.type = "range";
		funMultiInput.min = "1";
		funMultiInput.max = "10";
		funMultiInput.step = "0.1";
		funMultiInput.value = constants.TERRAIN_NOISE_FUN_MULTI.toString();
		funMultiInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_FUN_MULTI = Number.parseFloat(
				funMultiInput.value,
			);
			funMultiLabel.innerText = `Noise function multiplier: ${constants.TERRAIN_NOISE_FUN_MULTI}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Function exponent selector
		funExpLabel.innerText = `Noise function exponent: ${constants.TERRAIN_NOISE_FUN_EXP}`;
		funExpInput.type = "range";
		funExpInput.min = "3";
		funExpInput.max = "5";
		funExpInput.step = "1";
		funExpInput.value = constants.TERRAIN_NOISE_FUN_EXP.toString();
		funExpInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_FUN_EXP = Number.parseInt(funExpInput.value);
			funExpLabel.innerText = `Noise function exponent: ${constants.TERRAIN_NOISE_FUN_EXP}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Scale selector
		scaleLabel.innerText = `Noise scale ${constants.TERRAIN_NOISE_SCALE}`;
		scaleInput.type = "range";
		scaleInput.min = "20";
		scaleInput.max = "200";
		scaleInput.step = "0.01";
		scaleInput.value = constants.TERRAIN_NOISE_SCALE.toString();
		scaleInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_SCALE = Number.parseFloat(scaleInput.value);
			scaleLabel.innerText = `Noise scale ${constants.TERRAIN_NOISE_SCALE}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Octaves selector
		octavesLabel.innerText = `Octaves ${constants.TERRAIN_NOISE_OCTAVES}`;
		octavesInput.type = "range";
		octavesInput.min = "1";
		octavesInput.max = "5";
		octavesInput.step = "1";
		octavesInput.value = constants.TERRAIN_NOISE_OCTAVES.toString();
		octavesInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_OCTAVES = Number.parseFloat(octavesInput.value);
			octavesLabel.innerText = `Octaves ${constants.TERRAIN_NOISE_OCTAVES}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Persistence selector
		persistenceLabel.innerText = `Persistence ${constants.TERRAIN_NOISE_PERSISTENCE}`;
		persistenceInput.type = "range";
		persistenceInput.min = "0";
		persistenceInput.max = "1";
		persistenceInput.step = "0.01";
		persistenceInput.value = constants.TERRAIN_NOISE_PERSISTENCE.toString();
		persistenceInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_PERSISTENCE = Number.parseFloat(
				persistenceInput.value,
			);
			persistenceLabel.innerText = `Persistence ${constants.TERRAIN_NOISE_PERSISTENCE}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Lacunarity selector
		lacunarityLabel.innerText = `Lacunarity ${constants.TERRAIN_NOISE_LACUNARITY}`;
		lacunarityInput.type = "range";
		lacunarityInput.min = "1";
		lacunarityInput.max = "20";
		lacunarityInput.step = "0.01";
		lacunarityInput.value = constants.TERRAIN_NOISE_LACUNARITY.toString();
		lacunarityInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_NOISE_LACUNARITY = Number.parseFloat(
				lacunarityInput.value,
			);
			lacunarityLabel.innerText = `Lacunarity ${constants.TERRAIN_NOISE_LACUNARITY}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Water level selector
		waterLevelLabel.innerText = `Water level: ${constants.TERRAIN_HEIGHT_OFFSET}`;
		waterLevelInput.type = "range";
		waterLevelInput.min = "-100";
		waterLevelInput.max = "100";
		waterLevelInput.step = "0.1";
		waterLevelInput.value = (constants.TERRAIN_HEIGHT_OFFSET * -1).toString();
		waterLevelInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			constants.TERRAIN_HEIGHT_OFFSET =
				Number.parseFloat(waterLevelInput.value) * -1;
			waterLevelLabel.innerText = `Water level: ${constants.TERRAIN_HEIGHT_OFFSET}`;
			// this.renderer.terrainMesh.updateTerrain(this.renderer.terrainMesh.lod);
		});

		// Glossiness selector
		glossLabel.innerText = "Glossiness";
		glossInput.type = "range";
		glossInput.min = "0";
		glossInput.max = "1";
		glossInput.step = "0.01";
		glossInput.value = constants.TERRAIN_GLOSS.toString();
		glossInput.addEventListener("change", () => {
			if (!this.renderer.terrainMaterial) throw new NoMaterialError("terrain");

			constants.TERRAIN_GLOSS = Number.parseFloat(glossInput.value);
			this.renderer.terrainMaterial.setGloss(constants.TERRAIN_GLOSS);
		});

		// LoD selector
		lodLabel.innerText = "Level of Detail";
		lodInput.type = "range";
		lodInput.min = "0";
		lodInput.max = "6";
		lodInput.step = "1";
		lodInput.value = "6";
		lodInput.addEventListener("change", () => {
			if (!this.renderer.terrainMesh) throw new NoMeshError("terrain");

			// this.renderer.terrainMesh.updateTerrain(
			// 	(6 - Number.parseFloat(lodInput.value)) as 0 | 1 | 2 | 3 | 4 | 5 | 6,
			// 	this.renderer.terrainMesh.
			// );
		});

		// Attach elements to DOM
		this.element.appendChild(details);
		details.appendChild(summary);
		details.appendChild(seedLabel);
		details.appendChild(seedInput);
		details.appendChild(funMultiLabel);
		details.appendChild(funMultiInput);
		details.appendChild(funExpLabel);
		details.appendChild(funExpInput);
		details.appendChild(scaleLabel);
		details.appendChild(scaleInput);
		details.appendChild(octavesLabel);
		details.appendChild(octavesInput);
		details.appendChild(persistenceLabel);
		details.appendChild(persistenceInput);
		details.appendChild(lacunarityLabel);
		details.appendChild(lacunarityInput);
		details.appendChild(waterLevelLabel);
		details.appendChild(waterLevelInput);
		details.appendChild(glossLabel);
		details.appendChild(glossInput);
		details.appendChild(lodLabel);
		details.appendChild(lodInput);
	}

	renderWaterSelector() {
		// Create elements
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		const steepLabel = document.createElement("label");
		const steepInput = document.createElement("input");
		const lengthLabel = document.createElement("label");
		const lengthInput = document.createElement("input");
		const gravityLabel = document.createElement("label");
		const gravityInput = document.createElement("input");
		const xLabel = document.createElement("label");
		const xInput = document.createElement("input");
		const yLabel = document.createElement("label");
		const yInput = document.createElement("input");
		const opacityLabel = document.createElement("label");
		const opacityInput = document.createElement("input");
		const glossLabel = document.createElement("label");
		const glossInput = document.createElement("input");

		// Set up the summary
		summary.innerText = "Water settings";

		// Steepness selector
		steepLabel.innerText = "Steepness";
		steepInput.type = "range";
		steepInput.min = "0";
		steepInput.max = "1";
		steepInput.step = "0.01";
		steepInput.value = constants.WATER_STEEP.toString();
		steepInput.addEventListener("change", () => {
			constants.WATER_STEEP = Number.parseFloat(steepInput.value);
		});

		// Wavelength selector
		lengthLabel.innerText = "Wavelength";
		lengthInput.type = "range";
		lengthInput.min = "0";
		lengthInput.max = "30";
		lengthInput.step = "0.01";
		lengthInput.value = constants.WATER_WAVELENGTH.toString();
		lengthInput.addEventListener("change", () => {
			constants.WATER_WAVELENGTH = Number.parseFloat(lengthInput.value);
		});

		// Gravity selector
		gravityLabel.innerText = "Gravity";
		gravityInput.type = "range";
		gravityInput.min = "0";
		gravityInput.max = "20";
		gravityInput.step = "0.01";
		gravityInput.value = constants.GRAVITY.toString();
		gravityInput.addEventListener("change", () => {
			constants.GRAVITY = Number.parseFloat(gravityInput.value);
		});

		// Direction X selector
		xLabel.innerText = "Direction X";
		xInput.type = "range";
		xInput.min = "-1";
		xInput.max = "1";
		xInput.step = "0.01";
		xInput.value = constants.WATER_DIR[0].toString();
		xInput.addEventListener("change", () => {
			constants.WATER_DIR[0] = Number.parseFloat(xInput.value);
		});

		// Direction Y selector
		yLabel.innerText = "Direction Y";
		yInput.type = "range";
		yInput.min = "-1";
		yInput.max = "1";
		yInput.step = "0.01";
		yInput.value = constants.WATER_DIR[1].toString();
		yInput.addEventListener("change", () => {
			constants.WATER_DIR[1] = Number.parseFloat(yInput.value);
		});

		// Opacity selector
		opacityLabel.innerText = "Opacity";
		opacityInput.type = "range";
		opacityInput.min = "0";
		opacityInput.max = "1";
		opacityInput.step = "0.01";
		opacityInput.value = constants.WATER_OPACITY.toString();
		opacityInput.addEventListener("change", () => {
			constants.WATER_OPACITY = Number.parseFloat(opacityInput.value);
		});

		// Glossiness selector
		glossLabel.innerText = "Glossiness";
		glossInput.type = "range";
		glossInput.min = "0";
		glossInput.max = "1";
		glossInput.step = "0.01";
		glossInput.value = constants.WATER_GLOSS.toString();
		glossInput.addEventListener("change", () => {
			if (!this.renderer.waterMaterial) throw new NoMaterialError("water");

			constants.WATER_GLOSS = Number.parseFloat(glossInput.value);
			this.renderer.waterMaterial.setGloss(constants.WATER_GLOSS);
		});

		// Attach elements to DOM
		this.element.appendChild(details);
		details.appendChild(summary);
		details.appendChild(steepLabel);
		details.appendChild(steepInput);
		details.appendChild(lengthLabel);
		details.appendChild(lengthInput);
		details.appendChild(gravityLabel);
		details.appendChild(gravityInput);
		details.appendChild(xLabel);
		details.appendChild(xInput);
		details.appendChild(yLabel);
		details.appendChild(yInput);
		details.appendChild(opacityLabel);
		details.appendChild(opacityInput);
		details.appendChild(glossLabel);
		details.appendChild(glossInput);
	}
}
