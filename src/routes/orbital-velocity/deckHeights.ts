import { compileProgram } from './compileProgram';
import type { ModelMesh } from './modelMesh';

// A top-down height field for capital ships. One texel spans 1/1024 of the nominal length.
// The outermost point wins regardless of triangle order. Red is how far the decks reach up, and
// green how far the hull reaches down.
const VERTEX = `#version 300 es
layout(location = 0) in vec3 aPosition;
out float height;
void main() {
	gl_Position = vec4(aPosition.x * 2.0, aPosition.y, 0.0, 1.0);
	height = aPosition.z * 2.0;
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in float height;
out vec4 color;
void main() {
	color = vec4(height, -height, 0.0, 1.0);
}`;

/** Bake once on the first close view, just before startCrop resets the stage. */
export function deckHeights(gl: WebGL2RenderingContext, mesh: ModelMesh): WebGLTexture {
	const program = compileProgram(gl, VERTEX, FRAGMENT);
	const texture = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RG8, 512, 1024);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	const target = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, target);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
	gl.viewport(0, 0, 512, 1024);
	gl.disable(gl.SCISSOR_TEST);
	gl.disable(gl.DEPTH_TEST);
	gl.disable(gl.CULL_FACE);
	gl.enable(gl.BLEND);
	gl.blendEquation(gl.MAX);
	gl.clearColor(0, 0, 0, 0);
	gl.clear(gl.COLOR_BUFFER_BIT);
	gl.useProgram(program);
	gl.bindVertexArray(mesh.vertices);
	gl.drawArrays(gl.TRIANGLES, 0, mesh.clearFrom ?? mesh.count);
	gl.blendEquation(gl.FUNC_ADD);
	gl.deleteFramebuffer(target);
	gl.generateMipmap(gl.TEXTURE_2D);
	return texture;
}
