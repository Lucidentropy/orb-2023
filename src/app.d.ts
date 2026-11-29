// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Error {
			message: string;
			stack?: string;
			cause?: string;
		}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			viewer?: import('$lib/types/steam').ViewerData;
		}
		// interface Platform {}
	}
}

export {};
