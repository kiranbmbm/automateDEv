# Web App Generator Extension

Generate complete web applications from Jira descriptions, acceptance criteria, and Figma designs directly in VS Code.

## Features

- **File Upload**: Upload Jira descriptions, acceptance criteria, and Figma design files
- **React Generation**: Automatically generate React TypeScript applications
- **Component Generation**: Create React components based on Figma designs
- **Environment Validation**: Check for required dependencies and tools
- **Health Checks**: Verify the development environment setup
- **Analysis Tools**: Analyze generated applications for issues

## Requirements

- Node.js (v14 or later)
- npm (v6 or later)
- VS Code 1.85.0 or higher

## Installation

1. Install through VS Code Marketplace
2. Launch VS Code
3. Open Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`)
4. Type "Upload Files for Web App Generation" to start

## Usage

1. **Upload Files**:
   - Right-click on `.txt`, `.md`, or `.json` files in the explorer
   - Select "Upload Files for Web App Generation"
   - Or use the command palette to start the upload interface

2. **Generate Application**:
   - Once files are uploaded, click "Generate Web Application"
   - The extension will create a complete React TypeScript application

3. **Check Health**:
   - Use the "Check Environment Health" command to verify your setup
   - The extension will check Node.js, npm, and other dependencies

4. **Analyze Application**:
   - After generation, use "Analyze Application" to check for issues
   - Fix any reported problems using the provided suggestions

## Extension Development

1. Clone the repository
2. Run `npm install` in the terminal
3. Press `F5` to open a new window with the extension loaded
4. Run `npm run compile` to compile changes
5. Reload the extension to see changes

## Building VSIX

To create a VSIX package for the extension:

```bash
npm install -g @vscode/vsce
vsce package
```

## License

This extension is licensed under the MIT License.