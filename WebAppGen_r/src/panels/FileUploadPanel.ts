import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { exec } from 'child_process';

// Types
interface WebviewMessage {
    command: 'generateApp' | 'checkHealth' | 'analyzeApplication' | 'setAIModel';
    payload?: any;
}

interface ServiceHealth {
    service: string;
    status: 'healthy' | 'unhealthy';
}

type AIModel = 'gpt-4' | 'gpt-3.5-turbo' | 'codex';

// Enhanced exec with proper error handling
const execAsync = (command: string, options: any = {}) => {
    return new Promise<string>((resolve, reject) => {
        exec(command, { maxBuffer: 1024 * 1024 * 10, ...options }, (error, stdout, stderr) => {
            if (error) {
                const errorDetails = {
                    command,
                    error: error.message,
                    stdout: stdout?.toString(),
                    stderr: stderr?.toString()
                };
                console.error('Command execution failed:', errorDetails);
                reject(new Error(`Command failed: ${error.message}\nStderr: ${stderr?.toString() || 'No stderr'}`));
                return;
            }
            resolve(stdout?.toString() || '');
        });
    });
};

/**
 * Manages the webview panel for file upload and application management
 */
export class FileUploadPanel {
    public static currentPanel: FileUploadPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionPath: string;
    private _disposables: vscode.Disposable[] = [];
    private _currentModel: AIModel = 'gpt-4';

    private constructor(panel: vscode.WebviewPanel, extensionPath: string) {
        this._panel = panel;
        this._extensionPath = extensionPath;

        this._update();
        this._setWebviewMessageListener();

        // Listen for when the panel is disposed
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
    }

    /**
     * Creates or reveals the panel
     */
    public static createOrShow(extensionPath: string) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;

        if (FileUploadPanel.currentPanel) {
            FileUploadPanel.currentPanel._panel.reveal(column);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'fileUpload',
            'Web App Generator',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.file(extensionPath)]
            }
        );

        FileUploadPanel.currentPanel = new FileUploadPanel(panel, extensionPath);
    }

    /**
     * Updates the webview content
     */
    private _update() {
        this._panel.webview.html = this._getWebviewContent();
    }

    /**
     * Sets up message listeners for the webview
     */
    private _setWebviewMessageListener() {
        this._panel.webview.onDidReceiveMessage(
            async (message: WebviewMessage) => {
                switch (message.command) {
                    case 'generateApp':
                        await this._handleFileUpload(message.payload);
                        break;
                    case 'checkHealth':
                        await this._checkServicesHealth();
                        break;
                    case 'analyzeApplication':
                        await this._analyzeAndFixApplication();
                        break;
                    case 'setAIModel':
                        this._currentModel = message.payload as AIModel;
                        break;
                }
            },
            null,
            this._disposables
        );
    }

    private async validateEnvironment(): Promise<void> {
        try {
            // Check Node.js and npm
            await execAsync('node --version');
            await execAsync('npm --version');
            
            // Check for create-react-app globally
            try {
                await execAsync('npx --yes create-react-app --version');
            } catch (error) {
                // If create-react-app is not found, we'll install it on demand
                console.log('create-react-app not found globally, will install on demand');
            }
        } catch (error) {
            throw new Error('Please ensure Node.js and npm are installed and available in your PATH');
        }
    }

    private async createReactApp(frontendPath: string): Promise<void> {
        try {
            // Clean up any existing directory
            if (fs.existsSync(frontendPath)) {
                await fs.promises.rm(frontendPath, { recursive: true, force: true });
            }

            console.log('Creating React application...');
            
            // Use create-react-app with TypeScript template
            const createReactResult = await execAsync(
                `npx --yes create-react-app "${frontendPath}" --template typescript`,
                { 
                    env: { 
                        ...process.env, 
                        FORCE_COLOR: 'true',
                        CI: 'true' // Prevents unnecessary prompts
                    }
                }
            );

            if (!fs.existsSync(path.join(frontendPath, 'package.json'))) {
                throw new Error('React project creation failed: package.json not found');
            }

            // Install additional dependencies
            console.log('Installing additional frontend dependencies...');
            await execAsync('npm install', { cwd: frontendPath });

        } catch (error: unknown) {
            console.error('Failed to create React app');
            if (error instanceof Error) {
                throw new Error(`Failed to create React app: ${error.message}`);
            }
            throw new Error('Failed to create React app: Unknown error occurred');
        }
    }

    private async _handleFileUpload(fileData: { name: string, content: string, type: string }[]): Promise<void> {
        try {
            // Validate files
            const hasJira = fileData.some(f => f.name.toLowerCase().includes('jira') || f.name.toLowerCase().includes('description'));
            const hasAcceptance = fileData.some(f => f.name.toLowerCase().includes('acceptance') || f.name.toLowerCase().includes('criteria'));
            const hasFigma = fileData.some(f => f.name.toLowerCase().includes('figma') || f.name.toLowerCase().includes('design'));

            if (!hasJira || !hasAcceptance || !hasFigma) {
                throw new Error('Missing required files. Please ensure you have uploaded Jira Description, Acceptance Criteria, and Figma Design files.');
            }

            // Validate environment first
            await this.validateEnvironment();
            
            // Get output path - using the extension path for now
            const outputPath = path.join(this._extensionPath, 'OuputWebFolderPath');
            const frontendPath = path.join(outputPath, 'frontend');

            // Save the uploaded files
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: "Processing Files",
                cancellable: false
            }, async (progress) => {
                for (const file of fileData) {
                    const filePath = path.join(outputPath, file.name);
                    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
                    await fs.promises.writeFile(filePath, file.content);
                    progress.report({ message: `Saved ${file.name}` });
                }
            });

            // Create React frontend
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: "Generating Application",
                cancellable: false
            }, async (progress) => {
                progress.report({ message: 'Creating React frontend...' });
                await this.createReactApp(frontendPath);
                
                progress.report({ message: 'Setting up frontend dependencies...' });
                // Additional frontend setup here if needed
                
                progress.report({ message: 'Finalizing setup...' });
            });

            vscode.window.showInformationMessage('Web application generated successfully! 🚀');
            await this._checkServicesHealth();
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            vscode.window.showErrorMessage('Failed to generate web application: ' + errorMessage);
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Failed to generate web application: Unknown error occurred');
        }
    }

    public async _checkServicesHealth(): Promise<void> {
        const updateStatus = (service: string, status: 'healthy' | 'unhealthy') => {
            this._panel.webview.postMessage({
                command: 'updateHealth',
                payload: { service, status }
            });
        };

        const services = [
            { name: 'Node.js', command: 'node --version' },
            { name: 'npm', command: 'npm --version' },
            { name: 'create-react-app', command: 'npx --yes create-react-app --version' }
        ];

        for (const service of services) {
            try {
                await execAsync(service.command);
                updateStatus(service.name, 'healthy');
            } catch (error) {
                updateStatus(service.name, 'unhealthy');
            }
        }
    }

    private async _checkApplicationIssues(frontendPath: string): Promise<string[]> {
        const issues: string[] = [];
        
        try {
            // Check package.json exists
            const packageJsonPath = path.join(frontendPath, 'package.json');
            if (!fs.existsSync(packageJsonPath)) {
                issues.push('Missing package.json');
            }

            // Check node_modules exists
            const nodeModulesPath = path.join(frontendPath, 'node_modules');
            if (!fs.existsSync(nodeModulesPath)) {
                issues.push('Missing node_modules, try running npm install');
            }

            // Check src folder exists
            const srcPath = path.join(frontendPath, 'src');
            if (!fs.existsSync(srcPath)) {
                issues.push('Missing src folder');
            }

            return issues;
        } catch (error) {
            return ['Failed to analyze application structure'];
        }
    }

    public async _analyzeAndFixApplication(): Promise<void> {
        try {
            const frontendPath = path.join(this._extensionPath, 'OuputWebFolderPath', 'frontend');
            
            if (!fs.existsSync(frontendPath)) {
                throw new Error('No application found to analyze. Generate an application first.');
            }

            const issues = await this._checkApplicationIssues(frontendPath);
            
            this._panel.webview.postMessage({
                command: 'analysisComplete',
                payload: { 
                    success: issues.length === 0,
                    issues: issues.length > 0 ? issues : ['No issues found']
                }
            });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error occurred';
            vscode.window.showErrorMessage(`Failed to analyze application: ${message}`);
        }
    }

    private _getWebviewContent(): string {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Web App Generator</title>
            <style>
                body { padding: 20px; }
                .status-container { margin: 20px 0; }
                .status-item {
                    display: flex;
                    align-items: center;
                    margin: 10px 0;
                }
                .status-indicator {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    margin-right: 10px;
                }
                .healthy { background-color: #4CAF50; }
                .unhealthy { background-color: #f44336; }
                select, button {
                    margin: 10px 0;
                    padding: 5px;
                }
                .upload-section {
                    margin: 20px 0;
                    padding: 20px;
                    border: 2px dashed #ccc;
                    border-radius: 5px;
                }
                .upload-section.drag-over {
                    background-color: #e1f5fe;
                    border-color: #2196f3;
                }
                .file-list {
                    margin: 10px 0;
                }
                .file-item {
                    display: flex;
                    align-items: center;
                    margin: 5px 0;
                    padding: 5px;
                    background-color: #f5f5f5;
                    border-radius: 3px;
                }
                .file-item span {
                    margin-left: 10px;
                }
                .required-files {
                    margin: 10px 0;
                    padding: 10px;
                    background-color: #fff3e0;
                    border-radius: 3px;
                }
            </style>
        </head>
        <body>
            <h2>Web App Generator</h2>
            
            <div class="upload-section" id="uploadArea">
                <h3>Upload Required Files</h3>
                <div class="required-files">
                    <p>Please provide the following files:</p>
                    <ul>
                        <li>Jira Description (TXT/MD file)</li>
                        <li>Acceptance Criteria (TXT/MD file)</li>
                        <li>Figma Design Export (JSON/TXT file)</li>
                    </ul>
                </div>
                <div id="dropZone">
                    <p>Drag and drop files here or click to select files</p>
                    <input type="file" id="fileInput" multiple style="display: none;">
                    <button id="selectFiles">Select Files</button>
                </div>
                <div class="file-list" id="fileList">
                    <!-- Uploaded files will be listed here -->
                </div>
                <button id="generateApp" disabled>Generate Web Application</button>
            </div>

            <div class="management-section">
                <h3>Application Management</h3>
                <div>
                    <select id="aiModel">
                        <option value="gpt-4">GPT-4</option>
                        <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                        <option value="codex">Codex</option>
                    </select>
                </div>

                <div>
                    <button id="checkHealth">Check Services Health</button>
                    <button id="analyzeApp">Analyze Application</button>
                </div>

                <div class="status-container" id="healthStatus">
                    <!-- Health status items will be inserted here -->
                </div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                const uploadedFiles = new Map();
                
                // File upload handlers
                const dropZone = document.getElementById('dropZone');
                const fileInput = document.getElementById('fileInput');
                const selectFilesBtn = document.getElementById('selectFiles');
                const generateAppBtn = document.getElementById('generateApp');
                const fileList = document.getElementById('fileList');

                function handleFiles(files) {
                    Array.from(files).forEach(file => {
                        uploadedFiles.set(file.name, file);
                        updateFileList();
                        checkRequiredFiles();
                    });
                }

                function updateFileList() {
                    fileList.innerHTML = '';
                    uploadedFiles.forEach((file, name) => {
                        const fileItem = document.createElement('div');
                        fileItem.className = 'file-item';
                        fileItem.innerHTML = \`
                            <span>\${name}</span>
                            <button onclick="removeFile('\${name}')">Remove</button>
                        \`;
                        fileList.appendChild(fileItem);
                    });
                }

                function removeFile(fileName) {
                    uploadedFiles.delete(fileName);
                    updateFileList();
                    checkRequiredFiles();
                }

                function checkRequiredFiles() {
                    const fileNames = Array.from(uploadedFiles.keys()).map(name => name.toLowerCase());
                    
                    const hasJira = fileNames.some(name => 
                        name.includes('jira') || 
                        name.includes('description') ||
                        name.endsWith('.md') || 
                        name.endsWith('.txt'));
                        
                    const hasAcceptance = fileNames.some(name => 
                        name.includes('acceptance') || 
                        name.includes('criteria') ||
                        name.endsWith('.md') || 
                        name.endsWith('.txt'));
                        
                    const hasFigma = fileNames.some(name => 
                        name.includes('figma') || 
                        name.includes('design') ||
                        name.endsWith('.json') || 
                        name.endsWith('.txt'));

                    const allValid = hasJira && hasAcceptance && hasFigma;
                    generateAppBtn.disabled = !allValid;
                    
                    // Update UI to show which files are still needed
                    const requirements = document.querySelector('.required-files ul');
                    requirements.innerHTML = \`
                        <li style="color: \${hasJira ? 'green' : 'red'}">
                            Jira Description (TXT/MD file) \${hasJira ? '✓' : ''}
                        </li>
                        <li style="color: \${hasAcceptance ? 'green' : 'red'}">
                            Acceptance Criteria (TXT/MD file) \${hasAcceptance ? '✓' : ''}
                        </li>
                        <li style="color: \${hasFigma ? 'green' : 'red'}">
                            Figma Design Export (JSON/TXT file) \${hasFigma ? '✓' : ''}
                        </li>
                    \`;
                }

                // Drag and drop events
                dropZone.addEventListener('dragover', (e) => {
                    e.preventDefault();
                    dropZone.classList.add('drag-over');
                });

                dropZone.addEventListener('dragleave', () => {
                    dropZone.classList.remove('drag-over');
                });

                dropZone.addEventListener('drop', (e) => {
                    e.preventDefault();
                    dropZone.classList.remove('drag-over');
                    handleFiles(e.dataTransfer.files);
                });

                // File input click handler
                selectFilesBtn.addEventListener('click', () => {
                    fileInput.click();
                });

                fileInput.addEventListener('change', (e) => {
                    handleFiles(e.target.files);
                });

                // Generate app button handler
                generateAppBtn.addEventListener('click', async () => {
                    const filePromises = Array.from(uploadedFiles.values()).map(file => {
                        return new Promise((resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = () => {
                                resolve({
                                    name: file.name,
                                    content: reader.result,
                                    type: file.type
                                });
                            };
                            reader.onerror = reject;
                            reader.readAsText(file);
                        });
                    });

                    try {
                        const processedFiles = await Promise.all(filePromises);
                        vscode.postMessage({
                            command: 'generateApp',
                            payload: processedFiles
                        });
                    } catch (error) {
                        console.error('Error processing files:', error);
                    }
                });

                // AI model selection handler
                document.getElementById('aiModel').addEventListener('change', (e) => {
                    vscode.postMessage({
                        command: 'setAIModel',
                        payload: e.target.value
                    });
                });

                document.getElementById('checkHealth').addEventListener('click', () => {
                    vscode.postMessage({ command: 'checkHealth' });
                });

                document.getElementById('analyzeApp').addEventListener('click', () => {
                    vscode.postMessage({ command: 'analyzeApplication' });
                });

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'updateHealth':
                            updateHealthStatus(message.payload);
                            break;
                        case 'analysisComplete':
                            showAnalysisResults(message.payload);
                            break;
                    }
                });

                function updateHealthStatus({ service, status }) {
                    const container = document.getElementById('healthStatus');
                    let statusItem = container.querySelector(\`[data-service="\${service}"]\`);
                    
                    if (!statusItem) {
                        statusItem = document.createElement('div');
                        statusItem.className = 'status-item';
                        statusItem.setAttribute('data-service', service);
                        container.appendChild(statusItem);
                    }

                    statusItem.innerHTML = \`
                        <div class="status-indicator \${status}"></div>
                        <span>\${service}: \${status}</span>
                    \`;
                }

                function showAnalysisResults({ success, issues }) {
                    const container = document.createElement('div');
                    container.innerHTML = \`
                        <h3>Analysis Results</h3>
                        <p>\${success ? 'No issues found' : 'Issues found'}</p>
                        <ul>
                            \${issues.map(issue => \`<li>\${issue}</li>\`).join('')}
                        </ul>
                    \`;
                    document.body.appendChild(container);
                }
            </script>
        </body>
        </html>`;
    }

    /**
     * Disposes of the panel resources
     */
    public dispose() {
        FileUploadPanel.currentPanel = undefined;
        this._panel.dispose();

        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }
}