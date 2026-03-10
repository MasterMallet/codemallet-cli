import { describe, expect, it } from "vitest";
import { ComplexityAnalyzer } from "../../../src/core/analyzers/ComplexityAnalyzer";
import type { SourceFile } from "../../../src/types";

describe("ComplexityAnalyzer", () => {
	const analyzer = new ComplexityAnalyzer({
		maxComplexity: 15,
		warningComplexity: 10,
	});

	function createSourceFile(content: string): SourceFile {
		return {
			path: "test.ts",
			content,
			language: "typescript",
			size: content.length,
			lines: content.split("\n").length,
		};
	}

	describe("Basic Complexity Calculation", () => {
		it("should calculate complexity 1 for simple function", async () => {
			const file = createSourceFile(`
        function simple() {
          return 1;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions).toHaveLength(1);
			expect(result.functions[0]?.complexity).toBe(1);
			expect(result.metrics.cyclomatic).toBe(1);
		});

		it("should count if statements", async () => {
			const file = createSourceFile(`
        function hasIf(x: number) {
          if (x > 0) {
            return 1;
          }
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(2);
		});

		it("should count nested if statements", async () => {
			const file = createSourceFile(`
        function nested(x: number, y: number) {
          if (x > 0) {
            if (y > 0) {
              return 1;
            }
          }
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(3);
		});

		it("should count ternary expressions", async () => {
			const file = createSourceFile(`
        function ternary(x: number) {
          return x > 0 ? 1 : 0;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(2);
		});
	});

	describe("Loop Complexity", () => {
		it("should count for loops", async () => {
			const file = createSourceFile(`
        function withForLoop() {
          for (let i = 0; i < 10; i++) {
            console.log(i);
          }
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(2);
		});

		it("should count while loops", async () => {
			const file = createSourceFile(`
        function withWhile(x: number) {
          while (x > 0) {
            x--;
          }
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(2);
		});

		it("should count for-of loops", async () => {
			const file = createSourceFile(`
        function withForOf(arr: number[]) {
          for (const item of arr) {
            console.log(item);
          }
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(2);
		});
	});

	describe("Switch Statements", () => {
		it("should count switch cases", async () => {
			const file = createSourceFile(`
        function withSwitch(x: number) {
          switch (x) {
            case 1:
              return 'one';
            case 2:
              return 'two';
            case 3:
              return 'three';
            default:
              return 'other';
          }
        }
      `);

			const result = await analyzer.analyze(file);

			// 1 (base) + 3 (cases, default is not counted)
			expect(result.functions[0]?.complexity).toBe(4);
		});
	});

	describe("Logical Operators", () => {
		it("should count && and || operators", async () => {
			const file = createSourceFile(`
        function withLogical(x: number, y: number, z: number) {
          if (x > 0 && y > 0) {
            return 1;
          }
          if (x < 0 || y < 0 || z < 0) {
            return -1;
          }
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			// 1 (base) + 2 (if) + 3 (&&, ||, ||)
			expect(result.functions[0]?.complexity).toBe(6);
		});
	});

	describe("Complex Real-World Example", () => {
		it("should calculate complexity for realistic function", async () => {
			const file = createSourceFile(`
        function complexUserValidation(user: User): ValidationResult {
          // Base: 1
          
          if (!user) { // +1 = 2
            return { valid: false, error: 'User is required' };
          }

          if (!user.email) { // +1 = 3
            return { valid: false, error: 'Email is required' };
          }

          if (!user.email.includes('@') || !user.email.includes('.')) { // +2 = 5
            return { valid: false, error: 'Invalid email format' };
          }

          if (user.age < 18) { // +1 = 6
            return { valid: false, error: 'User must be 18+' };
          }

          if (user.role === 'admin' && !user.permissions) { // +2 = 8
            return { valid: false, error: 'Admin must have permissions' };
          }

          for (const permission of user.permissions || []) { // +2 = 10
            if (!validPermissions.includes(permission)) { // +1 = 11
              return { valid: false, error: 'Invalid permission' };
            }
          }

          return { valid: true };
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBe(11);
			expect(result.functions[0]?.name).toBe("complexUserValidation");
		});
	});

	describe("Issue Generation", () => {
		it("should generate critical issue for high complexity", async () => {
			const file = createSourceFile(`
        function veryComplex(x: number) {
          if (x > 0) {
            if (x > 10) {
              if (x > 20) {
                if (x > 30) {
                  if (x > 40) {
                    if (x > 50) {
                      if (x > 60) {
                        if (x > 70) {
                          if (x > 80) {
                            if (x > 90) {
                              if (x > 100) {
                                if (x > 110) {
                                  if (x > 120) {
                                    if (x > 130) {
                                      if (x > 140) {
                                        return 150;
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.issues).toHaveLength(1);
			expect(result.issues[0]?.severity).toBe("critical");
			expect(result.issues[0]?.type).toBe("high-complexity");
			expect(result.functions[0]?.complexity).toBeGreaterThan(15);
		});

		it("should generate warning for moderate complexity", async () => {
			const file = createSourceFile(`
        function moderateComplex(x: number, y: number, z: number) {
          if (x > 0) {
            if (y > 0) {
              if (z > 0) {
                return 1;
              }
            }
          }
          
          if (x < 0) {
            return -1;
          }
          
          if (y < 0 || z < 0) {
            return -2;
          }
          
          if (y <= 0 || z <= 0) {
            return -3;
          }
          
          if (y >= 0 || z > 0) {
            return -4;
          }
          
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions[0]?.complexity).toBeGreaterThan(10);
			expect(result.functions[0]?.complexity).toBeLessThanOrEqual(15);
			expect(result.issues.some((i) => i.severity === "warning")).toBe(true);
		});

		it("should generate issue for long method", async () => {
			const longFunction = `
        function veryLongMethod() {
          ${Array(60).fill('console.log("line");').join("\n")}
        }
      `;

			const file = createSourceFile(longFunction);
			const result = await analyzer.analyze(file);

			expect(result.issues.some((i) => i.type === "long-method")).toBe(true);
			expect(result.functions[0]?.length).toBeGreaterThan(50);
		});
	});

	describe("Multiple Functions", () => {
		it("should analyze multiple functions in a file", async () => {
			const file = createSourceFile(`
        function simple() {
          return 1;
        }

        function withIf(x: number) {
          if (x > 0) {
            return 1;
          }
          return 0;
        }

        const arrow = (x: number) => {
          if (x > 0 && x < 10) {
            return true;
          }
          return false;
        };

        class MyClass {
          method(x: number) {
            for (let i = 0; i < x; i++) {
              if (i % 2 === 0) {
                console.log(i);
              }
            }
          }
        }
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions).toHaveLength(4);
			expect(result.functions.map((f) => f.name)).toEqual([
				"simple",
				"withIf",
				"arrow",
				"method",
			]);
		});

		it("should calculate average complexity correctly", async () => {
			const file = createSourceFile(`
        function complexity1() {
          return 1;
        }

        function complexity3(x: number) {
          if (x > 0) {
            if (x > 10) {
              return 2;
            }
          }
          return 0;
        }

        function complexity5(x: number, y: number) {
          if (x > 0) {
            if (y > 0) {
              return 1;
            }
          }
          if (x < 0 || y < 0) {
            return -1;
          }
          return 0;
        }
      `);

			const result = await analyzer.analyze(file);

			// Average: (1 + 3 + 5) / 3 = 3
			expect(result.metrics.cyclomatic).toBe(3);
		});
	});

	describe("Edge Cases", () => {
		it("should handle empty file", async () => {
			const file = createSourceFile("");

			const result = await analyzer.analyze(file);

			expect(result.functions).toHaveLength(0);
			expect(result.metrics.cyclomatic).toBe(1);
			expect(result.metrics.maintainability).toBe(100);
		});

		it("should handle file with only comments", async () => {
			const file = createSourceFile(`
        // This is a comment
        /* 
         * Multi-line comment
         */
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions).toHaveLength(0);
		});

		it("should handle anonymous functions", async () => {
			const file = createSourceFile(`
        const arr = [1, 2, 3].map(function(x) {
          if (x > 1) {
            return x * 2;
          }
          return x;
        });
      `);

			const result = await analyzer.analyze(file);

			expect(result.functions).toHaveLength(1);
			expect(result.functions[0]?.name).toBe("<anonymous>");
		});
	});
});
