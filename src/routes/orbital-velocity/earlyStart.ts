/** Whether Start game was clicked before the page's own code ran. From then on, clicks reach the menu itself. */
export function takeEarlyStart(): boolean {
	const { dataset } = document.documentElement;
	const wanted = dataset.earlyStart === 'wanted';
	dataset.earlyStart = 'over';
	return wanted;
}
