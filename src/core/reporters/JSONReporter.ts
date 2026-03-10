import type { ComplexityAnalysisResult } from "@core/analyzers/ComplexityAnalyzer.js";
import fs from "fs-extra";
import type { Issue, QualityScores } from "@/types";

export interface JSONReportOutput {
	version: string;
	timestamp: string;
	repository: {
		path: string;
		files: number;
		totalLines: number;
		languages: Record<string, number>;
	};
	scores: QualityScores & {
		complexity: number;
	};
	metrics: {
		complexity: {
			average: number;
			max: number;
			median: number;
			highComplexityFiles: number;
		};
		functions: {
			total: number;
			highComplexity: number;
		};
	};
	issues: {
		total: number;
		critical: number;
		warnings: number;
		info: number;
		items: Issue[];
	};
	technicalDebt: {
		totalHours: number;
		criticalHours: number;
		warningHours: number;
		estimatedDays: number;
	};
	files: Array<{
		path: string;
		complexity: number;
		maintainability: number;
		issues: number;
		functions: number;
	}>;
}

export class JSONReporter {
	/**
	 * JSON レポートを生成
	 */
	report(
		results: ComplexityAnalysisResult[],
		options?: {
			pretty?: boolean;
			rootPath?: string;
		},
	): string {
		const output = this.generateOutput(results, options?.rootPath);

		if (options?.pretty) {
			return JSON.stringify(output, null, 2);
		}

		return JSON.stringify(output);
	}

	/**
	 * ファイルに書き込み
	 */
	async writeToFile(
		results: ComplexityAnalysisResult[],
		filePath: string,
		options?: {
			pretty?: boolean;
			rootPath?: string;
		},
	): Promise<void> {
		const json = this.report(results, options);
		await fs.writeFile(filePath, json, "utf-8");
	}

	/**
	 * 出力データを生成
	 */
	private generateOutput(
		results: ComplexityAnalysisResult[],
		rootPath?: string,
	): JSONReportOutput {
		const allIssues = results.flatMap((r) => r.issues);
		const criticalIssues = allIssues.filter((i) => i.severity === "critical");
		const warningIssues = allIssues.filter((i) => i.severity === "warning");
		const infoIssues = allIssues.filter((i) => i.severity === "info");

		const allFunctions = results.flatMap((r) => r.functions);
		const highComplexityFunctions = allFunctions.filter(
			(f) => f.complexity > 15,
		);

		// Scores計算
		const scores = this.calculateScores(results);

		// Metrics計算
		const complexities = allFunctions.map((f) => f.complexity);
		const metrics = {
			complexity: {
				average: this.average(complexities),
				max: Math.max(...complexities, 0),
				median: this.median(complexities),
				highComplexityFiles: results.filter((r) =>
					r.functions.some((f) => f.complexity > 15),
				).length,
			},
			functions: {
				total: allFunctions.length,
				highComplexity: highComplexityFunctions.length,
			},
		};

		// Technical Debt
		const totalDebt = allIssues.reduce(
			(sum, issue) => sum + (issue.metadata.estimatedEffort ?? 0),
			0,
		);
		const criticalDebt = criticalIssues.reduce(
			(sum, issue) => sum + (issue.metadata.estimatedEffort ?? 0),
			0,
		);
		const warningDebt = warningIssues.reduce(
			(sum, issue) => sum + (issue.metadata.estimatedEffort ?? 0),
			0,
		);

		// Languages
		const languages: Record<string, number> = {};
		for (const result of results) {
			const lang = result.file.language;
			languages[lang] = (languages[lang] ?? 0) + 1;
		}

		// Repository info
		const repository = {
			path: rootPath ?? process.cwd(),
			files: results.length,
			totalLines: results.reduce((sum, r) => sum + r.file.lines, 0),
			languages,
		};

		// Files
		const files = results.map((r) => ({
			path: this.getRelativePath(r.file.path, rootPath),
			complexity: r.metrics.cyclomatic,
			maintainability: r.metrics.maintainability,
			issues: r.issues.length,
			functions: r.functions.length,
		}));

		return {
			version: "1.0.0",
			timestamp: new Date().toISOString(),
			repository,
			scores,
			metrics,
			issues: {
				total: allIssues.length,
				critical: criticalIssues.length,
				warnings: warningIssues.length,
				info: infoIssues.length,
				items: allIssues,
			},
			technicalDebt: {
				totalHours: totalDebt,
				criticalHours: criticalDebt,
				warningHours: warningDebt,
				estimatedDays: Math.ceil(totalDebt / 8),
			},
			files,
		};
	}

	/**
	 * スコア計算
	 */
	private calculateScores(
		results: ComplexityAnalysisResult[],
	): QualityScores & {
		complexity: number;
	} {
		if (results.length === 0) {
			return {
				overall: 100,
				maintainability: 100,
				architecture: 100,
				codeQuality: 100,
				complexity: 100,
			};
		}

		const avgMaintainability =
			results.reduce((sum, r) => sum + r.metrics.maintainability, 0) /
			results.length;

		const avgComplexity =
			results.reduce((sum, r) => sum + r.metrics.cyclomatic, 0) /
			results.length;
		const complexityScore = Math.max(0, Math.min(100, 100 - avgComplexity * 3));

		const allIssues = results.flatMap((r) => r.issues);
		const criticalCount = allIssues.filter(
			(i) => i.severity === "critical",
		).length;
		const warningCount = allIssues.filter(
			(i) => i.severity === "warning",
		).length;

		const codeQualityScore = Math.max(
			0,
			100 - criticalCount * 10 - warningCount * 3,
		);

		const overall = Math.round(
			avgMaintainability * 0.4 + complexityScore * 0.3 + codeQualityScore * 0.3,
		);

		return {
			overall: Math.round(overall),
			maintainability: Math.round(avgMaintainability),
			architecture: 70, // TODO
			codeQuality: Math.round(codeQualityScore),
			complexity: Math.round(complexityScore),
		};
	}

	/**
	 * 相対パスを取得
	 */
	private getRelativePath(filePath: string, rootPath?: string): string {
		if (!rootPath) return filePath;

		const path = require("path");
		return path.relative(rootPath, filePath);
	}

	/**
	 * 平均値
	 */
	private average(numbers: number[]): number {
		if (numbers.length === 0) return 0;
		return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
	}

	/**
	 * 中央値
	 */
	private median(numbers: number[]): number {
		if (numbers.length === 0) return 0;

		const sorted = [...numbers].sort((a, b) => a - b);
		const mid = Math.floor(sorted.length / 2);

		if (sorted.length % 2 === 0) {
			return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
		}

		return sorted[mid] ?? 0;
	}
}
