import type { IssueArea, IssueHappens, IssueKind, IssueSeverity } from '$lib/types/orbitalVelocity';

/** An issue report that's being written. It outlives its window, until it's sent, discarded or the page closes. */
class ReportDraft {
	kind = $state<IssueKind>('bug');
	severity = $state<IssueSeverity>('annoying');
	happens = $state<IssueHappens>('sometimes');
	areas = $state<IssueArea[]>([]);
	summary = $state('');
	details = $state('');
	mayMessage = $state(false);
	/** What the game knew when the report was started. */
	context = $state.raw<Record<string, unknown>>({});
	sending = $state(false);

	/** Whether anything has been typed. */
	get started(): boolean {
		return !!(this.summary.trim() || this.details.trim());
	}

	clear() {
		this.kind = 'bug';
		this.severity = 'annoying';
		this.happens = 'sometimes';
		this.areas = [];
		this.summary = '';
		this.details = '';
		this.mayMessage = false;
	}
}

export const reportDraft = new ReportDraft();
