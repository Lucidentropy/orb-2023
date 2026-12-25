const CURRENT = 'A current version of Chrome, Edge, Firefox or Safari should run it.';

let passed = false;

/** Why this browser can't run the game, for the title screen, or null if it can. */
export function browserTrouble(): string | null {
	if (passed) return null;
	if (typeof WebSocket === 'undefined')
		return `This browser can’t connect to the game’s server, as it has no WebSockets. ${CURRENT}`;
	if (typeof WebGL2RenderingContext === 'undefined')
		return `This browser doesn’t have WebGL 2, which the game is drawn with. ${CURRENT}`;
	const gl = document.createElement('canvas').getContext('webgl2');
	if (!gl)
		return 'WebGL 2 is turned off or blocked in this browser. Turn on graphics (hardware) acceleration in its settings, then restart it.';
	const floats = !!gl.getExtension('EXT_color_buffer_float');
	gl.getExtension('WEBGL_lose_context')?.loseContext();
	if (!floats)
		return 'The graphics here can’t draw the game’s planets (EXT_color_buffer_float is missing). Another browser or a newer graphics driver may help.';
	passed = true;
	return null;
}
