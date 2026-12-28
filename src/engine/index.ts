import Engine from "./control/Engine";

export async function mountEngine(canvas: HTMLCanvasElement) {
	const engine = new Engine(canvas);
	await engine.initialize();

	engine.start();

	return engine;
}