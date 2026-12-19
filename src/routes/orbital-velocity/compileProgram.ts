function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
	const program = gl.createProgram();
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

/** The same for slow shaders: the browser compiles them in the background where it can. */
export async function compileInBackground(
	gl: WebGL2RenderingContext,
	vertex: string,
	fragment: string
): Promise<WebGLProgram> {
	const parallel = gl.getExtension('KHR_parallel_shader_compile');
	const program = link(gl, vertex, fragment);
	while (
		parallel &&
		!gl.isContextLost() &&
		!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
	)
		await new Promise((resolve) => setTimeout(resolve, 30));
	return checked(gl, program);
}
