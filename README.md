# CodeMallet CLI

> 🔨 Hammer your code into shape - Monitor code quality in the age of AI-assisted development

[![npm version](https://img.shields.io/npm/v/codemallet-cli.svg?style=flat-square)](https://www.npmjs.com/package/codemallet-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/node/v/codemallet-cli?style=flat-square)](https://nodejs.org)

CodeMallet CLI is a **command-line tool** that analyzes your codebase for design quality, complexity, and maintainability issues — especially useful when working with AI-generated code.

Think of it as your **code quality hammer** 🔨 - hammering out the dents in your codebase!

---

## ✨ Features

- 🔍 **Complexity Analysis** - Cyclomatic complexity for every function
- 📊 **Quality Scoring** - Overall health score with detailed breakdowns
- 🎯 **Smart Detection** - Identifies fat controllers, god objects, and anti-patterns
- ⏱️ **Technical Debt** - Estimates refactoring effort in hours
- 🎨 **Beautiful Reports** - Clean, colorful terminal output
- 📄 **JSON Export** - Perfect for CI/CD integration
- ⚡ **Lightning Fast** - Analyzes thousands of files in seconds
- 🔧 **Zero Config** - Works out of the box, customizable when needed

---

## 🚀 Quick Start

```bash
# Install globally
npm install -g codemallet-cli

# Run in your project
cd your-project
codemallet scan

# Or use with npx (no installation)
npx codemallet-cli scan
```

That's it! 🎉

---

## 📦 Installation

### Global Installation (Recommended)

```bash
npm install -g codemallet-cli
```

### Project-specific Installation

```bash
npm install --save-dev codemallet-cli
```

Then add to your `package.json`:

```json
{
  "scripts": {
    "audit": "codemallet scan"
  }
}
```

### Requirements

- Node.js 18 or higher
- npm 7 or higher

---

## 📖 Usage

### Basic Scan

```bash
# Scan current directory
codemallet scan

# Scan specific path
codemallet scan --path ./src

# Show detailed analysis
codemallet scan --detailed
```

### JSON Output (for CI/CD)

```bash
# Output JSON to stdout
codemallet scan --json

# Save to file
codemallet scan --json -o audit-report.json
```

### Custom Thresholds

```bash
# Set maximum complexity threshold
codemallet scan --max-complexity 20
```

---

## 🔄 CI/CD Integration

### GitHub Actions

```yaml
name: Code Quality Audit

on: [pull_request, push]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npx codemallet-cli scan --json -o report.json
```

---

## 📊 Understanding the Metrics

### Complexity Calculation

CodeMallet uses **Cyclomatic Complexity**:

```
Complexity = Decision points + 1

Decision points: if, loops, switch, &&, ||, catch
```

### Score Ranges

| Score | Grade | Meaning |
|-------|-------|---------|
| 90-100 | 🎉 Excellent | High quality |
| 80-89 | ✅ Good | Minor improvements |
| 70-79 | 🟢 Fair | Some refactoring needed |
| 60-69 | 🟡 Poor | Significant issues |
| 0-59 | 🔴 Critical | Major refactoring needed |

---

## 🛠️ Development

```bash
# Clone repository
git clone https://github.com/MasterMallet/codemallet-cli.git
cd codemallet-cli

# Install dependencies
npm install

# Run in development mode
npm run dev scan -- --path ./tests/fixtures/sample-repo

# Run tests
npm test

# Build
npm run build
```

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details.

---

## 📝 License

MIT © [MasterMallet](https://github.com/MasterMallet)

---

<div align="center">

**Made with ❤️ by developers who care about code quality**

**🔨 Hammer your code into shape with CodeMallet CLI**

[Get Started](#-quick-start) · [GitHub](https://github.com/MasterMallet/codemallet-cli) · [Issues](https://github.com/MasterMallet/codemallet-cli/issues)

</div>