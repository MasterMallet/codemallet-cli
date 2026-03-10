import { glob } from "fast-glob";
import fs from "fs-extra";
import path from "path";
import type { SourceFile, SupportedLanguage } from "@/types";

export class FileUtils {
	/**
	 * ファイルが存在するかチェック
	 */
	static exists(filePath: string): boolean {
		return fs.existsSync(filePath);
	}

	/**
	 * ファイルを読み込む
	 */
	static async readFile(filePath: string): Promise<string> {
		return fs.readFile(filePath, "utf-8");
	}

	/**
	 * ファイルに書き込む
	 */
	static async writeFile(filePath: string, content: string): Promise<void> {
		await fs.ensureDir(path.dirname(filePath));
		await fs.writeFile(filePath, content, "utf-8");
	}

	/**
	 * ディレクトリを作成
	 */
	static async ensureDir(dirPath: string): Promise<void> {
		await fs.ensureDir(dirPath);
	}

	/**
	 * Globパターンでファイルを検索
	 */
	static async findFiles(
		patterns: string[],
		options?: {
			cwd?: string;
			ignore?: string[];
		},
	): Promise<string[]> {
		return glob(patterns, {
			cwd: options?.cwd ?? process.cwd(),
			ignore: options?.ignore ?? [],
			absolute: true,
			onlyFiles: true,
		});
	}

	/**
	 * ファイルの拡張子から言語を判定
	 */
	static getLanguage(filePath: string): SupportedLanguage | null {
		const ext = path.extname(filePath).toLowerCase();

		const languageMap: Record<string, SupportedLanguage> = {
			".ts": "typescript",
			".tsx": "tsx",
			".js": "javascript",
			".jsx": "jsx",
		};

		return languageMap[ext] ?? null;
	}

	/**
	 * ファイルをSourceFileオブジェクトに変換
	 */
	static async toSourceFile(filePath: string): Promise<SourceFile | null> {
		const language = FileUtils.getLanguage(filePath);
		if (!language) return null;

		const content = await FileUtils.readFile(filePath);
		const stats = await fs.stat(filePath);

		return {
			path: filePath,
			content,
			language,
			size: stats.size,
			lines: content.split("\n").length,
		};
	}

	/**
	 * 相対パスを取得
	 */
	static getRelativePath(from: string, to: string): string {
		return path.relative(from, to);
	}

	/**
	 * ファイルサイズを人間が読みやすい形式に
	 */
	static formatSize(bytes: number): string {
		const units = ["B", "KB", "MB", "GB"];
		let size = bytes;
		let unitIndex = 0;

		while (size >= 1024 && unitIndex < units.length - 1) {
			size /= 1024;
			unitIndex++;
		}

		return `${size.toFixed(1)} ${units[unitIndex]}`;
	}

	/**
	 * 行数をカウント（コード、コメント、空行）
	 */
	static countLines(content: string): {
		total: number;
		code: number;
		comment: number;
		blank: number;
	} {
		const lines = content.split("\n");

		let code = 0;
		let comment = 0;
		let blank = 0;
		let inBlockComment = false;

		for (const line of lines) {
			const trimmed = line.trim();

			if (trimmed === "") {
				blank++;
			} else if (trimmed.startsWith("//")) {
				comment++;
			} else if (trimmed.startsWith("/*")) {
				comment++;
				inBlockComment = true;
			} else if (trimmed.endsWith("*/")) {
				comment++;
				inBlockComment = false;
			} else if (inBlockComment) {
				comment++;
			} else {
				code++;
			}
		}

		return {
			total: lines.length,
			code,
			comment,
			blank,
		};
	}

	/**
	 * .gitignore スタイルのパターンマッチング
	 */
	static shouldIgnore(filePath: string, patterns: string[]): boolean {
		const relativePath = path.relative(process.cwd(), filePath);

		for (const pattern of patterns) {
			// シンプルなマッチング実装
			if (pattern.includes("*")) {
				const regex = new RegExp(
					"^" + pattern.replace(/\*/g, ".*").replace(/\?/g, ".") + "$",
				);
				if (regex.test(relativePath)) return true;
			} else if (relativePath.includes(pattern)) {
				return true;
			}
		}

		return false;
	}
}
