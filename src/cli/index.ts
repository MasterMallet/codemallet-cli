#!/usr/bin/env node

import { ComplexityAnalyzer } from '@core/analyzers/ComplexityAnalyzer';
import {ConsoleReporter} from "@core/reporters/ConsoleReporter";
import {JSONReporter} from "@core/reporters/JSONReporter";
import { FileScanner } from '@core/scanner/FileScanner';
import { Logger } from '@utils/Logger';
import chalk from 'chalk';
import { Command } from 'commander';
import ora from 'ora';

const logger = new Logger({ prefix: 'ai-audit' });

const program = new Command();

program
	.name('codemallet')
	.description('AI-powered code quality audit tool - Hammer your code into shape')
	.version('0.1.0');

program
	.command('scan')
	.description('Scan repository for code quality issues')
	.option('-p, --path <path>', 'Path to scan', process.cwd())
	.option('--max-complexity <number>', 'Maximum allowed complexity', '15')
	.option('--detailed', 'Show detailed analysis', false)
	.option('--no-warnings', 'Hide warnings (show only critical issues)', false)
	.option('--json', 'Output as JSON', false)
	.option('-o, --output <file>', 'Output file (for JSON)', undefined)
	.action(async (options) => {
		console.log(chalk.bold.blue('\n🔨 CodeMallet CLI\n'));

		try {
			// 設定ファイルを読み込み
			const config = await FileScanner.loadConfig(options.path);

			// FileScanner でファイルを検索
			const scanner = new FileScanner({
				rootPath: options.path,
				...(config?.include ? { include: config.include } : {}),
				...(config?.exclude ? { exclude: config.exclude } : {}),
			});

			const scanSpinner = ora({
				text: 'Scanning files...',
				color: 'cyan',
			}).start();

			const sourceFiles = await scanner.scan();
			const stats = scanner.getStats(sourceFiles);

			scanSpinner.succeed(
				`Found ${chalk.cyan(stats.totalFiles)} files ` +
				`(${chalk.gray(stats.totalLines.toLocaleString() + ' lines')})`
			);

			if (sourceFiles.length === 0) {
				logger.warn('No files found to analyze');
				process.exit(0);
			}

			// ComplexityAnalyzer で解析
			const analyzer = new ComplexityAnalyzer({
				maxComplexity: parseInt(options.maxComplexity),
				warningComplexity: config?.thresholds?.complexity?.warning ?? 10,
			});

			const analysisSpinner = ora({
				text: `Analyzing ${sourceFiles.length} files...`,
				color: 'cyan',
			}).start();

			const results = await Promise.all(
				sourceFiles.map(file => analyzer.analyze(file))
			);

			analysisSpinner.succeed(chalk.green('Analysis complete'));

			// JSON出力
			if (options.json) {
				const jsonReporter = new JSONReporter();

				if (options.output) {
					await jsonReporter.writeToFile(results, options.output, {
						pretty: true,
						rootPath: options.path,
					});
					console.log(chalk.green(`\n✓ Report saved to ${options.output}\n`));
				} else {
					const json = jsonReporter.report(results, {
						pretty: true,
						rootPath: options.path,
					});
					console.log(json);
				}
			} else {
				// Console出力
				const reporter = new ConsoleReporter({
					detailed: options.detailed,
					showWarnings: options.warnings,
				});

				reporter.report(results);
			}

			// 終了コード
			const allIssues = results.flatMap(r => r.issues);
			const criticalIssues = allIssues.filter(i => i.severity === 'critical');
			const warningIssues = allIssues.filter(i => i.severity === 'warning');

			if (criticalIssues.length > 0) {
				process.exit(1);
			} else if (warningIssues.length > 0) {
				process.exit(0);
			} else {
				process.exit(0);
			}
		} catch (error) {
			logger.error('Scan failed:', error);
			process.exit(1);
		}
	});

program.parse();