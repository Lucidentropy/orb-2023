// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Error {
			message: string;
			stack?: string;
			cause?: string;
		}
		interface Locals {
			user: import('$lib/types/auth').User | null;
			session: import('$lib/types/auth').Session | null;
		}
		interface PageData {
			localAdmin?: boolean;
			/** The page takes up the whole window under the header, with no footer. */
			fillPage?: boolean;
			hideFooter?: boolean;
			nav?: import('$lib/types/nav').NavItem[];
			user?: import('$lib/types/auth').PublicUser | null;
			devMail?: import('$lib/types/auth').DevMail[];
			emailEnabled?: boolean;
		}
		interface PageState {
			viewer?: import('$lib/types/steam').ViewerData;
			/** The extra entry that makes Back work inside Orbital Velocity. */
			gameBack?: boolean;
		}
		// interface Platform {}
	}

	interface Window {
		__webampInstance?: import('webamp').default;
		goatcounter?: {
			count?: (vars?: {
				path?: string;
				title?: string;
				referrer?: string;
				event?: boolean;
			}) => void;
		};
	}
}

export {};
