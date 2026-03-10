import path from "path";
import { describe, expect, it } from "vitest";
import { FileScanner } from "../../../src/core/scanner/FileScanner";

describe("FileScanner", () => {
	const fixturePath = path.resolve(
		__dirname,
		"../../../tests/fixtures/sample-repo",
	);

	it("should find files in sample-repo", async () => {
		const scanner = new FileScanner({
			rootPath: fixturePath,
		});

		const files = await scanner.scan();

		// sample-repo には ProductService.ts と UserController.ts があるはず
		expect(files.length).toBeGreaterThan(0);
		const filenames = files.map((f) => path.basename(f.path));
		expect(filenames).toContain("ProductService.ts");
		expect(filenames).toContain("UserController.ts");
	});

	it("should respect include patterns", async () => {
		const scanner = new FileScanner({
			rootPath: fixturePath,
			include: ["**/UserController.ts"],
		});

		const files = await scanner.scan();
		expect(files.length).toBe(1);
		expect(path.basename(files[0].path)).toBe("UserController.ts");
	});

	it("should respect exclude patterns", async () => {
		const scanner = new FileScanner({
			rootPath: fixturePath,
			exclude: ["**/UserController.ts"],
		});

		const files = await scanner.scan();
		const filenames = files.map((f) => path.basename(f.path));
		expect(filenames).not.toContain("UserController.ts");
		expect(filenames).toContain("ProductService.ts");
	});
});
