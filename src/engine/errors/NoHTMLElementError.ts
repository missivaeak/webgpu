export default class NoHTMLElementError extends Error {
	constructor(elementName?: string) {
		super(`Missing element: ${elementName}`);
	}
}
