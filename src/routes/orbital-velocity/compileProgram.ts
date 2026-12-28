/** Every program by its source, as several systems can be loaded at once and draw the same things. */
const made = new WeakMap<WebGL2RenderingContext, Map<string, WebGLProgram>>();

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
	let programs = made.get(gl);
	if (!programs) made.set(gl, (programs = new Map()));
	const known = programs.get(vertex + fragment);
	if (known) return known;
	const program = gl.createProgram();
	programs.set(vertex + fragment, program);
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment]
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	return program;
}

function checked(gl: WebGL2RenderingContext, program: WebGLProgram): WebGLProgram {
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
		const logs = gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader));
		throw new Error(`Shader failed: ${logs?.join('\n')}`);
	}
	return program;
}

/** Links a WebGL 2 program, or throws with the shader logs. */
export function compileProgram(
	gl: WebGL2RenderingContext,
	vertex: string,
	fragment: string
): WebGLProgram {
	return checked(gl, link(gl, vertex, fragment));
}

const parallelCompile = (gl: WebGL2RenderingContext) =>
	gl.getExtension('KHR_parallel_shader_compile');

/** Whether the browser can compile without holding up the page, which Firefox can't. */
export const compilesInBackground = (gl: WebGL2RenderingContext): boolean => !!parallelCompile(gl);

/** The same for slow shaders: the browser compiles them in the background where it can. */
export async function compileInBackground(
	gl: WebGL2RenderingContext,
	vertex: string,
	fragment: string
): Promise<WebGLProgram> {
	const parallel = parallelCompile(gl);
	const program = link(gl, vertex, fragment);
	while (
		parallel &&
		!gl.isContextLost() &&
		!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
	)
		await new Promise((resolve) => setTimeout(resolve, 30));
	return checked(gl, program);
}
