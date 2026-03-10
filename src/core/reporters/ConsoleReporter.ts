import type { ComplexityAnalysisResult } from "@core/analyzers/ComplexityAnalyzer";
import chalk from "chalk";
import type { Issue, QualityScores } from "@/types";

export interface ConsoleReportOptions {
	detailed: boolean;
	showWarnings: boolean;
	maxIssues?: number;
	maxFunctions?: number;
}

export class ConsoleReporter {
	private options: ConsoleReportOptions;

	constructor(options: Partial<ConsoleReportOptions> = {}) {
		this.options = {
			detailed: options.detailed ?? false,
			showWarnings: options.showWarnings ?? true,
			maxIssues: options.maxIssues ?? 10,
			maxFunctions: options.maxFunctions ?? 10,
		};
	}

	/**
	 * メインレポートを出力
	 */
	report(results: ComplexityAnalysisResult[]): void {
		console.log(); // 空行

		this.printHeader();
		this.printScoreBoard(results);
		this.printMetrics(results);
		this.printIssues(results);

		if (this.options.detailed) {
			this.printTopComplexFunctions(results);
		}

		this.printTechnicalDebt(results);
		this.printFooter(results);

		console.log(); // 空行
	}

	/**
	 * ヘッダー
	 */
	private printHeader(): void {
		const width = 60;
		const title = "  AI CODE AUDIT REPORT  ";
		const padding = Math.floor((width - title.length) / 2);

		console.log(chalk.bold.blue("┌" + "─".repeat(width) + "┐"));
		console.log(
			chalk.bold.blue("│") +
				" ".repeat(padding) +
				chalk.bold.white(title) +
				" ".repeat(width - padding - title.length) +
				chalk.bold.blue("│"),
		);
		console.log(chalk.bold.blue("└" + "─".repeat(width) + "┘"));
		console.log();
	}

	/**
	 * スコアボード（視覚的なバー表示）
	 */
	private printScoreBoard(results: ComplexityAnalysisResult[]): void {
		const scores = this.calculateScores(results);

		console.log(chalk.bold("📊 Quality Scores"));
		console.log(chalk.gray("━".repeat(60)));
		console.log();

		// Overall Score
		const overallColor = this.getScoreColor(scores.overall);
		const overallEmoji = this.getScoreEmoji(scores.overall);

		console.log(
			"  " +
				chalk.bold("Overall Score: ") +
				overallColor(scores.overall.toString().padStart(3)) +
				chalk.gray("/100 ") +
				overallEmoji,
		);
		console.log();

		// Individual scores with progress bars
		this.printScoreBar("Maintainability", scores.maintainability);
		this.printScoreBar("Complexity", scores.complexity);
		this.printScoreBar("Code Quality", scores.codeQuality);

		console.log();
	}

	/**
	 * スコアバーを描画
	 */
	private printScoreBar(label: string, score: number): void {
		const safeScore =
			isNaN(score) || score === undefined || score === null ? 0 : score;
		const barWidth = 30;
		const filledWidth = Math.round((safeScore / 100) * barWidth);
		const emptyWidth = barWidth - filledWidth;

		const color = this.getScoreColor(safeScore);
		const bar =
			color("█".repeat(filledWidth)) + chalk.gray("░".repeat(emptyWidth));

		console.log(
			"  " +
				label.padEnd(18) +
				color(safeScore.toString().padStart(3)) +
				"  " +
				bar,
		);
	}

	/**
	 * メトリクス表示
	 */
	private printMetrics(results: ComplexityAnalysisResult[]): void {
		const metrics = this.aggregateMetrics(results);

		console.log(chalk.bold("📈 Repository Metrics"));
		console.log(chalk.gray("━".repeat(60)));
		console.log();

		const metricsData = [
			["Files analyzed", metrics.filesAnalyzed.toString()],
			["Total lines", metrics.totalLines.toLocaleString()],
			["Average complexity", metrics.avgComplexity.toFixed(1)],
			["Max complexity", metrics.maxComplexity.toString()],
			["Functions analyzed", metrics.totalFunctions.toString()],
			["High complexity functions", metrics.highComplexityCount.toString()],
		];

		// 2列レイアウト
		for (let i = 0; i < metricsData.length; i += 2) {
			const left = metricsData[i];
			const right = metricsData[i + 1];

			if (left) {
				process.stdout.write(
					"  " +
						chalk.gray(left[0]?.padEnd(20)) +
						chalk.cyan(left[1]?.padStart(8)),
				);
			}

			if (right) {
				process.stdout.write(
					"    " +
						chalk.gray(right[0]?.padEnd(20)) +
						chalk.cyan(right[1]?.padStart(8)),
				);
			}

			console.log();
		}

		console.log();
	}

	/**
	 * Issues表示
	 */
	private printIssues(results: ComplexityAnalysisResult[]): void {
		const allIssues = results.flatMap((r) => r.issues);
		const criticalIssues = allIssues.filter((i) => i.severity === "critical");
		const warningIssues = allIssues.filter((i) => i.severity === "warning");

		console.log(chalk.bold("🚨 Issues"));
		console.log(chalk.gray("━".repeat(60)));
		console.log();

		// Issue summary
		console.log(
			"  " +
				chalk.red("Critical: ") +
				chalk.bold.red(criticalIssues.length) +
				"    " +
				chalk.yellow("Warnings: ") +
				chalk.bold.yellow(warningIssues.length) +
				"    " +
				chalk.gray("Total: ") +
				chalk.bold(allIssues.length),
		);
		console.log();

		// Critical issues詳細
		if (criticalIssues.length > 0) {
			console.log(chalk.bold.red("  Critical Issues:"));
			console.log();

			const maxToShow = Math.min(
				criticalIssues.length,
				this.options.maxIssues ?? 10,
			);

			criticalIssues.slice(0, maxToShow).forEach((issue, index) => {
				this.printIssue(issue, index + 1);
			});

			if (criticalIssues.length > maxToShow) {
				console.log(
					chalk.gray(
						`    ... and ${criticalIssues.length - maxToShow} more critical issues`,
					),
				);
				console.log();
			}
		}

		// Warnings（オプション）
		if (this.options.showWarnings && warningIssues.length > 0) {
			console.log(chalk.bold.yellow("  Warnings:"));
			console.log();

			const maxToShow = Math.min(warningIssues.length, 3);

			warningIssues.slice(0, maxToShow).forEach((issue, index) => {
				this.printIssue(issue, index + 1, true);
			});

			if (warningIssues.length > maxToShow) {
				console.log(
					chalk.gray(
						`    ... and ${warningIssues.length - maxToShow} more warnings`,
					),
				);
				console.log();
			}
		}
	}

	/**
	 * 個別のIssue表示
	 */
	private printIssue(issue: Issue, index: number, isWarning = false): void {
		const icon = isWarning ? chalk.yellow("⚠") : chalk.red("✖");
		const color = isWarning ? chalk.yellow : chalk.red;

		console.log(`  ${icon} ${chalk.bold(`${index}. ${issue.title}`)}`);

		// ファイル情報
		const relativePath = this.shortenPath(issue.file);
		console.log(
			`    ${chalk.gray("File:")} ${chalk.cyan(relativePath)}${issue.line ? chalk.gray(`:${issue.line}`) : ""}`,
		);

		// 説明
		if (issue.description) {
			console.log(`    ${chalk.gray(issue.description)}`);
		}

		// メタデータ
		const metadata: string[] = [];
		if (issue.metadata.complexity) {
			metadata.push(
				chalk.gray("Complexity: ") +
					color(issue.metadata.complexity.toString()),
			);
		}
		if (issue.metadata.lines) {
			metadata.push(
				chalk.gray("Lines: ") + color(issue.metadata.lines.toString()),
			);
		}
		if (issue.metadata.estimatedEffort) {
			metadata.push(
				chalk.gray("Effort: ") +
					chalk.yellow(`${issue.metadata.estimatedEffort.toFixed(1)}h`),
			);
		}

		if (metadata.length > 0) {
			console.log(`    ${metadata.join("  |  ")}`);
		}

		console.log();
	}

	/**
	 * Top Complex Functions
	 */
	private printTopComplexFunctions(results: ComplexityAnalysisResult[]): void {
		const allFunctions = results.flatMap((r) =>
			r.functions.map((f) => ({
				...f,
				file: r.file.path,
			})),
		);

		allFunctions.sort((a, b) => b.complexity - a.complexity);

		const topFunctions = allFunctions.slice(0, this.options.maxFunctions ?? 10);

		if (topFunctions.length === 0) return;

		console.log(chalk.bold("🎯 Most Complex Functions"));
		console.log(chalk.gray("━".repeat(60)));
		console.log();

		topFunctions.forEach((fn, index) => {
			const complexityColor =
				fn.complexity > 15
					? chalk.red
					: fn.complexity > 10
						? chalk.yellow
						: chalk.green;

			const medal = index < 3 ? ["🥇", "🥈", "🥉"][index] : "  ";

			console.log(
				`  ${medal} ${(index + 1).toString().padStart(2)}.`,
				chalk.bold(fn.name.padEnd(30)),
				complexityColor(fn.complexity.toString().padStart(3)),
			);

			const relativePath = this.shortenPath(fn.file);
			console.log(
				`      ${chalk.gray(relativePath)}${chalk.gray(`:${fn.line}`)}  ` +
					chalk.gray(`(${fn.length} lines)`),
			);
			console.log();
		});
	}

	/**
	 * Technical Debt
	 */
	private printTechnicalDebt(results: ComplexityAnalysisResult[]): void {
		const allIssues = results.flatMap((r) => r.issues);
		const totalDebt = allIssues.reduce(
			(sum, issue) => sum + (issue.metadata.estimatedEffort ?? 0),
			0,
		);

		const criticalDebt = allIssues
			.filter((i) => i.severity === "critical")
			.reduce((sum, issue) => sum + (issue.metadata.estimatedEffort ?? 0), 0);

		console.log(chalk.bold("⏱️  Technical Debt Estimate"));
		console.log(chalk.gray("━".repeat(60)));
		console.log();

		console.log(
			"  " +
				chalk.bold("Total: ") +
				chalk.yellow(`${totalDebt.toFixed(1)} hours`),
		);
		console.log(
			"  " +
				chalk.gray("Critical issues: ") +
				chalk.red(`${criticalDebt.toFixed(1)} hours`),
		);
		console.log(
			"  " +
				chalk.gray("Other issues: ") +
				chalk.yellow(`${(totalDebt - criticalDebt).toFixed(1)} hours`),
		);
		console.log();

		// Days estimate
		const workDays = Math.ceil(totalDebt / 8);
		if (workDays > 0) {
			console.log(
				"  " +
					chalk.gray(
						`Estimated effort: ~${workDays} work day${workDays > 1 ? "s" : ""}`,
					),
			);
			console.log();
		}
	}

	/**
	 * フッター
	 */
	private printFooter(results: ComplexityAnalysisResult[]): void {
		const allIssues = results.flatMap((r) => r.issues);
		const criticalIssues = allIssues.filter((i) => i.severity === "critical");
		const warningIssues = allIssues.filter((i) => i.severity === "warning");

		console.log(chalk.gray("━".repeat(60)));

		if (criticalIssues.length > 0) {
			console.log(
				chalk.red.bold("✗ Scan failed: ") +
					chalk.red(
						`${criticalIssues.length} critical issue${criticalIssues.length > 1 ? "s" : ""} found`,
					),
			);
		} else if (warningIssues.length > 0) {
			console.log(
				chalk.yellow.bold("⚠ Scan completed with warnings: ") +
					chalk.yellow(
						`${warningIssues.length} warning${warningIssues.length > 1 ? "s" : ""}`,
					),
			);
		} else {
			console.log(
				chalk.green.bold("✓ Scan completed successfully - No issues found!"),
			);
		}

		console.log();
		console.log(
			chalk.gray("  Run with ") +
				chalk.cyan("--detailed") +
				chalk.gray(" for more information"),
		);
	}

	/**
	 * スコア計算
	 */
	private calculateScores(results: ComplexityAnalysisResult[]): QualityScores {
		if (results.length === 0) {
			return {
				overall: 100,
				maintainability: 100,
				complexity: 100,
				architecture: 100,
				codeQuality: 100,
			};
		}

		const avgMaintainability =
			results.reduce((sum, r) => sum + (r.metrics?.maintainability ?? 0), 0) /
			results.length;

		// Complexity score: 100 - (avg complexity * penalty)
		const avgComplexity =
			results.reduce((sum, r) => sum + (r.metrics?.cyclomatic ?? 0), 0) /
			results.length;
		const complexityScore = Math.max(
			0,
			Math.min(100, 100 - (avgComplexity || 0) * 3),
		);

		// Code quality: based on issues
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

		// Overall: weighted average
		const overall = Math.round(
			avgMaintainability * 0.4 + complexityScore * 0.3 + codeQualityScore * 0.3,
		);

		return {
			overall: Math.round(overall),
			maintainability: Math.round(avgMaintainability),
			complexity: Math.round(complexityScore),
			architecture: 70, // TODO: 後で実装
			codeQuality: Math.round(codeQualityScore),
		};
	}

	/**
	 * メトリクス集計
	 */
	private aggregateMetrics(results: ComplexityAnalysisResult[]) {
		const allFunctions = results.flatMap((r) => r.functions || []);

		return {
			filesAnalyzed: results.length,
			totalLines: results.reduce((sum, r) => sum + (r.file?.lines ?? 0), 0),
			avgComplexity:
				results.reduce((sum, r) => sum + (r.metrics?.cyclomatic ?? 0), 0) /
				results.length,
			maxComplexity:
				allFunctions.length > 0
					? Math.max(...allFunctions.map((f) => f.complexity || 0))
					: 0,
			totalFunctions: allFunctions.length,
			highComplexityCount: allFunctions.filter((f) => (f.complexity || 0) > 15)
				.length,
		};
	}

	/**
	 * スコアに応じた色
	 */
	private getScoreColor(score: number): typeof chalk.green {
		if (score >= 80) return chalk.green;
		if (score >= 60) return chalk.yellow;
		return chalk.red;
	}

	/**
	 * スコアに応じた絵文字
	 */
	private getScoreEmoji(score: number): string {
		if (score >= 90) return "🎉";
		if (score >= 80) return "✅";
		if (score >= 70) return "🟢";
		if (score >= 60) return "🟡";
		if (score >= 50) return "🟠";
		return "🔴";
	}

	/**
	 * パスを短縮（見やすく）
	 */
	private shortenPath(path: string, maxLength = 50): string {
		if (path.length <= maxLength) return path;

		const parts = path.split("/");
		let shortened = parts[parts.length - 1] ?? "";
		let index = parts.length - 2;

		while (
			index >= 0 &&
			shortened.length + (parts[index]?.length ?? 0) + 4 < maxLength
		) {
			shortened = parts[index] + "/" + shortened;
			index--;
		}

		if (index >= 0) {
			shortened = ".../" + shortened;
		}

		return shortened;
	}
}
