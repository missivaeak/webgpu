export default class Debugger {
	renderTimestamps: number[];

	constructor() {
		this.renderTimestamps = Array(60).fill(0);
	}

	getFramerate(): number {
		const timeDiff =
			(this.renderTimestamps[59] - this.renderTimestamps[0]) / 1000;

		return Math.round(59 / timeDiff);
	}

	// Add timestamp on the end
	pushRenderTimestamp = (timestamp: number) => {
		this.renderTimestamps.push(timestamp);
		this.renderTimestamps.shift();

		requestAnimationFrame(this.pushRenderTimestamp);
	};
}
