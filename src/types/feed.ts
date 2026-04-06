export type FeedUser = {
	id: number;
	first_name: string;
	last_name: string;
	full_name: string;
	username: string;
	email: string;
	profile_image_url?: string | null;
};

export type FeedComment = {
	id: number;
	post_id: number;
	parent_id: number | null;
	body: string;
	created_at: string;
	author: FeedUser;
	likes_count: number;
	liked_by_me: boolean;
	liked_by: FeedUser[];
	replies?: FeedComment[];
};

export type FeedPost = {
	id: number;
	body: string | null;
	image_url: string | null;
	visibility: 'public' | 'private';
	created_at: string;
	author: FeedUser;
	likes_count: number;
	liked_by_me: boolean;
	liked_by: FeedUser[];
	comments_count: number;
	comments: FeedComment[];
};

export type FeedStory = {
	id: number;
	user: FeedUser;
	avatarUrl: string;
	backgroundUrl: string;
	createdAt: string;
};

export type FeedPerson = {
	user: FeedUser;
	latestActivityAt: string | null;
	latestSnippet: string;
};

export type FeedNotification = {
	id: string;
	actor: FeedUser;
	message: string;
	createdAt: string;
};
