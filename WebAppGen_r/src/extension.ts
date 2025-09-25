import * as vscode from 'vscode';
import { FileUploadPanel } from './panels/FileUploadPanel';

export function activate(context: vscode.ExtensionContext) {
    console.log('Web App Generator extension is now active!');

    // Register the main command that shows the file upload panel
    let uploadFilesCommand = vscode.commands.registerCommand('web-app-generator.uploadFiles', () => {
        FileUploadPanel.createOrShow(context.extensionPath);
    });

    // Register health check command
    let healthCheckCommand = vscode.commands.registerCommand('web-app-generator.checkHealth', () => {
        if (FileUploadPanel.currentPanel) {
            FileUploadPanel.currentPanel._checkServicesHealth();
        } else {
            FileUploadPanel.createOrShow(context.extensionPath);
            setTimeout(() => {
                FileUploadPanel.currentPanel?._checkServicesHealth();
            }, 1000);
        }
    });

    // Register analyze app command
    let analyzeAppCommand = vscode.commands.registerCommand('web-app-generator.analyzeApp', () => {
        if (FileUploadPanel.currentPanel) {
            FileUploadPanel.currentPanel._analyzeAndFixApplication();
        } else {
            vscode.window.showErrorMessage('Please open the Web App Generator panel first');
        }
    });

    context.subscriptions.push(uploadFilesCommand);
    context.subscriptions.push(healthCheckCommand);
    context.subscriptions.push(analyzeAppCommand);
}

export function deactivate() {}