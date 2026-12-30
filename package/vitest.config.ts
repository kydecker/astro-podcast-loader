import { coverageConfigDefaults, defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["src/**/*.test.ts"],
		unstubGlobals: true,
		coverage: {
			reporter: ["text", "json-summary", "json"],
			reportOnFailure: true,
			include: ["src/**/*.ts"],
			exclude: [...coverageConfigDefaults.exclude, "src/**/__tests__/**"],
			thresholds: {
				lines: 95,
				statements: 95,
				functions: 95,
				branches: 95,
			},
		},
	},
});
