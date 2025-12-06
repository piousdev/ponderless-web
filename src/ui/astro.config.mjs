// @ts-check

import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";

// https://astro.build/config
export default defineConfig({
	integrations: [react()],
	server: {
		port: 3000,
		host: true, // Allow access from other devices on the network
	},
	vite: {
		plugins: [tailwindcss()],
		server: {
			host: true, // Allow access from other devices on the network
			allowedHosts: ["localhost", "utterly-alert-arachnid.ngrok-free.app"],
			// Proxy API requests to the backend server in development
			proxy: {
				"/api": {
					target: "http://localhost:8000",
					changeOrigin: true,
				},
			},
		},
	},
	env: {
		schema: {
			// API URL - defaults to /api for same-origin proxy pattern
			PUBLIC_API_URL: envField.string({
				context: "client",
				access: "public",
				default: "/api",
			}),
			// Application name
			PUBLIC_APP_NAME: envField.string({
				context: "client",
				access: "public",
				default: "Ponderless",
			}),
			// Application URL - for OAuth callbacks, emails, etc.
			PUBLIC_APP_URL: envField.string({
				context: "client",
				access: "public",
				default: "http://localhost:3000",
			}),
		},
	},
});
