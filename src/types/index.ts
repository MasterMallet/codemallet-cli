/**
 * Core type definitions for AI Code Audit
 */

// ========================================
// File & Source Code
// ========================================

export interface SourceFile {
	path: string;
	content: string;
	language: SupportedLanguage;
	size: number;
	lines: number;
}

export type SupportedLanguage = "typescript" | "javascript" | "tsx" | "jsx";

// ========================================
// Analysis Results
// ========================================

export interface AnalysisResult {
	repository: RepositoryInfo;
	files: FileAnalysis[];
	metrics: AggregatedMetrics;
	issues: Issue[];
	scores: QualityScores;
	technicalDebt: TechnicalDebt;
	timestamp: Date;
}

export interface RepositoryInfo {
	path: string;
	files: number;
	loc: number;
	languages: Record<SupportedLanguage, number>;
}

export interface FileAnalysis {
	file: SourceFile;
	complexity: ComplexityMetrics;
	duplication?: DuplicationInfo;
	dependencies: DependencyInfo;
	issues: Issue[];
}

// ========================================
// Metrics
// ========================================

export interface ComplexityMetrics {
	cyclomatic: number;
	cognitive?: number;
	halstead?: HalsteadMetrics;
	maintainability: number;
}

export interface HalsteadMetrics {
	vocabulary: number;
	length: number;
	volume: number;
	difficulty: number;
	effort: number;
}

export interface DuplicationInfo {
	blocks: DuplicateBlock[];
	ratio: number; // 0-1
	lines: number;
}

export interface DuplicateBlock {
	file1: string;
	file2: string;
	startLine1: number;
	endLine1: number;
	startLine2: number;
	endLine2: number;
	lines: number;
	similarity: number; // 0-1
	tokens: string[];
}

export interface DependencyInfo {
	imports: ImportStatement[];
	exports: ExportStatement[];
	depth: number;
	circular: CircularDependency[];
}

export interface ImportStatement {
	source: string;
	specifiers: string[];
	type: "named" | "default" | "namespace";
}

export interface ExportStatement {
	name: string;
	type: "named" | "default";
}

export interface CircularDependency {
	chain: string[];
	severity: "critical" | "warning";
}

export interface AggregatedMetrics {
	complexity: {
		average: number;
		max: number;
		median: number;
		highComplexityFiles: number;
	};
	duplication: {
		totalBlocks: number;
		ratio: number;
		duplicatedLines: number;
	};
	dependencies: {
		totalImports: number;
		circularCount: number;
		maxDepth: number;
		averageDepth: number;
	};
	codeSize: {
		totalLines: number;
		codeLines: number;
		commentLines: number;
		blankLines: number;
	};
}

// ========================================
// Issues & Patterns
// ========================================

export interface Issue {
	id: string;
	severity: IssueSeverity;
	type: IssueType;
	category: IssueCategory;
	file: string;
	line?: number;
	column?: number;
	title: string;
	description: string;
	suggestion?: string;
	metadata: IssueMetadata;
}

export type IssueSeverity = "critical" | "warning" | "info";

export type IssueType =
	| "fat-controller"
	| "fat-service"
	| "god-object"
	| "long-method"
	| "deep-nesting"
	| "circular-dependency"
	| "high-complexity"
	| "code-duplication"
	| "large-file"
	| "magic-number"
	| "naming-convention";

export type IssueCategory =
	| "design"
	| "complexity"
	| "duplication"
	| "maintainability"
	| "architecture";

export interface IssueMetadata {
	complexity?: number;
	lines?: number;
	estimatedEffort?: number; // hours
	relatedFiles?: string[];
}

// ========================================
// Scoring
// ========================================

export interface QualityScores {
	overall: number; // 0-100
	maintainability: number; // 0-100
	complexity: number; // 0-100
	architecture: number; // 0-100
	codeQuality: number; // 0-100
	testCoverage?: number; // 0-100
}

export interface TechnicalDebt {
	totalHours: number;
	breakdown: {
		complexity: number;
		duplication: number;
		architecture: number;
		maintainability: number;
	};
	trend?: "increasing" | "decreasing" | "stable";
}

// ========================================
// Configuration
// ========================================

export interface AuditConfig {
	version: string;
	include: string[];
	exclude: string[];
	thresholds: Thresholds;
	rules: RuleConfig;
	ai?: AIConfig;
	plugins?: string[];
}

export interface Thresholds {
	complexity: {
		max: number;
		warning: number;
	};
	duplication: {
		max: number; // percentage
		warning: number;
	};
	dependencies: {
		maxDepth: number;
		circularAllowed: number;
	};
	fileSize: {
		max: number; // lines
		warning: number;
	};
}

export interface RuleConfig {
	[ruleName: string]: "error" | "warning" | "info" | "off";
}

export interface AIConfig {
	enabled: boolean;
	provider: "anthropic" | "openai";
	model: string;
	apiKey?: string;
	analysisLevel: "basic" | "standard" | "deep";
}

// ========================================
// AI Analysis
// ========================================

export interface AIReview {
	issues: AIIssue[];
	suggestions: RefactorSuggestion[];
	insights: AIInsight[];
	confidence: number; // 0-1
}

export interface AIIssue {
	type: string;
	severity: IssueSeverity;
	file: string;
	description: string;
	suggestion: string;
	effort: number; // hours
	impact: "low" | "medium" | "high";
}

export interface RefactorSuggestion {
	id: string;
	strategy: RefactorStrategy;
	file: string;
	title: string;
	description: string;
	steps: RefactorStep[];
	impact: RefactorImpact;
	codeChanges?: CodeChange[];
}

export type RefactorStrategy =
	| "extract-method"
	| "extract-class"
	| "extract-service"
	| "move-method"
	| "inline-method"
	| "replace-conditional"
	| "introduce-parameter-object";

export interface RefactorStep {
	order: number;
	action: string;
	description: string;
	code?: string;
}

export interface RefactorImpact {
	complexityBefore: number;
	complexityAfter: number;
	linesAdded: number;
	linesRemoved: number;
	filesAffected: string[];
	debtReduction: number; // hours
	confidence: number; // 0-1
}

export interface CodeChange {
	file: string;
	type: "create" | "modify" | "delete";
	before?: string;
	after?: string;
	diff?: string;
}

export interface AIInsight {
	type: "design-pattern" | "best-practice" | "performance" | "security";
	severity: IssueSeverity;
	description: string;
	recommendation: string;
	files?: string[];
}

// ========================================
// Reporting
// ========================================

export interface ReportOptions {
	format: "console" | "json" | "html" | "ci";
	detailed: boolean;
	includeAI: boolean;
	output?: string;
}

export interface ConsoleReportOptions extends ReportOptions {
	format: "console";
	colors: boolean;
	verbose: boolean;
}

export interface JSONReportOptions extends ReportOptions {
	format: "json";
	pretty: boolean;
}

// ========================================
// Plugin System (Future)
// ========================================

export interface AnalyzerPlugin {
	name: string;
	version: string;
	analyze(files: SourceFile[]): Promise<Issue[]>;
}

export interface RulePlugin {
	name: string;
	version: string;
	check(ast: any, file: SourceFile): Issue[];
}
