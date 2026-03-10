import chalk from "chalk";

export enum LogLevel {
	DEBUG = 0,
	INFO = 1,
	WARN = 2,
	ERROR = 3,
}

export interface LoggerOptions {
	level: LogLevel;
	prefix?: string;
	timestamp?: boolean;
}

export class Logger {
	private level: LogLevel;
	private prefix: string;
	private timestamp: boolean;

	constructor(options: Partial<LoggerOptions> = {}) {
		this.level = options.level ?? LogLevel.INFO;
		this.prefix = options.prefix ?? "";
		this.timestamp = options.timestamp ?? false;
	}

	private format(level: string, message: string): string {
		const parts: string[] = [];

		if (this.timestamp) {
			parts.push(chalk.gray(`[${new Date().toISOString()}]`));
		}

		if (this.prefix) {
			parts.push(chalk.cyan(`[${this.prefix}]`));
		}

		parts.push(`[${level}]`);
		parts.push(message);

		return parts.join(" ");
	}

	debug(message: string, ...args: any[]): void {
		if (this.level <= LogLevel.DEBUG) {
			console.log(this.format(chalk.gray("DEBUG"), message), ...args);
		}
	}

	info(message: string, ...args: any[]): void {
		if (this.level <= LogLevel.INFO) {
			console.log(this.format(chalk.blue("INFO"), message), ...args);
		}
	}

	success(message: string, ...args: any[]): void {
		if (this.level <= LogLevel.INFO) {
			console.log(this.format(chalk.green("SUCCESS"), message), ...args);
		}
	}

	warn(message: string, ...args: any[]): void {
		if (this.level <= LogLevel.WARN) {
			console.warn(this.format(chalk.yellow("WARN"), message), ...args);
		}
	}

	error(message: string, ...args: any[]): void {
		if (this.level <= LogLevel.ERROR) {
			console.error(this.format(chalk.red("ERROR"), message), ...args);
		}
	}

	// スピナーと組み合わせて使用
	static createSpinner(text: string) {
		return {
			text,
			start: () => console.log(chalk.blue("⏳"), text),
			succeed: (msg?: string) => console.log(chalk.green("✓"), msg ?? text),
			fail: (msg?: string) => console.log(chalk.red("✗"), msg ?? text),
			warn: (msg?: string) => console.log(chalk.yellow("⚠"), msg ?? text),
		};
	}
}

// デフォルトエクスポート
export const logger = new Logger();
