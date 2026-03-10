import { FileUtils } from '@utils/FileUtils';
import { Logger } from '@utils/Logger';
import { glob } from 'fast-glob';
import fs from 'fs-extra';
import path from 'path';
import type { AuditConfig, SourceFile } from '@/types';

const logger = new Logger({ prefix: 'FileScanner' });

export interface ScanOptions {
	rootPath: string;
	include?: string[];
	exclude?: string[];
	followSymlinks?: boolean;
	maxFileSize?: number; // bytes
}

export class FileScanner {
	private options: Required<ScanOptions>;

	constructor(options: ScanOptions) {
		this.options = {
			rootPath: path.resolve(options.rootPath),
			include: options.include ?? this.getDefaultIncludePatterns(),
			exclude: options.exclude ?? this.getDefaultExcludePatterns(),
			followSymlinks: options.followSymlinks ?? false,
			maxFileSize: options.maxFileSize ?? 5 * 1024 * 1024, // 5MB
		};
	}

	/**
	 * リポジトリをスキャンしてソースファイルを取得
	 */
	async scan(): Promise<SourceFile[]> {
		logger.debug(`Scanning: ${this.options.rootPath}`);

		// 1. .gitignore を読み込み
		const gitignorePatterns = await this.loadGitignore();
		const allExcludePatterns = [
			...this.options.exclude,
			...gitignorePatterns,
		];

		// 2. ファイルを検索
		const filePaths = await this.findFiles(allExcludePatterns);

		logger.debug(`Found ${filePaths.length} files`);

		// 3. SourceFile に変換
		const sourceFiles: SourceFile[] = [];

		for (const filePath of filePaths) {
			try {
				const sourceFile = await this.loadSourceFile(filePath);
				if (sourceFile) {
					sourceFiles.push(sourceFile);
				}
			} catch (error) {
				logger.warn(`Failed to load ${filePath}: ${error}`);
			}
		}

		logger.debug(`Loaded ${sourceFiles.length} source files`);

		return sourceFiles;
	}

	/**
	 * ファイルを検索
	 */
	private async findFiles(excludePatterns: string[]): Promise<string[]> {
		const files = await glob(this.options.include, {
			cwd: this.options.rootPath,
			ignore: excludePatterns,
			absolute: true,
			onlyFiles: true,
			followSymbolicLinks: this.options.followSymlinks,
			dot: false, // .で始まるファイルを除外
		});

		return files;
	}

	/**
	 * SourceFile に変換
	 */
	private async loadSourceFile(filePath: string): Promise<SourceFile | null> {
		// 言語判定
		const language = FileUtils.getLanguage(filePath);
		if (!language) {
			return null;
		}

		// ファイルサイズチェック
		const stats = await fs.stat(filePath);
		if (stats.size > this.options.maxFileSize) {
			logger.warn(
				`File too large (${FileUtils.formatSize(stats.size)}): ${filePath}`
			);
			return null;
		}

		// 内容を読み込み
		const content = await fs.readFile(filePath, 'utf-8');

		return {
			path: filePath,
			content,
			language,
			size: stats.size,
			lines: content.split('\n').length,
		};
	}

	/**
	 * .gitignore を読み込み
	 */
	private async loadGitignore(): Promise<string[]> {
		const gitignorePath = path.join(this.options.rootPath, '.gitignore');

		if (!(await fs.pathExists(gitignorePath))) {
			return [];
		}

		try {
			const content = await fs.readFile(gitignorePath, 'utf-8');
			const patterns = content
				.split('\n')
				.map(line => line.trim())
				.filter(line => line && !line.startsWith('#'))
				.map(pattern => {
					// .gitignore のパターンを glob パターンに変換
					if (pattern.endsWith('/')) {
						return pattern + '**';
					}
					return pattern;
				});

			logger.debug(`Loaded ${patterns.length} patterns from .gitignore`);
			return patterns;
		} catch (error) {
			logger.warn(`Failed to read .gitignore: ${error}`);
			return [];
		}
	}

	/**
	 * .codemalletrc.json を読み込み
	 */
	static async loadConfig(rootPath: string): Promise<Partial<AuditConfig> | null> {
		const configPath = path.join(rootPath, '.codemalletrc.json');

		if (!(await fs.pathExists(configPath))) {
			return null;
		}

		try {
			const content = await fs.readFile(configPath, 'utf-8');
			const config = JSON.parse(content);
			logger.debug(`Loaded config from ${configPath}`);
			return config;
		} catch (error) {
			logger.warn(`Failed to load config: ${error}`);
			return null;
		}
	}

	/**
	 * デフォルトの include パターン
	 */
	private getDefaultIncludePatterns(): string[] {
		return [
			'**/*.ts',
			'**/*.tsx',
			'**/*.js',
			'**/*.jsx',
		];
	}

	/**
	 * デフォルトの exclude パターン
	 */
	private getDefaultExcludePatterns(): string[] {
		return [
			'**/node_modules/**',
			'**/dist/**',
			'**/build/**',
			'**/coverage/**',
			'**/.next/**',
			'**/.nuxt/**',
			'**/out/**',
			'**/*.min.js',
			'**/*.bundle.js',
			'**/*.test.ts',
			'**/*.test.tsx',
			'**/*.test.js',
			'**/*.test.jsx',
			'**/*.spec.ts',
			'**/*.spec.tsx',
			'**/*.spec.js',
			'**/*.spec.jsx',
			'**/__tests__/**',
			'**/__mocks__/**',
		];
	}

	/**
	 * 統計情報を取得
	 */
	getStats(sourceFiles: SourceFile[]): {
		totalFiles: number;
		totalLines: number;
		totalSize: number;
		byLanguage: Record<string, number>;
	} {
		const stats = {
			totalFiles: sourceFiles.length,
			totalLines: 0,
			totalSize: 0,
			byLanguage: {} as Record<string, number>,
		};

		for (const file of sourceFiles) {
			stats.totalLines += file.lines;
			stats.totalSize += file.size;
			stats.byLanguage[file.language] = (stats.byLanguage[file.language] ?? 0) + 1;
		}

		return stats;
	}
}