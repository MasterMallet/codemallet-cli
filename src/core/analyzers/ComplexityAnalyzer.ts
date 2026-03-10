import { parse } from "@babel/parser";
import traverse, { type NodePath } from "@babel/traverse";
import * as t from "@babel/types";
import { Logger } from "@utils/Logger";
import type { ComplexityMetrics, Issue, SourceFile } from "@/types";

const logger = new Logger({ prefix: "ComplexityAnalyzer" });

export interface ComplexityAnalysisResult {
	file: SourceFile;
	metrics: ComplexityMetrics;
	issues: Issue[];
	functions: FunctionComplexity[];
}

export interface FunctionComplexity {
	name: string;
	line: number;
	complexity: number;
	length: number; // lines of code
}

export class ComplexityAnalyzer {
	private thresholds: {
		maxComplexity: number;
		warningComplexity: number;
	};

	constructor(options?: {
		maxComplexity?: number;
		warningComplexity?: number;
	}) {
		this.thresholds = {
			maxComplexity: options?.maxComplexity ?? 15,
			warningComplexity: options?.warningComplexity ?? 10,
		};
	}

	/**
	 * ファイル全体の複雑度を解析
	 */
	async analyze(file: SourceFile): Promise<ComplexityAnalysisResult> {
		logger.debug(`Analyzing complexity for: ${file.path}`);

		try {
			// AST にパース
			const ast = this.parseFile(file);

			// 関数ごとの複雑度を計算
			const functions = this.analyzeFunctions(ast);

			// 全体のメトリクスを計算
			const metrics = this.calculateMetrics(functions);

			// Issues を生成
			const issues = this.generateIssues(functions, file);

			return {
				file,
				metrics,
				issues,
				functions,
			};
		} catch (error) {
			logger.error(`Failed to analyze ${file.path}: ${error}`);
			throw error;
		}
	}

	/**
	 * ファイルをASTにパース
	 */
	private parseFile(file: SourceFile): t.File {
		const plugins: any[] = ["typescript"];

		if (file.language === "tsx" || file.language === "jsx") {
			plugins.push("jsx");
		}

		return parse(file.content, {
			sourceType: "module",
			plugins,
			errorRecovery: true,
		});
	}

	/**
	 * 各関数の複雑度を計算
	 */
	private analyzeFunctions(ast: t.File): FunctionComplexity[] {
		const functions: FunctionComplexity[] = [];

		traverse(ast, {
			// 関数宣言
			FunctionDeclaration: (path) => {
				const complexity = this.calculateCyclomaticComplexity(path);
				const name = path.node.id?.name ?? "<anonymous>";
				const line = path.node.loc?.start.line ?? 0;
				const length = this.getFunctionLength(path);

				functions.push({ name, line, complexity, length });
			},

			// 関数式
			FunctionExpression: (path) => {
				const complexity = this.calculateCyclomaticComplexity(path);
				const name = this.getFunctionName(path);
				const line = path.node.loc?.start.line ?? 0;
				const length = this.getFunctionLength(path);

				functions.push({ name, line, complexity, length });
			},

			// アロー関数
			ArrowFunctionExpression: (path) => {
				const complexity = this.calculateCyclomaticComplexity(path);
				const name = this.getFunctionName(path);
				const line = path.node.loc?.start.line ?? 0;
				const length = this.getFunctionLength(path);

				functions.push({ name, line, complexity, length });
			},

			// クラスメソッド
			ClassMethod: (path) => {
				const complexity = this.calculateCyclomaticComplexity(path);
				const name = this.getMethodName(path);
				const line = path.node.loc?.start.line ?? 0;
				const length = this.getFunctionLength(path);

				functions.push({ name, line, complexity, length });
			},
		});

		return functions;
	}

	/**
	 * Cyclomatic Complexity を計算
	 *
	 * 計算式: 分岐点の数 + 1
	 * - if, else if, ternary
	 * - switch case
	 * - for, while, do-while
	 * - &&, ||
	 * - catch
	 */
	private calculateCyclomaticComplexity(
		path: NodePath<t.Function | t.ClassMethod>,
	): number {
		let complexity = 1;

		path.traverse({
			// 修正前: IfStatement: () => complexity++,
			// 修正後: 波括弧で囲み、値を返さないようにする
			IfStatement: () => {
				complexity++;
			},
			ConditionalExpression: () => {
				complexity++;
			},

			ForStatement: () => {
				complexity++;
			},
			ForInStatement: () => {
				complexity++;
			},
			ForOfStatement: () => {
				complexity++;
			},
			WhileStatement: () => {
				complexity++;
			},
			DoWhileStatement: () => {
				complexity++;
			},

			SwitchCase: (casePath) => {
				if (casePath.node.test !== null) {
					complexity++;
				}
			},

			LogicalExpression: (logicalPath) => {
				const op = logicalPath.node.operator;
				if (op === "&&" || op === "||") {
					complexity++;
				}
			},

			CatchClause: () => {
				complexity++;
			},

			// Optional chaining (複雑度を上げるか議論の余地あり)
			// OptionalMemberExpression: () => complexity++,
			// OptionalCallExpression: () => complexity++,
		});

		return complexity;
	}

	/**
	 * 関数の長さ（行数）を取得
	 */
	private getFunctionLength(
		path: NodePath<t.Function | t.ClassMethod>,
	): number {
		const loc = path.node.loc;
		if (!loc) return 0;

		return loc.end.line - loc.start.line + 1;
	}

	/**
	 * 関数名を取得
	 */
	private getFunctionName(
		path: NodePath<t.FunctionExpression | t.ArrowFunctionExpression>,
	): string {
		const parent = path.parent;

		// 変数宣言の場合
		if (t.isVariableDeclarator(parent) && t.isIdentifier(parent.id)) {
			return parent.id.name;
		}

		// プロパティの場合
		if (t.isObjectProperty(parent) && t.isIdentifier(parent.key)) {
			return parent.key.name;
		}

		// 代入の場合
		if (t.isAssignmentExpression(parent)) {
			if (t.isIdentifier(parent.left)) {
				return parent.left.name;
			}
			if (
				t.isMemberExpression(parent.left) &&
				t.isIdentifier(parent.left.property)
			) {
				return parent.left.property.name;
			}
		}

		return "<anonymous>";
	}

	/**
	 * メソッド名を取得
	 */
	private getMethodName(path: NodePath<t.ClassMethod>): string {
		const key = path.node.key;

		if (t.isIdentifier(key)) {
			return key.name;
		}

		if (t.isStringLiteral(key)) {
			return key.value;
		}

		return "<computed>";
	}

	/**
	 * 全体のメトリクスを計算
	 */
	private calculateMetrics(functions: FunctionComplexity[]): ComplexityMetrics {
		if (functions.length === 0) {
			return {
				cyclomatic: 1,
				maintainability: 100,
			};
		}

		// 平均複雑度
		const avgComplexity =
			functions.reduce((sum, fn) => sum + fn.complexity, 0) / functions.length;

		// メンテナビリティ指数を計算
		// 簡易版: 100 - (平均複雑度 * 2) - (長い関数のペナルティ)
		const longFunctions = functions.filter((fn) => fn.length > 50).length;
		const maintainability = Math.max(
			0,
			Math.min(100, 100 - avgComplexity * 2 - longFunctions * 5),
		);

		return {
			cyclomatic: Math.round(avgComplexity * 10) / 10,
			maintainability: Math.round(maintainability),
		};
	}

	/**
	 * Issues を生成
	 */
	private generateIssues(
		functions: FunctionComplexity[],
		file: SourceFile,
	): Issue[] {
		const issues: Issue[] = [];

		for (const fn of functions) {
			// Critical: 複雑度がmax閾値を超える
			if (fn.complexity > this.thresholds.maxComplexity) {
				issues.push({
					id: `complexity-${file.path}-${fn.line}`,
					severity: "critical",
					type: "high-complexity",
					category: "complexity",
					file: file.path,
					line: fn.line,
					title: `High complexity in function "${fn.name}"`,
					description: `Cyclomatic complexity is ${fn.complexity}, exceeds threshold of ${this.thresholds.maxComplexity}`,
					suggestion:
						"Consider breaking this function into smaller, more focused functions. Extract complex logic into separate helper functions.",
					metadata: {
						complexity: fn.complexity,
						lines: fn.length,
						estimatedEffort: this.estimateRefactorEffort(fn),
					},
				});
			}
			// Warning: 複雑度がwarning閾値を超える
			else if (fn.complexity > this.thresholds.warningComplexity) {
				issues.push({
					id: `complexity-${file.path}-${fn.line}`,
					severity: "warning",
					type: "high-complexity",
					category: "complexity",
					file: file.path,
					line: fn.line,
					title: `Moderate complexity in function "${fn.name}"`,
					description: `Cyclomatic complexity is ${fn.complexity}, approaching threshold`,
					suggestion:
						"Monitor this function. Consider refactoring if complexity increases.",
					metadata: {
						complexity: fn.complexity,
						lines: fn.length,
						estimatedEffort: 0.5,
					},
				});
			}

			// Long method
			if (fn.length > 50) {
				issues.push({
					id: `long-method-${file.path}-${fn.line}`,
					severity: "warning",
					type: "long-method",
					category: "maintainability",
					file: file.path,
					line: fn.line,
					title: `Long function "${fn.name}"`,
					description: `Function has ${fn.length} lines, exceeds recommended 50 lines`,
					suggestion:
						"Break this function into smaller, single-purpose functions.",
					metadata: {
						lines: fn.length,
						estimatedEffort: 1.0,
					},
				});
			}
		}

		return issues;
	}

	/**
	 * リファクタリング工数を見積もり（時間）
	 */
	private estimateRefactorEffort(fn: FunctionComplexity): number {
		// 複雑度と長さから工数を見積もる
		const complexityFactor =
			(fn.complexity - this.thresholds.maxComplexity) * 0.25;
		const lengthFactor = fn.length > 100 ? 1.0 : 0.5;

		return Math.max(0.5, complexityFactor + lengthFactor);
	}
}
