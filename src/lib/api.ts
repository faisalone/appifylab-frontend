import axios from 'axios';

const API_BASE_URL =
	process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api';

export const api = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		Accept: 'application/json',
	},
});

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
	accessToken = token;
}

export function clearAccessToken(): void {
	accessToken = null;
}

export function getApiOrigin(): string {
	return API_BASE_URL.replace(/\/api\/?$/, '');
}

api.interceptors.request.use((config) => {
	if (accessToken) {
		config.headers = config.headers ?? {};
		(config.headers as Record<string, string>).Authorization =
			`Bearer ${accessToken}`;
	}

	return config;
});
