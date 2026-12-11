export function tribesVoiceUrl(token: string) {
	return `/audio/male1.vol/male1.w${encodeURIComponent(token)}.wav`;
}
