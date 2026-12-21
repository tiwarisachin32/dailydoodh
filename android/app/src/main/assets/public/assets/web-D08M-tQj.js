import { C as WebPlugin } from "./index-YLFgC3iA.js";
// node_modules/@capacitor/app-launcher/dist/esm/web.js
var AppLauncherWeb = class extends WebPlugin {
	async canOpenUrl(_options) {
		return { value: true };
	}
	async openUrl(options) {
		window.open(options.url, "_blank");
		return { completed: true };
	}
};
export { AppLauncherWeb };
