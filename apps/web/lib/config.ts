const configuredBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

// 使用 Next.js API routes 而不是独立的后端服务器
export const API_BASE_URL =
	configuredBaseUrl && configuredBaseUrl.length > 0 ? configuredBaseUrl : "/api";
