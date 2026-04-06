const FALLBACK_AVATAR = '/assets/images/txt_img.png';

export function toTimestamp(value: string | null | undefined): number {
	if (!value) {
		return 0;
	}

	const parsed = Date.parse(value);
	return Number.isFinite(parsed) ? parsed : 0;
}

export function formatRelativeTime(value: string | null | undefined): string {
	if (!value) {
		return 'Just now';
	}

	const target = toTimestamp(value);

	if (!target) {
		return 'Just now';
	}

	const diffMs = Math.max(0, Date.now() - target);
	const minutes = Math.floor(diffMs / 60000);

	if (minutes < 1) {
		return 'Just now';
	}

	if (minutes < 60) {
		return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
	}

	const hours = Math.floor(minutes / 60);

	if (hours < 24) {
		return `${hours} hour${hours === 1 ? '' : 's'} ago`;
	}

	const days = Math.floor(hours / 24);

	if (days < 7) {
		return `${days} day${days === 1 ? '' : 's'} ago`;
	}

	try {
		return new Date(value).toLocaleString();
	} catch {
		return value;
	}
}

function resolveMediaUrl(
	path: string | null | undefined,
	apiOrigin: string,
): string {
	if (!path) {
		return '';
	}

	if (path.startsWith('http://') || path.startsWith('https://')) {
		return path;
	}

	if (path.startsWith('/assets/')) {
		return path;
	}

	return `${apiOrigin}${path}`;
}

export function resolveAvatar(
	path: string | null | undefined,
	apiOrigin: string,
): string {
	const resolved = resolveMediaUrl(path, apiOrigin);
	return resolved || FALLBACK_AVATAR;
}

export function formatEventDate(value: string | null | undefined): {
	day: string;
	month: string;
} {
	if (!value) {
		return { day: '--', month: '---' };
	}

	const parsed = new Date(value);

	if (Number.isNaN(parsed.getTime())) {
		return { day: '--', month: '---' };
	}

	return {
		day: parsed.toLocaleDateString(undefined, { day: '2-digit' }),
		month: parsed.toLocaleDateString(undefined, { month: 'short' }),
	};
}
