export function deg2Rad(theta: number): number {
	return (theta * Math.PI) / 180;
}

export function lerp(a: number, b: number, t: number) {
	return a + (b - a) * t;
}

export function mix(
	a: [number, number, number, number],
	b: [number, number, number, number],
	t: number,
) {
	return a.map((v, i) => lerp(v, b[i], t)) as [number, number, number, number];
}

export function bilinearFilter(
	tl: [number, number, number, number],
	tr: [number, number, number, number],
	bl: [number, number, number, number],
	br: [number, number, number, number],
	t1: number,
	t2: number,
) {
	const t = mix(tl, tr, t1);
	const b = mix(bl, br, t1);
	return mix(t, b, t2);
}
